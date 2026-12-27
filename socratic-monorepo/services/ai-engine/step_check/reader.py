"""Đọc bài làm viết tay (LaTeX hoặc chữ thường) thành các mệnh đề mà máy kiểm được: tách ý a, b, c; tách mệnh đề trong dòng; số thập phân dấu phẩy; đơn vị.

Nguyên tắc: không đọc được thì trả None, nơi gọi coi là "máy chưa kiểm được" chứ không báo sai.
"""
from __future__ import annotations

import re
import unicodedata
from dataclasses import dataclass, field
from typing import Any, Dict, List, Optional, Tuple

import sympy as sp
from sympy.parsing.sympy_parser import convert_xor, factorial_notation, implicit_multiplication_application, parse_expr, rationalize, standard_transformations

from formula_check import symbols_to_plain

# ------------------------------------------------------------------ tách ý
_PART = re.compile(r"^\s*(?:(?:câu|bài|ý|phần)\s*(\d{1,2}\s*[a-hA-H]?|[a-hA-H])\s*[.:)]?|([a-hđ])\s*[).]|(\d{1,2})\s*[)])\s*(?=\S|$)", re.I)
_ANSWER = re.compile(r"^\s*(?:bài\s*làm|lời\s*giải|bài\s*giải|giải)\s*[:.]?\s*$", re.I)


def plain_words(tex: str) -> str:
    """Bỏ vỏ \\text{…} để so chữ."""
    return re.sub(r"\s+", " ", re.sub(r"\\(?:text|mathrm|textbf|mathbf)\s*\{([^{}]*)\}", r" \1 ", tex or "").replace("\\ ", " ")).strip()


def part_label(tex: str) -> Tuple[Optional[str], str]:
    """("a", phần còn lại của dòng) khi dòng mở đầu một ý; (None, dòng) nếu không."""
    s = plain_words(tex)
    m = _PART.match(s)
    if not m:
        return None, tex
    if m.group(2) and re.match(r"\s*=", s[m.end():]):
        return None, tex
    label = (m.group(1) or m.group(2) or m.group(3)).replace(" ", "").lower()
    # cắt trên chuỗi gốc để giữ nguyên \text{} của phần sau
    raw = re.sub(r"^\s*\\(?:text|mathrm|textbf|mathbf)\s*\{", "", tex) if re.match(r"\s*\\(?:text|mathrm|textbf|mathbf)", tex) else tex
    m2 = _PART.match(raw)
    if not m2:
        return label, s[m.end():]
    rest = raw[m2.end():]
    if raw is not tex:  # đã bỏ "\text{" thì bỏ luôn dấu đóng của nó
        depth = 0
        for i, ch in enumerate(rest):
            depth += ch == "{"
            if ch == "}":
                if depth == 0:
                    return label, "\\text{" + rest[:i] + "}" + rest[i + 1:]
                depth -= 1
    return label, rest


def split_parts(lines: List[str]) -> Tuple[List[Dict[str, Any]], List[str], int]:
    """([{label, from, to}], dòng đã bỏ nhãn, số dòng đề chép ở trên chữ "Giải"). Không có nhãn thì cả bài là một ý (label rỗng)."""
    start = 0
    for i, s in enumerate(lines):
        if _ANSWER.match(plain_words(s)) and i + 1 < len(lines):
            start = i + 1
            break
    body = list(lines)
    parts: List[Dict[str, Any]] = []
    for i in range(start, len(lines)):
        label, rest = part_label(lines[i])
        if label is not None:
            parts.append({"label": label, "from": i, "to": i})
            body[i] = rest
        elif not parts:
            parts.append({"label": "", "from": i, "to": i})
        parts[-1]["to"] = i
    # chỉ có một nhãn ở giữa bài ("1) …" lẻ loi) vẫn tính là ý; dòng trước nhãn đầu tiên là phần chung
    return parts, body, start


