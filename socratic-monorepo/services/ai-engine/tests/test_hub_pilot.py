"""Đo đạc thử nghiệm: ghi thời gian việc (lọc dữ liệu rác), góp ý, báo cáo trung vị / p90, quyền xem."""
from conftest import console_login


def test_ghi_viec_va_bao_cao(client, monkeypatch):
    h = console_login(client)
    ev = [{"task": "grade_one", "ms": ms, "ok": True, "meta": {"lines": 3, "name": "An"}} for ms in (20000, 30000, 40000, 50000, 200000)]
    ev += [{"task": "grade_one", "ms": 5000, "ok": False}, {"task": "rm", "ms": 1}, {"task": "plan_create", "ms": -5}, {"task": "pair_board", "ms": True}]
    assert client.post("/api/v1/hub/pilot/events", json={"events": ev}, headers=h).json()["recorded"] == 6
    client.post("/api/v1/hub/pilot/feedback", json={"page": "/grading", "rating": 4, "text": "Chụp nhanh nhưng phải chọn câu mỗi lần"}, headers=h)
    assert client.post("/api/v1/hub/pilot/feedback", json={"page": "/x"}, headers=h).status_code == 422
    r = client.get("/api/v1/hub/pilot/report", headers=h).json()
    t = r["tasks"][0]
    assert t["task"] == "grade_one" and t["count"] == 5 and t["abandoned"] == 1 and t["medianS"] == 40.0 and t["p90S"] == 200.0
    assert r["avgRating"] == 4 and r["feedback"][0]["text"].startswith("Chụp nhanh")
    other = console_login(client, "thaybinh")
    assert client.get("/api/v1/hub/pilot/report", headers=other).json()["tasks"] == []  # chỉ thấy của mình
    assert client.get("/api/v1/hub/pilot/report/all").status_code == 403
    monkeypatch.setenv("ADMIN_TOKEN", "a" * 40)
    assert client.get("/api/v1/hub/pilot/report/all", headers={"X-Admin-Token": "a" * 40}).json()["teachers"] == 1
    monkeypatch.setenv("PILOT_MODE", "off")
    assert client.post("/api/v1/hub/pilot/events", json={"events": ev}, headers=h).json()["recorded"] == 0
