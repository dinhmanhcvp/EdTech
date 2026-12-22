"""Tiến trình dựng trên máy có Blender: nhận việc từ hub, xin agent (chạy ở máy chủ) soạn bản vẽ, dựng GLB, qua cổng máy,
trả lỗi cho agent sửa (tối đa 2 lần), rồi nộp bản nháp chờ duyệt. Khóa AI không nằm ở đây.

  ADMIN_TOKEN=... python tools/lab-models/model_worker.py [--server http://127.0.0.1:8000] [--work <thư mục>] [--watch]
  BLENDER=<đường dẫn blender> nếu không ở chỗ mặc định. Cần `npm install` sẵn (cổng máy chạy bằng vitest).
"""
import argparse
import base64
import json
import os
import shutil
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.request
from pathlib import Path

HERE = Path(__file__).resolve().parent
BOARD = HERE.parents[1] / "apps" / "teacher-board"
BLENDER = os.getenv("BLENDER", r"C:\Program Files\Blender Foundation\Blender 4.5\blender.exe")
REPAIRS = 2
MIN_TRIANGLES = 20_000  # sàn "cùng độ chi tiết" với mô hình làm tay (máy ép mẫu: 78 nghìn)
MIN_MATERIALS = 5
sys.path.insert(0, str(HERE))
from from_spec import validate  # noqa: E402


def call(server, path, body=None, timeout=700):
    req = urllib.request.Request(f"{server}/api/v1/hub/models{path}", data=json.dumps(body or {}).encode(),
                                 headers={"Content-Type": "application/json", "X-Admin-Token": os.environ["ADMIN_TOKEN"]})
    with urllib.request.urlopen(req, timeout=timeout) as res:
        return json.loads(res.read())


def gate(data, work):
    """Cổng máy của bảng (checkModel + định tuyến) chạy trên một tệp JSON."""
    path = work / "gate-input.json"
    path.write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")
    out = Path(f"{path}.gate.json")
    out.unlink(missing_ok=True)
    done = subprocess.run([shutil.which("npx"), "vitest", "run", "src/__tests__/userModelGate.test.ts"], cwd=BOARD,
                          env={**os.environ, "MODEL_SPEC": str(path)}, capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=300)
    if not out.exists():
        raise RuntimeError(f"cổng máy không chạy được: {(done.stdout + done.stderr)[-600:]}")
    return json.loads(out.read_text(encoding="utf-8"))["errors"]


def build(spec, work):
    """Dựng GLB. Trả (lỗi, đường dẫn GLB). Công thức đạt thì đặt lại máy quay theo khung bao thật. Công thức chưa qua validate thì không đụng tới Blender."""
    errors = validate(spec)
    if errors:
        return errors, None, None
    materials = {op["mat"] for a in spec["build"]["assemblies"] for op in a["ops"]}
    path = work / "spec.json"
    path.write_text(json.dumps(spec, ensure_ascii=False), encoding="utf-8")
    glb = work / f"{spec['id']}.glb"
    glb.unlink(missing_ok=True)
    done = subprocess.run([BLENDER, "-b", "-Y", "--python", str(HERE / "from_spec.py"), "--", str(work), str(work / "preview.png"), str(path)],
                          capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=300)
    stats = next((json.loads(line[6:]) for line in done.stdout.splitlines() if line.startswith("STATS ")), None)
    if done.returncode or not glb.exists() or not stats:
        lines = [x for x in (done.stdout + done.stderr).splitlines() if x.strip() and not x.startswith("Blender ")]
        return [f"Blender không dựng được: {' | '.join(lines[-3:])[-250:]}"], None, None
    if stats["triangles"] < MIN_TRIANGLES:
        errors.append(f"mô hình thô: {stats['triangles']} tam giác, cần từ {MIN_TRIANGLES} (thêm chi tiết như mô hình mẫu)")
    if len(materials) < MIN_MATERIALS:
        errors.append(f"chỉ dùng {len(materials)} vật liệu, cần từ {MIN_MATERIALS}")
    if stats["floating"]:
        errors.append(f"có chi tiết lơ lửng, không chạm đế hay vật nào: cụm {', '.join(stats['floating'])}")
    lo, hi = stats["frame"]["min"], stats["frame"]["max"]
    view = {"dist": round(min(18.0, max(6.0, 1.9 * (hi[0] - lo[0]), 3.2 * (hi[1] - lo[1]))), 2),
            "target": [round((lo[0] + hi[0]) / 2, 2), round((lo[1] + hi[1]) / 2 + 0.4, 2), 0]}
    return errors, glb, view


def run(server, job, work):
    jid, path = job["id"], f"/jobs/{job['id']}"
    print(f"Việc {jid}: {job['keyword']}")
    try:
        errors = gate({"keyword": job["keyword"]}, work)
        if errors:
            call(server, f"{path}/fail", {"reason": errors[0]})
            return print(errors[0])
        errors = []
        for attempt in range(REPAIRS + 1):
            spec = call(server, f"{path}/draft", {"errors": errors})["spec"]
            errors, glb, view = build(spec, work)
            if view:
                spec["view3d"].update(view)
            errors += [] if errors and not glb else gate(spec, work)
            if not errors:
                call(server, f"{path}/finish", {"glb": base64.b64encode(glb.read_bytes()).decode(), "view": view})
                return print(f"Đã nộp bản nháp. Ảnh Blender: {work / 'preview.png'}")
            errors = [e[:300] for e in errors][:20]
            print(f"Lần {attempt + 1} chưa đạt:\n  " + "\n  ".join(errors))
        call(server, f"{path}/fail", {"reason": "Cần người xem: " + "; ".join(errors)[:480]})
    except urllib.error.HTTPError as e:
        detail = e.read().decode(errors="replace")[:400]
        print(f"Máy chủ từ chối: {e.code} {detail}")
        # 503 = agent đang tắt, 502 = AI lỗi tạm: để việc đó, 15 phút sau nhận lại (trần lượt gọi của việc chặn lặp mãi)
        if e.code != 503 and not (e.code == 502 and "hết lượt gọi" not in detail):
            call(server, f"{path}/fail", {"reason": detail})
    except Exception as e:
        print(f"Lỗi: {e}")
        call(server, f"{path}/fail", {"reason": str(e)[:480]})


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--server", default="http://127.0.0.1:8000")
    ap.add_argument("--work", default=str(Path(tempfile.gettempdir()) / "socratic-models"))
    ap.add_argument("--watch", action="store_true", help="chạy mãi, mỗi 60 giây hỏi việc một lần")
    args = ap.parse_args()
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")  # bảng mã Windows không in được tiếng Việt
    if not os.getenv("ADMIN_TOKEN"):
        ap.error("đặt biến ADMIN_TOKEN")
    while True:
        job = call(args.server.rstrip("/"), "/jobs/claim")["job"]
        if job:
            work = Path(args.work).resolve() / job["id"]
            work.mkdir(parents=True, exist_ok=True)
            run(args.server.rstrip("/"), job, work)
        elif not args.watch:
            return print("Không có việc nào.")
        else:
            time.sleep(60)


if __name__ == "__main__":
    main()
