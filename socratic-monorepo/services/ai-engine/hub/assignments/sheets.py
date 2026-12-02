"""Dựng trang ảnh cho tài nguyên soạn trên trang quản lý (không có tệp gốc): phiếu bài tập / đề và slide trình chiếu.

Bảng chiếu, điện thoại học sinh và AI đều làm việc trên ảnh trang, nên bài soạn từ kho hay từ giáo án cũng được dựng thành
ảnh như một tệp PDF tải lên: mở trên bảng thu phóng + viết đè được, giao bằng QR được. Chữ vẽ bằng PIL (phông DejaVu đi
kèm matplotlib, đủ dấu tiếng Việt), công thức LaTeX vẽ bằng mathtext của matplotlib; công thức mathtext không hiểu thì
vẽ nguyên văn bằng phông chữ đơn cách thay vì làm hỏng cả trang.
"""
from __future__ import annotations

import io
import re
import threading
from functools import lru_cache
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

from PIL import Image, ImageDraw, ImageFont

_MPL_LOCK = threading.Lock()  # pyplot/mathtext không an toàn khi nhiều luồng cùng vẽ

# phiếu A4 dọc (150 dpi) và slide 16:9
SHEET_W, SHEET_H, SHEET_M = 1240, 1754, 90
SLIDE_W, SLIDE_H = 1600, 900
INK, MUTED, RULE = (28, 25, 23), (110, 104, 96), (214, 209, 199)
SUBJECT_COLOR = {"MATH": (37, 99, 235), "PHYSICS": (234, 88, 12), "CHEMISTRY": (5, 150, 105), "BIOLOGY": (77, 124, 15)}
SUBJECT_VI = {"MATH": "Toán", "PHYSICS": "Vật lí", "CHEMISTRY": "Hóa học", "BIOLOGY": "Sinh học"}
LEVEL_VI = {"nb": "Nhận biết", "th": "Thông hiểu", "vd": "Vận dụng", "vdc": "Vận dụng cao"}


@lru_cache(maxsize=None)
def _font_path(name: str) -> str:
    import matplotlib

    return str(Path(matplotlib.get_data_path()) / "fonts" / "ttf" / name)


@lru_cache(maxsize=64)
def font(size: int, bold: bool = False, mono: bool = False) -> ImageFont.FreeTypeFont:
    name = "DejaVuSansMono.ttf" if mono else ("DejaVuSans-Bold.ttf" if bold else "DejaVuSans.ttf")
    return ImageFont.truetype(_font_path(name), size)


def wrap(text: str, f: ImageFont.FreeTypeFont, width: int) -> List[str]:
    """Ngắt dòng theo bề rộng thật của chữ; giữ xuống dòng có sẵn; từ dài hơn cả dòng bị cắt theo ký tự."""
    out: List[str] = []
    for para in (text or "").split("\n"):
        line = ""
        for word in para.split(" "):
            cand = f"{line} {word}".strip() if line else word
            if f.getlength(cand) <= width:
                line = cand
                continue
            if line:
                out.append(line)
            while f.getlength(word) > width and len(word) > 1:  # từ quá dài (chuỗi công thức): cắt cứng
                k = len(word)
                while k > 1 and f.getlength(word[:k]) > width:
                    k -= 1
                out.append(word[:k])
                word = word[k:]
            line = word
        out.append(line)
    return out


def _display_fracs(tex: str) -> str:
    """\\frac ở tầng ngoài → \\dfrac (phân số cỡ chữ thường, dễ đọc trên bảng); trong số mũ / chỉ số giữ \\frac nhỏ."""
    out, stack, i = [], [], 0
    while i < len(tex):
        if tex.startswith("\\frac", i) and not tex.startswith("\\fract", i):
            small = any(stack)
            out.append("\\frac" if small else "\\dfrac")
            i += 5
            continue
        ch = tex[i]
        if ch == "{":
            prev = "".join(out).rstrip()[-1:] if out else ""
            stack.append(prev in ("^", "_") or (stack[-1] if stack else False))
        elif ch == "}" and stack:
            stack.pop()
        out.append(ch)
        i += 1
    return "".join(out)


