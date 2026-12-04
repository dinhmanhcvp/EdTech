"""Kho học liệu soạn sẵn, kho bài tập, ghép phiếu/đề thành tài nguyên, AI sinh câu, slide từ giáo án, giáo viên chụp vở để chấm."""
import io
import json

import pytest
from PIL import Image

from conftest import class_with_students, console_class, console_login, open_board_run
from formula_check import check_formula
from hub import library
from hub.assignments.schema import Question
from routers.console import sim_catalog


def _all_questions():
    for b in library._data()["books"]:
        for ch in b["chapters"]:
            for lesson in ch["lessons"]:
                for q in lesson["questions"]:
                    yield b, lesson, q


# ------------------------------------------------------------------ dữ liệu
def test_du_lieu_kho_hop_le_va_may_cham_duoc():
    books = library._data()["books"]
    assert {(b["subject"], b["grade"]) for b in books} == {(s, g) for s in ("MATH", "PHYSICS", "CHEMISTRY", "BIOLOGY") for g in ("10", "11", "12")}
    sims = {s["id"]: s["engine"] for s in sim_catalog()}
    ids = set()
    for b, lesson, q in _all_questions():
        assert q["id"] not in ids
        ids.add(q["id"])
        assert q["level"] in library.LEVELS
        Question.model_validate({k: v for k, v in q.items() if k != "level"} | {"label": "Câu 1"})
        if q["type"] in ("short", "essay"):
            assert check_formula(q["answer"], q["answer"]) is True
    for b in books:
        for ch in b["chapters"]:
            for lesson in ch["lessons"]:
                assert lesson["summary"] and lesson["questions"], lesson["id"]
                assert all(sims.get(s) == b["subject"] for s in lesson["sims"]), lesson["id"]  # mô phỏng đúng môn, có trong danh mục
    assert len(ids) >= 150


def test_tong_quan_khong_lo_dap_an_va_chon_san_mon_cua_lop(client):
    h = console_login(client)
    console_class(client, h, "11A1", subject="Vật lý")
    console_class(client, h, "10A2", subject="Toán")
    r = client.get("/api/v1/hub/library", headers=h)
    assert r.status_code == 200
    data = r.json()
    assert data["mySubjects"] == ["MATH", "PHYSICS"]
    assert "answer" not in json.dumps(data) and len(data["books"]) == 12
    assert client.get("/api/v1/hub/library").status_code == 401


def test_sach_va_kho_bai_tap_loc_duoc(client):
    h = console_login(client)
    book = client.get("/api/v1/hub/library/books/phys10", headers=h).json()
    assert book["title"] == "Vật lí 10" and book["chapters"][0]["lessons"][0]["formulas"]
    assert client.get("/api/v1/hub/library/books/khong-co", headers=h).status_code == 404
    bank = client.get("/api/v1/hub/library/bank?subject=PHYSICS&grade=10&level=vd", headers=h).json()["questions"]
    assert bank and all(q["subject"] == "PHYSICS" and q["grade"] == "10" and q["level"] == "vd" for q in bank)
    found = client.get("/api/v1/hub/library/bank", params={"q": "nem ngang"}, headers=h).json()["questions"]  # tìm không dấu
    assert found and all(q["lessonId"] == "phys10-nem-ngang" for q in found)


