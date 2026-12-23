"""Cầu nối nhận giọng nói: giao thức với bảng, gộp token, đường lỗi, trần chi phí — nhà cung cấp được thay bằng bản giả."""
import asyncio
import json
import os
import sys

import pytest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from fastapi.testclient import TestClient
from starlette.websockets import WebSocketDisconnect

from main import app
from routers import stt_ws


class FakeUp(stt_ws._Upstream):
    """Nhà cung cấp giả: ghi lại thứ nhận được, phát ra các phản hồi đặt sẵn."""

    def __init__(self, script=None):
        self.sent = []
        self.closed = False
        self.q: "asyncio.Queue[str]" = asyncio.Queue()
        self.script = script or (lambda up, data: None)

    async def send(self, data):
        self.sent.append(data)
        self.script(self, data)

    async def recv(self):
        return await self.q.get()

    async def close(self):
        self.closed = True

    def say(self, **msg):
        self.q.put_nowait(json.dumps(msg))


def tok(text, final):
    return {"text": text, "is_final": final}


def use_keys(monkeypatch, keys):
    monkeypatch.setattr(stt_ws.global_key_pool, "get_ordered_keys", lambda provider, extra_key=None: list(keys))


@pytest.fixture
def client(monkeypatch):
    use_keys(monkeypatch, ["test-key"])
    monkeypatch.delenv("STT_ENABLED", raising=False)
    monkeypatch.delenv("CORS_ORIGINS", raising=False)
    stt_ws._budget.__init__()
    return TestClient(app)


def patch_up(monkeypatch, up):
    async def fake():
        return up

    monkeypatch.setattr(stt_ws, "_connect", fake)


def test_status_follows_configuration(monkeypatch):
    c = TestClient(app)
    use_keys(monkeypatch, [])
    assert c.get("/api/v1/stt/status").json() == {"available": False, "provider": None}
    use_keys(monkeypatch, ["k"])
    assert c.get("/api/v1/stt/status").json() == {"available": True, "provider": "gemini"}
    monkeypatch.setenv("STT_ENABLED", "false")
    assert c.get("/api/v1/stt/status").json()["available"] is False


def test_not_configured_is_reported_not_hung(client, monkeypatch):
    use_keys(monkeypatch, [])
    with client.websocket_connect("/ws/stt") as ws:
        m = ws.receive_json()
        assert m["type"] == "error" and m["code"] == "not_configured"


class FakeLive:
    """Kết nối Gemini Live giả: phát lần lượt các thông báo đặt sẵn rồi im."""

    def __init__(self, messages):
        self.messages = list(messages)
        self.sent = []

    async def send(self, data):
        self.sent.append(json.loads(data))

    async def recv(self):
        if not self.messages:
            await asyncio.sleep(60)
        m = self.messages.pop(0)
        if isinstance(m, Exception):
            raise m
        return json.dumps(m)

    async def close(self):
        pass


def test_gemini_messages_become_cumulative_text():
    """Chữ tạm thay nhau, chữ chốt cộng dồn qua nhiều câu; dừng rồi mới chốt thì kết thúc."""
    live = FakeLive([
        {"serverContent": {}, "voiceActivity": {"type": "ACTIVITY_START"}},
        {"serverContent": {"interimInputTranscription": {"text": "Cho đòn"}}},
        {"serverContent": {"interimInputTranscription": {"text": "Cho đòn bẩy"}}},
        {"serverContent": {"inputTranscription": {"text": "Cho đòn bẩy."}}},
        {"serverContent": {"interimInputTranscription": {"text": "Vật 10 kg"}}},
        {"serverContent": {"inputTranscription": {"text": "Vật 10 kg."}}},
    ])

    async def run():
        up = stt_ws._GeminiUpstream(live)
        await up.send(b"\x01\x00")
        state, seen = {"final": "", "interim": ""}, []
        for i in range(5):
            if i == 4:
                await up.send("")
            msg = json.loads(await up.recv())
            stt_ws._tokens_text(msg, state)
            seen.append(((state["final"] + state["interim"]).strip(), bool(msg.get("finished"))))
        return seen

    assert asyncio.run(run()) == [("Cho đòn", False), ("Cho đòn bẩy", False), ("Cho đòn bẩy.", False), ("Cho đòn bẩy. Vật 10 kg", False), ("Cho đòn bẩy. Vật 10 kg.", True)]
    assert live.sent[0]["realtimeInput"]["audio"]["mimeType"] == "audio/pcm;rate=16000"
    assert live.sent[-1] == {"realtimeInput": {"audioStreamEnd": True}}


def test_stop_with_nothing_pending_finishes_and_closed_connection_is_an_error():
    async def run():
        up = stt_ws._GeminiUpstream(FakeLive([]))
        await up.send("")
        silent = json.loads(await asyncio.wait_for(up.recv(), 3))
        broken = json.loads(await stt_ws._GeminiUpstream(FakeLive([ConnectionError("1011")])).recv())
        return silent, broken

    silent, broken = asyncio.run(run())
    assert silent["finished"] is True and broken["error_code"]


def test_connect_skips_bad_key(monkeypatch):
    use_keys(monkeypatch, ["sai", "dung"])
    monkeypatch.setattr(stt_ws, "model_router", type(stt_ws.model_router)())
    failed, tried = [], []
    monkeypatch.setattr(stt_ws.global_key_pool, "mark_failure", lambda p, k, e: failed.append(k))
    monkeypatch.setattr(stt_ws.global_key_pool, "mark_success", lambda p, k: None)

    async def fake_open(key, model):
        tried.append(key)
        if key == "sai":
            raise RuntimeError("API key not valid. Please pass a valid API key.")
        return "up"

    monkeypatch.setattr(stt_ws, "_open_live", fake_open)
    assert asyncio.run(stt_ws._connect()) == "up"
    assert tried == ["sai", "dung"] and failed == ["sai"]  # khóa sai nghỉ, không thử lại với model kế tiếp


