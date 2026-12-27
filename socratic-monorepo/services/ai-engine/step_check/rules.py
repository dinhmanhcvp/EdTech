"""Luật kiểm từng dòng bài làm, không cần AI. Máy chỉ kết luận khi chắc: đúng (ok), sai (error), còn lại để trống (unchecked).

Sau dòng sai đầu tiên của một ý, máy chấm tiếp theo chính số liệu của học sinh: dòng sau suy đúng từ dòng sai là "carry" (sai do hệ quả).
"""
from __future__ import annotations

import re
from dataclasses import dataclass, field
from typing import Any, Dict, FrozenSet, List, Optional, Tuple

import sympy as sp

from . import formulas, science
from .mark import BAD, OK, Mark
from .reader import NODIM, Clause, Side, clauses, clean, parse, plain_words, split_parts

X = sp.Symbol("x")
_CMP = {"<": sp.Lt, ">": sp.Gt, "≤": sp.Le, "≥": sp.Ge}
_REJECT = re.compile(r"\(\s*(?:loại|ktm|không\s*thỏa(?:\s*mãn)?)\s*\)|\bloại\b|không\s*thỏa", re.I)
_ANGLE = re.compile(r"alpha|beta|gamma|varphi|[A-C]")
_LENGTH = re.compile(r"độ\s*dài|(?<!\w)cạnh|bán\s*kính|tam\s*giác", re.I)
_CASE = re.compile(r"\bTH\s*\d|trường\s*hợp|^\s*¦?với\b|thử\s*lại|điều\s*kiện|đkxđ|đk\b", re.I)
_PEOPLE = re.compile(r"xe|người|km|giờ|chiều\s*dài|số\s*tự\s*nhiên|nguyên|dương|âm|cạnh|đồng|khoảng|đoạn|thuộc", re.I)


def num(e: Any) -> Optional[float]:
    try:
        v = complex(sp.N(e))
    except (TypeError, ValueError):
        return None
    return v.real if abs(v.imag) < 1e-9 * max(1.0, abs(v.real)) and abs(v.real) < 1e300 else None


def show(e: Any) -> str:
    s = sp.sstr(e).replace("**", "^").replace("Delta_", "Δ").replace("f_prime", "f'").replace("y_prime", "y'")
    return re.sub(r"(?<=\d)\.(?=\d)", ",", s)


def _decimals(text: str) -> int:
    m = re.search(r"\d+[.,˙](\d+)(?!.*\d[.,˙]\d)", text)
    return len(m.group(1)) if m else 0


def compare(v: Any, said: Any, text: str, approx: bool) -> Optional[bool]:
    """Giá trị đúng v so với số học sinh viết. None: lệch cỡ làm tròn, không nên bắt lỗi."""
    a, b = num(v), num(said)
    if a is None or b is None:
        return None
    if abs(a - b) <= 1e-9 * max(1.0, abs(a)):
        return True
    k = _decimals(text)
    m = re.search(r"\*\s*10\s*\^\s*[({]?\s*(-?\d+)", text)
    ulp = 0.51 * 10 ** (-k + (int(m.group(1)) if m else 0))
    exact_int = getattr(v, "is_Integer", False) or (getattr(v, "is_Rational", False) and v.q in (2, 4, 5, 10))
    if (k or approx or m) and abs(a - b) <= max(ulp, 0.005 * abs(a) if not exact_int else 0):
        return True
    if not exact_int and abs(a - b) <= 0.005 * abs(a):
        return True
    if abs(a - b) <= 0.03 * abs(a) and not (exact_int and getattr(said, "is_Integer", False)):
        return None
    return False


def same_set(p: FrozenSet[Any], q: FrozenSet[Any]) -> bool:
    return len(p) == len(q) and subset(p, q)


def _close(a: Any, b: Any) -> bool:
    x, y = num(a), num(b)
    return x is not None and y is not None and abs(x - y) <= max(1e-9, (0.006 * max(abs(x), 0.5)) if (sp.sympify(a).has(sp.Float) or _rough(a) or _rough(b)) else 1e-9)


def _rough(v: Any) -> bool:
    return bool(getattr(v, "is_Rational", False) and v.q in (100, 1000, 10000, 50, 500, 250, 25, 200, 125))


def subset(p: FrozenSet[Any], q: FrozenSet[Any]) -> bool:
    return all(any(_close(a, b) for b in q) for a in p)


def solve_set(res: Any, x: Any) -> Optional[FrozenSet[Any]]:
    """Tập nghiệm thực hữu hạn; phương trình lượng giác thì lấy nghiệm trong [0; 2π)."""
    if sp.count_ops(res) > 60:
        return None
    try:
        trig = res.has(sp.sin, sp.cos, sp.tan, sp.cot)
        sol = sp.solveset(res, x, sp.Interval.Ropen(0, 2 * sp.pi) if trig else sp.S.Reals)
        if sol is sp.S.EmptySet:
            return frozenset()
        if not sol.is_FiniteSet:
            if trig:
                return None
            roots = [r for r in sp.solve(res, x) if num(r) is not None]
            if not roots or any(r.has(sp.LambertW) for r in roots):
                return None
        else:
            roots = list(sol)
        good = [r for r in roots if num(r) is not None and abs(complex(sp.N(res.subs(x, r)))) < 1e-6 * max(1, abs(num(r) or 1)) ** 2]
        return frozenset(good) if len(good) == len(roots) else None
    except Exception:
        return None


@dataclass
class Chain:
    """Một mạch biến đổi phương trình theo một ẩn."""
    var: Any
    root: FrozenSet[Any]
    ref: FrozenSet[Any]
    residual: Any
    radical: bool = False
    pending: List[Tuple[int, FrozenSet[Any]]] = field(default_factory=list)
    solved: Dict[int, FrozenSet[Any]] = field(default_factory=dict)
    residuals: List[Any] = field(default_factory=list)
    tainted: bool = False
    has_param: bool = False

    def concluded(self, rejected: List[Any]) -> FrozenSet[Any]:
        """Nghiệm ở lần kết luận cuối: đã kể đủ nghiệm mà viết lại một phần là đã chọn, còn kể rời từng dòng thì gộp."""
        seen: FrozenSet[Any] = frozenset()
        now: FrozenSet[Any] = frozenset()
        for k in sorted(self.solved):
            s = frozenset(v for v in self.solved[k] if not any(_close(v, r) for r in rejected))
            if s:
                now = s if now and subset(seen, now) and subset(s, now) else now | s
                seen |= s
        return now


