"""Quyền riêng tư: thông báo xử lý dữ liệu, cho phép AI theo lớp, xuất / xóa dữ liệu học sinh, nhật ký, xóa ảnh cũ."""
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, ConfigDict, Field

from hub import privacy, roster
from hub.auth import require_hub

router = APIRouter(prefix="/api/v1/hub/privacy", tags=["Hub privacy"])
teacher = require_hub("teacher")


def _nf():
    return HTTPException(status_code=404, detail="not_found")


def _own_student(claims: dict, sid: str) -> None:
    try:
        _, owner = roster.student_owner(sid)
    except KeyError:
        raise _nf()
    if owner != claims["subject"]:
        raise _nf()


@router.get("/notice")
def get_notice(claims: dict = Depends(teacher)):
    return {**privacy.notice(), "acked": privacy.acked(claims["subject"])}


@router.post("/ack")
def post_ack(claims: dict = Depends(teacher)):
    privacy.ack(claims["subject"])
    return {"acked": True, "version": privacy.NOTICE_VERSION}


@router.get("/classes/{class_id}")
def get_class(class_id: str, claims: dict = Depends(teacher)):
    try:
        roster.owned_class(claims["subject"], class_id)
    except KeyError:
        raise _nf()
    return privacy.class_setting(class_id)


class ClassPrivacy(BaseModel):
    model_config = ConfigDict(extra="forbid")
    aiAllowed: bool
    consentNote: str = Field(default="", max_length=500)


@router.put("/classes/{class_id}")
def put_class(class_id: str, req: ClassPrivacy, claims: dict = Depends(teacher)):
    try:
        roster.owned_class(claims["subject"], class_id)
    except KeyError:
        raise _nf()
    if req.aiAllowed and not privacy.acked(claims["subject"]):
        raise HTTPException(status_code=409, detail="notice_not_acked")  # phải đọc thông báo trước khi bật AI
    try:
        return privacy.set_class(claims["subject"], class_id, req.aiAllowed, req.consentNote)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))


@router.get("/students/{student_id}/export")
def export_student(student_id: str, claims: dict = Depends(teacher)):
    _own_student(claims, student_id)
    privacy.audit(claims["subject"], "student_export", student_id)
    return privacy.export_student(student_id)


@router.delete("/students/{student_id}")
def delete_student(student_id: str, claims: dict = Depends(teacher)):
    _own_student(claims, student_id)
    return {"ok": True, "deleted": privacy.delete_student(claims["subject"], student_id)}


@router.get("/audit")
def audit(claims: dict = Depends(teacher)):
    return {"items": privacy.audit_list(claims["subject"])}


class Purge(BaseModel):
    model_config = ConfigDict(extra="forbid")
    days: Optional[int] = Field(default=None, ge=1, le=3650)


@router.post("/purge-photos")
def purge(req: Purge, claims: dict = Depends(teacher)):
    """Xóa ngay ảnh vở cũ của các lớp mình (ngoài lần tự xóa theo hạn lưu)."""
    mine = [c["id"] for c in roster.teacher_classes(claims["subject"])]
    n = privacy.purge_photos(req.days, mine)
    privacy.audit(claims["subject"], "purge_photos", str(req.days or privacy.retention_days()), str(n))
    return {"removed": n}
