"""Xuất Word (.docx) cho những thứ giáo viên phải sửa / nộp / in: Kế hoạch bài dạy theo mẫu Công văn 5512, đề kiểm tra kèm đáp án,
biểu điểm và bảng đặc tả. Công thức LaTeX chèn dạng ảnh nét cao (mathtext) để mở được ở mọi bản Word; chữ để nguyên cho giáo viên sửa.
"""
from __future__ import annotations

import io
from typing import Any, Dict, List, Optional

from docx import Document
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml.ns import qn
from docx.shared import Cm, Pt

from hub.assignments import sheets

SUBJECT_VI = sheets.SUBJECT_VI
STEP_LABEL = [("assign", "Bước 1. Chuyển giao nhiệm vụ"), ("perform", "Bước 2. Thực hiện nhiệm vụ"),
              ("report", "Bước 3. Báo cáo, thảo luận"), ("conclude", "Bước 4. Kết luận, nhận định")]


def _doc() -> Document:
    d = Document()
    st = d.styles["Normal"]
    st.font.name = "Times New Roman"
    st.font.size = Pt(13)
    st.element.rPr.rFonts.set(qn("w:eastAsia"), "Times New Roman")
    for sec in d.sections:
        sec.top_margin = sec.bottom_margin = Cm(2)
        sec.left_margin, sec.right_margin = Cm(3), Cm(2)
    return d


def _p(d, text: str = "", bold: bool = False, italic: bool = False, center: bool = False, size: Optional[int] = None):
    para = d.add_paragraph()
    if text:
        run = para.add_run(text)
        run.bold, run.italic = bold, italic
        if size:
            run.font.size = Pt(size)
    if center:
        para.alignment = WD_ALIGN_PARAGRAPH.CENTER
    para.paragraph_format.space_after = Pt(3)
    return para


def _formula(d, latex: str, caption: str = "") -> None:
    img = sheets.formula_image(latex, 30, max_w=1400)
    bg = sheets.Image.new("RGB", img.size, "white")
    bg.paste(img, (0, 0), img)
    buf = io.BytesIO()
    bg.save(buf, "PNG")
    buf.seek(0)
    para = d.add_paragraph()
    para.alignment = WD_ALIGN_PARAGRAPH.CENTER
    para.add_run().add_picture(buf, height=Cm(max(0.5, min(1.6, img.height / 62))))
    if caption:
        para.add_run(f"   ({caption})").italic = True


def _lines(text: str) -> List[str]:
    return [l for l in (text or "").splitlines() if l.strip()]


def _auto_content(items: List[Dict[str, Any]]) -> List[str]:
    out = []
    for it in items:
        if it["type"] == "problem":
            out.append(f"Bài tập: {it['text']}")
        elif it["type"] == "poll":
            out.append(f"Câu hỏi: {it['question']} ({' / '.join(it['options'])})")
        elif it["type"] == "sim":
            out.append("Quan sát mô phỏng / thí nghiệm ảo trên bảng tương tác.")
    if any(it["type"] == "formula" for it in items):
        out.append("Xây dựng và ghi nhớ các công thức:")
    return out


