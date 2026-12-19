"""Mã giáo viên vào bảng: tạo ở trang quản lý, mở bảng, đổi mã thu hồi bảng cũ, chặn dò mã, tài khoản demo."""
from conftest import console_login

from routers import console as console_router
from store.console_db import db as console_db, normalize_board_code


def test_tao_ma_mo_bang_va_doi_ma(client):
    h = console_login(client)
    assert client.get("/api/v1/console/board-code", headers=h).json()["hasCode"] is False
    code = client.post("/api/v1/console/board-code", headers=h).json()["code"]
    assert len(code) == 6 and code.isdigit() and len(set(code)) > 2  # 6 chữ số, không phải mã dễ đoán kiểu 000000
    info = client.get("/api/v1/console/board-code", headers=h).json()
    assert info["hasCode"] and info["hint"] == code[-2:]
    # nhập kèm khoảng trắng / gạch vẫn nhận; có chữ cái thì không
    assert client.post("/api/v1/board/unlock", json={"code": code[:3] + "A" + code[3:]}).status_code == 401
    r = client.post("/api/v1/board/unlock", json={"code": f" {code[:3]} {code[3:]} "})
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
    console_router._UNLOCK_FAILS.clear()
    console_router._UNLOCK_ALL.clear()
    assert console_router.UNLOCK_MAX_FAILS == 5  # mã 6 số: chỉ 5 lần sai / 15 phút mỗi địa chỉ
    msgs = [client.post("/api/v1/board/unlock", json={"code": "987650"}) for _ in range(5)]
    assert [m.status_code for m in msgs] == [401] * 5
    assert "còn 4 lần" in msgs[0].json()["detail"] and "hết lượt" in msgs[4].json()["detail"]
    assert client.post("/api/v1/board/unlock", json={"code": "987650"}).status_code == 429
    console_router._UNLOCK_FAILS.clear()
    console_router._UNLOCK_ALL.clear()


def test_ma_demo_va_ma_khong_trung(client):
    t = console_db().ensure_demo_teacher("000000", password="mat-khau-demo")
    again = console_db().ensure_demo_teacher("000 000")  # chạy lại: không tạo trùng, mã giữ nguyên
    assert again["id"] == t["id"]
    r = client.post("/api/v1/board/unlock", json={"code": "000000"})
    assert r.status_code == 200 and r.json()["teacher"]["display_name"] == "Giáo viên demo"
    assert client.post("/api/v1/console/login", json={"username": "giaovien_demo", "password": "mat-khau-demo"}).status_code == 200
    h = console_login(client)
    me = client.get("/api/v1/console/me", headers=h).json()["teacher"]
    import pytest
    from store.console_db import StoreError
    with pytest.raises(StoreError):
        console_db().set_board_code(me["id"], "000000")  # mã của người khác
    with pytest.raises(StoreError):
        console_db().set_board_code(me["id"], "12345")  # không đủ 6 số


def test_su_kien_chat_luong_tinh_cho_giao_vien_da_mo_bang(client):
    h = console_login(client)
    code = client.post("/api/v1/console/board-code", headers=h).json()["code"]
    tok = client.post("/api/v1/board/unlock", json={"code": code}).json()["token"]
    r = client.post("/api/v1/hub/quality/events", json={"events": [{"kind": "route", "ok": True}]}, headers={"X-Board-Access": tok})
    assert r.json()["recorded"] == 1
    from hub.db import connect
    with connect() as conn:
        assert conn.execute("SELECT source FROM quality_events").fetchone()["source"] == "teacher"