# ------------------------------------------------------------------ đơn vị: (hệ số SI, thứ nguyên kg, m, s, A, K, mol)
Dim = Tuple[int, int, int, int, int, int]
NODIM: Dim = (0, 0, 0, 0, 0, 0)
_D = lambda kg=0, m=0, s=0, a=0, k=0, mol=0: (kg, m, s, a, k, mol)
_BASE: Dict[str, Tuple[float, Dim]] = {
    "m": (1, _D(m=1)), "s": (1, _D(s=1)), "g": (1e-3, _D(kg=1)), "A": (1, _D(a=1)), "K": (1, _D(k=1)), "mol": (1, _D(mol=1)),
    "N": (1, _D(1, 1, -2)), "J": (1, _D(1, 2, -2)), "W": (1, _D(1, 2, -3)), "Pa": (1, _D(1, -1, -2)), "Hz": (1, _D(s=-1)),
    "V": (1, _D(1, 2, -3, -1)), "Ω": (1, _D(1, 2, -3, -2)), "C": (1, _D(s=1, a=1)), "T": (1, _D(1, 0, -2, -1)), "F": (1, _D(-1, -2, 4, 2)),
    "H": (1, _D(1, 2, -2, -2)), "Wb": (1, _D(1, 2, -2, -1)), "eV": (1.6e-19, _D(1, 2, -2)), "L": (1e-3, _D(m=3)), "l": (1e-3, _D(m=3)),
}
_PREFIX = {"k": 1e3, "M": 1e6, "G": 1e9, "c": 1e-2, "d": 1e-1, "m": 1e-3, "µ": 1e-6, "μ": 1e-6, "n": 1e-9, "p": 1e-12}
UNITS: Dict[str, Tuple[float, Dim]] = dict(_BASE)
for _u in ("m", "s", "g", "A", "N", "J", "W", "Pa", "Hz", "V", "Ω", "C", "T", "F", "H", "eV", "L", "l", "mol"):
    for _p, _f in _PREFIX.items():
        if _p in "cd" and _u not in ("m", "L", "l"):
            continue
        UNITS.setdefault(_p + _u, (_BASE[_u][0] * _f, _BASE[_u][1]))
UNITS.update({
    "h": (3600, _D(s=1)), "giờ": (3600, _D(s=1)), "min": (60, _D(s=1)), "phút": (60, _D(s=1)), "giây": (1, _D(s=1)), "ngày": (86400, _D(s=1)), "năm": (31557600, _D(s=1)),
    "atm": (101325, _D(1, -1, -2)), "bar": (1e5, _D(1, -1, -2)), "mmHg": (133.322, _D(1, -1, -2)), "cal": (4.184, _D(1, 2, -2)), "kcal": (4184, _D(1, 2, -2)),
    "kWh": (3.6e6, _D(1, 2, -2)), "gam": (1e-3, _D(kg=1)), "lít": (1e-3, _D(m=3)), "tấn": (1e3, _D(kg=1)), "M": (1e3, _D(m=-3, mol=1)), "rad": (1, NODIM), "ohm": (1, UNITS["Ω"][1]),
    "%": (0.01, NODIM), "mét": (1, _D(m=1)), "vòng": (1, NODIM), "Å": (1e-10, _D(m=1)), "u": (1.66e-27, _D(kg=1)), "MeV": (1.6e-13, _D(1, 2, -2)), "Hz": (1, _D(s=-1)),
})
# hóa học tính theo lít và gam: hệ số quy về L, g, mol
_CHEM_SCALE = lambda f, d: f * (1000 ** d[0]) * (1000 ** (d[1] / 3) if d[1] % 3 == 0 else 1)


def parse_unit(text: str, chem: bool = False) -> Optional[Tuple[float, Dim]]:
    t = re.sub(r"\s*\^\s*[({]?\s*(-?\d+)\s*[)}]?", r"^\1", text.strip().replace("·", ".").replace("*", ".").replace("²", "^2").replace("³", "^3"))
    t = re.sub(r"\s*([./])\s*", r"\1", t)
    if not t:
        return None
    factor, dim = 1.0, [0] * 6
    sign = 1
    for tok in re.findall(r"[./ ]|[^./ ]+", t):
        if tok in ". ":
            continue  # "J/kg.K": sau dấu gạch chéo mọi đơn vị đều ở mẫu
        if tok == "/":
            sign = -1
            continue
        m = re.fullmatch(r"([^\d^-]+)(?:\^?(-?\d+))?", tok)
        if not m or m.group(1) not in UNITS:
            return None
        f, d = UNITS[m.group(1)]
        e = sign * int(m.group(2) or 1)
        if abs(e) > 6:
            return None
        factor *= f ** e
        dim = [x + e * y for x, y in zip(dim, d)]
    out: Dim = tuple(dim)  # type: ignore[assignment]
    return (_CHEM_SCALE(factor, out) if chem else factor), out


