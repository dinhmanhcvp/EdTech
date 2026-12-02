"""Kho học liệu + kho bài tập soạn sẵn, ghép phiếu/đề, AI sinh câu, slide từ giáo án (trang quản lý giáo viên)."""
import asyncio
from typing import Any, Dict, List, Literal, Optional

from fastapi import APIRouter, Depends, Header, HTTPException
from fastapi.concurrency import run_in_threadpool
from pydantic import BaseModel, ConfigDict, Field, ValidationError

from hub import library, library_review, plans
from hub.assignments import bridge
from hub.auth import require_hub
from hub.schemas import Subject
from store.console_db import db as console_db

router = APIRouter(prefix="/api/v1/hub", tags=["Hub library"])
teacher = require_hub("teacher")


def _keys(gemini: Optional[str], openrouter: Optional[str]):
    return (gemini or "").strip(), (openrouter or "").strip()


def _my_subjects(claims: dict) -> List[str]:
    """Môn của các lớp console của giáo viên (để trang kho chọn sẵn đúng bộ môn)."""
    console_tid = claims.get("console") or bridge.console_teacher_for_hub(claims["subject"])
    if not console_tid:
        return []
    found = [library.subject_of(c.get("subject") or "") for c in console_db().list_classes(console_tid)]
    return sorted({s for s in found if s})


@router.get("/library")
def library_overview(claims: dict = Depends(teacher)):
    return library.overview(_my_subjects(claims))


@router.get("/library/books/{book_id}")
def library_book(book_id: str, claims: dict = Depends(teacher)):
    try:
        b = library.book(book_id)
    except KeyError:
        raise HTTPException(status_code=404, detail="not_found")
    lessons = [l for ch in b["chapters"] for l in ch["lessons"]]
    st = library_review.stats([l["id"] for l in lessons] + [q["id"] for l in lessons for q in l["questions"]], claims["subject"])
    for l in lessons:
        l["review"] = st[l["id"]]
        for q in l["questions"]:
            q["review"] = st[q["id"]]
    return b


@router.get("/library/bank")
def library_bank(subject: Optional[str] = None, grade: Optional[str] = None, level: Optional[str] = None, q: Optional[str] = None,
                 lessonId: Optional[str] = None, claims: dict = Depends(teacher)):
    return {"questions": library_review.annotate(library.bank(subject, grade, level, q, lessonId), claims["subject"])}


class Review(BaseModel):
    model_config = ConfigDict(extra="forbid")
    verdict: Optional[Literal["ok", "error"]] = None  # None = rút phiếu
    note: str = Field(default="", max_length=library_review.MAX_NOTE)


@router.post("/library/items/{item_id}/review")
def library_item_review(item_id: str, req: Review, claims: dict = Depends(teacher)):
    """Giáo viên xác nhận câu / bài trong kho là đúng, hoặc báo sai kèm ghi chú (bắt buộc)."""
    try:
        return library_review.review(claims["subject"], item_id, req.verdict, req.note)
    except KeyError:
        raise HTTPException(status_code=404, detail="not_found")
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))


@router.get("/library/reviews")
def library_reviews(all: bool = False, claims: dict = Depends(teacher)):
    """Danh sách mục bị báo sai (không lộ ai báo) và tiến độ duyệt toàn kho — để nhóm nội dung sửa `build_library.py`."""
    return {"reports": library_review.reports(only_open=not all), "coverage": library_review.coverage(claims["subject"]),
            "flagAfter": library_review.FLAG_AFTER}


class Compose(BaseModel):
    model_config = ConfigDict(extra="forbid")
    title: str = Field(min_length=1, max_length=160)
    subject: Subject
    kind: Literal["exercise", "exam"] = "exercise"
    questions: List[Dict[str, Any]] = Field(min_length=1, max_length=library.MAX_COMPOSE)
    showLevel: bool = False


@router.post("/library/compose")
async def library_compose(req: Compose, claims: dict = Depends(teacher)):
    """Phiếu bài tập / đề từ câu đã chọn (kho, AI, tự gõ) → tài nguyên có trang ảnh, đã duyệt câu (version 1)."""
    try:
        return await run_in_threadpool(library.compose, claims["subject"], req.title.strip(), req.subject, req.kind, req.questions, req.showLevel)
    except ValidationError as exc:
        raise HTTPException(status_code=422, detail=[{"loc": e["loc"], "msg": e["msg"]} for e in exc.errors()][:10])
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))


class Generate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    subject: Subject
    grade: str = Field(default="", max_length=10)
    topic: str = Field(min_length=1, max_length=200)
    count: int = Field(default=5, ge=1, le=10)
    level: Literal["", "nb", "th", "vd"] = ""
    kinds: List[Literal["choice", "short", "essay", "open"]] = Field(default_factory=list, max_length=4)
    seed: str = Field(default="", max_length=1000)


@router.post("/library/generate")
async def library_generate(req: Generate, claims: dict = Depends(teacher),
                           x_gemini_api_key: Optional[str] = Header(default=None), x_openrouter_api_key: Optional[str] = Header(default=None)):
    """AI soạn câu hỏi mới (hoặc câu tương tự câu mẫu). Không lưu: giáo viên chọn câu rồi ghép phiếu."""
    try:
        return await asyncio.wait_for(run_in_threadpool(library.generate, req.subject, req.grade.strip(), req.topic.strip(), req.count, req.level,
                                                        list(req.kinds), req.seed.strip(), *_keys(x_gemini_api_key, x_openrouter_api_key)), 60.0)
    except asyncio.TimeoutError:
        return {"questions": [], "source": "offline", "note": library.OFFLINE_NOTE}


class SlidesRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    ai: bool = False
    grade: str = Field(default="", max_length=10)


@router.post("/plans/{plan_id}/slides")
async def plan_slides(plan_id: str, req: SlidesRequest, claims: dict = Depends(teacher),
                      x_gemini_api_key: Optional[str] = Header(default=None), x_openrouter_api_key: Optional[str] = Header(default=None)):
    """Giáo án → slide 16:9 (tài nguyên `slides` trong kho, mở trên bảng được). `ai` = AI viết thêm ý chính từng phần."""
    try:
        plan = plans.owned_plan(claims["subject"], plan_id)
    except KeyError:
        raise HTTPException(status_code=404, detail="not_found")
    keys = _keys(x_gemini_api_key, x_openrouter_api_key)
    return await asyncio.wait_for(run_in_threadpool(library.slides_from_plan, claims["subject"], plan["body"], req.ai, req.grade.strip(), *keys), 90.0)
