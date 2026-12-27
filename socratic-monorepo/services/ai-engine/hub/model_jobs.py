"""Hàng việc "nhờ dựng mô hình": giáo viên gửi từ khóa → tiến trình dựng nhận việc → agent chọn họ và soạn bản vẽ (hub/model_agent.py)
→ tiến trình dựng Blender + cổng máy + ảnh cho agent soi → nộp thành bản nháp chờ duyệt (hub/models.py).
Người đã nhờ mở thử được bản nháp của chính việc đó (`mine`); kho chung vẫn chỉ có bản được duyệt.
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
AUTO_MAX = 3  # số lần tự sửa tối đa của một mô hình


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
            "asks": r["asks"], "calls": r["calls"], "modelVersion": r["model_version"], "createdAt": r["created_at"],
            "origin": r["origin"], "say": r["say"], "baseId": r["base_id"], "baseVersion": r["base_version"]}


def request(teacher: str, keyword: str, subject: str = "") -> Dict[str, Any]:
    keyword = " ".join(scrub(keyword).split())
    fkey = fold(keyword)
    if not 3 <= len(fkey) <= 40 or "[" in keyword:  # "[" = đoạn đã bị lọc (email, số, đường dẫn)
        raise ValueError("bad_keyword")
    with LOCK, connect() as conn:
        old = conn.execute("SELECT * FROM model_jobs WHERE fkey=? AND base_id='' AND state!='failed' ORDER BY created_at DESC", (fkey,)).fetchone()
        if old:
            return _again(conn, old)
        _quota(conn, teacher)
        return _add(conn, teacher, keyword, fkey, scrub(subject)[:40])


def _again(conn: Any, old: Any) -> Dict[str, Any]:
    conn.execute("UPDATE model_jobs SET asks=asks+1 WHERE id=?", (old["id"],))
    return {**_public(old), "asks": old["asks"] + 1}


def _quota(conn: Any, teacher: str) -> None:
    since = clock.now() - DAY_S
    mine = conn.execute("SELECT COUNT(*) FROM model_jobs WHERE teacher_id=? AND created_at>?", (teacher, since)).fetchone()[0]
    total = conn.execute("SELECT COUNT(*) FROM model_jobs WHERE created_at>?", (since,)).fetchone()[0]
    if mine >= _cap("MODEL_JOBS_PER_TEACHER", 3) or total >= _cap("MODEL_JOBS_PER_DAY", 15):
        raise PermissionError("daily_limit")


def _add(conn: Any, teacher: str, keyword: str, fkey: str, subject: str, base_id: str = "", base_version: int = 0,
         say: str = "", origin: str = "") -> Dict[str, Any]:
    jid, now = secrets.token_hex(8), clock.now()
    conn.execute("INSERT INTO model_jobs (id, teacher_id, keyword, fkey, subject, state, error, calls, asks, spec, created_at, updated_at, "
                 "base_id, base_version, say, origin) VALUES (?,?,?,?,?,'queued','',0,1,'',?,?,?,?,?,?)",
                 (jid, teacher, keyword, fkey, subject, now, now, base_id, base_version, say, origin))
    return _public(conn.execute("SELECT * FROM model_jobs WHERE id=?", (jid,)).fetchone())


def revise(teacher: str, mid: str, version: int, say: str, key: str = "") -> Dict[str, Any]:
    """Việc sửa một phiên bản theo lời giáo viên; bản gốc đang dùng giữ nguyên tới khi bản mới được duyệt."""
    base = models.one(mid, version, key)
    if not base:
        raise KeyError(mid)
    say = " ".join(scrub(say).split())
    fkey = fold(say)
    if len(fkey) < 3:
        raise ValueError("bad_say")
    with LOCK, connect() as conn:
        old = conn.execute("SELECT * FROM model_jobs WHERE base_id=? AND base_version=? AND fkey=? AND state!='failed'", (mid, version, fkey)).fetchone()
        if old:
            return _again(conn, old)
        _quota(conn, teacher)
        name, subject = _named(base["spec"])
        return _add(conn, teacher, name, fkey, subject, mid, version, say, "say")


def _named(spec: Dict[str, Any]) -> tuple:
    """(tên việc, môn) lấy từ bản gốc. `fkey` của việc sửa là lời yêu cầu."""
    return str((spec.get("keywords") or [spec["id"]])[0])[:80], str(spec.get("subject", ""))[:40]


def pitfalls(limit: int = 8) -> List[str]:
    """Lỗi người duyệt và giáo viên nêu gần đây, để bản soạn mới tránh."""
    with connect() as conn:
        rows = conn.execute("SELECT note, reviewed_at AS at FROM user_models WHERE state='rejected' AND note!='' "
                            "UNION ALL SELECT note, at FROM model_reports WHERE note!='' ORDER BY at DESC LIMIT ?", (limit,)).fetchall()
    return [" ".join(scrub(r["note"]).split())[:160] for r in rows]


def improve_next() -> Optional[Dict[str, Any]]:
    """Tiến trình dựng gọi khi hết việc: tự xếp một việc sửa từ báo cáo / lời trả lại. Bản ra vẫn là nháp chờ người duyệt."""
    if not _agent_on():
        return None
    with LOCK, connect() as conn:
        since = clock.now() - DAY_S
        auto = conn.execute("SELECT COUNT(*) FROM model_jobs WHERE origin='auto' AND created_at>?", (since,)).fetchone()[0]
        total = conn.execute("SELECT COUNT(*) FROM model_jobs WHERE created_at>?", (since,)).fetchone()[0]
        if auto >= _cap("MODEL_IMPROVE_PER_DAY", 2) or total >= _cap("MODEL_JOBS_PER_DAY", 15):
            return None
        # đang dùng và ≥ 2 giáo viên báo, hoặc bản mới nhất bị trả lại có ghi chú
        rows = conn.execute(
            "SELECT m.id, m.version, m.state, m.spec, m.note, (SELECT COUNT(*) FROM model_reports r WHERE r.model_id=m.id AND r.version=m.version) AS n "
            "FROM user_models m WHERE (m.state='approved' AND n>=2) "
            "OR (m.state='rejected' AND m.note!='' AND m.version=(SELECT MAX(version) FROM user_models WHERE id=m.id)) "
            "ORDER BY n DESC, m.created_at DESC").fetchall()
        for m in rows:
            if conn.execute("SELECT 1 FROM model_jobs WHERE base_id=? AND ((base_version=? AND origin='auto') OR state IN ('queued','building'))",
                            (m["id"], m["version"])).fetchone():
                continue
            # trả lại → tự sửa → lại trả lại: dừng sau AUTO_MAX lần, để người dựng xem
            if conn.execute("SELECT COUNT(*) FROM model_jobs WHERE base_id=? AND origin='auto'", (m["id"],)).fetchone()[0] >= AUTO_MAX:
                continue
            lines = [f"Người duyệt trả lại: {m['note']}"] if m["state"] == "rejected" else []
            lines += [f"{models.REPORT_KINDS[r['kind']]}: {r['note']}".rstrip(": ") for r in
                      conn.execute("SELECT kind, note FROM model_reports WHERE model_id=? AND version=? ORDER BY at DESC", (m["id"], m["version"]))]
            say = "; ".join(dict.fromkeys(" ".join(scrub(x).split()) for x in lines))[:1200]
            name, subject = _named(json.loads(m["spec"]))
            return _add(conn, "", name, fold(say), subject, m["id"], m["version"], say, "auto")
    return None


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


def _agent_on() -> bool:
    return os.getenv("MODEL_AGENT", "off").strip().lower() in ("on", "1", "true")


def _spender(r: Any):
    """Đếm lượt gọi AI của cả việc; quá trần thì dừng. Công tắc MODEL_AGENT tắt thì không lượt nào chạy."""
    if not _agent_on():
        raise PermissionError("agent_off")
    used = [r["calls"]]

    def spend() -> None:
        if used[0] >= _cap("MODEL_JOB_CALLS", 28):
            raise model_agent.AgentError("hết lượt gọi AI cho việc này")
        used[0] += 1
        with LOCK, connect() as conn:
            conn.execute("UPDATE model_jobs SET calls=?, updated_at=? WHERE id=?", (used[0], clock.now(), r["id"]))

    return spend


def plan(jid: str) -> Dict[str, Any]:
    """Chọn họ mô hình và các mô hình có sẵn gần nhất để học theo."""
    r = _building(jid)
    return model_agent.plan(r["keyword"], r["subject"], _spender(r))


def draft(jid: str, errors: List[str], chosen: Optional[Dict[str, Any]] = None, near: Optional[List[str]] = None) -> Dict[str, Any]:
    """Soạn (lần đầu, theo `chosen` của `plan`) hoặc sửa theo lỗi cổng máy / lỗi nhìn thấy trên ảnh. Trần lượt gọi AI tính trên cả việc."""
    r = _building(jid)
    spend = _spender(r)
    previous = json.loads(r["spec"]) if r["spec"] else None
    if previous and errors:
        spec = model_agent.repair(previous, [str(e)[:500] for e in errors][:20], spend)
    elif r["base_id"]:  # việc sửa: xuất phát từ bản gốc, không chọn họ, không soạn mới
        with connect() as conn:
            base = conn.execute("SELECT spec FROM user_models WHERE id=? AND version=?", (r["base_id"], r["base_version"])).fetchone()
        spec = model_agent.revise(json.loads(base["spec"]), r["say"], spend)
    else:
        spec = model_agent.create(r["keyword"], r["fkey"], r["subject"], spend, chosen or {"family": "SCENE_LAB"}, near or [], pitfalls())
    with LOCK, connect() as conn:
        conn.execute("UPDATE model_jobs SET spec=?, updated_at=? WHERE id=?", (json.dumps(spec, ensure_ascii=False), clock.now(), jid))
    return spec


def critique(jid: str, images: List[str], reference: str = "") -> List[str]:
    r = _building(jid)
    if not r["spec"]:
        raise ValueError("no_draft")
    return model_agent.critique(json.loads(r["spec"]), images, _spender(r), reference)


def mine(jid: str) -> Dict[str, Any]:
    """Trạng thái một việc cho người đã gửi. Mã việc ngẫu nhiên, chỉ trả cho người đã nhờ, nên có mã là đủ để xem bản nháp của nó."""
    with connect() as conn:
        r = conn.execute("SELECT * FROM model_jobs WHERE id=?", (jid,)).fetchone()
        if not r:
            raise KeyError(jid)
        m = conn.execute("SELECT id, version, state, key FROM user_models WHERE id=? AND version=?",
                         (json.loads(r["spec"])["id"], r["model_version"])).fetchone() if r["model_version"] else None
    return {**{k: v for k, v in _public(r).items() if k in ("id", "keyword", "state")},
            "model": {"id": m["id"], "version": m["version"], "state": m["state"], "key": m["key"]} if m else None}


def finish(jid: str, glb_b64: str, view: Optional[Dict[str, Any]] = None, chosen: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
    """`view`: máy quay do tiến trình dựng đo từ khung bao thật (AI đoán hay sai). `chosen`: bản đạt trước đó, khi lần sửa theo ảnh lại hỏng."""
    r = _building(jid)
    if not r["spec"]:
        raise ValueError("no_draft")
    spec = json.loads(r["spec"])
    if chosen:
        if chosen.get("id") != spec["id"]:
            raise ValueError("wrong_model")
        spec = chosen
    if view and "view3d" in spec:
        spec["view3d"].update(view)
    out = models.submit(spec, glb_b64)
    with LOCK, connect() as conn:
        conn.execute("UPDATE model_jobs SET state='submitted', error='', spec=?, model_version=?, updated_at=? WHERE id=?", (json.dumps(spec, ensure_ascii=False), out["version"], clock.now(), jid))
    return out


def fail(jid: str, reason: str) -> Dict[str, Any]:
    _building(jid)
    with LOCK, connect() as conn:
        conn.execute("UPDATE model_jobs SET state='failed', error=?, updated_at=? WHERE id=?", (reason[:500], clock.now(), jid))
    return {"id": jid, "state": "failed"}
