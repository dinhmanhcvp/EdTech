"""Giáo án có version của giáo viên."""
import asyncio
import json
from typing import Any, Dict, Literal, Optional

from fastapi import APIRouter, Depends, Header, HTTPException
from fastapi.concurrency import run_in_threadpool
from pydantic import BaseModel, ConfigDict, Field, ValidationError

from hub import draft as dr
from hub import plans, roster
from hub import suggest as sg
from hub.auth import require_hub

router = APIRouter(prefix="/api/v1/hub/plans", tags=["Hub plans"])
teacher = require_hub("teacher")


class CreatePlan(BaseModel):
    model_config = ConfigDict(extra="forbid")
    body: Dict[str, Any]


class SavePlan(CreatePlan):
    baseVersion: int = Field(ge=1)


def _invalid(exc: ValidationError) -> HTTPException:
    return HTTPException(status_code=422, detail=[{"loc": e["loc"], "msg": e["msg"]} for e in exc.errors()][:10])


@router.get("")
def list_plans(claims: dict = Depends(teacher)):
    return {"plans": plans.list_plans(claims["subject"])}


@router.post("")
def create_plan(req: CreatePlan, claims: dict = Depends(teacher)):
    try:
        return plans.create_plan(claims["subject"], req.body)
    except ValidationError as exc:
        raise _invalid(exc)


# ------------------------------------------------------------------ thư viện mẫu + AI hỗ trợ soạn (đặt trước "/{plan_id}")
class DraftRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    title: str = Field(min_length=1, max_length=160)
    subject: Literal["MATH", "PHYSICS", "CHEMISTRY", "BIOLOGY"]
    grade: str = Field(default="", max_length=10)
    minutes: int = Field(default=45, ge=10, le=180)
    request: str = Field(default="", max_length=600)


class AssistRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    want: Literal["problem", "poll", "formula", "objective"]
    title: str = Field(min_length=1, max_length=160)
    subject: Literal["MATH", "PHYSICS", "CHEMISTRY", "BIOLOGY"]
    grade: str = Field(default="", max_length=10)
    request: str = Field(default="", max_length=600)
    # phần đang soạn, có thể chưa lưu và chưa hợp lệ hẳn: chỉ dùng làm ngữ cảnh, giới hạn kích thước ở dưới
    section: Dict[str, Any]


def _keys(gemini: Optional[str], openrouter: Optional[str]):
    return (gemini or "").strip(), (openrouter or "").strip()


@router.get("/templates")
def list_templates(claims: dict = Depends(teacher)):
    return {"templates": dr.list_templates()}


@router.get("/templates/{template_id}")
def get_template(template_id: str, claims: dict = Depends(teacher)):
    try:
        return {"body": dr.template_body(template_id)}
    except KeyError:
        raise HTTPException(status_code=404, detail="not_found")


@router.post("/draft")
async def draft_plan(req: DraftRequest, claims: dict = Depends(teacher),
                     x_gemini_api_key: Optional[str] = Header(default=None), x_openrouter_api_key: Optional[str] = Header(default=None)):
    """AI soạn nháp cả giáo án; KHÔNG lưu, giáo viên sửa rồi lưu bằng POST /plans."""
    try:
        return await asyncio.wait_for(run_in_threadpool(dr.draft, req.title.strip(), req.subject, req.grade.strip(), req.minutes, req.request.strip(),
                                                        *_keys(x_gemini_api_key, x_openrouter_api_key)), 60.0)
    except asyncio.TimeoutError:
        return {"body": None, "source": "offline", "note": dr.OFFLINE_NOTE}


