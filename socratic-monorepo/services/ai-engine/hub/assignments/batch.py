"""In phiếu riêng từng học sinh của một lượt giao và nhận lại lô ảnh chụp các trang đã làm (xem scan.py)."""
from __future__ import annotations

import io
from typing import Any, Dict, List, Optional, Tuple

from PIL import Image

from hub.assignments import files, scan, store, submissions
from hub.db import connect

MAX_FILES = 60
GRADED_BY_PHOTO = ("essay", "open")


def _students(class_id: str, only: Optional[List[str]] = None) -> List[Dict[str, Any]]:
    with connect() as conn:
        rows = conn.execute("SELECT s.id, s.name, c.name AS class_name FROM students s JOIN classes c ON c.id = s.class_id WHERE s.class_id=? ORDER BY s.rowid",
                            (class_id,)).fetchall()
    return [dict(r) for r in rows if not only or r["id"] in only]


def print_pdf(run: Dict[str, Any], only: Optional[List[str]] = None) -> bytes:
    a = store.get(run["assignmentId"], run["version"])
    if not a["pages"]:
        raise ValueError("no_pages")
    studs = _students(run["classId"], only)
    if not studs:
        raise ValueError("class_has_no_students")
    page_bytes = [files.read("assignments", files.page_path(a["id"], p["page"])) for p in a["pages"]]
    out = [scan.stamp(b, run["id"], st["id"], st["name"], st["class_name"], n, len(page_bytes), a["title"])
           for st in studs for n, b in enumerate(page_bytes)]
    return scan.print_pdf(out)


def process(run: Dict[str, Any], uploads: List[Tuple[str, bytes]]) -> Dict[str, Any]:
    """Mỗi ảnh: đọc QR (đúng lượt giao, đúng lớp) → nắn → cắt từng câu tự luận trên trang đó → một bài chờ duyệt mỗi câu
    (đọc chữ + AI chấm chạy nền theo quyền của lớp). Câu trắc nghiệm / Đúng-Sai / trả lời ngắn trên giấy chưa đọc tự động."""
    a = store.get(run["assignmentId"], run["version"])
    sizes = {p["page"]: (p["width"], p["height"]) for p in a["pages"]}
    qs = (a["body"] or {}).get("questions", [])
    names = {s["id"]: s["name"] for s in _students(run["classId"])}
    matched, unmatched, seen = [], [], set()
    for fname, data in uploads[:MAX_FILES]:
        try:
            res = scan.analyse(data, sizes)
        except Exception:
            unmatched.append({"file": fname, "reason": "unreadable"})
            continue
        if not res["qr"]:
            unmatched.append({"file": fname, "reason": "no_qr"})
            continue
        run_id, sid, page = res["qr"]
        if run_id != run["id"]:
            unmatched.append({"file": fname, "reason": "other_run"})
            continue
        if sid not in names:
            unmatched.append({"file": fname, "reason": "not_in_class"})
            continue
        if (sid, page) in seen:
            unmatched.append({"file": fname, "reason": "duplicate_page"})
            continue
        seen.add((sid, page))
        on_page = [q for q in qs if q["type"] in GRADED_BY_PHOTO and (q.get("page", 0) == page)]
        made = []
        for q in on_page:
            if res["frame"] is not None and q.get("box"):
                crop = scan.crop_box(res["frame"], q["box"], *res["size"])
            elif res["frame"] is not None:
                buf = io.BytesIO()
                Image.fromarray(res["frame"]).save(buf, "JPEG", quality=85)
                crop = buf.getvalue()
            else:
                crop = data
            made.append(submissions.teacher_photo(run, sid, q["id"], crop, defer_ocr=True)["submissionId"])
        matched.append({"file": fname, "studentId": sid, "studentName": names[sid], "page": page, "questions": len(made),
                        "cropped": res["frame"] is not None})
    return {"files": len(uploads[:MAX_FILES]), "matched": matched, "unmatched": unmatched, "skipped": max(0, len(uploads) - MAX_FILES)}