# ------------------------------------------------------------------ LaTeX → chuỗi tính được
_GREEK = {"\\alpha": "alpha", "\\beta": "beta", "\\gamma": "gamma", "\\omega": "omega", "\\pi": "pi", "\\theta": "theta", "\\lambda": "lamda", "\\mu": "mu", "\\rho": "rho", "\\varphi": "phi", "\\phi": "phi",
          "\\varepsilon": "epsilon", "\\epsilon": "epsilon", "\\eta": "eta", "\\Phi": "Phi", "\\Delta": "Δ", "\\Omega": "Ω", "\\tau": "tau", "\\sigma": "sigma", "\\ell": "l", "\\infty": "oo",
          "α": "alpha", "β": "beta", "γ": "gamma", "ω": "omega", "π": "pi", "θ": "theta", "λ": "lamda", "ρ": "rho", "φ": "phi", "ε": "epsilon", "η": "eta", "Φ": "Phi", "τ": "tau", "σ": "sigma", "ℓ": "l", "∞": "oo", "µ": "mu", "μ": "mu"}
_FUNCS = ("arcsin", "arccos", "arctan", "sin", "cos", "tan", "cot", "ln", "lg", "log", "exp")


def _group(s: str, i: int, one: bool = False) -> Tuple[str, int]:
    """Nội dung sau vị trí i: {…} hoặc một kí tự. Trả (nội dung, vị trí kế)."""
    while i < len(s) and s[i] == " ":
        i += 1
    if i < len(s) and s[i] in "{([":
        close = {"{": "}", "(": ")", "[": "]"}[s[i]]
        depth, j = 0, i
        while j < len(s):
            depth += (s[j] == s[i]) - (s[j] == close)
            if depth == 0:
                return s[i + 1:j], j + 1
            j += 1
        return s[i + 1:], len(s)
    m = re.match(r"\\[A-Za-z]+|." if one else r"\\[A-Za-z]+|\d+(?:\.\d+)?|.", s[i:]) if i < len(s) else None
    return (m.group(0), i + m.end()) if m else ("", i)


def _expand(s: str) -> str:
    """\\frac, \\dfrac, \\sqrt[n]{}, |…|, C_n^k, \\log_a b lồng nhau."""
    out, i = "", 0
    while i < len(s):
        m = re.match(r"\\[dt]?frac", s[i:])
        if m:
            a, j = _group(s, i + m.end(), True)
            b, j = _group(s, j, True)
            out += f"(({_expand(a)})/({_expand(b)}))"
            i = j
            continue
        if s.startswith("\\sqrt", i) or s[i] == "√" or s[i] == "∛":
            j = i + (5 if s[i] == "\\" else 1)
            n = "3" if s[i] == "∛" else "2"
            if j < len(s) and s[j] == "[":
                n, j = _group(s, j)
            a, j = _group(s, j)
            inner = _expand(a)
            out += f"sqrt({inner})" if n.strip() == "2" else f"root({inner},{n})"
            i = j
            continue
        m = re.match(r"\\log\s*_\s*", s[i:]) or re.match(r"log\s*_\s*", s[i:])
        if m:
            base, j = _group(s, i + m.end())
            while j < len(s) and s[j] == " ":
                j += 1
            if j < len(s) and s[j] in "({[":
                a, j = _group(s, j)
            else:
                m3 = re.match(r"[\w\\.^]+", s[j:])
                a, j = (m3.group(0), j + m3.end()) if m3 else ("", j)
            out += f"log({_expand(a)},{_expand(base)})"
            i = j
            continue
        m = re.match(r"([CA])\s*([_^])\s*", s[i:])
        if m and (i == 0 or not s[i - 1].isalnum()):
            a, j = _group(s, i + m.end())
            m2 = re.match(r"\s*([_^])\s*", s[j:])
            if m2 and m2.group(1) != m.group(2):
                b, j2 = _group(s, j + m2.end())
                n, k = (a, b) if m.group(2) == "_" else (b, a)
                if re.fullmatch(r"[\dnk+\-() ]+", n) and re.fullmatch(r"[\dnk+\-() ]+", k):
                    out += f"{'binomial' if m.group(1) == 'C' else 'ff'}({n},{k})"
                    i = j2
                    continue
        out += s[i]
        i += 1
    return out