def normalize_tex(tex: str) -> str:
    """LaTeX kiểu KaTeX → dạng mathtext của matplotlib hiểu và trình bày đẹp."""
    # \text{...} → \mathrm với khoảng trắng giữ nguyên
    tex = re.sub(r"\\text\{([^}]*)\}", lambda m: r"\mathrm{" + m.group(1).replace(" ", r"\ ") + "}", tex)
    tex = tex.replace(r"\tfrac", r"\frac").replace(r"\dfrac", r"\frac")
    tex = re.sub(r"\\frac\s*(\d)\s*(\d)", r"\\frac{\1}{\2}", tex)  # \frac12 viết tắt
    tex = re.sub(r"\\(overline|mathcal|vec|bar|hat)\s+([A-Za-z])", r"\\\1{\2}", tex)  # \overline A → \overline{A}
    tex = re.sub(r"\\xrightarrow\{((?:[^{}]|\{[^{}]*\})*)\}", r"\ \\overset{\1}{\\longrightarrow}\ ", tex)
    tex = tex.replace(r"\quad", r"\ \ \ ")
    # phân số nằm trong số mũ quá nhỏ để đọc trên bảng: viết dạng gạch chéo (γ^{(t₂−t₁)/10})
    tex = re.sub(r"\^\{\s*\\frac\{([^{}]*)\}\{([^{}]*)\}\s*\}", r"^{(\1)/\2}", tex)
    return _display_fracs(tex)


_GREEK = {"alpha": "α", "beta": "β", "gamma": "γ", "delta": "δ", "Delta": "Δ", "varphi": "φ", "phi": "φ", "pi": "π", "omega": "ω",
          "Omega": "Ω", "lambda": "λ", "mu": "μ", "rho": "ρ", "sigma": "σ", "theta": "θ", "varepsilon": "ε", "epsilon": "ε"}
_SYM = {"cdot": "·", "times": "×", "div": ":", "le": "≤", "leq": "≤", "ge": "≥", "geq": "≥", "neq": "≠", "ne": "≠", "approx": "≈",
        "infty": "∞", "pm": "±", "to": "→", "rightarrow": "→", "Rightarrow": "⇒", "Leftrightarrow": "⇔", "in": "∈", "perp": "⊥",
        "parallel": "∥", "circ": "°", "degree": "°", "cap": "∩", "cup": "∪", "subset": "⊂", "rightleftharpoons": "⇌", "sqrt": "√",
        "sin": "sin", "cos": "cos", "tan": "tan", "log": "log", "ln": "ln", "lim": "lim", "left": "", "right": "", "mid": "|",
        "vec": "", "overrightarrow": ""}
_SUP = str.maketrans("0123456789+-=()n", "⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁼⁽⁾ⁿ")
_SUB = str.maketrans("0123456789+-=()aehijklmnoprstuvx", "₀₁₂₃₄₅₆₇₈₉₊₋₌₍₎ₐₑₕᵢⱼₖₗₘₙₒₚᵣₛₜᵤᵥₓ")


def tex_to_text(tex: str) -> str:
    """Công thức ngắn → chữ Unicode đọc được (x^2 → x², \\frac{a}{b} → (a)/(b), \\sqrt{x} → √(x)) để in giữa câu."""
    t = tex
    for _ in range(3):
        t = re.sub(r"\\[dt]?frac\{([^{}]*)\}\{([^{}]*)\}", lambda m: f"({m.group(1).strip()}/{m.group(2).strip()})", t)
        t = re.sub(r"\\sqrt\{([^{}]*)\}", lambda m: "√" + _wrap(m.group(1)), t)
        t = re.sub(r"\\(?:text|mathrm|mathbf|operatorname)\{([^{}]*)\}", r"\1", t)
    t = re.sub(r"\^\{?\\circ\}?", "°", t)
    t = re.sub(r"\^\{([^{}]*)\}|\^(\S)", lambda m: _script(m.group(1) or m.group(2), _SUP, "^"), t)
    t = re.sub(r"_\{([^{}]*)\}|_(\S)", lambda m: _script(m.group(1) or m.group(2), _SUB, "_"), t)
    t = re.sub(r"\\([A-Za-z]+)", lambda m: _GREEK.get(m.group(1)) or _SYM.get(m.group(1), m.group(1)), t)
    t = t.replace("\\,", " ").replace("\\;", " ").replace("\\ ", " ").replace("{", "").replace("}", "")
    return re.sub(r"\s+", " ", t).strip()


def _wrap(s: str) -> str:
    s = s.strip()
    return s if re.fullmatch(r"[\w.,]+", s) else f"({s})"


def _script(s: str, table, mark: str) -> str:
    """Chỉ số / số mũ: dùng ký tự Unicode nhỏ khi mọi ký tự đổi được (x², v₀, aⁿ⁻¹), ngược lại giữ dạng ^(...) / _(...)."""
    conv = s.translate(table)
    if s and all(a != b for a, b in zip(s, conv)):
        return conv
    return f"{mark}{s}" if len(s) == 1 else f"{mark}({s})"


