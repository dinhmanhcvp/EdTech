"""Lời chưa hiểu → câu lệnh chuẩn: không bịa số, lời giảng trả rỗng, AI hỏng thì không làm gì."""
import json
import os
import sys

import pytest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from fastapi.testclient import TestClient

from main import app
from routers import voice_rephrase as vr

BOARD = {"model": {"title": "Mặt phẳng nghiêng", "controls": [{"label": "Góc nghiêng", "value": 30, "unit": "°"}]}}


@pytest.mark.parametrize("reply, want", [
    ('{"commands":["đặt Góc nghiêng bằng 45 độ."]}', ["đặt Góc nghiêng bằng 45 độ"]),
    ('{"commands":["đặt Góc nghiêng bằng 60 độ"]}', []),  # số không ai nói
    ('{"commands":["giảm Góc nghiêng", "đặt Góc nghiêng bằng 60 độ"]}', []),  # một câu hỏng thì bỏ cả bộ
    ('{"commands":["đặt Góc nghiêng bằng 30 độ"]}', []),  # số đang có trên bảng cũng không tự đặt lại
    ('{"commands":[]}', []),
    ("không phải JSON", []),
    (None, []),
])
def test_commands_are_checked_before_reaching_the_board(monkeypatch, reply, want):
    monkeypatch.setattr(vr, "_llm_json", lambda *a, **k: (reply, "gemini", "m") if reply else None)
    r = TestClient(app).post("/api/v1/canvas/voice-rephrase", json={"text": "dốc lên cỡ 45 độ coi", "board": BOARD})
    assert r.status_code == 200 and r.json()["commands"] == want


@pytest.mark.parametrize("text", ["nếu tăng góc lên 45 độ thì sao", "góc càng lớn thì vật trượt càng nhanh", "bây giờ cô sẽ cho vật chạy", "người lớn nặng khoảng 60 kg", "gia tốc rơi tự do ở mặt đất khoảng 9,8", "các bạn chạy lên đây"])
def test_teaching_talk_never_reaches_the_ai(monkeypatch, text):
    monkeypatch.setattr(vr, "_llm_json", lambda *a, **k: pytest.fail("không được gọi AI"))
    assert TestClient(app).post("/api/v1/canvas/voice-rephrase", json={"text": text, "board": BOARD}).json()["commands"] == []


def test_a_crash_in_the_ai_call_is_silent(monkeypatch):
    def boom(*a, **k):
        raise RuntimeError("x")

    monkeypatch.setattr(vr, "_llm_json", boom)
    r = TestClient(app).post("/api/v1/canvas/voice-rephrase", json={"text": "dốc lên coi", "board": {}})
    assert r.json() == {"commands": [], "source": "offline"}
