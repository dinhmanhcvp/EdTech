"""Luyện tập theo điểm yếu cho học sinh (đỉnh 3).

- Gợi ý: các kiến thức em nắm chưa chắc (mastery BKT < 0,6, nhãn lấy từ bài thầy cô đã giao / giáo án) và các câu đã đến hạn ôn.
- Câu luyện: câu soạn sẵn của kho (`library.bank`) thuộc bài khớp với kiến thức đó; kho hết câu mới thì AI soạn câu tương tự
  (chỉ gửi chủ đề và câu mẫu, không gửi gì của học sinh). Câu bị nhiều giáo viên báo sai không được dùng.
- KHÔNG LỘ ĐỀ: câu nằm trong bất kỳ đề kiểm tra nào của thầy cô lớp em (tài nguyên loại `exam`, hoặc lượt giao giữa kỳ / cuối kỳ),
  hay trong một lượt giao còn mở của lớp em, không bao giờ được đưa vào luyện tập.
- Chấm ngay, lượt thử như phiếu bài tập (trắc nghiệm, Đúng/Sai 2 lần; đáp số 3 lần). Đáp án chỉ trả về khi em đã đúng hoặc hết lượt.
- Bằng chứng học tập: CHỈ lần trả lời đầu tiên của mỗi vòng (lần luyện đầu, mỗi lần ôn) thành một dòng `learning_events`
  (phiên `practice`) → mastery → chỉ số lớp của thầy cô, báo cáo phụ huynh. Làm lại tới khi đúng không cộng thêm.
- Ôn lại cách quãng (hộp Leitner): sai ngay lần đầu → gặp lại sau 1 ngày; ôn đúng ngay → 3, 7, 14 ngày rồi thôi; ôn sai → về 1 ngày.
"""
from __future__ import annotations

import json
import random
from typing import Any, Dict, List, Optional

from hub import clock, library, library_review
from hub.assignments import grader, runs, store
from hub.db import LOCK, connect, new_id
from hub.grading import PRIOR, bkt_update

TYPES = ("choice", "truefalse", "short")
ATTEMPTS = {"choice": 2, "truefalse": 2, "short": 3}
WEAK = 0.6
REVIEW_DAYS = (1, 3, 7, 14)
DAY = 86400
MAX_COUNT = 10
SESSION = "practice"


class PracticeError(Exception):
    """Lỗi có mã cho router: `no_topic` (không có gì để luyện), `done` (câu đã xong), `not_gradable` (máy chưa hiểu cách viết)."""


# ------------------------------------------------------------------ lớp, nhãn kiến thức, câu đang giữ kín
def _student(student_id: str) -> Dict[str, Any]:
    with connect() as conn:
        row = conn.execute("SELECT s.id, s.class_id, c.subject, c.teacher_id FROM students s JOIN classes c ON c.id = s.class_id WHERE s.id=?",
                           (student_id,)).fetchone()
        if not row:
            raise KeyError(student_id)
        link = conn.execute("SELECT console_class_id FROM class_links WHERE hub_class_id=?", (row["class_id"],)).fetchone()
        teachers = {r["teacher_id"] for r in conn.execute("SELECT DISTINCT teacher_id FROM assignment_runs WHERE class_id=?", (row["class_id"],))}
    grade = ""
    if link:  # khối lớp nằm ở lớp console được nối
        from hub.assignments import bridge
        from store.console_db import db as console_db

        console_tid = bridge.console_teacher_for_hub(row["teacher_id"])
        cc = console_db().get_class(console_tid, link["console_class_id"]) if console_tid else None
        grade = str((cc or {}).get("grade") or "").strip()
    return {"id": row["id"], "classId": row["class_id"], "subject": library.subject_of(row["subject"] or ""), "grade": grade,
            "teachers": teachers | {row["teacher_id"]}, "consoleClassId": link["console_class_id"] if link else None}


FOCUS_DAYS = 21


