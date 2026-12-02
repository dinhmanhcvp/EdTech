"""Biểu điểm từng câu tự luận: điểm câu = tổng ý, AI đánh dấu ý đạt, điểm gợi ý = tổng ý đạt / tổng, không tới học sinh."""
import json

import pytest

from hub import ai_gate
from hub.assignments.schema import Question, public_body
from routers import grade_steps as gs

RUB = [{"step": "Viết đúng t = √(2h/g)", "points": 0.25}, {"step": "Tính t = 2 s", "points": 0.25}, {"step": "Tính L = v₀t = 30 m", "points": 0.5}]


def test_schema_bieu_diem():
    q = Question.model_validate({"id": "q1", "label": "Câu 1", "type": "essay", "text": "Tính tầm xa", "answer": "L = 30", "rubric": RUB})
    assert q.points == 1.0
    with pytest.raises(Exception):
        Question.model_validate({"id": "q1", "label": "Câu 1", "type": "choice", "text": "x", "options": ["a", "b"], "answer": "0", "rubric": RUB})
    pub = public_body({"title": "t", "subject": "PHYSICS", "kind": "exam", "questions": [q.model_dump(exclude_none=True)]})
    assert "rubric" not in pub["questions"][0] and "answer" not in pub["questions"][0]


def test_ai_danh_dau_y_dat_va_tinh_diem(monkeypatch):
    ai = {"final_correct": False, "summary": "Sai bước nhân", "steps": [{"index": 0, "status": "ok"}, {"index": 1, "status": "ok"}, {"index": 2, "status": "error"}],
          "rubric": [{"index": 0, "met": True, "note": "dòng 1"}, {"index": 1, "met": True}, {"index": 2, "met": False, "note": "nhân sai"}]}
    monkeypatch.setattr(gs, "_llm_json", lambda system, user, *a, **k: (json.dumps(ai), "gemini", "m") if "Biểu điểm" in user else None)
    req = gs.GradeStepsRequest(lines=[gs.GradeLine(latex="t = \\sqrt{2h/g}"), gs.GradeLine(latex="t = 2"), gs.GradeLine(latex="L = 15 \\cdot 2 = 20")],
                               problem="Tính tầm xa", expected_answer="L = 30", rubric=RUB)
    out = gs.grade_lines(req)
    assert [r["met"] for r in out["rubric"]] == [True, True, False] and out["rubric"][2]["note"] == "nhân sai"
    assert out["rubric_score"] == 0.5 and ai_gate.suggest_score(out) == 0.5  # 0,25 + 0,25 trên 1 điểm


def test_khong_co_ai_thi_khong_tu_cham_bieu_diem(monkeypatch):
    monkeypatch.setattr(gs, "_llm_json", lambda *a, **k: None)
    out = gs.grade_lines(gs.GradeStepsRequest(lines=[gs.GradeLine(latex="t = 2")], rubric=RUB))
    assert all(r["met"] is None for r in out["rubric"]) and "rubric_score" not in out and ai_gate.suggest_score(out) is None


def test_ai_sinh_cau_kem_bieu_diem(client, monkeypatch):
    import routers.board_qa as qa
    from conftest import console_login
    out = {"questions": [{"type": "essay", "text": "Tính tầm xa", "answer": "L = 30", "level": "vd", "rubric": RUB + [{"step": "", "points": 1}]}]}
    monkeypatch.setattr(qa, "_llm_json", lambda *a, **k: (json.dumps(out, ensure_ascii=False), "gemini", "m"))
    h = console_login(client)
    qs = client.post("/api/v1/hub/library/generate", json={"subject": "PHYSICS", "topic": "Ném ngang", "count": 1}, headers=h).json()["questions"]
    assert len(qs[0]["rubric"]) == 3
    aid = client.post("/api/v1/hub/library/compose", json={"title": "x", "subject": "PHYSICS", "questions": qs}, headers=h).json()["id"]
    assert client.get(f"/api/v1/hub/assignments/{aid}", headers=h).json()["body"]["questions"][0]["points"] == 1.0
