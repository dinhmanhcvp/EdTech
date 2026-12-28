"""Đọc tiếng Việt thành tiếng cho học sinh khiếm thị khi máy không có giọng Việt (Chrome trên Windows chỉ có giọng Anh).

`POST /api/v1/tts {text}` → `audio/mpeg`. Dùng giọng đọc của Google Dịch: không cần khóa, mỗi lần tối đa 200 kí tự (bảng tự chia câu).
shortcut: đường này của Google không có cam kết chính thức, có thể bị chặn hoặc đổi; khi đó trả 502 và bảng báo thiếu giọng. Cần chắc chắn thì thay `_fetch` bằng dịch vụ có hợp đồng.
"""
from __future__ import annotations

import threading
import time
import urllib.parse
import urllib.request
from collections import OrderedDict

from fastapi import APIRouter, HTTPException, Response
from pydantic import BaseModel, Field

router = APIRouter(prefix="/api/v1/tts", tags=["Text to speech"])

URL = "https://translate.google.com/translate_tts"
CACHE_MAX = 300  # câu; mỗi câu khoảng 50–100 KB
NEW_PER_MINUTE = 120  # câu chưa có sẵn, cho cả máy chủ: không để ai biến đây thành cổng đọc miễn phí

_cache: "OrderedDict[str, bytes]" = OrderedDict()
_lock = threading.Lock()
_recent: list[float] = []


class TtsRequest(BaseModel):
    text: str = Field(min_length=1, max_length=200)


def _fetch(text: str) -> bytes:
    query = urllib.parse.urlencode({"ie": "UTF-8", "client": "tw-ob", "tl": "vi", "q": text})
    req = urllib.request.Request(f"{URL}?{query}", headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(req, timeout=8) as res:
        if not res.headers.get_content_type().startswith("audio/"):
            raise ValueError("không phải âm thanh")
        return res.read(2_000_000)


@router.post("")
def tts(body: TtsRequest) -> Response:
    text = " ".join(body.text.split())
    if not text:
        raise HTTPException(422, "Chưa có lời để đọc.")
    with _lock:
        audio = _cache.get(text)
        if audio:
            _cache.move_to_end(text)
        else:
            now = time.monotonic()
            _recent[:] = [t for t in _recent if now - t < 60]
            if len(_recent) >= NEW_PER_MINUTE:
                raise HTTPException(429, "Đang có quá nhiều câu chờ đọc, thử lại sau ít phút.")
            _recent.append(now)
    if not audio:
        try:
            audio = _fetch(text)
        except Exception as e:  # mạng, bị chặn, trả về trang lỗi
            print(f"[tts] không lấy được giọng đọc: {type(e).__name__}")
            raise HTTPException(502, "Chưa lấy được giọng đọc tiếng Việt.") from e
        with _lock:
            _cache[text] = audio
            while len(_cache) > CACHE_MAX:
                _cache.popitem(last=False)
    return Response(audio, media_type="audio/mpeg", headers={"Cache-Control": "no-store"})