def test_streams_audio_up_and_cumulative_text_down(client, monkeypatch):
    up = FakeUp()
    patch_up(monkeypatch, up)
    with client.websocket_connect("/ws/stt") as ws:
        assert ws.receive_json() == {"type": "ready"}
        ws.send_bytes(b"\x01\x00" * 1600)
        up.say(tokens=[tok(" đòn", False)])
        assert ws.receive_json() == {"type": "partial", "text": "đòn"}
        up.say(tokens=[tok(" đòn", True), tok(" bẩy", False)])
        assert ws.receive_json() == {"type": "partial", "text": "đòn bẩy"}
        up.say(tokens=[tok(" bẩy", True), tok(" 50", False)])  # token đã chốt tới đúng một lần
        assert ws.receive_json() == {"type": "partial", "text": "đòn bẩy 50"}
        up.say(tokens=[tok(" 50", True), {"text": "<end>", "is_final": True}, tok(" cm", False)])  # dấu hiệu đặc biệt không thành chữ
        assert ws.receive_json() == {"type": "partial", "text": "đòn bẩy 50 cm"}
        ws.send_text(json.dumps({"type": "stop"}))
        up.say(tokens=[tok(" cm", True)], finished=True)  # chữ không đổi so với lần trước: không gửi lại partial
        assert ws.receive_json() == {"type": "final", "text": "đòn bẩy 50 cm"}
        assert ws.receive_json() == {"type": "end"}
    assert up.sent[0] == b"\x01\x00" * 1600
    assert "" in up.sent  # khung chữ rỗng báo hết âm thanh
    assert up.closed


def test_stop_returns_final_and_end(client, monkeypatch):
    up = FakeUp()
    patch_up(monkeypatch, up)
    with client.websocket_connect("/ws/stt") as ws:
        assert ws.receive_json()["type"] == "ready"
        ws.send_text(json.dumps({"type": "stop"}))
        up.say(tokens=[tok("Xin", True), tok(" chào", True)])
        assert ws.receive_json() == {"type": "partial", "text": "Xin chào"}
        up.say(tokens=[], finished=True)
        assert ws.receive_json() == {"type": "final", "text": "Xin chào"}
        assert ws.receive_json() == {"type": "end"}


def test_upstream_error_forwarded_and_closed(client, monkeypatch):
    up = FakeUp()
    patch_up(monkeypatch, up)
    with client.websocket_connect("/ws/stt") as ws:
        ws.receive_json()
        up.say(tokens=[], error_code=402, error_message="het tien")
        m = ws.receive_json()
        assert m["type"] == "error" and m["code"] == "upstream"
    assert up.closed


def test_cannot_connect_upstream(client, monkeypatch):
    async def boom():
        raise OSError("no route")

    monkeypatch.setattr(stt_ws, "_connect", boom)
    with client.websocket_connect("/ws/stt") as ws:
        assert ws.receive_json()["code"] == "upstream"


def test_concurrency_cap_and_release(client, monkeypatch):
    monkeypatch.setenv("STT_MAX_CONCURRENT", "1")
    up = FakeUp()
    patch_up(monkeypatch, up)
    with client.websocket_connect("/ws/stt") as a:
        assert a.receive_json()["type"] == "ready"
        with client.websocket_connect("/ws/stt") as b:
            m = b.receive_json()
            assert m["type"] == "error" and m["code"] == "busy"
    assert stt_ws._budget.active == 0  # đã trả chỗ
    up2 = FakeUp()
    patch_up(monkeypatch, up2)
    with client.websocket_connect("/ws/stt") as c:
        assert c.receive_json()["type"] == "ready"


def test_daily_quota_blocks_new_sessions(client, monkeypatch):
    monkeypatch.setenv("STT_DAILY_MINUTES", "1")
    stt_ws._budget._roll()
    stt_ws._budget.seconds = 60
    patch_up(monkeypatch, FakeUp())
    with client.websocket_connect("/ws/stt") as ws:
        assert ws.receive_json()["code"] == "quota"


def test_session_cap_stops_long_session(client, monkeypatch):
    monkeypatch.setenv("STT_MAX_SESSION_S", "1")
    up = FakeUp()
    patch_up(monkeypatch, up)
    import time as _t

    with client.websocket_connect("/ws/stt") as ws:
        assert ws.receive_json()["type"] == "ready"
        _t.sleep(1.2)
        ws.send_bytes(b"\x00\x00" * 160)
        assert ws.receive_json()["code"] == "too_long"
    assert up.closed


def test_origin_is_checked_when_cors_is_restricted(client, monkeypatch):
    monkeypatch.setenv("CORS_ORIGINS", "https://bang.example")
    patch_up(monkeypatch, FakeUp())
    with pytest.raises(WebSocketDisconnect):
        with client.websocket_connect("/ws/stt", headers={"origin": "https://evil.example"}) as ws:
            ws.receive_json()
    with client.websocket_connect("/ws/stt", headers={"origin": "https://bang.example"}) as ws:
        assert ws.receive_json()["type"] == "ready"


def test_client_disconnect_releases_everything(client, monkeypatch):
    up = FakeUp()
    patch_up(monkeypatch, up)
    with client.websocket_connect("/ws/stt") as ws:
        ws.receive_json()
    assert stt_ws._budget.active == 0
    assert up.closed
