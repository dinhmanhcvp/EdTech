"""Sự kiện chất lượng của bảng (vòng quay "càng dùng càng tốt", đợt Q1 — xem docs/ideas/VONG_QUAY_SU_DUNG.md).

Bảng gửi một sự kiện mỗi khi một việc thành công hoặc thất bại: vẽ hình từ đề (`geo_draw`), thêm yêu cầu vào hình (`geo_req`),
đọc chữ viết tay (`ink_read`: ok = không phải sửa; sửa thì kèm cặp trước/sau), chọn mô phỏng (`route`: ok = khớp mô hình có sẵn).
Từ đó tính tỉ lệ thất bại theo phiên bản và gom các câu chưa hiểu để sửa bộ đọc / bổ sung mô hình.

Quyền riêng tư:
- `level = basic` (mặc định trên bảng): chỉ loại việc, thành công hay không, phiên bản, môn, vài số đếm. KHÔNG có chữ.
- `level = full` (giáo viên bật "kèm nội dung"): thêm chữ đã lọc (bỏ email, số điện thoại, đường dẫn; ≤ 300 ký tự).
- Không bao giờ nhận tên học sinh hay ảnh. Người gửi là giáo viên của tiết đang ghép (X-Board-Token) hoặc mã máy đã băm (bảng chưa ghép).
"""
from __future__ import annotations

import hashlib
import json
import os
import re
import unicodedata
from collections import Counter, defaultdict
from typing import Any, Dict, List, Optional

from hub import clock
from hub.db import LOCK, connect, new_id

KINDS = {
    "geo_draw": "Vẽ hình từ đề / nét vẽ",
    "geo_req": "Thêm yêu cầu vào hình đã dựng",
    "ink_read": "Đọc chữ viết tay (không phải sửa)",
    "route": "Chọn mô phỏng khớp mô hình có sẵn",
}
LEVELS = ("basic", "full")
TEXT_MAX = 300
PER_ACTOR_DAY = 2000
DAY = 86400.0

_EMAIL = re.compile(r"[\w.+-]+@[\w-]+(?:\.[\w-]+)+")
_URL = re.compile(r"(?:https?://|www\.)\S+", re.I)
_PHONE = re.compile(r"(?<!\d)(?:\+?\d[\s.-]?){8,}(?!\d)")
_SAFE = re.compile(r"^[a-z0-9_.:-]{1,40}$")


def enabled() -> bool:
    return os.getenv("QUALITY_EVENTS", "on").strip().lower() not in ("off", "false", "0")


def scrub(text: Any) -> str:
    """Lọc chữ trước khi lưu: bỏ email, đường dẫn, dãy số dài (điện thoại, mã định danh), kí tự điều khiển; gộp khoảng trắng."""
    if not isinstance(text, str):
        return ""
    t = unicodedata.normalize("NFC", text)
    t = _EMAIL.sub("[email]", t)
    t = _URL.sub("[link]", t)
    t = _PHONE.sub("[số]", t)
    t = "".join(ch if ch.isprintable() or ch == "\n" else " " for ch in t)
    t = re.sub(r"[ \t]+", " ", t).strip()
    return t[:TEXT_MAX]


def actor_of_device(device: str) -> str:
    """Mã máy (ngẫu nhiên, sinh ở trình duyệt) không lưu nguyên: băm kèm muối của máy chủ."""
    salt = os.getenv("HUB_SECRET", "") or os.getenv("ADMIN_TOKEN", "") or "quality"
    return "d_" + hashlib.sha256(f"{salt}|{device}".encode()).hexdigest()[:16]


def _meta(raw: Any) -> str:
    if not isinstance(raw, dict):
        return "{}"
    # chỉ số đếm / cờ / mã ngắn (vd. templateId, engine): không nhận chữ tự do ở đây
    clean: Dict[str, Any] = {}
    for k, v in list(raw.items())[:8]:
        key = str(k)[:30]
        if isinstance(v, bool) or (isinstance(v, (int, float)) and abs(v) < 1e9):
            clean[key] = v
        elif isinstance(v, str) and _SAFE.match(v.lower()):
            clean[key] = v[:40]
    return json.dumps(clean, ensure_ascii=False)


