"""
CƠ THỂ NGƯỜI: CÁC CƠ QUAN NỘI TẠNG cho bảng (preset `BIO_HUMAN_BODY`): vỏ cơ thể trong mờ + 21 cơ quan chạm chọn được, đặt đúng chỗ.
Phổi, tim, cơ hoành, gan, dạ dày, ruột non, ruột già lấy từ bộ giải phẫu mở đã xử lý (`assets/zanat-organs.glb`, nhóm `ZM_`, Z-Anatomy / BodyParts3D,
CC BY-SA 4.0 — xem `assets/ZANATOMY-LICENSE.md`), dựng đứng lại; não, khí quản, thực quản, tuyến giáp, thận, tuyến trên thận, niệu quản, bàng quang,
lách, tụy, túi mật, động mạch chủ, tĩnh mạch chủ, tủy sống dựng bằng metaball (thận trong Z-Anatomy có giấy phép cấm thương mại nên KHÔNG dùng).
Nút `bd_<id>`; quy ước toạ độ ở `body_kit.py`. Xuất `body-organs.glb` + `src/data/body/organs.json`.

Chạy:  <python có bpy> tools/lab-models/body_organs.py -- apps/teacher-board/public/models [ảnh xem thử.png]
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from body_kit import *  # noqa: E402,F403
from body_kit import decimate, displace, flat, keep, mb, part, remap, render, smooth, stats, weld, write_outlines  # noqa: E402
from kit import PREVIEW, export_glb  # noqa: E402
from organic import blend, boolean, ell, fbm, tint  # noqa: E402
from organs import zanat  # noqa: E402

PRE = 'bd'

# ------------------------------------------------------------------ vỏ cơ thể (trong mờ, không chạm chọn)
sk = [('E', (0, 6.56, 0.0), (0.31, 0.44, 0.37)), ('C', (0, 6.12, -0.03), (0, 5.82, -0.05), 0.2), ('E', (0, 5.18, 0.0), (0.62, 0.72, 0.44)), ('E', (0, 4.32, 0.02), (0.53, 0.62, 0.38)), ('E', (0, 3.78, 0.0), (0.6, 0.44, 0.4))]
for sx in (-1, 1):
    sk += [('C', (sx * 0.3, 5.7, 0), (sx * 0.78, 5.64, -0.03), 0.2), ('C', (sx * 0.8, 5.6, -0.03), (sx * 0.82, 4.5, -0.02), 0.16), ('C', (sx * 0.82, 4.5, -0.02), (sx * 0.9, 3.45, 0.01), 0.125), ('E', (sx * 0.93, 3.05, 0.02), (0.1, 0.32, 0.055)),
           ('C', (sx * 0.36, 3.6, 0), (sx * 0.27, 2.1, 0), 0.25), ('C', (sx * 0.27, 2.05, 0), (sx * 0.24, 0.4, -0.02), 0.165), ('C', (sx * 0.25, 0.1, -0.1), (sx * 0.27, 0.08, 0.6), 0.1)]
skin = mb('skin', sk, res=0.07)
smooth(skin, it=2)
part(PRE, 'skin', skin, flat('#E8C3A6', 0.03), rough=0.6, coat=0.1, budget=9000)

# ------------------------------------------------------------------ nội tạng thật (bộ ZM_ nằm ngửa → dựng đứng: đầu −x → +y, trước +y → +z, bên trái của người −z → +x)
zm = zanat('ZM_')


def stand(p):
    return (-p[2], -p[0] + 4.60, (p[1] - 0.30) * 2.3 + 0.02)


NAMES = {'lung': 'lung', 'heart': 'heart', 'diaphragm': 'diaphragm', 'liver': 'liver', 'stomach': 'stomach', 'smallint': 'smallint', 'largeint': 'largeint'}
for src, pid in NAMES.items():
    if src in zm:
        keep(PRE, pid, remap(zm[src], stand))
    else:
        print('THIEU', src)

# ------------------------------------------------------------------ cơ quan dựng thêm
brain = mb('brain', [('E', (0.0, 6.68, -0.02), (0.25, 0.235, 0.31)), ('E', (0, 6.46, -0.22), (0.17, 0.1, 0.13)), ('C', (0, 6.44, -0.1), (0, 6.28, -0.12), 0.06)], res=0.022)
weld(brain)


def gyr(p):
    r = abs(fbm((p[0], p[1], p[2]), 9.0, 2))
    s = max(0.0, 1 - r / 0.25)
    return s * s * (3 - 2 * s)


displace(brain, lambda p, n: -0.014 * gyr(p))
smooth(brain, it=2)
part(PRE, 'brain', brain, lambda p, n: blend(tint('#DDAE9F', 1 + 0.06 * fbm(p, 20)), '#7E4F4A', 0.7 * gyr(p)), coat=0.4)
part(PRE, 'spinal', mb('cord', [('C', (0, 6.28, -0.12), (0, 5.9, -0.08), 0.04), ('C', (0, 5.9, -0.08), (0, 5.2, -0.3), 0.038), ('C', (0, 5.2, -0.3), (0, 4.5, -0.2), 0.036)], res=0.014), flat('#EADDC8', 0.05), coat=0.3, budget=1500)
tr = mb('trachea', [('C', (0, 6.06, 0.06), (0, 5.44, -0.04), 0.058)], res=0.014)
weld(tr)
displace(tr, lambda p, n: 0.008 * math.sin(p[1] * 95))
part(PRE, 'trachea', tr, lambda p, n: blend('#EADBCB', '#C9A99A', 0.5 + 0.5 * math.sin(p[1] * 95)), coat=0.3, budget=2500)
part(PRE, 'esophagus', mb('eso', [('C', (0, 6.06, -0.02), (0.02, 5.4, -0.12), 0.04), ('C', (0.02, 5.4, -0.12), (0.08, 4.86, -0.06), 0.04)], res=0.014), flat('#D39484', 0.07), coat=0.4, budget=1800)
part(PRE, 'thyroid', mb('thy', [('E', (0.075, 5.94, 0.08), (0.045, 0.095, 0.04)), ('E', (-0.075, 5.94, 0.08), (0.045, 0.095, 0.04)), ('E', (0, 5.9, 0.105), (0.06, 0.03, 0.025))], res=0.012), flat('#B4514A', 0.08), coat=0.4, budget=1800)
kid = []
for sx, yy in ((1, 4.46), (-1, 4.40)):
    k = mb('kid', [('E', (sx * 0.31, yy, -0.22), (0.105, 0.20, 0.085)), ('E', (sx * 0.29, yy + 0.1, -0.22), (0.1, 0.1, 0.08)), ('E', (sx * 0.29, yy - 0.1, -0.22), (0.1, 0.1, 0.08))], res=0.016)
    boolean(k, ell('hil', (sx * 0.19, yy, -0.22), (0.07, 0.085, 0.12), None, seg=18), 'DIFFERENCE')
    kid.append(k)
part(PRE, 'kidney', kid, flat('#8C3A30', 0.1), coat=0.45, budget=3600)
part(PRE, 'adrenal', [mb('adr', [('E', (sx * 0.28, yy, -0.22), (0.075, 0.04, 0.04))], res=0.012) for sx, yy in ((1, 4.69), (-1, 4.63))], flat('#D8A441', 0.06), coat=0.3, budget=1200)
part(PRE, 'ureter', [mb('ur', [('C', (sx * 0.22, yy, -0.21), (sx * 0.2, 3.95, -0.16), 0.02), ('C', (sx * 0.2, 3.95, -0.16), (sx * 0.07, 3.64, 0.04), 0.02)], res=0.01) for sx, yy in ((1, 4.44), (-1, 4.38))], flat('#E6CFA0', 0.04), coat=0.3, budget=2000)
part(PRE, 'bladder', mb('bl', [('E', (0, 3.6, 0.1), (0.135, 0.115, 0.115)), ('C', (0, 3.5, 0.1), (0, 3.4, 0.12), 0.03)], res=0.016), flat('#E2C078', 0.07), coat=0.45, budget=2000)
part(PRE, 'spleen', mb('spl', [('E', (0.43, 4.78, -0.2), (0.095, 0.165, 0.075))], res=0.016), flat('#6A2638', 0.1), coat=0.45, budget=1800)
part(PRE, 'pancreas', mb('pan', [('E', (-0.13, 4.5, -0.1), (0.085, 0.075, 0.05)), ('C', (-0.1, 4.52, -0.1), (0.33, 4.62, -0.15), 0.05)], res=0.014), lambda p, n: tint('#E6C28E', 1 + 0.12 * fbm(p, 30)), coat=0.35, budget=2200)
part(PRE, 'gallbladder', mb('gb', [('E', (-0.24, 4.6, 0.2), (0.04, 0.085, 0.04))], res=0.01), flat('#5E8A3A', 0.08), coat=0.5, budget=1000)
part(PRE, 'aorta', mb('aorta', [('C', (0.02, 5.3, 0.02), (0.03, 5.52, -0.02), 0.055), ('C', (0.03, 5.52, -0.02), (0.07, 5.5, -0.18), 0.055), ('C', (0.07, 5.5, -0.18), (0.05, 4.0, -0.2), 0.05), ('C', (0.05, 4.0, -0.2), (0.2, 3.7, -0.08), 0.035), ('C', (0.05, 4.0, -0.2), (-0.14, 3.7, -0.08), 0.035),
                                ('C', (0.03, 5.52, -0.02), (0.1, 5.95, 0.0), 0.022), ('C', (0.0, 5.52, -0.02), (-0.1, 5.95, 0.0), 0.022)], res=0.014), flat('#C22C2C', 0.06), coat=0.45, budget=4000)
part(PRE, 'vena_cava', mb('vc', [('C', (-0.1, 5.45, -0.04), (-0.1, 5.2, -0.06), 0.05), ('C', (-0.09, 4.85, -0.14), (-0.07, 4.0, -0.2), 0.052), ('C', (-0.07, 4.0, -0.2), (-0.2, 3.7, -0.1), 0.036), ('C', (-0.07, 4.0, -0.2), (0.14, 3.7, -0.1), 0.036)], res=0.014), flat('#3A5CB5', 0.06), coat=0.45, budget=3000)

stats()
write_outlines('organs')
export_glb('body-organs.glb')
if PREVIEW:
    bpy.data.objects['bd_skin'].hide_render = True
    render(PREVIEW, (1.2, 4.9, 5.6), (0, 4.9, 0), lens=42, res=(1000, 1200))
    render(PREVIEW.replace('.png', '-back.png'), (-1.2, 4.9, -5.6), (0, 4.9, 0), lens=42, res=(1000, 1200))
