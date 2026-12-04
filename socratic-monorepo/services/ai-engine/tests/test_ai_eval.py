"""Bộ đo chất lượng AI chấm bài + cổng duyệt hàng loạt theo AI."""
import json

import pytest

from hub import ai_gate
from tools_library import ai_eval


def test_qwk_va_cer():
    assert ai_eval.qwk([0, 0.5, 1, 1], [0, 0.5, 1, 1]) == 1.0
    assert ai_eval.qwk([0, 0, 1, 1], [1, 1, 0, 0]) < 0
    assert ai_eval.cer("x = 2", "x=2") == 0.0
    assert ai_eval.cer("abcd", "abxd") == 0.25


def test_goi_y_diem_khop_ban_trang_quan_ly():
    steps = [{"index": i} for i in range(4)]
    assert ai_gate.suggest_score(None) is None
    assert ai_gate.suggest_score({"status": "OFFLINE", "steps": steps, "first_error": None}) is None
    assert ai_gate.suggest_score({"status": "GRADED", "steps": steps, "first_error": None, "final_correct": True}) == 1.0
    assert ai_gate.suggest_score({"status": "GRADED", "steps": steps, "first_error": 2}) == 0.5
    assert ai_gate.suggest_score({"status": "GRADED", "steps": steps, "first_error": 0}) == 0.0


def test_danh_gia_tren_bo_mau():
    rows = [{"photo": f"{i}.jpg", "question": "Giải x + 3 = 5", "answer": "x = 2", "photo_bytes": b"", "teacher_score": t, "teacher_lines": "x + 3 = 5 | x = 2"}
            for i, t in enumerate([1, 1, 0.5, 0])]
    outs = iter([None, 0, 2, 1])  # AI: lỗi đầu tiên tại bước … (None = đúng hết) → 1, 0, 1(2/2), 0.5

    def grade(q, lines, subject):
        fe = next(outs)
        return {"status": "GRADED", "first_error": fe, "steps": [{}, {}], "final_correct": fe is None}

    res = ai_eval.evaluate(rows, lambda b: {"lines": [{"latex": "x + 3 = 5"}, {"latex": "x = 2"}]}, grade)
    m = res["metrics"]
    assert m["n"] == 4 and m["exact"] == 0.25 and m["mae"] == 0.5 and m["ocr_cer_median"] == 0.0 and res["passed"] is False


def test_cong_duyet_hang_loat(client, tmp_path, monkeypatch):
    from conftest import console_login
    h = console_login(client)
    st = client.get("/api/v1/hub/desk/ai-status", headers=h).json()
    assert st["batchApprove"] is False and st["evaluation"] is None
    r = client.post("/api/v1/hub/desk/review-batch", json={"items": [{"submissionId": "x", "score": 1}], "source": "ai"}, headers=h)
    assert r.status_code == 403 and r.json()["detail"] == "batch_ai_locked"
    # giáo viên tự chấm hàng loạt (không theo AI) vẫn được
    assert client.post("/api/v1/hub/desk/review-batch", json={"items": [{"submissionId": "x", "score": 1}]}, headers=h).status_code == 200
    f = tmp_path / "kq.json"
    f.write_text(json.dumps({"at": 1, "metrics": {"n": 250, "exact": 0.8, "within_quarter": 0.95, "qwk": 0.82}}), encoding="utf-8")
    monkeypatch.setenv("AI_EVAL_RESULT", str(f))
    st = client.get("/api/v1/hub/desk/ai-status", headers=h).json()
    assert st["batchApprove"] is True and st["evaluation"]["passed"] is True
    f.write_text(json.dumps({"at": 1, "metrics": {"n": 120, "exact": 0.9, "within_quarter": 0.99, "qwk": 0.9}}), encoding="utf-8")
    assert client.get("/api/v1/hub/desk/ai-status", headers=h).json()["batchApprove"] is False  # chưa đủ 200 bài
