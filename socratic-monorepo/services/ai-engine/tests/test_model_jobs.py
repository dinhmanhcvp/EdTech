"""Việc "nhờ dựng mô hình": ai được gửi, trần, và agent không tự quyết mã / từ khóa / nguồn."""
import base64
import json
from pathlib import Path

import pytest
from conftest import console_login, live_board

from hub import model_agent

SPEC = json.loads((Path(__file__).parents[3] / "apps/teacher-board/src/utils/userModels/mayEpThuyLuc.json").read_text(encoding="utf-8"))
ADMIN = {"X-Admin-Token": "quan-tri-thu"}
URL = "/api/v1/hub/models"
PAGE = {"url": "https://vi.wikipedia.org/wiki/X", "title": "X", "text": "Áp suất được truyền nguyên vẹn theo mọi hướng trong chất lỏng."}


@pytest.fixture(autouse=True)
def env(monkeypatch):
    monkeypatch.setenv("ADMIN_TOKEN", "quan-tri-thu")
    monkeypatch.setattr(model_agent, "research", lambda keyword, titles: [PAGE])


def fake_ask(monkeypatch):
    def ask(prompt, system, spend, feature="grade", max_tokens=0):
        spend()
        if feature == "tutor":
            return {"vi": ["X"], "en": []}
        if feature == "qa":
            assert "F1*S2/S1" not in prompt  # người viết phép thử không thấy công thức của bản dựng
            return {"checks": [{"set": {"F1": 10, "S1": 1, "S2": 10}, "expect": "F2", "equals": 100}, {"expect": "khong_co", "set": {}, "equals": 1}]}
        return {**SPEC, "id": "../x", "keywords": ["luc"], "glb": "https://xau.example/a.glb",
                "sources": [{"url": PAGE["url"], "quote": "Áp suất được truyền nguyên vẹn", "supports": "p"},
                            {"url": PAGE["url"], "quote": "câu này không có trong trang", "supports": "bịa"}]}

    monkeypatch.setattr(model_agent, "_ask", ask)


def test_gui_soan_nop(client, monkeypatch):
    fake_ask(monkeypatch)
    assert client.post(f"{URL}/requests", json={"keyword": "máy nén khí"}).status_code == 401
    _, board = live_board(client, console_login(client))
    assert client.post(f"{URL}/requests", json={"keyword": "gọi 0912345678"}, headers=board).status_code == 422
    job = client.post(f"{URL}/requests", json={"keyword": "Máy nén  khí"}, headers=board).json()
    assert job["state"] == "queued"
    assert client.post(f"{URL}/requests", json={"keyword": "máy nén khí"}, headers=board).json()["asks"] == 2

    assert client.post(f"{URL}/jobs/claim").status_code == 403
    assert client.post(f"{URL}/jobs/claim", headers=ADMIN).json()["job"]["id"] == job["id"]
    assert client.post(f"{URL}/jobs/claim", headers=ADMIN).json()["job"] is None
    path = f"{URL}/jobs/{job['id']}"
    assert client.post(f"{path}/draft", json={}, headers=ADMIN).status_code == 503  # công tắc mặc định tắt
    monkeypatch.setenv("MODEL_AGENT", "on")
    spec = client.post(f"{path}/draft", json={}, headers=ADMIN).json()["spec"]
    assert spec["id"] == "may-nen-khi" and spec["keywords"] == ["may nen khi"] and "glb" not in spec
    assert [s["supports"] for s in spec["sources"]] == ["p"]
    assert spec["checks"][-1]["equals"] == 100 and len(spec["checks"]) == len(SPEC["checks"]) + 1
    fixed = client.post(f"{path}/draft", json={"errors": ["thanh F1 không đổi gì"]}, headers=ADMIN).json()["spec"]
    assert fixed["id"] == "may-nen-khi" and fixed["keywords"] == ["may nen khi"]

    glb = base64.b64encode(b"glTF" + bytes(40)).decode()
    assert client.post(f"{path}/finish", json={"glb": glb}, headers=ADMIN).json()["state"] == "draft"
    listed = client.get(f"{URL}/jobs", headers=ADMIN).json()["jobs"][0]
    assert (listed["state"], listed["calls"], listed["modelVersion"]) == ("submitted", 4, 1)
    assert client.get(URL).json() == {"models": []}  # vẫn phải có người duyệt


def test_tran_ngay_va_tran_luot_goi(client, monkeypatch):
    fake_ask(monkeypatch)
    monkeypatch.setenv("MODEL_AGENT", "on")
    monkeypatch.setenv("MODEL_JOBS_PER_TEACHER", "1")
    monkeypatch.setenv("MODEL_JOB_CALLS", "2")
    _, board = live_board(client, console_login(client))
    job = client.post(f"{URL}/requests", json={"keyword": "con lăn kép"}, headers=board).json()
    assert client.post(f"{URL}/requests", json={"keyword": "bơm chân không"}, headers=board).status_code == 429
    client.post(f"{URL}/jobs/claim", headers=ADMIN)
    spec = client.post(f"{URL}/jobs/{job['id']}/draft", json={}, headers=ADMIN).json()["spec"]
    assert "Chưa có phép thử độc lập." in spec["assumptions"]
    assert client.post(f"{URL}/jobs/{job['id']}/draft", json={"errors": ["x"]}, headers=ADMIN).status_code == 502
    assert client.post(f"{URL}/jobs/{job['id']}/fail", json={"reason": "hết lượt"}, headers=ADMIN).json()["state"] == "failed"


def test_khoa_hong_thi_thu_khoa_khac_va_khong_tinh_luot(monkeypatch):
    from llm import gemini_rest
    from llm.key_pool import global_key_pool

    monkeypatch.setattr(global_key_pool, "get_ordered_keys", lambda provider: ["hong", "tot"])
    monkeypatch.setattr(global_key_pool, "mark_failure", lambda *a: None)
    used = []

    def generate(model, key, parts, timeout, **kw):
        if key == "hong":
            raise RuntimeError("HTTP Error 401: API key not valid")
        return '```json\n{"a": 1}\n```'

    monkeypatch.setattr(gemini_rest, "generate", generate)
    for _ in range(3):
        assert model_agent._ask("p", "s", lambda: used.append(1), feature="qa") == {"a": 1}
    assert len(used) <= 6  # mỗi lần nhiều nhất một lượt cho khóa hỏng trước khi bị bỏ qua


def test_tra_cuu_chi_lay_bai_de_xuat_tu_nguon_cho_phep(monkeypatch):
    asked = []

    def page(host, title):
        asked.append((host, title))
        return {"url": f"https://{host}/wiki/{title}", "title": title, "text": "" if title == "Bình thông nhau" else "nội dung"}

    monkeypatch.undo()
    monkeypatch.setattr(model_agent, "_page", page)
    got = model_agent.research("bình thông nhau", {"vi": ["Thủy tĩnh học", "a|b", 7], "en": "hỏng", "xau.example": ["x"]})
    assert [p["title"] for p in got] == ["Thủy tĩnh học"]
    assert {h for h, _ in asked} == {"vi.wikipedia.org", "en.wikipedia.org"}