def _short(v: Any, n: int = 40) -> str:
    return v[:n] if isinstance(v, str) and _SAFE.match(v.lower()[:n] or "-") else ""


def record(source: str, actor: str, events: List[Dict[str, Any]], level: str = "basic") -> int:
    full = level == "full"
    now = clock.now()
    with LOCK, connect() as conn:
        used = conn.execute("SELECT COUNT(*) FROM quality_events WHERE actor=? AND at>?", (actor, now - DAY)).fetchone()[0]
        room = max(0, PER_ACTOR_DAY - used)
        rows = []
        for e in events[:50]:
            if len(rows) >= room:
                break
            if not isinstance(e, dict) or e.get("kind") not in KINDS:
                continue
            ok = e.get("ok")
            if not isinstance(ok, bool):
                continue
            text = scrub(e.get("text")) if full else ""
            alt = scrub(e.get("alt")) if full else ""
            rows.append((new_id("qe"), source, actor, e["kind"], int(ok), _short(e.get("ver"), 24), _short(e.get("subj"), 24),
                         _meta(e.get("meta")), text, alt, now))
        if rows:
            conn.executemany("INSERT INTO quality_events VALUES (?,?,?,?,?,?,?,?,?,?,?)", rows)
    return len(rows)


def _fold(t: str) -> str:
    t = unicodedata.normalize("NFD", t.lower())
    t = "".join(c for c in t if unicodedata.category(c) != "Mn").replace("đ", "d")
    return re.sub(r"\s+", " ", t).strip()


def report(days: int = 30, with_text: bool = False, top: int = 20) -> Dict[str, Any]:
    """Tỉ lệ thành công theo loại việc (cả theo phiên bản). `with_text` (chỉ quản trị): các câu thất bại hay gặp, cặp sửa chữ."""
    since = clock.now() - max(1, min(days, 365)) * DAY
    with connect() as conn:
        rows = conn.execute("SELECT kind, ok, ver, text, alt, actor FROM quality_events WHERE at>?", (since,)).fetchall()
    by_kind: Dict[str, Dict[str, Any]] = {}
    for key, label in KINDS.items():
        rs = [r for r in rows if r["kind"] == key]
        if not rs:
            continue
        vers: Dict[str, List[int]] = defaultdict(lambda: [0, 0])
        for r in rs:
            vers[r["ver"] or "?"][0] += 1
            vers[r["ver"] or "?"][1] += r["ok"]
        item: Dict[str, Any] = {
            "kind": key, "label": label, "total": len(rs), "ok": sum(r["ok"] for r in rs),
            "okRate": round(sum(r["ok"] for r in rs) / len(rs), 3), "actors": len({r["actor"] for r in rs}),
            "byVersion": [{"ver": v, "total": n, "okRate": round(k / n, 3)} for v, (n, k) in sorted(vers.items())],
        }
        if with_text:
            fails = Counter()
            sample: Dict[str, str] = {}
            for r in rs:
                if r["ok"] or not r["text"]:
                    continue
                f = _fold(r["text"])
                fails[f] += 1
                sample.setdefault(f, r["text"])
            item["topFailures"] = [{"text": sample[f], "count": c} for f, c in fails.most_common(top)]
            if key == "ink_read":
                pairs = Counter((r["text"], r["alt"]) for r in rs if not r["ok"] and r["text"] and r["alt"])
                item["topFixes"] = [{"read": a, "fixed": b, "count": c} for (a, b), c in pairs.most_common(top)]
        by_kind[key] = item
    return {"days": days, "kinds": list(by_kind.values()), "events": len(rows)}
