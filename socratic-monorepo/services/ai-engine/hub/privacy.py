"""Bảo vệ dữ liệu học sinh (Nghị định 13/2023: dữ liệu trẻ em là dữ liệu nhạy cảm).

- Mỗi lớp có cờ "cho phép gửi bài làm cho AI" (OCR ảnh vở, chấm từng bước). Mặc định: TẮT ở production cho tới khi giáo viên
  xác nhận đã có đồng ý của phụ huynh/nhà trường; bật ở máy phát triển (đổi bằng `AI_STUDENT_DATA_DEFAULT=on|off`).
  Lớp chưa cho phép: ảnh vẫn lưu để giáo viên tự chấm, nhưng KHÔNG rời máy chủ.
- Không gửi tên học sinh cho AI ở bất kỳ lời gọi nào (chấm từng bước, nhận xét phụ huynh chỉ nhận số liệu / dòng bài làm).
- Giáo viên xác nhận đã đọc thông báo xử lý dữ liệu (`privacy_acks`), mọi thao tác nhạy cảm ghi `audit_log`.
- Quyền của chủ thể dữ liệu: xuất toàn bộ dữ liệu một học sinh, xóa hẳn học sinh (chuyển trường) kèm ảnh.
- Lưu trữ có hạn: ảnh vở cũ hơn `PHOTO_RETENTION_DAYS` (mặc định 180 ngày) bị xóa, điểm và dòng bài làm vẫn giữ.
"""
from __future__ import annotations

import json
import os
from typing import Any, Dict, List, Optional

from hub import clock
from hub.db import LOCK, connect, dumps, loads, new_id

NOTICE_VERSION = "2026-12-02"
NOTICE = {
    "version": NOTICE_VERSION,
    "title": "Thông báo xử lý dữ liệu học sinh",
    "items": [
        "Dữ liệu lưu: họ tên học sinh, mã đăng nhập, bài làm (đáp án, ảnh vở, các dòng lời giải), điểm, tiến độ học, báo cáo tuần cho phụ huynh.",
        "Nơi lưu: máy chủ của nhà trường / đơn vị triển khai (tệp CSDL và thư mục ảnh). Chỉ giáo viên của lớp xem được bài làm có tên.",
        "Gửi cho dịch vụ AI bên ngoài (Google Gemini, OpenRouter — máy chủ ở nước ngoài) CHỈ KHI lớp được bật \"Cho phép AI đọc bài làm\": "
        "ảnh vở (để đọc chữ) và các dòng lời giải (để chấm từng bước). Không gửi họ tên. Ảnh có thể chứa chữ viết tay của học sinh, "
        "kể cả tên nếu học sinh tự ghi lên vở.",
        "Báo cáo phụ huynh: AI chỉ nhận số liệu tổng hợp (số ngày học, số câu làm, tên kiến thức), không nhận tên hay bài làm.",
        "Thời hạn lưu: ảnh vở tự xóa sau {days} ngày; điểm và lời giải đã xác nhận giữ tới khi giáo viên xóa học sinh hoặc lớp.",
        "Quyền của học sinh/phụ huynh: xin xem (xuất dữ liệu), xin xóa (xóa học sinh), rút lại đồng ý (tắt AI của lớp). Giáo viên làm ở trang Quyền riêng tư.",
        "Trước khi bật AI cho một lớp, cần có đồng ý của phụ huynh hoặc văn bản của nhà trường; ghi lại căn cứ trong ô \"Căn cứ đồng ý\".",
    ],
}


def retention_days() -> int:
    try:
        return max(1, int(os.getenv("PHOTO_RETENTION_DAYS", "180")))
    except ValueError:
        return 180


def notice() -> Dict[str, Any]:
    return {**NOTICE, "items": [i.replace("{days}", str(retention_days())) for i in NOTICE["items"]], "retentionDays": retention_days()}


def _default_allowed() -> bool:
    from deploy_guard import is_production

    v = os.getenv("AI_STUDENT_DATA_DEFAULT", "").strip().lower()
    if v in ("on", "true", "1"):
        return True
    if v in ("off", "false", "0"):
        return False
    return not is_production()


def ai_allowed(class_id: Optional[str]) -> bool:
    if not class_id:
        return _default_allowed()
    with connect() as conn:
        row = conn.execute("SELECT ai_allowed FROM class_privacy WHERE class_id=?", (class_id,)).fetchone()
    return bool(row["ai_allowed"]) if row else _default_allowed()


def class_setting(class_id: str) -> Dict[str, Any]:
    with connect() as conn:
        row = conn.execute("SELECT * FROM class_privacy WHERE class_id=?", (class_id,)).fetchone()
    if not row:
        return {"classId": class_id, "aiAllowed": _default_allowed(), "consentNote": "", "updatedAt": None, "isDefault": True}
    return {"classId": class_id, "aiAllowed": bool(row["ai_allowed"]), "consentNote": row["consent_note"], "updatedAt": row["updated_at"], "isDefault": False}


def set_class(teacher_id: str, class_id: str, allowed: bool, note: str) -> Dict[str, Any]:
    if allowed and len(note.strip()) < 5:
        raise ValueError("consent_note_required")  # bật AI phải ghi căn cứ đồng ý
    with LOCK, connect() as conn:
        conn.execute("INSERT INTO class_privacy VALUES (?,?,?,?) ON CONFLICT(class_id) DO UPDATE SET ai_allowed=excluded.ai_allowed, "
                     "consent_note=excluded.consent_note, updated_at=excluded.updated_at", (class_id, int(allowed), note.strip()[:500], clock.now()))
    audit(teacher_id, "class_ai_" + ("on" if allowed else "off"), class_id, note.strip()[:200])
    return class_setting(class_id)


