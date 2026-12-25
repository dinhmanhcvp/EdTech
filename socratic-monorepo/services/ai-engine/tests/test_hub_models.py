"""Kho mô hình: chỉ quản trị nộp / duyệt; bảng chỉ thấy bản đã duyệt; bản nháp cần khóa xem thử."""
import base64
import json
from pathlib import Path

import pytest

SPEC = json.loads((Path(__file__).parents[3] / "apps/teacher-board/src/utils/userModels/mayEpThuyLuc.json").read_text(encoding="utf-8"))
GLB = base64.b64encode(b"glTF" + bytes(40)).decode()
ADMIN = {"X-Admin-Token": "quan-tri-thu"}
URL = "/api/v1/hub/models"


@pytest.fixture(autouse=True)
def token(monkeypatch):
    monkeypatch.setenv("ADMIN_TOKEN", "quan-tri-thu")


def test_nop_duyet_tai(client):
    body = {"spec": SPEC, "glb": GLB}
    assert client.post(URL, json=body).status_code == 403
    assert client.post(URL, json=body, headers={"X-Admin-Token": "sai"}).status_code == 403
    assert client.post(URL, json=body, headers=ADMIN).json() == {"id": SPEC["id"], "version": 1, "state": "draft"}
    assert client.get(URL).json() == {"models": []}
    assert client.get(f"{URL}/all").status_code == 403
    row = client.get(f"{URL}/all", headers=ADMIN).json()["models"][0]
    path = f"{URL}/{SPEC['id']}/1"
    assert client.get(path).status_code == 404 and client.get(f"{path}/model.glb?key=sai").status_code == 404
    assert client.get(f"{path}?key={row['key']}").json()["spec"]["title"] == SPEC["title"]
    assert client.get(f"{path}/model.glb?key={row['key']}").content[:4] == b"glTF"

    assert client.post(f"{path}/review", json={"action": "reject"}, headers=ADMIN).status_code == 422  # trả lại phải có lời
    assert client.post(f"{path}/review", json={"action": "approve"}).status_code == 403
    assert client.post(f"{path}/review", json={"action": "approve"}, headers=ADMIN).json()["state"] == "approved"
    listed = client.get(URL).json()["models"]
    assert [(m["id"], m["version"]) for m in listed] == [(SPEC["id"], 1)] and "key" not in listed[0]
    assert client.get(f"{path}/model.glb").status_code == 200

    # bản mới chưa duyệt không thay bản đang dùng; duyệt rồi thì thay; gỡ thì bảng không còn
    client.post(URL, json=body, headers=ADMIN)
    assert client.get(URL).json()["models"][0]["version"] == 1
    client.post(f"{URL}/{SPEC['id']}/2/review", json={"action": "approve"}, headers=ADMIN)
    assert [m["version"] for m in client.get(URL).json()["models"]] == [2]
    assert client.get(path).status_code == 404
    client.post(f"{URL}/{SPEC['id']}/2/review", json={"action": "reject", "note": "sai đơn vị"}, headers=ADMIN)
    assert client.get(URL).json() == {"models": []}


def test_tu_choi_du_lieu_hong(client):
    flat = {**SPEC, "id": "chi-2d", "only2d": True}  # cảnh 3D không đạt: không kèm GLB
    assert client.post(URL, json={"spec": flat, "glb": ""}, headers=ADMIN).json()["version"] == 1
    for body in ({"spec": flat, "glb": GLB}, {"spec": SPEC, "glb": ""}, {"spec": {**SPEC, "id": "../x"}, "glb": GLB}, {"spec": {"schema": 1, "id": "a"}, "glb": GLB},
                 {"spec": SPEC, "glb": base64.b64encode(b"<html>" + bytes(40)).decode()}, {"spec": SPEC, "glb": "không phải base64"}):
        assert client.post(URL, json=body, headers=ADMIN).status_code == 422, body["spec"].get("id")
    assert client.post(f"{URL}/khong-co/1/review", json={"action": "approve"}, headers=ADMIN).status_code == 404
