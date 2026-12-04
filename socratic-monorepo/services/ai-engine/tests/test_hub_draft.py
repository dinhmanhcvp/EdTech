"""AI hỗ trợ soạn giáo án (nháp cả bài, gợi ý từng phần) và thư viện giáo án mẫu."""
import json

import pytest

from conftest import console_login
from formula_check import check_formula
from hub import draft as dr
from hub.schemas import LessonPlanBody
from routers.console import sim_catalog

AI_PLAN = {
    "boardContext": "Lớp đã học rơi tự do.",
    "sections": [
        {"title": "Khởi động", "objective": "Dự đoán được quỹ đạo", "minutes": 5, "kcs": ["Ném ngang", "Ném ngang"], "note": "Hỏi trước khi mở mô phỏng", "items": [
            {"type": "poll", "question": "Viên nào chạm đất trước?", "options": ["Thả rơi", "Ném ngang", "Cùng lúc"], "correct": 2},
            {"type": "sim", "templateId": "PHYS_LAB_PROJECTILE_HORIZONTAL"},
            {"type": "sim", "templateId": "MA_KHONG_CO"},
        ]},
        {"title": "Luyện tập", "objective": "Tính được tầm xa", "minutes": 40, "kcs": [], "items": [
            {"type": "formula", "latex": "$L = v_0 t$", "caption": ""},
            {"type": "problem", "text": "Tính tầm xa", "answer": "L = 20"},
            {"type": "problem", "text": "Giải thích hiện tượng", "answer": "vì trọng lực kéo vật xuống ???"},
            {"type": "poll", "question": "Hỏng", "options": ["chỉ một"]},
            {"type": "video", "url": "http://x"},
            "rác",
        ]},
    ],
}


def _fake(text):
    def call(system, user, *a, **k):
        call.seen = (system, user)
        return (text, "gemini", "m")
    return call


def test_ai_soan_nhap_duoc_lam_sach_va_khong_luu(client, monkeypatch):
    fake = _fake("```json\n" + json.dumps(AI_PLAN, ensure_ascii=False) + "\n```")
    monkeypatch.setattr(dr, "_llm_json", fake)
    h = console_login(client)
    r = client.post("/api/v1/hub/plans/draft", json={"title": "Chuyển động ném", "subject": "PHYSICS", "grade": "10", "minutes": 45, "request": "lớp yếu"}, headers=h)
    assert r.status_code == 200, r.text
    body = r.json()["body"]
    LessonPlanBody.model_validate(body)  # dùng được ngay để lưu
    assert body["title"] == "Chuyển động ném" and body["subject"] == "PHYSICS" and body["boardContext"] == "Lớp đã học rơi tự do."
    s1, s2 = body["sections"]
    assert s1["kcs"] == [{"id": "nem-ngang", "label": "Ném ngang"}] and s1["minutes"] == 5 and s1["note"] == "Hỏi trước khi mở mô phỏng"
    assert [i["type"] for i in s1["items"]] == ["poll", "sim"]  # mô phỏng ngoài danh mục bị bỏ
    assert [i["type"] for i in s2["items"]] == ["formula", "problem", "problem"]  # poll thiếu phương án, loại lạ, rác bị bỏ
    assert s2["items"][0]["latex"] == "L = v_0 t" and "caption" not in s2["items"][0]
    assert s2["items"][1]["answer"] == "L = 20" and "answer" not in s2["items"][2]  # đáp án máy không chấm được: gỡ, giữ đề
    # danh mục mô phỏng của đúng môn nằm trong lời nhắc; yêu cầu của giáo viên đi như dữ liệu
    assert "PHYS_LAB_PROJECTILE_HORIZONTAL" in fake.seen[1] and "CHEM_LAB_RATE_TEMP" not in fake.seen[1] and "lớp yếu" in fake.seen[1]
    assert client.get("/api/v1/hub/plans", headers=h).json()["plans"] == []  # nháp không tự lưu
    assert client.post("/api/v1/hub/plans", json={"body": body}, headers=h).status_code == 200