# ------------------------------------------------------------------ ghép phiếu → tài nguyên mở được trên bảng, giao được
def test_ghep_phieu_thanh_tai_nguyen_co_trang_va_vi_tri_cau(client):
    h = console_login(client)
    picked = client.get("/api/v1/hub/library/bank?subject=PHYSICS&grade=10", headers=h).json()["questions"][:8]
    custom = {"type": "open", "text": "Giải thích vì sao xe đang chạy hãm phanh thì người ngả về phía trước.", "kcLabel": "Quán tính"}
    r = client.post("/api/v1/hub/library/compose", json={"title": "Phiếu ôn động học", "subject": "PHYSICS", "kind": "exercise",
                                                         "questions": picked + [custom], "showLevel": True}, headers=h)
    assert r.status_code == 200, r.text
    aid = r.json()["id"]
    assert r.json()["questions"] == 9 and r.json()["pages"] >= 1
    a = client.get(f"/api/v1/hub/assignments/{aid}", headers=h).json()
    assert a["version"] == 1 and a["kind"] == "exercise" and len(a["pages"]) == r.json()["pages"]
    qs = a["body"]["questions"]
    assert [q["label"] for q in qs][:2] == ["Câu 1", "Câu 2"] and all(0 <= q["page"] < len(a["pages"]) and len(q["box"]) == 4 for q in qs)
    assert qs[0]["kcs"][0]["label"] == picked[0]["lessonTitle"] and qs[-1]["kcs"] == [{"id": "quan-tinh", "label": "Quán tính"}]
    assert qs[0]["answer"] == picked[0]["answer"]  # đáp án giữ ở máy chủ
    page = client.get(f"/api/v1/hub/files/page/{aid}/0", headers=h)
    assert page.status_code == 200 and Image.open(io.BytesIO(page.content)).size == (1240, 1754)
    assert any(x["id"] == aid for x in client.get("/api/v1/hub/assignments", headers=h).json()["assignments"])


def test_ghep_phieu_tu_choi_cau_hong(client):
    h = console_login(client)
    bad = {"type": "short", "text": "Tính", "answer": "khoảng chừng hai mét ???"}
    r = client.post("/api/v1/hub/library/compose", json={"title": "x", "subject": "MATH", "questions": [bad]}, headers=h)
    assert r.status_code == 422
    assert client.post("/api/v1/hub/library/compose", json={"title": "x", "subject": "MATH", "questions": []}, headers=h).status_code == 422


# ------------------------------------------------------------------ AI sinh câu
def _fake(text):
    def call(system, user, *a, **k):
        call.seen = (system, user)
        return (text, "gemini", "m")
    return call


def test_ai_sinh_cau_duoc_lam_sach(client, monkeypatch):
    import routers.board_qa as qa
    out = {"questions": [
        {"type": "short", "text": "Tính v sau 3 s", "answer": "30", "level": "th"},
        {"type": "choice", "text": "Chọn đúng", "options": ["a", "b", "c", "d"], "answer": "1", "level": "nb"},
        {"type": "choice", "text": "Hỏng", "options": ["a", "b"], "answer": "7"},
        {"type": "essay", "text": "Giải thích", "answer": "vì trời mưa ???", "level": "vd"},
        {"type": "video", "text": "x"}, "rác",
    ]}
    fake = _fake("```json\n" + json.dumps(out, ensure_ascii=False) + "\n```")
    monkeypatch.setattr(qa, "_llm_json", fake)
    h = console_login(client)
    r = client.post("/api/v1/hub/library/generate", json={"subject": "PHYSICS", "grade": "10", "topic": "Rơi tự do", "count": 5, "seed": "Thả rơi vật 2 s"}, headers=h)
    assert r.status_code == 200, r.text
    qs = r.json()["questions"]
    assert [q["type"] for q in qs] == ["short", "choice", "open"]  # trắc nghiệm hỏng bỏ; tự luận đáp án không chấm được → câu mở
    assert qs[2]["level"] == "vd" and "answer" not in qs[2] and all(q["kcLabel"] == "Rơi tự do" for q in qs)
    assert "Thả rơi vật 2 s" in fake.seen[1]
    # câu AI ghép phiếu được ngay
    assert client.post("/api/v1/hub/library/compose", json={"title": "AI", "subject": "PHYSICS", "questions": qs}, headers=h).status_code == 200


def test_ai_chua_san_sang_khong_bia(client, monkeypatch):
    import routers.board_qa as qa
    monkeypatch.setattr(qa, "_llm_json", lambda *a, **k: None)
    h = console_login(client)
    r = client.post("/api/v1/hub/library/generate", json={"subject": "MATH", "topic": "Đạo hàm"}, headers=h).json()
    assert r["questions"] == [] and r["source"] == "offline" and r["note"]


