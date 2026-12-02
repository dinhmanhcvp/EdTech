"""Bài tập trong tiết — Task 6: nộp trắc nghiệm và đáp số gõ, sự kiện học tập."""
import copy
import json

from conftest import ASG_SAMPLE, open_board_run


def _answer(client, env, run, student=0, **body):
    payload = {"version": 1, "requestId": body.pop("requestId", "r1"), **body}
    return client.post(f"/api/v1/hub/runs/{run['runId']}/answers", json=payload, headers=env["students"][student]["headers"])


def _events(student_id):
    from hub.db import connect
    with connect() as conn:
        return [dict(r) for r in conn.execute("SELECT * FROM learning_events WHERE student_id=? ORDER BY created_at", (student_id,))]


def test_choice_correct_and_wrong(client, asg_env):
    run = open_board_run(client, asg_env)
    ok = _answer(client, asg_env, run, questionId="q1", choice=1)
    assert ok.status_code == 200, ok.text
    assert ok.json()["status"] == "graded" and ok.json()["score"] == 1 and ok.json()["attempt"] == 1
    bad = _answer(client, asg_env, run, student=1, questionId="q1", choice=0)
    assert bad.json()["score"] == 0


def test_short_correct_and_unparseable_pending(client, asg_env):
    run = open_board_run(client, asg_env)
    r = _answer(client, asg_env, run, questionId="q2", text="mười hai")
    assert r.json()["status"] == "pending_teacher" and r.json()["score"] is None and r.json()["attempt"] == 1
    ok = _answer(client, asg_env, run, questionId="q2", text="12", requestId="r2").json()
    assert ok["status"] == "graded" and ok["score"] == 1 and ok["attempt"] == 2 and ok["attemptsLeft"] == 0


def test_wrong_mode_422(client, asg_env):
    run = open_board_run(client, asg_env)
    assert _answer(client, asg_env, run, questionId="q3", text="x = 2").status_code == 422
    assert _answer(client, asg_env, run, questionId="q1", text="1", requestId="r2").status_code == 422


def test_events_and_mastery_only_for_certain(client, asg_env):
    from hub.db import connect
    run = open_board_run(client, asg_env)
    sid = asg_env["students"][0]["id"]
    _answer(client, asg_env, run, questionId="q2", text="mười hai")
    assert _events(sid) == []
    _answer(client, asg_env, run, questionId="q1", choice=1, requestId="r2")
    ev = _events(sid)
    assert len(ev) == 1 and ev[0]["kind"] == "correct" and ev[0]["session_id"] == run["runId"]
    assert ev[0]["section_id"] == f"asg:{asg_env['aid']}" and ev[0]["item_id"] == f"{run['runId']}:q1"


def test_request_id_idempotent_and_conflict(client, asg_env):
    run = open_board_run(client, asg_env)
    a = _answer(client, asg_env, run, questionId="q1", choice=1, requestId="same")
    b = _answer(client, asg_env, run, questionId="q1", choice=1, requestId="same")
    assert a.json() == b.json()
    assert _answer(client, asg_env, run, questionId="q1", choice=2, requestId="same").status_code == 409
    assert len(_events(asg_env["students"][0]["id"])) == 1


def test_submission_grades_against_its_version(client, asg_env):
    v2 = copy.deepcopy(ASG_SAMPLE)
    v2["questions"][0]["answer"] = "2"
    assert client.put(f"/api/v1/hub/assignments/{asg_env['aid']}", json={"body": v2, "baseVersion": 1}, headers=asg_env["h"]).json()["version"] == 2
    run = open_board_run(client, asg_env)
    assert _answer(client, asg_env, run, questionId="q1", choice=1, version=1).json()["score"] == 1
    assert _answer(client, asg_env, run, student=1, questionId="q1", choice=1, version=2, requestId="r2").json()["score"] == 0
    assert _answer(client, asg_env, run, student=1, questionId="q1", choice=1, version=3, requestId="r3").status_code == 422


def test_teacher_and_board_notified(client, asg_env):
    from hub.events import bus
    run = open_board_run(client, asg_env)
    teacher_id = client.get("/api/v1/hub/me/teacher", headers=asg_env["h"]).json()["teacher"]["id"]
    qt, qb = bus.subscribe(f"teacher:{teacher_id}"), bus.subscribe(f"cboard:{asg_env['pid']}")
    _answer(client, asg_env, run, questionId="q1", choice=1)
    events = [qt.get_nowait() for _ in range(qt.qsize())]
    update = next(e for e in events if e["type"] == "submission_update")
    assert update == {"type": "submission_update", "runId": run["runId"], "studentId": asg_env["students"][0]["id"], "questionId": "q1", "status": "graded"}
    progress = qb.get_nowait()
    assert progress == {"type": "progress", "runId": run["runId"]} and "s-" not in json.dumps(progress)


