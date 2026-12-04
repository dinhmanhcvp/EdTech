"""Phiếu in riêng từng học sinh + đọc lại ảnh chụp hàng loạt.

In: mỗi trang của bài được đặt trên trang mới có DẢI ĐẦU (tên học sinh, lớp, mã QR `AXQ|run|student|page`) và BỐN Ô ĐEN ở bốn góc.
Đọc: QR → học sinh + trang; bốn ô góc → ma trận phối cảnh nắn ảnh về đúng khung trang in; cắt vùng từng câu theo `box` [x, y, w, h]
(tỉ lệ 0–1 theo trang gốc) đã lưu khi dựng phiếu. Không thấy ô góc → giữ cả ảnh (giáo viên vẫn chấm được, chỉ không tách câu).
"""
from __future__ import annotations

import io
from typing import Any, Dict, List, Optional, Tuple

import numpy as np
from PIL import Image, ImageDraw

from hub.assignments.sheets import INK, MUTED, font, to_jpeg

BAND = 190          # chiều cao dải đầu (điểm ảnh, trên trang 1240 px rộng)
MARK = 54           # cạnh ô đen góc
PAD = 24            # khoảng từ mép giấy tới ô góc
PREFIX = "AXQ"


def payload(run_id: str, student_id: str, page: int) -> str:
    return f"{PREFIX}|{run_id}|{student_id}|{page}"


def parse_payload(text: str) -> Optional[Tuple[str, str, int]]:
    parts = (text or "").split("|")
    if len(parts) != 4 or parts[0] != PREFIX or not parts[3].isdigit():
        return None
    return parts[1], parts[2], int(parts[3])


def _qr(text: str, size: int) -> Image.Image:
    import qrcode

    q = qrcode.QRCode(border=2, box_size=10, error_correction=qrcode.constants.ERROR_CORRECT_M)
    q.add_data(text)
    q.make(fit=True)
    return q.make_image(fill_color="black", back_color="white").convert("RGB").resize((size, size), Image.NEAREST)


def frame_size(w: int, h: int) -> Tuple[int, int]:
    return w, h + BAND


def mark_centers(w: int, h: int) -> List[Tuple[float, float]]:
    """Tâm bốn ô góc trên khung in (trái trên, phải trên, phải dưới, trái dưới)."""
    fw, fh = frame_size(w, h)
    c = PAD + MARK / 2
    return [(c, c), (fw - c, c), (fw - c, fh - c), (c, fh - c)]


def stamp(page_jpeg: bytes, run_id: str, student_id: str, name: str, class_name: str, page: int, pages: int, title: str) -> Image.Image:
    src = Image.open(io.BytesIO(page_jpeg)).convert("RGB")
    w, h = src.size
    if w != 1240:  # đưa mọi trang về cùng bề rộng để dải đầu và ô góc có kích thước ổn định
        src = src.resize((1240, round(h * 1240 / w)), Image.LANCZOS)
        w, h = src.size
    fw, fh = frame_size(w, h)
    im = Image.new("RGB", (fw, fh), "white")
    im.paste(src, (0, BAND))
    d = ImageDraw.Draw(im)
    for cx, cy in mark_centers(w, h):
        d.rectangle([cx - MARK / 2, cy - MARK / 2, cx + MARK / 2, cy + MARK / 2], fill="black")
    qr = _qr(payload(run_id, student_id, page), BAND - 30)
    im.paste(qr, (fw - PAD - MARK - 20 - qr.width, 15))
    x = PAD + MARK + 24
    d.text((x, 28), name, font=font(40, bold=True), fill=INK)
    d.text((x, 84), f"Lớp {class_name} · {title[:60]}", font=font(24), fill=MUTED)
    d.text((x, 122), f"Trang {page + 1}/{pages} · làm bài trong khung câu, đừng che mã và bốn ô đen", font=font(20), fill=MUTED)
    d.line([(PAD, BAND - 6), (fw - PAD, BAND - 6)], fill=(200, 200, 200), width=2)
    return im


def print_pdf(pages: List[Image.Image]) -> bytes:
    buf = io.BytesIO()
    first, rest = pages[0], pages[1:]
    first.save(buf, "PDF", resolution=150, save_all=True, append_images=rest)
    return buf.getvalue()


# ------------------------------------------------------------------ đọc ảnh chụp
def _gray(data: bytes) -> np.ndarray:
    from PIL import ImageOps

    im = ImageOps.exif_transpose(Image.open(io.BytesIO(data))).convert("L")
    return np.array(im)


