"""Thử nghiệm với giáo viên: ghi thời gian việc, góp ý, báo cáo (giáo viên xem của mình; quản trị xem tất cả bằng X-Admin-Token)."""
import os
import secrets
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, Header, HTTPException
from pydantic import BaseModel, ConfigDict, Field

from hub import pilot
from hub.auth import require_hub

router = APIRouter(prefix="/api/v1/hub/pilot", tags=["Hub pilot"])
teacher = require_hub("teacher")


class Events(BaseModel):
    model_config = ConfigDict(extra="forbid")
    events: List[Dict[str, Any]] = Field(min_length=1, max_length=50)


class Feedback(BaseModel):
    model_config = ConfigDict(extra="forbid")
    page: str = Field(default="", max_length=80)
    rating: Optional[int] = Field(default=None, ge=1, le=5)
    text: str = Field(default="", max_length=2000)


@router.get("/status")
def status(claims: dict = Depends(teacher)):
    return {"enabled": pilot.enabled(), "tasks": pilot.TASKS}


@router.post("/events")
def events(req: Events, claims: dict = Depends(teacher)):
    if not pilot.enabled():
        return {"recorded": 0}
    return {"recorded": pilot.record(claims["subject"], req.events)}


@router.post("/feedback")
def feedback(req: Feedback, claims: dict = Depends(teacher)):
    if not req.text.strip() and req.rating is None:
        raise HTTPException(status_code=422, detail="empty_feedback")
    pilot.feedback(claims["subject"], req.page, req.rating, req.text)
    return {"ok": True}


@router.get("/report")
def my_report(claims: dict = Depends(teacher)):
    return pilot.report(claims["subject"])


@router.get("/report/all")
def all_report(x_admin_token: Optional[str] = Header(default=None)):
    token = os.getenv("ADMIN_TOKEN", "")
    if not token or not secrets.compare_digest(x_admin_token or "", token):
        raise HTTPException(status_code=403, detail="admin_only")
    return pilot.report(None)
