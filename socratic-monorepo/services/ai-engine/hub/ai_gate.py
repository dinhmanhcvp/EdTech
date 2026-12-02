"""Cổng an toàn cho AI chấm bài: điểm gợi ý (cùng quy tắc với trang quản lý) và quyết định có cho "duyệt hàng loạt theo AI" hay không.

Duyệt hàng loạt chỉ mở khi AI đã được ĐO trên bài thật và đạt ngưỡng (`tools_library/ai_eval.py` ghi tệp kết quả, trỏ bằng
`AI_EVAL_RESULT`), hoặc quản trị chủ động bật `AI_BATCH_APPROVE=on`. Mặc định: tắt — giáo viên vẫn nhận từng gợi ý sau khi xem bài.
"""
from __future__ import annotations

import json
import os
from pathlib import Path
from typing import Any, Dict, Optional

THRESHOLDS = {"n": 200, "exact": 0.70, "within_quarter": 0.90, "qwk": 0.75}


def suggest_score(grade: Optional[Dict[str, Any]]) -> Optional[float]:
    """Bản Python của `suggestScore` (apps/teacher-console/src/lib/bank.ts) — hai bên phải cho cùng kết quả."""
    steps = (grade or {}).get("steps") or []
    if not grade or not steps or grade.get("status") != "GRADED":
        return None
    if isinstance(grade.get("rubric_score"), (int, float)):  # có biểu điểm: điểm = tổng ý đạt / tổng điểm (giải trình được từng ý)
        return round(max(0.0, min(1.0, float(grade["rubric_score"]))), 4)
    first = grade.get("first_error")
    if first is None:
        return 0.5 if grade.get("final_correct") is False else 1.0
    return round(first / len(steps) * 4) / 4


def eval_result() -> Optional[Dict[str, Any]]:
    path = os.getenv("AI_EVAL_RESULT", "")
    if not path or not Path(path).exists():
        return None
    try:
        return json.loads(Path(path).read_text(encoding="utf-8"))
    except Exception:
        return None


def passes(metrics: Dict[str, Any]) -> bool:
    return (metrics.get("n", 0) >= THRESHOLDS["n"] and metrics.get("exact", 0) >= THRESHOLDS["exact"]
            and metrics.get("within_quarter", 0) >= THRESHOLDS["within_quarter"] and metrics.get("qwk", 0) >= THRESHOLDS["qwk"])


def batch_allowed() -> bool:
    if os.getenv("AI_BATCH_APPROVE", "").strip().lower() in ("on", "true", "1"):
        return True
    r = eval_result()
    return bool(r and passes(r.get("metrics", {})))


def status() -> Dict[str, Any]:
    r = eval_result()
    return {"batchApprove": batch_allowed(), "thresholds": THRESHOLDS,
            "evaluation": {"metrics": r.get("metrics"), "at": r.get("at"), "passed": passes(r.get("metrics", {}))} if r else None}