def plan_docx(body: Dict[str, Any], teacher_name: str = "", sim_titles: Optional[Dict[str, str]] = None) -> bytes:
    """Kế hoạch bài dạy theo Phụ lục IV Công văn 5512: I. Mục tiêu (kiến thức, năng lực, phẩm chất), II. Thiết bị dạy học và học liệu,
    III. Tiến trình dạy học (mỗi hoạt động: a) Mục tiêu, b) Nội dung, c) Sản phẩm, d) Tổ chức thực hiện bốn bước). Có đáp án và ghi chú."""
    sim_titles = sim_titles or {}
    d = _doc()
    total = sum(s.get("minutes") or 0 for s in body["sections"])
    _p(d, "KẾ HOẠCH BÀI DẠY", bold=True, center=True, size=15)
    _p(d, body["title"].upper(), bold=True, center=True)
    meta = [f"Môn học: {SUBJECT_VI.get(body['subject'], body['subject'])}"]
    if body.get("grade"):
        meta.append(f"Lớp: {body['grade']}")
    if total:
        meta.append(f"Thời gian thực hiện: {total} phút")
    _p(d, "; ".join(meta), center=True, italic=True)
    if teacher_name:
        _p(d, f"Giáo viên: {teacher_name}", center=True, italic=True)

    obj = body.get("objectives") or {}
    _p(d, "I. MỤC TIÊU", bold=True)
    _p(d, "1. Về kiến thức", bold=True)
    know = _lines(obj.get("knowledge", "")) or [s["objective"] for s in body["sections"] if s.get("objective")]
    for l in know:
        _p(d, f"- {l}")
    kcs = list(dict.fromkeys(k["label"] for s in body["sections"] for k in s.get("kcs", [])))
    if kcs and not obj.get("knowledge"):
        _p(d, f"- Kiến thức trọng tâm: {'; '.join(kcs)}.")
    _p(d, "2. Về năng lực", bold=True)
    for l in _lines(obj.get("competencies", "")) or ["(Năng lực chung: tự chủ và tự học, giao tiếp và hợp tác, giải quyết vấn đề và sáng tạo. Năng lực đặc thù của môn: …)"]:
        _p(d, f"- {l}")
    _p(d, "3. Về phẩm chất", bold=True)
    for l in _lines(obj.get("qualities", "")) or ["(Chăm chỉ, trung thực, trách nhiệm: …)"]:
        _p(d, f"- {l}")

    _p(d, "II. THIẾT BỊ DẠY HỌC VÀ HỌC LIỆU", bold=True)
    sims = [sim_titles.get(i["templateId"], i["templateId"]) for s in body["sections"] for i in s["items"] if i["type"] == "sim"]
    equip = _lines(body.get("equipment", "")) or ["Bảng tương tác (trang bảng dựng sẵn từ kế hoạch bài dạy)" + (f"; mô phỏng: {', '.join(dict.fromkeys(sims))}" if sims else ""),
                                                  "Phiếu học tập / thiết bị của học sinh để trả lời câu hỏi nhanh và nộp bài."]
    for l in equip:
        _p(d, f"- {l}")

    _p(d, "III. TIẾN TRÌNH DẠY HỌC", bold=True)
    for n, s in enumerate(body["sections"], 1):
        _p(d, f"{n}. Hoạt động {n}: {s['title']}" + (f" ({s['minutes']} phút)" if s.get("minutes") else ""), bold=True)
        _p(d, "a) Mục tiêu: ", bold=True).add_run(s.get("objective") or "…").bold = False
        _p(d, "b) Nội dung:", bold=True)
        for l in _lines(s.get("content", "")) or _auto_content(s["items"]) or ["…"]:
            _p(d, f"- {l}")
        for it in s["items"]:
            if it["type"] == "formula":
                _formula(d, it["latex"], it.get("caption", ""))
            elif it["type"] == "problem" and it.get("latex"):
                _formula(d, it["latex"])
        _p(d, "c) Sản phẩm:", bold=True)
        prod = _lines(s.get("product", ""))
        if not prod:
            k = 0
            for it in s["items"]:
                if it["type"] == "problem":
                    k += 1
                    if it.get("answer"):
                        prod.append(f"Bài tập {k}: đáp số {it['answer']}")
                elif it["type"] == "poll" and it.get("correct") is not None:
                    prod.append(f"Câu hỏi nhanh: đáp án đúng \"{it['options'][it['correct']]}\"")
        for l in prod or ["Câu trả lời, bài làm của học sinh."]:
            _p(d, f"- {l}")
        _p(d, "d) Tổ chức thực hiện:", bold=True)
        steps = s.get("steps") or {}
        table = d.add_table(rows=1, cols=2)
        table.style = "Table Grid"
        table.alignment = WD_TABLE_ALIGNMENT.CENTER
        table.rows[0].cells[0].text, table.rows[0].cells[1].text = "Hoạt động của giáo viên và học sinh", "Sản phẩm dự kiến"
        for c in table.rows[0].cells:
            for r in c.paragraphs[0].runs:
                r.bold = True
        for key, label in STEP_LABEL:
            row = table.add_row().cells
            row[0].text = f"{label}: {steps.get(key) or '…'}"
            row[1].text = ""
        if prod:
            table.rows[-1].cells[1].text = "\n".join(prod)
        if s.get("note"):
            _p(d, f"Lưu ý khi dạy: {s['note']}", italic=True)
    buf = io.BytesIO()
    d.save(buf)
    return buf.getvalue()


# ------------------------------------------------------------------ đề kiểm tra / phiếu bài tập
def _num(x: float) -> str:
    """Điểm kiểu Việt Nam: 1; 0,25; 2,5 (không có ",0" thừa)."""
    r = round(float(x), 2)
    return str(int(r)) if r == int(r) else f"{r:g}".replace(".", ",")


TF_RULE = "Mỗi câu Đúng/Sai: đúng 1 ý 0,1 điểm; 2 ý 0,25 điểm; 3 ý 0,5 điểm; 4 ý 1 điểm."


