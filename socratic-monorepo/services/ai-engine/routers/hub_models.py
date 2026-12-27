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


class Report(BaseModel):
    model_config = ConfigDict(extra="forbid")
    kind: str = Field(pattern="^(knowledge|picture|text|action|other)$")
    note: str = Field(default="", max_length=300)
    key: str = Field(default="", max_length=64)  # bản chưa duyệt


class Revise(BaseModel):
    model_config = ConfigDict(extra="forbid")
    say: str = Field(min_length=3, max_length=300)
    key: str = Field(default="", max_length=64)


@router.get("")
def approved():
    return {"models": models.approved()}


class Ask(BaseModel):
    model_config = ConfigDict(extra="forbid")
    keyword: str = Field(min_length=3, max_length=80)
    subject: str = Field(default="", max_length=40)


class Plan(BaseModel):
    model_config = ConfigDict(extra="forbid")
    family: str = Field(pattern="^(SCENE_LAB|CURVE_LAB|PROCESS_STEPS)$")
    near: List[str] = Field(default_factory=list, max_length=3)
    vi: List[str] = Field(default_factory=list, max_length=3)
    en: List[str] = Field(default_factory=list, max_length=3)


class Draft(BaseModel):
    model_config = ConfigDict(extra="forbid")
    errors: List[str] = Field(default_factory=list, max_length=40)
    plan: Optional[Plan] = None
    near: List[str] = Field(default_factory=list, max_length=3)


class Photos(BaseModel):
    model_config = ConfigDict(extra="forbid")
    images: List[str] = Field(min_length=1, max_length=2)
    reference: str = ""  # ảnh mô hình làm tay gần nhất, làm chuẩn mức đẹp


class Glb(BaseModel):
    model_config = ConfigDict(extra="forbid")
    glb: str = Field(max_length=models.MAX_GLB * 4 // 3 + 8)


class View(BaseModel):
    model_config = ConfigDict(extra="forbid")
    dist: float = Field(ge=4, le=30)
    target: List[float] = Field(min_length=3, max_length=3)


class Built(Glb):
    view: Optional[View] = None
    spec: Optional[Dict[str, Any]] = None


class Reason(BaseModel):
    model_config = ConfigDict(extra="forbid")
    reason: str = Field(max_length=2000)


def board_teacher(x_board_token: Optional[str] = Header(default=None), x_board_access: Optional[str] = Header(default=None)) -> str:
    """Bảng đã ghép tiết hoặc đã mở bằng mã giáo viên."""
    period = console_db().period_by_board(x_board_token) if x_board_token else None
    opened = console_db().board_access_teacher(x_board_access) if (x_board_access and not period) else None
    teacher = period["teacher_id"] if period else opened["id"] if opened else None
    if not teacher:
        raise HTTPException(status_code=401, detail="teacher_board_required")
    return str(teacher)


@router.post("/requests")
def ask(req: Ask, teacher: str = Depends(board_teacher)):
    """Gửi việc; hạn mức tính theo giáo viên."""
    try:
        return model_jobs.request(teacher, req.keyword, req.subject)
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))
    except PermissionError as e:
        raise HTTPException(status_code=429, detail=str(e))


@router.get("/requests/{jid}", dependencies=[Depends(board_teacher)])
def asked(jid: str):
    """Người đã nhờ theo dõi việc của mình; dựng xong thì nhận khóa mở thử bản nháp."""
    return _job(lambda: model_jobs.mine(jid))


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


@router.post("/{mid}/{version}/reports")
def report(mid: str, version: int, req: Report, teacher: str = Depends(board_teacher)):
    return _job(lambda: models.report(teacher, mid, version, req.key, req.kind, req.note))


@router.post("/{mid}/{version}/revise")
def revise(mid: str, version: int, req: Revise, teacher: str = Depends(board_teacher)):
    try:
        return _job(lambda: model_jobs.revise(teacher, mid, version, req.say, req.key))
    except HTTPException as e:
        if e.detail == "daily_limit":  # ở đây PermissionError là hết hạn mức, không phải agent tắt
            e.status_code = 429
        raise


@router.post("/jobs/improve", dependencies=[Depends(admin)])
def improve():
    return {"job": model_jobs.improve_next()}


@router.get("/jobs", dependencies=[Depends(admin)])
def jobs():
    return {"jobs": model_jobs.listing()}


@router.post("/jobs/claim", dependencies=[Depends(admin)])
def claim():
    return {"job": model_jobs.claim()}


@router.post("/jobs/{jid}/draft", dependencies=[Depends(admin)])
def draft(jid: str, req: Draft):
    return {"spec": _job(lambda: model_jobs.draft(jid, req.errors, req.plan.model_dump() if req.plan else None, req.near))}


@router.post("/jobs/{jid}/plan", dependencies=[Depends(admin)])
def plan(jid: str):
    return _job(lambda: model_jobs.plan(jid))


@router.post("/jobs/{jid}/critique", dependencies=[Depends(admin)])
def critique(jid: str, req: Photos):
    return {"issues": _job(lambda: model_jobs.critique(jid, req.images, req.reference))}


@router.post("/jobs/{jid}/finish", dependencies=[Depends(admin)])
def finish(jid: str, req: Built):
    return _job(lambda: model_jobs.finish(jid, req.glb, req.view.model_dump() if req.view else None, req.spec))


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
    if not data:  # họ không có cảnh 3D
        raise HTTPException(status_code=404, detail="not_found")
    return Response(content=data, media_type="model/gltf-binary")
