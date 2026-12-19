"""Trang quản lý giáo viên (REST) và ghép bảng chung với từng tiết học.

Hai nhóm đường dẫn:
  /api/v1/console/*  Giáo viên đăng nhập (Bearer): tài khoản, lớp, bài soạn, tiết học, bắt đầu/kết thúc tiết.
  /api/v1/board/*    Bảng chung (X-Board-Token): ghép bằng mã một lần, lưu ảnh chụp bảng theo tiết, lưu bài vào kho của giáo viên.

Cô lập: bảng chỉ làm việc với MỘT tiết đang diễn ra (mã bảng gắn với tiết). Giáo viên khác tới dạy → ghép bằng mã của họ → tiết mới, dữ liệu
riêng; mã bảng của tiết trước hết hiệu lực. Mã ghép dùng một lần, sống 10 phút, giữ trong bộ nhớ (không cần lưu bền).
Nghiệp vụ lưu trữ nằm ở store/console_db.py; đây chỉ là lớp HTTP mỏng.
"""
import json
import os
import re
import secrets
import time
from functools import lru_cache
from pathlib import Path
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, Header, HTTPException, Request
from pydantic import BaseModel, ConfigDict, Field

from routers import classroom_ws as cw
from store.console_db import StoreError, db

router = APIRouter(tags=["Teacher console"])

PAIR_TTL_S = 600
MAX_PAIR_CODES = 500
_PAIR: Dict[str, Dict[str, Any]] = {}  # mã ghép → {pid, tid, exp}
_STATUS = {"exists": 409, "invalid": 422, "not_found": 404, "too_large": 413}


def _fail(e: StoreError) -> HTTPException:
    return HTTPException(status_code=_STATUS.get(e.code, 400), detail=str(e))


def teacher_from(authorization: Optional[str]) -> Dict[str, Any]:
    token = (authorization or "").removeprefix("Bearer ").strip()
    t = db().session_teacher(token)
    if not t:
        raise HTTPException(status_code=401, detail="Chưa đăng nhập hoặc phiên đã hết hạn.")
    return t


def current_teacher(authorization: Optional[str] = Header(default=None)) -> Dict[str, Any]:
    return teacher_from(authorization)


# ------------------------------------------------------------------ mô hình dữ liệu vào
class Credentials(BaseModel):
    model_config = ConfigDict(extra="ignore")
    username: str = Field(max_length=60)
    password: str = Field(max_length=250)


class RegisterBody(Credentials):
    display_name: str = Field(default="", max_length=80)
    invite_code: str = Field(default="", max_length=80)


class ClassBody(BaseModel):
    model_config = ConfigDict(extra="ignore")
    name: str = Field(max_length=80)
    grade: str = Field(default="", max_length=30)
    subject: str = Field(default="", max_length=60)
    size: int = Field(default=0, ge=0, le=200)
    notes: str = Field(default="", max_length=3000)


class LessonBody(BaseModel):
    model_config = ConfigDict(extra="ignore")
    title: str = Field(default="", max_length=160)
    folder: str = Field(default="", max_length=80)
    pages: List[List[Dict[str, Any]]]


class PeriodBody(BaseModel):
    model_config = ConfigDict(extra="ignore")
    title: str = Field(max_length=160)
    class_id: Optional[str] = Field(default=None, max_length=40)
    lesson_id: Optional[str] = Field(default=None, max_length=40)
    goals: str = Field(default="", max_length=3000)
    notes: str = Field(default="", max_length=6000)
    prompts: List[str] = Field(default_factory=list, max_length=30)
    resource_ids: List[str] = Field(default_factory=list, max_length=20)
    sims: List[str] = Field(default_factory=list, max_length=12)
    plan_id: Optional[str] = Field(default=None, max_length=80)
    scheduled_at: Optional[float] = Field(default=None, gt=0, lt=4e9)


# ------------------------------------------------------------------ tài khoản
@router.post("/api/v1/console/register")
def register(body: RegisterBody):
    invite = os.getenv("CONSOLE_INVITE_CODE", "")
    if invite and not secrets.compare_digest(body.invite_code, invite):
        raise HTTPException(status_code=403, detail="Cần mã mời của trường để tạo tài khoản.")
    try:
        t = db().register(body.username, body.display_name, body.password)
    except StoreError as e:
        raise _fail(e)
    return {"token": db().create_session(t["id"]), "teacher": t}


@router.post("/api/v1/console/login")
def login(body: Credentials):
    t = db().verify_login(body.username, body.password)
    if not t:
        raise HTTPException(status_code=401, detail="Sai tên đăng nhập hoặc mật khẩu.")
    return {"token": db().create_session(t["id"]), "teacher": t}


@router.post("/api/v1/console/logout")
def logout(authorization: Optional[str] = Header(default=None)):
    db().delete_session((authorization or "").removeprefix("Bearer ").strip())
    return {"ok": True}


