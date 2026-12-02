"""Lượt giao bài: bảng (X-Board-Token của tiết console), giáo viên (phiên console / token hub), học sinh (token hub)."""
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.concurrency import run_in_threadpool
from pydantic import BaseModel, ConfigDict, Field, ValidationError

from hub import roster
from hub.assignments import bridge, runs, store, submissions
from hub.assignments.schema import public_body
from hub.auth import require_hub

router = APIRouter(prefix="/api/v1/hub", tags=["Hub assignment runs"])
teacher = require_hub("teacher")
student = require_hub("student")


class OpenRun(BaseModel):
    model_config = ConfigDict(extra="forbid")
    assignmentId: str = Field(min_length=1, max_length=40)


class TeacherOpenRun(OpenRun):
    classId: str = Field(min_length=1, max_length=40)


class DueDate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    dueAt: float


class NewQuestion(BaseModel):
    model_config = ConfigDict(extra="forbid")
    question: Dict[str, Any]


def _not_found() -> HTTPException:
    return HTTPException(status_code=404, detail="not_found")


def _assignment_public(a: Dict[str, Any]) -> Dict[str, Any]:
    return {"id": a["id"], "version": a["version"], "body": public_body(a["body"]) if a["body"] else None, "pages": a["pages"],
            "title": a["title"], "subject": a["subject"], "kind": a["kind"]}


# ------------------------------------------------------------------ bảng
def _board_run(ctx: Dict[str, Any], run_id: str) -> Dict[str, Any]:
    try:
        run = runs.get(run_id)
    except KeyError:
        raise _not_found()
    if run["periodId"] != ctx["period"]["id"]:
        raise _not_found()
    return run


@router.get("/board/assignments")
def board_assignments(ctx: dict = Depends(bridge.require_board)):
    return {"assignments": [a for a in store.list_for(ctx["hubTeacherId"]) if a["currentVersion"] > 0]}


@router.get("/board/assignments/{aid}")
def board_assignment(aid: str, ctx: dict = Depends(bridge.require_board)):
    try:
        return _assignment_public(store.owned(ctx["hubTeacherId"], aid))
    except KeyError:
        raise _not_found()


@router.post("/board/assignments/{aid}/questions")
def board_add_question(aid: str, req: NewQuestion, ctx: dict = Depends(bridge.require_board)):
    try:
        store.owned(ctx["hubTeacherId"], aid)
        return store.add_question(aid, req.question)
    except KeyError:
        raise _not_found()
    except ValidationError as exc:
        raise HTTPException(status_code=422, detail=[{"loc": e["loc"], "msg": e["msg"]} for e in exc.errors()][:10])


@router.post("/board/runs")
def board_open_run(req: OpenRun, ctx: dict = Depends(bridge.require_board)):
    if not ctx["hubClassId"]:
        raise HTTPException(status_code=409, detail="period_has_no_class")
    try:
        return runs.open_run(ctx["hubTeacherId"], req.assignmentId, ctx["hubClassId"], ctx["period"]["id"], ctx["consoleTeacherId"])
    except KeyError:
        raise _not_found()
    except ValueError as exc:
        raise HTTPException(status_code=409, detail=str(exc))


@router.post("/board/runs/{run_id}/close")
def board_close_run(run_id: str, ctx: dict = Depends(bridge.require_board)):
    _board_run(ctx, run_id)
    return runs.run_view(runs.close(run_id))


# ------------------------------------------------------------------ giáo viên
def _teacher_run(claims: dict, run_id: str) -> Dict[str, Any]:
    try:
        return runs.owned(claims["subject"], run_id)
    except KeyError:
        raise _not_found()


@router.post("/runs")
def teacher_open_run(req: TeacherOpenRun, claims: dict = Depends(teacher)):
    try:
        roster.owned_class(claims["subject"], req.classId)
        return runs.open_run(claims["subject"], req.assignmentId, req.classId)
    except KeyError:
        raise _not_found()
    except ValueError as exc:
        raise HTTPException(status_code=409, detail=str(exc))


