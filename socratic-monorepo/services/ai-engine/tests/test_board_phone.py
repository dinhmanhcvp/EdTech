"""Lên lớp chỉ với điện thoại: bảng hiện mã/QR chờ ghép, điện thoại nhận bảng cho tiết; điện thoại điều khiển bảng qua WebSocket."""
import pytest
from fastapi.testclient import TestClient

from main import app
from routers import console as cs


@pytest.fixture
def client():
    cs._PAIR.clear()
    cs._HELLO.clear()
    return TestClient(app)


def signup(client, username):
    r = client.post("/api/v1/console/register", json={"username": username, "password": "matkhau-123", "display_name": username})
    return {"Authorization": f"Bearer {r.json()['token']}"}


def period(client, h, **extra):
    return client.post("/api/v1/console/periods", json={"title": "Ném ngang", **extra}, headers=h).json()["id"]


def hello(client, prev=""):
    r = client.post("/api/v1/board/hello", json={"previous_board_token": prev})
    assert r.status_code == 200, r.text
    return r.json()


def poll(client, hl):
    return client.get(f"/api/v1/board/hello/{hl['helloId']}", headers={"X-Hello-Secret": hl["secret"]})


def test_bang_hien_ma_dien_thoai_nhan_bang_cho_tiet_chua_bat_dau(client):
    h = signup(client, "co_lan")
    pid = period(client, h, goals="Tính tầm xa")
    hl = hello(client)
    assert len(hl["code"]) == 6
    assert poll(client, hl).json()["status"] == "waiting"
    assert client.get(f"/api/v1/board/hello/{hl['helloId']}", headers={"X-Hello-Secret": "sai"}).status_code == 404
    r = client.post("/api/v1/console/board-claim", json={"code": hl["code"].lower(), "period_id": pid}, headers=h)
    assert r.status_code == 200, r.text
    assert r.json()["period"]["status"] == "live"  # tiết tự bắt đầu
    got = poll(client, hl).json()
    assert got["status"] == "paired" and got["period"]["id"] == pid and got["period"]["goals"] == "Tính tầm xa" and got["boardToken"] and got["roomToken"]
    assert poll(client, hl).status_code == 404  # gói ghép chỉ trao một lần
    # mã bảng dùng được như ghép bằng mã gõ tay
    assert client.get("/api/v1/board/resume", headers={"X-Board-Token": got["boardToken"]}).status_code == 200
    # điện thoại vào được phòng của tiết
    assert client.get(f"/api/v1/console/periods/{pid}/live", headers=h).status_code == 200


def test_nhan_bang_sai_ma_tiet_nguoi_khac_tiet_da_xong(client):
    h, other = signup(client, "co_lan"), signup(client, "thay_binh")
    pid = period(client, h)
    hl = hello(client)
    assert client.post("/api/v1/console/board-claim", json={"code": "ZZZZZZ", "period_id": pid}, headers=h).status_code == 404
    assert client.post("/api/v1/console/board-claim", json={"code": hl["code"], "period_id": pid}, headers=other).status_code == 404
    assert client.post("/api/v1/console/board-claim", json={"code": hl["code"], "period_id": pid}).status_code == 401
    client.post(f"/api/v1/console/periods/{pid}/start", headers=h)
    client.post(f"/api/v1/console/periods/{pid}/end", headers=h)
    assert client.post("/api/v1/console/board-claim", json={"code": hl["code"], "period_id": pid}, headers=h).status_code == 422
    assert poll(client, hl).json()["status"] == "waiting"  # mã chờ vẫn còn cho lần thử đúng


def test_ma_cho_het_han(client, monkeypatch):
    hl = hello(client)
    cs._HELLO[hl["helloId"]]["exp"] = 0
    assert poll(client, hl).status_code == 410


def test_bang_cua_nguoi_truoc_duoc_khep_khi_giao_vien_sau_nhan_bang(client):
    a, b = signup(client, "co_lan"), signup(client, "thay_binh")
    pa, pb = period(client, a), period(client, b)
    first = hello(client)
    client.post("/api/v1/console/board-claim", json={"code": first["code"], "period_id": pa}, headers=a)
    token_a = poll(client, first).json()["boardToken"]
    second = hello(client, prev=token_a)
    client.post("/api/v1/console/board-claim", json={"code": second["code"], "period_id": pb}, headers=b)
    assert poll(client, second).json()["period"]["id"] == pb
    assert client.get(f"/api/v1/console/periods/{pa}", headers=a).json()["status"] == "ended"
    assert client.get("/api/v1/board/resume", headers={"X-Board-Token": token_a}).status_code == 410


def _until(ws, kind, limit=25):
    for _ in range(limit):
        m = ws.receive_json()
        if m["type"] == kind:
            return m
    raise AssertionError(kind)


def test_dien_thoai_dieu_khien_bang_va_bang_bao_trang_thai(client):
    h = signup(client, "co_lan")
    pid = period(client, h)
    hl = hello(client)
    client.post("/api/v1/console/board-claim", json={"code": hl["code"], "period_id": pid}, headers=h)
    board = poll(client, hl).json()
    live = client.get(f"/api/v1/console/periods/{pid}/live", headers=h).json()
    rid = board["roomId"]
    with client.websocket_connect(f"/ws/rooms/{rid}?role=teacher&token={board['roomToken']}") as bd, \
            client.websocket_connect(f"/ws/rooms/{rid}?role=console&token={live['token']}") as con:
        con.send_json({"type": "REMOTE", "cmd": "open_resource", "id": "asg-123"})
        assert _until(bd, "REMOTE") == {"type": "REMOTE", "cmd": "open_resource", "id": "asg-123"}
        con.send_json({"type": "REMOTE", "cmd": "page_next"})
        assert _until(bd, "REMOTE")["cmd"] == "page_next"
        for bad in ({"cmd": "rm -rf"}, {"cmd": "open_resource"}, {"cmd": "open_sim", "id": "<script>"}, {"cmd": "page_go", "page": -1}, {"cmd": "page_go", "page": True}):
            con.send_json({"type": "REMOTE", **bad})
            assert _until(con, "ERROR")["code"] == "bad_remote"
        bd.send_json({"type": "REMOTE", "cmd": "page_next"})  # bảng không tự ra lệnh cho mình
        assert _until(bd, "ERROR")["code"] == "console_only"
        bd.send_json({"type": "BOARD_STATE", "page": 2, "pages": 5, "viewer": {"id": "asg-123", "page": 1, "pages": 3}, "secret": "x"})
        st = _until(con, "BOARD_STATE")
        assert st == {"type": "BOARD_STATE", "page": 2, "pages": 5, "viewer": {"id": "asg-123", "page": 1, "pages": 3}}
        con.send_json({"type": "BOARD_STATE", "page": 0, "pages": 1})
        assert _until(con, "ERROR")["code"] == "board_only"
    # điện thoại mở lại (mất mạng, tải lại trang) nhận ngay trạng thái bảng mới nhất
    with client.websocket_connect(f"/ws/rooms/{rid}?role=console&token={live['token']}") as con:
        assert _until(con, "BOARD_STATE")["viewer"]["id"] == "asg-123"