@router.post("/assist")
async def assist_section(req: AssistRequest, claims: dict = Depends(teacher),
                         x_gemini_api_key: Optional[str] = Header(default=None), x_openrouter_api_key: Optional[str] = Header(default=None)):
    """AI gợi ý thêm cho một phần đang soạn; trả mục để giáo viên bấm thêm từng mục."""
    if len(json.dumps(req.section, ensure_ascii=False)) > 12000:
        raise HTTPException(status_code=413, detail="section_too_large")
    try:
        return await asyncio.wait_for(run_in_threadpool(dr.assist, req.want, req.title.strip(), req.subject, req.section, req.grade.strip(), req.request.strip(),
                                                        *_keys(x_gemini_api_key, x_openrouter_api_key)), 45.0)
    except asyncio.TimeoutError:
        return {"items": [], "source": "offline", "note": dr.ASSIST_OFFLINE_NOTE}


@router.get("/{plan_id}")
def get_plan(plan_id: str, claims: dict = Depends(teacher)):
    try:
        plan = plans.owned_plan(claims["subject"], plan_id)
    except KeyError:
        raise HTTPException(status_code=404, detail="not_found")
    return {"id": plan["id"], "version": plan["version"], "body": plan["body"]}


@router.get("/{plan_id}/docx")
def plan_docx(plan_id: str, claims: dict = Depends(teacher)):
    """Kế hoạch bài dạy theo mẫu Công văn 5512 dạng Word (có đáp án và ghi chú riêng: chỉ giáo viên)."""
    from fastapi.responses import Response
    from urllib.parse import quote

    from hub.docx_export import plan_docx as build
    from routers.console import sim_catalog

    try:
        plan = plans.owned_plan(claims["subject"], plan_id)
    except KeyError:
        raise HTTPException(status_code=404, detail="not_found")
    data = build(plan["body"], "", {s["id"]: s["title"] for s in sim_catalog()})
    name = f"KHBD - {plan['body']['title']}.docx"
    return Response(data, media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                    headers={"Content-Disposition": f"attachment; filename*=UTF-8''{quote(name)}"})


@router.put("/{plan_id}")
def save_plan(plan_id: str, req: SavePlan, claims: dict = Depends(teacher)):
    try:
        return plans.save_plan(claims["subject"], plan_id, req.body, req.baseVersion)
    except ValidationError as exc:
        raise _invalid(exc)
    except KeyError:
        raise HTTPException(status_code=404, detail="not_found")
    except plans.VersionConflict:
        raise HTTPException(status_code=409, detail="version_conflict")


@router.delete("/{plan_id}")
def delete_plan(plan_id: str, claims: dict = Depends(teacher)):
    """Xóa mềm: tiết đã gắn giáo án này vẫn mở được, số liệu cũ vẫn có nhãn kiến thức."""
    try:
        plans.archive_plan(claims["subject"], plan_id)
    except KeyError:
        raise HTTPException(status_code=404, detail="not_found")
    return {"ok": True}


class SuggestRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    classId: str = Field(min_length=1, max_length=40)


@router.post("/{plan_id}/sections/{section_id}/suggestions")
async def suggest(plan_id: str, section_id: str, req: SuggestRequest, claims: dict = Depends(teacher),
                  x_gemini_api_key: Optional[str] = Header(default=None), x_openrouter_api_key: Optional[str] = Header(default=None)):
    try:
        roster.owned_class(claims["subject"], req.classId)
        plans.owned_plan(claims["subject"], plan_id)
    except KeyError:
        raise HTTPException(status_code=404, detail="not_found")
    keys = ((x_gemini_api_key or "").strip(), (x_openrouter_api_key or "").strip())
    try:
        return await asyncio.wait_for(run_in_threadpool(sg.suggest, claims["subject"], plan_id, section_id, req.classId, *keys), 30.0)
    except asyncio.TimeoutError:
        return {"suggestions": [], "source": "offline", "note": sg.OFFLINE_NOTE}
    except KeyError:
        raise HTTPException(status_code=404, detail="not_found")


@router.post("/{plan_id}/suggestions/{sg_id}/apply")
def apply_suggestion(plan_id: str, sg_id: str, claims: dict = Depends(teacher)):
    try:
        return sg.apply(claims["subject"], plan_id, sg_id)
    except KeyError:
        raise HTTPException(status_code=404, detail="not_found")
    except ValueError:
        raise HTTPException(status_code=409, detail="section_full")