# ------------------------------------------------------------------ slide từ giáo án
def test_slide_tu_giao_an(client, monkeypatch):
    import routers.board_qa as qa
    h = console_login(client)
    body = client.get("/api/v1/hub/plans/templates/phys10-nem-ngang", headers=h).json()["body"]
    plan = client.post("/api/v1/hub/plans", json={"body": body}, headers=h).json()
    monkeypatch.setattr(qa, "_llm_json", lambda *a, **k: None)
    r = client.post(f"/api/v1/hub/plans/{plan['id']}/slides", json={"ai": True, "grade": "10"}, headers=h)
    assert r.status_code == 200, r.text
    out = r.json()
    kinds = [s["kind"] for s in out["slides"]]
    assert kinds[0] == "title" and kinds[-1] == "end" and "poll" in kinds and "problem" in kinds and out["note"]
    assert "answer" not in json.dumps(out["slides"])  # không lộ đáp án trên slide
    a = client.get(f"/api/v1/hub/assignments/{out['id']}", headers=h).json()
    assert a["kind"] == "slides" and a["version"] == 1 and len(a["pages"]) == len(out["slides"]) == out["pages"]
    assert Image.open(io.BytesIO(client.get(f"/api/v1/hub/files/page/{out['id']}/0", headers=h).content)).size == (1600, 900)

    # AI viết ý chính: dùng đúng phần, bỏ phần lạ
    sections = client.get(f"/api/v1/hub/plans/{plan['id']}", headers=h).json()["body"]["sections"]
    sid = sections[1]["id"]
    monkeypatch.setattr(qa, "_llm_json", _fake(json.dumps({"sections": [{"id": sid, "bullets": ["Hai chuyển động thành phần độc lập"]}, {"id": "la", "bullets": ["x"]}]}, ensure_ascii=False)))
    out = client.post(f"/api/v1/hub/plans/{plan['id']}/slides", json={"ai": True}, headers=h).json()
    assert "note" not in out and any("Hai chuyển động thành phần độc lập" in (s.get("bullets") or []) for s in out["slides"])
    other = console_login(client, "thaybinh")
    assert client.post(f"/api/v1/hub/plans/{plan['id']}/slides", json={}, headers=other).status_code == 404


def test_build_deck_gioi_han_20_trang():
    plan = {"title": "Dài", "subject": "MATH", "sections": [
        {"id": f"s{i}", "title": f"P{i}", "objective": "o", "kcs": [], "items": [{"id": f"i{i}{k}", "type": "problem", "text": "t"} for k in range(5)]}
        for i in range(5)]}
    deck = library.build_deck(plan)
    assert len(deck) == library.MAX_SLIDES and deck[-1]["kind"] == "end"


# ------------------------------------------------------------------ giáo viên chụp vở → OCR → AI chấm từng bước → duyệt
OCR = {"lines": [{"text": "x + 3 = 5", "latex": "x + 3 = 5", "confidence": 0.9}, {"text": "x = 3", "latex": "x = 3", "confidence": 0.8}], "uncertain": []}


def _jpeg():
    buf = io.BytesIO()
    Image.new("RGB", (800, 600), (250, 250, 250)).save(buf, "JPEG")
    return buf.getvalue()


@pytest.fixture
def grading(monkeypatch):
    import hub.assignments.grader as gr
    import hub.assignments.jobs as jobs
    import hub.assignments.ocr as ocr
    box = {"graded": []}
    monkeypatch.setattr(ocr, "recognize_image", lambda jpeg: OCR)
    monkeypatch.setattr(jobs, "spawn", lambda fn: fn())

    def fake_grade(question, lines, subject):
        box["graded"].append(list(lines))
        return {"status": "GRADED", "first_error": 1, "final_correct": False, "summary": "Sai ở bước chuyển vế",
                "steps": [{"index": i, "latex": l, "status": "error" if i == 1 else "ok", "explain": "5 − 3 = 2" if i == 1 else ""} for i, l in enumerate(lines)]}

    monkeypatch.setattr(gr, "grade_lines", fake_grade)
    return box