def _focus(st: Dict[str, Any], mastery: Dict[str, float]) -> List[Dict[str, Any]]:
    """Chủ đề các tiết vừa học của lớp (gói tiết trên bảng: kiến thức giáo án + tên tiết / phần / mô phỏng đã mở).
    Phần em còn yếu (hoặc chưa có dữ liệu) đứng trước; phần em đã chắc (≥ 0,85) không gợi ý lại."""
    if not st.get("consoleClassId"):
        return []
    from store.console_db import db as console_db

    out: Dict[str, Dict[str, Any]] = {}
    for pkg in console_db().class_topics(st["consoleClassId"], clock.now() - FOCUS_DAYS * DAY):
        for t in pkg["topics"]:
            p = mastery.get(t["id"])
            if t["id"] in out or (p is not None and p >= 0.85):
                continue
            out[t["id"]] = {"kcId": t["id"], "label": t["label"], "periodTitle": pkg["title"], "at": pkg["at"],
                            "mastery": round(p, 2) if p is not None else None, "fromPlan": t.get("source") == "plan"}
    items = list(out.values())
    items.sort(key=lambda x: (-x["at"], x["mastery"] if x["mastery"] is not None else 0.5, not x["fromPlan"]))
    return items[:6]


def _labels(teachers: set) -> Dict[str, str]:
    """Mã kiến thức → nhãn, từ câu bài tập / đề và các phần giáo án của thầy cô lớp em."""
    from hub import plans

    labels: Dict[str, str] = {}
    for tid in teachers:
        for a in store.list_for(tid):
            for q in (store.get(a["id"]).get("body") or {}).get("questions", []):
                for kc in q.get("kcs", []):
                    labels.setdefault(kc["id"], kc["label"])
        for p in plans.list_plans(tid, include_archived=True):
            for section in plans.get_plan(p["id"])["body"]["sections"]:
                for kc in section.get("kcs", []):
                    labels.setdefault(kc["id"], kc["label"])
    return labels


def reserved_texts(class_id: str, teachers: set) -> set:
    """Đề (gấp, bỏ dấu) của mọi câu đang giữ kín: đề kiểm tra của thầy cô (cả đề chưa giao), lượt giao giữa kỳ / cuối kỳ,
    và lượt giao còn mở của lớp em."""
    out: set = set()

    def add(aid: str) -> None:
        for q in (store.get(aid).get("body") or {}).get("questions", []):
            out.add(library._fold(q["text"]).strip())

    for tid in teachers:
        for a in store.list_for(tid):
            if a.get("kind") == "exam":
                add(a["id"])
    with connect() as conn:
        ids = [r["id"] for r in conn.execute("SELECT id FROM assignment_runs WHERE class_id=? OR teacher_id IN (%s)" % ",".join("?" * len(teachers)),
                                             (class_id, *teachers))]
    for rid in ids:
        r = runs.get(rid)
        if r.get("assessment") in ("gk", "ck") or (r["classId"] == class_id and r["phase"] != "closed"):
            add(r["assignmentId"])
    return out


def _matches(kc: Dict[str, str], lesson_title: str) -> bool:
    a, b = library._fold(kc["label"]), library._fold(lesson_title)
    return kc["id"] == library.slug(lesson_title) or (len(a) >= 4 and (a in b or b in a))


# ------------------------------------------------------------------ đọc / ghi câu luyện
def _row(r) -> Dict[str, Any]:
    out = dict(r)
    out["question"] = json.loads(out["question"])
    return out


def _items(student_id: str, where: str = "", args: tuple = ()) -> List[Dict[str, Any]]:
    with connect() as conn:
        rows = conn.execute(f"SELECT * FROM practice_items WHERE student_id=? {where} ORDER BY created_at, rowid", (student_id, *args)).fetchall()
    return [_row(r) for r in rows]


def _get(student_id: str, item_id: str) -> Dict[str, Any]:
    found = _items(student_id, "AND id=?", (item_id,))
    if not found:
        raise KeyError(item_id)
    return found[0]


