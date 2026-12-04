"""Câu Đúng/Sai nhiều ý (định dạng đề mới), quick-key, phiếu in, bảng đặc tả và đề Word kèm đáp án."""
import io

import docx
import pytest

from conftest import class_with_students, console_login
from hub.assignments import grader
from hub.assignments.schema import Question, quick_key

TF = {"type": "truefalse", "text": "Vật ném ngang từ độ cao 20 m với v₀ = 15 m/s (g = 10 m/s²).",
      "options": ["Thời gian rơi là 2 s.", "Tầm xa là 20 m.", "Thời gian rơi phụ thuộc v₀.", "Quỹ đạo là một nhánh parabol."], "answer": "1001", "level": "th",
      "kcLabel": "Chuyển động ném ngang"}


def test_schema_va_cham_tung_phan():
    Question.model_validate({**{k: v for k, v in TF.items() if k != "kcLabel"}, "id": "q1", "label": "Câu 1"})
    for bad in ("101", "10a1", ""):
        with pytest.raises(Exception):
            Question.model_validate({**{k: v for k, v in TF.items() if k != "kcLabel"}, "answer": bad, "id": "q1", "label": "Câu 1"})
    assert [grader.grade_truefalse(m, "1001") for m in ("1001", "1000", "1100", "0110", "0110"[::-1], "????")] == [1.0, 0.5, 0.25, 0.0, 0.0, 0.0]
    assert grader.grade_truefalse("1101", "1001") == 0.5 and grader.grade_truefalse("1", "1001") is None
    assert grader.grade_truefalse("10", "11") == 0.5  # khác 4 ý: tỉ lệ


def test_quick_key_dung_sai():
    qs = quick_key("1B 2: ĐSSĐ 3= 12")
    assert qs[1]["type"] == "truefalse" and qs[1]["answer"] == "1001" and len(qs[1]["options"]) == 4


def test_hoc_sinh_lam_dung_sai_va_de_word_co_bang_dac_ta(client):
    h = console_login(client)
    cid, hub_class, students = class_with_students(client, h)
    choice = {"type": "choice", "text": "Gia tốc rơi tự do gần bằng", "options": ["9,8 m/s²", "1 m/s²", "98 m/s²", "0"], "answer": "0", "level": "nb", "kcLabel": "Rơi tự do"}
    essay = {"type": "essay", "text": "Tính tầm xa.", "answer": "L = 30", "level": "vd", "kcLabel": "Chuyển động ném ngang", "points": 2}
    r = client.post("/api/v1/hub/library/compose", json={"title": "Kiểm tra 15 phút", "subject": "PHYSICS", "kind": "exam", "questions": [choice, TF, essay]}, headers=h)
    assert r.status_code == 200, r.text
    aid = r.json()["id"]
    a = client.get(f"/api/v1/hub/assignments/{aid}", headers=h).json()
    assert [q.get("level") for q in a["body"]["questions"]] == ["nb", "th", "vd"]
    run = client.post("/api/v1/hub/desk/assign", json={"assignmentId": aid, "classIds": [cid]}, headers=h).json()["runs"][0]
    st = students[0]
    ans = client.post(f"/api/v1/hub/runs/{run['runId']}/answers", json={"questionId": "q2", "version": 1, "requestId": "t1", "text": "1000"}, headers=st["headers"])
    # đề kiểm tra: học sinh chưa biết điểm tới khi thu bài; thầy cô thấy ngay 0,5 (3/4 ý đúng)
    assert ans.status_code == 200 and ans.json()["status"] == "graded" and ans.json()["score"] is None and ans.json()["hidden"] is True
    grid = client.get(f"/api/v1/hub/runs/{run['runId']}/submissions", headers=h).json()["submissions"]
    assert [g["score"] for g in grid if g["questionId"] == "q2"] == [0.5]
    bad = client.post(f"/api/v1/hub/runs/{run['runId']}/answers", json={"questionId": "q2", "version": 1, "requestId": "t2", "text": "10"}, headers=st["headers"])
    assert bad.status_code == 422
    # đề Word: ba phần, đáp án Đ/S, quy tắc chấm, bảng đặc tả
    w = client.get(f"/api/v1/hub/assignments/{aid}/docx", headers=h)
    assert w.status_code == 200
    d = docx.Document(io.BytesIO(w.content))
    text = "\n".join(p.text for p in d.paragraphs)
    for need in ("ĐỀ KIỂM TRA", "PHẦN I.", "PHẦN II.", "PHẦN IV.", "a) Thời gian rơi là 2 s.", "ĐÁP ÁN VÀ BIỂU ĐIỂM", "BẢNG ĐẶC TẢ", "đúng 1 ý 0,1 điểm"):
        assert need in text, need
    key = d.tables[0]
    assert "a) Đ  b) S  c) S  d) Đ" in key.rows[2].cells[1].text and key.rows[1].cells[1].text == "A"
    spec = d.tables[1]
    rows = {spec.rows[i].cells[1].text: [c.text for c in spec.rows[i].cells] for i in range(1, len(spec.rows))}
    assert rows["Chuyển động ném ngang"][3] == "1 câu (1 đ)" and rows["Chuyển động ném ngang"][4] == "1 câu (2 đ)" and rows["Rơi tự do"][2] == "1 câu (1 đ)"
    assert client.get(f"/api/v1/hub/assignments/{aid}/docx", headers=console_login(client, "thaybinh")).status_code == 404


def test_ai_sinh_cau_dung_sai(client, monkeypatch):
    import json

    import routers.board_qa as qa
    out = {"questions": [dict(TF, kcLabel=None), {"type": "truefalse", "text": "x", "options": ["a", "b", "c", "d"], "answer": "12"}]}
    monkeypatch.setattr(qa, "_llm_json", lambda *a, **k: (json.dumps(out, ensure_ascii=False), "gemini", "m"))
    h = console_login(client)
    qs = client.post("/api/v1/hub/library/generate", json={"subject": "PHYSICS", "topic": "Ném ngang", "count": 2}, headers=h).json()["questions"]
    assert [q["type"] for q in qs] == ["truefalse"] and qs[0]["answer"] == "1001"  # câu đáp án hỏng bị bỏ