@router.get("/api/v1/console/me")
def me(t: Dict[str, Any] = Depends(current_teacher)):
    return {"teacher": t}


# ------------------------------------------------------------------ mã giáo viên vào bảng
# Bảng (web) chỉ mở khi nhập đúng mã của một giáo viên. Mã đổi ở trang quản lý; đổi mã thì mọi bảng đang mở bằng mã cũ phải nhập lại.
# Mã 6 số = 1 triệu khả năng: mỗi địa chỉ IP chỉ được sai 5 lần / 15 phút, và toàn máy chủ quá 300 lần sai / 15 phút thì
# mọi lần thử bị chậm lại (chống dò bằng nhiều IP). Phiên bảng đã mở không bị ảnh hưởng.
_UNLOCK_FAILS: Dict[str, List[float]] = {}
_UNLOCK_ALL: List[float] = []
UNLOCK_MAX_FAILS = 5
UNLOCK_WINDOW_S = 900
UNLOCK_GLOBAL_MAX = 300


def _client_ip(request: Request) -> str:
    fwd = request.headers.get("x-forwarded-for", "")
    return (fwd.split(",")[0].strip() if fwd else "") or (request.client.host if request.client else "?")


class UnlockBody(BaseModel):
    model_config = ConfigDict(extra="forbid")
    code: str = Field(max_length=20)


@router.post("/api/v1/board/unlock")
def board_unlock(body: UnlockBody, request: Request):
    ip, now = _client_ip(request), time.time()
    fails = [t for t in _UNLOCK_FAILS.get(ip, []) if now - t < UNLOCK_WINDOW_S]
    _UNLOCK_ALL[:] = [t for t in _UNLOCK_ALL if now - t < UNLOCK_WINDOW_S]
    if len(fails) >= UNLOCK_MAX_FAILS:
        raise HTTPException(status_code=429, detail="Nhập sai nhiều lần. Thử lại sau 15 phút.")
    if len(_UNLOCK_ALL) >= UNLOCK_GLOBAL_MAX:
        time.sleep(1.0)  # đang bị dò từ nhiều nơi: làm chậm mọi lần thử
    t = db().teacher_by_board_code(body.code)
    if not t:
        _UNLOCK_FAILS[ip] = fails + [now]
        _UNLOCK_ALL.append(now)
        if len(_UNLOCK_FAILS) > 10_000:  # không để bộ nhớ phình khi bị dò bằng nhiều IP
            for k in [k for k, v in _UNLOCK_FAILS.items() if not v or now - v[-1] >= UNLOCK_WINDOW_S]:
                _UNLOCK_FAILS.pop(k, None)
        left = UNLOCK_MAX_FAILS - len(fails) - 1
        raise HTTPException(status_code=401, detail=f"Mã không đúng (còn {left} lần thử). Xem mã ở trang quản lý → Nhận bảng → Mã vào bảng." if left > 0 else "Mã không đúng. Đã hết lượt thử, chờ 15 phút.")
    _UNLOCK_FAILS.pop(ip, None)
    acc = db().create_board_access(t["id"])
    return {"token": acc["token"], "expiresAt": acc["expiresAt"], "teacher": {"id": t["id"], "display_name": t["display_name"]}}


def board_access(x_board_access: Optional[str] = Header(default=None)) -> Dict[str, Any]:
    t = db().board_access_teacher(x_board_access or "")
    if not t:
        raise HTTPException(status_code=401, detail="Cần nhập mã giáo viên.")
    return t


@router.get("/api/v1/board/access")
def board_access_check(t: Dict[str, Any] = Depends(board_access)):
    return {"teacher": {"id": t["id"], "display_name": t["display_name"]}}


@router.post("/api/v1/board/lock")
def board_lock(x_board_access: Optional[str] = Header(default=None)):
    db().delete_board_access(x_board_access or "")
    return {"ok": True}


@router.get("/api/v1/console/board-code")
def board_code_info(t: Dict[str, Any] = Depends(current_teacher)):
    return db().board_code_info(t["id"])


@router.post("/api/v1/console/board-code")
def board_code_new(t: Dict[str, Any] = Depends(current_teacher)):
    code = db().set_board_code(t["id"])
    return {"code": code, **db().board_code_info(t["id"])}


# ------------------------------------------------------------------ lớp học
@router.get("/api/v1/console/classes")
def classes(t: Dict[str, Any] = Depends(current_teacher)):
    return {"classes": db().list_classes(t["id"])}


@router.post("/api/v1/console/classes")
def class_create(body: ClassBody, t: Dict[str, Any] = Depends(current_teacher)):
    try:
        return db().save_class(t["id"], body.model_dump())
    except StoreError as e:
        raise _fail(e)


