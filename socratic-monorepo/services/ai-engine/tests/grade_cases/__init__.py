"""Bộ đề chấm bài Toán, Lí, Hóa, Sinh: nhiều mức độ, nhiều dạng, nhiều kiểu sai. Dùng cho kiểm thử máy chấm và cho tools_library/grade_eval.py (chấm thử với AI).

Kí hiệu đầu dòng bài làm:
  +  đúng, máy phải xác nhận được          .  đúng hoặc chép đề, máy không được báo sai
  S  sai, máy phải bắt được ([mã luật])    >  sai do hệ quả của dòng sai phía trên, không tính lỗi mới
  s  sai nhưng cần hiểu đề hoặc lập luận: máy không được nói là đúng, phần này AI chấm        ~  cần xem lại
"""
import re
from pathlib import Path
from typing import Any, Dict, List

SUBJECT = {"toan": "MATH", "li": "PHYSICS", "hoa": "CHEMISTRY", "sinh": "BIOLOGY"}


def load() -> List[Dict[str, Any]]:
    out: List[Dict[str, Any]] = []
    for name, subject in SUBJECT.items():
        for block in re.split(r"\n(?=# )", (Path(__file__).parent / f"{name}.txt").read_text(encoding="utf-8")):
            head, *rows = [r for r in block.strip().splitlines() if r.strip()]
            cid, level, topic, error = (x.strip() for x in head.lstrip("# ").split("|"))
            case: Dict[str, Any] = {"id": cid, "level": level, "topic": topic, "error": error, "subject": subject, "problem": "", "answer": "", "lines": [], "marks": [], "rules": []}
            for r in rows:
                if r.startswith("đề:"):
                    case["problem"] = r[3:].strip()
                elif r.startswith("đáp:"):
                    case["answer"] = r[4:].strip()
                else:
                    m = re.match(r"([+.Ss>~])(?:\[(\w+)\])?\s+(.*)$", r)
                    assert m, f"{cid}: dòng không đúng mẫu: {r}"
                    case["marks"].append(m.group(1))
                    case["rules"].append(m.group(2) or "")
                    case["lines"].append(m.group(3))
            out.append(case)
    return out