def read_qr(gray: np.ndarray) -> Optional[Tuple[str, str, int]]:
    import cv2

    det = cv2.QRCodeDetector()
    for scale in (1.0, 0.6, 1.6, 0.4):
        img = gray if scale == 1.0 else cv2.resize(gray, None, fx=scale, fy=scale, interpolation=cv2.INTER_AREA if scale < 1 else cv2.INTER_CUBIC)
        try:
            text, _, _ = det.detectAndDecode(img)
        except Exception:
            text = ""
        got = parse_payload(text)
        if got:
            return got
    try:  # ánh sáng không đều (bóng tay, đèn lớp): nhị phân hóa thích nghi rồi thử lại
        binar = cv2.adaptiveThreshold(gray, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY, 51, 10)
        return parse_payload(det.detectAndDecode(binar)[0])
    except Exception:
        return None


def find_marks(gray: np.ndarray) -> Optional[List[Tuple[float, float]]]:
    """Bốn ô đen góc: vệt đen đặc gần vuông, mỗi góc ảnh chọn vệt nằm sát góc nhất. Trả theo thứ tự TL, TR, BR, BL."""
    import cv2

    h, w = gray.shape
    # chỉ lấy điểm RẤT tối so với giấy: nền bàn / bóng đổ xám không dính vào ô góc như khi dùng ngưỡng Otsu
    paper = float(np.percentile(gray, 90))
    dark = (gray < paper * 0.42).astype(np.uint8) * 255
    dark = cv2.morphologyEx(dark, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    contours, _ = cv2.findContours(dark, cv2.RETR_LIST, cv2.CHAIN_APPROX_SIMPLE)  # nền bàn tối bao trọn tờ giấy: ô góc là đường viền con
    area_img = w * h
    cands = []
    for c in contours:
        a = cv2.contourArea(c)
        if a < area_img * 0.0004 or a > area_img * 0.02:
            continue
        x, y, bw, bh = cv2.boundingRect(c)
        if not 0.55 < bw / max(bh, 1) < 1.8:
            continue
        hull = cv2.convexHull(c)
        if a / max(cv2.contourArea(hull), 1) < 0.9:  # lồi, gần vuông
            continue
        mask = np.zeros((bh, bw), np.uint8)
        cv2.drawContours(mask, [c - [x, y]], -1, 255, -1)
        inside = dark[y:y + bh, x:x + bw][mask > 0]
        if inside.size == 0 or (inside > 0).mean() < 0.9:  # đen ĐẶC (ô định vị của QR rỗng ruột bị loại)
            continue
        m = cv2.moments(c)
        cands.append((m["m10"] / m["m00"], m["m01"] / m["m00"]))
    if len(cands) < 4:
        return None
    corners = [(0, 0), (w, 0), (w, h), (0, h)]
    picked = []
    for cx, cy in corners:
        best = min(cands, key=lambda p: (p[0] - cx) ** 2 + (p[1] - cy) ** 2)
        if (best[0] - cx) ** 2 + (best[1] - cy) ** 2 > (0.35 * max(w, h)) ** 2:
            return None
        picked.append(best)
    if len(set(picked)) < 4:
        return None
    return picked


def rectify(gray_or_rgb: np.ndarray, marks: List[Tuple[float, float]], page_w: int, page_h: int) -> np.ndarray:
    import cv2

    dst = np.float32(mark_centers(page_w, page_h))
    m = cv2.getPerspectiveTransform(np.float32(marks), dst)
    fw, fh = frame_size(page_w, page_h)
    return cv2.warpPerspective(gray_or_rgb, m, (fw, fh), flags=cv2.INTER_LINEAR, borderValue=(255, 255, 255))


def crop_box(frame: np.ndarray, box: List[float], page_w: int, page_h: int) -> bytes:
    x, y, bw, bh = box
    x0, y0 = int(x * page_w), int(BAND + y * page_h)
    x1, y1 = int((x + bw) * page_w), int(BAND + (y + bh) * page_h)
    part = frame[max(0, y0):max(y0 + 1, y1), max(0, x0):max(x0 + 1, x1)]
    return to_jpeg(Image.fromarray(part))


def analyse(data: bytes, page_sizes: Dict[int, Tuple[int, int]]) -> Dict[str, Any]:
    """Một ảnh → {qr: (run, student, page) | None, frame: ảnh đã nắn (RGB numpy) | None}."""
    from PIL import ImageOps

    gray = _gray(data)
    qr = read_qr(gray)
    if not qr:
        return {"qr": None, "frame": None}
    size = page_sizes.get(qr[2])
    marks = find_marks(gray)
    if not size or not marks:
        return {"qr": qr, "frame": None}
    w, h = size
    if w != 1240:
        w, h = 1240, round(h * 1240 / w)
    rgb = np.array(ImageOps.exif_transpose(Image.open(io.BytesIO(data))).convert("RGB"))
    return {"qr": qr, "frame": rectify(rgb, marks, w, h), "size": (w, h)}