@pytest.mark.parametrize("llm,source", [(lambda *a, **k: None, "offline"), (_fake("xin lỗi, tôi không làm được"), "gemini"), (_fake('{"sections": []}'), "gemini")])
def test_khong_co_ai_hoac_tra_hong_thi_khong_bia(client, monkeypatch, llm, source):
    monkeypatch.setattr(dr, "_llm_json", llm)
    h = console_login(client)
    r = client.post("/api/v1/hub/plans/draft", json={"title": "Bài 1", "subject": "MATH"}, headers=h).json()
    assert r["body"] is None and r["source"] == source and r["note"]
    a = client.post("/api/v1/hub/plans/assist", json={"want": "problem", "title": "Bài 1", "subject": "MATH", "section": {"title": "P1", "items": []}}, headers=h).json()
    assert a["items"] == [] and a["note"]


def test_goi_y_cho_mot_phan_dang_soan(client, monkeypatch):
    h = console_login(client)
    section = {"id": "s-1", "title": "Luyện tập", "objective": "", "kcs": [], "items": [{"id": "i-1", "type": "problem", "text": "Bài cũ", "answer": "x = 9"}]}
    req = {"want": "problem", "title": "Hàm số bậc hai", "subject": "MATH", "grade": "10", "section": section}

    fake = _fake(json.dumps({"items": [{"type": "problem", "text": "Tìm đỉnh", "answer": "x = 2"}, {"type": "poll", "question": "Sai loại", "options": ["a", "b"]},
                                       {"type": "problem", "text": "B2"}, {"type": "problem", "text": "B3"}, {"type": "problem", "text": "B4"}]}))
    monkeypatch.setattr(dr, "_llm_json", fake)
    r = client.post("/api/v1/hub/plans/assist", json=req, headers=h).json()
    assert [i["text"] for i in r["items"]] == ["Tìm đỉnh", "B2", "B3"] and r["items"][0]["answer"] == "x = 2"
    assert "Bài cũ" in fake.seen[1] and "x = 9" not in fake.seen[1]  # đáp án của giáo viên không gửi cho mô hình

    monkeypatch.setattr(dr, "_llm_json", _fake('{"objective": "Tìm được đỉnh của parabol."}'))
    r = client.post("/api/v1/hub/plans/assist", json={**req, "want": "objective"}, headers=h).json()
    assert r["objective"] == "Tìm được đỉnh của parabol." and r["items"] == []

    assert client.post("/api/v1/hub/plans/assist", json={**req, "want": "video"}, headers=h).status_code == 422
    assert client.post("/api/v1/hub/plans/assist", json={**req, "section": {"x": "y" * 13000}}, headers=h).status_code == 413
    assert client.post("/api/v1/hub/plans/draft", json={"title": "x", "subject": "MATH"}).status_code == 401


def test_thu_vien_giao_an_mau_hop_le_va_dung_duoc(client):
    h = console_login(client)
    listed = client.get("/api/v1/hub/plans/templates", headers=h).json()["templates"]
    assert len(listed) >= 8 and {t["subject"] for t in listed} == {"MATH", "PHYSICS", "CHEMISTRY", "BIOLOGY"}
    sims = {s["id"]: s["engine"] for s in sim_catalog()}
    for t in listed:
        assert t["minutes"] == 45 and t["sections"] >= 3 and t["grade"] in {"10", "11", "12"}
        body = client.get(f"/api/v1/hub/plans/templates/{t['id']}", headers=h).json()["body"]
        LessonPlanBody.model_validate(body)
        items = [i for s in body["sections"] for i in s["items"]]
        assert all(s["objective"] and s.get("minutes") for s in body["sections"])
        for i in items:
            if i["type"] == "sim":
                assert sims.get(i["templateId"]) == body["subject"], (t["id"], i["templateId"])
            if i["type"] == "problem" and "answer" in i:
                assert check_formula(i["answer"], i["answer"]) is True, (t["id"], i["answer"])
            if i["type"] == "poll":
                assert "correct" in i
        assert {"poll", "problem"} <= {i["type"] for i in items}
    # mỗi lần lấy mẫu là một bản sao mã mới: hai giáo án tạo từ cùng mẫu không trùng mã
    a = client.get(f"/api/v1/hub/plans/templates/{listed[0]['id']}", headers=h).json()["body"]
    b = client.get(f"/api/v1/hub/plans/templates/{listed[0]['id']}", headers=h).json()["body"]
    assert a["sections"][0]["id"] != b["sections"][0]["id"] and a["sections"][0]["kcs"] == b["sections"][0]["kcs"]
    assert client.post("/api/v1/hub/plans", json={"body": a}, headers=h).status_code == 200
    assert client.get("/api/v1/hub/plans/templates/khong-co", headers=h).status_code == 404
    assert client.get("/api/v1/hub/plans/templates").status_code == 401