def clean(tex: str) -> str:
    """Dạng gọn, còn chữ và đơn vị; chữ trong \\text{} được đánh dấu bằng ¦ để biết chắc là chữ."""
    s = (tex or "").replace("\\\\", " ; ").replace("\\Omega", "Ω")
    s = re.sub(r"(?<=\d)((?:\\[ ,;]|\s)*)(?:\\mu|μ)\s*(?=(?:\\(?:text|mathrm)\{)?[mCFAsgHTVW]\}?\s*(?:$|[;,)]))", r"\1 µ", s)
    s = re.sub(r"(?<=\d)\.(?=\d)", "˙", s)  # dấu chấm giữa hai số: thập phân, dấu nhân hay dấu ngăn hàng nghìn thì xét sau
    s = re.sub(r"(\^\s*[+-]?\d)˙(?=\d)|˙(?=10\s*\^)", lambda m: (m.group(1) or "") + "*", s)  # 3,6.10^6 và 10^3.2: chắc chắn là dấu nhân
    s = re.sub(r"\\(?:begin|end)\s*\{[^{}]*\}", " ", s).replace("\\{", "⟨").replace("\\}", "⟩")
    s = re.sub(r"_\s*\{?\s*\\(?:text|mathrm)\s*\{([^{}]*)\}\s*\}?", lambda m: "_{" + m.group(1).strip() + "}", s)
    s = re.sub(r"_\s*(\{[^{}]*\}|[đĐ])", lambda m: "_{" + unicodedata.normalize("NFKD", m.group(1).strip("{}").replace("đ", "d").replace("Đ", "D")).encode("ascii", "ignore").decode() + "}" if _VIET.search(m.group(1)) else m.group(0), s)
    s = re.sub(r"\\(?:vec|overrightarrow|overline|bar|hat|widehat|tilde|boldsymbol|mathbf)\s*\{([^{}]*)\}", r"\1", s)
    s = re.sub(r"\\vec\s*", "", s)
    for _ in range(2):
        s = re.sub(r"\\(?:text|mathrm|textbf|mathit|operatorname|mathbb)\s*\{([^{}]*)\}", lambda m: f" ¦{m.group(1).strip()} " if m.group(1).strip() else " ", s)
    s = re.sub(r"\\(?:left|right|displaystyle|big|Big|bigg|Bigg|limits|dots|ldots|cdots)(?![A-Za-z])", "", s)
    s = re.sub(r"\\(?:quad|qquad|,|;|:|!| )", " ", s).replace("~", " ")
    s = symbols_to_plain(s)
    s = re.sub(r"\^\s*\{?\s*\\?(?:circ|°)\s*\}?", "°", s).replace("\\degree", "°")
    s = s.replace("{,}", ",").replace("−", "-").replace("–", "-").replace("⋅", "*").replace("·", "*").replace("\\cdot", "*").replace("\\times", "×").replace("\\div", "/").replace("÷", "/")
    s = re.sub(r"\\(?:Leftrightarrow|iff)(?![A-Za-z])|<=>|⇔", " ⇔ ", s)
    s = re.sub(r"\\(?:Rightarrow|implies|Longrightarrow)(?![A-Za-z])|=>|⇒", " ⇒ ", s)
    s = re.sub(r"\\(?:rightarrow|to|longrightarrow)(?![A-Za-z])|->|⟶", " → ", s)
    s = re.sub(r"\\(?:rightleftharpoons|leftrightarrow)(?![A-Za-z])|<->", " ⇌ ", s)
    s = re.sub(r"\\(?:leqslant|leq|le)(?![A-Za-z])|<=", "≤", s)
    s = re.sub(r"\\(?:geqslant|geq|ge)(?![A-Za-z])|>=", "≥", s)
    s = re.sub(r"\\(?:neq|ne)(?![A-Za-z])", "≠", s)
    s = re.sub(r"\\(?:approx|simeq)(?![A-Za-z])", "≈", s)
    s = re.sub(r"\\pm(?![A-Za-z])", "±", s)
    s = re.sub(r"\\in(?![A-Za-z])", "∈", s)
    s = re.sub(r"\\cup(?![A-Za-z])", "∪", s)
    s = re.sub(r"\\(?:emptyset|varnothing)(?![A-Za-z])", "∅", s)
    s = re.sub(r"\\(?:uparrow|downarrow)(?![A-Za-z])|[↑↓]", " ", s)
    s = re.sub(r"\\(?:lt)(?![A-Za-z])", "<", s)
    s = re.sub(r"\\(?:gt)(?![A-Za-z])", ">", s)
    s = re.sub(r"\\%", "%", s)
    s = re.sub(r"(?<=\d),(?=\d)", ".", s)  # dấu phẩy thập phân
    s = re.sub(r"(?<=\d) (?=\d{3}\b)(?!\d{4})", "", s)  # 12 000 → 12000
    return re.sub(r"\s+", " ", s).strip()


