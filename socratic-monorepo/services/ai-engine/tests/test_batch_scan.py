"""Phiếu in riêng từng học sinh (QR + ô góc) và chụp hàng loạt: tự nhận học sinh, trang, tách câu tự luận."""
import io

import numpy as np
import pypdfium2 as pdfium
import pytest
from PIL import Image, ImageDraw

from conftest import class_with_students, console_login


def _photo(page_img: Image.Image, bg=60, rot=5, scale=0.7, scribble=None) -> bytes:
    import cv2
    im = page_img.convert("RGB")
    if scribble:
        ImageDraw.Draw(im).text(scribble[0], scribble[1], fill=(20, 40, 160))
    a = np.array(im)
    h, w = a.shape[:2]
    src = np.float32([[0, 0], [w, 0], [w, h], [0, h]])
    dst = np.float32([[70, 110], [w - 20, 50], [w - 120, h - 50], [40, h - 15]])
    p = cv2.warpPerspective(a, cv2.getPerspectiveTransform(src, dst), (w + 80, h + 80), borderValue=(bg, bg, bg))
    m = cv2.getRotationMatrix2D((p.shape[1] / 2, p.shape[0] / 2), rot, 1.0)
    p = cv2.copyMakeBorder(p, 160, 160, 160, 160, cv2.BORDER_CONSTANT, value=(bg, bg, bg))  # ảnh chụp thật có lề quanh tờ giấy
    m = cv2.getRotationMatrix2D((p.shape[1] / 2, p.shape[0] / 2), rot, 1.0)
    p = cv2.warpAffine(p, m, (p.shape[1], p.shape[0]), borderValue=(bg, bg, bg))
    p = cv2.resize(p, None, fx=scale, fy=scale)
    buf = io.BytesIO()
    Image.fromarray(p).save(buf, "JPEG", quality=78)
    return buf.getvalue()


@pytest.fixture
def env(client, monkeypatch):
    import hub.assignments.jobs as jobs
    import hub.assignments.ocr as ocr
    monkeypatch.setattr(jobs, "spawn", lambda fn: fn())
    monkeypatch.setattr(ocr, "recognize_image", lambda jpeg: {"lines": [{"latex": "L = 30"}], "uncertain": []})
    h = console_login(client)
    cid, hub_class, students = class_with_students(client, h, students=("An", "Bình"))
    qs = [{"type": "choice", "text": "Chọn đúng", "options": ["a", "b", "c", "d"], "answer": "0"}] + \
         [{"type": "essay", "text": f"Câu tự luận số {i}: trình bày lời giải đầy đủ.", "answer": "L = 30"} for i in range(1, 7)]
    aid = client.post("/api/v1/hub/library/compose", json={"title": "Kiểm tra", "subject": "PHYSICS", "kind": "exam", "questions": qs}, headers=h).json()["id"]
    run = client.post("/api/v1/hub/desk/assign", json={"assignmentId": aid, "classIds": [cid]}, headers=h).json()["runs"][0]
    a = client.get(f"/api/v1/hub/assignments/{aid}", headers=h).json()
    return {"h": h, "run": run, "students": students, "a": a}


def test_in_phieu_va_cham_hang_loat(client, env):
    h, run = env["h"], env["run"]
    pdf = client.get(f"/api/v1/hub/runs/{run['runId']}/print.pdf", headers=h)
    assert pdf.status_code == 200 and pdf.headers["content-type"] == "application/pdf"
    doc = pdfium.PdfDocument(pdf.content)
    n_pages = len(env["a"]["pages"])
    assert n_pages >= 2 and len(doc) == 2 * n_pages  # mỗi học sinh một bộ
    imgs = [doc[i].render(scale=1240 / doc[i].get_size()[0]).to_pil() for i in range(len(doc))]
    photos = [(f"p{i}.jpg", _photo(im, bg=(60 if i % 2 else 190), rot=(-7 if i % 2 else 4))) for i, im in enumerate(imgs)]
    photos.append(("rac.jpg", _photo(Image.new("RGB", (1240, 1754), "white"))))
    photos.append(("trung.jpg", photos[0][1]))
    r = client.post(f"/api/v1/hub/runs/{run['runId']}/batch-photos", files=[("files", (n, d, "image/jpeg")) for n, d in photos], headers=h)
    assert r.status_code == 200, r.text
    out = r.json()
    assert len(out["matched"]) == len(imgs) and all(m["cropped"] for m in out["matched"])
    assert {u["reason"] for u in out["unmatched"]} == {"no_qr", "duplicate_page"}
    essays = [q for q in env["a"]["body"]["questions"] if q["type"] == "essay"]
    assert sum(m["questions"] for m in out["matched"]) == 2 * len(essays)  # mỗi học sinh × mỗi câu tự luận, bỏ trắc nghiệm
    rows = client.get(f"/api/v1/hub/runs/{run['runId']}/submissions", headers=h).json()["submissions"]
    assert len(rows) == 2 * len(essays) and all(x["byTeacher"] and x["hasPhoto"] and x["confirmed"] == ["L = 30"] for x in rows)
    # ảnh cắt đúng vùng câu: tỉ lệ khung gần với box của câu
    sub = rows[0]
    img = Image.open(io.BytesIO(client.get(f"/api/v1/hub/files/submission/{sub['submissionId']}", headers=h).content))
    q = next(q for q in essays if q["id"] == sub["questionId"])
    expect = (q["box"][2] * 1240) / (q["box"][3] * 1754)
    assert abs(img.width / img.height - expect) / expect < 0.12


def test_anh_cua_luot_giao_khac_hoac_lop_khac_bi_tu_choi(client, env):
    from hub.assignments import scan
    h, run, a = env["h"], env["run"], env["a"]
    page = client.get(f"/api/v1/hub/files/page/{a['id']}/0", headers=h).content
    fake = scan.stamp(page, "run-khac", env["students"][0]["id"], "An", "10A3", 0, 1, "x")
    outsider = scan.stamp(page, run["runId"], "s-khong-co", "Lạ", "10A3", 0, 1, "x")
    r = client.post(f"/api/v1/hub/runs/{run['runId']}/batch-photos", files=[("files", ("a.jpg", _photo(fake), "image/jpeg")), ("files", ("b.jpg", _photo(outsider), "image/jpeg"))], headers=h).json()
    assert [u["reason"] for u in r["unmatched"]] == ["other_run", "not_in_class"]
    other = console_login(client, "thaybinh")
    assert client.get(f"/api/v1/hub/runs/{run['runId']}/print.pdf", headers=other).status_code == 404