class Checker:
    def __init__(self, lines: List[str], subject: str = "", problem: str = "", marks: Optional[Dict[int, Mark]] = None):
        self.subject = guess_subject(lines, subject, problem)
        if self.subject.startswith("MATH") and re.search(r"(?<![A-Za-z\\])x", " ".join(lines)):  # bộ đọc nét tay hay nhầm x thành X
            lines = [re.sub(r"(?<![A-Za-z\\])X(?![A-Za-z(])", "x", ln) for ln in lines]
        self.lines, self.problem = lines, problem
        self.parts, self.body, self.start = split_parts(lines)
        self.marks: Dict[int, Mark] = marks if marks is not None else {}
        if self.start:
            self.problem = (problem + "\n" + "\n".join(plain_words(x) for x in lines[: self.start])).strip()
            for i in range(self.start):
                self.marks[i] = Mark(neutral=True, rule="given")
        self.finals: Dict[int, Optional[bool]] = {}  # theo chỉ số ý
        self.base: Dict[str, Tuple[Any, Any, bool]] = {}
        self.base_defs: Dict[str, Any] = {}  # hàm số, đạo hàm tìm được ở ý trước
        self.i, self.cont, self.case, self.reject = 0, False, False, False
        self._reset()
        self._givens()

    def _reset(self) -> None:
        self.known: Dict[str, Tuple[Any, Any, bool]] = dict(self.base)  # tên → (số như viết, số theo SI, có bị sai lây không)
        self.defs: Dict[str, Any] = dict(self.base_defs)
        self.chains: Dict[str, Chain] = {}
        self.system: List[Any] = []
        self.solutions: Optional[List[Dict[Any, Any]]] = None
        self.ineqs: List[Any] = []
        self.ineq_root: Optional[Tuple[Any, bool]] = None  # (tập nghiệm của bất phương trình đầu, có điều kiện xác định không)
        self.ineq_last: Optional[Tuple[int, Any]] = None
        self.last_expr: Optional[Any] = None
        self.last_side: Optional[Side] = None
        self.points: Dict[str, Tuple[Any, ...]] = {}
        self.taint: set = set()
        self.sub_var = False
        self.rejected: List[Any] = []
        if not (self.subject.startswith("CHEM") and getattr(self, "lab", None)):  # phản ứng, số mol của ý a dùng tiếp ở ý b
            self.lab = science.Lab(self.subject, self.problem)

    def _givens(self) -> None:
        for m in re.finditer(r"(?<![\w^)}])(?<![-+*/^·] )(?<!sin )(?<!cos )(?<!tan )(?<!cot )(?<!ln )(?<!log )([A-Za-zΔμλωαρφη](?:_?\{?[\w]{1,6}\}?)?)\s*=\s*(-?\d[\d.,]*(?:\s*[·.×*]\s*10\s*\^?\s*\{?-?[\d⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+\}?)?\s*(?:[A-Za-zµμΩ°%][\w/²³.·^°-]*)?)", plain_words(self.problem)):
            for stage in clauses(f"{m.group(1)} = {m.group(2).rstrip('.,')}", self.subject):
                for c in stage:
                    self._remember(c, False)
        self.base = dict(self.known)

    # -------------------------------------------------------------- chạy
    def run(self) -> Dict[int, Mark]:
        shared: Optional[int] = None
        for k, part in enumerate(self.parts):
            if part["label"] == "" and len(self.parts) > 1:
                shared = k
            self._reset()
            for i in range(part["from"], part["to"] + 1):
                self.marks[i] = Mark()
                try:
                    self._line(i, self.body[i])
                except Exception:  # một dòng lạ không được làm hỏng cả bài
                    self.marks[i] = Mark()
            self._close_chains(part)
            self.base_defs.update({n: e for n, e in self.defs.items() if n not in self.taint})
            self._carry(part)
            if shared == k:
                self.base = dict(self.known)  # số liệu ghi chung ở đầu dùng cho mọi ý
            else:
                # kết quả ý trước dùng được cho ý sau
                self.base.update({n: v for n, v in self.known.items() if n not in self.base and n not in self.chains and n not in "xyz"})
            self.finals[k] = self._final(part)
        return self.marks

    def _carry(self, part: Dict[str, Any]) -> None:
        first = next((i for i in range(part["from"], part["to"] + 1) if self.marks[i].status == BAD), None)
        if first is None:
            if not any(self.marks[i].status == BAD for i in range(self.start, part["from"])):
                return
            first = part["from"] - 1  # sai từ ý trước truyền sang
        for i in range(first + 1, part["to"] + 1):
            m = self.marks[i]
            if m.status == OK and m.args.get("tainted"):
                m.status, m.rule = "carry", "carry"

    def _final(self, part: Dict[str, Any]) -> Optional[bool]:
        idx = range(part["from"], part["to"] + 1)
        if any(self.marks[i].status == BAD for i in idx):
            return False
        for c in self.chains.values():
            done = frozenset(v for s in c.solved.values() for v in s)
            if c.solved and same_set(done, c.root):
                return True
        steps = [self.marks[i] for i in idx if not self.marks[i].neutral]
        return True if steps and all(m.status == OK and m.rule != "arith_only" for m in steps) else None

    # -------------------------------------------------------------- một dòng
    def _line(self, i: int, raw: str) -> None:
        self.i = i
        raw = re.sub(r"(?<=[\w})])((?:\s|\\quad|\\,|\\;)*)\((?:[^()]*)(?:\\(?:neq?|geq?|leq?|in)(?![A-Za-z])|≠|<|>|≥|≤)[^()]*\)\s*$", "", raw) if "=" in re.sub(r"\([^()]*\)\s*$", "", raw) else raw  # "… = … (x ≠ ±1)"
        got = self.lab.line(plain_words(raw), raw)
        if got is not None:
            self._put(i, [got])
            return
        raw = re.sub(r"^\s*\\text\{\s*(?:Với|Nếu|Khi|TH\s*\d*)\s*\}[^:]*:", " ", raw)  # "Với t = 1: x² = 1" — phần trước dấu hai chấm là điều kiện
        raw = re.sub(r"^\s*(?:Với|Nếu|Khi|TH\s*\d*)\b[^:{}]*:", " ", raw)
        text = clean(raw)
        self.cont = text.startswith("=")
        self.case = bool(_CASE.search(plain_words(self.lines[i])))
        self.reject = bool(_REJECT.search(plain_words(raw)))
        if re.search(r"(?:phương\s*trình|pt|hệ)?\s*vô\s*nghiệm", plain_words(raw), re.I):
            self._put(i, [self._empty(i)])
            return
        raw = _REJECT.sub(" ", raw) if self.reject else raw
        verdicts: List[Mark] = []
        stages = clauses(raw, self.subject)
        if text.startswith("=") and self.last_side is not None and stages and stages[0][0].sides:
            stages[0][0].sides[0] = self.last_side  # dòng nối tiếp "= …"
        for stage in stages:
            verdicts += self._stage(i, stage)
        self._put(i, verdicts)

    def _put(self, i: int, ms: List[Mark]) -> None:
        bad = next((m for m in ms if m.status == BAD), None)
        if bad:
            self.marks[i] = bad
            return
        solid = [m for m in ms if not m.neutral]
        if not solid:
            self.marks[i] = Mark(neutral=bool(ms))
            return
        warn = next((m for m in solid if m.status == "warn"), None)
        good = all(m.status == OK for m in solid)
        m = Mark(status="warn" if warn else OK if good else "unchecked", rule=(warn or solid[0]).rule, args=dict((warn or solid[0]).args), formula=next((x.formula for x in solid if x.formula), ""))
        if any(x.args.get("tainted") for x in solid):
            m.args["tainted"] = "1"
        self.marks[i] = m

    def _stage(self, i: int, stage: List[Clause]) -> List[Mark]:
        out: List[Mark] = []
        roots: List[Clause] = []
        rels = [(c, self._rel_set(c)) for c in stage if c.ops and all(o in _CMP for o in c.ops)]
        if len(rels) > 1 and all(r and r[2] for _, r in rels) and len({r[0] for _, r in rels}) == 1 and self.ineqs:
            out.append(self._pieces([r[1] for _, r in rels]))  # "x < -2 hoặc x > 2", "x > 1 và x < 3"
            stage = [c for c in stage if c not in [r[0] for r in rels]]
        for c in stage:
            if re.match(r"\s*[STD]\s*=\s*[(\[⟨∅]", c.text) and (self.ineqs or self.chains):
                out += self._interval(c.text)
            elif not c.ops:
                out += self._expression(c)
            elif any(o in _CMP for o in c.ops):
                out += self._inequality(i, c)
            elif "≠" in c.ops:
                out.append(Mark(neutral=True))
            else:
                got = self._equality(i, c)
                if got is None:
                    roots.append(c)
                else:
                    out += got
            if c.sides:
                self.last_side = c.sides[-1] if c.sides[-1].expr is not None else None
        if roots:
            out += self._equations(i, roots)
        return out

    # -------------------------------------------------------------- biểu thức đứng riêng
    def _expression(self, c: Clause) -> List[Mark]:
        m = re.fullmatch(r"(?:([A-Za-z])\s*∈|([ST])\s*=)?\s*⟨(.*)⟩", c.text)
        if m or "∈" in c.text:
            return self._interval(c.text)
        pt = re.fullmatch(r"\s*([A-Z])\s*(\(.*[;,].*\))\s*", c.text)
        if pt and self._tuple(pt.group(2)):
            self.points[pt.group(1)] = self._tuple(pt.group(2))
            return [Mark(neutral=True, rule="given")]
        e = c.sides[0].expr if c.sides else None
        if e is None:
            return [Mark(neutral=not re.search(r"\d", c.text))]
        prev, self.last_expr = self.last_expr, e
        if prev is None or not e.free_symbols or prev.free_symbols != e.free_symbols:
            return [Mark(neutral=True)] if prev is None else [Mark()]
        ok = formulas.same(prev, e)
        if ok is None:
            return [Mark()]
        return [Mark(OK, "identity") if ok else self._bad_identity(prev, e)]

    @staticmethod
    def _bad_identity(prev: Any, e: Any) -> Mark:
        rule = "identity"
        for p in prev.atoms(sp.Pow):
            if p.exp == 2 and p.base.is_Add:
                wrong = prev.xreplace({p: sp.Add(*[t ** 2 if t.could_extract_minus_sign() is False else -(t ** 2) for t in p.base.args])})
                wrong2 = prev.xreplace({p: sp.Add(*[t ** 2 for t in p.base.args])})
                if formulas.same(wrong, e) or formulas.same(wrong2, e):
                    rule = "square_sum"
        return Mark(BAD, rule, {}, f"{show(prev)} khác {show(e)}")

    # -------------------------------------------------------------- chuỗi bằng nhau
    def _equality(self, i: int, c: Clause) -> Optional[List[Mark]]:
        """None: đây là phương trình cần xét theo nghiệm (để _equations xử lí)."""
        sides = c.sides
        s0 = sides[0].expr
        name = str(s0) if isinstance(s0, sp.Symbol) else ""
        special = self._math_special(i, c, name)
        if special is not None:
            return special
        if self.cont and s0 is not None:
            self.cont = False
            return self._chain(i, c, "")
        if len(sides) > 2 and name and self._root_like(name) and self._numericish(c):  # x₁ = (5 + 1)/2 = 3: phép tính đúng rồi còn phải là nghiệm
            got = self._chain(i, c, name)
            if any(m.status == BAD for m in got):
                return got
            return self._equations(i, [Clause(c.text, ["="], [sides[0], sides[-1]])])
        if len(sides) == 2 and name and self._root_like(name) and sides[1].expr is not None and self._values(sides[1].expr, name) is not None:
            return None  # x = π/6 + k2π
        if len(sides) == 2 and not self._numericish(c):
            if name and sides[1].expr is not None and sides[1].expr.free_symbols and s0 not in sides[1].expr.free_symbols and not self._is_unknown(name, sides[1].expr):
                return self._definition(i, name, c)
            if self.subject[:4] in ("PHYS", "CHEM", "BIOL"):
                return self._relation(c)
            return None
        if len(sides) == 2 and name and self._root_like(name):
            return None
        if len(sides) == 2 and not name and s0 is not None and s0.free_symbols:  # 2x = 4 là phương trình; F/m = 5 với F, m đã biết là thay số
            if any(str(v) not in self.known or self._root_like(str(v)) for v in s0.free_symbols):
                return None
        return self._chain(i, c, name)

    def _is_unknown(self, name: str, rhs: Any) -> bool:
        """x = 5 - y trong bài hệ là phương trình; y = x² + 1 là hàm số."""
        return bool(self.system) and name in {str(v) for e in self.system for v in e.free_symbols}

    def _root_like(self, name: str) -> bool:
        b = re.sub(r"_\d+$", "", name)
        return b in self.chains or name in self.chains or any(name in map(str, s) or b in map(str, s) for s in (self.solutions or [])[:1])

    @staticmethod
    def _numericish(c: Clause) -> bool:
        return all(s.expr is not None and not s.expr.free_symbols for s in c.sides[1:])

    def _relation(self, c: Clause) -> List[Mark]:
        a, b = c.sides[0].expr, c.sides[1].expr
        if a is None or b is None:
            return [Mark()]
        ok, f = formulas.lookup(a - b, self.subject)
        if ok is False:
            return [Mark(BAD, "formula", {"formula": f.id}, f"Công thức {show(a)} = {show(b)} không đúng", formula=f.id)]
        if ok:
            wrong = {"series": ("song song", "nối tiếp"), "parallel": ("nối tiếp", "song song")}.get(f.id)
            if wrong and wrong[0] in self.problem.lower() and wrong[1] not in self.problem.lower():
                other = "parallel" if f.id == "series" else "series"
                return [Mark(BAD, "formula", {"formula": other}, f"Đề cho mắc {wrong[0]} nhưng dùng công thức {wrong[1]}", formula=other)]
            return [Mark(OK, "formula", formula=f.id)]
        return [Mark()]

    def _definition(self, i: int, name: str, c: Clause) -> List[Mark]:
        e = c.sides[1].expr
        old = self.defs.get(name)
        out = self._relation(c)
        if out[0].status == "unchecked" and old is not None and old.free_symbols == e.free_symbols:
            ok = formulas.same(old, e)
            if ok is not None:
                out = [Mark(OK, "identity") if ok else self._bad_identity(old, e)]
        elif out[0].status == "unchecked" and old is None and self.subject.startswith("MATH"):
            out = [Mark(neutral=True)]
            if any(str(v) in self.chains for v in e.free_symbols):
                self.sub_var = True  # đặt ẩn phụ
        self.defs[name] = e
        self.last_expr = e
        return out

    def _chain(self, i: int, c: Clause, name: str) -> List[Mark]:
        """v = v0 + a.t = 0 + 2.5 = 10 m/s: xét từng dấu bằng."""
        out: List[Mark] = []
        base: Optional[Side] = None  # vế chữ gần nhất mà mọi đại lượng đã biết
        tainted = False
        formula = ""
        named = bool(name)
        lone = [k for k, s in enumerate(c.sides) if s.expr is None]
        for k in range(len(c.sides) - 1):
            a, b, op = c.sides[k], c.sides[k + 1], c.ops[k]
            if a.expr is None or b.expr is None:
                if k == 0 and b.expr is not None and len(c.sides) > 2:  # n(Ω) = C(10; 3) = 120: vế đầu chỉ là tên gọi
                    named = True
                elif a.text.strip() and b.text.strip():
                    out.append(Mark())
                continue
            sa, sb = a.expr.free_symbols, b.expr.free_symbols
            if k == 0 and name:
                if sb:
                    v = self._relation(Clause(c.text, ["="], [a, b]))[0]
                    if v.status == BAD:
                        return self._leave(c, name, [v])
                    formula = v.formula
                    if v.status == OK:
                        out.append(v)
                    elif name in self.defs and self.defs[name].free_symbols == sb:
                        ok = formulas.same(self.defs[name], b.expr)
                        if ok is False:
                            return self._leave(c, name, [self._bad_identity(self.defs[name], b.expr)])
                        if ok:
                            out.append(Mark(OK, "identity"))
                    else:
                        out.append(Mark())
                elif name in self.defs:  # đã có công thức ở dòng trên: "a = F/m" rồi "a = 10/2 = 5"
                    got = self._against(self.defs[name], b, None, op)
                    if got is not None:
                        out.append(got)
                        if got.status == BAD:
                            return self._leave(c, name, out)
                        base = Side(show(self.defs[name]), self.defs[name])
                if not sb and len(c.sides) == 2 and name not in self.defs:
                    out.append(self._unit(name, b) or Mark(neutral=True))
                continue
            if sb and sa:
                if sa == sb:
                    ok = formulas.same(a.expr, b.expr)
                    if ok is False:
                        return self._leave(c, name, out + [self._bad_identity(a.expr, b.expr)])
                    out.append(Mark(OK if ok else "unchecked", "identity"))
                else:
                    ok, f = formulas.lookup(a.expr - b.expr, self.subject)
                    out.append(Mark(OK, "formula", formula=f.id) if ok else Mark())
                continue
            if sa and not sb:
                got = self._against(a.expr, b, None, op)
                if got is None:
                    if not name or not formula:
                        out.append(Mark())
                    continue
                out.append(got)
                tainted = tainted or bool(got.args.get("tainted"))
                if got.status == BAD:
                    return self._leave(c, name, out)
                base = a
                continue
            if sb:
                out.append(Mark())
                continue
            # số = số
            if a.unit and b.unit:
                if a.unit[1] != b.unit[1] and NODIM not in (a.unit[1], b.unit[1]):
                    return self._leave(c, name, out + [Mark(BAD, "unit_wrong", {"sym": name or a.text, "unit": b.unit_text}, f"{a.text} và {b.text} không cùng loại đại lượng")])
                tries = [compare(u * sp.nsimplify(a.unit[0]), v * sp.nsimplify(b.unit[0]), b.text, True) for u in [a.expr, *a.alts] for v in [b.expr, *b.alts]]
                ok = True if True in tries else tries[0]
                if ok is False:
                    return self._leave(c, name, out + [Mark(BAD, "unit_convert", {"from": a.unit_text, "to": b.unit_text}, f"{a.text} không bằng {b.text}")])
            else:
                ok = self._match(a, b, op)
                if ok is False:
                    return self._leave(c, name, out + [Mark(BAD, self._arith_rule(a), {}, f"{a.text.strip()} = {show(self._tidy(a.expr))}, không phải {b.text.strip()}")])
            out.append(Mark(OK if ok else "unchecked", "arith_only" if named and base is None and not formula else "arith"))
            if base is not None and b.unit:
                got = self._against(base.expr, b, True, op)
                if got is not None and got.status == BAD:
                    return self._leave(c, name, out + [got])
        if name and c.sides[-1].unit:
            u = self._unit(name, c.sides[-1])
            if u:
                out.append(u)
        if not out:
            out.append(Mark(neutral=True))
        if tainted:
            for m in out:
                m.args["tainted"] = "1"
        if lone and len(lone) == len(c.sides):
            out = [Mark()]
        self._remember(c, tainted or any(m.status == BAD for m in out))
        return out

    def _leave(self, c: Clause, name: str, out: List[Mark]) -> List[Mark]:
        self._remember(c, True)
        return [m for m in out if m.status == BAD] or out

    @staticmethod
    def _tidy(e: Any) -> Any:
        v = num(e)
        return e if getattr(e, "is_Integer", False) or v is None else sp.Float(v, 4)

    @staticmethod
    def _match(a: Side, b: Side, op: str) -> Optional[bool]:
        """Thử cả các cách đọc khác của dấu chấm trước khi nói hai số không bằng nhau."""
        best: Optional[bool] = False
        for x in [a.expr, *a.alts]:
            for y in [b.expr, *b.alts]:
                if x.free_symbols or y.free_symbols:
                    continue
                ok = compare(x, y, b.text, op == "≈")
                if ok:
                    return True
                best = None if ok is None else best
        return best

    @staticmethod
    def _arith_rule(a: Side) -> str:
        if re.search(r"(?<![A-Za-z])[CA]\s*[_^]", a.text):
            return "combination"
        if re.search(r"log|ln|lg", a.text):
            return "arith_log"
        return "arith_power" if re.search(r"\^", a.text) else "arith_frac" if re.search(r"frac|/", a.text) else "arith"

    def _against(self, e: Any, b: Side, only_si: Optional[bool], op: str) -> Optional[Mark]:
        """Thay số đã biết vào biểu thức chữ e rồi so với vế số b. None: còn đại lượng chưa biết."""
        names = {str(v): v for v in e.free_symbols}
        if not names or any(n not in self.known for n in names):
            return None
        tainted = any(self.known[n][2] for n in names)
        raw = e.subs({v: self.known[n][0] for n, v in names.items()})
        si = e.subs({v: self.known[n][1] for n, v in names.items()})
        args = {"tainted": "1"} if tainted else {}
        simple = all(q.p <= 12 and q.q <= 12 for q in e.atoms(sp.Rational))
        if b.unit:
            said = b.expr * sp.nsimplify(b.unit[0])
            if compare(si, said, b.text, True):
                return Mark(OK, "substitute", args)
            if compare(raw, b.expr, b.text, True):
                if simple and num(si) is not None and abs((num(si) or 0) / (num(said) or 1e-300) - 1) > 0.05 and any(self.known[n][0] != self.known[n][1] for n in names):
                    return Mark(BAD, "unit_convert", {"from": ", ".join(sorted(n for n in names if self.known[n][0] != self.known[n][1])), "to": b.unit_text}, f"Thay số chưa đổi đơn vị: theo đơn vị chuẩn phải là {show(self._tidy(si))}")
                return Mark(OK, "substitute", args)
            if only_si:
                return None
            ok = compare(raw, b.expr, b.text, True)
            return Mark(status="unchecked") if ok is None else Mark(BAD, "substitute", args, f"Thay số vào {show(e)} được {show(self._tidy(si))}, bài viết {b.text.strip()}")
        for v in (raw, si):
            for y in [b.expr, *b.alts]:
                if compare(v, y, b.text, op == "≈"):
                    return Mark(OK, "substitute", args)
        if compare(raw, b.expr, b.text, op == "≈") is None or compare(si, b.expr, b.text, op == "≈") is None:
            return Mark()
        return Mark(BAD, "substitute", args, f"Thay số vào {show(e)} được {show(self._tidy(raw))}, bài viết {b.text.strip()} = {show(self._tidy(b.expr))}")

    def _unit(self, name: str, s: Side) -> Optional[Mark]:
        """Đơn vị ghi sau kết quả có hợp với đại lượng không (chỉ Vật lí)."""
        if not self.subject.startswith("PHYS") or not s.unit or s.unit[1] == NODIM:
            return None
        base = name.split("_")[0]
        allowed = formulas.DIMS.get(base)
        if allowed and s.unit[1] not in allowed and NODIM not in allowed:
            return Mark(BAD, "unit_wrong", {"sym": base, "unit": s.unit_text, "right": formulas.UNIT_NAME.get(base, "")}, f"{base} không đo bằng {s.unit_text}")
        return None

    def _remember(self, c: Clause, tainted: bool) -> None:
        s0, last = c.sides[0].expr, c.sides[-1]
        if not isinstance(s0, sp.Symbol) or last.expr is None or last.expr.free_symbols:
            return
        f = sp.nsimplify(last.unit[0]) if last.unit else 1
        self.known[str(s0)] = (last.expr, last.expr * f, tainted)

    # -------------------------------------------------------------- dạng riêng của Toán
    def _math_special(self, i: int, c: Clause, name: str) -> Optional[List[Mark]]:
        s0, rest = c.sides[0], c.sides[1:]
        exprs = [s.expr for s in rest if s.expr is not None]
        if name in ("Delta_", "Delta_p") and self.chains:
            last = next((e for e in reversed(exprs) if not e.free_symbols), None)
            chain = list(self.chains.values())[-1]
            if last is not None:
                got = []
                for r in chain.residuals:
                    p = sp.Poly(sp.expand(r), chain.var) if sp.expand(r).is_polynomial(chain.var) else None
                    if p is not None and p.degree() == 2:
                        got.append(p.discriminant() / (4 if name == "Delta_p" else 1))
                if got:
                    if any(compare(g, last, rest[-1].text, True) for g in got):
                        self._remember(c, chain.tainted)
                        return [Mark(OK, "delta", {"tainted": "1"} if chain.tainted else {})]
                    self._remember(c, True)
                    return [Mark(BAD, "delta", {}, f"Biệt thức đúng là {show(got[-1])}, bài viết {show(last)}")]
        m = re.fullmatch(r"([fgy])_(prime|second)", name)
        if m:
            fn = self.defs.get({"f": "f_fn", "g": "g_fn", "y": "y"}[m.group(1)])
            if fn is not None and len(fn.free_symbols) == 1:
                x = next(iter(fn.free_symbols))
                true = self.defs[name] if name in self.taint else sp.diff(fn, x, 1 if m.group(2) == "prime" else 2)
                self.defs[name] = true
                ev = [e for e in exprs]
                if len(ev) == 1 and not ev[0].free_symbols and not getattr(true, "is_number", False):  # y' = 0: giải phương trình
                    return self._equations(i, [Clause(c.text, ["="], [Side("", true), rest[0]])])
                for e in ev:
                    ok = formulas.same(true, e)
                    if ok is False:
                        self.defs[name] = ev[-1]
                        self.taint.add(name)
                        return [Mark(BAD, "derivative", {}, f"Đạo hàm đúng là {show(sp.expand(true))}, bài viết {show(e)}")]
                    if ok is None:
                        return [Mark()]
                return [Mark(OK, "derivative")] if ev else [Mark()]
            if name in self.defs or not exprs:
                return None
        if s0.expr is not None and isinstance(s0.expr, sp.Function) and s0.expr.func.__name__ in ("f_at", "g_at", "y_at") and exprs:
            fn = self.defs.get({"f_at": "f_fn", "g_at": "g_fn", "y_at": "y"}[s0.expr.func.__name__])
            last = rest[-1]
            if fn is None or len(fn.free_symbols) != 1 or last.expr is None or last.expr.free_symbols:
                return [Mark()]
            true = fn.subs(next(iter(fn.free_symbols)), s0.expr.args[0])
            ok = compare(true, last.expr, last.text, "≈" in c.ops)
            return [Mark(OK if ok else BAD if ok is False else "unchecked", "evaluate", {}, "" if ok else f"Giá trị đúng là {show(true)}, bài viết {show(last.expr)}")]
        for k, s in enumerate(c.sides):  # nguyên hàm: đạo hàm của kết quả phải ra lại hàm dưới dấu tích phân
            if s.expr is not None and s.expr.atoms(sp.Function) and any(f.func.__name__ == "antideriv" for f in s.expr.atoms(sp.Function)):
                node = next(f for f in s.expr.atoms(sp.Function) if f.func.__name__ == "antideriv")
                ans = c.sides[-1]
                if s.expr != node or ans.expr is None or ans is s:
                    return [Mark()]
                body, x = node.args
                if formulas.same(sp.diff(ans.expr, x), body) is False:
                    return [Mark(BAD, "antiderivative", {}, f"Đạo hàm của {show(ans.expr)} là {show(sp.diff(ans.expr, x))}, không phải {show(body)}")]
                if not (ans.expr.free_symbols - body.free_symbols):
                    return [Mark("warn", "missing_c")]
                return [Mark(OK, "antiderivative")]
        if re.search(r"∫|\\int", s0.text) and s0.expr is not None and not s0.expr.free_symbols or (name and re.search(r"∫|\\int", rest[0].text) and rest[0].expr is not None and not rest[0].expr.free_symbols):
            true = s0.expr if not name else rest[0].expr
            for s in (rest if not name else rest[1:]):
                if s.expr is None or s.expr.free_symbols:
                    continue
                if compare(true, s.expr, s.text, "≈" in c.ops) is False and not self._any_alt(true, s):
                    return [Mark(BAD, "integral", {}, f"Tích phân bằng {show(true)}, bài viết {show(s.expr)}")]
            return [Mark(OK if all(s.expr is not None for s in rest) else "unchecked", "integral")]
        if re.match(r"\s*\\?lim", s0.text) and s0.expr is not None:
            last = rest[-1].expr
            ok = None if last is None else (last == s0.expr or compare(s0.expr, last, rest[-1].text, False))
            return [Mark(OK if ok else BAD if ok is False or (last is not None and (last.is_infinite or s0.expr.is_infinite)) else "unchecked", "limit", {}, "" if ok else f"Giới hạn đúng là {show(s0.expr)}")]
        m = re.fullmatch(r"\s*[Pp]\s*\(\s*¦?[^()=]*\)\s*", s0.text)
        if m and self.subject.startswith("MATH"):
            nums = [s for s in rest if s.expr is not None and not s.expr.free_symbols]
            for a, b in zip(nums, nums[1:]):
                if self._match(a, b, "≈" if "≈" in c.ops else "=") is False:
                    return [Mark(BAD, "arith_frac", {}, f"{a.text} khác {b.text}")]
            v = num(nums[-1].expr) if nums else None
            if v is not None and not 0 <= v <= 1:
                return [Mark(BAD, "probability", {}, "Xác suất phải nằm từ 0 đến 1")]
            return [Mark()]
        m = re.fullmatch(r"([a-z])_(\d+)", name)
        if m and exprs and self.subject.startswith("MATH"):  # u_5 = u_1 + 4d ; u_5 = u_1.q^4
            first, n = sp.Symbol(f"{m.group(1)}_1"), int(m.group(2))
            e = exprs[0]
            if first in e.free_symbols and len(e.free_symbols) == 2 and n > 1:
                r = next(iter(e.free_symbols - {first}))
                if str(r) in ("d", "q"):
                    true = first + (n - 1) * r if str(r) == "d" else first * r ** (n - 1)
                    if formulas.same(true, e) is False:
                        return [Mark(BAD, "sequence", {"n": m.group(2)}, f"Đúng ra là {show(true)}")]
        got = self._vector(c, s0)
        return got

    @staticmethod
    def _any_alt(v: Any, s: Side) -> bool:
        return any(compare(v, y, s.text, False) for y in s.alts)

    def _vector(self, c: Clause, s0: Side) -> Optional[List[Mark]]:
        """Tọa độ: A(1; 2; 3), AB = (…). Vectơ bằng ngọn trừ gốc."""
        m = re.fullmatch(r"\s*([A-Z])([A-Z])\s*", s0.text)
        if not m or not self.subject.startswith("MATH"):
            return None
        tuples = [self._tuple(s.text) for s in c.sides[1:]]
        if not tuples or tuples[-1] is None:
            return None
        a, b = self.points.get(m.group(1)), self.points.get(m.group(2))
        self.points[m.group(1) + m.group(2)] = tuples[-1]
        if not a or not b or len(a) != len(b):
            return [Mark()]
        true = tuple(q - p for p, q in zip(a, b))
        for t in tuples:
            if t is not None and (len(t) != len(true) or any(sp.simplify(u - v) != 0 for u, v in zip(t, true))):
                back = len(t) == len(true) and all(sp.simplify(u + v) == 0 for u, v in zip(t, true))
                return [Mark(BAD, "vector_order" if back else "vector", {}, f"Vectơ đúng là ({'; '.join(show(v) for v in true)})")]
        return [Mark(OK, "vector")]

    def _tuple(self, text: str) -> Optional[Tuple[Any, ...]]:
        m = re.fullmatch(r"\s*\(([^()]*(?:\([^()]*\)[^()]*)*)\)\s*", text)
        if not m or not re.search(r"[;,]", m.group(1)):
            return None
        vals = [parse(x, self.subject) for x in re.split(r"\s*[;,]\s*", m.group(1))]
        return tuple(vals) if 2 <= len(vals) <= 3 and all(v is not None for v in vals) else None

    # -------------------------------------------------------------- phương trình, hệ
    def _values(self, e: Any, var: str) -> Optional[FrozenSet[Any]]:
        """Giá trị ở vế phải của "x = …": số, hoặc họ nghiệm có k2π (lấy các nghiệm trong [0; 2π))."""
        ks = [v for v in e.free_symbols if str(v) in ("k", "n", "l")]
        if not e.free_symbols:
            return frozenset([e])
        if len(ks) == 1 and e.free_symbols == set(ks) and e.has(sp.pi):
            out = set()
            for k in range(-9, 10):
                v = sp.nsimplify(e.subs(ks[0], k)) if False else e.subs(ks[0], k)
                x = num(v)
                if x is not None and -1e-9 <= x < 2 * 3.141592653589793 - 1e-9:
                    out.add(v)
            return frozenset(out)
        return None

    def _equations(self, i: int, cs: List[Clause]) -> List[Mark]:
        by: Dict[str, List[Tuple[Any, Optional[FrozenSet[Any]], bool, Any]]] = {}
        out: List[Mark] = []
        for c in cs:
            sides = [s.expr for s in c.sides]
            pm = "±" in c.text
            if pm:  # x = (5 ± 1)/2
                a, b = (self._stage_pm(c, sg) for sg in "+-")
                if a is None or b is None:
                    out.append(Mark())
                    continue
                name = str(a[0])
                by.setdefault(self._var(name), []).append((None, frozenset([a[1], b[1]]), True, None))
                continue
            if any(e is None for e in sides) or len(sides) != 2:
                out.append(Mark())
                continue
            left, right = sides
            left, right = (e.subs({sp.Symbol(k): v for k, v in self.defs.items() if k in ("f_prime", "y_prime", "f_fn") or (k == "y" and not self.system)}) for e in (left, right))
            res = left - right
            syms = sorted(res.free_symbols, key=str)
            ks = {s for s in syms if str(s) in ("k", "n", "l")}
            if isinstance(left, sp.Symbol):
                vals = self._values(right, str(left))
                if vals is not None:
                    by.setdefault(self._var(str(left)), []).append((res, vals, True, None))
                    continue
            free = [s for s in syms if s not in ks or not res.has(sp.pi)]
            if len(free) == 1 and len(syms) == 1:
                x = free[0]
                by.setdefault(self._var(str(x)), []).append((res, solve_set(res, x), False, c))
            elif not syms:
                ok = compare(left, right, c.sides[1].text, "≈" in c.ops)
                out.append(Mark(OK, "arith") if ok else Mark(BAD, "arith", {}, f"{show(left)} khác {show(right)}") if ok is False else Mark())
            else:
                out.append(self._system(res, free))
        for var, items in by.items():
            out.append(self._one_unknown(i, var, items))
        return out

    def _stage_pm(self, c: Clause, sign: str) -> Optional[Tuple[Any, Any]]:
        cc = clauses(c.text.replace("±", sign), self.subject)
        try:
            s = cc[0][0].sides
            return (s[0].expr, s[-1].expr) if isinstance(s[0].expr, sp.Symbol) and s[-1].expr is not None and not s[-1].expr.free_symbols else None
        except IndexError:
            return None

    def _var(self, name: str) -> str:
        b = re.sub(r"_[12345]$", "", name)
        return b if b != name and (b in self.chains or b in "xyzt") else name

    def _system(self, res: Any, free: List[Any]) -> Mark:
        """Phương trình nhiều ẩn: gom thành hệ; đủ phương trình thì giải, mọi phương trình sau phải nhận nghiệm đó."""
        if not self.subject.startswith("MATH") and self.subject:
            return Mark()
        if self.solutions:
            hits = [abs(num(res.subs(s)) or 0) < 1e-7 if num(res.subs(s)) is not None else None for s in self.solutions]
            if all(h is None for h in hits):
                return Mark()
            return Mark(OK, "system") if any(hits) else Mark(BAD, "system", {}, "Nghiệm của hệ ban đầu không thỏa phương trình này")
        for old in self.system:
            if old.free_symbols == res.free_symbols:
                r = sp.simplify(old / res) if res != 0 else None
                if r is not None and r.is_number and r != 0:
                    return Mark(OK, "transform")
        if len(free) > 3 or len(self.system) >= 4:
            return Mark()
        self.system.append(res)
        unknown = sorted({v for e in self.system for v in e.free_symbols}, key=str)
        if len(self.system) >= len(unknown):
            try:
                sols = sp.solve(self.system, unknown, dict=True)
            except Exception:
                sols = []
            if sols and all(len(s) == len(unknown) and all(num(v) is not None for v in s.values()) for s in sols):
                self.solutions = sols
        return Mark(neutral=True, rule="given")

    def _empty(self, i: int) -> Mark:
        if not self.chains:
            return Mark()
        c = list(self.chains.values())[-1]
        if any(self.known.get(d, (0, 0, False))[2] for d in ("Delta_", "Delta_p")):  # kết luận theo biệt thức đã tính sai
            return Mark(OK, "transform", {"tainted": "1"})
        if not c.root:
            c.solved[i] = frozenset()
            return Mark(OK, "transform", {"tainted": "1"} if c.tainted else {})
        return Mark(BAD, "no_root", {}, f"Phương trình vẫn có nghiệm {self._names(c.root, c.var)}")

    @staticmethod
    def _names(vals: FrozenSet[Any], var: Any) -> str:
        return " hoặc ".join(f"{var} = {show(v)}" for v in sorted(vals, key=lambda v: num(v) or 0)) or "vô nghiệm"

    def _one_unknown(self, i: int, var: str, items: List[Tuple[Any, Optional[FrozenSet[Any]], bool, Any]]) -> Mark:
        solved = all(s for _, _, s, _ in items)
        if any(v is None for _, v, _, _ in items):
            return Mark()
        got: FrozenSet[Any] = frozenset(v for _, vs, _, _ in items for v in vs)
        res = items[0][0]
        x = sp.Symbol(var)
        if self.solutions and any(str(v) == var for v in self.solutions[0]):
            vals = frozenset(s[next(v for v in s if str(v) == var)] for s in self.solutions)
            ok = subset(got, vals) if solved else bool(got) and any(any(_close(a, b) for b in got) for a in vals)
            c = self.chains.get(var)
            if c is not None and c.tainted:
                return Mark(OK, "transform", {"tainted": "1"}) if subset(got, c.ref) else Mark(BAD, "transform", {}, "")
            if ok:
                return Mark(OK, "system")
            self.chains[var] = Chain(x, vals, got, res, tainted=True)
            # các ẩn còn lại tính theo ẩn sai này: không bắt lỗi thêm
            self.solutions = None
            return Mark(BAD, "system", {}, f"Hệ cho {self._names(vals, x)}, bài viết {self._names(got, x)}")
        c = self.chains.get(var)
        if self.reject and solved:
            self.rejected += list(got)
            if c is not None:
                c.solved[i] = got
            return Mark(neutral=True)
        if c is None or (c.solved and not solved and not same_set(got, c.ref) and not c.pending):
            if solved:
                self._keep_value(var, got, False)
                return Mark(neutral=True, rule="given")
            self.chains[var] = Chain(x, got, got, res, radical=_risky(res), residuals=[r for r, *_ in items if r is not None], tainted=bool({"f_prime", "y_prime"} & self.taint))
            if self.chains[var].tainted:
                return Mark(OK, "transform", {"tainted": "1"})
            return Mark(neutral=True, rule="given")
        args = {"tainted": "1"} if c.tainted else {}
        c.residuals += [r for r, _, s, _ in items if r is not None and not s]
        if solved:
            c.solved[i] = got
            self._keep_value(var, got, c.tainted)
        if same_set(got, c.ref):
            c.pending.clear()
            c.radical = c.radical or _risky(res)
            c.residual = res if res is not None else c.residual
            return Mark(OK, "transform", args)
        if got and subset(got, c.ref):
            c.pending.append((i, got))
            return Mark(OK, "transform", args)
        if self.case or self.sub_var:
            return Mark()
        if subset(c.ref, got):
            if c.radical and not solved:
                c.ref, c.residual = got, res
                return Mark(OK, "consequence", args)
            if not c.ref and solved:
                pass
            elif not solved:
                c.ref, c.residual = got, res
                return Mark()
        if solved and subset(got, self._by_wrong_delta(c)):
            c.ref, c.tainted = self._by_wrong_delta(c), True
            return Mark(OK, "transform", {"tainted": "1"})
        rule = self._diagnose(c, res, got, solved, x, items[0][3])
        detail = f"Dòng trên cho {self._names(c.ref, x)}, còn dòng này cho {self._names(got, x)}; hai dòng không cùng nghiệm"
        c.ref, c.residual, c.tainted = got, res, True
        c.pending.clear()
        return Mark(BAD, rule, {}, detail)

    def _by_wrong_delta(self, c: Chain) -> FrozenSet[Any]:
        """Nghiệm tính đúng công thức nhưng theo biệt thức sai ở dòng trên."""
        out = set()
        for name in ("Delta_", "Delta_p"):
            d = self.known.get(name)
            if not d or not d[2]:
                continue
            for r in c.residuals:
                p = sp.Poly(sp.expand(r), c.var) if sp.expand(r).is_polynomial(c.var) else None
                if p is not None and p.degree() == 2:
                    a, b = p.all_coeffs()[:2]
                    s = sp.sqrt(d[0] * (4 if name == "Delta_p" else 1))
                    out |= {(-b + s) / (2 * a), (-b - s) / (2 * a)}
        return frozenset(v for v in out if num(v) is not None)

    def _keep_value(self, var: str, got: FrozenSet[Any], tainted: bool) -> None:
        if len(got) == 1:
            v = next(iter(got))
            self.known[var] = (v, v, tainted)

    def _flips(self, text: str) -> List[str]:
        """Các cách đổi dấu đúng một số hạng của một vế."""
        depth, cuts = 0, []
        for k, ch in enumerate(text):
            depth += (ch in "([{") - (ch in ")]}")
            if depth == 0 and ch in "+-" and text[:k].strip() and text[:k].rstrip()[-1] not in "*/^+-":
                cuts.append(k)
        t = text.strip()
        return [t[1:] if t.startswith("-") else "-" + text] + [text[:k] + ("-" if text[k] == "+" else "+") + text[k + 1:] for k in cuts]

    def _diagnose(self, c: Chain, res: Any, got: FrozenSet[Any], solved: bool, x: Any, line: Any = None) -> str:
        """Đoán kiểu sai: thử sửa đúng một chỗ xem có khớp lại dòng trên không."""
        prev = c.residual
        try:
            if isinstance(line, Clause) and len(line.text) < 80:
                for k, side in enumerate(line.sides):
                    for t in self._flips(side.text):
                        e = parse(t, self.subject)
                        s = solve_set(e - line.sides[1 - k].expr, x) if e is not None and len(line.sides) == 2 else None
                        if s is not None and same_set(s, c.ref):
                            return "sign_move"
            if prev is not None and solved and len(got) == 1:
                p = sp.Poly(sp.expand(prev), x)
                if p.degree() == 1:
                    a, b = p.all_coeffs()
                    v = next(iter(got))
                    if any(sp.simplify(v - w) == 0 for w in (-b - a, a / -b if b else x, -b * a)):
                        return "divide"
                    if sp.simplify(v - b / a) == 0:
                        return "sign_move"
                if p.degree() == 2 and p.all_coeffs()[1] == 0:
                    return "square_root"
            if prev is not None and prev.has(sp.log):
                return "log_rule"
            if prev is not None and any(p.exp == 2 and p.base.is_Add for p in prev.atoms(sp.Pow)):
                return "square_sum"
        except Exception:
            pass
        return "roots" if solved else "transform"

    def _close_chains(self, part: Dict[str, Any]) -> None:
        """Hết ý mới biết có mất nghiệm hay còn nghiệm ngoại lai không."""
        if self.ineq_root and self.ineq_root[1] and self.ineq_last and "ineq" not in self.taint:
            (root, _), (at, s) = self.ineq_root, self.ineq_last
            if s != root and root.is_subset(s) and not any(_CASE.search(plain_words(self.lines[k])) for k in range(part["from"], part["to"] + 1)):
                self.marks[at] = Mark(BAD, "domain", {}, f"Tập nghiệm đúng là {show(root)}, bài viết {show(s)}")
        for c in self.chains.values():
            done = frozenset(v for s in c.solved.values() for v in s)
            if not c.solved:
                continue
            free = [v for v in c.root if not any(_close(v, r) for r in self.rejected)]
            kept = [v for v in done if not any(_close(v, r) for r in self.rejected)]
            if c.tainted:
                continue
            if not subset(frozenset(kept), c.root):  # có nghiệm ngoại lai: xem kết luận cuối đã bỏ nó chưa
                kept = list(c.concluded(self.rejected))
            extra = [v for v in kept if not any(_close(v, r) for r in c.root)]
            last = max(c.solved)
            if extra:
                self.marks[last] = Mark(BAD, "extraneous", {}, f"Thay {self._names(frozenset(extra), c.var)} vào phương trình đầu không thỏa")
                continue
            missing = [v for v in free if not any(_close(v, r) for r in kept)]
            if missing and kept and not self.sub_var:
                text = [self.problem] + [self.lines[k] for k in range(part["from"], part["to"] + 1)]
                # góc của hình (α, góc A), ẩn đã cho dương, độ dài: nghiệm bị bỏ có thể đúng là phải bỏ
                if _ANGLE.fullmatch(str(c.var)) or any(re.search(rf"(?<![A-Za-z]){re.escape(str(c.var))}\s*(?:>|≥|\\geq?(?![a-z]))\s*0", t) or _LENGTH.search(plain_words(t)) for t in text):
                    self.marks[last] = Mark()
                    continue
                if not self.subject.startswith("MATH") and self.subject or _PEOPLE.search(self.problem) or self.rejected or any(_CASE.search(plain_words(self.lines[k])) for k in range(part["from"], part["to"] + 1)):
                    self.marks[last] = Mark()
                    continue
                at = c.pending[0][0] if c.pending else last
                rule = "missing_family" if c.residual is not None and any(s.has(sp.pi) for s in c.root) else "lost_root"
                self.marks[at] = Mark(BAD, rule, {}, f"Phương trình có {self._names(c.root, c.var)} nhưng bài chỉ còn {self._names(frozenset(kept), c.var)}: bị mất nghiệm")
                for k in range(at + 1, part["to"] + 1):
                    if self.marks[k].status == OK:
                        self.marks[k].args["tainted"] = "1"

    # -------------------------------------------------------------- bất phương trình
    def _rel_set(self, c: Clause) -> Optional[Tuple[Any, Any, bool]]:
        es = [s.expr for s in c.sides]
        if any(e is None for e in es):
            return None
        syms = {v for e in es for v in e.free_symbols}
        if len(syms) != 1:
            return None
        x = next(iter(syms))
        out = sp.S.Reals
        try:
            for a, op, b in zip(es, c.ops, es[1:]):
                if op not in _CMP:
                    return None
                rel = _CMP[op](a, b)
                if rel in (sp.true, sp.false):
                    continue
                out = out.intersect(sp.solve_univariate_inequality(rel, x, relational=False))
        except Exception:
            return None
        solved = all(e == x or not e.free_symbols for e in es)
        return x, out, solved

    def _inequality(self, i: int, c: Clause) -> List[Mark]:
        got = self._rel_set(c)
        if got is None:
            return [Mark()]
        x, s, solved = got
        return [self._region(s, solved, c)]

    def _pieces(self, sets: List[Any]) -> Mark:
        for s in (sp.Union(*sets), sp.Intersection(*sets)):
            if any(sp.simplify(t.symmetric_difference(s)) == sp.S.EmptySet for t, _ in self.ineqs):
                return self._region(s, True, None)
        both = sp.Intersection(*sets)
        return self._region(sp.Union(*sets) if both is sp.S.EmptySet else both, True, None)

    def _region(self, s: Any, solved: bool, c: Optional[Clause]) -> Mark:
        eq = lambda a, b: a == b or (sp.simplify(a.symmetric_difference(b)) == sp.S.EmptySet)
        if not self.ineqs:
            if solved:
                return Mark(neutral=True, rule="given")
            self.ineqs = [(s, c)]
            self.ineq_root = (s, c is not None and any(e.expr is not None and _risky(e.expr) for e in c.sides))
            return Mark(neutral=True, rule="given")
        args = {"tainted": "1"} if "ineq" in self.taint else {}
        if solved:
            self.ineq_last = (self.i, s)
        for t, _ in self.ineqs:
            if eq(t, s):
                if len(self.ineqs) == 1:
                    self.ineqs = [(s, c)]
                return Mark(OK, "inequality", args)
        alls = sp.Intersection(*[t for t, _ in self.ineqs])
        if len(self.ineqs) > 1 and eq(alls, s):
            return Mark(OK, "inequality", args)
        t, old = self.ineqs[-1]
        rule = ""
        if eq(t.closure, s.closure):
            rule = "endpoint"
        elif c is not None:
            flip = {"<": ">", ">": "<", "≤": "≥", "≥": "≤"}
            other = self._rel_set(Clause(c.text, [flip.get(o, o) for o in c.ops], c.sides))
            if other and eq(other[1].closure, t.closure):
                rule = "flip"
            elif len(c.sides) == 2 and all(e.expr is not None for e in c.sides):
                for k, side in enumerate(c.sides):
                    for term in sp.Add.make_args(sp.expand(side.expr)):
                        sides = list(c.sides)
                        sides[k] = Side("", side.expr - 2 * term)
                        o2 = self._rel_set(Clause("", c.ops, sides))
                        if o2 and eq(o2[1], t):
                            rule = "sign_move"
        if solved and s is not sp.S.Reals and s.is_subset(t) and not rule and len(self.ineqs) == 1 and isinstance(t, sp.Union):
            return Mark()  # mới viết một phần của hợp hai khoảng
        if rule or (solved and len(self.ineqs) == 1):
            self.taint.add("ineq")
            self.ineqs = [(s, c)]
            return Mark(BAD, rule or "region", {}, f"Dòng trên cho tập nghiệm {show(t)}, dòng này cho {show(s)}")
        self.ineqs.append((s, c))
        return Mark()

    def _interval(self, text: str) -> List[Mark]:
        """S = {2; 3}; x ∈ (1; 3); x ∈ (−∞; 1) ∪ [2; +∞)"""
        t = re.sub(r"^.*?(?:∈|=)", "", text) if re.search(r"∈|=", text) else text
        t = t.replace("¦", "").strip()
        m = re.fullmatch(r"⟨(.*)⟩", t)
        if m or t == "∅":
            vals = [parse(v, self.subject) for v in re.split(r"[;,]\s*", m.group(1))] if m else []
            if any(v is None or v.free_symbols for v in vals) or not self.chains:
                return [Mark()]
            var, c = list(self.chains.items())[-1]
            got = frozenset(vals)
            kept = [v for v in c.root if not any(_close(v, r) for r in self.rejected)]
            if c.tainted:
                return [Mark(OK, "transform", {"tainted": "1"})] if same_set(got, c.ref) else [Mark()]
            if same_set(got, frozenset(kept)) or same_set(got, c.root):
                c.solved[self.i] = got
                return [Mark(OK, "transform")]
            if self.rejected or self.sub_var:
                return [Mark()]
            return [Mark(BAD, "extraneous" if subset(frozenset(kept), got) else "lost_root", {}, f"Tập nghiệm đúng: {self._names(frozenset(kept), c.var)}")]
        pieces = []
        for p in t.split("∪"):
            m = re.fullmatch(r"\s*([(\[])\s*(.+?)\s*[;,]\s*(.+?)\s*([)\]])\s*", p)
            if not m:
                return [Mark()]
            a, b = parse(m.group(2).replace("+", "") if "oo" in m.group(2) or "∞" in m.group(2) else m.group(2), self.subject), parse(m.group(3).lstrip("+"), self.subject)
            if a is None or b is None or a.free_symbols or b.free_symbols:
                return [Mark()]
            pieces.append(sp.Interval(a, b, m.group(1) == "(", m.group(4) == ")"))
        if not self.ineqs:
            return [Mark(neutral=True)]
        return [self._region(sp.Union(*pieces), True, None)]