_LEAD = re.compile(r"^\s*¦?(?:ta\s*có|vậy|suy\s*ra|do\s*đó|nên|khi\s*đó|mà|và|với|đặt|gọi|thay\s*số|áp\s*dụng|theo\s*đề|theo\s*bài\s*ra|đáp\s*số|đáp\s*án|kết\s*luận|đs|hay|tức\s*là|có|đk|điều\s*kiện|đkxđ|xét)\b\s*[:,]?\s*", re.I)
_SPLIT_THEN = re.compile(r"⇔|⇒|¦?\b(?:suy ra|do đó|vậy|nên|khi đó)\b", re.I)
_SPLIT_LIST = re.compile(r"¦?\b(?:hoặc|hay|và|với)\b|[;∨]|,(?=\s|$)|¦?\btại\b", re.I)
_VIET = re.compile(r"[à-ỹđÀ-ỸĐ]")
_WORDS = re.compile(r"^(?:¦?(?!(?:" + "|".join(_FUNCS) + r"|sqrt|binomial|lim|pH|ff|root)\b)[A-Za-zÀ-ỹđĐ]{2,}[,.]?\s+)+(?=[A-Za-zΔ\\(|\d√Σ])")


def _split(s: str, rx: "re.Pattern[str]") -> List[str]:
    """Tách theo rx nhưng không tách bên trong ngoặc."""
    depth, spans = 0, []
    inside = [False] * (len(s) + 1)
    for i, ch in enumerate(s):
        if ch in ")]}⟩" and depth:
            depth -= 1
        inside[i] = depth > 0
        depth += ch in "([{⟨"
    last = 0
    for m in rx.finditer(s):
        if inside[m.start()]:
            continue
        spans.append(s[last:m.start()])
        last = m.end()
    spans.append(s[last:])
    return [x.strip() for x in spans if x.strip()]


@dataclass
class Side:
    text: str
    expr: Any = None
    unit: Optional[Tuple[float, Dim]] = None
    unit_text: str = ""
    alts: List[Any] = field(default_factory=list)  # cách đọc khác của dấu chấm: 2.5 = 2·5, 20.000 = 20000


@dataclass
class Clause:
    text: str
    ops: List[str] = field(default_factory=list)
    sides: List[Side] = field(default_factory=list)


def strip_words(s: str) -> str:
    for _ in range(3):
        n = _LEAD.sub("", s, count=1)
        if n == s:
            break
        s = n
    if ":" in s:  # "Gia tốc của vật: a = 5" — phần chữ trước dấu hai chấm
        head, tail = s.rsplit(":", 1)
        if tail.strip() and re.search(r"[^\W\d_]{2,}", head) and not re.search(r"[=<>≤≥≈]", head):
            s = tail.strip()
    if re.search(r"[=<>≤≥≈]", s):
        s = _WORDS.sub("", s.strip(), count=1)
    return s.strip(" .,¦")


