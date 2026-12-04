"""Bàn làm việc giáo viên nhiều lớp: tổng quan, hộp chấm gộp + duyệt hàng loạt, giao nhiều lớp, sổ điểm, phiếu luyện lỗ hổng."""
import io
import time

import pytest
from PIL import Image

from conftest import console_login


def _class(client, h, name, students):
    r = client.post("/api/v1/console/classes", json={"name": name, "subject": "Vật lý", "grade": "10", "size": 30}, headers=h)
    cid = r.json()["id"]
    hub_id = client.post(f"/api/v1/hub/console/classes/{cid}/link", headers=h).json()["hubClassId"]
    made = client.post(f"/api/v1/hub/classes/{hub_id}/students", json={"names": list(students)}, headers=h).json()["students"]
    out = []
    for s in made:
        tok = client.post("/api/v1/hub/auth/student", json={"loginCode": s["loginCode"]}).json()["token"]
        out.append({"id": s["id"], "name": s["name"], "h": {"Authorization": f"Bearer {tok}"}})
    return cid, hub_id, out


@pytest.fixture
def desk_env(client, monkeypatch):
    import hub.assignments.grader as gr
    import hub.assignments.jobs as jobs
    import hub.assignments.ocr as ocr
    monkeypatch.setattr(ocr, "recognize_image", lambda jpeg: {"lines": [{"text": "x", "latex": "L = 30"}], "uncertain": []})
    monkeypatch.setattr(jobs, "spawn", lambda fn: fn())
    monkeypatch.setattr(gr, "grade_lines", lambda q, lines, subject: {"status": "GRADED", "first_error": None, "final_correct": True, "summary": "Đúng",
                                                                       "steps": [{"index": 0, "latex": lines[0], "status": "ok"}]})
    h = console_login(client)
    a_cid, a_hub, a_students = _class(client, h, "10A1", ("An", "Bình"))
    b_cid, b_hub, b_students = _class(client, h, "10A2", ("Chi",))
    bank = client.get("/api/v1/hub/library/bank?lessonId=phys10-nem-ngang", headers=h).json()["questions"][:2]  # 1 trắc nghiệm + 1 trả lời ngắn
    essay = {"type": "essay", "text": "Tính tầm xa khi ném ngang từ 20 m với 15 m/s (g = 10).", "answer": "L = 30", "kcLabel": "Chuyển động ném ngang và ném xiên"}
    aid = client.post("/api/v1/hub/library/compose", json={"title": "Phiếu ném ngang", "subject": "PHYSICS", "questions": bank + [essay]}, headers=h).json()["id"]
    return {"h": h, "a": (a_cid, a_hub, a_students), "b": (b_cid, b_hub, b_students), "aid": aid}


def _jpeg():
    buf = io.BytesIO()
    Image.new("RGB", (500, 400), "white").save(buf, "JPEG")
    return buf.getvalue()


def test_giao_mot_bai_cho_nhieu_lop_ve_nha_co_han(client, desk_env):
    h, aid = desk_env["h"], desk_env["aid"]
    due = time.time() + 3 * 86400
    r = client.post("/api/v1/hub/desk/assign", json={"assignmentId": aid, "classIds": [desk_env["a"][0], desk_env["b"][0]], "dueAt": due}, headers=h)
    assert r.status_code == 200, r.text
    runs = r.json()["runs"]
    assert [x["className"] for x in runs] == ["10A1", "10A2"] and len({x["code"] for x in runs}) == 2
    assert all(x["phase"] == "homework" and abs(x["dueAt"] - due) < 1 for x in runs)
    # học sinh vẫn nộp được bài về nhà
    s = desk_env["a"][2][0]
    run = client.get(f"/api/v1/hub/runs/by-code/{runs[0]['code']}", headers=s["h"]).json()
    assert run["phase"] == "homework"
    # không có hạn → nhận bài trên lớp; lớp lạ / hạn đã qua / bài người khác bị từ chối
    assert client.post("/api/v1/hub/desk/assign", json={"assignmentId": aid, "classIds": [desk_env["b"][0]]}, headers=h).json()["runs"][0]["phase"] == "in_class"
    assert client.post("/api/v1/hub/desk/assign", json={"assignmentId": aid, "classIds": ["khong-co"]}, headers=h).status_code == 404
    assert client.post("/api/v1/hub/desk/assign", json={"assignmentId": aid, "classIds": [desk_env["b"][0]], "dueAt": time.time() - 10}, headers=h).status_code == 422
    other = console_login(client, "thaybinh")
    assert client.post("/api/v1/hub/desk/assign", json={"assignmentId": aid, "classIds": [desk_env["b"][0]]}, headers=other).status_code == 404


