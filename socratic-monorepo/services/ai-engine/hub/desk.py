"""Bàn làm việc của giáo viên dạy MỘT môn cho NHIỀU lớp: gộp việc lặp lại qua mọi lớp vào một chỗ.

- Tổng quan mọi lớp: sĩ số, bài chờ chấm, lượt giao đang mở, kết quả lượt giao gần nhất, học sinh cần hỗ trợ, kiến thức yếu.
- Hộp chấm bài gộp mọi lớp (cũ nhất trước) + duyệt hàng loạt.
- Giao một bài cho nhiều lớp một lần (trên lớp hoặc bài về nhà có hạn).
- Sổ điểm theo lớp (học sinh × lượt giao, thang 10).
- Phiếu luyện tập theo lỗ hổng: kiến thức yếu nhất của lớp → câu trong kho học liệu cùng bài.

Mọi lớp ở đây là lớp console của giáo viên (tự nối sang lớp hub khi cần). Lớp / bài của giáo viên khác → KeyError (404).
"""
from __future__ import annotations

import time
from typing import Any, Dict, List, Optional

from hub import library, library_review, metrics, roster
from hub.assignments import bridge, metrics as asg_metrics, runs, store, submissions
from hub.db import LOCK, connect
from store.console_db import db as console_db

MAX_BATCH = 100
WEAK = 0.6  # mastery trung bình dưới mức này là "yếu"


def _console_tid(claims: Dict[str, Any]) -> Optional[str]:
    return claims.get("console") or bridge.console_teacher_for_hub(claims["subject"])


def classes(claims: Dict[str, Any]) -> List[Dict[str, Any]]:
    """Lớp console của giáo viên, mỗi lớp kèm mã lớp hub (nối lần đầu)."""
    tid = _console_tid(claims)
    if not tid:
        return []
    out = []
    for c in console_db().list_classes(tid):
        out.append({**c, "hubClassId": bridge.link_class(claims["subject"], c)})
    return out


def _class(claims: Dict[str, Any], console_class_id: str) -> Dict[str, Any]:
    c = next((c for c in classes(claims) if c["id"] == console_class_id), None)
    if c is None:
        raise KeyError(console_class_id)
    return c


# ------------------------------------------------------------------ tổng quan mọi lớp
def _pending_by_class(teacher_id: str) -> Dict[str, int]:
    out: Dict[str, int] = {}
    with connect() as conn:
        run_rows = conn.execute("SELECT id, class_id FROM assignment_runs WHERE teacher_id=?", (teacher_id,)).fetchall()
    for r in run_rows:
        n = sum(1 for s in submissions._latest(r["id"]) if s["status"] == "pending_teacher")
        if n:
            out[r["class_id"]] = out.get(r["class_id"], 0) + n
    return out


def _weak_kcs(cm: Dict[str, Any], top: int = 3) -> List[Dict[str, Any]]:
    labels = {k["id"]: k["label"] for k in cm["kcs"]}
    sums: Dict[str, List[float]] = {}
    for row in cm["heatmap"].values():
        for kc, p in row.items():
            if kc in labels:
                sums.setdefault(kc, []).append(p)
    avg = [{"id": k, "label": labels[k], "mastery": round(sum(v) / len(v), 3), "students": len(v)} for k, v in sums.items() if v]
    return sorted([a for a in avg if a["mastery"] < WEAK], key=lambda a: a["mastery"])[:top]


def overview(claims: Dict[str, Any]) -> Dict[str, Any]:
    teacher = claims["subject"]
    pending = _pending_by_class(teacher)
    out = []
    for c in classes(claims):
        hub_id = c["hubClassId"]
        cm = metrics.class_metrics(hub_id, teacher)
        class_runs = runs.list_for_class(teacher, hub_id)
        last = None
        if class_runs:
            r = class_runs[0]
            rm = asg_metrics.run_metrics(r)
            scores = [s["score10"] for s in rm["students"] if s["score10"] is not None]
            qrates = [q["submittedRate"] for q in rm["questions"]]
            last = {"runId": r["id"], "title": store.get(r["assignmentId"])["title"], "phase": r["phase"], "openedAt": r["openedAt"],
                    "submittedRate": round(sum(qrates) / len(qrates), 3) if qrates else 0.0,
                    "avgScore10": round(sum(scores) / len(scores), 2) if scores else None}
        support = [{"studentId": m["studentId"], "name": m["name"], "reasons": m["supportReasons"]} for m in cm["students"] if m["needsSupport"]]
        names = {s["id"]: s["name"] for s in roster.list_students(hub_id)}
        out.append({"consoleClassId": c["id"], "hubClassId": hub_id, "name": c["name"], "grade": c.get("grade", ""), "subject": c.get("subject", ""),
                    "studentCount": len(names), "pending": pending.get(hub_id, 0),
                    "openRuns": sum(1 for r in class_runs if r["phase"] != "closed"), "runs": len(class_runs),
                    "progress": round(cm["progress"], 3), "lastRun": last, "needsSupport": support, "weakKcs": _weak_kcs(cm)})
    return {"classes": out, "totals": {"classes": len(out), "students": sum(c["studentCount"] for c in out),
                                       "pending": sum(c["pending"] for c in out), "needsSupport": sum(len(c["needsSupport"]) for c in out)}}


