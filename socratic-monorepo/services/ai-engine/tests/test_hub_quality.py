"""Sự kiện chất lượng của bảng (Q1): lọc rác, quyền riêng tư theo mức, người gửi, hạn mức, báo cáo."""
from conftest import console_login, live_board

from hub import quality

DEV = {"device": "dev-0123456789abcdef"}


def test_bang_chua_ghep_can_ma_may_va_loc_rac(client):
    ev = [
        {"kind": "geo_draw", "ok": False, "ver": "1.2", "subj": "math", "text": "tam giác ABC AH ⊥ BC", "meta": {"ignored": 1, "name": "Nguyễn Văn An bạn"}},
        {"kind": "geo_draw", "ok": True, "meta": {"tpl": "MATH_DYNAMIC_GEOMETRY"}},
        {"kind": "khac", "ok": True}, {"kind": "route"}, {"kind": "route", "ok": "yes"}, "rác",
    ]
    assert client.post("/api/v1/hub/quality/events", json={"events": ev}).status_code == 422  # không ghép, không mã máy
    r = client.post("/api/v1/hub/quality/events", json={"events": ev, **DEV})
    assert r.status_code == 200 and r.json()["recorded"] == 2
    from hub.db import connect
    with connect() as conn:
        rows = [dict(x) for x in conn.execute("SELECT * FROM quality_events ORDER BY ok")]
    assert rows[0]["text"] == "" and rows[0]["alt"] == ""  # mức basic: không lưu chữ
    assert "name" not in rows[0]["meta"] and '"ignored": 1' in rows[0]["meta"]  # meta chỉ nhận số / mã ngắn
    assert rows[0]["actor"].startswith("d_") and "0123456789abcdef" not in rows[0]["actor"]  # mã máy đã băm
    assert '"tpl": "MATH_DYNAMIC_GEOMETRY"' in rows[1]["meta"]


def test_muc_full_luu_chu_da_loc(client):
    ev = [{"kind": "ink_read", "ok": False, "text": "MN 11 BC", "alt": "MN // BC"},
          {"kind": "geo_draw", "ok": False, "text": "liên hệ co.hanh@truong.edu.vn 0912 345 678 https://x.y/z  tam giác ABC"}]
    client.post("/api/v1/hub/quality/events", json={"events": ev, "level": "full", **DEV})
    from hub.db import connect
    with connect() as conn:
        texts = {r["kind"]: (r["text"], r["alt"]) for r in conn.execute("SELECT kind, text, alt FROM quality_events")}
    assert texts["ink_read"] == ("MN 11 BC", "MN // BC")
    t = texts["geo_draw"][0]
    assert "@" not in t and "0912" not in t and "https" not in t and t.endswith("tam giác ABC")


def test_bang_da_ghep_tinh_cho_giao_vien(client):
    h = console_login(client)
    _, board = live_board(client, h)
    r = client.post("/api/v1/hub/quality/events", json={"events": [{"kind": "route", "ok": True}]}, headers=board)
    assert r.json()["recorded"] == 1
    from hub.db import connect
    with connect() as conn:
        row = conn.execute("SELECT source, actor FROM quality_events").fetchone()
    assert row["source"] == "teacher" and row["actor"].startswith("t_")


def test_han_muc_moi_ngay(client, monkeypatch):
    monkeypatch.setattr(quality, "PER_ACTOR_DAY", 3)
    ev = [{"kind": "route", "ok": True}] * 5
    assert client.post("/api/v1/hub/quality/events", json={"events": ev, **DEV}).json()["recorded"] == 3
    assert client.post("/api/v1/hub/quality/events", json={"events": ev, **DEV}).json()["recorded"] == 0


def test_bao_cao_va_quyen_xem(client, monkeypatch):
    ev = [{"kind": "geo_draw", "ok": False, "ver": "a", "text": "Tam giác ABC, AH vuông góc BC"},
          {"kind": "geo_draw", "ok": False, "ver": "a", "text": "tam giac abc, ah vuong goc bc"},
          {"kind": "geo_draw", "ok": True, "ver": "b"},
          {"kind": "ink_read", "ok": False, "text": "MN 11 BC", "alt": "MN // BC"},
          {"kind": "ink_read", "ok": True}]
    client.post("/api/v1/hub/quality/events", json={"events": ev, "level": "full", **DEV})
    assert client.get("/api/v1/hub/quality/report").status_code in (401, 403)
    h = console_login(client)
    r = client.get("/api/v1/hub/quality/report", headers=h).json()
    geo = next(k for k in r["kinds"] if k["kind"] == "geo_draw")
    assert geo["total"] == 3 and geo["okRate"] == round(1 / 3, 3) and "topFailures" not in geo  # giáo viên: không có chữ
    assert {v["ver"]: v["okRate"] for v in geo["byVersion"]} == {"a": 0.0, "b": 1.0}
    assert client.get("/api/v1/hub/quality/report/all").status_code == 403
    monkeypatch.setenv("ADMIN_TOKEN", "a" * 40)
    full = client.get("/api/v1/hub/quality/report/all", headers={"X-Admin-Token": "a" * 40}).json()
    geo = next(k for k in full["kinds"] if k["kind"] == "geo_draw")
    assert geo["topFailures"][0]["count"] == 2  # gộp không phân biệt hoa thường / dấu
    ink = next(k for k in full["kinds"] if k["kind"] == "ink_read")
    assert ink["topFixes"] == [{"read": "MN 11 BC", "fixed": "MN // BC", "count": 1}]


def test_tat_bang_bien_moi_truong(client, monkeypatch):
    monkeypatch.setenv("QUALITY_EVENTS", "off")
    assert client.post("/api/v1/hub/quality/events", json={"events": [{"kind": "route", "ok": True}], **DEV}).json()["recorded"] == 0
