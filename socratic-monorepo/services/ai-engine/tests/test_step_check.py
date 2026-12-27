"""Máy chấm trên bộ đề Toán, Lí, Hóa, Sinh (tests/grade_cases): bắt đúng dòng sai, đúng kiểu sai, không báo oan; hướng dẫn đủ sâu và không lộ kết quả."""
import json
import re

import pytest

from grade_cases import load
from routers import grade_steps as gs
from step_check import check_lines
from step_check.formulas import BY_ID
from step_check.guides import CONCEPT, G, MISSING

CASES = load()
WANT = {"+": {"ok"}, ".": {"ok", "unchecked"}, "S": {"error"}, ">": {"carry", "unchecked"}, "s": {"unchecked", "warn"}, "~": {"warn"}}
by_id = {c["id"]: c for c in CASES}


def grade(case, ai=None):
    req = gs.GradeStepsRequest(lines=[gs.GradeLine(latex=x) for x in case["lines"]], subject=case["subject"], problem=case["problem"])
    return gs.merge(req, gs.machine_report(req.lines, req.subject, req.problem), ai)


def test_bo_de_du_rong():
    assert len(by_id) == len(CASES) >= 200
    for s, n in {"MATH": 70, "PHYSICS": 50, "CHEMISTRY": 40, "BIOLOGY": 35}.items():
        mine = [c for c in CASES if c["subject"] == s]
        assert len(mine) >= n and {"NB", "TH", "VD"} <= {c["level"] for c in mine}
        assert len({r for c in mine for r in c["rules"] if r}) >= 4  # nhiều kiểu sai


@pytest.mark.parametrize("case", CASES, ids=[c["id"] for c in CASES])
def test_tung_bai(case):
    marks = gs.machine_report([gs.GradeLine(latex=x) for x in case["lines"]], case["subject"], case["problem"])["marks"]
    out = grade(case)
    for i, (want, rule) in enumerate(zip(case["marks"], case["rules"])):
        m, line = marks[i], case["lines"][i]
        assert m.status in WANT[want] or (want == "s" and m.rule == "arith_only"), f"{line}: {m}"
        assert not rule or m.rule == rule, f"{line}: {m}"
        step = out["steps"][i]
        if want == "s":
            assert step["status"] != "ok", line  # máy không được khen dòng sai mà nó không hiểu
        if want in "S~":
            assert len(step["ask"]) >= 3 and step["theory"] and len(step["explain"]) > 40, line
            told = " ".join([step["title"], step["explain"], *step["ask"], *step["theory"]])
            assert not re.search(r"\{(?:sub|other|metal|elements|unit|sym|right)\}", told), told
            for ans in re.split(r"[;,] ", case["answer"]):
                assert not gs._leaks(told, ans, case["problem"] + "\n".join(case["lines"])), told


def test_huong_dan_du_chi_tiet_va_don_vi_bang_ki_hieu():
    for rule, g in [*G.items(), ("concept", CONCEPT), ("missing", MISSING)]:
        assert len(g.ask) >= (1 if rule == "formula" else 3), rule
        assert rule == "formula" or all(len(q) >= 40 for q in g.ask), rule
    text = json.dumps([list(G.values()), [[f.ask, f.theory] for f in BY_ID.values()]], ensure_ascii=False)
    assert not re.search(r"mét trên giây|mol trên lít|gam trên mol|niutơn trên", text)


def test_cham_tung_y_va_ca_bai():
    out = grade(by_id["T45"])
    assert [(p["label"], p["status"]) for p in out["parts"]] == [("a", "ok"), ("b", "error"), ("c", "ok")]
    assert out["final_correct"] is False and out["parts"][1]["first_error"] == out["first_error"] == 3
    assert grade(by_id["T08"])["parts"][0]["status"] == "ok" and grade(by_id["T08"])["final_correct"] is True
    chain = grade(by_id["L32"])  # sai công thức gia tốc, vận tốc tính đúng theo gia tốc sai
    assert [s["status"] for s in chain["steps"]][1:] == ["error", "carry"] and "bước 2" in chain["steps"][2]["ask"][0]


def test_de_chep_tren_bang_khong_bi_cham():
    lines = [r"\text{Bài 1: Giải phương trình } 2x + 3 = 7", r"\text{Giải:}", "2x = 7 + 3", "x = 5"]
    out = gs.merge(req := gs.GradeStepsRequest(lines=[gs.GradeLine(latex=x) for x in lines]), gs.machine_report(req.lines), None)
    assert [s["status"] for s in out["steps"][:2]] == ["unchecked", "unchecked"] and out["steps"][0]["neutral"]


