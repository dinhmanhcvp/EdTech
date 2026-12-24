"""Chấm từng loại câu. Máy chấm được thì chắc chắn; không chấm được thì để giáo viên quyết (không đoán).

`check_formula` coi hai phương trình cùng nghiệm là như nhau, nên chép lại đề ("x + 3 = 5") sẽ "khớp" đáp án "x = 2". Vì vậy
khi đáp án ở dạng đã giải (một ẩn = giá trị) thì dòng cuối của học sinh cũng phải ở dạng đã giải; đáp số là hằng số thì
câu trả lời phải là một con số, không phải một phép tính. Ngoài các dạng đó → None (chờ giáo viên).
"""
from __future__ import annotations

import re
from typing import Any, Dict, List, Optional, Tuple

from formula_check import _parse, check_formula, latex_to_plain

_NUMBER = re.compile(r"^[+-]?\d+(?:[.,]\d+)?(?:/\d+)?$")
# đáp số viết gọn bằng kí hiệu vẫn là đáp số chứ không phải phép tính: 2√3, √3/2, π/3, 2π/3, 1,5·10⁻³
_CLOSED = re.compile(r"^[+-]?(?:(?:\d+(?:[.,]\d+)?\*?)?(?:sqrt\(\d+\)|pi)(?:/\d+)?|\d+(?:[.,]\d+)?\*10\^(?:\d+|\(-?\d+\)))$")

# Đơn vị học sinh hay gõ sau đáp số ("19,6 m/s", "30m", "45°"): chỉ bỏ khi phần sau con số là đơn vị quen thuộc,
# nên "2x" hay "3·4" vẫn không thành con số.
_BASE_UNIT = (r"(?:km|cm|mm|nm|µm|μm|m|ms|min|s|h|kg|mg|g|kN|N|kJ|J|kW|W|kV|mV|V|mA|A|Ω|ohm|kPa|Pa|atm|Hz|mol|mL|ml|L|l|K|°C|°|rad|%"
              r"|MeV|eV|C|T|µF|μF|F|dB|giây|phút|giờ|mét)")
_UNIT = rf"{_BASE_UNIT}(?:\^?[0-9²³])?(?:\s*[/·*.]\s*{_BASE_UNIT}(?:\^?[0-9²³])?)*"
_TRAILING_UNIT = re.compile(rf"(.*?[\d)])\s*{_UNIT}\s*")
_NAMED = re.compile(r"^\s*[A-Za-zΔα-ω][A-Za-z0-9_'₀-₉]*\s*=\s*")  # "L = 30", "v_0 = 15", "t = 2"


def _drop_unit(plain: str) -> str:
    """'19,6 m/s^2' → '19,6'; 'L = 30 m' → 'L = 30'. Phần sau con số không phải đơn vị quen thuộc thì giữ nguyên."""
    m = _TRAILING_UNIT.fullmatch(plain or "")
    return m.group(1) if m else (plain or "")


def grade_choice(index: int, answer: str) -> bool:
    return str(index) == str(answer)


TF_SCORE = {0: 0.0, 1: 0.1, 2: 0.25, 3: 0.5, 4: 1.0}  # quy định chấm câu Đúng/Sai 4 ý (tính theo phần điểm của câu)


def grade_truefalse(marks: str, answer: str) -> Optional[float]:
    """`marks` = chuỗi 0/1 cùng độ dài đáp án ("?" = bỏ trống, tính sai). 4 ý: 1→0,1; 2→0,25; 3→0,5; 4→1. Số ý khác: tỉ lệ đúng."""
    marks = (marks or "").strip()
    if len(marks) != len(answer) or set(marks) - {"0", "1", "?"}:
        return None
    k = sum(a == b for a, b in zip(marks, answer))
    return TF_SCORE[k] if len(answer) == 4 else round(k / len(answer), 4)


def _solved(text: str) -> Optional[Tuple[str, Any]]:
    """("x", giá trị) nếu text có dạng `ẩn = hằng số`, ngược lại None."""
    m = re.fullmatch(r"\s*([A-Za-z])\s*=\s*([^=]+)", latex_to_plain(text or ""))
    if not m:
        return None
    try:
        value = _parse(m.group(2))
    except Exception:
        return None
    return (m.group(1), value) if not getattr(value, "free_symbols", {1}) else None


def _constant(text: str) -> Optional[Any]:
    try:
        value = _parse(latex_to_plain(text or ""))
    except Exception:
        return None
    return value if not getattr(value, "free_symbols", {1}) else None


def _equal(a: Any, b: Any) -> Optional[bool]:
    import sympy as sp

    try:
        return bool(sp.simplify(a - b) == 0)
    except Exception:
        return None


def grade_short(text: str, answer: str) -> Optional[bool]:
    plain = _drop_unit(latex_to_plain(text or "").strip())
    key_value = _constant(answer)
    if key_value is not None:  # đáp số là một con số: câu trả lời phải là con số (có thể kèm tên đại lượng, đơn vị), không phải phép tính
        cleaned = _NAMED.sub("", plain, count=1).replace(" ", "")
        if not (_NUMBER.match(cleaned) or _CLOSED.match(cleaned)):
            return None
        got = _constant(cleaned.replace(",", "."))
        return None if got is None else _equal(got, key_value)
    key = _solved(answer)
    if key:
        got = _solved(plain)
        return _equal(got[1], key[1]) if got and got[0] == key[0] else None
    return check_formula(text, answer)


def grade_final(lines: List[str], answer: str) -> Optional[bool]:
    """Tự luận có đáp số: dòng cuối học sinh đã xác nhận so với đáp án."""
    if not lines:
        return None
    key = _solved(answer)
    if key:
        got = _solved(_drop_unit(latex_to_plain(lines[-1] or "").strip()))  # "L = 30 m" vẫn là đáp số L = 30
        return _equal(got[1], key[1]) if got and got[0] == key[0] else None
    return grade_short(lines[-1], answer)


def grade_lines(question: Dict[str, Any], lines: List[str], subject: str) -> Dict[str, Any]:
    """Chấm từng bước (máy kiểm + AI) qua routers/grade_steps.py; chạy ở luồng nền."""
    from routers.grade_steps import GradeLine, GradeStepsRequest
    from routers.grade_steps import grade_lines as run

    req = GradeStepsRequest(lines=[GradeLine(latex=l[:600], text=l[:600]) for l in lines], subject=subject,
                            problem=question.get("text", "")[:2000], expected_answer=(question.get("answer") or "")[:300],
                            rubric=question.get("rubric") or [])
    return run(req)
