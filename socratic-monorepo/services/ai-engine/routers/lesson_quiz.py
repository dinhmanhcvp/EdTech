"""Bài kiểm tra cuối tiết 5-10 phút theo lối Socratic: học sinh làm bài và thống kê cả lớp.

Đề do bảng dựng từ ngân hàng câu hỏi soạn sẵn (apps/teacher-board/src/utils/quizBank), đi kèm bản xem lại; máy chủ không ra đề và không gọi AI.

- `POST /api/v1/student/recap/{code}/answer`: học sinh trả lời theo mã xem lại, không cần đăng nhập, không gửi tên. Sai thì nhận
  câu gợi mở, các bước dẫn dắt, lý thuyết và công thức; KHÔNG bao giờ nhận đáp án, kể cả khi hết lượt. Chỉ khi em tự làm đúng mới nhận ý cốt lõi.
  Đề công khai không kèm đáp án (xem `public_quiz`).
  Câu đúng/sai (`kind` = "tf"): `choice` là số nhị phân, bit thứ i bằng 1 khi em cho ý thứ i là đúng; sai thì chỉ báo đúng được mấy ý, không nói là ý nào.
- `GET /api/v1/student/recap/{code}/results`: giáo viên xem cả lớp làm tới đâu, câu nào hổng; chỉ có số đếm.
"""
import time
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from security import require_roles
from student_context import _LOCK, _connect, get_snapshot

router = APIRouter(tags=["Lesson quiz"])

MAX_STUDENTS = 200
# những gì đưa cho em khi chưa ra: câu gợi mở, các bước dẫn dắt, lý thuyết, nghĩa từng đại lượng; không phần nào chứa kết quả
HELP = ("hint", "steps", "theory", "terms")


def public_quiz(snap: Dict[str, Any]) -> Dict[str, Any]:
    """Đề cho học sinh: bỏ đáp án, ý cốt lõi, lí do của từng ý; phần giúp đỡ chỉ gửi sẵn với câu tự nói (câu lựa chọn thì sai rồi mới nhận)."""
    quiz = snap.get("quiz")
    if not isinstance(quiz, dict) or not isinstance(quiz.get("questions"), list):
        return snap
    return {**snap, "quiz": {**quiz, "questions": [{k: q[k] for k in ("id", "kind", "q", "options", "focusId", "sim", *(() if q.get("options") else HELP)) if k in q} for q in quiz["questions"] if isinstance(q, dict)]}}


def answer_space(q: Dict[str, Any]) -> int:
    """Số câu trả lời có thể có của một câu chọn: 2^số ý với câu đúng/sai, số phương án với câu thường."""
    n = len(q["options"])
    return 2 ** n if q.get("kind") == "tf" else n


def max_tries(q: Dict[str, Any]) -> int:
    """Câu ba phương án thử hai lần; câu bốn phương án và câu đúng/sai thử ba lần."""
    return 2 if len(q["options"]) <= 3 and q.get("kind") != "tf" else 3


def _matched(q: Dict[str, Any], choice: int) -> List[bool]:
    return [(choice >> i & 1) == (q["answer"] >> i & 1) for i in range(len(q["options"]))]


def _questions(code: str) -> List[Dict[str, Any]]:
    snap = get_snapshot(f"recap-{code}") if 0 < len(code) <= 40 else None
    qs = ((snap or {}).get("quiz") or {}).get("questions")
    if not isinstance(qs, list) or not qs:
        raise HTTPException(status_code=404, detail="quiz_not_found")
    return qs


class Answer(BaseModel):
    sid: str = Field(min_length=8, max_length=40, pattern=r"^[A-Za-z0-9_-]+$")
    qid: str = Field(min_length=1, max_length=40)
    choice: Optional[int] = Field(default=None, ge=0, le=15)
    # câu tự nói: chỉ báo "đã viết xong", lời của em ở lại trên máy của em
    done: bool = False
    # tự đánh giá theo các tiêu chí hiện trên màn hình: 0 chưa, 1 một phần, 2 đủ ý
    self_mark: Optional[int] = Field(default=None, ge=0, le=2)


