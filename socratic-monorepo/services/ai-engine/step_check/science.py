"""Luật riêng của Hóa học và Sinh học: phương trình phản ứng, khối lượng mol, tỉ lệ mol, phép lai, nguyên tắc bổ sung, cân bằng di truyền."""
from __future__ import annotations

import re
from collections import Counter
from fractions import Fraction
from itertools import product
from typing import Dict, List, Optional, Tuple

from formula_check import symbols_to_plain
from symbolic.chem_balancer import parse_formula

from .mark import BAD, OK, Mark

# khối lượng mol làm tròn theo sách giáo khoa
MASS: Dict[str, float] = {"H": 1, "He": 4, "Li": 7, "Be": 9, "B": 11, "C": 12, "N": 14, "O": 16, "F": 19, "Na": 23, "Mg": 24, "Al": 27, "Si": 28, "P": 31, "S": 32, "Cl": 35.5, "K": 39, "Ca": 40, "Cr": 52, "Mn": 55, "Fe": 56,
                          "Ni": 59, "Cu": 64, "Zn": 65, "Br": 80, "Sr": 88, "Ag": 108, "Sn": 119, "I": 127, "Ba": 137, "Hg": 201, "Pb": 207, "Au": 197, "Pt": 195}
_ARROW = re.compile(r"\\(?:rightarrow|to|longrightarrow|rightleftharpoons|xrightarrow)(?![A-Za-z])(?:\s*\[[^\]]*\])?(?:\s*\{[^{}]*\})?|<=>|<->|->|→|⇌|⟶")
_SPECIES = re.compile(r"^(\d+(?:/\d+)?)?\s*\*?\s*((?:\(?(?:[A-Z][a-z]?\d*)+\)?\d*|\*\d*H2O)+)((?:\^?\(?\d*[+-]\)?)?)$")
_LAZY = {"Cu", "Ag", "Hg", "Au", "Pt"}  # đứng sau H: không đẩy được hydrogen khỏi HCl, H2SO4 loãng
_ACTIVITY = ["K", "Na", "Ba", "Ca", "Mg", "Al", "Zn", "Fe", "Ni", "Sn", "Pb", "H", "Cu", "Hg", "Ag", "Pt", "Au"]


def molar_mass(formula: str) -> Optional[float]:
    f = formula.replace("*", "")
    counts = parse_formula(f)
    if not counts or any(e not in MASS for e in counts) or "".join(re.findall(r"[A-Z][a-z]?|\d+|[()]", f)) != f:
        return None
    return sum(MASS[e] * n for e, n in counts.items())


def _chem_text(tex: str) -> str:
    s = re.sub(r"\\xrightarrow\s*(?:\[[^\]]*\])?\s*\{(?:[^{}]|\{[^{}]*\})*\}", "→", tex)
    s = re.sub(r"\\overset\s*\{[^{}]*\}\s*\{([^{}]*)\}", r"\1", s)
    s = re.sub(r"\\ce\s*\{(.*)\}", r"\1", s)
    for _ in range(3):
        s = re.sub(r"\\(?:text|mathrm|mathbf)\s*\{([^{}]*)\}", r"\1", s)
    s = re.sub(r"\\(?:uparrow|downarrow|cdot|,|;|!|quad| )", lambda m: "*" if m.group(0) == "\\cdot" else " ", s)
    s = _ARROW.sub("→", s)
    s = symbols_to_plain(s).replace("↑", " ").replace("↓", " ").replace("·", "*")
    s = re.sub(r"\((?:k|r|l|dd|đ|loãng|đặc|s|g|aq|t°)\)", " ", s)
    s = re.sub(r"→\s*\^?\s*\(?t(?:°|\^\{?\\circ\}?|\^?o)\)?", "→", s)
    s = re.sub(r"_\s*\{?\s*(\d+)\s*\}?", r"\1", s)
    s = re.sub(r"\^\s*\{\s*([^{}]*)\s*\}", r"^\1", s)
    return re.sub(r"\s+", " ", s).strip()


def species(term: str) -> Optional[Tuple[Fraction, str, int]]:
    """(hệ số, công thức, điện tích)."""
    t = term.strip().replace(" ", "")
    if t in ("e", "e-", "e^-"):
        return Fraction(1), "e", -1
    m = re.fullmatch(r"(\d+)e(?:\^?-)?", t)
    if m:
        return Fraction(int(m.group(1))), "e", -1
    m = _SPECIES.match(t)
    if not m or any(e not in MASS for e in re.findall(r"[A-Z][a-z]?", m.group(2))):
        return None
    q = re.sub(r"[()^]", "", m.group(3))
    charge = 0 if not q else (int(q[:-1] or 1) * (1 if q[-1] == "+" else -1))
    return Fraction(m.group(1) or 1), m.group(2), charge