def acked(teacher_id: str) -> bool:
    with connect() as conn:
        row = conn.execute("SELECT version FROM privacy_acks WHERE teacher_id=?", (teacher_id,)).fetchone()
    return bool(row) and row["version"] == NOTICE_VERSION


def ack(teacher_id: str) -> None:
    with LOCK, connect() as conn:
        conn.execute("INSERT INTO privacy_acks VALUES (?,?,?) ON CONFLICT(teacher_id) DO UPDATE SET version=excluded.version, at=excluded.at",
                     (teacher_id, NOTICE_VERSION, clock.now()))
    audit(teacher_id, "privacy_ack", NOTICE_VERSION, "")


def audit(teacher_id: str, action: str, target: str, detail: str = "") -> None:
    with LOCK, connect() as conn:
        conn.execute("INSERT INTO audit_log VALUES (?,?,?,?,?,?)", (new_id("au"), teacher_id, action, target, detail[:300], clock.now()))


def audit_list(teacher_id: str, limit: int = 100) -> List[Dict[str, Any]]:
    with connect() as conn:
        rows = conn.execute("SELECT action, target, detail, at FROM audit_log WHERE teacher_id=? ORDER BY at DESC LIMIT ?", (teacher_id, limit)).fetchall()
    return [dict(r) for r in rows]


# ------------------------------------------------------------------ quyền của chủ thể dữ liệu
def export_student(student_id: str) -> Dict[str, Any]:
    with connect() as conn:
        st = conn.execute("SELECT s.id, s.name, s.login_code, c.name AS class_name FROM students s JOIN classes c ON c.id = s.class_id WHERE s.id=?",
                          (student_id,)).fetchone()
        if not st:
            raise KeyError(student_id)
        subs = conn.execute("SELECT run_id, question_id, mode, answer, confirmed, status, score, created_at, reviewed_at FROM submissions "
                            "WHERE student_id=? ORDER BY created_at", (student_id,)).fetchall()
        events = conn.execute("SELECT session_id, kc_id, item_id, kind, answer, created_at FROM learning_events WHERE student_id=? ORDER BY created_at",
                              (student_id,)).fetchall()
        mastery = conn.execute("SELECT kc_id, p_known, updated_at FROM mastery WHERE student_id=?", (student_id,)).fetchall()
        reports = conn.execute("SELECT week, payload FROM parent_reports WHERE student_id=? ORDER BY week", (student_id,)).fetchall()
        notes = conn.execute("SELECT item_key, prediction, result, report, done, updated_at FROM notebook_entries WHERE student_id=?", (student_id,)).fetchall()
    return {
        "exportedAt": clock.now(), "noticeVersion": NOTICE_VERSION,
        "student": {"id": st["id"], "name": st["name"], "className": st["class_name"]},
        "submissions": [{**dict(r), "confirmed": loads(r["confirmed"]) if r["confirmed"] else None} for r in subs],
        "learningEvents": [dict(r) for r in events], "mastery": [dict(r) for r in mastery],
        "parentReports": [{"week": r["week"], **loads(r["payload"])} for r in reports], "notebook": [dict(r) for r in notes],
    }


def delete_student(teacher_id: str, student_id: str) -> Dict[str, int]:
    """Xóa hẳn một học sinh (chuyển trường / xin xóa): bài nộp + ảnh, sự kiện học, mức nắm vững, báo cáo, vở ghi, link phụ huynh."""
    from hub.assignments import files

    with LOCK, connect() as conn:
        photos = [r["photo_path"] for r in conn.execute("SELECT photo_path FROM submissions WHERE student_id=? AND photo_path IS NOT NULL", (student_id,))]
        counts = {}
        for table in ("submissions", "learning_events", "mastery", "parent_reports", "notebook_entries", "parent_links"):
            counts[table] = conn.execute(f"DELETE FROM {table} WHERE student_id=?", (student_id,)).rowcount
        counts["students"] = conn.execute("DELETE FROM students WHERE id=?", (student_id,)).rowcount
    files.remove("submissions", photos)
    audit(teacher_id, "student_delete", student_id, json.dumps({k: v for k, v in counts.items() if v}))
    return {**counts, "photos": len(photos)}


def purge_photos(days: Optional[int] = None, class_ids: Optional[List[str]] = None) -> int:
    """Xóa ảnh vở cũ hơn `days` ngày (điểm, dòng bài làm, kết quả chấm vẫn giữ). Trả số ảnh đã xóa."""
    from hub.assignments import files

    cutoff = clock.now() - (days or retention_days()) * 86400
    with LOCK, connect() as conn:
        q = "SELECT s.id, s.photo_path FROM submissions s JOIN assignment_runs r ON r.id = s.run_id WHERE s.photo_path IS NOT NULL AND s.created_at < ?"
        args: List[Any] = [cutoff]
        if class_ids is not None:
            if not class_ids:
                return 0
            q += f" AND r.class_id IN ({','.join('?' * len(class_ids))})"
            args += class_ids
        rows = conn.execute(q, args).fetchall()
        for r in rows:
            conn.execute("UPDATE submissions SET photo_path=NULL WHERE id=?", (r["id"],))
    files.remove("submissions", [r["photo_path"] for r in rows])
    return len(rows)
