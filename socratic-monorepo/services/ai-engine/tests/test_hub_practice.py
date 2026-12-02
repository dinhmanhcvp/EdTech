"""Học sinh tự luyện theo điểm yếu (hub/practice.py): chọn phần yếu, giữ kín đề của thầy cô, chấm + lộ đáp án đúng lúc,
bằng chứng học tập chỉ lần đầu mỗi vòng, ôn lại cách quãng, chỉ số giáo viên không lẫn luyện tập với bài được giao."""
import time

import pytest

from conftest import console_login


def _setup(client):
    h = console_login(client)
    cid = client.post("/api/v1/console/classes", json={"name": "10A1", "subject": "Vật lý", "grade": "10", "size": 30}, headers=h).json()["id"]
    hub_class = client.post(f"/api/v1/hub/console/classes/{cid}/link", headers=h).json()["hubClassId"]
    created = client.post(f"/api/v1/hub/classes/{hub_class}/students", json={"names": ["Lan", "Minh"]}, headers=h).json()["students"]
    st = []
    for s in created:
        tok = client.post("/api/v1/hub/auth/student", json={"loginCode": s["loginCode"]}).json()["token"]
        st.append({"id": s["id"], "headers": {"Authorization": f"Bearer {tok}"}})
    return h, cid, st


def _assign(client, h, cid, questions, kind="exercise", **extra):
    aid = client.post("/api/v1/hub/library/compose", json={"title": "Phiếu", "subject": "PHYSICS", "kind": kind, "questions": questions}, headers=h).json()["id"]
    return aid, client.post("/api/v1/hub/desk/assign", json={"assignmentId": aid, "classIds": [cid], **extra}, headers=h).json()["runs"][0]


def _events(student_id):
    from hub.db import connect
    with connect() as conn:
        return [dict(r) for r in conn.execute("SELECT * FROM learning_events WHERE student_id=? AND session_id='practice' ORDER BY created_at", (student_id,))]


@pytest.fixture
def no_ai(monkeypatch):
    from hub import library
    monkeypatch.setattr(library, "generate", lambda *a, **k: {"questions": [], "source": "offline", "note": library.OFFLINE_NOTE})


