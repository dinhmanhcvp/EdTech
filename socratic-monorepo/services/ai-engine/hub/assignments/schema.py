"""Hợp đồng bài tập / đề (bản Python của packages/types/src/assignments.ts) và ô tự khai đáp án nhanh."""
from __future__ import annotations

import copy
import re
from typing import Any, Dict, List, Literal, Optional

from pydantic import BaseModel, ConfigDict, Field, model_validator
from typing_extensions import Annotated

from hub.schemas import KC, Subject

ID = r"^[a-z0-9-]{1,40}$"
MAX_QUESTIONS = 40
QuestionType = Literal["choice", "truefalse", "short", "essay", "open"]
Level = Literal["nb", "th", "vd"]


class RubricItem(BaseModel):
    model_config = ConfigDict(extra="forbid")
    step: str = Field(min_length=1, max_length=300)
    points: float = Field(gt=0, le=10)


class Question(BaseModel):
    model_config = ConfigDict(extra="forbid")
    id: str = Field(pattern=ID)
    type: QuestionType
    label: str = Field(min_length=1, max_length=40)
    text: str = Field(min_length=1, max_length=2000)
    page: Optional[int] = Field(default=None, ge=0, le=19)
    box: Optional[List[Annotated[float, Field(ge=0, le=1)]]] = Field(default=None, min_length=4, max_length=4)
    options: Optional[List[Annotated[str, Field(min_length=1, max_length=200)]]] = Field(default=None, min_length=2, max_length=6)
    answer: Optional[str] = Field(default=None, min_length=1, max_length=200)
    kcs: List[KC] = Field(default_factory=list, max_length=8)
    points: float = Field(default=1, gt=0, le=100)
    # mức độ nhận thức (bảng đặc tả): nhận biết / thông hiểu / vận dụng
    level: Optional[Level] = None
    # biểu điểm (câu tự luận): các ý chấm và điểm từng ý; tổng = điểm của câu. Chỉ giáo viên (không tới bảng / học sinh)
    rubric: Optional[List[RubricItem]] = Field(default=None, max_length=10)

    @model_validator(mode="after")
    def _answer_rules(self):
        if self.rubric:
            if self.type not in ("essay", "open"):
                raise ValueError("rubric_only_for_essay")
            self.points = round(sum(r.points for r in self.rubric), 4)  # điểm câu = tổng biểu điểm
        if self.type == "open":
            if self.answer is not None:
                raise ValueError("open_has_no_answer")
            return self
        if self.answer is None:
            raise ValueError("answer_required")
        if self.type == "truefalse":  # Đúng/Sai nhiều ý (định dạng đề mới): options = các mệnh đề a) b) c) d); answer = "1010" (1 = Đúng)
            if not self.options or len(self.options) < 2:
                raise ValueError("options_required")
            if len(self.answer) != len(self.options) or set(self.answer) - {"0", "1"}:
                raise ValueError("truefalse_answer_invalid")
            return self
        if self.type == "choice":
            if not self.options:
                raise ValueError("options_required")
            if not self.answer.isdigit() or not 0 <= int(self.answer) < len(self.options):
                raise ValueError("choice_answer_out_of_range")
            return self
        from formula_check import check_formula

        if check_formula(self.answer, self.answer) is not True:
            raise ValueError("answer_not_gradable")
        return self


class AssignmentBody(BaseModel):
    model_config = ConfigDict(extra="forbid")
    title: str = Field(min_length=1, max_length=160)
    subject: Subject
    kind: Literal["exercise", "exam", "slides"]
    questions: List[Question] = Field(default_factory=list, max_length=MAX_QUESTIONS)

    @model_validator(mode="after")
    def _unique_ids(self):
        if self.kind != "slides" and not self.questions:
            raise ValueError("questions_required")  # slide chỉ có trang; bài tập/đề phải có ít nhất một câu
        ids = [q.id for q in self.questions]
        if len(ids) != len(set(ids)):
            raise ValueError("duplicate_ids")
        return self


def clean_body(body: Dict[str, Any]) -> Dict[str, Any]:
    return AssignmentBody.model_validate(body).model_dump(exclude_none=True)


def public_body(body: Dict[str, Any]) -> Dict[str, Any]:
    """Bản cho bảng và học sinh: không có đáp án."""
    out = copy.deepcopy(body)
    for q in out.get("questions", []):
        q.pop("answer", None)
        q.pop("rubric", None)
    return out


# ------------------------------------------------------------------ ô tự khai: "1B 2C 3: x=2 4: tự luận 5= 12"
_ITEM = re.compile(r"(?:(?<=\s)|(?<=,)|^)(\d{1,2})\s*(?:([A-Fa-f])(?=[\s,;]|$)|(:)|(=))")
_TF = re.compile(r"[ĐđDdSs]{2,6}")
_OPEN_WORDS = {"tự luận", "tu luan", "?", "mở", "mo"}


def quick_key(text: str) -> List[Dict[str, Any]]:
    """Mỗi mục: `<n><chữ>` trắc nghiệm, `<n>: ĐSĐĐ` Đúng/Sai nhiều ý, `<n>: <biểu thức>` tự luận có đáp số, `<n>: tự luận` (hoặc `?`) tự luận không đáp án,
    `<n>= <biểu thức>` đáp số gõ. Mục không đọc được bị bỏ qua."""
    # chỉ nhận số thứ tự câu tăng dần 1-1: số "1" trong "3: x + 1 = 5" là một phần đáp án, không phải câu mới
    matches = []
    for m in _ITEM.finditer(text or ""):
        if not matches or int(m.group(1)) == int(matches[-1].group(1)) + 1:
            matches.append(m)
    items: List[Dict[str, Any]] = []
    for i, m in enumerate(matches):
        tail = text[m.end(): matches[i + 1].start() if i + 1 < len(matches) else len(text)].strip(" ,;\n\t")
        n = int(m.group(1))
        item: Dict[str, Any] = {"id": f"q{n}", "label": f"Câu {n}", "text": f"Câu {n}", "kcs": []}
        if m.group(2):
            item.update(type="choice", answer=str(ord(m.group(2).upper()) - ord("A")))
        elif m.group(4):
            item.update(type="short", answer=tail)
        elif _TF.fullmatch(tail.replace(" ", "")):
            marks = tail.replace(" ", "").upper().replace("Đ", "D")
            item.update(type="truefalse", options=[f"Ý {chr(97 + k)}" for k in range(len(marks))], answer="".join("1" if c == "D" else "0" for c in marks))
        elif tail.lower() in _OPEN_WORDS or not tail:
            item.update(type="open")
        else:
            item.update(type="essay", answer=tail)
        items.append(item)
    letters = max([int(q["answer"]) for q in items if q["type"] == "choice"] + [3])
    for q in items:
        if q["type"] == "choice":
            q["options"] = [chr(65 + k) for k in range(letters + 1)]
    return items