def _risky(res: Any) -> bool:
    """Biến đổi tiếp từ đây có thể sinh nghiệm ngoại lai: có căn, mẫu chứa ẩn, logarit, trị tuyệt đối."""
    if res is None:
        return False
    return bool(res.has(sp.log, sp.Abs) or any(not p.exp.is_integer or p.exp.is_negative for p in res.atoms(sp.Pow) if p.base.free_symbols))


def guess_subject(lines: List[str], subject: str, problem: str) -> str:
    s = (subject or "").upper()
    if s[:4] in ("MATH", "PHYS", "CHEM", "BIOL"):
        return s
    text = " ".join(lines) + " " + problem
    if science.has_reaction(text) or re.search(r"\bmol\b|n_\{?\\?t?e?x?t?\{?[A-Z][a-z]?", text):
        return "CHEMISTRY"
    if science.has_cross(text) or re.search(r"kiểu gen|kiểu hình|nuclêôtit|nucleotit|mARN|ADN", text, re.I):
        return "BIOLOGY"
    if re.search(r"m/s|\bkm/h|\\text\{\s*(?:N|J|W|V|A|kg|Hz|Pa)\s*\}|\d\s*(?:N|J|W|V|Hz|Pa|kg|Ω)\b", text):
        return "PHYSICS"
    return "MATH"
