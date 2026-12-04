"""Gói tiết: dữ liệu trong tiết đóng gói theo GIÁO VIÊN (mở lại buổi sau, không lẫn người khác) và theo LỚP
(luyện tập của học sinh bám chủ đề tiết vừa học)."""
import pytest

from conftest import console_login, live_board

PAGES = [[{"id": "a", "points": [{"x": 1, "y": 2}], "color": "#111", "width": 3}]]
OUTLINE = [
    {"title": "Ném ngang", "moments": [{"kind": "formula", "label": "x = v_0 t", "detail": "x = v_0 t", "t": 1000},
                                       {"kind": "sim", "label": "Chuyển động ném ngang", "t": 2000}]},
    {"title": "\\\\frac{1}{2}gt^2", "moments": [{"kind": "formula", "label": "y", "t": 3000}, {"kind": "bad", "label": "bỏ"}]},
]


@pytest.fixture
def no_ai(monkeypatch):
    from hub import library
    monkeypatch.setattr(library, "generate", lambda *a, **k: {"questions": [], "source": "offline", "note": library.OFFLINE_NOTE})


def test_board_packages_period_and_reopens_only_own_teacher(client):
    lan, nam = console_login(client, "co_lan"), console_login(client, "thay_nam")
    cid = client.post("/api/v1/console/classes", json={"name": "10A1", "subject": "Vật lý"}, headers=lan).json()["id"]
    p1, hb1 = live_board(client, lan, class_id=cid)
    r = client.put("/api/v1/board/package", json={"title": "Ném ngang", "outline": OUTLINE, "stats": {"formulas": 2, "sims": 1, "durationMs": 2400000}, "pages": PAGES}, headers=hb1)
    assert r.status_code == 200, r.text
    labels = [t["label"] for t in r.json()["topics"]]
    assert "Ném ngang" in labels and "Chuyển động ném ngang" in labels
    assert not any("frac" in x for x in labels)  # công thức không thành chủ đề
    client.post(f"/api/v1/console/periods/{p1}/end", headers=lan)

    # buổi sau: bảng của Lan thấy gói tiết trước (kèm trang bảng, dàn bài đã lọc mục hỏng); bảng của Nam thì không
    p2, hb2 = live_board(client, lan, class_id=cid)
    listed = client.get("/api/v1/board/packages", headers=hb2).json()["packages"]
    assert [x["period_id"] for x in listed] == [p1] and listed[0]["class_name"] == "10A1" and listed[0]["has_pages"]
    full = client.get(f"/api/v1/board/packages/{p1}", headers=hb2).json()
    assert full["pages"] == PAGES and [len(s["moments"]) for s in full["outline"]] == [2, 1]
    _, hn = live_board(client, nam)
    assert client.get("/api/v1/board/packages", headers=hn).json()["packages"] == []
    assert client.get(f"/api/v1/board/packages/{p1}", headers=hn).status_code == 404
    # trang quản lý: theo giáo viên, lọc theo lớp
    assert [x["period_id"] for x in client.get(f"/api/v1/console/packages?class_id={cid}", headers=lan).json()["packages"]] == [p1]
    assert client.get("/api/v1/console/packages", headers=nam).json()["packages"] == []
    assert client.get(f"/api/v1/console/periods/{p1}/package", headers=lan).json()["title"] == "Ném ngang"
    assert client.get(f"/api/v1/console/periods/{p1}/package", headers=nam).status_code == 404
    assert client.put("/api/v1/board/package", json={"title": "x"}, headers={"X-Board-Token": "sai"}).status_code == 410


def test_period_end_auto_packages_without_overwriting_board_package(client):
    h = console_login(client)
    p1, hb = live_board(client, h)
    client.put("/api/v1/board/snapshot", json={"pages": PAGES}, headers=hb)
    client.post(f"/api/v1/console/periods/{p1}/end", headers=h)
    auto = client.get(f"/api/v1/console/periods/{p1}/package", headers=h).json()
    assert auto["source"] == "auto" and auto["title"] == "Tiết thử" and auto["has_pages"]
    p2, hb2 = live_board(client, h)
    client.put("/api/v1/board/package", json={"title": "Bài của bảng", "outline": OUTLINE}, headers=hb2)
    client.post(f"/api/v1/console/periods/{p2}/end", headers=h)
    assert client.get(f"/api/v1/console/periods/{p2}/package", headers=h).json()["title"] == "Bài của bảng"
    # tiết chưa từng bắt đầu thì không có gói
    p3 = client.post("/api/v1/console/periods", json={"title": "Chưa dạy"}, headers=h).json()["id"]
    assert client.get(f"/api/v1/console/periods/{p3}/package", headers=h).status_code == 404


def test_student_practice_follows_latest_period_of_own_class(client, no_ai):
    h = console_login(client)
    cid = client.post("/api/v1/console/classes", json={"name": "10A1", "subject": "Vật lý", "grade": "10"}, headers=h).json()["id"]
    other = client.post("/api/v1/console/classes", json={"name": "10A2", "subject": "Vật lý", "grade": "10"}, headers=h).json()["id"]
    hub_class = client.post(f"/api/v1/hub/console/classes/{cid}/link", headers=h).json()["hubClassId"]
    s = client.post(f"/api/v1/hub/classes/{hub_class}/students", json={"names": ["Lan"]}, headers=h).json()["students"][0]
    hs = {"Authorization": "Bearer " + client.post("/api/v1/hub/auth/student", json={"loginCode": s["loginCode"]}).json()["token"]}
    assert client.get("/api/v1/hub/me/practice", headers=hs).json()["classFocus"] == []

    p1, hb = live_board(client, h, class_id=cid)
    client.put("/api/v1/board/package", json={"title": "Ném ngang", "outline": OUTLINE}, headers=hb)
    client.post(f"/api/v1/console/periods/{p1}/end", headers=h)
    p2, hb2 = live_board(client, h, class_id=other)  # tiết của lớp khác không lọt vào lớp em
    client.put("/api/v1/board/package", json={"title": "Định luật Ohm", "outline": []}, headers=hb2)

    focus = client.get("/api/v1/hub/me/practice", headers=hs).json()["classFocus"]
    assert [f["label"] for f in focus][:1] == ["Ném ngang"] and all(f["periodTitle"] == "Ném ngang" for f in focus)
    assert not any(f["label"] == "Định luật Ohm" for f in focus)
    # luyện theo chủ đề của tiết: chấp nhận mã chủ đề, nhãn đúng (không có câu/AI thì báo rõ, không lỗi)
    r = client.post("/api/v1/hub/me/practice/start", json={"kcId": focus[0]["kcId"]}, headers=hs)
    assert r.status_code == 200, r.text
    assert r.json()["kcLabel"] == "Ném ngang"


def test_topic_labels_drop_period_numbering(client):
    from routers.console import _derive_topics
    got = _derive_topics("Tiết 11: Ném ngang", [{"title": "Bài 3 - Định luật Ohm", "moments": []}], [])
    assert [t["label"] for t in got] == ["Ném ngang", "Định luật Ohm"] and got[0]["id"] == "nem-ngang"