def public(item: Dict[str, Any]) -> Dict[str, Any]:
    """Câu gửi cho học sinh: chưa xong thì KHÔNG có đáp án."""
    q = item["question"]
    out = {"itemId": item["id"], "type": q["type"], "text": q["text"], "options": q.get("options"), "level": q.get("level"),
           "kcLabel": item["kc_label"], "source": item["source"], "attempts": item["attempts"], "score": item["score"],
           "done": bool(item["done"]), "round": item["round"],
           "attemptsLeft": 0 if item["done"] else max(0, ATTEMPTS[q["type"]] - item["attempts"])}
    if item["done"]:
        out["key"] = q["answer"]
    return out


# ------------------------------------------------------------------ tổng quan
def overview(student_id: str) -> Dict[str, Any]:
    st = _student(student_id)
    labels = _labels(st["teachers"])
    with connect() as conn:
        mastery = {r["kc_id"]: r["p_known"] for r in conn.execute("SELECT kc_id, p_known FROM mastery WHERE student_id=?", (student_id,))}
    weak = sorted([{"kcId": kc, "label": labels[kc], "mastery": round(p, 2)} for kc, p in mastery.items() if p < WEAK and kc in labels],
                  key=lambda w: w["mastery"])[:6]
    if weak:  # số câu kho còn luyện được ngay (không giữ kín, chưa luyện) — 0 thì app nói rõ thay vì để em bấm vào ngõ cụt
        reserved = reserved_texts(st["classId"], st["teachers"])
        flagged = library_review.flagged_ids()
        practiced = {i["ref"] for i in _items(student_id) if i["ref"]}
        lessons_all = [l for _, _, _, l in library._lessons()]
        for w in weak:
            kc = {"id": w["kcId"], "label": w["label"]}
            w["fresh"] = sum(1 for l in lessons_all if _matches(kc, l["title"]) for q in library.bank(lesson_id=l["id"])
                             if q["type"] in TYPES and q["id"] not in flagged and q["id"] not in practiced
                             and library._fold(q["text"]).strip() not in reserved)
    now = clock.now()
    items = _items(student_id)
    due = [i for i in items if i["done"] and i["review_at"] is not None and i["review_at"] <= now]
    current = [public(i) for i in items if not i["done"]]
    sessions: Dict[str, Dict[str, Any]] = {}
    for i in items:
        s = sessions.setdefault(i["session_id"], {"sessionId": i["session_id"], "kcLabel": i["kc_label"], "at": i["created_at"], "total": 0, "firstTry": 0})
        s["total"] += 1
        s["firstTry"] += 1 if i["first_score"] is not None and i["first_score"] >= 1 else 0
    lessons = []
    if st["subject"]:
        seen = set()
        for b, _, ch, lesson in library._lessons():
            if b["subject"] == st["subject"] and (not st["grade"] or b["grade"] == st["grade"]) and lesson["id"] not in seen:
                seen.add(lesson["id"])
                lessons.append({"lessonId": lesson["id"], "title": lesson["title"], "grade": b["grade"], "chapter": ch["title"]})
    return {"weak": weak, "classFocus": _focus(st, mastery), "due": len(due), "dueKcs": sorted({i["kc_label"] for i in due}), "current": current,
            "recent": sorted(sessions.values(), key=lambda s: -s["at"])[:5], "lessons": lessons, "subject": st["subject"], "grade": st["grade"]}


