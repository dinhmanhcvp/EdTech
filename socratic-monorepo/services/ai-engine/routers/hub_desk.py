"""Bàn làm việc của giáo viên (nhiều lớp cùng một môn): tổng quan, hộp chấm gộp, giao nhiều lớp, sổ điểm, phiếu luyện lỗ hổng."""
from typing import Any, Dict, List, Optional

import asyncio

from fastapi import APIRouter, Depends, Header, HTTPException
from fastapi.concurrency import run_in_threadpool
from pydantic import BaseModel, ConfigDict, Field

from hub import desk
from hub.auth import require_hub

router = APIRouter(prefix="/api/v1/hub/desk", tags=["Hub teacher desk"])
teacher = require_hub("teacher")


def _nf():
    return HTTPException(status_code=404, detail="not_found")


@router.get("/overview")
async def desk_overview(claims: dict = Depends(teacher)):
    return await run_in_threadpool(desk.overview, claims)


@router.get("/review-queue")
async def desk_queue(classId: Optional[str] = None, claims: dict = Depends(teacher)):
    try:
        return {"items": await run_in_threadpool(desk.review_queue, claims, classId)}
    except KeyError:
        raise _nf()


class BatchReview(BaseModel):
    model_config = ConfigDict(extra="forbid")
    items: List[Dict[str, Any]] = Field(min_length=1, max_length=desk.MAX_BATCH)
    source: str = Field(default="teacher", pattern="^(teacher|ai)$")


@router.post("/review-batch")
async def desk_review_batch(req: BatchReview, claims: dict = Depends(teacher)):
    try:
        return await run_in_threadpool(desk.review_batch, claims, req.items, req.source)
    except desk.BatchLocked:
        raise HTTPException(status_code=403, detail="batch_ai_locked")


@router.get("/ai-status")
def desk_ai_status(claims: dict = Depends(teacher)):
    """AI chấm bài đã được đo trên bài thật chưa, có mở duyệt hàng loạt chưa (hub/ai_gate)."""
    from hub import ai_gate

    return ai_gate.status()


class AssignMany(BaseModel):
    model_config = ConfigDict(extra="forbid")
    assignmentId: str = Field(min_length=1, max_length=40)
    classIds: List[str] = Field(min_length=1, max_length=40)
    dueAt: Optional[float] = None
    assessment: str = Field(default="tx", pattern="^(tx|gk|ck|none)$")
    reveal: str = Field(default="auto", pattern="^(auto|yes|no)$")


@router.post("/assign")
def desk_assign(req: AssignMany, claims: dict = Depends(teacher)):
    try:
        return desk.assign_many(claims, req.assignmentId, req.classIds, req.dueAt, req.assessment, req.reveal)
    except KeyError:
        raise _nf()
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))


@router.get("/classes/{class_id}/gradebook")
async def desk_gradebook(class_id: str, periodsPerYear: int = 105, claims: dict = Depends(teacher)):
    try:
        return await run_in_threadpool(desk.gradebook, claims, class_id, max(1, min(periodsPerYear, 400)))
    except KeyError:
        raise _nf()


class Assessment(BaseModel):
    model_config = ConfigDict(extra="forbid")
    assessment: str = Field(pattern="^(tx|gk|ck|none)$")


@router.put("/runs/{run_id}/assessment")
def desk_run_assessment(run_id: str, req: Assessment, claims: dict = Depends(teacher)):
    """Gắn lượt giao vào cột sổ điểm: thường xuyên / giữa kỳ / cuối kỳ / không tính."""
    from hub.assignments import runs

    try:
        runs.owned(claims["subject"], run_id)
    except KeyError:
        raise _nf()
    return runs.run_view(runs.set_assessment(run_id, req.assessment))


class Reveal(BaseModel):
    model_config = ConfigDict(extra="forbid")
    reveal: str = Field(pattern="^(auto|yes|no)$")


@router.put("/runs/{run_id}/reveal")
def desk_run_reveal(run_id: str, req: Reveal, claims: dict = Depends(teacher)):
    """Công bố / giữ kín đáp án của một lượt giao với học sinh (sau khi thu bài)."""
    from hub.assignments import runs

    try:
        runs.owned(claims["subject"], run_id)
    except KeyError:
        raise _nf()
    return runs.run_view(runs.set_reveal(run_id, req.reveal))


class StudentCode(BaseModel):
    model_config = ConfigDict(extra="forbid")
    code: str = Field(default="", max_length=40)


@router.put("/students/{student_id}/code")
def desk_student_code(student_id: str, req: StudentCode, claims: dict = Depends(teacher)):
    try:
        desk.set_student_code(claims, student_id, req.code)
    except KeyError:
        raise _nf()
    return {"ok": True}


class PracticeRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    kcIds: List[str] = Field(default_factory=list, max_length=8)
    perKc: int = Field(default=4, ge=1, le=10)


@router.post("/classes/{class_id}/practice")
async def desk_practice(class_id: str, req: PracticeRequest, claims: dict = Depends(teacher),
                        x_gemini_api_key: Optional[str] = Header(default=None), x_openrouter_api_key: Optional[str] = Header(default=None)):
    keys = ((x_gemini_api_key or "").strip(), (x_openrouter_api_key or "").strip())
    try:
        return await asyncio.wait_for(run_in_threadpool(desk.practice, claims, class_id, req.kcIds or None, req.perKc, *keys), 90.0)
    except KeyError:
        raise _nf()
