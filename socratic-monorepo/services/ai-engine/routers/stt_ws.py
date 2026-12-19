"""Cầu nối nhận giọng nói thời gian thực: bảng ↔ AI Engine ↔ nhà cung cấp STT (hiện là Soniox `stt-rt-v6`).

Vì sao qua máy chủ: khóa API không rời máy chủ; một chỗ đặt trần chi phí; đổi nhà cung cấp không đụng bảng.

Giao thức với bảng (`WS /ws/stt`):
  bảng → máy chủ   khung nhị phân = PCM s16le, 16 kHz, 1 kênh;  văn bản `{"type":"stop"}` = hết nói
  máy chủ → bảng   `{"type":"ready"}` (nhà cung cấp đã nối, bắt đầu gửi âm thanh được)
                   `{"type":"partial","text":…}` TOÀN BỘ chữ từ lúc bắt đầu (đã chốt + tạm); gửi khi chữ đổi
                   `{"type":"final","text":…}` chữ chốt cuối (sau `stop` hoặc khi nhà cung cấp kết thúc), rồi `{"type":"end"}`
                   `{"type":"error","code":not_configured|busy|quota|upstream|too_long,"message":…}` rồi đóng
`GET /api/v1/stt/status` → `{available, provider}`: bảng hỏi trước để khỏi mở micro rồi mới biết không dùng được.

Trần chi phí (đặt bằng biến môi trường): STT_MAX_CONCURRENT (2), STT_MAX_SESSION_S (600 giây/phiên), STT_DAILY_MINUTES (600 phút/ngày).
Chưa đặt SONIOX_API_KEY → `available:false` và socket trả `not_configured`: bảng tự dùng nhận giọng nói của Chrome.
"""
from __future__ import annotations

import asyncio
import json
import os
import re
import time
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, WebSocket, WebSocketDisconnect

router = APIRouter(tags=["Speech to text"])

SONIOX_URL = "wss://stt-rt.soniox.com/transcribe-websocket"
BYTES_PER_SECOND = 16000 * 2  # PCM s16le mono 16 kHz
STOP_GRACE_S = 3.0

# Thuật ngữ giúp nhận đúng từ chuyên môn (nạp vào `context.terms` của nhà cung cấp)
TERMS: List[str] = [
    "đòn bẩy", "cánh tay đòn", "điểm tựa", "mômen lực", "kilôgam", "xen-ti-mét", "niutơn", "định luật Newton", "lực đẩy Archimedes",
    "thấu kính hội tụ", "thấu kính phân kì", "con lắc đơn", "dao động điều hòa", "mạch điện", "điện trở", "cường độ dòng điện",
    "parabol", "hình chóp", "hình lăng trụ", "đường tròn ngoại tiếp", "tam giác cân", "hình thang", "đạo hàm", "tích phân",
    "nguyên tử", "liên kết cộng hóa trị", "phương trình hóa học", "axit", "bazơ", "quang hợp", "nhiễm sắc thể", "Socratic",
]


def _int_env(name: str, default: int) -> int:
    try:
        return max(1, int(os.getenv(name, "") or default))
    except ValueError:
        return default


def _api_key() -> str:
    return (os.getenv("SONIOX_API_KEY") or "").strip()


def _enabled() -> bool:
    return os.getenv("STT_ENABLED", "true").lower() not in ("0", "false", "no") and bool(_api_key())


# ---------------------------------------------------------------- trần chi phí (trong bộ nhớ, đủ cho một máy chủ)
class _Budget:
    def __init__(self) -> None:
        self.active = 0
        self.day = ""
        self.seconds = 0.0

    def _roll(self) -> None:
        today = time.strftime("%Y-%m-%d")
        if today != self.day:
            self.day, self.seconds = today, 0.0

    def try_open(self) -> Optional[str]:
        self._roll()
        if self.active >= _int_env("STT_MAX_CONCURRENT", 2):
            return "busy"
        if self.seconds >= _int_env("STT_DAILY_MINUTES", 600) * 60:
            return "quota"
        self.active += 1
        return None

    def add(self, seconds: float) -> bool:
        """cộng thời lượng âm thanh; False khi đã chạm trần ngày"""
        self._roll()
        self.seconds += seconds
        return self.seconds < _int_env("STT_DAILY_MINUTES", 600) * 60

    def close(self) -> None:
        self.active = max(0, self.active - 1)