def test_giao_vien_chup_vo_cham_tung_buoc_va_duyet(client, asg_env, grading):
    run = open_board_run(client, asg_env)
    h, student = asg_env["h"], asg_env["students"][0]
    r = client.post(f"/api/v1/hub/runs/{run['runId']}/teacher-photos", data={"studentId": student["id"], "questionId": "q3"},
                    files={"photo": ("vo.jpg", _jpeg(), "image/jpeg")}, headers=h)
    assert r.status_code == 200, r.text
    sub = r.json()
    assert sub["status"] == "pending_teacher" and sub["lines"] == ["x + 3 = 5", "x = 3"] and sub["ocr"] is True
    rows = client.get(f"/api/v1/hub/runs/{run['runId']}/submissions", headers=h).json()["submissions"]
    row = next(x for x in rows if x["submissionId"] == sub["submissionId"])
    assert row["byTeacher"] and row["hasPhoto"] and row["grade"]["first_error"] == 1 and row["grade"]["steps"][1]["status"] == "error"
    # sửa dòng OCR rồi chấm lại
    r = client.post(f"/api/v1/hub/submissions/{sub['submissionId']}/regrade", json={"lines": ["x + 3 = 5", "x = 2"]}, headers=h)
    assert r.status_code == 200 and grading["graded"][-1] == ["x + 3 = 5", "x = 2"]
    # duyệt điểm
    assert client.post(f"/api/v1/hub/submissions/{sub['submissionId']}/review", json={"score": 0.5}, headers=h).json()["status"] == "teacher_confirmed"
    # chụp được cả khi lượt giao đã đóng (vở thu sau giờ)
    client.post(f"/api/v1/hub/runs/{run['runId']}/close", headers=h)
    r = client.post(f"/api/v1/hub/runs/{run['runId']}/teacher-photos", data={"studentId": asg_env["students"][1]["id"], "questionId": "q3"},
                    files={"photo": ("vo.jpg", _jpeg(), "image/jpeg")}, headers=h)
    assert r.status_code == 200, r.text


def test_chup_vo_kiem_quyen_va_loai_cau(client, asg_env, grading):
    run = open_board_run(client, asg_env)
    h = asg_env["h"]
    url = f"/api/v1/hub/runs/{run['runId']}/teacher-photos"
    photo = {"photo": ("vo.jpg", _jpeg(), "image/jpeg")}
    other_h = console_login(client, "thaybinh")
    _, _, outsiders = class_with_students(client, other_h, "12B", ("Hoa",))
    assert client.post(url, data={"studentId": asg_env["students"][0]["id"], "questionId": "q3"}, files=photo, headers=other_h).status_code == 404
    assert client.post(url, data={"studentId": outsiders[0]["id"], "questionId": "q3"}, files=photo, headers=h).status_code == 404
    assert client.post(url, data={"studentId": asg_env["students"][0]["id"], "questionId": "q1"}, files=photo, headers=h).status_code == 422  # trắc nghiệm
    assert client.post(url, data={"studentId": asg_env["students"][0]["id"], "questionId": "q3"}, headers=h).status_code == 422


# ------------------------------------------------------------------ công thức trên trang ảnh (phiếu, slide)
def test_moi_cong_thuc_cua_kho_va_giao_an_mau_ve_duoc_bang_mathtext():
    from hub.assignments import sheets
    tpl = json.loads((library.Path(library.__file__).resolve().parent.parent / "data" / "plan_templates.json").read_text(encoding="utf-8"))
    formulas = [f["latex"] for b in library._data()["books"] for ch in b["chapters"] for l in ch["lessons"] for f in l["formulas"]]
    formulas += [i["latex"] for t in tpl["templates"] for s in t["body"]["sections"] for i in s["items"] if i.get("latex")]
    assert [t for t in formulas if sheets._mathtext_png(t, 30, (0, 0, 0)) is None] == []  # không công thức nào rơi về mã nguyên văn


def test_chu_hoa_hoc_va_chi_so_chu_khong_in_nghieng():
    for b, lesson, _ in _all_questions():
        for f in lesson["formulas"]:
            assert "CO_2" not in f["latex"].replace(r"\mathrm{CO_2}", ""), lesson["id"]
            for word in ("_{ms}", "_{ht}", "_{dh}", "_{pin}", "_{ich}"):
                assert word not in f["latex"], (lesson["id"], f["latex"])


def test_cong_thuc_xen_giua_cau_thanh_chu_doc_duoc():
    from hub.assignments.sheets import normalize_tex, plain
    assert plain(r"Cho $y = x^2 - 4x + 3$, $v_0 = 5$ m/s và $\frac{1}{2}mv^2$, \(\alpha = 30^\circ\), $3 \cdot 4$") == \
        "Cho y = x² - 4x + 3, v₀ = 5 m/s và (1/2)mv², α = 30°, 3 · 4"
    assert plain("Không có công thức") == "Không có công thức"
    assert normalize_tex(r"\frac{v_2}{v_1} = \gamma^{\frac{t_2 - t_1}{10}}") == r"\dfrac{v_2}{v_1} = \gamma^{(t_2 - t_1)/10}"
    assert normalize_tex(r"S = \frac12 ab") == r"S = \dfrac{1}{2} ab"