def test_homework_phase_marked_and_closed_rejected(client, asg_env, monkeypatch):
    import time
    from hub import clock
    from hub.db import connect
    run = open_board_run(client, asg_env)
    client.post(f"/api/v1/hub/board/runs/{run['runId']}/close", headers=asg_env["board"])
    _answer(client, asg_env, run, questionId="q1", choice=1)
    with connect() as conn:
        assert conn.execute("SELECT phase FROM submissions").fetchone()[0] == "homework"
    base = time.time()
    monkeypatch.setattr(clock, "now", lambda: base + 259201)
    r = _answer(client, asg_env, run, questionId="q2", text="12", requestId="r2")
    assert r.status_code == 410 and r.json()["detail"] == "run_closed"


def test_by_code_reports_my_latest_status(client, asg_env):
    run = open_board_run(client, asg_env)
    _answer(client, asg_env, run, questionId="q1", choice=0)
    _answer(client, asg_env, run, questionId="q1", choice=1, requestId="r2")
    mine = client.get(f"/api/v1/hub/runs/by-code/{run['code']}", headers=asg_env["students"][0]["headers"]).json()["mine"]
    assert mine["q1"] == {"status": "graded", "score": 1, "attempt": 2, "answer": "1", "attemptsLeft": 0}


def test_repeat_correct_does_not_inflate_mastery(client, asg_env):
    from hub.db import connect
    from hub.grading import PRIOR, bkt_update
    v2 = copy.deepcopy(ASG_SAMPLE)
    v2["questions"][1]["kcs"] = [{"id": "math-nhan", "label": "Phép nhân"}]
    v2["kind"] = "exam"  # đề kiểm tra được trả lời lại (phiếu bài tập thì khóa câu đã đúng)
    client.put(f"/api/v1/hub/assignments/{asg_env['aid']}", json={"body": v2, "baseVersion": 1}, headers=asg_env["h"])
    run = open_board_run(client, asg_env)
    for rid in ("a", "b", "c"):
        _answer(client, asg_env, run, questionId="q2", text="12", requestId=rid, version=2)
    sid = asg_env["students"][0]["id"]
    assert len(_events(sid)) == 3
    with connect() as conn:
        p = conn.execute("SELECT p_known FROM mastery WHERE student_id=? AND kc_id='math-nhan'", (sid,)).fetchone()[0]
    assert abs(p - bkt_update(PRIOR, True)) < 1e-9


# ------------------------------------------------------------------ lượt thử của phiếu bài tập, chế độ đề kiểm tra
def test_exercise_attempt_limits_and_lock_after_correct(client, asg_env):
    run = open_board_run(client, asg_env)
    first = _answer(client, asg_env, run, questionId="q1", choice=0).json()
    assert first["score"] == 0 and first["attemptsLeft"] == 1
    assert _answer(client, asg_env, run, questionId="q1", choice=0, requestId="r1").json() == first  # gửi lại cùng yêu cầu: kết quả cũ
    second = _answer(client, asg_env, run, questionId="q1", choice=2, requestId="r2").json()
    assert second["attempt"] == 2 and second["attemptsLeft"] == 0
    r = _answer(client, asg_env, run, questionId="q1", choice=1, requestId="r3")
    assert r.status_code == 409 and r.json()["detail"] == "no_attempts_left"  # trắc nghiệm: 2 lần, không dò hết đáp án
    # câu đã đúng thì khóa, không bấm nhầm thành sai
    assert _answer(client, asg_env, run, student=1, questionId="q1", choice=1).json()["attemptsLeft"] == 0
    r = _answer(client, asg_env, run, student=1, questionId="q1", choice=0, requestId="r2")
    assert r.status_code == 409 and r.json()["detail"] == "already_correct"
    # trả lời ngắn: 3 lần
    for n in range(3):
        assert _answer(client, asg_env, run, student=1, questionId="q2", text=str(n), requestId=f"s{n}").status_code == 200
    assert _answer(client, asg_env, run, student=1, questionId="q2", text="12", requestId="s9").json()["detail"] == "no_attempts_left"
    mine = client.get(f"/api/v1/hub/runs/by-code/{run['code']}", headers=asg_env["students"][1]["headers"]).json()
    assert mine["examMode"] is False and mine["attemptLimits"] == {"choice": 2, "truefalse": 2, "short": 3}
    assert mine["mine"]["q2"]["answer"] == "2" and mine["mine"]["q2"]["attemptsLeft"] == 0


