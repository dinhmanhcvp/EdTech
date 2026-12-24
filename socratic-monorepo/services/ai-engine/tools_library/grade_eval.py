"""Chấm thử bộ đề tests/grade_cases bằng AI thật rồi đếm: bắt được bao nhiêu dòng sai, báo oan bao nhiêu dòng đúng, câu hướng dẫn có lộ đáp số không.

    python tools_library/grade_eval.py                 # 24 bài khó nhất cho máy (có dòng chỉ AI bắt được), khoảng 1 phút
    python tools_library/grade_eval.py T65 L18 H35     # chỉ các bài này
Cần khóa AI trong môi trường hoặc services/ai-engine/.env. Chỉ gửi đề mẫu, không gửi bài của học sinh.
"""
import re
import sys
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path[:0] = [str(ROOT), str(ROOT / "tests")]


def main() -> None:
    try:
        from dotenv import load_dotenv

        load_dotenv(ROOT / ".env")
    except ImportError:
        pass
    from grade_cases import load
    from routers import grade_steps as gs

    cases = load()
    pick = set(sys.argv[1:])
    hard = [c for c in cases if "s" in c["marks"]]
    fine = [c for c in cases if c["level"] in ("VD", "VDC") and not set(c["marks"]) & set("Ss~>")]
    todo = [c for c in cases if c["id"] in pick] if pick else (hard + fine)[:24]

    def run(c):
        t = time.time()
        req = gs.GradeStepsRequest(lines=[gs.GradeLine(latex=x) for x in c["lines"]], subject=c["subject"], problem=c["problem"])
        return c, gs.grade_lines(req), time.time() - t

    n = {"sai": 0, "bắt được": 0, "đúng": 0, "báo oan": 0, "nhắc thừa": 0, "lộ": 0, "thiếu câu hỏi": 0, "không có AI": 0}
    with ThreadPoolExecutor(4) as pool:
        for c, out, sec in pool.map(run, todo):
            print(f"\n{c['id']} {c['topic']} | {c['error']} | {out['status']} {sec:.0f}s | " + ", ".join(f"ý {p['label'] or '-'}: {p['status']} {p['right']}/{p['total']}" for p in out["parts"]))
            n["không có AI"] += out["status"] != "GRADED"
            for i, (want, s) in enumerate(zip(c["marks"], out["steps"])):
                note = ""
                if want in "Ss":
                    n["sai"] += 1
                    n["bắt được"] += s["status"] == "error"
                    note = "" if s["status"] == "error" else "  <-- BỎ SÓT"
                elif want in "+.":
                    n["đúng"] += 1
                    n["báo oan"] += s["status"] in ("error", "carry")
                    n["nhắc thừa"] += s["status"] == "warn"
                    note = "  <-- BÁO OAN" if s["status"] in ("error", "carry") else ""
                if s["status"] in ("error", "warn") or note:
                    print(f"  [{want}→{s['status']}/{s['source']}] {c['lines'][i]}{note}\n     {s['title']}: {s['explain']}")
                    for q in s["ask"]:
                        print("     ?", q)
                    for t in s["theory"]:
                        print("     §", t)
                    n["thiếu câu hỏi"] += len(s["ask"]) < 3
                    told = " ".join([s["title"], s["explain"], *s["ask"], *s["theory"]])
                    if any(gs._leaks(told, a, c["problem"] + "\n".join(c["lines"])) for a in [s["corrected"], *re.split(r"[;,] ", c["answer"])]):
                        n["lộ"] += 1
                        print("     <-- LỘ KẾT QUẢ")
    print("\n" + ", ".join(f"{k}: {v}" for k, v in n.items()))


if __name__ == "__main__":
    main()