# ------------------------------------------------------------------ P10: giáo viên duyệt nội dung kho
def test_giao_vien_duyet_va_bao_sai_cau_trong_kho(client, monkeypatch):
    from hub import library_review

    a, b, c = (console_login(client, u) for u in ("cohanh", "thaybinh", "cothu"))
    qid = "phys10-nem-ngang-q3"
    assert client.post(f"/api/v1/hub/library/items/{qid}/review", json={"verdict": "error"}, headers=a).status_code == 422  # báo sai phải ghi chú
    assert client.post("/api/v1/hub/library/items/khong-co/review", json={"verdict": "ok"}, headers=a).status_code == 404
    assert client.post(f"/api/v1/hub/library/items/{qid}/review", json={"verdict": "ok"}).status_code == 401
    r = client.post(f"/api/v1/hub/library/items/{qid}/review", json={"verdict": "error", "note": "Ý b sai đơn vị"}, headers=a).json()
    assert r == {"ok": 0, "error": 1, "mine": "error", "flagged": False}
    client.post(f"/api/v1/hub/library/items/{qid}/review", json={"verdict": "error", "note": "Tầm xa tính lại"}, headers=b)
    bank = client.get("/api/v1/hub/library/bank", params={"lessonId": "phys10-nem-ngang"}, headers=c).json()["questions"]
    q = next(x for x in bank if x["id"] == qid)
    assert q["review"] == {"ok": 0, "error": 2, "mine": None, "flagged": True}
    assert qid in library_review.flagged_ids()
    # danh sách báo lỗi không lộ ai báo
    rep = client.get("/api/v1/hub/library/reviews", headers=c).json()
    item = next(x for x in rep["reports"] if x["id"] == qid)
    assert item["flagged"] and sorted(item["notes"]) == ["Tầm xa tính lại", "Ý b sai đơn vị"] and "teacher" not in json.dumps(item)
    assert rep["coverage"]["flagged"] == 1 and rep["coverage"]["questions"] >= 180
    # giáo viên khác xác nhận đúng + một người rút báo sai → hết cờ
    client.post(f"/api/v1/hub/library/items/{qid}/review", json={"verdict": "ok"}, headers=c)
    assert client.post(f"/api/v1/hub/library/items/{qid}/review", json={"verdict": None}, headers=b).json()["flagged"] is False
    # sách cũng mang trạng thái duyệt của bài và câu
    book = client.get("/api/v1/hub/library/books/phys10", headers=c).json()
    lesson = next(l for ch in book["chapters"] for l in ch["lessons"] if l["id"] == "phys10-nem-ngang")
    assert lesson["review"]["error"] == 0 and next(x for x in lesson["questions"] if x["id"] == qid)["review"]["mine"] == "ok"
    # nhóm nội dung sửa câu → phiếu cũ không tính nữa, báo cáo ghi "đã sửa"
    original = library_review._items
    def edited():
        items = original()
        items[qid] = {**items[qid], "content": {**items[qid]["content"], "text": "đã sửa"}}
        return items
    monkeypatch.setattr(library_review, "_items", edited)
    assert library_review.stats([qid])[qid] == {"ok": 0, "error": 0, "mine": None, "flagged": False}
    assert next(x for x in library_review.reports(only_open=False) if x["id"] == qid)["fixed"] is True


def test_cau_dung_sai_va_tu_luan_co_bieu_diem_trong_kho():
    tf = [q for _, _, q in _all_questions() if q["type"] == "truefalse"]
    essays = [q for _, _, q in _all_questions() if q.get("rubric")]
    assert len(tf) >= 30 and essays
    assert all(len(q["options"]) == 4 and len(q["answer"]) == 4 for q in tf)
    assert all(abs(sum(r["points"] for r in q["rubric"]) - 1) < 1e-9 for q in essays)