@router.get("/runs")
def teacher_runs(classId: str, claims: dict = Depends(teacher)):
    try:
        roster.owned_class(claims["subject"], classId)
    except KeyError:
        raise _not_found()
    return {"runs": [runs.run_view(r) for r in runs.list_for_class(claims["subject"], classId)]}


@router.put("/runs/{run_id}")
def teacher_set_due(run_id: str, req: DueDate, claims: dict = Depends(teacher)):
    _teacher_run(claims, run_id)
    return runs.run_view(runs.set_due(run_id, req.dueAt))


@router.post("/runs/{run_id}/close")
def teacher_close_run(run_id: str, claims: dict = Depends(teacher)):
    _teacher_run(claims, run_id)
    return runs.run_view(runs.close(run_id))


# ------------------------------------------------------------------ học sinh
@router.get("/runs/by-code/{code}")
def student_run(code: str, claims: dict = Depends(student)):
    try:
        run = runs.by_code(code)
    except KeyError:
        raise _not_found()
    try:
        runs.check_student(run, claims["subject"])
    except PermissionError:
        raise HTTPException(status_code=403, detail="not_in_class")
    if run["phase"] == "closed":
        raise HTTPException(status_code=410, detail="run_closed")
    a = store.get(run["assignmentId"])
    return {"runId": run["id"], "phase": run["phase"], "dueAt": run["dueAt"], **_assignment_public(a),
            "examMode": submissions.exam_mode(run), "assessment": run.get("assessment", "tx"),
            "attemptLimits": {} if submissions.exam_mode(run) else submissions.EXERCISE_ATTEMPTS,
            "mine": submissions.mine(run, claims["subject"])}


class AnswerRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    questionId: str = Field(min_length=1, max_length=40)
    version: int = Field(ge=1)
    requestId: str = Field(min_length=1, max_length=80)
    choice: Optional[int] = Field(default=None, ge=0, le=5)
    text: Optional[str] = Field(default=None, max_length=200)


def _student_run(run_id: str, claims: dict) -> Dict[str, Any]:
    try:
        run = runs.get(run_id)
        runs.check_student(run, claims["subject"])
    except KeyError:
        raise _not_found()
    except PermissionError:
        raise HTTPException(status_code=403, detail="not_in_class")
    return run


def _submission_errors(fn):
    try:
        return fn()
    except PermissionError as exc:
        raise HTTPException(status_code=410, detail=str(exc))
    except submissions.RequestConflict:
        raise HTTPException(status_code=409, detail="request_conflict")
    except submissions.Locked as exc:  # hết lượt thử / câu đã đúng
        raise HTTPException(status_code=409, detail=str(exc))
    except KeyError:
        raise _not_found()
    except ValueError as exc:
        raise HTTPException(status_code=413 if str(exc) in ("too_large", "image_too_large") else 422, detail=str(exc))


@router.post("/runs/{run_id}/answers")
def student_answer(run_id: str, req: AnswerRequest, claims: dict = Depends(student)):
    run = _student_run(run_id, claims)
    return _submission_errors(lambda: submissions.answer(run, claims["subject"], req.questionId, req.version, req.requestId, req.choice, req.text))


class ConfirmRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    lines: List[str] = Field(default_factory=list, max_length=60)
    resolved: List[int] = Field(default_factory=list, max_length=60)
    photoOnly: bool = False


@router.post("/runs/{run_id}/photos")
async def student_photo(run_id: str, request: Request, claims: dict = Depends(student)):
    run = _student_run(run_id, claims)
    form = await request.form()
    photo = form.get("photo")
    if not hasattr(photo, "read"):
        raise HTTPException(status_code=422, detail="photo_required")
    data = await photo.read()
    try:
        version = int(form.get("version") or 0)
    except ValueError:
        raise HTTPException(status_code=422, detail="bad_version")
    qid, rid = str(form.get("questionId") or ""), str(form.get("requestId") or "")
    if not qid or not rid or len(rid) > 80:
        raise HTTPException(status_code=422, detail="question_and_request_required")
    return await run_in_threadpool(_submission_errors, lambda: submissions.upload_photo(run, claims["subject"], qid, version, rid, data))