# ------------------------------------------------------------------ hộp chấm bài gộp mọi lớp
def review_queue(claims: Dict[str, Any], console_class_id: Optional[str] = None) -> List[Dict[str, Any]]:
    teacher = claims["subject"]
    names = {c["hubClassId"]: c["name"] for c in classes(claims)}
    only = _class(claims, console_class_id)["hubClassId"] if console_class_id else None
    with connect() as conn:
        rows = conn.execute("SELECT id, class_id FROM assignment_runs WHERE teacher_id=? ORDER BY opened_at", (teacher,)).fetchall()
        students = {r["id"]: r["name"] for r in conn.execute("SELECT id, name FROM students")}
    out = []
    for r in rows:
        if only and r["class_id"] != only:
            continue
        pend = [s for s in submissions._latest(r["id"]) if s["status"] == "pending_teacher"]
        if not pend:
            continue
        run = runs.get(r["id"])
        a = store.get(run["assignmentId"])
        for s in pend:
            q = submissions.question_of(run, s["version"], s["question_id"])
            out.append({"submissionId": s["id"], "runId": run["id"], "hubClassId": run["classId"], "className": names.get(run["classId"], ""),
                        "title": a["title"], "questionId": q["id"], "label": q["label"], "questionText": q["text"], "type": q["type"],
                        "key": q.get("answer"), "rubric": q.get("rubric"), "points": q.get("points", 1), "studentId": s["student_id"], "studentName": students.get(s["student_id"], ""),
                        "mode": s["mode"], "answer": s["answer"], "confirmed": s["confirmed"], "grade": s["grade"],
                        "hasPhoto": bool(s["photo_path"]), "byTeacher": (s["ocr"] or {}).get("by") == "teacher", "createdAt": s["created_at"]})
    return sorted(out, key=lambda x: x["createdAt"])


class BatchLocked(Exception):
    pass


def review_batch(claims: Dict[str, Any], items: List[Dict[str, Any]], source: str = "teacher") -> Dict[str, Any]:
    """Duyệt nhiều bài một lần; bài không thuộc giáo viên / đã duyệt / lỗi được trả về `failed` (không làm hỏng cả lô).
    `source = "ai"` (nhận điểm AI gợi ý hàng loạt) chỉ được khi AI đã đo đạt ngưỡng (hub/ai_gate); điểm phải đúng điểm AI gợi ý."""
    from hub import ai_gate

    if source == "ai" and not ai_gate.batch_allowed():
        raise BatchLocked()
    done, failed = [], []
    for it in items[:MAX_BATCH]:
        sid = str(it.get("submissionId") or "")
        try:
            score = float(it.get("score"))
            if not 0 <= score <= 1:
                raise ValueError("bad_score")
            sub = submissions.get(sid)
            run = runs.owned(claims["subject"], sub["run_id"])
            if sub["status"] != "pending_teacher":
                raise ValueError("not_pending")
            if source == "ai" and ai_gate.suggest_score(sub["grade"]) != score:
                raise ValueError("not_ai_suggestion")  # lô "theo AI" không được lén chèn điểm khác
            submissions.review(run, sid, score)
            done.append(sid)
        except (KeyError, ValueError, TypeError) as exc:
            failed.append({"submissionId": sid, "reason": "not_found" if isinstance(exc, KeyError) else str(exc) or "bad_item"})
    return {"done": done, "failed": failed}


