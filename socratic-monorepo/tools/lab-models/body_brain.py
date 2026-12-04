"""
NÃO NGƯỜI cho bảng (preset `BIO_BRAIN`): hai bán cầu đại não chia bốn thùy (nếp cuộn não tạo bằng dịch đỉnh theo nhiễu), tiểu não, thân não
(não giữa, cầu não, hành não), tủy sống và các cấu trúc đường giữa (thể chai, đồi thị, vùng dưới đồi, tuyến yên, tuyến tùng).
Nút `br_<id>` là nửa TRÁI (x > 0) hoặc cấu trúc đường giữa; `br_<id>__R` là nửa phải: chế độ "bổ dọc" ẩn các nút `__R`.
Não dài 4 đơn vị (trước = +z), tâm ở gốc. Xuất `body-brain.glb` + `src/data/body/brain.json` (đường bao mặt bên).

Chạy:  <python có bpy> tools/lab-models/body_brain.py -- apps/teacher-board/public/models [ảnh xem thử.png]
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from body_kit import *  # noqa: E402,F403
from body_kit import bisect, decimate, displace, weld, flat, mb, mirrored, part, render, smooth, split_by, stats, write_outlines  # noqa: E402
from kit import PREVIEW, export_glb  # noqa: E402
from organic import blend, fbm, tint  # noqa: E402

PRE = 'br'


def sulcus(p):
    """0 ở đỉnh nếp cuộn … 1 ở đáy rãnh: các rãnh ngoằn ngoèo là đường mức 0 của nhiễu"""
    r = abs(fbm((p[0] * 0.8, p[1], p[2]), 1.7, 2))
    s = max(0.0, 1 - r / 0.26)
    return s * s * (3 - 2 * s)


def cortex(hx):
    def fn(p, n):
        if n.x < -0.92 and p[0] < 0.09:  # mặt trong (mặt cắt dọc giữa)
            return tint('#E9D3C5', 1 + 0.05 * fbm(p, 6))
        s = sulcus(p)
        return blend(tint(hx, 1 + 0.07 * fbm(p, 7)), '#7E4F4A', 0.75 * s)
    return fn


# ------------------------------------------------------------------ bán cầu đại não trái (x > 0)
hemi = mb('hemi', [('E', (0.74, 0.38, -0.05), (0.80, 1.12, 1.92)), ('E', (0.70, 0.30, 1.12), (0.72, 0.98, 0.92)), ('E', (0.98, -0.50, 0.50), (0.56, 0.50, 1.12)), ('E', (0.66, 0.20, -1.42), (0.62, 0.86, 0.62)), ('E', (0.55, 0.9, 0.0), (0.55, 0.7, 1.6))], res=0.042)
weld(hemi)
displace(hemi, lambda p, n: -0.07 * sulcus(p))
smooth(hemi, it=4, factor=0.5)
# giảm lưới khi còn là MỘT khối kín (giảm sau khi tách thùy làm rách mép)
hemi.data.calc_loop_triangles()
decimate(hemi, min(1.0, 30000 / len(hemi.data.loop_triangles)))
smooth(hemi, it=1, factor=0.4)
bisect(hemi, x=0.035, keep_left=True)


def lobe(p):
    x, y, z = p
    if z < 1.05 and y < -0.28 + (1.05 - z) * 0.36 and z > -1.05 and y < 0.42:
        return 'temporal'
    if z > 0.28 - 0.36 * (y - 0.5):
        return 'frontal'
    if z < -1.12 - 0.15 * (y - 0.3):
        return 'occipital'
    return 'parietal'


TINT = {'frontal': '#DDAE9F', 'parietal': '#DDAE9F', 'temporal': '#DDAE9F', 'occipital': '#DDAE9F'}
for name, o in split_by(hemi, lobe, shrink=1.0).items():
    r = mirrored(o, 'tmp')
    part(PRE, name, o, cortex(TINT[name]), rough=0.45, coat=0.4, budget=None)
    part(PRE, name + '__R', r, lambda p, n, hx=TINT[name]: cortex(hx)((-p[0], p[1], p[2]), type(n)((-n.x, n.y, n.z))), rough=0.45, coat=0.4, budget=None)

# ------------------------------------------------------------------ tiểu não (hai bán cầu, nếp lá ngang)
cb = mb('cb', [('E', (0.58, -0.86, -1.12), (0.74, 0.54, 0.72)), ('E', (0.12, -0.82, -1.2), (0.3, 0.46, 0.6))], res=0.035)
weld(cb)
displace(cb, lambda p, n: 0.022 * math.sin(p[1] * 46 + 2.5 * fbm(p, 2.2)) * (1 - abs(n.y) * 0.6))
cb.data.calc_loop_triangles()
decimate(cb, min(1.0, 7000 / len(cb.data.loop_triangles)))
bisect(cb, x=0.02, keep_left=True)


def cbc(p, n):
    if n.x < -0.92 and abs(p[0]) < 0.07:  # mặt cắt: "cây sống" chất trắng phân nhánh trong chất xám
        r = abs(fbm((0, p[1] * 1.2, p[2] * 1.2), 3.2, 2))
        return blend('#D9A090', '#F3EADB', max(0.0, 1 - r / 0.1))
    return blend(tint('#D8A294', 1 + 0.06 * fbm(p, 8)), '#8E5F58', 0.5 * max(0.0, -math.sin(p[1] * 46 + 2.5 * fbm(p, 2.2))))


cbr = mirrored(cb, 'tmp')
part(PRE, 'cerebellum', cb, cbc, rough=0.45, coat=0.4, budget=6000)
part(PRE, 'cerebellum__R', cbr, lambda p, n: cbc((-p[0], p[1], p[2]), type(n)((-n.x, n.y, n.z))), rough=0.45, coat=0.4, budget=6000)

# ------------------------------------------------------------------ cấu trúc đường giữa và thân não
cc = [(0.34, 1.02), (0.56, 0.86), (0.70, 0.45), (0.74, -0.05), (0.66, -0.55), (0.46, -0.98), (0.30, -1.02)]
part(PRE, 'callosum', mb('cc', [('C', (0, cc[i][0], cc[i][1]), (0, cc[i + 1][0], cc[i + 1][1]), 0.13) for i in range(len(cc) - 1)] + [('E', (0, 0.34, 1.0), (0.14, 0.16, 0.14))], res=0.03), flat('#F3EBDD', 0.04), coat=0.3)
part(PRE, 'thalamus', mb('th', [('E', (0, 0.20, -0.16), (0.30, 0.22, 0.38))], res=0.03), flat('#C39A88', 0.07), coat=0.3)
part(PRE, 'hypothalamus', mb('hy', [('E', (0, -0.10, 0.24), (0.20, 0.14, 0.22))], res=0.025), flat('#C68578', 0.07), coat=0.3)
part(PRE, 'pituitary', mb('pi', [('E', (0, -0.50, 0.42), (0.12, 0.10, 0.13)), ('C', (0, -0.22, 0.30), (0, -0.42, 0.40), 0.035)], res=0.016), flat('#C25E5E', 0.06), coat=0.4)
part(PRE, 'pineal', mb('pn', [('E', (0, 0.20, -0.70), (0.07, 0.065, 0.10))], res=0.014), flat('#A9744F', 0.05), coat=0.3)
part(PRE, 'midbrain', mb('mid', [('C', (0, -0.04, -0.34), (0, -0.40, -0.26), 0.25)], res=0.03), flat('#E0C7B0', 0.06), coat=0.3)
part(PRE, 'pons', mb('pons', [('E', (0, -0.72, -0.10), (0.36, 0.30, 0.36))], res=0.03), flat('#E7D2BC', 0.06), coat=0.3)
part(PRE, 'medulla', mb('med', [('C', (0, -1.02, -0.30), (0, -1.50, -0.44), 0.20)], res=0.03), flat('#DEC6AE', 0.06), coat=0.3)
part(PRE, 'spinal', mb('sp', [('C', (0, -1.62, -0.47), (0, -2.35, -0.56), 0.15)], res=0.028), flat('#EADDC8', 0.05), coat=0.3)

stats()
write_outlines('brain', view='side')
export_glb('body-brain.glb')
if PREVIEW:
    render(PREVIEW, (9, 1.5, 2.5), (0, -0.3, 0), lens=50, res=(1000, 800))
    for o in [o for o in bpy.data.objects if o.name.endswith('__R')]:
        o.hide_render = True
    render(PREVIEW.replace('.png', '-cut.png'), (-9, 0.8, 0.5), (0, -0.3, 0), lens=50, res=(1000, 800))