def test_luyen_phan_yeu_giu_kin_de_va_cham_dung_luc(client, no_ai, monkeypatch):
    from hub import clock, library, metrics
    h, cid, st = _setup(client)
    s0 = st[0]["headers"]
    assert client.get("/api/v1/hub/me/practice").status_code == 401
    ov = client.get("/api/v1/hub/me/practice", headers=s0).json()
    assert ov["weak"] == [] and ov["due"] == 0 and ov["subject"] == "PHYSICS" and ov["grade"] == "10"
    assert ov["lessons"] and all(l["grade"] == "10" for l in ov["lessons"])
    assert client.post("/api/v1/hub/me/practice/start", json={}, headers=s0).json()["detail"] == "no_topic"

    bank = client.get("/api/v1/hub/library/bank?lessonId=phys10-nem-ngang", headers=h).json()["questions"]
    choice, short, tf = (next(q for q in bank if q["type"] == t) for t in ("choice", "short", "truefalse"))
    _, run = _assign(client, h, cid, [choice, short])  # lượt giao còn mở: hai câu này đang giữ kín
    view = client.get(f"/api/v1/hub/runs/by-code/{run['code']}", headers=s0).json()
    client.post(f"/api/v1/hub/runs/{view['runId']}/answers", json={"questionId": "q1", "version": 1, "requestId": "a1", "choice": 3}, headers=s0)
    weak = client.get("/api/v1/hub/me/practice", headers=s0).json()["weak"]
    assert weak[0]["label"] == "Chuyển động ném ngang và ném xiên" and weak[0]["mastery"] == 0.23
    assert weak[0]["fresh"] == 1  # 2 câu đang giao bị giữ kín, còn câu Đúng/Sai

    # đề kiểm tra của thầy cô (chưa giao) cũng giữ kín câu Đúng/Sai → kho hết câu mới, không có AI → báo
    exam = client.post("/api/v1/hub/library/compose", json={"title": "Đề", "subject": "PHYSICS", "kind": "exam", "questions": [tf]}, headers=h).json()["id"]
    r = client.post("/api/v1/hub/me/practice/start", json={}, headers=s0).json()
    assert r["questions"] == [] and r["sessionId"] is None and "đang nằm trong bài kiểm tra" in r["note"]
    client.delete(f"/api/v1/hub/assignments/{exam}", headers=h)

    # bỏ đề: câu Đúng/Sai luyện được; AI soạn thêm, câu "open" hoặc trùng đề đang giao bị bỏ
    gen = [{"type": "short", "text": "Ném ngang từ 80 m, g = 10. Thời gian rơi (s)?", "answer": "4", "level": "th"},
           {"type": "open", "text": "Giải thích vì sao", "level": "vd"},
           {"type": "choice", "text": choice["text"], "options": ["a", "b"], "answer": "0"}]
    seen = {}
    monkeypatch.setattr(library, "generate", lambda subject, grade, topic, count, *a, **k: seen.update(subject=subject, grade=grade, topic=topic, count=count) or {"questions": gen, "source": "gemini"})
    s = client.post("/api/v1/hub/me/practice/start", json={"count": 3}, headers=s0).json()
    assert [q["type"] for q in s["questions"]] == ["truefalse", "short"] and [q["source"] for q in s["questions"]] == ["bank", "ai"]
    assert seen == {"subject": "PHYSICS", "grade": "10", "topic": "Chuyển động ném ngang và ném xiên", "count": 2}
    assert all("key" not in q and "answer" not in q for q in s["questions"])
    tf_item, ai_item = s["questions"]

    # Đúng/Sai đúng ngay lần đầu: xong, lộ đáp án, không hẹn ôn
    r = client.post(f"/api/v1/hub/me/practice/items/{tf_item['itemId']}/answer", json={"text": tf["answer"]}, headers=s0).json()
    assert r["correct"] and r["done"] and r["key"] == tf["answer"] and r["reviewInDays"] is None
    assert client.post(f"/api/v1/hub/me/practice/items/{tf_item['itemId']}/answer", json={"text": "0000"}, headers=s0).status_code == 409
    # đáp số: máy chưa hiểu cách viết thì không tính lượt; sai 3 lần → lộ đáp án, hẹn ôn sau 1 ngày
    assert client.post(f"/api/v1/hub/me/practice/items/{ai_item['itemId']}/answer", json={"text": "bốn"}, headers=s0).json()["detail"] == "not_gradable"
    for n, left in ((1, 2), (2, 1)):
        r = client.post(f"/api/v1/hub/me/practice/items/{ai_item['itemId']}/answer", json={"text": str(n)}, headers=s0).json()
        assert not r["correct"] and r["attemptsLeft"] == left and "key" not in r
    r = client.post(f"/api/v1/hub/me/practice/items/{ai_item['itemId']}/answer", json={"text": "5 s"}, headers=s0).json()
    assert r["done"] and r["key"] == "4" and r["reviewInDays"] == 1
    # bạn khác không trả lời được câu của em
    assert client.post(f"/api/v1/hub/me/practice/items/{ai_item['itemId']}/answer", json={"text": "4"}, headers=st[1]["headers"]).status_code == 404

    # bằng chứng: mỗi câu đúng một dòng (lần đầu), mastery cập nhật; chỉ số giáo viên không tính luyện tập vào tiến độ
    ev = _events(st[0]["id"])
    assert [e["kind"] for e in ev] == ["correct", "incorrect"] and {e["kc_id"] for e in ev} == {"chuyen-dong-nem-ngang-va-nem-xien"}
    m = metrics.student_metrics(st[0]["id"])
    assert m["done"] == 1 and m["practiceDone"] == 2 and m["firstTryRate"] == 0.0

    # ôn lại: tới hạn sau 1 ngày, ôn đúng ngay → 3 ngày; mỗi vòng ôn là một bằng chứng mới
    base = time.time()
    monkeypatch.setattr(clock, "now", lambda: base + 86400 + 60)
    ov = client.get("/api/v1/hub/me/practice", headers=s0).json()
    assert ov["due"] == 1 and ov["dueKcs"] == ["Chuyển động ném ngang và ném xiên"]
    rv = client.post("/api/v1/hub/me/practice/review", headers=s0).json()["questions"]
    assert [q["itemId"] for q in rv] == [ai_item["itemId"]] and rv[0]["round"] == 1 and rv[0]["attemptsLeft"] == 3 and "key" not in rv[0]
    r = client.post(f"/api/v1/hub/me/practice/items/{ai_item['itemId']}/answer", json={"text": "4"}, headers=s0).json()
    assert r["correct"] and r["reviewInDays"] == 3
    assert len(_events(st[0]["id"])) == 3
    recent = client.get("/api/v1/hub/me/practice", headers=s0).json()["recent"]
    assert recent[0]["total"] == 2 and recent[0]["kcLabel"] == "Chuyển động ném ngang và ném xiên"


def test_luyen_theo_bai_cua_kho_va_ra_khoi_lop(client, no_ai):
    h, cid, st = _setup(client)
    s = client.post("/api/v1/hub/me/practice/start", json={"lessonId": "phys10-roi-tu-do", "count": 10}, headers=st[0]["headers"]).json()
    types = [q["type"] for q in s["questions"]]
    assert s["kcLabel"] and s["questions"] and set(types) <= {"choice", "truefalse", "short"}
    assert client.post("/api/v1/hub/me/practice/start", json={"lessonId": "khong-co"}, headers=st[0]["headers"]).status_code == 404
    # lần sau ưu tiên câu chưa luyện: hết câu mới thì báo
    again = client.post("/api/v1/hub/me/practice/start", json={"lessonId": "phys10-roi-tu-do", "count": 10}, headers=st[0]["headers"]).json()
    assert again["questions"] == [] and again["note"]
