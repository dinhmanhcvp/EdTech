"""Chấm từng dòng bài làm bằng máy (không gọi AI): `check_lines` là cửa vào duy nhất."""
from __future__ import annotations

from typing import Any, Dict, List

from .mark import Mark
from .rules import Checker

__all__ = ["Mark", "check_lines"]


def check_lines(lines: List[str], subject: str = "", problem: str = "", marks: Dict[int, Mark] | None = None) -> Dict[str, Any]:
    """{marks: {dòng: Mark}, parts: [{label, from, to, final}], start}. `marks` truyền vào được điền dần, nên hết giờ giữa chừng vẫn còn phần đã chấm."""
    c = Checker(lines, subject or "", problem or "", marks)
    c.run()
    return {"subject": c.subject, "marks": c.marks, "start": c.start, "parts": [{**p, "final": c.finals.get(k)} for k, p in enumerate(c.parts)]}
