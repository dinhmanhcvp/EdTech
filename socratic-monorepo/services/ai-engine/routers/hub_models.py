"""Kho mô hình (hub/models.py). Đọc bản đã duyệt: công khai (nội dung bài học, bảng chưa ghép cũng dùng). Nộp, xem danh sách và
duyệt: cần X-Admin-Token — người duyệt là chủ hệ thống, tiến trình dựng trên máy của họ dùng cùng mã."""
import os
import secrets
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, Header, HTTPException, Response
from pydantic import BaseModel, ConfigDict, Field

from hub import model_agent, model_jobs, models
from store.console_db import db as console_db

router = APIRouter(prefix="/api/v1/hub/models", tags=["Hub models"])


def admin(x_admin_token: Optional[str] = Header(default=None)) -> None:
    token = os.getenv("ADMIN_TOKEN", "")
    if not token or not secrets.compare_digest((x_admin_token or "").encode(), token.encode()):
        raise HTTPException(status_code=403, detail="admin_only")


class Submit(BaseModel):
    model_config = ConfigDict(extra="forbid")
    spec: Dict[str, Any]
    glb: str = Field(max_length=models.MAX_GLB * 4 // 3 + 8)


class Review(BaseModel):
    model_config = ConfigDict(extra="forbid")
    action: str = Field(pattern="^(approve|reject)$")
    note: str = Field(default="", max_length=models.MAX_NOTE)


@router.get("")
def approved():
    return {"models": models.approved()}


class Ask(BaseModel):
    model_config = ConfigDict(extra="forbid")
    keyword: str = Field(min_length=3, max_length=80)
    subject: str = Field(default="", max_length=40)


class Draft(BaseModel):
    model_config = ConfigDict(extra="forbid")
    errors: List[str] = Field(default_factory=list, max_length=40)


class Glb(BaseModel):
    model_config = ConfigDict(extra="forbid")
    glb: str = Field(max_length=models.MAX_GLB * 4 // 3 + 8)


class View(BaseModel):
    model_config = ConfigDict(extra="forbid")
    dist: float = Field(ge=4, le=30)
    target: List[float] = Field(min_length=3, max_length=3)


class Built(Glb):
    view: Optional[View] = None


class Reason(BaseModel):
    model_config = ConfigDict(extra="forbid")
    reason: str = Field(max_length=2000)


@router.post("/requests")
def ask(req: Ask, x_board_token: Optional[str] = Header(default=None), x_board_access: Optional[str] = Header(default=None)):
    """Chỉ bảng đã ghép tiết hoặc đã mở bằng mã giáo viên mới gửi được (tính hạn mức theo giáo viên)."""
    period = console_db().period_by_board(x_board_token) if x_board_token else None
    opened = console_db().board_access_teacher(x_board_access) if (x_board_access and not period) else None
    teacher = period["teacher_id"] if period else opened["id"] if opened else None
    if not teacher:
        raise HTTPException(status_code=401, detail="teacher_board_required")
    try:
        return model_jobs.request(str(teacher), req.keyword, req.subject)
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))
    except PermissionError as e:
        raise HTTPException(status_code=429, detail=str(e))


def _job(action):
    try:
        return action()
    except KeyError:
        raise HTTPException(status_code=404, detail="not_found")
    except PermissionError as e:
        raise HTTPException(status_code=503, detail=str(e))
    except model_agent.AgentError as e:
        raise HTTPException(status_code=502, detail=str(e))
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))


@router.get("/jobs", dependencies=[Depends(admin)])
def jobs():
    return {"jobs": model_jobs.listing()}


@router.post("/jobs/claim", dependencies=[Depends(admin)])
def claim():
    return {"job": model_jobs.claim()}


@router.post("/jobs/{jid}/draft", dependencies=[Depends(admin)])
def draft(jid: str, req: Draft):
    return {"spec": _job(lambda: model_jobs.draft(jid, req.errors))}


@router.post("/jobs/{jid}/finish", dependencies=[Depends(admin)])
def finish(jid: str, req: Built):
    return _job(lambda: model_jobs.finish(jid, req.glb, req.view.model_dump() if req.view else None))


@router.post("/jobs/{jid}/fail", dependencies=[Depends(admin)])
def fail(jid: str, req: Reason):
    return _job(lambda: model_jobs.fail(jid, req.reason))


@router.get("/all", dependencies=[Depends(admin)])
def everything():
    return {"models": models.everything()}


@router.post("", dependencies=[Depends(admin)])
def submit(req: Submit):
    try:
        return models.submit(req.spec, req.glb)
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))


@router.post("/{mid}/{version}/review", dependencies=[Depends(admin)])
def review(mid: str, version: int, req: Review):
    try:
        return models.review(mid, version, req.action, req.note)
    except KeyError:
        raise HTTPException(status_code=404, detail="not_found")
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))


@router.get("/{mid}/{version}")
def one(mid: str, version: int, key: str = ""):
    row = models.one(mid, version, key)
    if not row:
        raise HTTPException(status_code=404, detail="not_found")
    return row


@router.get("/{mid}/{version}/model.glb")
def glb(mid: str, version: int, key: str = ""):
    data = models.glb(mid, version, key)
    if data is None:
        raise HTTPException(status_code=404, detail="not_found")
    return Response(content=data, media_type="model/gltf-binary")
