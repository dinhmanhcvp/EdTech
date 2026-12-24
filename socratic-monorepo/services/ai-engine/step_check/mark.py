"""Kết quả chấm một dòng."""
from __future__ import annotations

from dataclasses import dataclass, field
from typing import Dict

BAD, OK = "error", "ok"


@dataclass
class Mark:
    status: str = "unchecked"
    rule: str = ""
    args: Dict[str, str] = field(default_factory=dict)
    detail: str = ""  # đầy đủ số liệu, cho AI và thầy cô; không hiện trong phần hướng dẫn học sinh
    neutral: bool = False  # dòng chép đề, ghi số liệu: không phải bước giải
    formula: str = ""
