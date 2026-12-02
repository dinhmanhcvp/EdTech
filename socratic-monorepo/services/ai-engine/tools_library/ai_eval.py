"""Đo chất lượng AI chấm bài vở trên dữ liệu THẬT, so với điểm giáo viên chấm tay.

Chuẩn bị thư mục:
    bai/labels.csv   cột: photo, question, answer, teacher_score, teacher_lines (tùy chọn, các dòng ngăn bằng " | ")
    bai/<ảnh>.jpg    ảnh vở (đã có đồng ý của phụ huynh)
teacher_score theo thang 0–1 (0; 0,25; 0,5; 0,75; 1). Chạy trong services/ai-engine (cần khóa AI trong môi trường):
    python tools_library/ai_eval.py bai --out ket_qua_ai.json
Tùy chọn --no-ocr: bỏ OCR, chấm thẳng trên teacher_lines (đo riêng phần chấm từng bước).

Chỉ số: exact (trùng điểm), within_quarter (lệch ≤ 0,25), MAE, qwk (kappa trọng số bậc hai trên 5 mức), CER của OCR (khi có
teacher_lines), độ trễ trung vị / p90, số lỗi. Đạt ngưỡng (hub/ai_gate.THRESHOLDS) thì đặt AI_EVAL_RESULT=<tệp kết quả> trên máy chủ để
mở "Duyệt theo gợi ý AI" hàng loạt.
"""
from __future__ import annotations

import argparse
import csv
import json
import statistics
import sys
import time
from pathlib import Path
from typing import Any, Callable, Dict, List, Optional

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

LEVELS = [0.0, 0.25, 0.5, 0.75, 1.0]


def _level(x: float) -> int:
    return min(range(5), key=lambda i: abs(LEVELS[i] - x))


def qwk(a: List[float], b: List[float]) -> float:
    """Cohen's kappa trọng số bậc hai giữa hai người chấm trên 5 mức."""
    n = len(a)
    if n == 0:
        return 0.0
    k = 5
    obs = [[0] * k for _ in range(k)]
    for x, y in zip(a, b):
        obs[_level(x)][_level(y)] += 1
    ha = [sum(r) for r in obs]
    hb = [sum(obs[i][j] for i in range(k)) for j in range(k)]
    num = den = 0.0
    for i in range(k):
        for j in range(k):
            w = (i - j) ** 2 / (k - 1) ** 2
            num += w * obs[i][j]
            den += w * ha[i] * hb[j] / n
    return 1.0 if den == 0 else round(1 - num / den, 4)


def cer(ref: str, hyp: str) -> float:
    """Tỉ lệ lỗi ký tự (Levenshtein / độ dài tham chiếu), bỏ khoảng trắng."""
    r, h = ref.replace(" ", ""), hyp.replace(" ", "")
    if not r:
        return 0.0 if not h else 1.0
    prev = list(range(len(h) + 1))
    for i, cr in enumerate(r, 1):
        cur = [i]
        for j, ch in enumerate(h, 1):
            cur.append(min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (cr != ch)))
        prev = cur
    return prev[-1] / len(r)


def _p(xs: List[float], q: float) -> Optional[float]:
    if not xs:
        return None
    xs = sorted(xs)
    return round(xs[min(len(xs) - 1, int(round(q * (len(xs) - 1))))], 2)


def evaluate(rows: List[Dict[str, Any]], ocr: Callable[[bytes], Optional[Dict]], grade: Callable[[Dict, List[str], str], Dict],
             subject: str = "MATH", use_ocr: bool = True) -> Dict[str, Any]:
    from hub.ai_gate import passes, suggest_score

    teacher, ai, cers, t_ocr, t_grade, fails, details = [], [], [], [], [], 0, []
    for row in rows:
        ref_lines = [x.strip() for x in (row.get("teacher_lines") or "").split("|") if x.strip()]
        try:
            if use_ocr:
                t0 = time.perf_counter()
                read = ocr(row["photo_bytes"]) or {"lines": []}
                t_ocr.append(time.perf_counter() - t0)
                lines = [str(l.get("latex") or l.get("text") or "").strip() for l in read.get("lines", []) if (l.get("latex") or l.get("text"))]
                if ref_lines:
                    cers.append(cer(" ".join(ref_lines), " ".join(lines)))
            else:
                lines = ref_lines
            t0 = time.perf_counter()
            g = grade({"text": row["question"], "answer": row.get("answer") or ""}, lines, subject) if lines else None
            t_grade.append(time.perf_counter() - t0)
            s = suggest_score(g)
        except Exception:
            s = None
        if s is None:
            fails += 1
            details.append({"photo": row.get("photo"), "teacher": row["teacher_score"], "ai": None})
            continue
        teacher.append(row["teacher_score"])
        ai.append(s)
        details.append({"photo": row.get("photo"), "teacher": row["teacher_score"], "ai": s})
    n = len(teacher)
    diffs = [abs(x - y) for x, y in zip(teacher, ai)]
    metrics = {
        "n": n, "failed": fails, "total": len(rows),
        "exact": round(sum(d < 1e-9 for d in diffs) / n, 4) if n else 0.0,
        "within_quarter": round(sum(d <= 0.25 + 1e-9 for d in diffs) / n, 4) if n else 0.0,
        "mae": round(sum(diffs) / n, 4) if n else None,
        "qwk": qwk(teacher, ai),
        "ai_higher": sum(y > x for x, y in zip(teacher, ai)), "ai_lower": sum(y < x for x, y in zip(teacher, ai)),
        "ocr_cer_median": round(statistics.median(cers), 4) if cers else None,
        "latency_ocr_p50_s": _p(t_ocr, 0.5), "latency_ocr_p90_s": _p(t_ocr, 0.9),
        "latency_grade_p50_s": _p(t_grade, 0.5), "latency_grade_p90_s": _p(t_grade, 0.9),
    }
    return {"at": time.time(), "metrics": metrics, "passed": passes(metrics), "details": details}


def load(folder: Path) -> List[Dict[str, Any]]:
    from hub.assignments import pages

    rows = []
    with open(folder / "labels.csv", encoding="utf-8-sig") as f:
        for r in csv.DictReader(f):
            data = (folder / r["photo"]).read_bytes()
            rows.append({**r, "photo_bytes": pages.shrink_photo(data), "teacher_score": float(str(r["teacher_score"]).replace(",", "."))})
    return rows


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("folder")
    ap.add_argument("--out", default="ket_qua_ai.json")
    ap.add_argument("--subject", default="MATH")
    ap.add_argument("--no-ocr", action="store_true")
    a = ap.parse_args()
    from hub.assignments import grader, ocr

    res = evaluate(load(Path(a.folder)), ocr.recognize_image, grader.grade_lines, a.subject, not a.no_ocr)
    Path(a.out).write_text(json.dumps(res, ensure_ascii=False, indent=1), encoding="utf-8")
    m = res["metrics"]
    print(json.dumps(m, ensure_ascii=False, indent=1))
    print("ĐẠT ngưỡng: có thể đặt AI_EVAL_RESULT" if res["passed"] else "CHƯA đạt ngưỡng: giữ tắt duyệt hàng loạt")


if __name__ == "__main__":
    main()