def test_exam_hides_results_until_closed_and_allows_changes(client, asg_env, monkeypatch):
    import time
    from hub import clock
    exam = copy.deepcopy(ASG_SAMPLE)
    exam["kind"] = "exam"
    assert client.put(f"/api/v1/hub/assignments/{asg_env['aid']}", json={"body": exam, "baseVersion": 1}, headers=asg_env["h"]).status_code == 200
    run = open_board_run(client, asg_env)
    s0 = asg_env["students"][0]["headers"]
    a = _answer(client, asg_env, run, questionId="q1", choice=0, version=2).json()
    assert a["hidden"] is True and a["score"] is None and a["attemptsLeft"] is None and a["status"] == "graded"
    for n in range(4):  # được đổi câu trả lời tới khi thu bài (không có phản hồi thì đổi cũng không dò được)
        assert _answer(client, asg_env, run, questionId="q1", choice=n % 2, version=2, requestId=f"c{n}").status_code == 200
    view = client.get(f"/api/v1/hub/runs/by-code/{run['code']}", headers=s0).json()
    assert view["examMode"] is True and view["attemptLimits"] == {}
    assert view["mine"]["q1"] == {"status": "graded", "score": None, "attempt": 5, "answer": "1", "attemptsLeft": None, "hidden": True}
    mine = client.get("/api/v1/hub/me/assignments", headers=s0).json()["assignments"][0]
    assert mine["examMode"] and mine["hidden"] and mine["score10"] is None and mine["questions"][0]["score"] is None
    # gia sư không giúp làm bài kiểm tra khi chưa thu bài
    client.post(f"/api/v1/hub/board/runs/{run['runId']}/close", headers=asg_env["board"])
    sid = asg_env["students"][0]["id"]
    assert client.get(f"/api/v1/student/lesson/{sid}?run_id={run['runId']}", headers=s0).json()["detail"] == "run_is_exam"
    # hết hạn → hiện điểm
    base = time.time()
    monkeypatch.setattr(clock, "now", lambda: base + 259201)
    done = client.get("/api/v1/hub/me/assignments", headers=s0).json()["assignments"][0]
    assert done["hidden"] is False and done["score10"] is not None and done["questions"][0]["score"] == 1


def test_midterm_assessment_also_runs_as_exam(client, asg_env):
    run = open_board_run(client, asg_env)
    assert client.put(f"/api/v1/hub/desk/runs/{run['runId']}/assessment", json={"assessment": "gk"}, headers=asg_env["h"]).status_code == 200
    r = _answer(client, asg_env, run, questionId="q1", choice=1).json()
    assert r["hidden"] is True and r["score"] is None


def test_review_shows_my_answers_then_keys_after_close(client, asg_env, monkeypatch):
    import time
    from hub import clock
    run = open_board_run(client, asg_env)
    s0 = asg_env["students"][0]["headers"]
    _answer(client, asg_env, run, questionId="q1", choice=0)
    _answer(client, asg_env, run, questionId="q2", text="12", requestId="r2")
    rv = client.get(f"/api/v1/hub/me/review/{run['code']}", headers=s0).json()
    assert rv["closed"] is False and rv["answered"] == 2 and rv["total"] == 4 and rv["lessonAvailable"] is False  # đang làm trên lớp
    q1 = rv["questions"][0]
    assert q1["mine"]["answer"] == "0" and q1["mine"]["score"] == 0 and "key" not in q1 and "classCorrectRate" not in q1
    assert client.get(f"/api/v1/hub/me/review/{run['code']}", headers=s0).status_code == 200
    assert client.get("/api/v1/hub/me/review/KHONGCO1", headers=s0).status_code == 404
    # đóng tiết → bài về nhà: gia sư được, đáp án chưa
    client.post(f"/api/v1/hub/board/runs/{run['runId']}/close", headers=asg_env["board"])
    rv = client.get(f"/api/v1/hub/me/review/{run['code']}", headers=s0).json()
    assert rv["phase"] == "homework" and rv["lessonAvailable"] is True and "key" not in rv["questions"][0]
    # hết hạn → đáp án, tỉ lệ lớp (chưa đủ 3 bài thì không hiện)
    base = time.time()
    monkeypatch.setattr(clock, "now", lambda: base + 259201)
    rv = client.get(f"/api/v1/hub/me/review/{run['code']}", headers=s0).json()
    q1, q2, q3, q4 = rv["questions"]
    assert rv["closed"] and q1["key"] == "1" and q2["key"] == "12" and q3["key"] == "x = 2" and q1["classCorrectRate"] is None
    assert q3["mine"] is None and "key" not in q4 and rv["score10"] == 2.5  # đã thu bài: 2 câu bỏ trống tính 0 → 1/4 câu đúng


