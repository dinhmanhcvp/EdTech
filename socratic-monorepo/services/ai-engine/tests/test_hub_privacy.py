"""Bảo vệ dữ liệu học sinh: cờ AI theo lớp, thông báo + xác nhận, xuất / xóa học sinh, hạn lưu ảnh, nhật ký."""
import io

import pytest
from PIL import Image

from conftest import open_board_run


def _jpeg():
    buf = io.BytesIO()
    Image.new("RGB", (400, 300), "white").save(buf, "JPEG")
    return buf.getvalue()


@pytest.fixture
def spies(monkeypatch):
    import hub.assignments.grader as gr
    import hub.assignments.jobs as jobs
    import hub.assignments.ocr as ocr
    box = {"ocr": 0, "grade": 0}

    def fake_ocr(jpeg):
        box["ocr"] += 1
        return {"lines": [{"text": "x = 2", "latex": "x = 2"}], "uncertain": []}

    def fake_grade(q, lines, subject):
        box["grade"] += 1
        return {"status": "GRADED", "first_error": None, "steps": []}

    monkeypatch.setattr(ocr, "recognize_image", fake_ocr)
    monkeypatch.setattr(gr, "grade_lines", fake_grade)
    monkeypatch.setattr(jobs, "spawn", lambda fn: fn())
    return box


def test_lop_tat_ai_thi_anh_khong_roi_may_chu(client, asg_env, spies, monkeypatch):
    monkeypatch.setenv("AI_STUDENT_DATA_DEFAULT", "off")  # như production: mặc định tắt
    run = open_board_run(client, asg_env)
    h, st = asg_env["h"], asg_env["students"][0]
    r = client.post(f"/api/v1/hub/runs/{run['runId']}/teacher-photos", data={"studentId": st["id"], "questionId": "q3"},
                    files={"photo": ("v.jpg", _jpeg(), "image/jpeg")}, headers=h)
    assert r.status_code == 200 and r.json()["aiDisabled"] and r.json()["lines"] == []
    assert spies["ocr"] == 0
    # giáo viên gõ dòng rồi chấm lại: vẫn không gửi AI, kết quả ghi rõ lý do
    client.post(f"/api/v1/hub/submissions/{r.json()['submissionId']}/regrade", json={"lines": ["x = 2"]}, headers=h)
    assert spies["grade"] == 0
    row = client.get(f"/api/v1/hub/runs/{run['runId']}/submissions", headers=h).json()["submissions"][0]
    assert row["grade"]["status"] == "DISABLED"
    # học sinh tự chụp cũng vậy
    r = client.post(f"/api/v1/hub/runs/{run['runId']}/photos", data={"questionId": "q3", "version": "1", "requestId": "p1"},
                    files={"photo": ("v.jpg", _jpeg(), "image/jpeg")}, headers=st["headers"])
    assert r.status_code == 200 and spies["ocr"] == 0


def test_bat_ai_can_xac_nhan_thong_bao_va_can_cu(client, asg_env, spies, monkeypatch):
    monkeypatch.setenv("AI_STUDENT_DATA_DEFAULT", "off")
    h, cls = asg_env["h"], asg_env["hubClass"]
    n = client.get("/api/v1/hub/privacy/notice", headers=h).json()
    assert n["acked"] is False and n["retentionDays"] == 180 and any("Không gửi họ tên" in i for i in n["items"])
    assert client.get(f"/api/v1/hub/privacy/classes/{cls}", headers=h).json()["aiAllowed"] is False
    assert client.put(f"/api/v1/hub/privacy/classes/{cls}", json={"aiAllowed": True, "consentNote": "Phiếu đồng ý PH 01/12"}, headers=h).status_code == 409
    client.post("/api/v1/hub/privacy/ack", headers=h)
    assert client.put(f"/api/v1/hub/privacy/classes/{cls}", json={"aiAllowed": True, "consentNote": ""}, headers=h).status_code == 422
    r = client.put(f"/api/v1/hub/privacy/classes/{cls}", json={"aiAllowed": True, "consentNote": "Phiếu đồng ý PH 01/12"}, headers=h)
    assert r.status_code == 200 and r.json()["aiAllowed"]
    run = open_board_run(client, asg_env)
    client.post(f"/api/v1/hub/runs/{run['runId']}/teacher-photos", data={"studentId": asg_env["students"][0]["id"], "questionId": "q3"},
                files={"photo": ("v.jpg", _jpeg(), "image/jpeg")}, headers=h)
    assert spies["ocr"] == 1 and spies["grade"] == 1
    # giáo viên khác không xem / sửa được
    from conftest import console_login
    other = console_login(client, "thaybinh")
    assert client.get(f"/api/v1/hub/privacy/classes/{cls}", headers=other).status_code == 404
    actions = [a["action"] for a in client.get("/api/v1/hub/privacy/audit", headers=h).json()["items"]]
    assert "class_ai_on" in actions and "privacy_ack" in actions


