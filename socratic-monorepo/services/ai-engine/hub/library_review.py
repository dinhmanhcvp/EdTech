"""Giáo viên duyệt nội dung kho soạn sẵn (P10): mỗi câu / bài có thể được đánh dấu "đã kiểm, đúng" hoặc "báo sai" kèm ghi chú.

- Mỗi giáo viên một phiếu cho mỗi mục (đổi ý thì ghi đè). Phiếu gắn `fingerprint` của nội dung lúc duyệt: khi nhóm nội dung sửa
  câu trong `build_library.py`, phiếu cũ không còn tính (câu mới phải được duyệt lại), nhưng vẫn giữ để đối chiếu.
- Câu bị ≥ FLAG_AFTER giáo viên báo sai và số báo sai nhiều hơn số xác nhận đúng → `flagged`: không tự bốc vào bài luyện,
  kho vẫn hiện kèm cảnh báo để giáo viên tự quyết.
- Danh sách báo lỗi (`reports`) không lộ giáo viên nào báo, chỉ ghi chú — để nhóm nội dung sửa.
"""
from __future__ import annotations

import hashlib
import json
from typing import Any, Dict, Iterable, List, Optional

from hub import clock, library
from hub.db import LOCK, connect

VERDICTS = ("ok", "error")
FLAG_AFTER = 2
MAX_NOTE = 500


def _items() -> Dict[str, Dict[str, Any]]:
    """id → {kind, content, lesson, book} cho mọi câu và mọi bài của kho."""
    out: Dict[str, Dict[str, Any]] = {}
    for b, _, _, lesson in library._lessons():
        out[lesson["id"]] = {"kind": "lesson", "content": {k: lesson.get(k) for k in ("title", "summary", "formulas", "mistakes")},
                             "lessonId": lesson["id"], "lessonTitle": lesson["title"], "bookId": b["id"]}
        for q in lesson["questions"]:
            out[q["id"]] = {"kind": "question", "content": {k: q.get(k) for k in ("type", "text", "options", "answer", "rubric")},
                            "lessonId": lesson["id"], "lessonTitle": lesson["title"], "bookId": b["id"], "text": q["text"]}
    return out


def fingerprint(content: Any) -> str:
    return hashlib.sha256(json.dumps(content, ensure_ascii=False, sort_keys=True).encode()).hexdigest()[:16]


def review(teacher_id: str, item_id: str, verdict: Optional[str], note: str = "") -> Dict[str, Any]:
    """Ghi (hoặc rút, khi verdict=None) phiếu duyệt của giáo viên. Báo sai bắt buộc có ghi chú để nhóm nội dung biết sai ở đâu."""
    item = _items().get(item_id)
    if item is None:
        raise KeyError(item_id)
    note = (note or "").strip()[:MAX_NOTE]
    with LOCK, connect() as conn:
        if verdict is None:
            conn.execute("DELETE FROM library_reviews WHERE item_id=? AND teacher_id=?", (item_id, teacher_id))
        else:
            if verdict not in VERDICTS:
                raise ValueError("bad_verdict")
            if verdict == "error" and len(note) < 3:
                raise ValueError("note_required")
            conn.execute("INSERT OR REPLACE INTO library_reviews VALUES (?,?,?,?,?,?)",
                         (item_id, teacher_id, fingerprint(item["content"]), verdict, note, clock.now()))
    return stats([item_id], teacher_id)[item_id]


def stats(item_ids: Iterable[str], teacher_id: Optional[str] = None) -> Dict[str, Dict[str, Any]]:
    """Tóm tắt duyệt cho từng mục (chỉ phiếu khớp nội dung hiện tại): ok, error, mine (phiếu của giáo viên này), flagged."""
    ids = list(dict.fromkeys(item_ids))
    items = _items()
    out = {i: {"ok": 0, "error": 0, "mine": None, "flagged": False} for i in ids}
    if not ids:
        return out
    with connect() as conn:
        rows = []
        for n in range(0, len(ids), 500):
            chunk = ids[n:n + 500]
            rows += conn.execute(f"SELECT item_id, teacher_id, fingerprint, verdict FROM library_reviews WHERE item_id IN ({','.join('?' * len(chunk))})",
                                 chunk).fetchall()
    fps = {i: fingerprint(items[i]["content"]) for i in ids if i in items}
    for r in rows:
        if fps.get(r["item_id"]) != r["fingerprint"]:
            continue  # nội dung đã sửa sau khi duyệt
        s = out[r["item_id"]]
        s[r["verdict"]] += 1
        if teacher_id and r["teacher_id"] == teacher_id:
            s["mine"] = r["verdict"]
    for s in out.values():
        s["flagged"] = s["error"] >= FLAG_AFTER and s["error"] > s["ok"]
    return out


def flagged_ids() -> set:
    with connect() as conn:
        ids = [r[0] for r in conn.execute("SELECT DISTINCT item_id FROM library_reviews WHERE verdict='error'")]
    return {i for i, s in stats(ids).items() if s["flagged"]}


def annotate(questions: List[Dict[str, Any]], teacher_id: str) -> List[Dict[str, Any]]:
    st = stats([q["id"] for q in questions], teacher_id)
    return [{**q, "review": st[q["id"]]} for q in questions]


def reports(only_open: bool = True) -> List[Dict[str, Any]]:
    """Các mục bị báo sai (nội dung hiện tại), mới nhất trước, kèm ghi chú — không lộ ai báo."""
    items = _items()
    with connect() as conn:
        rows = conn.execute("SELECT item_id, fingerprint, verdict, note, at FROM library_reviews ORDER BY at DESC").fetchall()
    grouped: Dict[str, Dict[str, Any]] = {}
    for r in rows:
        item = items.get(r["item_id"])
        if item is None:
            continue
        stale = fingerprint(item["content"]) != r["fingerprint"]
        if only_open and stale:
            continue
        g = grouped.setdefault(r["item_id"], {"id": r["item_id"], "kind": item["kind"], "lessonId": item["lessonId"],
                                               "lessonTitle": item["lessonTitle"], "bookId": item["bookId"], "text": item.get("text", ""),
                                               "ok": 0, "error": 0, "notes": [], "lastAt": r["at"], "fixed": False})
        if stale:
            g["fixed"] = True
            continue
        g[r["verdict"]] += 1
        if r["verdict"] == "error" and r["note"]:
            g["notes"].append(r["note"])
    out = [g for g in grouped.values() if g["error"] or g["fixed"]]
    for g in out:
        g["flagged"] = g["error"] >= FLAG_AFTER and g["error"] > g["ok"]
    return out


def coverage(teacher_id: str) -> Dict[str, Any]:
    """Tiến độ duyệt toàn kho: bao nhiêu câu đã có ít nhất một giáo viên xác nhận đúng, bao nhiêu đang bị báo sai."""
    qs = [i for i, it in _items().items() if it["kind"] == "question"]
    st = stats(qs, teacher_id)
    return {"questions": len(qs), "checked": sum(1 for s in st.values() if s["ok"] and not s["flagged"]),
            "flagged": sum(1 for s in st.values() if s["flagged"]), "mine": sum(1 for s in st.values() if s["mine"])}
