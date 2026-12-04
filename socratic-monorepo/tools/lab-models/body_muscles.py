"""
HỆ CƠ NGƯỜI cho bảng (preset `BIO_MUSCLES`): 20 nhóm cơ lớn (mặt trước và mặt sau) phủ trên bộ xương `body-skeleton.glb` (phải dựng trước).
Nút `ms_<id>`; cơ hai bên gộp một nút. Thớ cơ vẽ bằng màu đỉnh chạy dọc hướng cơ. Xuất `body-muscles.glb` + `src/data/body/muscles.json`.

Chạy:  <python có bpy> tools/lab-models/body_muscles.py -- apps/teacher-board/public/models [ảnh xem thử.png]
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from body_kit import *  # noqa: E402,F403
from body_kit import both, decimate, flat, keep, mb, part, render, stats, write_outlines  # noqa: E402
from kit import OUT, PREVIEW, export_glb, join  # noqa: E402
from organic import blend, fbm, tint  # noqa: E402

PRE = 'ms'

# ------------------------------------------------------------------ bộ xương làm nền (một nút, đã giảm lưới)
before = set(bpy.data.objects)
bpy.ops.import_scene.gltf(filepath=os.path.join(OUT, 'body-skeleton.glb'))
bones = [o for o in set(bpy.data.objects) - before if o.type == 'MESH']
for o in set(bpy.data.objects) - before - set(bones):
    bpy.data.objects.remove(o, do_unlink=True)
sk = join('bones', bones)
sk.data.calc_loop_triangles()
decimate(sk, 26000 / len(sk.data.loop_triangles))
keep(PRE, 'bones', sk)


def fibre(ax, hx='#A6332B'):
    """thớ cơ chạy dọc trục `ax` (vectơ three.js): sọc sáng tối mảnh vuông góc với mặt cắt ngang; hai đầu nhạt dần thành gân"""
    L = math.sqrt(sum(a * a for a in ax))
    u = [a / L for a in ax]

    def fn(p, n):
        along = p[0] * u[0] + p[1] * u[1] + p[2] * u[2]
        across = math.sqrt(max(0.0, p[0] ** 2 + p[1] ** 2 + p[2] ** 2 - along * along))
        s = 0.5 + 0.5 * math.sin(across * 140 + 3 * fbm(p, 3))
        return blend(tint(hx, 1 + 0.1 * fbm(p, 6)), '#D98277', 0.35 * s)
    return fn


def muscle(pid, elems, ax, res=0.022, budget=3200, hx='#A6332B'):
    part(PRE, pid, both(mb(pid, elems, res=res)), lambda p, n, f=fibre(ax, hx): f((abs(p[0]), p[1], p[2]), n), rough=0.5, coat=0.3, budget=budget)


V = (0, 1, 0)
muscle('masseter', [('E', (0.225, 6.24, 0.1), (0.04, 0.095, 0.06))], V, res=0.012, budget=1200)
muscle('scm', [('C', (0.07, 5.69, 0.34), (0.245, 6.27, -0.08), 0.045)], (0.18, 0.58, -0.42), res=0.014, budget=1600)
muscle('trapezius', [('E', (0.26, 5.78, -0.42), (0.34, 0.2, 0.08)), ('E', (0.12, 5.95, -0.25), (0.14, 0.26, 0.1)), ('E', (0.1, 5.3, -0.5), (0.16, 0.5, 0.055))], (1, 0.4, 0))
muscle('deltoid', [('E', (0.85, 5.56, -0.04), (0.15, 0.25, 0.2)), ('E', (0.84, 5.3, -0.02), (0.08, 0.14, 0.09))], V)
muscle('pectoralis', [('E', (0.33, 5.36, 0.37), (0.3, 0.21, 0.09)), ('C', (0.5, 5.4, 0.32), (0.76, 5.42, 0.08), 0.09)], (1, 0.15, 0))
muscle('biceps', [('E', (0.81, 5.0, 0.08), (0.085, 0.3, 0.085)), ('C', (0.8, 5.3, 0.06), (0.86, 4.42, 0.03), 0.04)], V)
muscle('triceps', [('E', (0.8, 5.02, -0.13), (0.09, 0.32, 0.09)), ('C', (0.79, 4.75, -0.1), (0.78, 4.5, -0.08), 0.04)], V)
muscle('forearm', [('E', (0.85, 4.15, 0.02), (0.085, 0.27, 0.075)), ('C', (0.86, 4.0, 0.02), (0.9, 3.5, 0.02), 0.045)], V)
muscle('rectus', [('E', (0.105, 4.98 - 0.27 * i, 0.39 - 0.012 * i), (0.095, 0.12, 0.05)) for i in range(4)] + [('E', (0.09, 3.86, 0.33), (0.08, 0.12, 0.045))], V)
muscle('oblique', [('E', (0.42, 4.5, 0.18), (0.13, 0.42, 0.24))], (0.5, 1, 0))
muscle('latissimus', [('E', (0.36, 4.86, -0.38), (0.26, 0.5, 0.09)), ('C', (0.5, 5.2, -0.3), (0.74, 5.4, -0.1), 0.07)], (0.6, 1, 0))
muscle('gluteus', [('E', (0.32, 3.74, -0.3), (0.27, 0.3, 0.2))], (0.7, 1, 0), budget=2600)
muscle('quadriceps', [('E', (0.4, 3.0, 0.13), (0.16, 0.6, 0.15)), ('C', (0.3, 2.5, 0.12), (0.27, 2.2, 0.13), 0.07)], V, budget=4000)
muscle('hamstrings', [('E', (0.38, 2.95, -0.14), (0.14, 0.58, 0.13))], V)
muscle('adductors', [('C', (0.13, 3.5, 0.0), (0.22, 2.6, 0.0), 0.09)], V)
muscle('gastrocnemius', [('E', (0.21, 1.55, -0.14), (0.085, 0.33, 0.1)), ('E', (0.31, 1.58, -0.14), (0.08, 0.3, 0.1))], V)
muscle('tibialis', [('C', (0.31, 1.78, 0.07), (0.27, 0.7, 0.05), 0.05)], V, res=0.016, budget=1800)
part(PRE, 'achilles', both(mb('ach', [('C', (0.26, 1.2, -0.15), (0.25, 0.22, -0.18), 0.032)], res=0.012)), flat('#EDE6D6', 0.05), coat=0.35, budget=1200)

stats()
write_outlines('muscles')
export_glb('body-muscles.glb')
if PREVIEW:
    render(PREVIEW, (1.5, 3.8, 11), (0, 3.5, 0), lens=42, res=(900, 1200))
    render(PREVIEW.replace('.png', '-back.png'), (-1.5, 3.8, -11), (0, 3.5, 0), lens=42, res=(900, 1200))
