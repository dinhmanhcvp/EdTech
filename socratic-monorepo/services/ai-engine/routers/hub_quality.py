"""Sự kiện chất lượng của bảng (hub/quality.py). Bảng đã ghép gửi kèm X-Board-Token (tính cho giáo viên của tiết);
bảng chưa ghép gửi `device` (mã ngẫu nhiên của trình duyệt, máy chủ chỉ lưu bản băm). Báo cáo tổng hợp: giáo viên đăng nhập xem
số liệu chung (không có chữ); quản trị (X-Admin-Token) xem thêm các câu thất bại hay gặp để sửa bộ đọc / bổ sung mô hình."""
import os
import secrets
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, Header, HTTPException
from pydantic import BaseModel, ConfigDict, Field

from hub import quality
from hub.auth import require_hub
from store.console_db import db as console_db

router = APIRouter(prefix="/api/v1/hub/quality", tags=["Hub quality"])
teacher = require_hub("teacher")


class Events(BaseModel):
    model_config = ConfigDict(extra="forbid")
    level: str = Field(default="basic", pattern="^(basic|full)$")
    device: str = Field(default="", max_length=64)
    events: List[Any] = Field(min_length=1, max_length=50)


@router.get("/status")
def status():
    return {"enabled": quality.enabled(), "kinds": quality.KINDS}


@router.post("/events")
def events(req: Events, x_board_token: Optional[str] = Header(default=None), x_board_access: Optional[str] = Header(default=None)):
    if not quality.enabled():
        return {"recorded": 0}
    period = console_db().period_by_board(x_board_token) if x_board_token else None
    opened = console_db().board_access_teacher(x_board_access) if (x_board_access and not period) else None
    if period:
        source, actor = "teacher", f"t_{period['teacher_id']}"
    elif opened:
        source, actor = "teacher", f"t_{opened['id']}"
    elif len(req.device) >= 16:
        source, actor = "device", quality.actor_of_device(req.device)
    else:
        raise HTTPException(status_code=422, detail="device_required")
    return {"recorded": quality.record(source, actor, req.events, req.level)}


@router.get("/report")
def report(days: int = 30, claims: dict = Depends(teacher)):
    return quality.report(days, with_text=False)


@router.get("/report/all")
def report_all(days: int = 30, x_admin_token: Optional[str] = Header(default=None)):
    token = os.getenv("ADMIN_TOKEN", "")
    if not token or not secrets.compare_digest(x_admin_token or "", token):
        raise HTTPException(status_code=403, detail="admin_only")
    return quality.report(days, with_text=True)
