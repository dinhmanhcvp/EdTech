"""SQLite của hub: luôn dùng đúng tệp của student_context.py (đọc student_context.DB_PATH mỗi lần mở, nên cách ly DB trong conftest áp dụng luôn cho hub)."""
from __future__ import annotations

import json
import os
import secrets
import sqlite3
import threading
from pathlib import Path
from typing import Any

LOCK = threading.RLock()
CODE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ"

SCHEMA = """
CREATE TABLE IF NOT EXISTS teachers (id TEXT PRIMARY KEY, name TEXT NOT NULL, pin_hash TEXT NOT NULL, pin_salt TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS classes (id TEXT PRIMARY KEY, name TEXT NOT NULL, subject TEXT NOT NULL, teacher_id TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS students (id TEXT PRIMARY KEY, class_id TEXT NOT NULL, name TEXT NOT NULL, login_code TEXT NOT NULL UNIQUE);
CREATE TABLE IF NOT EXISTS parent_links (token TEXT PRIMARY KEY, student_id TEXT NOT NULL, revoked_at REAL);
CREATE TABLE IF NOT EXISTS teaching_plans (id TEXT PRIMARY KEY, teacher_id TEXT NOT NULL, subject TEXT NOT NULL, title TEXT NOT NULL, current_version INTEGER NOT NULL, archived INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS teaching_plan_versions (plan_id TEXT NOT NULL, version INTEGER NOT NULL, payload TEXT NOT NULL, created_at REAL NOT NULL, reason TEXT NOT NULL, PRIMARY KEY (plan_id, version));
CREATE TABLE IF NOT EXISTS class_sessions (id TEXT PRIMARY KEY, class_id TEXT NOT NULL, plan_id TEXT NOT NULL, plan_version INTEGER NOT NULL, board_id TEXT NOT NULL, status TEXT NOT NULL, started_at REAL NOT NULL, ended_at REAL);
CREATE TABLE IF NOT EXISTS board_pairings (code TEXT PRIMARY KEY, board_id TEXT NOT NULL, board_secret_hash TEXT NOT NULL, expires_at REAL NOT NULL, session_id TEXT);
CREATE TABLE IF NOT EXISTS knowledge_packages (id TEXT PRIMARY KEY, session_id TEXT NOT NULL UNIQUE, request_id TEXT NOT NULL, payload TEXT NOT NULL, created_at REAL NOT NULL);
CREATE TABLE IF NOT EXISTS learning_events (id TEXT PRIMARY KEY, student_id TEXT NOT NULL, session_id TEXT NOT NULL, section_id TEXT, kc_id TEXT NOT NULL, item_id TEXT NOT NULL, kind TEXT NOT NULL, answer TEXT, request_id TEXT NOT NULL, created_at REAL NOT NULL, UNIQUE (student_id, request_id, kc_id));
CREATE TABLE IF NOT EXISTS mastery (student_id TEXT NOT NULL, kc_id TEXT NOT NULL, p_known REAL NOT NULL, updated_at REAL NOT NULL, PRIMARY KEY (student_id, kc_id));
CREATE TABLE IF NOT EXISTS parent_reports (student_id TEXT NOT NULL, week TEXT NOT NULL, payload TEXT NOT NULL, created_at REAL NOT NULL, PRIMARY KEY (student_id, week));
CREATE INDEX IF NOT EXISTS idx_events_student ON learning_events (student_id, created_at);
CREATE INDEX IF NOT EXISTS idx_events_session ON learning_events (session_id, section_id);
CREATE TABLE IF NOT EXISTS console_links (console_teacher_id TEXT PRIMARY KEY, hub_teacher_id TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS class_links (console_class_id TEXT PRIMARY KEY, hub_class_id TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS assignments (id TEXT PRIMARY KEY, teacher_id TEXT NOT NULL, title TEXT NOT NULL, subject TEXT NOT NULL, kind TEXT NOT NULL, source TEXT NOT NULL, current_version INTEGER NOT NULL, created_at REAL NOT NULL, updated_at REAL NOT NULL);
CREATE TABLE IF NOT EXISTS assignment_versions (assignment_id TEXT NOT NULL, version INTEGER NOT NULL, payload TEXT NOT NULL, created_at REAL NOT NULL, PRIMARY KEY (assignment_id, version));
CREATE TABLE IF NOT EXISTS assignment_pages (assignment_id TEXT NOT NULL, page INTEGER NOT NULL, path TEXT NOT NULL, width INTEGER NOT NULL, height INTEGER NOT NULL, PRIMARY KEY (assignment_id, page));
CREATE TABLE IF NOT EXISTS assignment_runs (id TEXT PRIMARY KEY, code TEXT NOT NULL UNIQUE, assignment_id TEXT NOT NULL, version INTEGER NOT NULL, teacher_id TEXT NOT NULL, class_id TEXT NOT NULL, period_id TEXT, console_teacher_id TEXT, opened_at REAL NOT NULL, closed_at REAL, due_at REAL, status TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS idx_runs_class ON assignment_runs (class_id, opened_at);
CREATE TABLE IF NOT EXISTS submissions (id TEXT PRIMARY KEY, run_id TEXT NOT NULL, student_id TEXT NOT NULL, question_id TEXT NOT NULL, version INTEGER NOT NULL, attempt INTEGER NOT NULL, request_id TEXT NOT NULL, fingerprint TEXT NOT NULL, mode TEXT NOT NULL, answer TEXT, photo_path TEXT, ocr TEXT, confirmed TEXT, grade TEXT, status TEXT NOT NULL, score REAL, phase TEXT NOT NULL, correction TEXT, created_at REAL NOT NULL, reviewed_at REAL, UNIQUE (student_id, request_id));
CREATE INDEX IF NOT EXISTS idx_submissions_run ON submissions (run_id, question_id, created_at);
CREATE TABLE IF NOT EXISTS resource_uses (period_id TEXT NOT NULL, assignment_id TEXT NOT NULL, class_id TEXT, opened_at REAL NOT NULL, PRIMARY KEY (period_id, assignment_id));
CREATE TABLE IF NOT EXISTS resource_annotations (period_id TEXT NOT NULL, assignment_id TEXT NOT NULL, page INTEGER NOT NULL, strokes TEXT NOT NULL, updated_at REAL NOT NULL, PRIMARY KEY (period_id, assignment_id, page));
CREATE TABLE IF NOT EXISTS class_privacy (class_id TEXT PRIMARY KEY, ai_allowed INTEGER NOT NULL, consent_note TEXT NOT NULL, updated_at REAL NOT NULL);
CREATE TABLE IF NOT EXISTS privacy_acks (teacher_id TEXT PRIMARY KEY, version TEXT NOT NULL, at REAL NOT NULL);
CREATE TABLE IF NOT EXISTS audit_log (id TEXT PRIMARY KEY, teacher_id TEXT NOT NULL, action TEXT NOT NULL, target TEXT NOT NULL, detail TEXT NOT NULL, at REAL NOT NULL);
CREATE TABLE IF NOT EXISTS pilot_events (id TEXT PRIMARY KEY, teacher_id TEXT NOT NULL, task TEXT NOT NULL, ms INTEGER NOT NULL, ok INTEGER NOT NULL, meta TEXT NOT NULL, at REAL NOT NULL);
CREATE TABLE IF NOT EXISTS pilot_feedback (id TEXT PRIMARY KEY, teacher_id TEXT NOT NULL, page TEXT NOT NULL, rating INTEGER, text TEXT NOT NULL, at REAL NOT NULL);
CREATE TABLE IF NOT EXISTS quality_events (id TEXT PRIMARY KEY, source TEXT NOT NULL, actor TEXT NOT NULL, kind TEXT NOT NULL, ok INTEGER NOT NULL, ver TEXT NOT NULL, subj TEXT NOT NULL, meta TEXT NOT NULL, text TEXT NOT NULL, alt TEXT NOT NULL, at REAL NOT NULL);
CREATE INDEX IF NOT EXISTS idx_quality_kind ON quality_events (kind, at);
CREATE INDEX IF NOT EXISTS idx_quality_actor ON quality_events (actor, at);
CREATE TABLE IF NOT EXISTS model_jobs (id TEXT PRIMARY KEY, teacher_id TEXT NOT NULL, keyword TEXT NOT NULL, fkey TEXT NOT NULL, subject TEXT NOT NULL, state TEXT NOT NULL, error TEXT NOT NULL, calls INTEGER NOT NULL, asks INTEGER NOT NULL, spec TEXT NOT NULL, model_version INTEGER, created_at REAL NOT NULL, updated_at REAL NOT NULL);
CREATE TABLE IF NOT EXISTS user_models (id TEXT NOT NULL, version INTEGER NOT NULL, state TEXT NOT NULL, spec TEXT NOT NULL, glb BLOB NOT NULL, key TEXT NOT NULL, note TEXT NOT NULL, created_at REAL NOT NULL, reviewed_at REAL, PRIMARY KEY (id, version));
CREATE TABLE IF NOT EXISTS model_reports (model_id TEXT NOT NULL, version INTEGER NOT NULL, teacher_id TEXT NOT NULL, kind TEXT NOT NULL, note TEXT NOT NULL, at REAL NOT NULL, PRIMARY KEY (model_id, version, teacher_id));
CREATE TABLE IF NOT EXISTS library_reviews (item_id TEXT NOT NULL, teacher_id TEXT NOT NULL, fingerprint TEXT NOT NULL, verdict TEXT NOT NULL, note TEXT NOT NULL, at REAL NOT NULL, PRIMARY KEY (item_id, teacher_id));
CREATE TABLE IF NOT EXISTS practice_items (id TEXT PRIMARY KEY, student_id TEXT NOT NULL, session_id TEXT NOT NULL, kc_id TEXT NOT NULL, kc_label TEXT NOT NULL, source TEXT NOT NULL, ref TEXT, question TEXT NOT NULL, attempts INTEGER NOT NULL DEFAULT 0, score REAL, done INTEGER NOT NULL DEFAULT 0, first_score REAL, box INTEGER NOT NULL DEFAULT 0, review_at REAL, round INTEGER NOT NULL DEFAULT 0, created_at REAL NOT NULL, answered_at REAL);
CREATE INDEX IF NOT EXISTS idx_practice_student ON practice_items (student_id, created_at);
CREATE TABLE IF NOT EXISTS notebook_entries (student_id TEXT NOT NULL, item_key TEXT NOT NULL, prediction TEXT NOT NULL, result TEXT NOT NULL, done INTEGER NOT NULL, updated_at REAL NOT NULL, PRIMARY KEY (student_id, item_key));
"""


