"""Hàng việc "nhờ dựng mô hình": giáo viên gửi từ khóa → tiến trình dựng nhận việc → agent soạn bản vẽ (hub/model_agent.py)
→ tiến trình dựng Blender + cổng máy → nộp thành bản nháp chờ duyệt (hub/models.py). Không có bước nào tự đưa lên bảng.
"""
from __future__ import annotations

import json
import os
import re
import secrets
import unicodedata
from typing import Any, Dict, List, Optional

from hub import clock, model_agent, models
from hub.db import LOCK, connect
from hub.quality import scrub

STALE_S = 900  # việc đang dựng quá lâu (tiến trình chết giữa chừng) được nhận lại
DAY_S = 86400


def _cap(env: str, default: int) -> int:
    raw = os.getenv(env, "")
    return int(raw) if raw.isdigit() else default


def fold(text: str) -> str:
    """Giống `fold` ở utils/presets (bỏ dấu, chữ thường), chỉ giữ chữ, số, khoảng trắng."""
    t = unicodedata.normalize("NFD", (text or "").replace("đ", "d").replace("Đ", "D"))
    t = "".join(c for c in t if not unicodedata.combining(c)).lower()
    return " ".join(re.sub(r"[^a-z0-9]+", " ", t).split())


def _public(r: Any) -> Dict[str, Any]:
    return {"id": r["id"], "keyword": r["keyword"], "subject": r["subject"], "state": r["state"], "error": r["error"],
            "asks": r["asks"], "calls": r["calls"], "modelVersion": r["model_version"], "createdAt": r["created_at"]}


def request(teacher: str, keyword: str, subject: str = "") -> Dict[str, Any]:
    keyword = " ".join(scrub(keyword).split())
    fkey = fold(keyword)
    if not 3 <= len(fkey) <= 40 or "[" in keyword:  # "[" = đoạn đã bị lọc (email, số, đường dẫn)
        raise ValueError("bad_keyword")
    now = clock.now()
    with LOCK, connect() as conn:
        old = conn.execute("SELECT * FROM model_jobs WHERE fkey=? AND state!='failed' ORDER BY created_at DESC", (fkey,)).fetchone()
        if old:
            conn.execute("UPDATE model_jobs SET asks=asks+1 WHERE id=?", (old["id"],))
            return {**_public(old), "asks": old["asks"] + 1}
        mine = conn.execute("SELECT COUNT(*) FROM model_jobs WHERE teacher_id=? AND created_at>?", (teacher, now - DAY_S)).fetchone()[0]
        total = conn.execute("SELECT COUNT(*) FROM model_jobs WHERE created_at>?", (now - DAY_S,)).fetchone()[0]
        if mine >= _cap("MODEL_JOBS_PER_TEACHER", 3) or total >= _cap("MODEL_JOBS_PER_DAY", 15):
            raise PermissionError("daily_limit")
        jid = secrets.token_hex(8)
        conn.execute("INSERT INTO model_jobs (id, teacher_id, keyword, fkey, subject, state, error, calls, asks, spec, created_at, updated_at) "
                     "VALUES (?,?,?,?,?,'queued','',0,1,'',?,?)", (jid, teacher, keyword, fkey, scrub(subject)[:40], now, now))
        return _public(conn.execute("SELECT * FROM model_jobs WHERE id=?", (jid,)).fetchone())


def listing() -> List[Dict[str, Any]]:
    with connect() as conn:
        return [_public(r) for r in conn.execute("SELECT * FROM model_jobs ORDER BY created_at DESC LIMIT 100").fetchall()]


def claim() -> Optional[Dict[str, Any]]:
    now = clock.now()
    with LOCK, connect() as conn:
        r = conn.execute("SELECT * FROM model_jobs WHERE state='queued' OR (state='building' AND updated_at<?) ORDER BY created_at LIMIT 1",
                         (now - STALE_S,)).fetchone()
        if not r:
            return None
        conn.execute("UPDATE model_jobs SET state='building', updated_at=? WHERE id=?", (now, r["id"]))
    return {**_public(r), "state": "building"}


def _building(jid: str) -> Any:
    with connect() as conn:
        r = conn.execute("SELECT * FROM model_jobs WHERE id=?", (jid,)).fetchone()
    if not r:
        raise KeyError(jid)
    if r["state"] != "building":
        raise ValueError("not_building")
    return r


def draft(jid: str, errors: List[str]) -> Dict[str, Any]:
    """Soạn (lần đầu) hoặc sửa theo lỗi cổng máy. Trần lượt gọi AI tính trên cả việc."""
    if os.getenv("MODEL_AGENT", "off").strip().lower() not in ("on", "1", "true"):
        raise PermissionError("agent_off")
    r = _building(jid)
    used = [r["calls"]]

    def spend() -> None:
        if used[0] >= _cap("MODEL_JOB_CALLS", 8):
            raise model_agent.AgentError("hết lượt gọi AI cho việc này")
        used[0] += 1
        with LOCK, connect() as conn:
            conn.execute("UPDATE model_jobs SET calls=?, updated_at=? WHERE id=?", (used[0], clock.now(), jid))

    previous = json.loads(r["spec"]) if r["spec"] else None
    if previous and errors:
        spec = model_agent.repair(previous, [str(e)[:300] for e in errors][:20], spend)
    else:
        spec = model_agent.create(r["keyword"], r["fkey"], r["subject"], spend)
    with LOCK, connect() as conn:
        conn.execute("UPDATE model_jobs SET spec=?, updated_at=? WHERE id=?", (json.dumps(spec, ensure_ascii=False), clock.now(), jid))
    return spec


def finish(jid: str, glb_b64: str, view: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
    """`view`: máy quay do tiến trình dựng đo từ khung bao thật (AI đoán hay sai)."""
    r = _building(jid)
    if not r["spec"]:
        raise ValueError("no_draft")
    spec = json.loads(r["spec"])
    if view:
        spec["view3d"].update(view)
    out = models.submit(spec, glb_b64)
    with LOCK, connect() as conn:
        conn.execute("UPDATE model_jobs SET state='submitted', error='', model_version=?, updated_at=? WHERE id=?", (out["version"], clock.now(), jid))
    return out


def fail(jid: str, reason: str) -> Dict[str, Any]:
    _building(jid)
    with LOCK, connect() as conn:
        conn.execute("UPDATE model_jobs SET state='failed', error=?, updated_at=? WHERE id=?", (reason[:500], clock.now(), jid))
    return {"id": jid, "state": "failed"}