@router.post("/api/v1/student/recap/{code}/answer")
def answer_quiz(code: str, a: Answer) -> Dict[str, Any]:
    q = next((x for x in _questions(code) if x.get("id") == a.qid), None)
    if q is None:
        raise HTTPException(status_code=404, detail="question_not_found")
    is_open = not q.get("options")
    if (not is_open and (a.choice is None or a.choice >= answer_space(q))) or (is_open and not a.done and a.self_mark is None):
        raise HTTPException(status_code=422, detail="bad_answer")
    with _LOCK, _connect() as conn:
        row = conn.execute("SELECT tries, first, last, self FROM quiz_answers WHERE code=? AND sid=? AND qid=?", (code, a.sid, a.qid)).fetchone()
        if row is None:
            n = conn.execute("SELECT COUNT(DISTINCT sid) AS n FROM quiz_answers WHERE code=? AND sid<>?", (code, a.sid)).fetchone()["n"]
            if n >= MAX_STUDENTS:
                raise HTTPException(status_code=429, detail="quiz_full")
        tries, first, last, mark = (row["tries"], row["first"], row["last"], row["self"]) if row else (0, None, None, None)
        if is_open:
            tries, mark = max(1, tries), a.self_mark if a.self_mark is not None else mark
        elif last != q["answer"] and tries < max_tries(q):  # trả lời xong rồi (đúng, hoặc hết lượt) thì không ghi thêm
            tries, last = tries + 1, a.choice
            first = a.choice if first is None else first
        conn.execute("INSERT INTO quiz_answers VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(code,sid,qid) DO UPDATE SET tries=excluded.tries,first=excluded.first,last=excluded.last,self=excluded.self,updated_at=excluded.updated_at",
                     (code, a.sid, a.qid, tries, first, last, mark, time.time()))
    if is_open:
        return {"done": True}
    tf = q.get("kind") == "tf"
    if last == q["answer"]:
        return {"right": True, "done": True, "key": q.get("key", ""), **({"whys": q.get("whys", [])} if tf else {})}
    return {"right": False, "done": tries >= max_tries(q), "left": max(0, max_tries(q) - tries), **{k: q[k] for k in HELP if q.get(k)}, **({"matched": sum(_matched(q, last))} if tf else {})}


@router.get("/api/v1/student/recap/{code}/results")
def quiz_results(code: str, _claims: dict = Depends(require_roles({"teacher", "admin"}))) -> Dict[str, Any]:
    qs = _questions(code)
    with _LOCK, _connect() as conn:
        rows = [dict(r) for r in conn.execute("SELECT sid,qid,tries,first,last,self FROM quiz_answers WHERE code=?", (code,)).fetchall()]
    out = []
    for q in qs:
        mine = [r for r in rows if r["qid"] == q.get("id")]
        if q.get("options"):
            out.append({"id": q["id"], "answered": len(mine), "first": sum(r["first"] == q["answer"] for r in mine), "after_hint": sum(r["first"] != q["answer"] and r["last"] == q["answer"] for r in mine),
                        # câu đúng/sai: mỗi ý có bao nhiêu em xét đúng ngay lần đầu; câu thường: mỗi phương án có bao nhiêu em chọn
                        **({"items": [sum(_matched(q, r["first"])[i] for r in mine) for i in range(len(q["options"]))]} if q.get("kind") == "tf"
                           else {"choices": [sum(r["first"] == i for r in mine) for i in range(len(q["options"]))]})})
        else:
            out.append({"id": q["id"], "answered": len(mine), "self": [sum(r["self"] == i for r in mine) for i in range(3)]})
    return {"students": len({r["sid"] for r in rows}), "questions": out}