def plain(text: str) -> str:
    """Câu có công thức xen giữa ($...$ hoặc \\(...\\)) → chữ thường đọc được trên trang ảnh."""
    text = re.sub(r"\$\$(.+?)\$\$|\$(.+?)\$|\\\((.+?)\\\)", lambda m: tex_to_text(m.group(1) or m.group(2) or m.group(3)), text or "")
    return text


def _mathtext_png(latex: str, size: int, color: Tuple[int, int, int]) -> Optional[Image.Image]:
    """Công thức → ảnh RGBA (nền trong suốt). Không vẽ được → None."""
    from matplotlib import mathtext
    from matplotlib.font_manager import FontProperties

    tex = (latex or "").strip()
    if not tex:
        return None
    tex = normalize_tex(tex)
    buf = io.BytesIO()
    try:
        with _MPL_LOCK:
            mathtext.math_to_image(f"${tex}$", buf, prop=FontProperties(size=size), dpi=100, format="png",
                                   color="#%02x%02x%02x" % color)
        im = Image.open(io.BytesIO(buf.getvalue())).convert("RGBA")
    except Exception:
        return None
    # nền trắng của ảnh → trong suốt (độ đục theo độ tối) để công thức nằm được trên mọi màu nền
    gray = im.convert("L")
    alpha = gray.point(lambda v: 255 - v)
    solid = Image.new("RGBA", im.size, color + (255,))
    solid.putalpha(alpha)
    return solid


def formula_image(latex: str, size: int, color=INK, max_w: int = 10_000) -> Image.Image:
    im = _mathtext_png(latex, size, color)
    if im is None:  # vẽ nguyên văn để giáo viên vẫn thấy và sửa được
        f = font(int(size * 1.1), mono=True)
        lines = wrap(latex, f, max_w)
        h = int(size * 1.6)
        im = Image.new("RGBA", (int(max(f.getlength(l) for l in lines)) + 4, h * len(lines)), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)
        for i, l in enumerate(lines):
            d.text((0, i * h), l, font=f, fill=color)
    if im.width > max_w:  # công thức dài: thu nhỏ cho vừa bề ngang
        k = max_w / im.width
        im = im.resize((max(1, int(im.width * k)), max(1, int(im.height * k))), Image.LANCZOS)
    return im


def to_jpeg(im: Image.Image) -> bytes:
    buf = io.BytesIO()
    im.convert("RGB").save(buf, "JPEG", quality=88, optimize=True)
    return buf.getvalue()


