"""Bài kiểm tra cuối tiết: đề công khai không lộ đáp án, trả lời theo lối Socratic, thống kê cả lớp."""
import os
import sys

import pytest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from fastapi.testclient import TestClient

from main import app

GOOD = {"q": "Kéo dài dây con lắc gấp bốn thì chu kì thế nào?", "options": ["Gấp hai", "Gấp bốn", "Còn một nửa"], "answer": 0, "hint": "Chiều dài nằm trong hay ngoài căn bậc hai?", "key": "Gấp hai vì chu kì tỉ lệ với căn bậc hai của chiều dài."}

HELP = {"steps": ["Chiều dài đứng ở đâu trong công thức?"], "theory": ["T = 2π√(l/g)."], "terms": ["l: chiều dài dây"]}


@pytest.fixture
def client(monkeypatch):
    monkeypatch.setenv("STUDENT_CONTEXT_REQUIRE_AUTH", "false")
    return TestClient(app)


def _publish(client):
    quiz = {"minutes": 5, "questions": [
        {"id": "q1", "q": GOOD["q"], "options": GOOD["options"], "answer": 0, "hint": GOOD["hint"], "key": GOOD["key"], **HELP, "sim": "PHYS_PENDULUM"},
        {"id": "q2", "q": "Nói lại bằng lời của em?", "options": [], "answer": -1, "hint": "Điều kiện nào?", "key": "Biên độ nhỏ.", **HELP},
    ]}
    snap = {"sessionId": "r1", "boardSnapshots": [{"id": "sec-1", "title": "Mở bài"}], "studentWork": [], "lessonTitle": "Con lắc đơn", "quiz": quiz}
    return client.post("/api/v1/student/recap", json={"snapshot": snap}).json()["code"], snap


def test_wrong_answers_get_guidance_never_the_result(client):
    code, snap = _publish(client)
    public = client.get(f"/api/v1/student/recap/{code}").json()["snapshot"]["quiz"]
    assert [set(q) for q in public["questions"]] == [{"id", "q", "options", "sim"}, {"id", "q", "options", "hint", *HELP}]
    url = f"/api/v1/student/recap/{code}/answer"
    say = lambda sid, **k: client.post(url, json={"sid": sid, **k})
    first = say("student-aa", qid="q1", choice=1).json()
    assert first == {"right": False, "done": False, "left": 1, "hint": GOOD["hint"], **HELP}
    assert say("student-aa", qid="q1", choice=0).json()["right"] is True
    assert say("student-bb", qid="q1", choice=0).json()["key"] == GOOD["key"]
    say("student-cc", qid="q1", choice=1)
    last = say("student-cc", qid="q1", choice=2).json()
    # hết lượt mà chưa ra: vẫn chỉ có lý thuyết và câu hỏi dẫn dắt, không đáp án
    assert last == {"right": False, "done": True, "left": 0, "hint": GOOD["hint"], **HELP}
    assert say("student-cc", qid="q1", choice=0).json()["right"] is False  # hết lượt, không sửa được kết quả
    assert say("student-aa", qid="q2", done=True).json() == {"done": True}
    say("student-aa", qid="q2", self_mark=2)
    assert say("student-aa", qid="q2").status_code == 422
    assert say("student-aa", qid="q9", choice=0).status_code == 404
    assert say("x y", qid="q1", choice=0).status_code == 422
    res = client.get(f"/api/v1/student/recap/{code}/results").json()
    assert res == {"students": 3, "questions": [
        {"id": "q1", "answered": 3, "first": 1, "after_hint": 1, "choices": [1, 2, 0]},
        {"id": "q2", "answered": 1, "self": [0, 0, 1]},
    ]}


def test_results_need_teacher_and_class_snapshot_never_carries_answers(client, monkeypatch):
    code, snap = _publish(client)
    saved = client.put("/api/v1/student/snapshot", json={"class_id": "quiz-class", "snapshot": snap}).json()["snapshot"]
    assert "quiz" not in saved
    bad = {**snap, "quiz": {"questions": [{"id": "q1", "q": "?", "options": ["a", "b"], "answer": 7}]}}
    assert client.post("/api/v1/student/recap", json={"snapshot": bad}).status_code == 422
    monkeypatch.setenv("STUDENT_CONTEXT_REQUIRE_AUTH", "true")
    monkeypatch.setenv("STUDENT_CONTEXT_SECRET", "12345678901234567890123456789012")
    from security import issue_token
    head = {"Authorization": f"Bearer {issue_token('student', 'student-a')}"}
    assert client.get(f"/api/v1/student/recap/{code}/results", headers=head).status_code == 403


def test_true_false_cluster_counts_right_statements_and_never_tells_which(client):
    tf = {"id": "t1", "kind": "tf", "q": "Quả bóng ném xiên. Mỗi ý sau đúng hay sai?", "options": ["a", "b", "c", "d"], "answer": 0b0101, "whys": ["wa", "wb", "wc", "wd"], "hint": "Lực nào?", "key": "", "topic": "Vật lí 10"}
    snap = {"sessionId": "r2", "boardSnapshots": [], "studentWork": [], "quiz": {"minutes": 5, "questions": [tf]}}
    code = client.post("/api/v1/student/recap", json={"snapshot": snap}).json()["code"]
    assert client.get(f"/api/v1/student/recap/{code}").json()["snapshot"]["quiz"]["questions"] == [{k: tf[k] for k in ("id", "kind", "q", "options")}]
    say = lambda sid, choice: client.post(f"/api/v1/student/recap/{code}/answer", json={"sid": sid, "qid": "t1", "choice": choice})
    assert say("student-aa", 0b0111).json() == {"right": False, "done": False, "left": 2, "hint": "Lực nào?", "matched": 3}
    assert say("student-aa", 0b0101).json() == {"right": True, "done": True, "key": "", "whys": tf["whys"]}
    say("student-bb", 0b1010)
    assert say("student-bb", 0b1111).json()["left"] == 1
    assert say("student-bb", 0b1110).json() == {"right": False, "done": True, "left": 0, "hint": "Lực nào?", "matched": 1}
    assert say("student-cc", 16).status_code == 422
    assert client.get(f"/api/v1/student/recap/{code}/results").json()["questions"] == [{"id": "t1", "answered": 2, "first": 0, "after_hint": 1, "items": [1, 0, 1, 1]}]
    bad = {**snap, "quiz": {"questions": [{**tf, "answer": 16}]}}
    assert client.post("/api/v1/student/recap", json={"snapshot": bad}).status_code == 422
