"""Mã giáo viên vào bảng: tạo ở trang quản lý, mở bảng, đổi mã thu hồi bảng cũ, chặn dò mã, tài khoản demo."""
from conftest import console_login

from routers import console as console_router
from store.console_db import db as console_db, normalize_board_code


def test_tao_ma_mo_bang_va_doi_ma(client):
    h = console_login(client)
    assert client.get("/api/v1/console/board-code", headers=h).json()["hasCode"] is False
    code = client.post("/api/v1/console/board-code", headers=h).json()["code"]
    assert len(code) == 9 and code[4] == "-" and not set(normalize_board_code(code)) & set("0O1IL")
    info = client.get("/api/v1/console/board-code", headers=h).json()
    assert info["hasCode"] and info["hint"] == normalize_board_code(code)[-2:]
    # nhập không phân biệt hoa thường / gạch / khoảng trắng
    r = client.post("/api/v1/board/unlock", json={"code": f" {code.lower().replace('-', ' ')} "})
    assert r.status_code == 200, r.text
    tok = r.json()["token"]
    assert r.json()["teacher"]["display_name"]
    assert client.get("/api/v1/board/access", headers={"X-Board-Access": tok}).status_code == 200
    # đổi mã: bảng đang mở bằng mã cũ phải nhập lại; mã cũ hết hiệu lực
    new = client.post("/api/v1/console/board-code", headers=h).json()["code"]
    assert new != code
    assert client.get("/api/v1/board/access", headers={"X-Board-Access": tok}).status_code == 401
    assert client.post("/api/v1/board/unlock", json={"code": code}).status_code == 401
    tok2 = client.post("/api/v1/board/unlock", json={"code": new}).json()["token"]
    assert client.post("/api/v1/board/lock", headers={"X-Board-Access": tok2}).json() == {"ok": True}
    assert client.get("/api/v1/board/access", headers={"X-Board-Access": tok2}).status_code == 401
    assert client.get("/api/v1/board/access").status_code == 401


def test_chan_do_ma(client, monkeypatch):
    monkeypatch.setattr(console_router, "UNLOCK_MAX_FAILS", 3)
    console_router._UNLOCK_FAILS.clear()
    for _ in range(3):
        assert client.post("/api/v1/board/unlock", json={"code": "ZZZZ-ZZZZ"}).status_code == 401
    assert client.post("/api/v1/board/unlock", json={"code": "ZZZZ-ZZZZ"}).status_code == 429
    console_router._UNLOCK_FAILS.clear()


def test_ma_demo_va_ma_khong_trung(client):
    t = console_db().ensure_demo_teacher("DEMO2026", password="mat-khau-demo")
    again = console_db().ensure_demo_teacher("demo-2026")  # chạy lại: không tạo trùng, mã giữ nguyên
    assert again["id"] == t["id"]
    r = client.post("/api/v1/board/unlock", json={"code": "demo 2026"})
    assert r.status_code == 200 and r.json()["teacher"]["display_name"] == "Giáo viên demo"
    assert client.post("/api/v1/console/login", json={"username": "giaovien_demo", "password": "mat-khau-demo"}).status_code == 200
    h = console_login(client)
    me = client.get("/api/v1/console/me", headers=h).json()["teacher"]
    import pytest
    from store.console_db import StoreError
    with pytest.raises(StoreError):
        console_db().set_board_code(me["id"], "DEMO2026")  # mã của người khác


def test_su_kien_chat_luong_tinh_cho_giao_vien_da_mo_bang(client):
    h = console_login(client)
    code = client.post("/api/v1/console/board-code", headers=h).json()["code"]
    tok = client.post("/api/v1/board/unlock", json={"code": code}).json()["token"]
    r = client.post("/api/v1/hub/quality/events", json={"events": [{"kind": "route", "ok": True}]}, headers={"X-Board-Access": tok})
    assert r.json()["recorded"] == 1
    from hub.db import connect
    with connect() as conn:
        assert conn.execute("SELECT source FROM quality_events").fetchone()["source"] == "teacher"