# ------------------------------------------------------------------ giao một bài cho nhiều lớp
def assign_many(claims: Dict[str, Any], assignment_id: str, console_class_ids: List[str], due_at: Optional[float] = None,
                assessment: str = "tx", reveal: str = "auto") -> Dict[str, Any]:
    """Mỗi lớp một lượt giao (mã riêng). Có `due_at` → bài về nhà có hạn (học sinh nộp tới hạn), không có → đang nhận bài trên lớp."""
    teacher = claims["subject"]
    a = store.owned(teacher, assignment_id)
    if not a["body"]:
        raise ValueError("assignment_has_no_questions")
    if due_at is not None and due_at <= time.time():
        raise ValueError("due_in_past")
    mine = {c["id"]: c for c in classes(claims)}
    unknown = [cid for cid in console_class_ids if cid not in mine]
    if unknown or not console_class_ids:
        raise KeyError(unknown[0] if unknown else "")
    out = []
    for cid in dict.fromkeys(console_class_ids):
        r = runs.open_run(teacher, assignment_id, mine[cid]["hubClassId"])
        runs.set_assessment(r["runId"], assessment)
        runs.set_reveal(r["runId"], reveal)
        if due_at is not None:
            runs.set_due(r["runId"], due_at)
            runs.close(r["runId"])  # hạn đã đặt nên lượt giao thành "bài về nhà" tới hạn
        out.append({"consoleClassId": cid, "className": mine[cid]["name"], **runs.run_view(runs.get(r["runId"])),
                    "classHasStudents": r["classHasStudents"]})
    return {"runs": out}


# ------------------------------------------------------------------ sổ điểm (Thông tư 22/2021/TT-BGDĐT)
def round1(x: Optional[float]) -> Optional[float]:
    """Làm tròn một chữ số thập phân, nửa lên (0,25 → 0,3) như sổ điểm, không theo kiểu "làm tròn chẵn" của Python."""
    if x is None:
        return None
    from decimal import ROUND_HALF_UP, Decimal

    return float(Decimal(str(x)).quantize(Decimal("0.1"), rounding=ROUND_HALF_UP))


def tt22_average(tx: List[float], gk: Optional[float], ck: Optional[float]) -> Optional[float]:
    """ĐTBmhk = (Tổng ĐĐGtx + 2 × ĐĐGgk + 3 × ĐĐGck) / (Số ĐĐGtx + 5). Thiếu giữa kỳ hoặc cuối kỳ → chưa tính."""
    if gk is None or ck is None:
        return None
    return round1((sum(tx) + 2 * gk + 3 * ck) / (len(tx) + 5))


def min_tx(periods_per_year: int) -> int:
    """Số lần ĐĐGtx tối thiểu mỗi học kỳ theo số tiết/năm của môn: ≤ 35 → 2; > 35 đến 70 → 3; > 70 → 4."""
    return 2 if periods_per_year <= 35 else 3 if periods_per_year <= 70 else 4


def gradebook(claims: Dict[str, Any], console_class_id: str, periods_per_year: int = 105) -> Dict[str, Any]:
    c = _class(claims, console_class_id)
    class_runs = list(reversed(runs.list_for_class(claims["subject"], c["hubClassId"])))  # cũ → mới, như sổ điểm giấy
    with connect() as conn:
        codes = {r["id"]: r["code"] for r in conn.execute("SELECT id, code FROM students WHERE class_id=?", (c["hubClassId"],))}
    students = roster.list_students(c["hubClassId"])
    cols, scores = [], {s["id"]: {} for s in students}
    for r in class_runs:
        rm = asg_metrics.run_metrics(r)
        a = store.get(r["assignmentId"])
        cols.append({"runId": r["id"], "title": a["title"], "kind": a["kind"], "openedAt": r["openedAt"], "phase": r["phase"],
                     "assessment": r.get("assessment", "tx"), "pending": sum(q["pending"] for q in rm["questions"]),
                     "reveal": r.get("reveal", "auto"), "keyRevealed": submissions.reveal_key(r)})
        for s in rm["students"]:
            if s["studentId"] in scores:
                scores[s["studentId"]][r["id"]] = round1(s["score10"])
    tx_cols = [col["runId"] for col in cols if col["assessment"] == "tx"]
    gk_col = next((col["runId"] for col in reversed(cols) if col["assessment"] == "gk"), None)  # nhiều bài giữa kỳ: lấy bài mới nhất
    ck_col = next((col["runId"] for col in reversed(cols) if col["assessment"] == "ck"), None)
    need = min_tx(periods_per_year)
    rows = []
    for s in students:
        mine = scores[s["id"]]
        vals = [v for v in mine.values() if v is not None]
        tx = [mine[r] for r in tx_cols if mine.get(r) is not None]
        gk, ck = (mine.get(gk_col) if gk_col else None), (mine.get(ck_col) if ck_col else None)
        missing = [m for m, ok in (("Thiếu ĐĐGgk", gk is not None), ("Thiếu ĐĐGck", ck is not None),
                                    (f"Mới {len(tx)}/{need} ĐĐGtx", len(tx) >= need)) if not ok]
        rows.append({"studentId": s["id"], "name": s["name"], "code": codes.get(s["id"], ""), "scores": mine,
                     "average": round(sum(vals) / len(vals), 2) if vals else None,
                     "missing": sum(1 for col in cols if mine.get(col["runId"]) is None),
                     "tt22": {"tx": tx, "gk": gk, "ck": ck, "tbm": tt22_average(tx, gk, ck), "notes": missing}})
    return {"consoleClassId": c["id"], "className": c["name"], "runs": cols, "students": rows,
            "tt22": {"txRuns": tx_cols, "gkRun": gk_col, "ckRun": ck_col, "minTx": need, "periodsPerYear": periods_per_year}}