@router.put("/api/v1/console/classes/{cid}")
def class_update(cid: str, body: ClassBody, t: Dict[str, Any] = Depends(current_teacher)):
    try:
        return db().save_class(t["id"], body.model_dump(), cid=cid)
    except StoreError as e:
        raise _fail(e)


@router.delete("/api/v1/console/classes/{cid}")
def class_delete(cid: str, t: Dict[str, Any] = Depends(current_teacher)):
    if not db().delete_class(t["id"], cid):
        raise HTTPException(status_code=404, detail="Không tìm thấy lớp.")
    return {"ok": True}


# ------------------------------------------------------------------ bài soạn
@router.get("/api/v1/console/lessons")
def lessons(t: Dict[str, Any] = Depends(current_teacher)):
    return {"lessons": db().list_lessons(t["id"])}


@router.get("/api/v1/console/lessons/{lid}")
def lesson_get(lid: str, t: Dict[str, Any] = Depends(current_teacher)):
    les = db().get_lesson(t["id"], lid)
    if not les:
        raise HTTPException(status_code=404, detail="Không tìm thấy bài.")
    return les


@router.post("/api/v1/console/lessons")
def lesson_create(body: LessonBody, t: Dict[str, Any] = Depends(current_teacher)):
    try:
        return db().save_lesson(t["id"], body.title, body.folder, body.pages)
    except StoreError as e:
        raise _fail(e)


@router.put("/api/v1/console/lessons/{lid}")
def lesson_update(lid: str, body: LessonBody, t: Dict[str, Any] = Depends(current_teacher)):
    try:
        return db().save_lesson(t["id"], body.title, body.folder, body.pages, lid=lid)
    except StoreError as e:
        raise _fail(e)


@router.delete("/api/v1/console/lessons/{lid}")
def lesson_delete(lid: str, t: Dict[str, Any] = Depends(current_teacher)):
    if not db().delete_lesson(t["id"], lid):
        raise HTTPException(status_code=404, detail="Không tìm thấy bài.")
    return {"ok": True}


# ------------------------------------------------------------------ tiết học
@router.get("/api/v1/console/periods")
def periods(t: Dict[str, Any] = Depends(current_teacher)):
    return {"periods": db().list_periods(t["id"])}


@lru_cache(maxsize=1)
def sim_catalog() -> List[Dict[str, str]]:
    """Mô phỏng theo chương trình (data/preset_catalog.json, sinh từ bảng chiếu): bảng mở thẳng bằng mã, không cần đoán chữ."""
    path = Path(__file__).resolve().parent.parent / "data" / "preset_catalog.json"
    return [{"id": x["id"], "engine": x["engine"], "title": x["title"]} for x in json.loads(path.read_text(encoding="utf-8"))]


@router.get("/api/v1/console/sim-catalog")
def sims(t: Dict[str, Any] = Depends(current_teacher)):
    return {"sims": sim_catalog()}


def _hub_teacher(t: Dict[str, Any]) -> str:
    from hub.assignments import bridge

    return bridge.hub_teacher_for_console(t)


def _check_prep(t: Dict[str, Any], body: PeriodBody) -> None:
    """Tài nguyên và giáo án gắn vào tiết phải là của chính giáo viên (lưu ở hub); mô phỏng phải có trong danh mục."""
    from hub import plans
    from hub.assignments import store

    known = {s["id"] for s in sim_catalog()}
    if any(s not in known for s in body.sims):
        raise HTTPException(status_code=422, detail="Mô phỏng không có trong danh mục.")
    if not body.resource_ids and not body.plan_id:
        return
    htid = _hub_teacher(t)
    try:
        for aid in body.resource_ids:
            store.owned(htid, aid)
    except KeyError:
        raise HTTPException(status_code=422, detail="Tài nguyên không tồn tại hoặc đã bị xóa.")
    try:
        if body.plan_id:
            plans.owned_plan(htid, body.plan_id)
    except KeyError:
        raise HTTPException(status_code=422, detail="Giáo án không tồn tại.")


@router.post("/api/v1/console/periods")
def period_create(body: PeriodBody, t: Dict[str, Any] = Depends(current_teacher)):
    _check_prep(t, body)
    try:
        return db().save_period(t["id"], body.model_dump())
    except StoreError as e:
        raise _fail(e)


@router.get("/api/v1/console/periods/{pid}")
def period_get(pid: str, t: Dict[str, Any] = Depends(current_teacher)):
    p = db().get_period(t["id"], pid)
    if not p:
        raise HTTPException(status_code=404, detail="Không tìm thấy tiết học.")
    cls = db().get_class(t["id"], p["class_id"]) if p["class_id"] else None
    return {**p, "class": cls}


@router.put("/api/v1/console/periods/{pid}")
def period_update(pid: str, body: PeriodBody, t: Dict[str, Any] = Depends(current_teacher)):
    _check_prep(t, body)
    try:
        return db().save_period(t["id"], body.model_dump(), pid=pid)
    except StoreError as e:
        raise _fail(e)