_budget = _Budget()


def _origin_ok(origin: Optional[str]) -> bool:
    allowed = [o.strip() for o in os.getenv("CORS_ORIGINS", "*").split(",") if o.strip()]
    regex = os.getenv("CORS_ORIGIN_REGEX") or ""
    if "*" in allowed:
        return True
    if not origin:
        return True  # công cụ dòng lệnh / kiểm thử không gửi Origin; trình duyệt luôn gửi
    return origin in allowed or bool(regex and re.fullmatch(regex, origin))


# ---------------------------------------------------------------- nhà cung cấp
class _Upstream:
    """Khuôn tối thiểu của kết nối tới nhà cung cấp (để kiểm thử thay bằng bản giả)."""

    async def send(self, data: Any) -> None:  # bytes hoặc str
        raise NotImplementedError

    async def recv(self) -> str:
        raise NotImplementedError

    async def close(self) -> None:
        raise NotImplementedError


class _SonioxUpstream(_Upstream):
    def __init__(self, ws: Any) -> None:
        self._ws = ws

    async def send(self, data: Any) -> None:
        await self._ws.send(data)

    async def recv(self) -> str:
        m = await self._ws.recv()
        return m if isinstance(m, str) else m.decode("utf-8", "ignore")

    async def close(self) -> None:
        await self._ws.close()


def _soniox_config(key: str) -> Dict[str, Any]:
    return {
        # khóa gửi ở tiêu đề Authorization; trường api_key chỉ là dự phòng tới 15/01/2027 (nhà cung cấp báo sẽ bỏ) — bỏ sau khi đã chạy thật
        "api_key": key,
        "model": os.getenv("SONIOX_MODEL", "stt-rt-v6"),
        "audio_format": "pcm_s16le",
        "sample_rate": 16000,
        "num_channels": 1,
        "language_hints": ["vi"],
        "context": {
            "general": [{"key": "domain", "value": "Giáo dục"}, {"key": "topic", "value": "Giáo viên THPT giảng bài Vật lí, Hóa học, Sinh học, Toán"}],
            "terms": TERMS,
        },
    }


async def _connect(key: str) -> _Upstream:
    import websockets  # nhập muộn: máy không dùng STT không cần thư viện này

    ws = await websockets.connect(SONIOX_URL, additional_headers={"Authorization": f"Bearer {key}"}, max_size=None, open_timeout=8)
    try:
        await ws.send(json.dumps(_soniox_config(key)))
    except Exception:
        await ws.close()
        raise
    return _SonioxUpstream(ws)


# ---------------------------------------------------------------- HTTP
@router.get("/api/v1/stt/status")
def stt_status() -> Dict[str, Any]:
    return {"available": _enabled(), "provider": "soniox" if _enabled() else None}


# ---------------------------------------------------------------- WebSocket
async def _safe_send(ws: WebSocket, msg: Dict[str, Any]) -> bool:
    try:
        await ws.send_text(json.dumps(msg, ensure_ascii=False))
        return True
    except Exception:
        return False


def _tokens_text(msg: Dict[str, Any], state: Dict[str, str]) -> bool:
    """Gộp token của một phản hồi vào trạng thái; trả True nếu chữ hiển thị đổi. Token đã chốt chỉ tới một lần; token tạm thay mỗi lần."""
    before = state["final"] + state["interim"]
    interim = ""
    for tok in msg.get("tokens") or []:
        text = str(tok.get("text", ""))
        if re.fullmatch(r"<[^>]*>", text.strip()):  # dấu hiệu đặc biệt của nhà cung cấp (ví dụ kết điểm), không phải lời
            continue
        if tok.get("is_final"):
            state["final"] += text
        else:
            interim += text
    state["interim"] = interim
    return before != state["final"] + state["interim"]