_SAFE = re.compile(r"^[0-9A-Za-z_\s+\-*/().,!]*$")
_SPECIAL = {"binomial": sp.binomial, "ff": sp.ff, "factorial": sp.factorial, "factorial2": sp.factorial2, "root": lambda a, n: sp.sign(a) * sp.root(sp.Abs(a), n) if getattr(a, "is_number", False) and int(n) % 2 else sp.root(a, n)}


def _namespace() -> Dict[str, Any]:
    ln = sp.log
    return {"Symbol": sp.Symbol, "Integer": sp.Integer, "Float": sp.Float, "Rational": sp.Rational, "sin": sp.sin, "cos": sp.cos, "tan": sp.tan, "cot": sp.cot, "sqrt": sp.sqrt, "ln": ln,
            "lg": lambda x: ln(x) / ln(10), "log": lambda x, b=10: ln(x) / ln(b), "exp": sp.exp, "arcsin": sp.asin, "arccos": sp.acos, "arctan": sp.atan, "pi": sp.pi, "Abs": sp.Abs, "oo": sp.oo,
            "f_at": sp.Function("f_at"), "g_at": sp.Function("g_at"), "y_at": sp.Function("y_at"), **_SPECIAL}


_NS = _namespace()
_TR = standard_transformations + (factorial_notation, implicit_multiplication_application, convert_xor, rationalize)


def to_code(text: str, subject: str) -> str:
    s = re.sub(r"\[\s*([A-Z][A-Za-z0-9]*)\s*\^\s*[({]?\s*\d*[+-]\s*[)}]?\s*\]", r" conc_\1 ", text)  # [H+]
    s = re.sub(r"\bp(O?H)\b", r" p_\1 ", s)
    s = re.sub(r"([fgy])\s*(''|′′|\")\s*(?:\(\s*x\s*\))?", r" \1_second ", s)
    s = re.sub(r"([fgy])\s*(?:'|′|\^\s*\{?\\prime\}?)\s*(?:\(\s*x\s*\))?", r" \1_prime ", s)
    s = re.sub(r"Δ\s*(?:'|′)", " Δp ", s)
    s = re.sub(r"\b([fg])\s*\(\s*x\s*\)", r" \1_fn ", s)
    s = re.sub(r"\b([fgy])\s*\(\s*(-?[\d./]+)\s*\)", r" \1_at(\2) ", s)
    s = _expand(s)
    for a, b in _GREEK.items():
        s = s.replace(a, f" {b} ")
    s = re.sub(r"Δ\s*([A-Za-z])", r"D_\1", s).replace("Δ", " Delta_ ")  # Δt là một đại lượng
    s = re.sub(r"\\(" + "|".join(_FUNCS) + r")", r" \1 ", s)
    s = re.sub(r"(\d+(?:\.\d+)?|\))\s*°(?!\s*C)", r"(\1*pi/180)", s)
    s = re.sub(r"\|([^|]+)\|", r"Abs(\1)", s)
    if subject.startswith("CHEM") or re.search(r"pH\b", s):
        s = re.sub(r"\[\s*([^\[\]]+)\s*\]", r"(\1)", s)
    # chỉ số dưới: x_{1}, F_{ms}, W_{đ} → một tên
    s = re.sub(r"_\s*\{\s*([^{}]*)\s*\}", lambda m: "_" + (re.sub(r"[^0-9A-Za-z]", "", m.group(1).replace("đ", "d").replace("/", "o")) or "0"), s)
    s = re.sub(r"\bk\s*(\d+)\s*pi", r"k*\1*pi", s)
    s = re.sub(r"\b([A-Za-z])(\d+)\b(?!\s*\()", r"\1_\2", s) if not subject.startswith("CHEM") else s
    s = s.replace("đ", "d")
    if subject.startswith("MATH") or not subject:
        s = re.sub(r"\b([A-Z])([A-Z])\b(?!\s*\()", lambda m: "seg_" + "".join(sorted(m.group(0))), s)
    s = re.sub(r"\^\s*\{", "**(", s).replace("^", "**").replace("{", "(").replace("}", ")").replace("[", "(").replace("]", ")")
    s = re.sub(r"(?<=[\w)])\s*(?::)\s*(?=[\w(])", "/", s)
    s = s.replace("×", "*").replace("¦", " ")
    s = re.sub(r"(?<![A-Za-z_])(as|is|in|if|or|for|not|and|def|del|try)(?![A-Za-z_])", lambda m: " ".join(m.group(1)), s)  # 2as là 2·a·s chứ không phải từ khóa của Python
    s = re.sub(r"(?<=\))\s*\.\s*(?=[(A-Za-z\d])|(?<=[A-Za-z])\s*\.\s*(?=[(A-Za-z\d])|(?<=\d)\s*\.\s*(?=[(A-Za-z])", "*", s)  # dấu chấm nhân
    s = re.sub(r"(?<![\w])(\d*)([A-Za-z_]\w*)\s*\(", lambda m: m.group(0) if m.group(2) in _NS else f"{m.group(1)}{m.group(2)}*(", s)  # x(x-3) là phép nhân, không phải hàm x
    return re.sub(r"\s+", " ", s).strip()