@router.delete("/api/v1/console/periods/{pid}")
def period_delete(pid: str, t: Dict[str, Any] = Depends(current_teacher)):
    try:
        if not db().delete_period(t["id"], pid):
            raise HTTPException(status_code=404, detail="Không tìm thấy tiết học.")
    except StoreError as e:
        raise _fail(e)
    return {"ok": True}


@router.get("/api/v1/console/periods/{pid}/record")
def period_record(pid: str, t: Dict[str, Any] = Depends(current_teacher)):
    """Hồ sơ tiết đã dạy: ảnh chụp bảng cuối và các bài học sinh đã nộp (để xem lại, trích vào bài soạn mới)."""
    p = db().get_period(t["id"], pid)
    if not p:
        raise HTTPException(status_code=404, detail="Không tìm thấy tiết học.")
    return {"period": p, "pages": db().get_snapshot(t["id"], pid), "submissions": db().get_submissions(t["id"], pid) or []}


def _new_pair_code(pid: str, tid: str) -> Dict[str, Any]:
    now = time.time()
    for k in [k for k, v in _PAIR.items() if v["exp"] < now]:
        _PAIR.pop(k, None)
    for k in [k for k, v in _PAIR.items() if v["pid"] == pid]:  # mỗi tiết chỉ có một mã còn hiệu lực
        _PAIR.pop(k, None)
    if len(_PAIR) >= MAX_PAIR_CODES:
        raise HTTPException(status_code=503, detail="Quá nhiều mã ghép đang chờ.")
    for _ in range(30):
        code = "".join(secrets.choice(cw.ID_ALPHABET) for _ in range(6))
        if code not in _PAIR:
            _PAIR[code] = {"pid": pid, "tid": tid, "exp": now + PAIR_TTL_S}
            return {"pairCode": code, "expiresIn": PAIR_TTL_S}
    raise HTTPException(status_code=503, detail="Không tạo được mã ghép.")


def _open_room(t: Dict[str, Any], pid: str):
    """Bắt đầu (hoặc giữ) tiết đang diễn ra và phòng học của nó; trả phòng."""
    p = db().get_period(t["id"], pid)
    if not p:
        raise HTTPException(status_code=404, detail="Không tìm thấy tiết học.")
    if p["status"] == "ended":
        raise HTTPException(status_code=422, detail="Tiết đã kết thúc.")
    room = cw.manager.get(p["room_id"]) if p["room_id"] else None
    if room is None:
        try:
            rid, _ = cw.manager.create()
        except RuntimeError:
            raise HTTPException(status_code=503, detail="Máy chủ đang có quá nhiều phòng học.")
        room = cw.manager.get(rid)
        room.managed, room.period_id, room.teacher_id = True, pid, t["id"]
    try:
        db().start_period(t["id"], pid, room.id)
    except StoreError as e:
        raise _fail(e)
    return room


@router.post("/api/v1/console/periods/{pid}/start")
def period_start(pid: str, t: Dict[str, Any] = Depends(current_teacher)):
    """Bắt đầu (hoặc ghép lại) tiết: tạo phòng học BYOD gắn với tiết, trả mã một lần để bảng ghép vào."""
    room = _open_room(t, pid)
    return {**_new_pair_code(pid, t["id"]), "roomId": room.id, "period": db().get_period(t["id"], pid)}


@router.get("/api/v1/console/periods/{pid}/live")
def period_live(pid: str, t: Dict[str, Any] = Depends(current_teacher)):
    """Thông tin để trang quản lý nối WebSocket vào phòng của tiết đang dạy (chỉ người dạy tiết đó nhận được)."""
    p = db().get_period(t["id"], pid)
    room = cw.manager.get(p["room_id"]) if p and p["room_id"] else None
    if not p or p["status"] != "live" or room is None or room.period_id != pid:
        raise HTTPException(status_code=404, detail="Tiết chưa diễn ra hoặc phòng đã đóng. Bấm Bắt đầu để mở lại.")
    return {"roomId": room.id, "token": room.token}


async def finish_period(tid: str, pid: str) -> Dict[str, Any]:
    """Kết thúc tiết: lưu bài học sinh đã nộp, đóng phòng (học sinh và bảng nhận CLOSED), thu hồi mã bảng."""
    p = db().get_period(tid, pid)
    if not p:
        raise StoreError("not_found")
    subs: Optional[List[Dict[str, Any]]] = None
    room = cw.manager.get(p["room_id"]) if p["room_id"] else None
    if room is not None and room.period_id == pid:
        subs = [{"name": s["name"], "rev": s["rev"], "at": s["at"], "strokes": s["strokes"]} for s in room.submissions.values()]
        await cw.hub.deliver(room.id, [("all", {"type": "CLOSED"})])
        cw.manager.close(room.id)
    for k in [k for k, v in _PAIR.items() if v["pid"] == pid]:
        _PAIR.pop(k, None)
    ended = db().end_period(tid, pid, submissions=subs)
    # tiết đã dạy (có bắt đầu) luôn có gói: bảng chưa gửi thì đóng gói tối thiểu (tên tiết, kiến thức của giáo án, trang bảng đã chụp)
    if p.get("started_at"):
        try:
            _build_package(tid, pid, p, PackageBody(), "auto")
        except StoreError:
            pass
    return ended