# ------------------------------------------------------------------ bắt đầu một lượt luyện
def start(student_id: str, kc_id: Optional[str] = None, lesson_id: Optional[str] = None, count: int = 5,
          gemini_key: str = "", openrouter_key: str = "") -> Dict[str, Any]:
    st = _student(student_id)
    count = max(1, min(MAX_COUNT, int(count or 5)))
    lesson_list = [lesson for _, _, _, lesson in library._lessons()]
    if lesson_id:
        lesson = next((l for l in lesson_list if l["id"] == lesson_id), None)
        if lesson is None:
            raise KeyError(lesson_id)
        kc = {"id": library.slug(lesson["title"]), "label": lesson["title"]}
        matched = [lesson]
    else:
        labels = _labels(st["teachers"])
        if kc_id and kc_id not in labels:  # chủ đề của tiết vừa học (gói tiết), không nằm trong bài giao / giáo án
            with connect() as conn:
                mastery = {r["kc_id"]: r["p_known"] for r in conn.execute("SELECT kc_id, p_known FROM mastery WHERE student_id=?", (student_id,))}
            labels.update({f["kcId"]: f["label"] for f in _focus(st, mastery)})
        if not kc_id:
            weak = overview(student_id)["weak"]
            if not weak:
                raise PracticeError("no_topic")
            kc_id = weak[0]["kcId"]
        kc = {"id": kc_id, "label": labels.get(kc_id, kc_id)}
        matched = [l for l in lesson_list if _matches(kc, l["title"])]
    reserved = reserved_texts(st["classId"], st["teachers"])
    flagged = library_review.flagged_ids()
    practiced = {i["ref"] for i in _items(student_id) if i["ref"]}
    all_bank = [q for l in matched for q in library.bank(lesson_id=l["id"]) if q["type"] in TYPES and q["id"] not in flagged]
    pool = [q for q in all_bank if library._fold(q["text"]).strip() not in reserved]
    held = len(all_bank) - len(pool)  # câu đang nằm trong đề / bài đang giao của thầy cô
    fresh = [q for q in pool if q["id"] not in practiced]
    rng = random.Random()
    rng.shuffle(fresh)
    order = {"nb": 0, "th": 1, "vd": 2}  # kiến thức còn yếu: đi từ nhận biết lên vận dụng
    picked = sorted(fresh[:count], key=lambda q: order.get(q.get("level", "th"), 1))
    chosen = [("bank", q["id"], {k: q.get(k) for k in ("type", "text", "options", "answer", "level")}) for q in picked]
    note = None
    subject = st["subject"] or next((b["subject"] for b, _, _, l in library._lessons() if l in matched), None)
    if len(chosen) < count and subject:  # kho hết câu mới cho phần này: AI soạn câu tương tự (không gửi gì của học sinh)
        seed = (pool[0]["text"] if pool else "")
        gen = library.generate(subject, st["grade"], kc["label"], count - len(chosen), "", list(TYPES), seed, gemini_key, openrouter_key)
        for q in gen["questions"]:
            if q["type"] in TYPES and library._fold(q["text"]).strip() not in reserved:
                chosen.append(("ai", None, {k: q.get(k) for k in ("type", "text", "options", "answer", "level")}))
        if not chosen:
            note = gen.get("note")
    if not chosen:
        if held and not pool:
            note = ("Các câu của bài này đang nằm trong bài kiểm tra hoặc bài thầy cô đang giao, nên chưa luyện được. "
                    "Em luyện bài khác, hoặc quay lại sau khi thầy cô thu bài nhé.")
        return {"sessionId": None, "kcId": kc["id"], "kcLabel": kc["label"], "questions": [],
                "note": note or "Chưa có câu luyện mới cho phần này. Em thử phần khác hoặc ôn lại câu đã sai nhé."}
    session_id, now = new_id("ps"), clock.now()
    rows = [(new_id("pi"), student_id, session_id, kc["id"], kc["label"][:80], src, ref, json.dumps(q, ensure_ascii=False), now)
            for src, ref, q in chosen]
    with LOCK, connect() as conn:
        conn.executemany("INSERT INTO practice_items (id, student_id, session_id, kc_id, kc_label, source, ref, question, created_at) "
                         "VALUES (?,?,?,?,?,?,?,?,?)", rows)
    return {"sessionId": session_id, "kcId": kc["id"], "kcLabel": kc["label"], "note": None,
            "questions": [public(_get(student_id, r[0])) for r in rows]}


