"""Kho mô hình khai báo bằng dữ liệu (spec của một họ mô hình, kèm GLB nếu là SCENE_LAB): nộp bản nháp → người duyệt → bảng tải bản đã duyệt.
Thiết kế: docs/superpowers/specs/2026-12-20-agent-dung-mo-hinh-design.md.

Máy chủ chỉ giữ và kiểm khung (mã, cỡ, đúng là GLB); cổng kiểm khoa học / hiển thị chạy trong trình duyệt bằng engine thật
(`checkModel`), lúc người duyệt xem và một lần nữa khi bảng tải. Sửa mô hình = phiên bản mới; bản đã duyệt cũ còn dùng tới khi
bản mới được duyệt.
"""
from __future__ import annotations

import base64
import binascii
import json
import re
import secrets
from typing import Any, Dict, List, Optional

from hub import clock
from hub.db import LOCK, connect
from hub.quality import scrub

MAX_SPEC = 200_000
MAX_GLB = 6_000_000
MAX_NOTE = 500
REPORT_KINDS = {"knowledge": "sai kiến thức", "picture": "hình sai hoặc khó nhận ra", "text": "chữ hoặc số sai",
                "action": "thao tác không chạy", "other": "lỗi khác"}
_ID = re.compile(r"^[a-z0-9][a-z0-9-]{0,47}$")
_COMMON = ("title", "subject", "keywords", "examples", "predict")
_COMPUTED = ("params", "vars", "readouts", "checks")
# họ mô hình -> phần bắt buộc; chỉ SCENE_LAB có cảnh 3D nên cần GLB
_REQUIRED = {"SCENE_LAB": _COMMON + _COMPUTED + ("view2d", "build", "view3d", "parts", "phenomena"),
             "CURVE_LAB": _COMMON + _COMPUTED + ("curve",), "PROCESS_STEPS": _COMMON + ("process",)}


def submit(spec: Dict[str, Any], glb_b64: str) -> Dict[str, Any]:
    if not isinstance(spec, dict) or spec.get("schema") != 1 or not _ID.match(str(spec.get("id", ""))):
        raise ValueError("bad_spec")
    family = str(spec.get("family") or "SCENE_LAB")
    if family not in _REQUIRED or any(k not in spec for k in _REQUIRED[family]):
        raise ValueError("bad_spec")
    text = json.dumps(spec, ensure_ascii=False, allow_nan=False)
    if len(text.encode()) > MAX_SPEC:
        raise ValueError("spec_too_large")
    try:
        glb = base64.b64decode(glb_b64, validate=True)
    except (binascii.Error, ValueError):
        raise ValueError("bad_glb")
    if len(glb) > MAX_GLB:
        raise ValueError("glb_too_large")
    if (len(glb) < 20 or glb[:4] != b"glTF") if family == "SCENE_LAB" and spec.get("only2d") is not True else glb:
        raise ValueError("bad_glb")
    mid = spec["id"]
    with LOCK, connect() as conn:
        version = conn.execute("SELECT COALESCE(MAX(version), 0) FROM user_models WHERE id=?", (mid,)).fetchone()[0] + 1
        conn.execute("INSERT INTO user_models VALUES (?,?,?,?,?,?,?,?,?)",
                     (mid, version, "draft", text, glb, secrets.token_urlsafe(18), "", clock.now(), None))
    return {"id": mid, "version": version, "state": "draft"}


def _row(r: Any, with_key: bool = False) -> Dict[str, Any]:
    out = {"id": r["id"], "version": r["version"], "state": r["state"], "spec": json.loads(r["spec"]), "note": r["note"],
           "createdAt": r["created_at"], "reviewedAt": r["reviewed_at"]}
    if with_key:
        out["key"] = r["key"]
    return out


_COLS = "id, version, state, spec, key, note, created_at, reviewed_at"


def approved() -> List[Dict[str, Any]]:
    with connect() as conn:
        rows = conn.execute("SELECT id, version, spec FROM user_models WHERE state='approved' ORDER BY reviewed_at").fetchall()
    return [{"id": r["id"], "version": r["version"], "spec": json.loads(r["spec"])} for r in rows]


def everything() -> List[Dict[str, Any]]:
    with connect() as conn:
        rows = conn.execute(f"SELECT {_COLS} FROM user_models ORDER BY created_at DESC LIMIT 200").fetchall()
    out = [_row(r, with_key=True) for r in rows]
    with connect() as conn:
        jobs = conn.execute("SELECT spec, model_version, origin, say, keyword, base_version FROM model_jobs WHERE model_version IS NOT NULL").fetchall()
        reports = conn.execute("SELECT model_id, version, kind, note, at FROM model_reports ORDER BY at").fetchall()  # không lấy mã giáo viên
    source = {(json.loads(j["spec"])["id"], j["model_version"]):
              {"origin": j["origin"] or "ask", "say": j["say"] or j["keyword"], "baseVersion": j["base_version"] or None} for j in jobs}
    for m in out:
        m["source"] = source.get((m["id"], m["version"]))
        m["reports"] = [{"kind": r["kind"], "note": r["note"], "at": r["at"]} for r in reports if (r["model_id"], r["version"]) == (m["id"], m["version"])]
    return out


def report(teacher: str, mid: str, version: int, key: str, kind: str, note: str = "") -> Dict[str, Any]:
    """Một giáo viên một báo cáo cho mỗi phiên bản; gửi lại thì thay."""
    if not one(mid, version, key):
        raise KeyError(mid)
    if kind not in REPORT_KINDS:
        raise ValueError("bad_kind")
    with LOCK, connect() as conn:
        conn.execute("INSERT OR REPLACE INTO model_reports VALUES (?,?,?,?,?,?)", (mid, version, teacher, kind, " ".join(scrub(note).split()), clock.now()))
    return {"ok": True}


def one(mid: str, version: int, key: str) -> Optional[Dict[str, Any]]:
    """Một phiên bản: đã duyệt thì ai cũng đọc; chưa duyệt thì cần khóa xem thử của đúng bản đó."""
    with connect() as conn:
        r = conn.execute(f"SELECT {_COLS} FROM user_models WHERE id=? AND version=?", (mid, version)).fetchone()
    if not r or (r["state"] != "approved" and not secrets.compare_digest(key.encode(), r["key"].encode())):
        return None
    return _row(r)


def glb(mid: str, version: int, key: str) -> Optional[bytes]:
    if not one(mid, version, key):
        return None
    with connect() as conn:
        return conn.execute("SELECT glb FROM user_models WHERE id=? AND version=?", (mid, version)).fetchone()[0]


def review(mid: str, version: int, action: str, note: str = "") -> Dict[str, Any]:
    note = (note or "").strip()[:MAX_NOTE]
    if action == "reject" and len(note) < 3:
        raise ValueError("note_required")
    with LOCK, connect() as conn:
        if not conn.execute("SELECT 1 FROM user_models WHERE id=? AND version=?", (mid, version)).fetchone():
            raise KeyError(mid)
        if action == "approve":
            conn.execute("UPDATE user_models SET state='replaced' WHERE id=? AND state='approved'", (mid,))
        state = "approved" if action == "approve" else "rejected"
        conn.execute("UPDATE user_models SET state=?, note=?, reviewed_at=? WHERE id=? AND version=?", (state, note, clock.now(), mid, version))
    return {"id": mid, "version": version, "state": state}