@router.post("/api/v1/console/periods/{pid}/end")
async def period_end(pid: str, t: Dict[str, Any] = Depends(current_teacher)):
    try:
        return await finish_period(t["id"], pid)
    except StoreError as e:
        raise _fail(e)


# ------------------------------------------------------------------ bảng chung
class PairBody(BaseModel):
    model_config = ConfigDict(extra="ignore")
    code: str = Field(max_length=20)
    previous_board_token: str = Field(default="", max_length=100)


@router.post("/api/v1/board/pair")
async def board_pair(body: PairBody):
    """Bảng nhập mã một lần của giáo viên. Trả mọi thứ bảng cần cho tiết này; bảng đang ghép với tiết khác thì tiết đó kết thúc."""
    code = body.code.strip().upper()
    entry = _PAIR.get(code)
    if not entry or entry["exp"] < time.time():
        _PAIR.pop(code, None)
        raise HTTPException(status_code=404, detail="Mã ghép sai hoặc đã hết hạn. Hãy bấm Bắt đầu tiết trên trang quản lý để lấy mã mới.")
    pid, tid = entry["pid"], entry["tid"]
    ctx = db().period_context(tid, pid)
    p = ctx["period"] if ctx else None
    room = cw.manager.get(p["room_id"]) if p and p["room_id"] else None
    if not p or p["status"] != "live" or room is None:
        _PAIR.pop(code, None)
        raise HTTPException(status_code=409, detail="Tiết không còn diễn ra. Hãy bắt đầu lại trên trang quản lý.")
    prev = db().period_by_board(body.previous_board_token) if body.previous_board_token else None
    if prev and prev["id"] != pid:  # cùng một bảng chuyển sang giáo viên/tiết khác: tiết cũ khép lại, dữ liệu cũ được cất riêng
        await finish_period(prev["teacher_id"], prev["id"])
    _PAIR.pop(code, None)
    board_token = secrets.token_urlsafe(24)
    db().bind_board(tid, pid, board_token)
    return _board_payload(tid, pid, ctx, room, board_token)


# ------------------------------------------------------------------ bảng hiện QR, điện thoại giáo viên quét để ghép (không gõ mã trên bảng)
HELLO_TTL_S = 600
MAX_HELLO = 500
_HELLO: Dict[str, Dict[str, Any]] = {}  # helloId → {secret, code, exp, previous, result}


class HelloBody(BaseModel):
    model_config = ConfigDict(extra="ignore")
    previous_board_token: str = Field(default="", max_length=100)


@router.post("/api/v1/board/hello")
def board_hello(body: HelloBody):
    """Bảng chưa ghép xin một mã chờ: hiện mã + QR (trang /pair của trang quản lý). Bảng hỏi lại bằng `helloId` + `secret` tới khi được ghép."""
    now = time.time()
    for k in [k for k, v in _HELLO.items() if v["exp"] < now]:
        _HELLO.pop(k, None)
    if len(_HELLO) >= MAX_HELLO:
        raise HTTPException(status_code=503, detail="Quá nhiều bảng đang chờ ghép.")
    codes = {v["code"] for v in _HELLO.values()} | set(_PAIR)
    for _ in range(30):
        code = "".join(secrets.choice(cw.ID_ALPHABET) for _ in range(6))
        if code not in codes:
            break
    else:
        raise HTTPException(status_code=503, detail="Không tạo được mã chờ.")
    hid, secret = secrets.token_urlsafe(12), secrets.token_urlsafe(24)
    _HELLO[hid] = {"secret": secret, "code": code, "exp": now + HELLO_TTL_S, "previous": body.previous_board_token, "result": None}
    return {"helloId": hid, "secret": secret, "code": code, "expiresIn": HELLO_TTL_S}


@router.get("/api/v1/board/hello/{hid}")
def board_hello_poll(hid: str, x_hello_secret: Optional[str] = Header(default=None)):
    """`waiting` tới khi giáo viên chọn tiết trên điện thoại; khi đó trả đúng gói như /board/pair (một lần) rồi xóa mã chờ."""
    h = _HELLO.get(hid)
    if not h or not secrets.compare_digest(x_hello_secret or "", h["secret"]):
        raise HTTPException(status_code=404, detail="Mã chờ không còn. Bảng sẽ xin mã mới.")
    if h["result"] is not None:
        _HELLO.pop(hid, None)
        return {"status": "paired", **h["result"]}
    if h["exp"] < time.time():
        _HELLO.pop(hid, None)
        raise HTTPException(status_code=410, detail="Mã chờ đã hết hạn. Bảng sẽ xin mã mới.")
    return {"status": "waiting", "code": h["code"], "expiresIn": int(h["exp"] - time.time())}