def db_path() -> Path:
    import student_context

    return Path(student_context.DB_PATH)


_READY: set = set()  # đường dẫn DB đã có schema hub (DB_PATH đổi trong bài kiểm thử, hoặc tệp mới tạo)


def connect() -> sqlite3.Connection:
    path = db_path()
    path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(path, timeout=5)
    conn.row_factory = sqlite3.Row
    if str(path) not in _READY:
        with LOCK:
            conn.executescript(SCHEMA)
            # CSDL tạo trước khi có xóa mềm giáo án
            if "archived" not in {r[1] for r in conn.execute("PRAGMA table_info(teaching_plans)")}:
                conn.execute("ALTER TABLE teaching_plans ADD COLUMN archived INTEGER NOT NULL DEFAULT 0")
                conn.commit()
            # Thông tư 22: loại đánh giá của lượt giao (tx/gk/ck/none) và mã học sinh trên sổ điểm điện tử của trường
            if "assessment" not in {r[1] for r in conn.execute("PRAGMA table_info(assignment_runs)")}:
                conn.execute("ALTER TABLE assignment_runs ADD COLUMN assessment TEXT NOT NULL DEFAULT 'tx'")
                conn.commit()
            # học sinh xem đáp án sau khi thu bài: auto (phiếu: có; đề / giữa kỳ / cuối kỳ: chờ thầy cô công bố) | yes | no
            if "reveal" not in {r[1] for r in conn.execute("PRAGMA table_info(assignment_runs)")}:
                conn.execute("ALTER TABLE assignment_runs ADD COLUMN reveal TEXT NOT NULL DEFAULT 'auto'")
                conn.commit()
            if "code" not in {r[1] for r in conn.execute("PRAGMA table_info(students)")}:
                conn.execute("ALTER TABLE students ADD COLUMN code TEXT NOT NULL DEFAULT ''")
                conn.commit()
            # phiếu thực hành (dự đoán từng bước + số liệu đo) do phòng lab nộp, tách khỏi lời học sinh tự viết
            if "report" not in {r[1] for r in conn.execute("PRAGMA table_info(notebook_entries)")}:
                conn.execute("ALTER TABLE notebook_entries ADD COLUMN report TEXT NOT NULL DEFAULT ''")
                conn.commit()
            # việc sửa mô hình: bản gốc, lời yêu cầu, ai khởi ('' = nhờ mới | 'say' | 'auto')
            have = {r[1] for r in conn.execute("PRAGMA table_info(model_jobs)")}
            for column, kind in (("base_id", "TEXT NOT NULL DEFAULT ''"), ("base_version", "INTEGER NOT NULL DEFAULT 0"), ("say", "TEXT NOT NULL DEFAULT ''"), ("origin", "TEXT NOT NULL DEFAULT ''")):
                if column not in have:
                    conn.execute(f"ALTER TABLE model_jobs ADD COLUMN {column} {kind}")
            conn.commit()
            _READY.add(str(path))
    return conn


def init_db(seed: bool = True) -> None:
    with LOCK, connect() as conn:
        if seed and os.getenv("HUB_SEED", "true").lower() != "false" and conn.execute("SELECT COUNT(*) FROM teachers").fetchone()[0] == 0:
            from hub.seed import seed as run_seed

            run_seed(conn)


def new_id(prefix: str) -> str:
    return f"{prefix}-{secrets.token_hex(4)}"


def new_login_code(conn: sqlite3.Connection) -> str:
    while True:
        code = "".join(secrets.choice(CODE_ALPHABET) for _ in range(6))
        if not conn.execute("SELECT 1 FROM students WHERE login_code=?", (code,)).fetchone():
            return code


def dumps(obj: Any) -> str:
    return json.dumps(obj, ensure_ascii=False)


def loads(s: str) -> Any:
    return json.loads(s)