@router.websocket("/ws/stt")
async def stt_socket(ws: WebSocket) -> None:
    if not _origin_ok(ws.headers.get("origin")):
        await ws.close(code=4403)
        return
    await ws.accept()
    if not _enabled():
        await _safe_send(ws, {"type": "error", "code": "not_configured", "message": "Máy chủ chưa bật nhận giọng nói chuyên dụng."})
        await ws.close(code=4503)
        return
    refuse = _budget.try_open()
    if refuse:
        await _safe_send(ws, {"type": "error", "code": refuse, "message": "Đang bận hoặc hết hạn mức nhận giọng nói hôm nay." if refuse == "quota" else "Máy chủ đang bận nhận giọng nói."})
        await ws.close(code=4429)
        return

    up: Optional[_Upstream] = None
    started = time.monotonic()
    state = {"final": "", "interim": ""}
    shown = ""
    flags = {"stopping": False, "error": False}
    audio_s = 0.0
    try:
        try:
            up = await _connect(_api_key())
        except Exception:
            await _safe_send(ws, {"type": "error", "code": "upstream", "message": "Không nối được nhà cung cấp nhận giọng nói."})
            return
        await _safe_send(ws, {"type": "ready"})

        async def pump_up() -> None:
            nonlocal audio_s
            while True:
                msg = await ws.receive()
                if msg.get("type") == "websocket.disconnect":
                    return
                data = msg.get("bytes")
                if data:
                    audio_s += len(data) / BYTES_PER_SECOND
                    if not _budget.add(len(data) / BYTES_PER_SECOND):
                        flags["error"] = True
                        await _safe_send(ws, {"type": "error", "code": "quota", "message": "Hết hạn mức nhận giọng nói hôm nay."})
                        return
                    if time.monotonic() - started > _int_env("STT_MAX_SESSION_S", 600):
                        flags["error"] = True
                        await _safe_send(ws, {"type": "error", "code": "too_long", "message": "Phiên nghe đã quá dài, bật mic lại."})
                        return
                    await up.send(data)  # type: ignore[union-attr]
                    continue
                text = msg.get("text")
                if text:
                    try:
                        if json.loads(text).get("type") == "stop":
                            flags["stopping"] = True
                            await up.send("")  # type: ignore[union-attr]  # khung chữ rỗng = hết âm thanh, nhà cung cấp trả nốt rồi kết thúc
                            return
                    except ValueError:
                        pass

        async def pump_down() -> None:
            nonlocal shown
            while True:
                raw = await up.recv()  # type: ignore[union-attr]
                try:
                    msg = json.loads(raw)
                except ValueError:
                    continue
                if msg.get("error_code"):
                    flags["error"] = True
                    await _safe_send(ws, {"type": "error", "code": "upstream", "message": str(msg.get("error_message") or "Lỗi nhà cung cấp nhận giọng nói.")})
                    return
                if _tokens_text(msg, state):
                    text = (state["final"] + state["interim"]).strip()
                    if text != shown:
                        shown = text
                        if not await _safe_send(ws, {"type": "partial", "text": text}):
                            return
                if msg.get("finished"):
                    await _safe_send(ws, {"type": "final", "text": state["final"].strip() or shown})
                    await _safe_send(ws, {"type": "end"})
                    return

        t_up = asyncio.create_task(pump_up())
        t_down = asyncio.create_task(pump_down())
        try:
            await asyncio.wait({t_up, t_down}, return_when=asyncio.FIRST_COMPLETED)
            if t_up.done() and not t_down.done() and flags["stopping"] and not flags["error"]:
                await asyncio.wait({t_down}, timeout=STOP_GRACE_S)
                if not t_down.done():  # nhà cung cấp không kết thúc kịp: trả chữ đang có
                    await _safe_send(ws, {"type": "final", "text": (state["final"] + state["interim"]).strip()})
                    await _safe_send(ws, {"type": "end"})
        finally:
            for t in (t_up, t_down):
                if not t.done():
                    t.cancel()
            await asyncio.gather(t_up, t_down, return_exceptions=True)
    except WebSocketDisconnect:
        pass
    except Exception:
        await _safe_send(ws, {"type": "error", "code": "upstream", "message": "Nhận giọng nói gặp lỗi."})
    finally:
        _budget.close()
        if up is not None:
            try:
                await up.close()
            except Exception:
                pass
        try:
            await ws.close()
        except Exception:
            pass