def reaction(tex: str) -> Optional[Tuple[List[Tuple[Fraction, str, int]], List[Tuple[Fraction, str, int]]]]:
    s = _chem_text(tex)
    if "→" not in s:
        return None
    s = re.sub(r"^.*?:\s*(?=[\dA-Z(])", "", s)
    s = re.sub(r"^\(?\d\)\s*|\s*\(\d\)\s*$", "", s)
    ends = s.split("→")
    if len(ends) != 2:
        return None
    out = []
    for side in ends:
        items = [species(t) for t in re.split(r"(?<!\^)(?<!\^\d)\+(?=\s*[\dA-Z(e])", side)]
        if not items or any(x is None for x in items):
            return None
        out.append(items)
    return out[0], out[1]


def has_reaction(text: str) -> bool:
    return any(reaction(line) for line in re.split(r"[\n;]|  ", text)) or reaction(text) is not None


# ------------------------------------------------------------------ di truyền
_GENO = re.compile(r"^(?:X\^[A-Za-z](?:X\^[A-Za-z]|Y)|(?:AA|Aa|aA|aa|BB|Bb|bB|bb|DD|Dd|dD|dd|EE|Ee|eE|ee|MM|Mm|mm|NN|Nn|nn|RR|Rr|rr|TT|Tt|tt|HH|Hh|hh)+)$")


def _geno_text(s: str) -> str:
    s = re.sub(r"\\(?:text|mathrm)\s*\{([^{}]*)\}", r"\1", s)
    s = s.translate(str.maketrans({"ᴬ": "^A", "ᴮ": "^B", "ᵃ": "^a", "ᵇ": "^b", "ᴰ": "^D", "ᵈ": "^d", "×": " x ", "♂": " ", "♀": " "}))
    s = re.sub(r"\\(?:times|male|female)(?![A-Za-z])", lambda m: " x " if m.group(0) == "\\times" else " ", s)
    s = re.sub(r"\^\s*\{\s*(\w)\s*\}", r"^\1", s)
    s = re.sub(r"_\s*\{?\s*(\d)\s*\}?", r"\1", s)
    s = re.sub(r"\\(?:frac)\s*\{(\d+)\}\s*\{(\d+)\}", r"\1/\2 ", s)
    s = re.sub(r"\\[,;! ]|\\quad|\\%", lambda m: "%" if m.group(0) == "\\%" else " ", s)
    return re.sub(r"\s+", " ", s).strip()


def loci(g: str) -> Optional[Tuple[Tuple[str, str], ...]]:
    g = re.sub(r"\s+", "", g)
    if not _GENO.match(g):
        return None
    if g.startswith("X"):
        a = re.findall(r"X\^[A-Za-z]|Y", g)
        return (tuple(sorted(a)),) if len(a) == 2 else None  # type: ignore[return-value]
    return tuple(tuple(sorted(g[i:i + 2])) for i in range(0, len(g), 2))  # type: ignore[return-value]


def cross(a: str, b: str) -> Optional[Dict[Tuple, Fraction]]:
    """Tỉ lệ kiểu gen đời con khi các cặp gen phân li độc lập."""
    p, q = loci(a), loci(b)
    if p is None or q is None or len(p) != len(q):
        return None
    out: Dict[Tuple, Fraction] = {(): Fraction(1)}
    for u, v in zip(p, q):
        one = Counter(tuple(sorted((x, y))) for x, y in product(u, v))
        out = {k + (g,): f * Fraction(n, 4) for k, f in out.items() for g, n in one.items()}
    return out


_CROSS = re.compile(r"([A-Za-z^]{2,12})\s*(?:\([^)]*\)\s*)?[xX×*]\s+([A-Za-z^]{2,12})|([A-Za-z^]{2,12})\s*(?:\([^)]*\)\s*)?×\s*([A-Za-z^]{2,12})")


def find_cross(line: str) -> Optional[Dict[Tuple, Fraction]]:
    for m in _CROSS.finditer(_geno_text(line)):
        a, b = (m.group(1), m.group(2)) if m.group(1) else (m.group(3), m.group(4))
        got = cross(a, b)
        if got:
            return got
    return None