def test_closed_run_counts_blank_questions_as_zero_in_gradebook(client, asg_env, monkeypatch):
    """Làm đúng 1 câu rồi bỏ trống không được 10 điểm: đã thu bài thì câu bỏ trống tính 0; không nộp gì thì để trống."""
    import time
    from hub import clock
    from hub.assignments import metrics, runs
    run = open_board_run(client, asg_env)
    _answer(client, asg_env, run, questionId="q1", choice=1)  # học sinh 0: đúng 1 câu
    mid = metrics.run_metrics(runs.get(run["runId"]))
    assert [s["score10"] for s in mid["students"]] == [10.0, None]  # đang làm: điểm tạm trên câu đã làm
    client.post(f"/api/v1/hub/board/runs/{run['runId']}/close", headers=asg_env["board"])
    base = time.time()
    monkeypatch.setattr(clock, "now", lambda: base + 259201)
    done = metrics.run_metrics(runs.get(run["runId"]))
    assert [s["score10"] for s in done["students"]] == [2.5, None]  # 1/4 câu; bạn không nộp gì: để trống
    # học sinh lớp khác không xem được
    other = client.post("/api/v1/hub/auth/student", json={"loginCode": "KHONGCO"}).status_code
    assert other == 401


def test_teacher_decides_when_students_see_the_key(client, asg_env, monkeypatch):
    """Đề kiểm tra mặc định giữ kín đáp án sau khi thu bài (còn giao cho lớp khác); thầy cô công bố thì học sinh mới thấy.
    Phiếu bài tập mặc định hiện, nhưng thầy cô giữ kín được."""
    import time
    from hub import clock
    exam = copy.deepcopy(ASG_SAMPLE)
    exam["kind"] = "exam"
    client.put(f"/api/v1/hub/assignments/{asg_env['aid']}", json={"body": exam, "baseVersion": 1}, headers=asg_env["h"])
    run = open_board_run(client, asg_env)
    s0 = asg_env["students"][0]["headers"]
    _answer(client, asg_env, run, questionId="q1", choice=0, version=2)
    client.post(f"/api/v1/hub/board/runs/{run['runId']}/close", headers=asg_env["board"])
    base = time.time()
    monkeypatch.setattr(clock, "now", lambda: base + 259201)
    rv = client.get(f"/api/v1/hub/me/review/{run['code']}", headers=s0).json()
    assert rv["closed"] and not rv["hidden"] and rv["keyRevealed"] is False
    assert "key" not in rv["questions"][0] and rv["questions"][0]["mine"]["score"] == 0  # biết mình sai, chưa biết đáp án
    # gia sư học lại: chỉ gợi ý, không xác nhận đúng sai khi đáp án chưa công bố
    sid = asg_env["students"][0]["id"]
    lesson = client.get(f"/api/v1/student/lesson/{sid}?run_id={run['runId']}", headers=s0)
    assert lesson.status_code == 200
    # học sinh không tự công bố được; giáo viên khác không đổi được
    assert client.put(f"/api/v1/hub/desk/runs/{run['runId']}/reveal", json={"reveal": "yes"}, headers=s0).status_code in (401, 403)
    from conftest import console_login
    assert client.put(f"/api/v1/hub/desk/runs/{run['runId']}/reveal", json={"reveal": "yes"}, headers=console_login(client, "thaybinh")).status_code == 404
    r = client.put(f"/api/v1/hub/desk/runs/{run['runId']}/reveal", json={"reveal": "yes"}, headers=asg_env["h"])
    assert r.status_code == 200 and r.json()["reveal"] == "yes"
    rv = client.get(f"/api/v1/hub/me/review/{run['code']}", headers=s0).json()
    assert rv["keyRevealed"] is True and rv["questions"][0]["key"] == "1"
    assert client.put(f"/api/v1/hub/desk/runs/{run['runId']}/reveal", json={"reveal": "maybe"}, headers=asg_env["h"]).status_code == 422
    # phiếu bài tập giữ kín theo ý thầy cô
    client.put(f"/api/v1/hub/desk/runs/{run['runId']}/reveal", json={"reveal": "no"}, headers=asg_env["h"])
    assert "key" not in client.get(f"/api/v1/hub/me/review/{run['code']}", headers=s0).json()["questions"][0]
