"""Sao lưu dữ liệu giáo viên/học sinh: hai tệp SQLite (bản chụp nhất quán, chạy được khi máy chủ đang chạy) + thư mục ảnh.

Chạy: `python tools_library/backup_db.py [thư_mục_đích]` trong services/ai-engine (mặc định ./backups). Đọc đường dẫn từ
SOCRATIC_DB_PATH và STUDENT_CONTEXT_DB giống máy chủ. Giữ 14 bản gần nhất. Trên Render: chạy trong Shell hoặc Cron Job có gắn cùng đĩa.
"""
from __future__ import annotations

import os
import shutil
import sqlite3
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
KEEP = 14


def _snapshot(src: Path, dst: Path) -> None:
    with sqlite3.connect(src) as s, sqlite3.connect(dst) as d:
        s.backup(d)  # API backup của SQLite: nhất quán kể cả khi đang ghi


def main(out_dir: str = "backups") -> Path:
    console = Path(os.getenv("SOCRATIC_DB_PATH") or ROOT / ".data" / "console.db")
    hub = Path(os.getenv("STUDENT_CONTEXT_DB") or ROOT / ".data" / "student_context.sqlite3")
    dest = Path(out_dir) / time.strftime("%Y%m%d-%H%M%S")
    dest.mkdir(parents=True, exist_ok=True)
    for src in (console, hub):
        if src.exists():
            _snapshot(src, dest / src.name)
    for kind in ("assignments", "submissions"):
        folder = hub.parent / kind
        if folder.exists():
            shutil.copytree(folder, dest / kind)
    olds = sorted(p for p in Path(out_dir).iterdir() if p.is_dir())
    for p in olds[:-KEEP]:
        shutil.rmtree(p, ignore_errors=True)
    print(f"Đã sao lưu vào {dest}")
    return dest


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "backups")
