"""Tiến trình dựng trên máy có Blender: nhận việc từ hub → agent (chạy ở máy chủ) chọn họ mô hình → trích các mô hình có sẵn gần nhất
cho agent học → agent soạn bản vẽ → cổng máy + dựng GLB, lỗi thì agent sửa (tối đa 3 lần) → chụp ảnh thật cho agent soi, sửa thêm một vòng
→ nộp bản nháp chờ duyệt. Khóa AI không nằm ở đây.

  ADMIN_TOKEN=... python tools/lab-models/model_worker.py [--server http://127.0.0.1:8000] [--work <thư mục>] [--watch]
  BLENDER=<đường dẫn blender>, BROWSER=<đường dẫn Chrome hoặc Edge> nếu không ở chỗ mặc định. Cần `npm install` sẵn (cổng máy chạy bằng vitest).
"""
import argparse
import base64
import io
import json
import math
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
BROWSERS = (os.getenv("BROWSER", ""), r"C:\Program Files\Google\Chrome\Application\chrome.exe", r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
            shutil.which("google-chrome") or "", shutil.which("chromium") or "")
REPAIRS = 5
AI_WAITS = (60, 180)
MIN_TRIANGLES = 12_000  # AI được dặn từ 20000; hụt chút ít thì không đáng thêm một lượt sửa
MIN_MATERIALS = 5
sys.path.insert(0, str(HERE))
from from_spec import glb_nodes, validate  # noqa: E402


def call(server, path, body=None, timeout=700):
    req = urllib.request.Request(f"{server}/api/v1/hub/models{path}", data=json.dumps(body or {}).encode(),
                                 headers={"Content-Type": "application/json", "X-Admin-Token": os.environ["ADMIN_TOKEN"]})
    with urllib.request.urlopen(req, timeout=timeout) as res:
        return json.loads(res.read())


def ask(server, path, body=None):
    """Bước có gọi AI: quá tải hay JSON hỏng (502) thường hết sau ít phút, nên chờ rồi thử lại đúng bước đó, không làm lại cả việc."""
    for wait in (*AI_WAITS, None):
        try:
            return call(server, path, body)
        except urllib.error.HTTPError as e:
            detail = e.read()
            spent = "hết lượt gọi" in detail.decode(errors="replace")
            if e.code != 502 or wait is None or spent:
                raise (OutOfCalls if spent else urllib.error.HTTPError)(e.url, e.code, e.msg, e.headers, io.BytesIO(detail)) from None  # nơi bắt lỗi còn đọc được lý do
            print(f"AI bận, thử lại sau {wait} giây: {detail.decode(errors='replace')[:200]}")
            time.sleep(wait)


class OutOfCalls(urllib.error.HTTPError):
    """Việc này đã dùng hết trần lượt gọi AI."""


def gate(data, work):
    """Cổng máy của bảng (checkModel + định tuyến + engine vẽ thật) chạy trên một tệp JSON. Trả {errors, pose, near}."""
    path = work / "gate-input.json"
    path.write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")
    out = Path(f"{path}.gate.json")
    out.unlink(missing_ok=True)
    drawn = Path(f"{path}.2d.html")
    drawn.unlink(missing_ok=True)
    done = subprocess.run([shutil.which("npx"), "vitest", "run", "src/__tests__/userModelGate.test.ts"], cwd=BOARD, stdin=subprocess.DEVNULL,
                          env={**os.environ, "MODEL_SPEC": str(path)}, capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=300)
    if not out.exists():
        raise RuntimeError(f"cổng máy không chạy được: {(done.stdout + done.stderr)[-600:]}")
    return json.loads(out.read_text(encoding="utf-8"))


