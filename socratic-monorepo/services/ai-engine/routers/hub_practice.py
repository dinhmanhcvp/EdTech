"""Học sinh tự luyện theo điểm yếu và ôn lại cách quãng (hub/practice.py). Chỉ phiên học sinh."""
from typing import Optional

from fastapi import APIRouter, Depends, Header, HTTPException
from fastapi.concurrency import run_in_threadpool
from pydantic import BaseModel, ConfigDict, Field

from hub import practice
from hub.auth import require_hub

router = APIRouter(prefix="/api/v1/hub/me/practice", tags=["Hub practice"])
student = require_hub("student")


def _errors(fn):
    try:
        return fn()
    except KeyError:
        raise HTTPException(status_code=404, detail="not_found")
    except practice.PracticeError as exc:
        raise HTTPException(status_code=409 if str(exc) == "done" else 422, detail=str(exc))


@router.get("")
def practice_overview(claims: dict = Depends(student)):
    return _errors(lambda: practice.overview(claims["subject"]))


class Start(BaseModel):
    model_config = ConfigDict(extra="forbid")
    kcId: Optional[str] = Field(default=None, max_length=80)
    lessonId: Optional[str] = Field(default=None, max_length=80)
    count: int = Field(default=5, ge=1, le=practice.MAX_COUNT)


@router.post("/start")
async def practice_start(req: Start, claims: dict = Depends(student),
                         x_gemini_api_key: Optional[str] = Header(default=None), x_openrouter_api_key: Optional[str] = Header(default=None)):
    """Một lượt luyện cho một kiến thức (mặc định: phần em yếu nhất) hoặc một bài của kho."""
    return await run_in_threadpool(_errors, lambda: practice.start(claims["subject"], req.kcId, req.lessonId, req.count,
                                                                   (x_gemini_api_key or "").strip(), (x_openrouter_api_key or "").strip()))


@router.post("/review")
def practice_review(claims: dict = Depends(student)):
    """Mở vòng ôn cho các câu đã đến hạn."""
    return _errors(lambda: practice.start_review(claims["subject"]))


class Answer(BaseModel):
    model_config = ConfigDict(extra="forbid")
    choice: Optional[int] = Field(default=None, ge=0, le=5)
    text: Optional[str] = Field(default=None, max_length=200)


@router.post("/items/{item_id}/answer")
def practice_answer(item_id: str, req: Answer, claims: dict = Depends(student)):
    return _errors(lambda: practice.answer(claims["subject"], item_id, req.choice, req.text))