def _assign_and_work(client, env):
    h = env["h"]
    runs = client.post("/api/v1/hub/desk/assign", json={"assignmentId": env["aid"], "classIds": [env["a"][0], env["b"][0]]}, headers=h).json()["runs"]
    body = client.get(f"/api/v1/hub/assignments/{env['aid']}", headers=h).json()["body"]
    choice = next(q for q in body["questions"] if q["type"] == "choice")
    short = next(q for q in body["questions"] if q["type"] == "short")
    essay = next(q for q in body["questions"] if q["type"] == "essay")
    an, binh = env["a"][2]
    # An: đúng trắc nghiệm, sai trả lời ngắn; Bình: sai cả hai
    for st, ch, text in ((an, int(choice["answer"]), "1"), (binh, (int(choice["answer"]) + 1) % 4, "2")):
        client.post(f"/api/v1/hub/runs/{runs[0]['runId']}/answers", json={"questionId": choice["id"], "version": 1, "requestId": f"c-{st['id']}", "choice": ch}, headers=st["h"])
        client.post(f"/api/v1/hub/runs/{runs[0]['runId']}/answers", json={"questionId": short["id"], "version": 1, "requestId": f"s-{st['id']}", "text": text}, headers=st["h"])
    # giáo viên chụp vở câu tự luận của An (lớp A) và Chi (lớp B) → hai bài chờ duyệt ở hai lớp
    for run, st in ((runs[0], an), (runs[1], env["b"][2][0])):
        r = client.post(f"/api/v1/hub/runs/{run['runId']}/teacher-photos", data={"studentId": st["id"], "questionId": essay["id"]},
                        files={"photo": ("v.jpg", _jpeg(), "image/jpeg")}, headers=h)
        assert r.status_code == 200, r.text
    return runs


def test_tong_quan_hop_cham_gop_va_duyet_hang_loat(client, desk_env):
    h = desk_env["h"]
    runs = _assign_and_work(client, desk_env)
    ov = client.get("/api/v1/hub/desk/overview", headers=h).json()
    assert ov["totals"] == {"classes": 2, "students": 3, "pending": 2, "needsSupport": ov["totals"]["needsSupport"]}
    a = next(c for c in ov["classes"] if c["name"] == "10A1")
    assert a["pending"] == 1 and a["openRuns"] == 1 and a["lastRun"]["title"] == "Phiếu ném ngang" and a["studentCount"] == 2
    assert any(k["label"].startswith("Chuyển động ném ngang") for k in a["weakKcs"])  # lớp làm sai nhiều → kiến thức yếu

    q = client.get("/api/v1/hub/desk/review-queue", headers=h).json()["items"]
    assert {x["className"] for x in q} == {"10A1", "10A2"} and all(x["grade"]["final_correct"] for x in q)
    assert q[0]["key"] == "L = 30" and q[0]["questionText"].startswith("Tính tầm xa")
    only_b = client.get(f"/api/v1/hub/desk/review-queue?classId={desk_env['b'][0]}", headers=h).json()["items"]
    assert [x["studentName"] for x in only_b] == ["Chi"]

    other = console_login(client, "thaybinh")
    r = client.post("/api/v1/hub/desk/review-batch", json={"items": [{"submissionId": x["submissionId"], "score": 1} for x in q]}, headers=other).json()
    assert r["done"] == [] and len(r["failed"]) == 2  # bài của giáo viên khác: không duyệt được
    r = client.post("/api/v1/hub/desk/review-batch", json={"items": [{"submissionId": x["submissionId"], "score": 1} for x in q] + [{"submissionId": "x", "score": 2}]}, headers=h).json()
    assert len(r["done"]) == 2 and r["failed"][0]["submissionId"] == "x"
    assert client.get("/api/v1/hub/desk/review-queue", headers=h).json()["items"] == []
    # lô "theo AI": khóa khi chưa đo; mở rồi thì chỉ nhận đúng điểm AI gợi ý
    again = client.post("/api/v1/hub/desk/review-batch", json={"items": [{"submissionId": q[0]["submissionId"], "score": 0}]}, headers=h).json()
    assert again["failed"][0]["reason"] == "not_pending"  # không ghi đè bài đã duyệt