def start_review(student_id: str, limit: int = MAX_COUNT) -> Dict[str, Any]:
    """Mở một vòng ôn cho các câu đã đến hạn (cũ nhất trước)."""
    now = clock.now()
    due = sorted([i for i in _items(student_id) if i["done"] and i["review_at"] is not None and i["review_at"] <= now],
                 key=lambda i: i["review_at"])[:limit]
    with LOCK, connect() as conn:
        for i in due:
            conn.execute("UPDATE practice_items SET done=0, attempts=0, score=NULL, round=round+1, first_score=NULL WHERE id=?", (i["id"],))
    return {"questions": [public(_get(student_id, i["id"])) for i in due]}


# ------------------------------------------------------------------ trả lời
def _evidence(student_id: str, item: Dict[str, Any], score: float, given: str) -> None:
    """Lần trả lời đầu của một vòng: một dòng learning_events + cập nhật mastery (cùng quy tắc với bài được giao)."""
    kind = "correct" if score >= 0.5 else "incorrect"
    now = clock.now()
    item_ref = f"practice:{item['id']}:{item['round']}"
    with LOCK, connect() as conn:
        cur = conn.execute("INSERT OR IGNORE INTO learning_events VALUES (?,?,?,?,?,?,?,?,?,?)",
                           (new_id("ev"), student_id, SESSION, SESSION, item["kc_id"], item_ref, kind, given[:200] or None, item_ref, now))
        if cur.rowcount:
            row = conn.execute("SELECT p_known FROM mastery WHERE student_id=? AND kc_id=?", (student_id, item["kc_id"])).fetchone()
            p = bkt_update(row["p_known"] if row else PRIOR, kind == "correct")
            conn.execute("INSERT INTO mastery VALUES (?,?,?,?) ON CONFLICT(student_id, kc_id) DO UPDATE SET p_known=excluded.p_known, "
                         "updated_at=excluded.updated_at", (student_id, item["kc_id"], p, now))


def answer(student_id: str, item_id: str, choice: Optional[int] = None, text: Optional[str] = None) -> Dict[str, Any]:
    item = _get(student_id, item_id)
    if item["done"]:
        raise PracticeError("done")
    q = item["question"]
    if q["type"] == "choice" and choice is not None:
        score: Optional[float] = 1.0 if grader.grade_choice(choice, q["answer"]) else 0.0
        given = str(choice)
    elif q["type"] == "truefalse" and text is not None:
        score = grader.grade_truefalse(text, q["answer"])
        given = text.strip()
    elif q["type"] == "short" and text is not None and text.strip():
        verdict = grader.grade_short(text, q["answer"])
        if verdict is None:  # máy chưa hiểu cách viết: không tính lượt, nhờ em viết lại dạng số
            raise PracticeError("not_gradable")
        score, given = (1.0 if verdict else 0.0), text.strip()
    else:
        raise PracticeError("wrong_mode")
    if score is None:
        raise PracticeError("wrong_mode")
    attempts = item["attempts"] + 1
    first = item["attempts"] == 0
    if first:
        _evidence(student_id, item, score, given)
    correct = score >= 1
    done = correct or attempts >= ATTEMPTS[q["type"]]
    first_score = score if first else item["first_score"]
    box, review_at = item["box"], item["review_at"]
    if done:
        now = clock.now()
        if first_score is not None and first_score >= 1:
            if item["round"] == 0:  # đúng ngay lần luyện đầu: không cần nhắc lại
                review_at = None
            else:
                box = box + 1
                review_at = None if box >= len(REVIEW_DAYS) else now + REVIEW_DAYS[box] * DAY
        else:
            box, review_at = 0, now + REVIEW_DAYS[0] * DAY
    with LOCK, connect() as conn:
        conn.execute("UPDATE practice_items SET attempts=?, score=?, done=?, first_score=?, box=?, review_at=?, answered_at=? WHERE id=?",
                     (attempts, score, int(done), first_score, box, review_at, clock.now(), item_id))
    out = public(_get(student_id, item_id))
    out["correct"] = correct
    out["reviewInDays"] = round((review_at - clock.now()) / DAY) if done and review_at else None
    return out