def has_cross(text: str) -> bool:
    return any(find_cross(line) for line in text.split("\n")) or find_cross(text) is not None


def phenotypes(ratio: Dict[Tuple, Fraction]) -> List[List[Fraction]]:
    """Các tỉ lệ kiểu hình có thể: trội hoàn toàn, hoặc trội không hoàn toàn (mỗi kiểu gen một kiểu hình)."""
    dom: Counter = Counter()
    sexed: Counter = Counter()
    for g, f in ratio.items():
        look = tuple("trội" if any(x[-1].isupper() and x != "Y" for x in pair) else "lặn" for pair in g)
        dom[look] += f
        sexed[look + (("Y" in g[0]),)] += f
    return [sorted(dom.values()), sorted(ratio.values()), sorted(sexed.values())]


def read_ratio(line: str) -> Optional[Dict[Tuple, Fraction]]:
    """"1AA : 2Aa : 1aa", "1/4 AA : 1/2 Aa : 1/4 aa", "25% AA : …" → {kiểu gen: phần}."""
    s = _geno_text(line)
    s = re.sub(r"^\s*(?:F\s*\d|G\s*[FP]?\s*\d?|[^\d:=]*)(?:\s*\([^)]*\))?\s*[:=]\s*", "", s)
    out: Dict[Tuple, Fraction] = {}
    bits = re.split(r"\s*[:;+]\s*|\s*,\s+", re.sub(r"=\s*1\s*$", "", s).strip(" ."))
    if len(bits) < 2:
        one = loci(re.sub(r"^(?:100\s*%|1)\s*", "", s.strip(" .")))
        return {one: Fraction(1)} if one and re.match(r"^(?:100\s*%|1)", s.strip()) else None
    for b in bits:
        m = re.fullmatch(r"\(?(\d+/\d+|\d+(?:[.,]\d+)?)?\s*(%)?\s*\)?\s*([A-Za-z^]{2,12})", b.strip())
        g = loci(m.group(3)) if m else None
        if g is None:
            return None
        f = Fraction((m.group(1) or "1").replace(",", ".")) if m else Fraction(0)
        out[g] = out.get(g, Fraction(0)) + f
    total = sum(out.values())
    return {k: v / total for k, v in out.items()} if total else None


_PAIR_RNA = {"A": "U", "T": "A", "G": "X", "X": "G"}
_PAIR_DNA = {"A": "T", "T": "A", "G": "X", "X": "G"}


def bases(line: str) -> Optional[str]:
    """Trình tự nuclêôtit trong dòng (C đọc thành X như sách giáo khoa)."""
    s = re.sub(r"\\(?:text|mathrm)\s*\{([^{}]*)\}", r"\1", line)
    s = re.sub(r"^[^:]*:\s*", "", s) if ":" in s else s
    s = re.sub(r"[35]\s*(?:'|′|’|\^\s*\{?\\prime\}?)|\\[,; ]|[-–.…\s]|\\ldots|\\dots", "", s)
    s = s.replace("C", "X")
    return s if len(s) >= 6 and re.fullmatch(r"[ATGXU]+", s) and ("T" in s or "U" in s or len(s) >= 9) else None