def test_xuat_va_xoa_hoc_sinh_kem_anh(client, asg_env, spies):
    from hub.assignments import files
    run = open_board_run(client, asg_env)
    h, st = asg_env["h"], asg_env["students"][0]
    client.post(f"/api/v1/hub/runs/{run['runId']}/answers", json={"questionId": "q1", "version": 1, "requestId": "a1", "choice": 1}, headers=st["headers"])
    r = client.post(f"/api/v1/hub/runs/{run['runId']}/teacher-photos", data={"studentId": st["id"], "questionId": "q3"},
                    files={"photo": ("v.jpg", _jpeg(), "image/jpeg")}, headers=h)
    photo = client.get(f"/api/v1/hub/runs/{run['runId']}/submissions", headers=h).json()["submissions"]
    assert any(x["hasPhoto"] for x in photo)
    ex = client.get(f"/api/v1/hub/privacy/students/{st['id']}/export", headers=h).json()
    assert ex["student"]["name"] == "Lan" and len(ex["submissions"]) == 2 and ex["learningEvents"]
    from conftest import console_login
    assert client.delete(f"/api/v1/hub/privacy/students/{st['id']}", headers=console_login(client, "thaybinh")).status_code == 404
    d = client.delete(f"/api/v1/hub/privacy/students/{st['id']}", headers=h).json()
    assert d["deleted"]["students"] == 1 and d["deleted"]["photos"] == 1
    assert client.get(f"/api/v1/hub/privacy/students/{st['id']}/export", headers=h).status_code == 404
    assert not list(files._root("submissions").glob("*.jpg"))
    names = [s["name"] for s in client.get(f"/api/v1/hub/classes/{asg_env['hubClass']}/students", headers=h).json()["students"]]
    assert names == ["Minh"]


def test_han_luu_anh(client, asg_env, spies, monkeypatch):
    from hub import clock, privacy
    run = open_board_run(client, asg_env)
    h = asg_env["h"]
    client.post(f"/api/v1/hub/runs/{run['runId']}/teacher-photos", data={"studentId": asg_env["students"][0]["id"], "questionId": "q3"},
                files={"photo": ("v.jpg", _jpeg(), "image/jpeg")}, headers=h)
    assert privacy.purge_photos() == 0  # chưa quá hạn
    now = clock.now()
    monkeypatch.setattr(clock, "now", lambda: now + 181 * 86400)
    assert client.post("/api/v1/hub/privacy/purge-photos", json={}, headers=h).json()["removed"] == 1
    row = client.get(f"/api/v1/hub/runs/{run['runId']}/submissions", headers=h).json()["submissions"][0]
    assert row["hasPhoto"] is False and row["confirmed"] == ["x = 2"]  # điểm, lời giải vẫn giữ


def test_sao_luu(client, asg_env, tmp_path, monkeypatch):
    import student_context
    from tools_library import backup_db
    monkeypatch.setenv("STUDENT_CONTEXT_DB", str(student_context.DB_PATH))
    dest = backup_db.main(str(tmp_path / "bk"))
    import sqlite3
    with sqlite3.connect(dest / student_context.DB_PATH.name) as c:
        assert c.execute("SELECT COUNT(*) FROM students").fetchone()[0] >= 2