class ClaimBody(BaseModel):
    model_config = ConfigDict(extra="ignore")
    code: str = Field(max_length=20)
    period_id: str = Field(max_length=40)


@router.post("/api/v1/console/board-claim")
async def board_claim(body: ClaimBody, t: Dict[str, Any] = Depends(current_teacher)):
    """Giáo viên (điện thoại) nhận bảng đang hiện mã chờ cho một tiết: bắt đầu tiết nếu chưa, ghép bảng, bảng tự nạp chuẩn bị của tiết."""
    code = body.code.strip().upper()
    hid = next((k for k, v in _HELLO.items() if v["code"] == code and v["result"] is None and v["exp"] >= time.time()), None)
    if hid is None:
        raise HTTPException(status_code=404, detail="Mã trên bảng sai hoặc đã hết hạn. Nhìn lại mã đang hiện trên bảng.")
    room = _open_room(t, body.period_id)
    pid = body.period_id
    h = _HELLO[hid]
    prev = db().period_by_board(h["previous"]) if h["previous"] else None
    if prev and prev["id"] != pid:  # bảng còn gắn tiết của người trước: khép lại, cất riêng
        await finish_period(prev["teacher_id"], prev["id"])
    for k in [k for k, v in _PAIR.items() if v["pid"] == pid]:  # mã gõ tay của tiết này không cần nữa
        _PAIR.pop(k, None)
    board_token = secrets.token_urlsafe(24)
    db().bind_board(t["id"], pid, board_token)
    room.board_state = None
    h["result"] = _board_payload(t["id"], pid, db().period_context(t["id"], pid), room, board_token)
    return {"ok": True, "roomId": room.id, "period": db().get_period(t["id"], pid)}


def _board_payload(tid: str, pid: str, ctx: Dict[str, Any], room: Any, board_token: str) -> Dict[str, Any]:
    p = ctx["period"]
    return {
        "boardToken": board_token,
        "roomId": room.id,
        "roomToken": room.token,
        "period": {k: p[k] for k in ("id", "title", "goals", "prompts", "started_at")},
        "class": ctx["class"],
        "teacher": {"display_name": ctx["teacher"]["display_name"]},
        "pages": ctx["pages"],
        "resumed": db().get_snapshot(tid, pid) is not None,
        "prep": _board_prep(ctx["teacher"], p),
    }


def _board_prep(teacher: Dict[str, Any], p: Dict[str, Any]) -> Dict[str, Any]:
    """Những gì giáo viên chuẩn bị cho tiết, đọc lúc ghép (mục đã bị xóa thì bỏ qua). Giáo án gửi bản đã bỏ đáp án."""
    from hub.assignments import store

    titles = {s["id"]: s["title"] for s in sim_catalog()}
    out: Dict[str, Any] = {"resources": [], "sims": [{"id": s, "title": titles[s]} for s in p.get("sims", []) if s in titles], "plan": None}
    if not p.get("resource_ids") and not p.get("plan_id"):
        return out
    htid = _hub_teacher(teacher)
    for aid in p.get("resource_ids", []):
        try:
            a = store.owned(htid, aid)
        except KeyError:
            continue
        out["resources"].append({"id": aid, "title": a["title"], "kind": a["kind"], "pageCount": len(a["pages"])})
    if p.get("plan_id"):
        try:
            out.update(_plan_for_board(htid, p["plan_id"], titles))
        except KeyError:
            pass
    return out


def _plan_for_board(htid: str, plan_id: str, titles: Optional[Dict[str, str]] = None) -> Dict[str, Any]:
    """Giáo án gửi lên bảng: bản đã bỏ đáp án + tên các mô phỏng trong giáo án. KeyError nếu không phải của giáo viên này."""
    from hub import plans
    from hub.schemas import strip_answers

    titles = titles if titles is not None else {s["id"]: s["title"] for s in sim_catalog()}
    plan = plans.owned_plan(htid, plan_id)
    return {
        "plan": {"id": plan["id"], "version": plan["version"], "body": strip_answers(plan["body"])},
        "simTitles": {i["templateId"]: titles.get(i["templateId"], i["templateId"])
                      for s in plan["body"]["sections"] for i in s["items"] if i["type"] == "sim"},
    }


def board_period(x_board_token: Optional[str] = Header(default=None)) -> Dict[str, Any]:
    p = db().period_by_board(x_board_token or "")
    if not p:
        raise HTTPException(status_code=410, detail="Tiết đã kết thúc hoặc bảng đã được ghép sang tiết khác.")
    return p