def test_ai_bi_loc_cau_lo_ket_qua_va_khong_lat_duoc_may():
    case = by_id["T02"]
    ai = {"final_correct": True, "summary": "Cần ôn quy tắc chuyển vế.", "parts": [{"label": "", "correct": False, "note": "Xem lại dấu."}], "steps": [
        {"index": 0, "status": "ok"},
        {"index": 1, "status": "ok", "corrected": "2x = 4", "explain": "Số 3 đổi vế nhưng giữ dấu cộng. Đúng ra 2x = 4.", "ask": ["Có phải 2x = 4 không?", "Trước khi chuyển vế, số 3 mang dấu gì?"], "theory": ["$A + B = C$ thì $A = C - B$"]},
        {"index": 2, "status": "ok"}, {"index": 3, "status": "ok"}]}
    out = grade(case, ai)
    s = out["steps"][1]
    assert s["status"] == "error" and s["source"] == "machine" and s["corrected"] == "2x = 4"  # dòng đúng chỉ để giáo viên xem
    told = " ".join([s["explain"], *s["ask"], *s["theory"]])
    assert "2x = 4" not in told and "giữ dấu cộng" in told and "số 3 mang dấu gì" in told and len(s["ask"]) >= 3
    assert out["final_correct"] is False and out["steps"][2]["status"] == "carry"


def test_ai_duoc_bat_loi_may_khong_thay():
    case = by_id["S26"]  # phép cộng đúng nhưng phải nhân xác suất
    assert grade(case)["steps"][1]["status"] == "unchecked" and "Phép tính" in grade(case)["steps"][1]["explain"]
    ai = {"final_correct": False, "summary": "", "steps": [{"index": 0, "status": "ok"}, {"index": 1, "status": "error", "kind": "concept", "title": "Nhầm quy tắc cộng", "explain": "Hai lần sinh độc lập."}]}
    out = grade(case, ai)
    assert out["steps"][1]["status"] == "error" and len(out["steps"][1]["ask"]) >= 3
    ok = by_id["T08"]  # biến đổi đã chứng minh đúng thì AI không được bắt lỗi oan
    ai = {"steps": [{"index": i, "status": "error", "kind": "calculation"} for i in range(5)]}
    assert grade(ok, ai)["steps"][1]["status"] == "ok"


def test_khong_chay_ma_la_va_khong_treo():
    evil = ["__import__('os').system('echo x') = 1", "9**9**9**9 = 1", "(lambda: 1)() = 1", "x.__class__ = 2", r"99999999! = 1"]
    assert not [m for m in gs.machine_report([gs.GradeLine(latex=x) for x in evil])["marks"].values() if m.status == "ok"]


def test_doc_duoc_json_co_latex_mot_dau_gach():
    raw = r'''{"summary": "ok", "steps": [{"index": 0, "status": "error", "explain": "$\Delta = b^2$ và $\frac{a}{b}$, $\text{mol}$, $x \neq 1$, 10\%", "corrected": "a \\cdot b \rightarrow c", "fix": "dòng 1\nTa có \"x\""}]}'''
    s = gs._extract(raw)["steps"][0]
    assert s["explain"] == r"$\Delta = b^2$ và $\frac{a}{b}$, $\text{mol}$, $x \neq 1$, 10\%"
    assert s["corrected"] == r"a \cdot b \rightarrow c" and s["fix"] == 'dòng 1\nTa có "x"'


def test_nghiem_ngoai_lai_khong_chi_thang_nghiem_bi_loai():
    req = gs.GradeStepsRequest(lines=[gs.GradeLine(latex=x) for x in (r"\sqrt{x+3} = x - 3", "x + 3 = (x-3)^2", r"x = 1 \text{ hoặc } x = 6")], subject="MATH")
    ai = {"steps": [{"index": 2, "status": "error", "explain": "Nghiệm x = 1 không thỏa.", "ask": ["Vì sao loại x = 1?"], "corrected": "x = 6 + 0"}],
          "summary": "Em bình phương tốt. Kết quả đúng là x = 6 + 0.", "parts": [{"label": "", "correct": False, "note": "Cần thử lại nghiệm."}]}
    out = gs.merge(req, gs.machine_report(req.lines, "MATH", ""), ai)
    s = out["steps"][2]
    assert s["status"] == "error" and "x = 1" not in " ".join([s["explain"], *s["ask"], *s["theory"]])
    assert out["summary"] == "Em bình phương tốt." and out["parts"][0]["note"] == "Cần thử lại nghiệm."