def build(spec, work, pose):
    """Dựng GLB và chụp bốn góc ở tư thế lúc mở. Trả (lỗi, đường dẫn GLB, máy quay theo khung bao thật). Công thức chưa qua validate thì không đụng tới Blender."""
    errors = validate(spec)
    if errors:
        return errors, None, None
    path = work / "spec.json"
    path.write_text(json.dumps({**spec, "pose": pose}, ensure_ascii=False), encoding="utf-8")
    glb = work / f"{spec['id']}.glb"
    glb.unlink(missing_ok=True)
    (work / "preview.png").unlink(missing_ok=True)
    done = subprocess.run([BLENDER, "-b", "--factory-startup", "--python", str(HERE / "from_spec.py"), "--", str(work), str(work / "preview.png"), str(path)],
                          stdin=subprocess.DEVNULL, capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=300)
    stats = next((json.loads(line[6:]) for line in done.stdout.splitlines() if line.startswith("STATS ")), None)
    if done.returncode or not glb.exists() or not stats:
        lines = [x for x in (done.stdout + done.stderr).splitlines() if x.strip() and not x.startswith("Blender ")]
        return [f"Blender không dựng được: {' | '.join(lines[-3:])[-250:]}"], None, None
    # đọc lại tệp vừa xuất: mọi cụm phải còn đủ
    lost = {a["name"] for a in spec["build"]["assemblies"]} - set(glb_nodes(glb))
    if lost:
        errors.append(f"cụm không có trong GLB xuất ra: {', '.join(sorted(lost))}")
    if stats["triangles"] < MIN_TRIANGLES:
        errors.append(f"mô hình thô: {stats['triangles']} tam giác, cần từ {MIN_TRIANGLES} (thêm linh kiện mượn bằng part, ốc vít, vành đai, gioăng, vạch chia)")
    if stats["materials"] < MIN_MATERIALS:
        errors.append(f"chỉ dùng {stats['materials']} vật liệu, cần từ {MIN_MATERIALS}")
    for name, (lo, hi) in stats["floating"].items():
        origin = next(a for a in spec["build"]["assemblies"] if a["name"] == name).get("origin", [0, 0, 0])
        at = (pose.get("nodes") or {}).get(name, {}).get("position") or origin
        errors.append(f"cụm {name} có chi tiết lơ lửng: dời nó thêm {stats['nudge'].get(name)} là chạm vật gần nhất (nhích quá 0.02 cho dính), hoặc bỏ nếu không cần. "
                      f"Lúc mở nó nằm từ {lo} tới {hi}, gốc cụm ở {at} (origin {origin}); chỗ thật = gốc + `at`")
    for i in stats["off_grips"]:
        g = spec["grips"][i]
        errors.append(f"vật cầm \"{g['name']}\" ở {pose['grips'][i]} trong cảnh 3D không nằm trên chi tiết nào: at3 phải là chỗ tay nắm đang được vẽ")
    lo, hi = stats["frame"]["min"], stats["frame"]["max"]
    view = {"dist": round(min(18.0, max(6.0, 1.9 * (hi[0] - lo[0]), 3.2 * (hi[1] - lo[1]))), 2),
            "target": [round((lo[0] + hi[0]) / 2, 2), round((lo[1] + hi[1]) / 2 + 0.4, 2), 0]}
    return errors, glb, view


def check(spec, work):
    """Mọi cổng máy của một bản vẽ. Trả (lỗi, phần thân để nộp)."""
    seen = gate(spec, work)
    if "build" not in spec or spec.get("only2d"):
        (work / "preview.png").unlink(missing_ok=True)  # ảnh của bản 3D hỏng: đừng đưa cho AI soi
        return seen["errors"], {"glb": "", "spec": spec}
    errors, glb, view = build(spec, work, seen.get("pose") or {})
    body = {"glb": base64.b64encode(glb.read_bytes()).decode(), "view": view, "spec": spec} if glb else None
    return seen["errors"] + errors, body


def snap(work, png):
    """Chụp trang hình 2D cổng máy vừa ghi. Trả đường dẫn ảnh, hoặc None khi không có trình duyệt."""
    html = work / "gate-input.json.2d.html"
    browser = next((b for b in BROWSERS if b and Path(b).exists()), None)
    if not browser or not html.exists():
        return None
    rows = math.ceil(html.read_text(encoding="utf-8").count("<figure>") / 2)
    subprocess.run([browser, "--headless=new", "--disable-gpu", "--no-first-run", "--hide-scrollbars", f"--user-data-dir={work / 'browser'}",
                    f"--window-size=1400,{rows * 460 + 10}", f"--screenshot={png}", html.as_uri()], stdin=subprocess.DEVNULL, capture_output=True, timeout=60)
    return png if png.exists() else None