class SnapshotBody(BaseModel):
    model_config = ConfigDict(extra="ignore")
    pages: List[List[Dict[str, Any]]]


@router.put("/api/v1/board/snapshot")
def board_snapshot(body: SnapshotBody, p: Dict[str, Any] = Depends(board_period)):
    try:
        db().save_snapshot(p["id"], body.pages)
    except StoreError as e:
        raise _fail(e)
    return {"ok": True}


@router.get("/api/v1/board/resume")
def board_resume(x_board_token: Optional[str] = Header(default=None)):
    """Làm mới trang bảng giữa tiết: cùng mã bảng nhận lại tiết, phòng và ảnh chụp bảng mới nhất (không cần mã ghép mới)."""
    p = db().period_by_board(x_board_token or "")
    if not p:
        raise HTTPException(status_code=410, detail="Tiết đã kết thúc hoặc bảng đã được ghép sang tiết khác.")
    ctx = db().period_context(p["teacher_id"], p["id"])
    room = cw.manager.get(p["room_id"]) if p["room_id"] else None
    if not ctx or room is None:
        raise HTTPException(status_code=409, detail="Phòng của tiết không còn. Hãy lấy mã ghép mới trên trang quản lý.")
    return _board_payload(p["teacher_id"], p["id"], ctx, room, x_board_token or "")


@router.get("/api/v1/board/status")
def board_status(p: Dict[str, Any] = Depends(board_period)):
    return {"periodId": p["id"], "title": p["title"], "status": p["status"]}


@router.post("/api/v1/board/lessons")
def board_save_lesson(body: LessonBody, p: Dict[str, Any] = Depends(board_period)):
    """Giáo viên lưu bảng đang dạy thành bài trong kho của CHÍNH MÌNH (người dạy tiết này), không lẫn với giáo viên khác."""
    try:
        les = db().save_lesson(p["teacher_id"], body.title, body.folder, body.pages)
    except StoreError as e:
        raise _fail(e)
    return {"id": les["id"], "title": les["title"], "page_count": les["page_count"]}


# ---- bảng đã ghép đọc kho của CHÍNH giáo viên dạy tiết: bài soạn (bảng đã lưu) và giáo án
@router.get("/api/v1/board/lessons")
def board_lessons(p: Dict[str, Any] = Depends(board_period)):
    return {"lessons": db().list_lessons(p["teacher_id"])}


@router.get("/api/v1/board/lessons/{lid}")
def board_lesson_get(lid: str, p: Dict[str, Any] = Depends(board_period)):
    les = db().get_lesson(p["teacher_id"], lid)
    if not les:
        raise HTTPException(status_code=404, detail="Không tìm thấy bài.")
    return les


@router.put("/api/v1/board/lessons/{lid}")
def board_lesson_update(lid: str, body: LessonBody, p: Dict[str, Any] = Depends(board_period)):
    if not db().get_lesson(p["teacher_id"], lid):
        raise HTTPException(status_code=404, detail="Không tìm thấy bài.")
    try:
        les = db().save_lesson(p["teacher_id"], body.title, body.folder, body.pages, lid=lid)
    except StoreError as e:
        raise _fail(e)
    return {"id": les["id"], "title": les["title"], "page_count": les["page_count"]}


def _board_hub_teacher(p: Dict[str, Any]) -> str:
    t = db().teacher(p["teacher_id"])
    if not t:
        raise HTTPException(status_code=410, detail="Tiết đã kết thúc hoặc bảng đã được ghép sang tiết khác.")
    return _hub_teacher(t)


@router.get("/api/v1/board/plans")
def board_plans(p: Dict[str, Any] = Depends(board_period)):
    from hub import plans

    return {"plans": plans.list_plans(_board_hub_teacher(p)), "current": p.get("plan_id") or None}


@router.get("/api/v1/board/plans/{plan_id}")
def board_plan_get(plan_id: str, p: Dict[str, Any] = Depends(board_period)):
    """Giáo án (đã bỏ đáp án) để bảng dựng trang / đặt từng mục; chỉ giáo án của giáo viên dạy tiết."""
    try:
        return _plan_for_board(_board_hub_teacher(p), plan_id)
    except KeyError:
        raise HTTPException(status_code=404, detail="Không tìm thấy giáo án.")


# ---- gói tiết: dữ liệu trong tiết đóng gói theo giáo viên (mở lại buổi sau) và theo lớp (luyện tập của học sinh bám tiết vừa học)
_GENERIC = {"hình phẳng", "khối hình học", "công thức", "mô phỏng"}


def _slug(label: str) -> str:
    from hub import library

    return library.slug(label)[:80] or "chu-de"


