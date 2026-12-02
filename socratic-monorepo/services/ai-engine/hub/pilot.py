"""Đo đạc thử nghiệm với giáo viên thật: thời gian làm từng việc và góp ý. Không chứa dữ liệu học sinh.

Máy khách gửi một sự kiện khi một việc xong (`task`, thời gian ms, thành công hay bỏ dở, vài thông tin số như số câu / số học sinh).
Báo cáo: số lần, trung vị, phân vị 90 theo việc — để so với thời gian làm thủ công đo ở buổi đầu (xem docs/pilot).
"""
from __future__ import annotations

import json
import os
import statistics
from typing import Any, Dict, List, Optional

from hub import clock
from hub.db import LOCK, connect, new_id

TASKS = {
    "plan_create": "Soạn một giáo án (mở trình soạn → lưu lần đầu)",
    "slides_make": "Làm slide từ giáo án",
    "compose_sheet": "Tạo một phiếu / đề từ kho",
    "grade_one": "Chấm một bài trong vở (mở bài → chọn điểm)",
    "review_one": "Duyệt một bài ở hộp chấm",
    "pair_board": "Nhận bảng bằng điện thoại (mở trang → bảng ghép xong)",
    "assign_many": "Giao một bài cho nhiều lớp",
    "gradebook_export": "Xuất sổ điểm",
}
MAX_MS = 4 * 3600 * 1000


def enabled() -> bool:
    return os.getenv("PILOT_MODE", "on").strip().lower() not in ("off", "false", "0")


def _meta(raw: Any) -> str:
    if not isinstance(raw, dict):
        return "{}"
    # chỉ số đếm / cờ: không nhận chuỗi để không lọt tên học sinh hay nội dung bài
    clean = {str(k)[:30]: v for k, v in list(raw.items())[:8] if isinstance(v, (int, float, bool))}
    return json.dumps(clean, ensure_ascii=False)


def record(teacher_id: str, events: List[Dict[str, Any]]) -> int:
    rows = []
    for e in events[:50]:
        task, ms = e.get("task"), e.get("ms")
        if task not in TASKS or not isinstance(ms, (int, float)) or isinstance(ms, bool) or not 0 <= ms <= MAX_MS:
            continue
        rows.append((new_id("pe"), teacher_id, task, int(ms), int(bool(e.get("ok", True))), _meta(e.get("meta")), clock.now()))
    if rows:
        with LOCK, connect() as conn:
            conn.executemany("INSERT INTO pilot_events VALUES (?,?,?,?,?,?,?)", rows)
    return len(rows)


def feedback(teacher_id: str, page: str, rating: Optional[int], text: str) -> None:
    with LOCK, connect() as conn:
        conn.execute("INSERT INTO pilot_feedback VALUES (?,?,?,?,?,?)", (new_id("pf"), teacher_id, page[:80], rating, text.strip()[:2000], clock.now()))


def _pct(xs: List[int], q: float) -> int:
    xs = sorted(xs)
    return xs[min(len(xs) - 1, int(round(q * (len(xs) - 1))))]


def report(teacher_id: Optional[str] = None) -> Dict[str, Any]:
    """`teacher_id = None` → mọi giáo viên (chỉ cho quản trị)."""
    where, args = ("WHERE teacher_id=?", (teacher_id,)) if teacher_id else ("", ())
    with connect() as conn:
        ev = conn.execute(f"SELECT task, ms, ok, teacher_id FROM pilot_events {where}", args).fetchall()
        fb = conn.execute(f"SELECT page, rating, text, at FROM pilot_feedback {where} ORDER BY at DESC LIMIT 200", args).fetchall()
    tasks = []
    for key, label in TASKS.items():
        done = [r["ms"] for r in ev if r["task"] == key and r["ok"]]
        quit_ = sum(1 for r in ev if r["task"] == key and not r["ok"])
        if not done and not quit_:
            continue
        tasks.append({"task": key, "label": label, "count": len(done), "abandoned": quit_,
                      "medianS": round(statistics.median(done) / 1000, 1) if done else None,
                      "p90S": round(_pct(done, 0.9) / 1000, 1) if done else None})
    ratings = [r["rating"] for r in fb if r["rating"]]
    return {"tasks": tasks, "teachers": len({r["teacher_id"] for r in ev}), "feedback": [dict(r) for r in fb],
            "avgRating": round(sum(ratings) / len(ratings), 2) if ratings else None}