@router.post("/runs/{run_id}/photos/{photo_id}/confirm")
def student_confirm(run_id: str, photo_id: str, req: ConfirmRequest, claims: dict = Depends(student)):
    run = _student_run(run_id, claims)
    return _submission_errors(lambda: submissions.confirm(run, photo_id, claims["subject"], req.lines, req.resolved, req.photoOnly))


# ------------------------------------------------------------------ duyệt, chọn bài, chiếu, chữa
class ReviewRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    score: float = Field(ge=0, le=1)
    lines: Optional[List[str]] = Field(default=None, max_length=60)


class ShowRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    submissionId: str = Field(min_length=1, max_length=40)


class CorrectionRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    strokes: List[Dict[str, Any]] = Field(default_factory=list)


def _teacher_submission(claims: dict, submission_id: str):
    try:
        sub = submissions.get(submission_id)
        return sub, runs.owned(claims["subject"], sub["run_id"])
    except KeyError:
        raise _not_found()


def _board_submission(ctx: dict, submission_id: str):
    try:
        sub = submissions.get(submission_id)
    except KeyError:
        raise _not_found()
    return sub, _board_run(ctx, sub["run_id"])


@router.get("/runs/{run_id}/submissions")
def teacher_submissions(run_id: str, claims: dict = Depends(teacher)):
    _teacher_run(claims, run_id)
    return {"submissions": submissions.teacher_list(run_id)}


@router.post("/submissions/{submission_id}/review")
def teacher_review(submission_id: str, req: ReviewRequest, claims: dict = Depends(teacher)):
    _, run = _teacher_submission(claims, submission_id)
    return _submission_errors(lambda: submissions.review(run, submission_id, req.score, req.lines))


@router.post("/runs/{run_id}/teacher-photos")
async def teacher_photo(run_id: str, request: Request, claims: dict = Depends(teacher)):
    """Giáo viên chụp vở của học sinh (multipart `photo`, `studentId`, `questionId`) → OCR → hàng chờ duyệt + AI chấm từng bước."""
    run = _teacher_run(claims, run_id)
    form = await request.form()
    photo = form.get("photo")
    if not hasattr(photo, "read"):
        raise HTTPException(status_code=422, detail="photo_required")
    data = await photo.read()
    sid, qid = str(form.get("studentId") or ""), str(form.get("questionId") or "")
    if not sid or not qid:
        raise HTTPException(status_code=422, detail="student_and_question_required")

    def run_it():
        try:
            return submissions.teacher_photo(run, sid, qid, data)
        except PermissionError:
            raise HTTPException(status_code=404, detail="not_found")  # học sinh không thuộc lớp của lượt giao

    return await run_in_threadpool(_submission_errors, run_it)


@router.get("/runs/{run_id}/print.pdf")
def teacher_print(run_id: str, claims: dict = Depends(teacher)):
    """Phiếu in riêng từng học sinh (tên + mã QR + ô góc) để thu vở/phiếu về chụp hàng loạt."""
    from urllib.parse import quote

    from fastapi.responses import Response

    from hub.assignments import batch

    run = _teacher_run(claims, run_id)
    try:
        data = batch.print_pdf(run)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))
    return Response(data, media_type="application/pdf", headers={"Content-Disposition": f"inline; filename*=UTF-8''{quote('phieu-' + run['code'] + '.pdf')}"})


