"""Giọng đọc tiếng Việt: trả âm thanh, nhớ câu đã đọc, chặn lời dài và gọi dồn, lỗi mạng thì báo 502."""
import os
import sys

import pytest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from fastapi.testclient import TestClient

from main import app
from routers import tts


@pytest.fixture
def calls(monkeypatch):
    seen = []
    monkeypatch.setattr(tts, "_fetch", lambda text: seen.append(text) or b"mp3")
    tts._cache.clear()
    tts._recent.clear()
    yield seen
    tts._cache.clear()
    tts._recent.clear()


def say(text):
    return TestClient(app).post("/api/v1/tts", json={"text": text})


def test_reads_and_remembers(calls):
    r = say("Vật  nặng.")
    assert (r.status_code, r.headers["content-type"], r.content) == (200, "audio/mpeg", b"mp3")
    assert say("Vật nặng.").status_code == 200
    assert calls == ["Vật nặng."]


def test_rejects_long_and_blank(calls):
    assert say("a" * 201).status_code == 422
    assert say("   ").status_code == 422
    assert calls == []


def test_limit_only_counts_new_sentences(calls, monkeypatch):
    monkeypatch.setattr(tts, "NEW_PER_MINUTE", 1)
    assert say("một").status_code == 200
    assert say("hai").status_code == 429
    assert say("một").status_code == 200


def test_upstream_error(calls, monkeypatch):
    def boom(text):
        raise OSError("mất mạng")

    monkeypatch.setattr(tts, "_fetch", boom)
    assert say("ba").status_code == 502