def photos(work, tag):
    """Ảnh thật của mô hình: hình 2D do engine của bảng vẽ (chụp bằng trình duyệt chạy ngầm) và cảnh 3D bốn góc. Thiếu trình duyệt thì chỉ có ảnh 3D."""
    shots = [q for q in [snap(work, work / f"2d-{tag}.png")] if q]
    if (work / "preview.png").exists():
        shots.append(Path(shutil.copy(work / "preview.png", work / f"3d-{tag}.png")))
    return shots


def improve(server, path, work, best, like=None):
    """Cho agent soi ảnh rồi sửa một vòng. Bản sửa không qua được cổng máy, hoặc AI hết lượt, thì giữ bản đã đạt."""
    try:
        shots = photos(work, "truoc")
        b64 = lambda q: base64.b64encode(q.read_bytes()).decode()
        issues = ask(server, f"{path}/critique", {"images": [b64(q) for q in shots], "reference": b64(like) if like else ""})["issues"] if shots else []
        print("Soi ảnh: " + ("\n  ".join(["", *issues]) if issues else "không thấy lỗi"))
        errors = [f"Nhìn ảnh chụp: {i}" for i in issues]
        for _ in range(2 if issues else 0):
            spec = ask(server, f"{path}/draft", {"errors": errors[:20]})["spec"]
            errors, body = check({**spec, "only2d": True} if best["spec"].get("only2d") else spec, work)
            if not errors:
                photos(work, "sau")
                return body
            errors = [e[:500] for e in errors]
            print("Bản sửa theo ảnh chưa đạt:\n  " + "\n  ".join(errors))
    except urllib.error.HTTPError as e:
        print(f"Dừng soi ảnh: {e.code} {e.read().decode(errors='replace')[:200]}")
    return best


def run(server, job, work):
    jid, path = job["id"], f"/jobs/{job['id']}"
    print(f"Việc {jid}: {job['keyword']}")
    t0 = time.time()
    try:
        plan, near, like = None, [], None
        if job.get("baseId"):  # việc sửa: máy chủ soạn từ bản gốc, không kiểm trùng tên, không chọn họ
            print(f"Sửa {job['baseId']} v{job['baseVersion']}: {job['say']}")
        else:
            errors = gate({"keyword": job["keyword"]}, work)["errors"]
            if errors:
                call(server, f"{path}/fail", {"reason": errors[0]})
                return print(errors[0])
            plan = ask(server, f"{path}/plan")
            near = gate({"near": plan["near"]}, work)["near"] if plan["near"] else []
            like = snap(work, work / "chuan-dep.png") if near else None
            print(f"Họ {plan['family']}, học theo: {', '.join(plan['near']) or 'chỉ mô hình mẫu'}")
        errors, tried = [], []
        for attempt in range(REPAIRS + 1):
            try:
                spec = ask(server, f"{path}/draft", {"errors": errors} if errors else {"plan": plan, "near": near})["spec"]
            except OutOfCalls:
                if not tried:
                    raise
                break
            errors, body = check(spec, work)
            if not errors:
                body = improve(server, path, work, body, like)
                call(server, f"{path}/finish", body)
                return print(f"Đã nộp bản nháp sau {time.time() - t0:.0f} giây. Ảnh ở {work}")
            tried.append(spec)
            errors = [e[:500] for e in errors][:20]
            print(f"Lần {attempt + 1} chưa đạt:\n  " + "\n  ".join(errors))
        # hình 2D đạt mà chỉ cảnh 3D hỏng: nộp bản 2D còn hơn trả về tay không
        for spec in reversed([s for s in tried if "build" in s]):
            left, body = check({**spec, "only2d": True}, work)
            if not left:
                call(server, f"{path}/finish", improve(server, path, work, body, like))
                return print(f"Đã nộp bản nháp chỉ có hình 2D sau {time.time() - t0:.0f} giây. Ảnh ở {work}")
            print("Riêng hình 2D cũng chưa đạt:\n  " + "\n  ".join(left))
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


def next_job(server):
    """Hết việc thì nhờ máy chủ xếp một việc tự sửa (nếu có), rồi nhận luôn."""
    job = call(server, "/jobs/claim")["job"]
    if not job and call(server, "/jobs/improve")["job"]:
        job = call(server, "/jobs/claim")["job"]
    return job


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
        job = next_job(args.server.rstrip("/"))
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