@router.post("/runs/{run_id}/batch-photos")
async def teacher_batch(run_id: str, request: Request, claims: dict = Depends(teacher)):
    """Lô ảnh chụp các trang phiếu đã làm (multipart `files`, tối đa 60, mỗi ảnh ≤ 10 MB): tự nhận học sinh, trang và tách từng câu."""
    from hub.assignments import batch

    run = _teacher_run(claims, run_id)
    form = await request.form()
    uploads = []
    for f in form.getlist("files"):
        if hasattr(f, "read"):
            data = await f.read()
            if len(data) > submissions.MAX_TEACHER_PHOTO_BYTES:
                raise HTTPException(status_code=413, detail="too_large")
            uploads.append((getattr(f, "filename", "") or "anh.jpg", data))
    if not uploads:
        raise HTTPException(status_code=422, detail="photo_required")
    return await run_in_threadpool(batch.process, run, uploads)


class RegradeRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    lines: List[str] = Field(min_length=1, max_length=60)


@router.post("/submissions/{submission_id}/regrade")
def teacher_regrade(submission_id: str, req: RegradeRequest, claims: dict = Depends(teacher)):
    _, run = _teacher_submission(claims, submission_id)
    return _submission_errors(lambda: submissions.regrade(run, submission_id, req.lines))


@router.post("/runs/{run_id}/show")
def teacher_show(run_id: str, req: ShowRequest, claims: dict = Depends(teacher)):
    run = _teacher_run(claims, run_id)
    return _submission_errors(lambda: submissions.show(run, req.submissionId))


@router.get("/board/runs/{run_id}/progress")
def board_progress(run_id: str, ctx: dict = Depends(bridge.require_board)):
    return {"questions": submissions.progress(_board_run(ctx, run_id))}


@router.get("/board/runs/{run_id}/submissions")
def board_submissions(run_id: str, questionId: Optional[str] = None, status: Optional[str] = None, ctx: dict = Depends(bridge.require_board)):
    _board_run(ctx, run_id)
    return {"submissions": submissions.anonymous_list(run_id, questionId, status)}


@router.get("/board/submissions/{submission_id}")
def board_submission(submission_id: str, ctx: dict = Depends(bridge.require_board)):
    _board_submission(ctx, submission_id)
    return _submission_errors(lambda: submissions.board_detail(submission_id))


@router.post("/board/runs/{run_id}/show")
def board_show(run_id: str, req: ShowRequest, ctx: dict = Depends(bridge.require_board)):
    run = _board_run(ctx, run_id)
    return _submission_errors(lambda: submissions.show(run, req.submissionId))


@router.put("/board/submissions/{submission_id}/correction")
def board_correction(submission_id: str, req: CorrectionRequest, ctx: dict = Depends(bridge.require_board)):
    _board_submission(ctx, submission_id)
    return _submission_errors(lambda: submissions.save_correction(submission_id, req.strokes))


@router.get("/board/stream")
def board_stream(ctx: dict = Depends(bridge.require_board)):
    from hub.events import sse_response

    return sse_response(f"cboard:{ctx['period']['id']}")


# ------------------------------------------------------------------ gói cho học sinh (đỉnh 3) và chỉ số lượt giao (đỉnh 1)
@router.get("/me/assignments")
def my_assignments(claims: dict = Depends(student)):
    from hub.assignments import metrics as asg_metrics

    return {"assignments": asg_metrics.my_assignments(claims["subject"])}


def _photo_url(submission_id: str, has_photo: bool) -> Optional[str]:
    return f"/api/v1/hub/files/submission/{submission_id}" if has_photo else None


def _student_grade(grade: Optional[Dict[str, Any]], run_id: str) -> Optional[Dict[str, Any]]:
    return submissions.student_grade(grade, runs.get(run_id))


@router.get("/me/submissions/{submission_id}")
def my_submission(submission_id: str, claims: dict = Depends(student)):
    try:
        sub = submissions.get(submission_id)
    except KeyError:
        raise _not_found()
    if sub["student_id"] != claims["subject"] or sub["status"] == "draft":
        raise _not_found()
    hide = submissions.hidden(runs.get(sub["run_id"]))  # đề kiểm tra chưa thu bài: chưa có điểm, chưa có lời chấm
    return {"submissionId": sub["id"], "questionId": sub["question_id"], "status": sub["status"], "score": None if hide else sub["score"],
            "confirmed": sub["confirmed"], "lines": (sub["ocr"] or {}).get("lines"),
            "grade": None if hide else _student_grade(sub["grade"], sub["run_id"]), "correction": sub["correction"],
            "photo": _photo_url(sub["id"], bool(sub["photo_path"]))}


