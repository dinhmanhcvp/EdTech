"""Sổ điểm theo Thông tư 22: loại đánh giá của lượt giao, ĐTBmhk = (ΣTX + 2·GK + 3·CK)/(n + 5), số TX tối thiểu, mã học sinh."""
from conftest import class_with_students, console_login
from hub import desk


def test_cong_thuc():
    assert desk.tt22_average([8, 7, 9], 6.5, 7.0) == 7.3  # (24 + 13 + 21) / 8 = 7,25 → làm tròn nửa lên 7,3
    assert desk.tt22_average([8, 7], None, 7) is None
    assert desk.round1(7.25) == 7.3 and desk.round1(6.65) == 6.7
    assert [desk.min_tx(n) for n in (35, 52, 70, 105)] == [2, 3, 3, 4]


def test_so_diem_tt22_tu_luot_giao(client):
    h = console_login(client)
    cid, hub_class, st = class_with_students(client, h, students=("An", "Bình"))
    q = {"type": "choice", "text": "Chọn", "options": ["a", "b", "c", "d"], "answer": "0"}
    aid = client.post("/api/v1/hub/library/compose", json={"title": "Bài 4 câu", "subject": "MATH", "questions": [q] * 4}, headers=h).json()["id"]
    plan = [("tx", 4), ("tx", 3), ("gk", 2), ("ck", 3), ("none", 0)]  # (loại, số câu An làm đúng)
    for kind, right in plan:
        run = client.post("/api/v1/hub/desk/assign", json={"assignmentId": aid, "classIds": [cid], "assessment": kind}, headers=h).json()["runs"][0]
        assert run["assessment"] == kind
        for i in range(4):
            client.post(f"/api/v1/hub/runs/{run['runId']}/answers", json={"questionId": f"q{i + 1}", "version": 1, "requestId": f"{run['runId']}{i}",
                        "choice": 0 if i < right else 1}, headers=st[0]["headers"])
    client.put(f"/api/v1/hub/desk/students/{st[0]['id']}/code", json={"code": "HS0101"}, headers=h)
    gb = client.get(f"/api/v1/hub/desk/classes/{cid}/gradebook?periodsPerYear=105", headers=h).json()
    an = next(r for r in gb["students"] if r["name"] == "An")
    assert an["code"] == "HS0101"
    assert an["tt22"]["tx"] == [10.0, 7.5] and an["tt22"]["gk"] == 5.0 and an["tt22"]["ck"] == 7.5
    assert an["tt22"]["tbm"] == desk.round1((10 + 7.5 + 2 * 5 + 3 * 7.5) / 7)
    assert "Mới 2/4 ĐĐGtx" in an["tt22"]["notes"] and gb["tt22"]["minTx"] == 4
    binh = next(r for r in gb["students"] if r["name"] == "Bình")
    assert binh["tt22"]["tbm"] is None and "Thiếu ĐĐGgk" in binh["tt22"]["notes"]
    # đổi loại đánh giá sau khi giao
    run_none = gb["runs"][-1]["runId"]
    assert client.put(f"/api/v1/hub/desk/runs/{run_none}/assessment", json={"assessment": "tx"}, headers=h).json()["assessment"] == "tx"
    assert client.put(f"/api/v1/hub/desk/runs/{run_none}/assessment", json={"assessment": "xx"}, headers=h).status_code == 422
    other = console_login(client, "thaybinh")
    assert client.put(f"/api/v1/hub/desk/runs/{run_none}/assessment", json={"assessment": "ck"}, headers=other).status_code == 404
    assert client.put(f"/api/v1/hub/desk/students/{st[0]['id']}/code", json={"code": "x"}, headers=other).status_code == 404