# ------------------------------------------------------------------ phiếu bài tập / đề
def _question_block(q: Dict[str, Any], number: int, width: int, show_level: bool) -> Image.Image:
    """Một câu thành ảnh rộng `width`: nhãn đậm, đề tự ngắt dòng, phương án A/B/C, chỗ trống để làm bài tự luận."""
    fb, ft = font(30, bold=True), font(30)
    label = q.get("label") or f"Câu {number}"
    if show_level and q.get("level") in LEVEL_VI:
        label += f" ({LEVEL_VI[q['level']]})"
    label += "."
    lab_w = int(fb.getlength(label)) + 12
    lines = wrap(plain(q.get("text", "")), ft, width - lab_w)
    lh = 44
    parts: List[Tuple[str, Any]] = [("text", ln) for ln in lines]
    if q.get("latex"):
        parts.append(("formula", formula_image(q["latex"], 30, max_w=width - lab_w)))
    if q.get("type") == "truefalse" and q.get("options"):
        for i, o in enumerate(q["options"]):  # mệnh đề a) b) c) d) với hai ô Đ / S để học sinh đánh dấu
            for k, ln in enumerate(wrap(f"{chr(97 + i)}) {plain(o)}", ft, width - lab_w - 150)):
                parts.append(("tf", (ln, k == 0)))
    if q.get("type") == "choice" and q.get("options"):
        opts = [f"{chr(65 + i)}. {plain(o)}" for i, o in enumerate(q["options"])]
        col = (width - lab_w) // 2
        if all(ft.getlength(o) < col - 20 for o in opts):  # hai cột khi phương án ngắn
            for i in range(0, len(opts), 2):
                parts.append(("pair", opts[i:i + 2]))
        else:
            for o in opts:
                parts.extend(("text", ln) for ln in wrap(o, ft, width - lab_w))
    blank = {"essay": 6, "open": 8, "short": 2}.get(q.get("type", ""), 0)
    height = sum(p[1].height + 10 if p[0] == "formula" else lh for p in parts) + blank * 46 + 18
    im = Image.new("RGB", (width, max(height, lh + 10)), "white")
    d = ImageDraw.Draw(im)
    d.text((0, 0), label, font=fb, fill=INK)
    y = 0
    for kind, val in parts:
        if kind == "text":
            d.text((lab_w, y), val, font=ft, fill=INK)
            y += lh
        elif kind == "tf":
            ln, first = val
            d.text((lab_w, y), ln, font=ft, fill=INK)
            if first:
                for j, mark in enumerate(("Đ", "S")):
                    x = width - 130 + j * 66
                    d.rectangle([x, y + 4, x + 30, y + 34], outline=INK, width=2)
                    d.text((x + 36, y + 2), mark, font=ft, fill=MUTED)
            y += lh
        elif kind == "pair":
            for i, o in enumerate(val):
                d.text((lab_w + i * ((width - lab_w) // 2), y), o, font=ft, fill=INK)
            y += lh
        else:
            im.paste(val, (lab_w, y + 4), val)
            y += val.height + 10
    for k in range(blank):  # dòng kẻ chấm để in ra cho học sinh làm vào
        yy = y + 30 + k * 46
        for x in range(lab_w, width, 14):
            d.line([(x, yy), (x + 6, yy)], fill=RULE, width=2)
    return im


def _sheet_header(title: str, subject: str, kind: str, first: bool) -> Tuple[Image.Image, int]:
    page = Image.new("RGB", (SHEET_W, SHEET_H), "white")
    d = ImageDraw.Draw(page)
    color = SUBJECT_COLOR.get(subject, INK)
    d.rectangle([0, 0, SHEET_W, 14], fill=color)
    y = SHEET_M - 30
    if first:
        tag = f"{'ĐỀ KIỂM TRA' if kind == 'exam' else 'PHIẾU BÀI TẬP'} · {SUBJECT_VI.get(subject, subject).upper()}"
        d.text((SHEET_M, y), tag, font=font(22, bold=True), fill=color)
        y += 40
        for ln in wrap(title, font(40, bold=True), SHEET_W - 2 * SHEET_M):
            d.text((SHEET_M, y), ln, font=font(40, bold=True), fill=INK)
            y += 54
        d.text((SHEET_M, y + 6), "Họ và tên: ..............................................   Lớp: ............", font=font(26), fill=MUTED)
        y += 60
        d.line([(SHEET_M, y), (SHEET_W - SHEET_M, y)], fill=RULE, width=2)
        y += 26
    else:
        d.text((SHEET_M, y), title, font=font(22), fill=MUTED)
        y += 50
    return page, y


def render_questions(title: str, subject: str, kind: str, questions: List[Dict[str, Any]], show_level: bool = False
                     ) -> Tuple[List[bytes], Dict[str, Tuple[int, List[float]]]]:
    """Câu hỏi → các trang JPEG A4 + vị trí từng câu {id: (trang, [x, y, w, h] tỉ lệ 0–1)} để bảng khoanh câu."""
    width = SHEET_W - 2 * SHEET_M
    pages: List[Image.Image] = []
    where: Dict[str, Tuple[int, List[float]]] = {}
    page, y = _sheet_header(title, subject, kind, True)
    for n, q in enumerate(questions, 1):
        block = _question_block(q, n, width, show_level)
        if y + block.height > SHEET_H - SHEET_M and y > SHEET_M + 60:
            pages.append(page)
            page, y = _sheet_header(title, subject, kind, False)
        if block.height > SHEET_H - SHEET_M - y:  # câu dài hơn cả trang: cắt bớt phần chỗ trống
            block = block.crop((0, 0, width, SHEET_H - SHEET_M - y))
        page.paste(block, (SHEET_M, y))
        where[q["id"]] = (len(pages), [round(v, 4) for v in (SHEET_M / SHEET_W, max(0, y - 10) / SHEET_H, width / SHEET_W, (block.height + 20) / SHEET_H)])
        y += block.height + 28
    pages.append(page)
    for i, p in enumerate(pages):
        d = ImageDraw.Draw(p)
        foot = f"Trang {i + 1}/{len(pages)}"
        d.text((SHEET_W - SHEET_M - font(20).getlength(foot), SHEET_H - 60), foot, font=font(20), fill=MUTED)
    return [to_jpeg(p) for p in pages], where


# ------------------------------------------------------------------ slide 16:9
def render_slide(slide: Dict[str, Any], subject: str, number: int, total: int, deck_title: str) -> bytes:
    """Một slide: {kind: title|content|formula|problem|poll|end, title, subtitle?, bullets?, formulas?, text?, options?, notes?}."""
    color = SUBJECT_COLOR.get(subject, INK)
    im = Image.new("RGB", (SLIDE_W, SLIDE_H), (251, 250, 247))
    d = ImageDraw.Draw(im)
    kind = slide.get("kind", "content")
    M = 90
    if kind in ("title", "end"):
        d.rectangle([0, 0, SLIDE_W, SLIDE_H], fill=color)
        d.rectangle([0, SLIDE_H - 18, SLIDE_W, SLIDE_H], fill=(255, 255, 255))
        y = 250 if kind == "title" else 330
        tag = slide.get("tag") or SUBJECT_VI.get(subject, "")
        if tag:
            d.text((M, y - 60), tag.upper(), font=font(30, bold=True), fill=(255, 255, 255))
        for ln in wrap(plain(slide.get("title", "")), font(76, bold=True), SLIDE_W - 2 * M)[:3]:
            d.text((M, y), ln, font=font(76, bold=True), fill=(255, 255, 255))
            y += 96
        for ln in wrap(plain(slide.get("subtitle", "")), font(34), SLIDE_W - 2 * M)[:3]:
            d.text((M, y + 20), ln, font=font(34), fill=(240, 240, 240))
            y += 48
        return to_jpeg(im)
    d.rectangle([0, 0, 18, SLIDE_H], fill=color)
    y = 60
    title_font = font(54, bold=True)
    for ln in wrap(plain(slide.get("title", "")), title_font, SLIDE_W - 2 * M)[:2]:
        d.text((M, y), ln, font=title_font, fill=INK)
        y += 70
    if slide.get("subtitle"):
        for ln in wrap(plain(slide["subtitle"]), font(30), SLIDE_W - 2 * M)[:2]:
            d.text((M, y), ln, font=font(30), fill=color)
            y += 42
    y += 24
    bottom = SLIDE_H - 80
    body = font(36)
    if kind == "problem" and slide.get("text"):
        for ln in wrap(plain(slide["text"]), font(40), SLIDE_W - 2 * M):
            if y > bottom - 50:
                break
            d.text((M, y), ln, font=font(40), fill=INK)
            y += 56
        y += 10
    if kind == "poll":
        q = plain(slide.get("text", ""))
        for ln in wrap(q, font(40, bold=True), SLIDE_W - 2 * M):
            d.text((M, y), ln, font=font(40, bold=True), fill=INK)
            y += 56
        y += 16
        for i, o in enumerate(slide.get("options") or []):
            if y > bottom - 60:
                break
            d.rounded_rectangle([M, y, SLIDE_W - M, y + 72], radius=14, outline=color, width=3, fill=(255, 255, 255))
            d.text((M + 24, y + 16), f"{chr(65 + i)}", font=font(36, bold=True), fill=color)
            d.text((M + 80, y + 18), wrap(plain(o), body, SLIDE_W - 2 * M - 110)[0], font=body, fill=INK)
            y += 90
    for b in slide.get("bullets") or []:
        lines = wrap(plain(b), body, SLIDE_W - 2 * M - 50)
        if y + 50 * len(lines) > bottom:
            break
        d.ellipse([M + 4, y + 16, M + 18, y + 30], fill=color)
        for ln in lines:
            d.text((M + 44, y), ln, font=body, fill=INK)
            y += 50
        y += 12
    for f in slide.get("formulas") or []:
        latex = f.get("latex", "") if isinstance(f, dict) else str(f)
        img = formula_image(latex, 44, max_w=SLIDE_W - 2 * M - 40)
        if y + img.height > bottom:
            break
        im.paste(img, ((SLIDE_W - img.width) // 2, y + 6), img)
        y += img.height + 16
        cap = f.get("caption") if isinstance(f, dict) else None
        if cap:
            d.text(((SLIDE_W - font(26).getlength(cap)) // 2, y), cap, font=font(26), fill=MUTED)
            y += 44
    if kind == "problem":  # chừa chỗ trống để giáo viên viết lời giải lên bảng
        d.rounded_rectangle([M, min(y + 10, bottom - 40), SLIDE_W - M, bottom], radius=16, outline=RULE, width=2)
    foot = f"{deck_title}  ·  {number}/{total}"
    d.text((M, SLIDE_H - 50), foot, font=font(20), fill=MUTED)
    return to_jpeg(im)


def render_deck(slides: List[Dict[str, Any]], subject: str, deck_title: str) -> List[bytes]:
    return [render_slide(s, subject, i + 1, len(slides), deck_title) for i, s in enumerate(slides)]