@router.get("/me/review/{code}")
def my_review(code: str, claims: dict = Depends(student)):
    """Xem lại một bài được giao (cả khi đã hết hạn): câu trả lời của em, điểm; đã thu bài thì thêm đáp án, biểu điểm, lời chấm đầy đủ."""
    from hub.assignments import metrics as asg_metrics

    try:
        run = runs.by_code(code)
        runs.check_student(run, claims["subject"])
    except KeyError:
        raise _not_found()
    except PermissionError:
        raise HTTPException(status_code=403, detail="not_in_class")
    return asg_metrics.my_review(claims["subject"], run)


@router.get("/me/examples/{submission_id}")
def class_example(submission_id: str, claims: dict = Depends(student)):
    from hub.assignments import metrics as asg_metrics

    try:
        if not asg_metrics.is_class_example(claims["subject"], submission_id):
            raise KeyError(submission_id)
        detail = submissions.board_detail(submission_id)
    except KeyError:
        raise _not_found()
    run_id = submissions.get(submission_id)["run_id"]
    return {**detail, "grade": _student_grade(detail["grade"], run_id), "photo": _photo_url(submission_id, detail["hasPhoto"])}


@router.get("/runs/{run_id}/metrics")
def run_metrics(run_id: str, claims: dict = Depends(teacher)):
    from hub.assignments import metrics as asg_metrics

    return asg_metrics.run_metrics(_teacher_run(claims, run_id))


# ------------------------------------------------------------------ tài nguyên trên bảng (slide/bài tập/đề) và gói theo tiết console
class AnnotationRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    strokes: List[Dict[str, Any]] = Field(default_factory=list)


def _board_resource(ctx: dict, aid: str) -> Dict[str, Any]:
    try:
        return store.owned(ctx["hubTeacherId"], aid)
    except KeyError:
        raise _not_found()


@router.post("/board/resources/{aid}/open")
def board_open_resource(aid: str, ctx: dict = Depends(bridge.require_board)):
    from hub.assignments import resources

    _board_resource(ctx, aid)
    resources.record_use(ctx["period"]["id"], aid, ctx["hubClassId"])
    return {"ok": True}


@router.get("/board/resources/{aid}/pages/{page}/annotations")
def board_get_annotations(aid: str, page: int, ctx: dict = Depends(bridge.require_board)):
    from hub.assignments import resources

    _board_resource(ctx, aid)
    return {"strokes": resources.get_annotations(ctx["period"]["id"], aid, page)}


@router.put("/board/resources/{aid}/pages/{page}/annotations")
def board_put_annotations(aid: str, page: int, req: AnnotationRequest, ctx: dict = Depends(bridge.require_board)):
    from hub.assignments import resources

    a = _board_resource(ctx, aid)
    if not 0 <= page < max(1, len(a["pages"])):
        raise _not_found()
    try:
        resources.save_annotations(ctx["period"]["id"], aid, page, req.strokes)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))
    return {"ok": True}


@router.get("/me/resources")
def my_resources(claims: dict = Depends(student)):
    from hub.assignments import resources

    return {"resources": resources.my_resources(claims["subject"])}


@router.get("/me/periods")
def my_periods(claims: dict = Depends(student)):
    from hub.assignments import resources

    return {"periods": resources.my_periods(claims["subject"])}


@router.get("/console/periods/{period_id}/summary")
def console_period_summary(period_id: str, claims: dict = Depends(teacher)):
    from hub.assignments import resources

    console_tid = claims.get("console") or bridge.console_teacher_for_hub(claims["subject"])
    if not console_tid or not bridge.period_info(console_tid, period_id):
        raise _not_found()
    return resources.period_summary(claims["subject"], period_id)