def test_so_diem_va_phieu_luyen_lo_hong(client, desk_env, monkeypatch):
    h = desk_env["h"]
    _assign_and_work(client, desk_env)
    gb = client.get(f"/api/v1/hub/desk/classes/{desk_env['a'][0]}/gradebook", headers=h).json()
    assert gb["className"] == "10A1" and len(gb["runs"]) == 1 and gb["runs"][0]["pending"] == 1
    rows = {r["name"]: r for r in gb["students"]}
    run_id = gb["runs"][0]["runId"]
    assert rows["An"]["scores"][run_id] == 5.0 and rows["Bình"]["scores"][run_id] == 0.0 and rows["An"]["average"] == 5.0
    assert client.get("/api/v1/hub/desk/classes/khong-co/gradebook", headers=h).status_code == 404

    import routers.board_qa as qa
    monkeypatch.setattr(qa, "_llm_json", lambda *a, **k: None)  # không có AI
    p = client.post(f"/api/v1/hub/desk/classes/{desk_env['a'][0]}/practice", json={}, headers=h).json()
    # lớp đã làm 2 câu đầu của bài "ném ngang" → chỉ bốc 2 câu còn lại (Đúng/Sai, tự luận có biểu điểm), không lặp câu cũ
    assert p["subject"] == "PHYSICS" and p["chosen"] and [q["type"] for q in p["questions"]] == ["truefalse", "essay"] and p["unmatched"] == []
    # hai giáo viên báo sai cả hai câu → không tự bốc nữa; kho hết câu mới → báo thiếu
    for user in ("gv-bao-1", "gv-bao-2"):
        hh = console_login(client, user)
        for q in p["questions"]:
            client.post(f"/api/v1/hub/library/items/{q['id']}/review", json={"verdict": "error", "note": "đáp án chưa đúng"}, headers=hh)
    p = client.post(f"/api/v1/hub/desk/classes/{desk_env['a'][0]}/practice", json={}, headers=h).json()
    assert p["questions"] == [] and p["unmatched"] == [p["chosen"][0]["label"]]
    # có AI → soạn câu tương tự (câu mẫu là câu của bài trong kho)
    seen = {}

    def fake(system, user, *a, **k):
        seen["user"] = user
        return ('{"questions":[{"type":"short","text":"Ném ngang từ 45 m, g = 10. Thời gian rơi?","answer":"3","level":"th"}]}', "gemini", "m")
    monkeypatch.setattr(qa, "_llm_json", fake)
    p = client.post(f"/api/v1/hub/desk/classes/{desk_env['a'][0]}/practice", json={}, headers=h).json()
    assert p["aiUsed"] and p["questions"][0]["ai"] and p["questions"][0]["kcLabel"] == p["chosen"][0]["label"]
    assert "Hai bi cùng độ cao" in seen["user"] or "Ném ngang" in seen["user"]
    # phiếu luyện ghép được và giao được ngay
    aid = client.post("/api/v1/hub/library/compose", json={"title": "Luyện lỗ hổng", "subject": "PHYSICS", "questions": p["questions"]}, headers=h).json()["id"]
    assert client.post("/api/v1/hub/desk/assign", json={"assignmentId": aid, "classIds": [desk_env["a"][0]]}, headers=h).status_code == 200
    other = console_login(client, "thaybinh")
    assert client.post(f"/api/v1/hub/desk/classes/{desk_env['a'][0]}/practice", json={}, headers=other).status_code == 404


def test_lo_theo_ai_chi_nhan_dung_diem_goi_y(client, desk_env, monkeypatch):
    h = desk_env["h"]
    _assign_and_work(client, desk_env)
    q = client.get("/api/v1/hub/desk/review-queue", headers=h).json()["items"]
    items = [{"submissionId": x["submissionId"], "score": 1} for x in q]
    assert client.post("/api/v1/hub/desk/review-batch", json={"items": items, "source": "ai"}, headers=h).status_code == 403
    monkeypatch.setenv("AI_BATCH_APPROVE", "on")
    bad = client.post("/api/v1/hub/desk/review-batch", json={"items": [{"submissionId": q[0]["submissionId"], "score": 0.25}], "source": "ai"}, headers=h).json()
    assert bad["failed"][0]["reason"] == "not_ai_suggestion"
    ok = client.post("/api/v1/hub/desk/review-batch", json={"items": items, "source": "ai"}, headers=h).json()
    assert len(ok["done"]) == 2


def test_giao_bai_chon_khi_nao_hoc_sinh_xem_dap_an(client, desk_env):
    h = desk_env["h"]
    r = client.post("/api/v1/hub/desk/assign", json={"assignmentId": desk_env["aid"], "classIds": [desk_env["a"][0]], "reveal": "no"}, headers=h).json()
    assert r["runs"][0]["reveal"] == "no"
    assert client.post("/api/v1/hub/desk/assign", json={"assignmentId": desk_env["aid"], "classIds": [desk_env["a"][0]], "reveal": "x"}, headers=h).status_code == 422
    gb = client.get(f"/api/v1/hub/desk/classes/{desk_env['a'][0]}/gradebook", headers=h).json()
    col = next(c for c in gb["runs"] if c["runId"] == r["runs"][0]["runId"])
    assert col["reveal"] == "no" and col["keyRevealed"] is False