def test_mau_5512_luu_duoc_xuat_word_va_khong_toi_bang(client, monkeypatch):
    import io

    import docx

    from hub.schemas import strip_answers
    h = console_login(client)
    body = client.get("/api/v1/hub/plans/templates/phys10-nem-ngang", headers=h).json()["body"]
    body.update(grade="10", equipment="Máy chiếu; Bộ thí nghiệm ném ngang",
                objectives={"knowledge": "Nêu được tính chất độc lập của hai chuyển động thành phần", "competencies": "Giải quyết vấn đề", "qualities": "Trung thực khi đo"})
    body["sections"][0].update(content="Dự đoán viên nào chạm đất trước", product="Câu trả lời có giải thích",
                               steps={"assign": "GV chiếu câu hỏi", "perform": "HS bình chọn", "report": "2 HS giải thích", "conclude": "GV chốt"})
    plan = client.post("/api/v1/hub/plans", json={"body": body}, headers=h)
    assert plan.status_code == 200, plan.text
    pid = plan.json()["id"]
    r = client.get(f"/api/v1/hub/plans/{pid}/docx", headers=h)
    assert r.status_code == 200 and r.headers["content-type"].startswith("application/vnd.openxmlformats")
    d = docx.Document(io.BytesIO(r.content))
    text = "\n".join(p.text for p in d.paragraphs)
    for need in ("KẾ HOẠCH BÀI DẠY", "I. MỤC TIÊU", "2. Về năng lực", "II. THIẾT BỊ DẠY HỌC VÀ HỌC LIỆU", "III. TIẾN TRÌNH DẠY HỌC",
                 "a) Mục tiêu", "b) Nội dung", "c) Sản phẩm", "d) Tổ chức thực hiện", "Lớp: 10", "Trung thực khi đo", "Bộ thí nghiệm ném ngang"):
        assert need in text, need
    assert "Bước 1. Chuyển giao nhiệm vụ: GV chiếu câu hỏi" in d.tables[0].rows[1].cells[0].text
    pub = strip_answers(client.get(f"/api/v1/hub/plans/{pid}", headers=h).json()["body"])
    assert "objectives" not in pub and "steps" not in pub["sections"][0]  # trường riêng của giáo viên không tới bảng
    assert client.get(f"/api/v1/hub/plans/{pid}/docx", headers=console_login(client, "thaybinh")).status_code == 404


def test_ai_soan_nhap_dien_mau_5512(client, monkeypatch):
    plan = dict(AI_PLAN, objectives={"knowledge": "Biết ném ngang", "competencies": "GQVĐ", "qualities": "Chăm chỉ"}, equipment="Bộ thí nghiệm")
    plan["sections"] = [dict(AI_PLAN["sections"][0], content="Dự đoán", product="Câu trả lời", steps={"assign": "Chiếu câu hỏi", "perform": "Bình chọn", "report": "Giải thích", "conclude": "Chốt"})] + AI_PLAN["sections"][1:]
    fake = _fake(json.dumps(plan, ensure_ascii=False))
    monkeypatch.setattr(dr, "_llm_json", fake)
    h = console_login(client)
    body = client.post("/api/v1/hub/plans/draft", json={"title": "Ném ngang", "subject": "PHYSICS", "grade": "10"}, headers=h).json()["body"]
    assert body["grade"] == "10" and body["objectives"]["qualities"] == "Chăm chỉ" and body["equipment"] == "Bộ thí nghiệm"
    assert body["sections"][0]["steps"]["report"] == "Giải thích" and body["sections"][0]["product"] == "Câu trả lời"
    assert "Công văn 5512" in fake.seen[0]