def test_bai_dung_khong_bi_ai_gan_dau_oan():
    lines = [r"2\cos x - 1 = 0", r"\cos x = \frac{1}{2}", r"x = \frac{\pi}{3} + k2\pi \text{ hoặc } x = -\frac{\pi}{3} + k2\pi"]
    req = gs.GradeStepsRequest(lines=[gs.GradeLine(latex=x) for x in lines], subject="MATH")
    said = lambda st: {"steps": [{"index": 0, "status": "ok"}, {"index": 1, "status": "ok"}, {"index": 2, "status": st, "kind": "missing"}]}
    out = gs.merge(req, gs.machine_report(req.lines, "MATH", ""), said("warn"))
    assert [s["status"] for s in out["steps"]] == ["ok"] * 3 and out["parts"][0]["status"] == "ok"
    words = gs.GradeStepsRequest(lines=[gs.GradeLine(text=x) for x in ("Lá có diệp lục", "Nên lá màu xanh", "Vậy lá quang hợp được")], subject="BIOLOGY")
    out = gs.merge(words, gs.machine_report(words.lines, "BIOLOGY", ""), said("carry"))  # "sai theo dòng trên" khi không dòng nào sai
    assert out["steps"][2]["status"] == "ok"


@pytest.mark.parametrize("tail, bad", [
    ([r"\text{Vậy } x = 3"], None),
    ([r"S = \{3\}"], None),
    (["x_1 = 3", "x_2 = -1", r"\text{Vậy } x = 3"], None),
    ([], (3, "extraneous")),
    ([r"\text{Vậy } x = 3, x = -1"], (4, "extraneous")),
    ([r"\text{Vậy } x = -1"], (4, "extraneous")),
    (["x_1 = -1", "x_2 = 3"], (5, "extraneous")),  # kể rời từng nghiệm, chưa loại nghiệm nào
])
def test_ket_luan_da_bo_nghiem_ngoai_lai_thi_khong_bao_sai(tail, bad):
    lines = [r"\sqrt{2x+3} = x", "2x + 3 = x^2", "x^2 - 2x - 3 = 0", r"x = 3 \text{ hoặc } x = -1", *tail]
    got = check_lines(lines, "MATH")
    assert [(i, m.rule) for i, m in sorted(got["marks"].items()) if m.status == "error"] == ([bad] if bad else [])
    assert got["parts"][0]["final"] is (bad is None)


def test_bo_nghiem_ngoai_lai_nhung_bo_ca_nghiem_dung():
    got = check_lines([r"\frac{x(x-1)(x-2)}{x} = 0", "x(x-1)(x-2) = 0", r"x = 0 \text{ hoặc } x = 1 \text{ hoặc } x = 2", r"\text{Vậy } x = 1"], "MATH")
    assert "lost_root" in {m.rule for m in got["marks"].values() if m.status == "error"}


@pytest.mark.parametrize("subject, problem, lines", [
    ("MATH", "", [r"V=\frac{1}{3}.12.5=20"]),
    ("MATH", "", [r"S=\frac12.6.4=12"]),
    ("MATH", "", [r"(2+3).4=20"]),
    ("MATH", "", [r"\sqrt{4}.3=6"]),
    ("MATH", "", [r"S=\frac{(6+10).4}{2}=32"]),
    ("PHYSICS", "", [r"H=\frac{20}{200}.100=10\%"]),
    ("PHYSICS", "Vật m = 2 kg, v = 10 m/s", [r"W=\frac12.m.v^2=\frac12.2.10^2=100\ J"]),
    ("PHYSICS", "", [r"3,6.10^6\ J = 1\ kWh"]),
    ("PHYSICS", "", [r"W=2,5.10^3\ J=2,5\ kJ"]),
    ("PHYSICS", "", [r"F=2.10^3.2=4000\ N"]),
    ("MATH", "", [r"\sin\alpha=\frac12", r"\alpha=30^\circ"]),
    ("MATH", "Tam giác ABC có cos A = 0", [r"\cos A=0", r"A=90^\circ"]),
    ("MATH", "Cho x > 0. Tìm x biết x^2 = 25", [r"x^2=25", r"x=5"]),
    ("MATH", "", [r"x^2=25, x>0", r"x=5"]),
    ("MATH", "", [r"x^2=25", r"\text{Vì x là độ dài cạnh nên } x=5"]),
])
def test_khong_bao_oan_dau_cham_nhan_va_nghiem_da_loai(subject, problem, lines):
    out = check_lines(lines, subject, problem)
    assert not [m for m in out["marks"].values() if m.status == "error"], out["marks"]


@pytest.mark.parametrize("subject, lines", [
    ("MATH", [r"V=\frac{1}{3}.12.5=30"]),
    ("MATH", [r"(2+3).4=24"]),
    ("PHYSICS", [r"3,6.10^6\ J = 10\ kWh"]),
    ("MATH", [r"x^2=25", r"x=5"]),
])
def test_van_bat_duoc_buoc_sai(subject, lines):
    assert [m for m in check_lines(lines, subject, "")["marks"].values() if m.status == "error"]