_INT = re.compile(r"(?:\\int|∫)\s*(?:_\s*(\{[^{}]*\}|-?\w)\s*\^\s*(\{[^{}]*\}|-?\w))?(.+?)\bd\s*([a-z])\b")
_BAR = re.compile(r"^(.*?)\|?\s*_\s*(\{[^{}]*\}|-?\w)\s*\^\s*(\{[^{}]*\}|-?\w)\s*$")
_LIM = re.compile(r"^\s*\\?lim\s*_?\s*\{?\s*([a-z])\s*→\s*([^{}\s]+(?:\s*[+-]\s*\w+)?)\s*\}?(.+)$")


def _calculus(text: str, subject: str) -> Any:
    """Tích phân, nguyên hàm, thay cận, giới hạn. Không phải các dạng đó thì trả NotImplemented."""
    t = text.replace("¦", " ").strip(" .")
    m = _LIM.match(t)
    if m:
        x, at, body = sp.Symbol(m.group(1)), parse(m.group(2), subject), parse(m.group(3), subject)
        return None if at is None or body is None else sp.limit(body, x, at)
    if _INT.search(t):
        found = {}

        def swap(m: "re.Match[str]") -> str:
            x, body = sp.Symbol(m.group(4)), parse(re.sub(r"\*\s*$", "", m.group(3).strip()), subject)
            if body is None:
                raise ValueError
            if m.group(1):
                lo, hi = parse(m.group(1).strip("{}"), subject), parse(m.group(2).strip("{}"), subject)
                v = sp.integrate(body, (x, lo, hi))
                if v.has(sp.Integral):
                    v = v.evalf()
            else:
                v = sp.Function("antideriv")(body, x)
            found[f"calc_{len(found)}"] = v
            return f"(calc_{len(found) - 1})"

        try:
            rest = parse(_INT.sub(swap, t), subject)
        except (ValueError, TypeError):
            return None
        return None if rest is None else rest.subs({sp.Symbol(k): v for k, v in found.items()})
    m = _BAR.match(t)
    if m and re.search(r"\|\s*_|[)\]]\s*_", t) and "log" not in t:
        body = parse(re.sub(r"^\s*[(\[]|[)\]]\s*$", "", m.group(1)) if re.match(r"^\s*[(\[].*[)\]]\s*$", m.group(1)) else m.group(1), subject)
        lo, hi = parse(m.group(2).strip("{}"), subject), parse(m.group(3).strip("{}"), subject)
        if None in (body, lo, hi) or len(body.free_symbols) != 1:
            return None
        x = next(iter(body.free_symbols))
        return body.subs(x, hi) - body.subs(x, lo)
    return NotImplemented