def set_student_code(claims: Dict[str, Any], student_id: str, code: str) -> None:
    """Mã học sinh trên sổ điểm điện tử của trường (vnEdu, SMAS…), để ghép đúng dòng khi nhập điểm."""
    cls, owner = roster.student_owner(student_id)
    if owner != claims["subject"]:
        raise KeyError(student_id)
    with LOCK, connect() as conn:
        conn.execute("UPDATE students SET code=? WHERE id=?", (code.strip()[:40], student_id))


# ------------------------------------------------------------------ phiếu luyện tập theo lỗ hổng
def _matches(kc: Dict[str, Any], lesson_title: str) -> bool:
    a, b = library._fold(kc["label"]), library._fold(lesson_title)
    return kc["id"] == library.slug(lesson_title) or (len(a) >= 4 and (a in b or b in a))


def _done_texts(teacher_id: str, hub_class_id: str) -> set:
    """Đề các câu lớp đã được giao (để phiếu luyện không lặp lại đúng câu cũ)."""
    out = set()
    for r in runs.list_for_class(teacher_id, hub_class_id):
        for q in (store.get(r["assignmentId"])["body"] or {}).get("questions", []):
            out.add(library._fold(q["text"]).strip())
    return out


def practice(claims: Dict[str, Any], console_class_id: str, kc_ids: Optional[List[str]] = None, per_kc: int = 4,
             gemini_key: str = "", openrouter_key: str = "") -> Dict[str, Any]:
    """Kiến thức yếu nhất của lớp (hoặc `kc_ids` giáo viên chọn) → câu MỚI (lớp chưa làm) trong kho cùng bài, ưu tiên thông hiểu/vận dụng.
    Kho không đủ thì nhờ AI soạn câu tương tự (có khóa AI); vẫn thiếu thì `unmatched` liệt kê để giáo viên biết. Môn lấy từ lớp."""
    c = _class(claims, console_class_id)
    cm = metrics.class_metrics(c["hubClassId"], claims["subject"])
    weak = _weak_kcs(cm, top=5)
    labels = {k["id"]: k["label"] for k in cm["kcs"]}
    chosen = [{"id": k, "label": labels.get(k, k)} for k in kc_ids if k in labels] if kc_ids else weak[:3]
    subject = library.subject_of(c.get("subject") or "")
    grade = (c.get("grade") or "").strip()
    pool = library.bank(subject=subject, grade=grade or None) or library.bank(subject=subject)
    bad = library_review.flagged_ids()  # câu bị nhiều giáo viên báo sai: không tự bốc
    pool = [q for q in pool if q["id"] not in bad]
    done = _done_texts(claims["subject"], c["hubClassId"])
    picked, unmatched, seen, ai_used = [], [], set(), False
    order = {"th": 0, "vd": 1, "nb": 2}
    for kc in chosen:
        related = [q for q in pool if _matches(kc, q["lessonTitle"])]
        fresh = sorted([q for q in related if q["id"] not in seen and library._fold(q["text"]).strip() not in done],
                       key=lambda q: order.get(q.get("level", "th"), 1))[:per_kc]
        for q in fresh:
            seen.add(q["id"])
            picked.append({**q, "kcLabel": kc["label"]})
        if len(fresh) < per_kc and subject:  # kho hết câu mới cho kiến thức này: AI soạn câu cùng dạng
            seed = related[0]["text"] if related else ""
            gen = library.generate(subject, grade, kc["label"], per_kc - len(fresh), "", None, seed, gemini_key, openrouter_key)
            for q in gen["questions"]:
                ai_used = True
                picked.append({**q, "ai": True, "kcLabel": kc["label"], "lessonTitle": kc["label"]})
            if not fresh and not gen["questions"]:
                unmatched.append(kc["label"])
    return {"className": c["name"], "subject": subject, "weakKcs": weak, "chosen": chosen, "questions": picked, "unmatched": unmatched,
            "aiUsed": ai_used}
