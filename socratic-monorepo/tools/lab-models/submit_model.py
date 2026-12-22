"""Nộp một mô hình (spec + GLB đã dựng) lên hub ở trạng thái chờ duyệt.

  ADMIN_TOKEN=... python tools/lab-models/submit_model.py <spec.json> <model.glb> [địa chỉ máy chủ]
"""
import base64
import json
import os
import sys
import urllib.error
import urllib.request


def main(argv):
    token = os.getenv("ADMIN_TOKEN", "")
    if len(argv) < 2 or not token:
        print(__doc__, file=sys.stderr)
        return 2
    base = (argv[2] if len(argv) > 2 else "http://127.0.0.1:8000").rstrip("/")
    with open(argv[0], encoding="utf-8") as spec, open(argv[1], "rb") as glb:
        body = json.dumps({"spec": json.load(spec), "glb": base64.b64encode(glb.read()).decode()}).encode()
    req = urllib.request.Request(f"{base}/api/v1/hub/models", data=body, headers={"Content-Type": "application/json", "X-Admin-Token": token})
    try:
        with urllib.request.urlopen(req, timeout=60) as res:
            print(res.read().decode())
    except urllib.error.HTTPError as e:
        print(f"{e.code} {e.read().decode()}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