def parse(text: str, subject: str = "") -> Any:
    """Biểu thức SymPy hoặc None. Chặn mọi thứ không phải phép toán trước khi đưa cho bộ phân tích của SymPy (nó dùng eval)."""
    special = _calculus(text, subject) if re.search(r"int|∫|lim|_", text) else NotImplemented
    if special is not NotImplemented:
        return special
    code = to_code(text, subject)
    if not code or len(code) > 320 or "__" in code or not _SAFE.match(code) or re.search(r"\.\s*[A-Za-z_]", code):
        return None
    if re.search(r"\*\*\s*\(?\s*-?\d{4,}|\*\*\s*\(?-?\d+\)?\s*\*\*|\d{4,}\s*!", code):
        return None  # lũy thừa khổng lồ làm treo máy
    try:
        e = parse_expr(code, local_dict={}, global_dict=dict(_NS), transformations=_TR, evaluate=True)
    except Exception:
        return None
    if not isinstance(e, sp.Expr) or e.has(sp.zoo, sp.nan):
        return None
    return e


def read_side(text: str, subject: str) -> Side:
    text = re.sub(r"(?<=[)}])\s*˙", "*", text)  # \frac12.6: chấm sau phân số, sau ngoặc là dấu nhân
    many = re.search(r"\d˙\d+˙\d", text) is not None and not re.search(r"\d{1,3}(?:˙\d{3}){2}", text)
    side = _read_side(text.replace("˙", "*" if many else "."), subject)
    if "˙" in text and not many:
        ways = [text.replace("˙", "*"), re.sub(r"˙(?=\d{3}(?!\d))", "", text).replace("˙", ".")]
        side.alts = [e for e in (_read_side(w, subject).expr for w in ways) if e is not None and e != side.expr]
    return side


def _read_side(text: str, subject: str) -> Side:
    chem = subject.startswith("CHEM")
    t = text.strip().rstrip(".")
    t = re.sub(r"\(\s*¦?\s*([^()\d][^()]*)\s*\)\s*$", lambda m: f" ¦{m.group(1)}" if parse_unit(re.sub(r"\s*¦\s*", "", m.group(1)), chem) else m.group(0), t)  # 5 (m/s)
    if re.search(r"\d\s*¦?\s*°\s*C\b", t):
        t = re.sub(r"\s*¦?\s*°\s*C\b", "", t)  # độ C để nguyên số: đổi sang K là một công thức
        return Side(text, parse(t, subject))
    if "¦" in t:
        head, tail = t.split("¦", 1)
        u = parse_unit(tail.replace("¦", ""), chem)
        if u and head.strip():
            return Side(text, parse(head, subject), u, tail.strip())
        if _VIET.search(tail) or re.search(r"[A-Za-z]{3,}", tail):  # chữ chú thích sau số: "= 5 (con)", "5 cách"
            return Side(text, parse(head, subject) if head.strip() else None)
    m = re.search(r"(?<=[\d)\s])\s*((?:[A-Za-zµμΩÅ%]|giờ|phút|giây|ngày|năm|lít|tấn|mét)[A-Za-zµμΩÅ0-9^²³/.*(){} \-]*)$", t)
    if m:
        u = parse_unit(m.group(1), chem)
        name = m.group(1).strip()
        sure = not (subject.startswith("MATH") or not subject) or (len(name) > 1 and name not in ("ab", "mm"))
        if u and sure and re.search(r"[\d)]\s*$", t[:m.start(1)]):
            return Side(text, parse(t[:m.start(1)], subject), u, name)
    if _VIET.search(t):
        t2 = re.sub(r"\s*\(?[A-Za-zÀ-ỹđĐ ]*[à-ỹđ][A-Za-zÀ-ỹđĐ ]*\)?\s*$", "", t)
        return Side(text, parse(t2, subject) if t2 and not _VIET.search(t2) else None)
    return Side(text, parse(t, subject))


_REL = re.compile(r"(≤|≥|≈|≠|=|<|>)")


def clauses(line: str, subject: str) -> List[List[Clause]]:
    """Một dòng → các chặng suy ra (⇒, ⇔), mỗi chặng là danh sách mệnh đề (hoặc / và / ;)."""
    out: List[List[Clause]] = []
    for stage in _split(clean(line), _SPLIT_THEN):
        items: List[Clause] = []
        for raw in _split(stage, _SPLIT_LIST):
            t = strip_words(raw)
            if not t:
                continue
            bits = _REL.split(t)
            c = Clause(t, [b for b in bits[1::2]], [read_side(b, subject) if b.strip() else Side("") for b in bits[0::2]])
            items.append(c)
        if items:
            out.append(items)
    return out