# ------------------------------------------------------------------ bộ kiểm theo dòng
class Lab:
    """Nhớ phản ứng, số mol, phép lai, mạch gen của ý đang chấm."""

    def __init__(self, subject: str, problem: str):
        self.subject, self.problem = subject[:4], problem
        self.reactions: List[Tuple[List, List]] = []
        self.moles: Dict[str, float] = {}
        self.given: List[str] = []
        self.ratio: Optional[Dict[Tuple, Fraction]] = None
        self.strand: Optional[str] = None
        self.taint = False
        self.p: Optional[Fraction] = None
        if self.subject == "CHEM":
            for a, f in re.findall(r"(\d+(?:[.,]\d+)?)\s*mol\s+(?:khí\s+|kim\s*loại\s+)?((?:[A-Z][a-z]?\d*|[()]\d*)+)", symbols_to_plain(problem)):
                if molar_mass(f):
                    self.moles[f] = float(a.replace(",", "."))
            self.stated = set(self.moles)
            for line in re.split(r"[\n.;]\s", problem):
                r = reaction(line)
                if r and not self._unbalanced(r):
                    self.reactions.append(r)
        if self.subject == "BIOL":
            self.ratio = find_cross(problem)
            self.strand = next((b for b in map(bases, problem.split("\n")) if b), None)

    def line(self, words: str, raw: str) -> Optional[Mark]:
        if self.subject == "CHEM":
            return self._chem(raw)
        if self.subject == "BIOL":
            return self._bio(words, raw)
        return None

    # -------------------------------------------------- Hóa
    @staticmethod
    def _unbalanced(r: Tuple[List, List]) -> Tuple[List[str], bool]:
        tot = []
        for side in r:
            n: Counter = Counter()
            q = Fraction(0)
            for k, f, c in side:
                q += k * c
                for e, m in (parse_formula(f.replace("*", "")) if f != "e" else {}).items():
                    n[e] += k * m
            tot.append((n, q))
        off = sorted(e for e in set(tot[0][0]) | set(tot[1][0]) if tot[0][0][e] != tot[1][0][e])
        return ([*off] if off else []) or ([] if tot[0][1] == tot[1][1] else ["điện tích"]), tot[0][1] != tot[1][1]  # type: ignore[return-value]

    def _chem(self, raw: str) -> Optional[Mark]:
        r = reaction(raw)
        if r:
            off, _ = self._unbalanced(r)
            m = self._impossible(r)
            if m is None and off:
                m = Mark(BAD, "charge" if off == ["điện tích"] else "balance", {"elements": ", ".join(off)}, f"Hai vế chưa bằng nhau ở: {', '.join(off)}")
            if m is None:
                self.reactions.append(r)
                return Mark(OK, "balance", {"tainted": "1"} if self.taint else {})
            self.taint = True
            return m
        return self._moles(raw)

    @staticmethod
    def _impossible(r: Tuple[List, List]) -> Optional[Mark]:
        """Cân bằng rồi vẫn có thể không xảy ra, hoặc tạo sai hóa trị."""
        left, right = [f for _, f, _ in r[0]], [f for _, f, _ in r[1]]
        metal = next((f for f in left if f in _ACTIVITY and f != "H"), None)
        acid = next((f for f in left if f in ("HCl", "H2SO4")), None)
        if metal and acid and "H2" in right:
            if metal in _LAZY:
                return Mark(BAD, "activity", {"metal": metal}, f"{metal} đứng sau H trong dãy hoạt động, không đẩy được H2 khỏi acid")
            if metal == "Fe" and any(f in ("FeCl3", "Fe2(SO4)3") for f in right):
                return Mark(BAD, "iron_valence", {}, "Fe tác dụng với HCl, H2SO4 loãng tạo muối Fe(II)")
        if metal and len(left) == 2 and not acid:
            salt = next((f for f in left if f != metal), "")
            out = next((f for f in right if f in _ACTIVITY and f not in ("H", metal)), None)
            if out and out in parse_formula(salt) and _ACTIVITY.index(metal) > _ACTIVITY.index(out):
                return Mark(BAD, "activity", {"metal": metal}, f"{metal} hoạt động yếu hơn {out}, không đẩy được {out} khỏi muối")
        return None

    def _coef(self, f: str) -> Optional[Tuple[Fraction, int, int]]:
        for k, r in enumerate(self.reactions):
            for side in (0, 1):
                for c, g, _ in r[side]:
                    if g == f:
                        return c, side, k
        return None

    def _moles(self, raw: str) -> Optional[Mark]:
        from .reader import clauses
        marks: List[Mark] = []
        seen = False
        for stage in clauses(raw, "CHEMISTRY"):
            for c in stage:
                m = re.match(r"\s*([nmV])\s*_\s*\{?\s*([A-Z][A-Za-z0-9()_{}]*?)\s*\}?\s*(?:$|\()", c.sides[0].text + ("" if c.sides[0].text.rstrip().endswith("}") else ""))
                if not m or not c.ops or any(o not in "=≈" for o in c.ops):
                    return None
                sub = re.sub(r"[_{}\s]", "", m.group(2))
                mm = molar_mass(sub)
                last = c.sides[-1]
                if mm is None or last.expr is None or last.expr.free_symbols:
                    return None
                seen = True
                value = float(last.expr) * (last.unit[0] if last.unit else 1)
                marks.append(self._one_mole(m.group(1), sub, mm, c, value, last))
        if not seen:
            return None
        bad = next((x for x in marks if x.status == BAD), None)
        if bad:
            self.taint = True
            return bad
        solid = [x for x in marks if not x.neutral]
        if not solid:
            return Mark(neutral=True)
        out = next((x for x in solid if x.status == "warn"), None) or (Mark(OK, solid[0].rule) if all(x.status == OK for x in solid) else Mark())
        if self.taint and out.status == OK:
            out.args = {"tainted": "1"}
        return out

    def _one_mole(self, kind: str, sub: str, mm: float, c, value: float, last) -> Mark:
        from .rules import compare, num
        near = lambda a, b: abs(a - b) <= 0.012 * max(abs(a), abs(b), 1e-12)
        verified = False
        for a, b, op in zip(c.sides[1:], c.sides[2:], c.ops[1:]):  # phép tính số trong chuỗi
            if a.expr is not None and b.expr is not None and not a.expr.free_symbols and not b.expr.free_symbols:
                f = (a.unit[0] / b.unit[0]) if a.unit and b.unit else 1
                ok = compare(a.expr * f, b.expr, b.text, op == "≈")
                if ok is False and not any(compare(x, b.expr, b.text, True) for x in a.alts):
                    if kind == "n":
                        self.moles[sub] = value
                    return Mark(BAD, "arith_frac", {}, f"{a.text.strip()} = {num(a.expr):.4g}, bài viết {b.text.strip()}")
                verified = verified or bool(ok)
        inner = next((s.text for s in c.sides[1:] if re.search(r"frac|/|×|\*|:", s.text) and s.expr is not None and not s.expr.free_symbols), "")
        t = re.sub(r"\\[dt]?frac\s*\{([^{}]*)\}\s*\{([^{}]*)\}", r"\1/\2", inner)
        frac = re.fullmatch(r"\s*\(?\s*([\d.˙]+)\s*\)?\s*[/:]\s*\(?\s*([\d.˙]+)\s*\)?\s*", t)
        prod = re.fullmatch(r"\s*([\d.˙]+)\s*[×*˙.]\s*([\d.˙]+)\s*", t)
        n = lambda s: float(s.replace("˙", "."))
        if kind == "n":
            if len(c.sides) == 2 and sub in self.stated and near(self.moles[sub], value):
                return Mark(neutral=True, rule="given")
            old = self.moles.get(sub)
            self.moles[sub] = value
            if frac:
                d = n(frac.group(2))
                if abs(d - mm) <= 0.02 * mm:
                    return Mark(OK, "molar_mass")
                if near(d, 24.79):
                    return Mark(OK, "gas_volume")
                if near(d, 22.4):
                    return Mark(OK, "gas_volume") if re.search(r"đktc|22[,.]4|0\s*°", self.problem) else Mark("warn", "gas_volume")
                if d >= 10:
                    return Mark(BAD, "molar_mass", {"sub": sub}, f"M({sub}) = {mm:g} g/mol, bài dùng {d:g}")
            if prod and near(value, n(prod.group(1)) * mm) and not self._ratio(sub, value):
                return Mark(BAD, "mol_inverse", {"sub": sub}, "Lấy khối lượng nhân M, đúng ra phải chia")
            got = self._ratio(sub, value)
            if got is None:
                return Mark(OK, "arith_frac") if verified and old is not None and near(old, value) else (Mark() if len(c.sides) > 2 else Mark(neutral=True))
            true, other = got
            if near(true, value):
                return Mark(OK, "mol_ratio")
            self.moles[sub] = value
            return Mark(BAD, "mol_ratio", {"sub": sub, "other": other}, f"Theo hệ số phản ứng n({sub}) = {true:g} mol, bài viết {value:g}")
        have = self.moles.get(sub)
        if have is None:
            return Mark(neutral=True) if len(c.sides) == 2 else Mark()
        if kind == "m":
            if near(have * mm, value):
                return Mark(OK, "molar_mass")
            if len(c.sides) == 2 and not self._ratio(sub, have):
                return Mark(neutral=True)
            return Mark(BAD, "molar_mass" if prod else "substitute", {"sub": sub}, f"m({sub}) = {have:g}·{mm:g} = {have * mm:g} g, bài viết {value:g}")
        if near(have * 24.79, value):
            return Mark(OK, "gas_volume")
        if near(have * 22.4, value):
            return Mark(OK, "gas_volume") if re.search(r"đktc|22[,.]4", self.problem) else Mark("warn", "gas_volume")
        return Mark(BAD, "gas_mole", {"sub": sub}, f"V({sub}) = {have:g}·24,79 = {have * 24.79:g} L, bài viết {value:g}") if len(c.sides) > 2 else Mark()

    def _ratio(self, sub: str, value: float) -> Optional[Tuple[float, str]]:
        """Số mol suy từ chất đã biết. Hai chất đầu cùng biết thì sản phẩm tính theo chất hết; có hiệu suất thì không kết luận."""
        me = self._coef(sub)
        if me is None or re.search(r"hiệu\s*suất|H\s*=\s*\d+\s*%", self.problem, re.I):
            return None
        k = me[2]
        left = {g: c for c, g, _ in self.reactions[k][0]}
        right = {g: c for c, g, _ in self.reactions[k][1]}
        known_l = [g for g in left if g in self.moles and g != sub]
        known_r = [g for g in right if g in self.moles and g != sub]
        if known_l:
            best = min(known_l, key=lambda g: self.moles[g] / float(left[g]))
            if me[1] == 0 and len(known_l) > 1:
                return None
            return self.moles[best] / float(left[best]) * float(me[0]), best
        if known_r:
            g = known_r[0]
            return self.moles[g] / float(right[g]) * float(me[0]), g
        return None

    # -------------------------------------------------- Sinh
    def _bio(self, words: str, raw: str) -> Optional[Mark]:
        got = find_cross(raw)
        if got:
            self.ratio = got
            return Mark(neutral=True, rule="given")
        r = read_ratio(raw)
        if r is not None:
            if re.search(r"giao\s*tử|^\s*G", words):
                return Mark()
            if len({len(k) for k in r}) == 1 and self.ratio is not None and len(next(iter(r))) == len(next(iter(self.ratio))):
                mine = self.ratio
                if r == mine:
                    return Mark(OK, "cross", {"tainted": "1"} if self.taint else {})
                self.taint, self.ratio = True, r  # các dòng sau xét theo tỉ lệ em đã viết
                return Mark(BAD, "cross", {}, "Đúng ra là " + " : ".join(f"{v}{''.join(''.join(p) for p in g)}" for g, v in mine.items()))
            total = [Fraction(x.replace(",", ".")) for x in re.findall(r"(\d+[.,]\d+)\s*(?=[A-Za-z]{2}\b)", _geno_text(raw))]
            if len(total) == 3 and abs(sum(total) - 1) > Fraction(1, 50):
                return Mark(BAD, "hardy_sum", {}, f"Tổng tần số kiểu gen là {float(sum(total)):g}, phải bằng 1")
            if len(total) == 3:
                self.freq = total
            return Mark()
        b = bases(raw)
        if b:
            old, self.strand = self.strand, b
            if old is None or len(old) != len(b):
                return Mark(neutral=old is None)
            ways = [(old, _PAIR_RNA), (old, _PAIR_DNA)]
            if any("".join(p[x] for x in s if x in p) == b for s, p in ways) or ("U" in b and "T" in old and old.replace("T", "U") == b):
                return Mark(OK, "complement", {"tainted": "1"} if self.taint else {})
            self.taint = True
            return Mark(BAD, "complement", {"wrong": "thymine" if "U" not in b and re.search(r"ARN", words) else ""}, "Có vị trí không ghép đúng cặp bổ sung")
        if self.ratio is not None:
            s = _geno_text(raw)
            m = re.search(r"(?:kiểu\s*hình|KH|TLKH|tỉ\s*lệ)\D{0,20}?((?:\d+\s*[^\d:;=]*\s*:\s*)+\d+)", s, re.I) or re.fullmatch(r"[^\d]*((?:\d+\s*[^\d:;=]*\s*:\s*)+\d+)[^\d]*", s)
            if m and not re.search(r"[AaBbDd]{2}", m.group(1)):
                nums = [int(x) for x in re.findall(r"\d+", m.group(1))]
                want = sorted(Fraction(x, sum(nums)) for x in nums if sum(nums))
                if any(want == p for p in phenotypes(self.ratio)):
                    return Mark(OK, "pheno", {"tainted": "1"} if self.taint else {})
                if len(nums) in {len(p) for p in phenotypes(self.ratio)}:
                    self.taint = True
                    return Mark(BAD, "pheno", {}, "Đúng ra là " + " : ".join(str(x) for x in phenotypes(self.ratio)[0]))
                return Mark()
        return None