def _plan_kcs(htid: str, plan_id: Optional[str]) -> List[Dict[str, str]]:
    """Mã kiến thức thật của giáo án (cùng mã BKT với bài giao / luyện tập)."""
    if not plan_id:
        return []
    from hub import plans

    try:
        body = plans.owned_plan(htid, plan_id)["body"]
    except KeyError:
        return []
    return [{"id": kc["id"], "label": kc["label"], "source": "plan"} for sec in body.get("sections", []) for kc in sec.get("kcs", [])
            if isinstance(kc, dict) and kc.get("id") and kc.get("label")]


def _derive_topics(title: str, outline: List[Dict[str, Any]], plan_kcs: List[Dict[str, str]]) -> List[Dict[str, str]]:
    """Chủ đề của tiết: kiến thức trong giáo án trước; sau đó tên tiết, tên phần và mô phỏng đã mở (chữ thật, không phải công thức)."""
    out = list(plan_kcs)
    labels = [title] + [sec.get("title", "") for sec in outline] + [m.get("label", "") for sec in outline for m in sec.get("moments", []) if m.get("kind") == "sim"]
    for lab in labels:
        # "Tiết 11: Ném ngang", "Bài 3 - Định luật Ohm" → chủ đề là phần sau
        lab = re.sub(r"^\s*(?:tiết|bài|buổi|chương|phần)\s*\d+\s*[:.\-–]\s*", "", (lab or "").strip(), flags=re.IGNORECASE).strip()
        letters = sum(ch.isalpha() for ch in lab)
        if len(lab) < 4 or letters < 0.6 * len(lab.replace(" ", "")) or lab.lower() in _GENERIC or "\\" in lab:
            continue
        out.append({"id": _slug(lab), "label": lab[:120], "source": "board"})
    seen, uniq = set(), []
    for t in out:
        if t["id"] not in seen:
            seen.add(t["id"])
            uniq.append(t)
    return uniq[:16]


class PackageBody(BaseModel):
    model_config = ConfigDict(extra="ignore")
    title: str = Field(default="", max_length=200)
    outline: List[Dict[str, Any]] = Field(default_factory=list, max_length=40)
    stats: Dict[str, Any] = Field(default_factory=dict)
    plan_id: Optional[str] = Field(default=None, max_length=80)
    pages: Optional[List[List[Dict[str, Any]]]] = None


def _build_package(tid: str, pid: str, period: Dict[str, Any], body: PackageBody, source: str) -> Dict[str, Any]:
    from store.console_db import _outline

    teacher = db().teacher(tid)
    plan_id = body.plan_id or period.get("plan_id")
    outline = _outline(body.outline)
    kcs = _plan_kcs(_hub_teacher(teacher), plan_id) if teacher else []
    title = body.title.strip() or period["title"]
    return db().save_package(tid, pid, {"title": title, "outline": outline, "stats": body.stats, "plan_id": plan_id,
                                        "topics": _derive_topics(title, outline, kcs)}, source=source)


@router.put("/api/v1/board/package")
def board_package(body: PackageBody, p: Dict[str, Any] = Depends(board_period)):
    """Bảng đóng gói tiết đang dạy (dàn bài Vi bài giảng, số liệu, giáo án đang mở; trang bảng nếu gửi kèm). Gọi lại thì đè."""
    try:
        if body.pages:
            db().save_snapshot(p["id"], body.pages)
        pkg = _build_package(p["teacher_id"], p["id"], p, body, "board")
    except StoreError as e:
        raise _fail(e)
    return {k: pkg[k] for k in ("period_id", "title", "topics", "updated_at")}


@router.get("/api/v1/board/packages")
def board_packages(p: Dict[str, Any] = Depends(board_period)):
    """Các tiết đã đóng gói của CHÍNH giáo viên dạy tiết này (cùng lớp đứng trước), trừ tiết đang dạy."""
    items = [x for x in db().list_packages(p["teacher_id"]) if x["period_id"] != p["id"]]
    items.sort(key=lambda x: (x["class_id"] != p.get("class_id") or not p.get("class_id"), -(x["started_at"] or x["created_at"])))
    return {"packages": items, "classId": p.get("class_id")}


@router.get("/api/v1/board/packages/{period_id}")
def board_package_get(period_id: str, p: Dict[str, Any] = Depends(board_period)):
    pkg = db().get_package(p["teacher_id"], period_id, with_pages=True)
    if not pkg:
        raise HTTPException(status_code=404, detail="Không tìm thấy gói tiết.")
    return pkg


@router.get("/api/v1/console/packages")
def console_packages(class_id: Optional[str] = None, t: Dict[str, Any] = Depends(current_teacher)):
    return {"packages": db().list_packages(t["id"], class_id=class_id or None)}


@router.get("/api/v1/console/periods/{pid}/package")
def console_package(pid: str, t: Dict[str, Any] = Depends(current_teacher)):
    pkg = db().get_package(t["id"], pid)
    if not pkg:
        raise HTTPException(status_code=404, detail="Tiết này chưa có gói.")
    return pkg