def _qtext(q: Dict[str, Any]) -> str:
    return sheets.plain(q["text"])


def assignment_docx(body: Dict[str, Any], kind_label: str, spec: Optional[List[Dict[str, Any]]] = None, school: str = "") -> bytes:
    """Đề / phiếu theo ba phần của định dạng mới (trắc nghiệm nhiều lựa chọn, Đúng/Sai, trả lời ngắn) + tự luận; trang sau là đáp án,
    biểu điểm từng câu tự luận và bảng đặc tả (nếu có)."""
    d = _doc()
    if school:
        _p(d, school.upper(), bold=True)
    _p(d, kind_label.upper(), bold=True, center=True, size=15)
    _p(d, body["title"], bold=True, center=True)
    _p(d, f"Môn: {SUBJECT_VI.get(body['subject'], body['subject'])}", center=True, italic=True)
    _p(d, "Họ và tên: ……………………………………………   Lớp: ………   Số báo danh: ………")
    qs = body["questions"]
    parts = [("PHẦN I. Câu trắc nghiệm nhiều phương án lựa chọn. Học sinh chọn một phương án.", [q for q in qs if q["type"] == "choice"]),
             ("PHẦN II. Câu trắc nghiệm đúng sai. Trong mỗi ý a), b), c), d) học sinh chọn đúng hoặc sai.", [q for q in qs if q["type"] == "truefalse"]),
             ("PHẦN III. Câu trắc nghiệm trả lời ngắn.", [q for q in qs if q["type"] == "short"]),
             ("PHẦN IV. Tự luận.", [q for q in qs if q["type"] in ("essay", "open")])]
    for title, group in parts:
        if not group:
            continue
        _p(d, title, bold=True)
        for q in group:
            para = _p(d)
            para.add_run(f"{q['label']}. ").bold = True
            para.add_run(_qtext(q))
            if q["type"] == "choice":
                for i, o in enumerate(q.get("options") or []):
                    _p(d, f"    {chr(65 + i)}. {sheets.plain(o)}")
            elif q["type"] == "truefalse":
                for i, o in enumerate(q.get("options") or []):
                    _p(d, f"    {chr(97 + i)}) {sheets.plain(o)}")
    d.add_page_break()
    _p(d, "ĐÁP ÁN VÀ BIỂU ĐIỂM", bold=True, center=True)
    t = d.add_table(rows=1, cols=3)
    t.style = "Table Grid"
    t.rows[0].cells[0].text, t.rows[0].cells[1].text, t.rows[0].cells[2].text = "Câu", "Đáp án / hướng dẫn chấm", "Điểm"
    for q in qs:
        row = t.add_row().cells
        row[0].text = q["label"]
        if q["type"] == "choice":
            row[1].text = chr(65 + int(q["answer"]))
        elif q["type"] == "truefalse":
            row[1].text = "  ".join(f"{chr(97 + i)}) {'Đ' if c == '1' else 'S'}" for i, c in enumerate(q["answer"]))
        elif q["type"] == "open":
            row[1].text = "Giáo viên chấm theo lập luận."
        else:
            row[1].text = q.get("answer") or ""
        rubric = q.get("rubric") or []
        if rubric:
            row[1].text += "\n" + "\n".join(f"- {r['step']}: {_num(r['points'])} đ" for r in rubric)
        row[2].text = _num(q.get("points", 1))
    if any(q["type"] == "truefalse" for q in qs):
        _p(d, TF_RULE, italic=True)
    if spec:
        _p(d)
        _p(d, "BẢNG ĐẶC TẢ", bold=True, center=True)
        levels = [("nb", "Nhận biết"), ("th", "Thông hiểu"), ("vd", "Vận dụng")]
        st = d.add_table(rows=1, cols=2 + len(levels) + 1)
        st.style = "Table Grid"
        head = ["TT", "Nội dung / đơn vị kiến thức"] + [l for _, l in levels] + ["Tổng"]
        for i, h in enumerate(head):
            st.rows[0].cells[i].text = h
        for n, r in enumerate(spec, 1):
            cells = st.add_row().cells
            cells[0].text, cells[1].text = str(n), r["topic"]
            for i, (k, _) in enumerate(levels):
                c = r["levels"].get(k) or {"count": 0, "points": 0}
                cells[2 + i].text = f"{c['count']} câu ({_num(c['points'])} đ)" if c["count"] else ""
            cells[-1].text = f"{r['count']} câu ({_num(r['points'])} đ)"
    buf = io.BytesIO()
    d.save(buf)
    return buf.getvalue()
