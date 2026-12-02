"""
BỘ XƯƠNG NGƯỜI cho bảng (preset `BIO_SKELETON`): 36 nhóm xương chạm chọn được, dựng bằng metaball theo số đo nhân trắc người 1,75 m.
Nút `sk_<id>`; xem quy ước ở `body_kit.py`. Xuất `body-skeleton.glb` + `src/data/body/skeleton.json` (đường bao 2D).

Chạy:  <python có bpy> tools/lab-models/body_skeleton.py -- apps/teacher-board/public/models [ảnh xem thử.png]
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from body_kit import *  # noqa: E402,F403
from body_kit import both, curve, flat, lerp, mb, mirrored, part, render, split_by, solidify, stats, vlerp, write_outlines  # noqa: E402
from kit import PREVIEW, export_glb, join  # noqa: E402
from organic import blend, boolean, cells, ell, fbm, polyfin, tint  # noqa: E402

PRE = 'sk'


def bone(p, n):
    """ngà xương: loang nhẹ, lỗ xốp li ti sẫm hơn"""
    c = tint('#E9DFC6', 1 + 0.09 * fbm(p, 5.0))
    d0, _ = cells(p, 30.0)
    return blend(c, '#B9A784', max(0.0, 1 - d0 / 0.1) * 0.35) if d0 < 0.1 else c


CART = flat('#DCE0D2', 0.05)
DISC = flat('#A9B8BE', 0.05)
ENAMEL = flat('#F6F3E8', 0.03)


# ------------------------------------------------------------------ cột sống
SPINE_Z = [(3.30, -0.36), (3.45, -0.42), (3.90, -0.20), (4.25, -0.12), (4.62, -0.22), (5.18, -0.34), (5.74, -0.16), (5.98, -0.04), (6.22, -0.10)]


def spine_z(y):
    return curve(SPINE_Z, y)


def vertebra(y, hh, rb, spin=1.0, trans=1.0, res=0.022):
    z = spine_z(y)
    el = [('E', (0, y, z), (rb, hh * 0.86, rb * 0.82)),
          ('C', (0, y, z - rb * 0.95), (0, y - hh * 0.9 * spin, z - rb * (1.6 + 0.9 * spin)), rb * 0.3)]
    for sx in (-1, 1):
        el.append(('C', (sx * rb * 0.55, y, z - rb * 1.0), (sx * rb * (1.2 + 0.8 * trans), y + hh * 0.1, z - rb * 1.3), rb * 0.26))
    return mb('v', el, res=res)


def segment(y_top, y_bot, n, rb0, rb1, spin, trans):
    """n đốt sống xếp đều từ y_top xuống y_bot; trả (các đốt, các đĩa đệm, tâm từng đốt)"""
    h = (y_top - y_bot) / n
    vs, ds, cs = [], [], []
    for i in range(n):
        y = y_top - h * (i + 0.5)
        rb = lerp(rb0, rb1, i / max(1, n - 1))
        vs.append(vertebra(y, h * 0.4, rb, spin, trans))
        cs.append((y, spine_z(y), rb))
        yd = y - h * 0.5
        ds.append(ell('d', (0, yd, spine_z(yd)), (rb * 0.95, h * 0.11, rb * 0.78), None, seg=20))
    return vs, ds, cs


cerv, d1, _ = segment(6.22, 5.74, 7, 0.065, 0.085, 0.7, 0.9)
thor, d2, TC = segment(5.74, 4.62, 12, 0.09, 0.125, 1.5, 1.0)
lumb, d3, _ = segment(4.62, 3.90, 5, 0.135, 0.155, 0.8, 1.35)
part(PRE, 'cervical', cerv, bone)
part(PRE, 'thoracic', thor, bone, budget=9000)
part(PRE, 'lumbar', lumb, bone)
part(PRE, 'disc', d1 + d2 + d3[:-1], DISC, rough=0.4, coat=0.3)
for o in d3[-1:]:
    import bpy as _bpy
    _bpy.data.objects.remove(o, do_unlink=True)

sac = [('E', (0, 3.80, -0.25), (0.20, 0.11, 0.085)), ('E', (0, 3.68, -0.31), (0.16, 0.10, 0.075)), ('E', (0, 3.56, -0.37), (0.11, 0.09, 0.06)), ('E', (0, 3.47, -0.41), (0.07, 0.06, 0.05))]
for sx in (-1, 1):
    sac.append(('E', (sx * 0.15, 3.80, -0.30), (0.08, 0.10, 0.07)))
part(PRE, 'sacrum', mb('sacrum', sac, res=0.022), bone)
part(PRE, 'coccyx', mb('coccyx', [('E', (0, 3.40, -0.425), (0.04, 0.035, 0.035)), ('E', (0, 3.345, -0.415), (0.032, 0.03, 0.03)), ('E', (0, 3.30, -0.395), (0.024, 0.026, 0.024))], res=0.012), bone)

# ------------------------------------------------------------------ lồng ngực
A_I = [0.22, 0.32, 0.40, 0.46, 0.50, 0.53, 0.55, 0.56, 0.55, 0.53, 0.48, 0.42]
D_I = [0.24, 0.30, 0.35, 0.38, 0.40, 0.41, 0.42, 0.42, 0.41, 0.40, 0.38, 0.36]
TH1 = [150, 152, 152, 150, 150, 148, 146, 140, 136, 130, 104, 82]
DROP = [0.18, 0.30, 0.38, 0.45, 0.50, 0.55, 0.60, 0.62, 0.60, 0.55, 0.35, 0.25]
STERN_Y = [5.60, 5.48, 5.37, 5.26, 5.16, 5.08, 5.01]


def rib_pts(i, sx=1):
    y0, z0, _rb = TC[i]
    a, d = A_I[i], D_I[i]
    cz = z0 - 0.06 + d
    pts = []
    n = 14
    for k in range(n + 1):
        f = k / n
        th = math.radians(lerp(14, TH1[i], f))
        pts.append((sx * a * math.sin(th), y0 - DROP[i] * (f ** 1.25), cz - d * math.cos(th)))
    return pts


def tube_mesh(name, pts, r0, r1=None, flatten=1.0):
    """ống qua các điểm (three.js) có bán kính đổi dần; dùng metaball con nhộng nối tiếp → khối liền, hơi dẹt"""
    r1 = r0 if r1 is None else r1
    el = []
    for k in range(len(pts) - 1):
        f = k / max(1, len(pts) - 2)
        el.append(('C', pts[k], pts[k + 1], lerp(r0, r1, f)))
    return mb(name, el, res=0.018)


ribs = {'ribs_true': [], 'ribs_false': [], 'ribs_floating': []}
cart = []
ends = []
for i in range(12):
    key = 'ribs_true' if i < 7 else 'ribs_false' if i < 10 else 'ribs_floating'
    for sx in (-1, 1):
        pts = rib_pts(i, sx)
        ribs[key].append(tube_mesh('rib', pts, 0.034 if i else 0.04, 0.028))
        if sx == 1:
            ends.append(pts[-1])
    e = ends[i]
    if i < 7:
        tgt = (0.075, STERN_Y[i], 0.40)
        mid = (lerp(e[0], tgt[0], 0.55), lerp(e[1], tgt[1], 0.35) - 0.02, lerp(e[2], tgt[2], 0.6) + 0.03)
    elif i < 10:
        pe = ends[i - 1]
        ptgt = (0.075, STERN_Y[6], 0.40) if i == 7 else ends[i - 2]
        tgt = vlerp(pe, ptgt, 0.42)
        mid = vlerp(e, tgt, 0.5)
        mid = (mid[0], mid[1] - 0.015, mid[2] + 0.02)
    else:
        tgt = None
    if tgt:
        for sx in (-1, 1):
            cart.append(tube_mesh('cart', [(sx * q[0], q[1], q[2]) for q in (e, mid, tgt)], 0.03, 0.03))
    else:
        for sx in (-1, 1):
            cart.append(mb('tip', [('E', (sx * e[0], e[1], e[2]), (0.03, 0.03, 0.03))], res=0.012))
for k, v in ribs.items():
    part(PRE, k, v, bone, budget={'ribs_true': 14000, 'ribs_false': 6000, 'ribs_floating': 2400}[k])
part(PRE, 'cartilage', cart, CART, rough=0.35, coat=0.35, budget=6000)
part(PRE, 'sternum', [ell('manu', (0, 5.60, 0.385), (0.12, 0.10, 0.04), None, seg=24), ell('body', (0, 5.38, 0.405), (0.075, 0.16, 0.034), None, seg=24), ell('body2', (0, 5.17, 0.42), (0.08, 0.15, 0.034), None, seg=24), ell('xiph', (0, 4.975, 0.425), (0.036, 0.07, 0.02), None, seg=16)], bone)

# ------------------------------------------------------------------ đai vai và tay (bên trái của người = +x; bên phải là bản đối xứng)
part(PRE, 'clavicle', both(tube_mesh('clav', [(0.06, 5.665, 0.365), (0.22, 5.70, 0.41), (0.42, 5.735, 0.34), (0.60, 5.765, 0.16), (0.755, 5.785, 0.03)], 0.04, 0.035)), bone)
blade = polyfin('blade', [(0.70, 5.63, -0.20), (0.56, 5.70, -0.36), (0.42, 5.67, -0.46), (0.39, 5.42, -0.51), (0.41, 5.18, -0.52), (0.47, 4.97, -0.50), (0.56, 5.22, -0.42), (0.66, 5.48, -0.27)], None, thick=0.035)
sc_el = [('C', (0.40, 5.50, -0.53), (0.66, 5.68, -0.31), 0.034), ('C', (0.66, 5.68, -0.31), (0.80, 5.775, -0.03), 0.04), ('E', (0.705, 5.60, -0.16), (0.05, 0.075, 0.06)), ('C', (0.66, 5.66, -0.12), (0.62, 5.62, 0.10), 0.03),
         ('C', (0.42, 5.67, -0.46), (0.47, 4.97, -0.50), 0.028), ('C', (0.47, 4.97, -0.50), (0.68, 5.52, -0.24), 0.03)]
sc = join('scap', [blade, mb('scapb', sc_el, res=0.02)])
part(PRE, 'scapula', both(sc), bone)
part(PRE, 'humerus', both(mb('hum', [('E', (0.745, 5.615, -0.06), (0.09, 0.09, 0.09)), ('E', (0.80, 5.60, -0.04), (0.06, 0.07, 0.06)), ('C', (0.775, 5.50, -0.05), (0.80, 4.56, -0.02), 0.052),
                                     ('E', (0.76, 4.47, -0.02), (0.07, 0.055, 0.05)), ('E', (0.85, 4.47, -0.01), (0.06, 0.05, 0.05))], res=0.02)), bone)
part(PRE, 'ulna', both(mb('ulna', [('E', (0.775, 4.49, -0.07), (0.045, 0.07, 0.05)), ('C', (0.775, 4.42, -0.04), (0.845, 3.48, 0.0), 0.03), ('E', (0.848, 3.44, 0.0), (0.028, 0.035, 0.028))], res=0.016)), bone)
part(PRE, 'radius', both(mb('radius', [('E', (0.865, 4.385, 0.0), (0.04, 0.03, 0.04)), ('C', (0.865, 4.36, 0.0), (0.925, 3.52, 0.02), 0.028), ('E', (0.925, 3.445, 0.02), (0.055, 0.05, 0.036))], res=0.016)), bone)
carp = []
for r_, (yy, xs) in enumerate(((3.37, (0.85, 0.89, 0.93, 0.965)), (3.305, (0.845, 0.885, 0.925, 0.965)))):
    for j, x in enumerate(xs):
        carp.append(mb('c', [('E', (x, yy, 0.01 + 0.004 * ((j + r_) % 2)), (0.022, 0.03, 0.022))], res=0.01))
part(PRE, 'carpals', [o for c in carp for o in both(c)], bone)
FING = [  # (x gốc, x đầu, y gốc, dài đốt bàn, [dài các đốt ngón], bán kính)
    (0.975, 1.07, 3.27, 0.16, [0.13, 0.10], 0.022),
    (0.95, 0.975, 3.25, 0.25, [0.16, 0.10, 0.075], 0.019),
    (0.91, 0.918, 3.25, 0.25, [0.175, 0.115, 0.08], 0.019),
    (0.872, 0.865, 3.25, 0.235, [0.16, 0.105, 0.075], 0.018),
    (0.838, 0.815, 3.255, 0.215, [0.125, 0.08, 0.065], 0.016),
]
meta, phal = [], []
for x0, x1, y0, lm, segs, rr in FING:
    tot = lm + sum(segs)
    def at(s, x0=x0, x1=x1, y0=y0, tot=tot):
        return (lerp(x0, x1, s / tot), y0 - s * (0.94 if x1 - x0 < 0.05 else 0.8), 0.015 + 0.01 * s)
    meta.append(mb('m', [('C', at(0.012), at(lm - 0.012), rr), ('E', at(lm - 0.01), (rr * 1.25,) * 3)], res=0.01))
    s = lm
    for L in segs:
        phal.append(mb('p', [('C', at(s + 0.012), at(s + L - 0.012), rr * 0.82), ('E', at(s + 0.012), (rr * 1.05,) * 3)], res=0.009))
        s += L
part(PRE, 'metacarpals', [o for c in meta for o in both(c)], bone)
part(PRE, 'phalanges_hand', [o for c in phal for o in both(c)], bone)

# ------------------------------------------------------------------ xương chậu và chân
hip = [
    # mào chậu và cánh chậu
    ('C', (0.17, 4.04, -0.40), (0.34, 4.20, -0.32), 0.05), ('C', (0.34, 4.20, -0.32), (0.50, 4.24, -0.14), 0.05), ('C', (0.50, 4.24, -0.14), (0.55, 4.14, 0.04), 0.05), ('C', (0.55, 4.14, 0.04), (0.52, 4.02, 0.15), 0.045),
    ('C', (0.30, 4.08, -0.33), (0.38, 3.82, -0.14), 0.085), ('C', (0.46, 4.10, -0.12), (0.40, 3.80, -0.06), 0.085), ('C', (0.50, 4.02, 0.08), (0.40, 3.80, 0.0), 0.07), ('C', (0.20, 3.98, -0.38), (0.30, 3.78, -0.22), 0.07),
    # ổ cối, ngồi, mu
    ('E', (0.40, 3.73, -0.05), (0.10, 0.11, 0.09)), ('C', (0.38, 3.66, -0.08), (0.27, 3.40, -0.17), 0.065), ('E', (0.265, 3.37, -0.17), (0.06, 0.06, 0.07)),
    ('C', (0.33, 3.72, 0.05), (0.04, 3.63, 0.165), 0.045), ('C', (0.045, 3.56, 0.15), (0.23, 3.39, -0.10), 0.034),
]
hipm = mb('hip', hip, res=0.022)
# hõm ổ cối: khoét chỗ chỏm xương đùi
boolean(hipm, ell('cut', (0.455, 3.715, -0.02), (0.105, 0.105, 0.105), None, seg=24), 'DIFFERENCE')
part(PRE, 'hip', both(hipm), bone, budget=8000)
part(PRE, 'femur', both(mb('femur', [('E', (0.44, 3.715, -0.025), (0.092, 0.092, 0.092)), ('C', (0.46, 3.70, -0.03), (0.60, 3.64, -0.06), 0.055), ('E', (0.625, 3.64, -0.065), (0.065, 0.10, 0.07)), ('E', (0.52, 3.56, -0.09), (0.04, 0.045, 0.04)),
                                      ('C', (0.59, 3.56, -0.055), (0.28, 2.24, 0.0), 0.06), ('E', (0.20, 2.085, -0.02), (0.078, 0.095, 0.105)), ('E', (0.335, 2.085, -0.02), (0.078, 0.095, 0.105)), ('E', (0.27, 2.17, 0.03), (0.10, 0.07, 0.07))], res=0.022)), bone)
part(PRE, 'patella', both(mb('patella', [('E', (0.268, 2.09, 0.135), (0.068, 0.078, 0.034))], res=0.014)), bone)
part(PRE, 'tibia', both(mb('tibia', [('E', (0.20, 1.93, 0.0), (0.085, 0.065, 0.10)), ('E', (0.33, 1.93, 0.0), (0.08, 0.06, 0.095)), ('E', (0.265, 1.84, 0.055), (0.05, 0.06, 0.04)), ('C', (0.26, 1.82, 0.01), (0.235, 0.46, 0.0), 0.052),
                                      ('E', (0.235, 0.36, 0.0), (0.075, 0.07, 0.065)), ('E', (0.185, 0.30, 0.0), (0.035, 0.06, 0.045))], res=0.022)), bone)
part(PRE, 'fibula', both(mb('fibula', [('E', (0.385, 1.85, -0.055), (0.042, 0.05, 0.042)), ('C', (0.385, 1.80, -0.055), (0.325, 0.40, -0.03), 0.024), ('E', (0.322, 0.31, -0.03), (0.038, 0.075, 0.045))], res=0.014)), bone)
tars = [mb('talus', [('E', (0.25, 0.235, 0.02), (0.07, 0.05, 0.095))], res=0.014), mb('calc', [('C', (0.25, 0.13, -0.17), (0.255, 0.15, 0.03), 0.066), ('E', (0.25, 0.10, -0.19), (0.055, 0.06, 0.05))], res=0.016),
        mb('nav', [('E', (0.215, 0.19, 0.155), (0.05, 0.04, 0.035))], res=0.012), mb('cub', [('E', (0.315, 0.13, 0.15), (0.045, 0.04, 0.06))], res=0.012)]
for j, x in enumerate((0.185, 0.225, 0.265)):
    tars.append(mb('cun', [('E', (x, 0.165 - 0.012 * j, 0.225), (0.022, 0.033, 0.04))], res=0.01))
part(PRE, 'tarsals', [o for c in tars for o in both(c)], bone)
TOES = [(0.175, 0.165, 0.30, [0.11, 0.085], 0.032), (0.215, 0.215, 0.29, [0.07, 0.045, 0.035], 0.021), (0.255, 0.262, 0.28, [0.065, 0.04, 0.032], 0.02), (0.292, 0.305, 0.26, [0.06, 0.038, 0.03], 0.019), (0.328, 0.348, 0.24, [0.055, 0.034, 0.028], 0.019)]
mt, ph = [], []
for j, (x0, x1, lm, segs, rr) in enumerate(TOES):
    z0 = 0.27
    y0 = 0.15 - 0.012 * j
    mt.append(mb('mt', [('C', (x0, y0, z0), (x1, 0.055 + rr * 0.6, z0 + lm), rr * 0.8), ('E', (x1, 0.05 + rr * 0.6, z0 + lm), (rr,) * 3)], res=0.011))
    z = z0 + lm + 0.01
    for L in segs:
        ph.append(mb('ph', [('C', (x1, 0.03 + rr * 0.5, z + 0.01), (x1, 0.025 + rr * 0.5, z + L - 0.008), rr * 0.72), ('E', (x1, 0.03 + rr * 0.5, z + 0.008), (rr * 0.85,) * 3)], res=0.009))
        z += L
part(PRE, 'metatarsals', [o for c in mt for o in both(c)], bone)
part(PRE, 'phalanges_foot', [o for c in ph for o in both(c)], bone)

# ------------------------------------------------------------------ sọ: dựng liền rồi tách theo đường khớp
# tỉ lệ sọ người: vòm sọ cao, mặt hẹp và thấp hơn vòm; hốc mắt sâu tròn, lỗ mũi hình quả lê, cung gò má mảnh
sk_el = [('E', (0, 6.68, -0.07), (0.265, 0.285, 0.345)), ('E', (0, 6.64, 0.08), (0.23, 0.24, 0.2)), ('E', (0, 6.37, 0.2), (0.205, 0.16, 0.14)), ('E', (0, 6.235, 0.21), (0.125, 0.07, 0.1))]
for sx in (-1, 1):
    sk_el += [('E', (sx * 0.17, 6.39, 0.26), (0.055, 0.045, 0.045)), ('C', (sx * 0.2, 6.37, 0.2), (sx * 0.255, 6.36, 0.0), 0.018), ('E', (sx * 0.235, 6.28, -0.07), (0.03, 0.045, 0.035)),
              ('C', (sx * 0.04, 6.545, 0.33), (sx * 0.2, 6.55, 0.27), 0.02)]
skull = mb('skull', sk_el, res=0.016)
for sx in (-1, 1):
    boolean(skull, ell('orbit', (sx * 0.105, 6.465, 0.31), (0.076, 0.07, 0.2), None, seg=28), 'DIFFERENCE')
boolean(skull, ell('nose', (0, 6.36, 0.37), (0.035, 0.055, 0.12), None, seg=24), 'DIFFERENCE')
boolean(skull, ell('nose2', (0, 6.325, 0.37), (0.05, 0.03, 0.12), None, seg=24), 'DIFFERENCE')
for sx in (-1, 1):
    # hố thái dương sau gò má, khoang dưới cung gò má
    boolean(skull, ell('fossa', (sx * 0.215, 6.36, 0.09), (0.03, 0.045, 0.085), None, seg=20), 'DIFFERENCE')


def skull_region(p):
    x, y, z = abs(p[0]), p[1], p[2]
    if x < 0.036 and 6.415 < y < 6.53 and z > 0.29:
        return 'nasal'
    if y < 6.43 and z > 0.1 and x < 0.15:
        return 'maxilla'
    if x > 0.12 and 6.32 < y < 6.45 and z > 0.04:
        return 'zygomatic'
    # đường khớp lambda: từ đỉnh sau (z −0,33; y 6,82) xuống mỏm chũm (z −0,12; y 6,30)
    if (z + 0.33) * (6.30 - 6.82) - (y - 6.82) * (-0.12 + 0.33) > 0 and z < -0.10:
        return 'occipital'
    # đường khớp vành: vắt ngang đỉnh đầu hơi lệch ra trước
    if z > 0.05 + 0.12 * (6.96 - y) and y > 6.45:
        return 'frontal'
    if x > 0.19 and 6.42 < y < 6.56 and 0.02 < z < 0.15:
        return 'sphenoid'
    if x > 0.15 and y < 6.52 + 0.25 * (z + 0.1):
        return 'temporal'
    return 'parietal'


pieces = split_by(skull, skull_region, shrink=0.996)
def skull_bone(p, n):
    """xương sọ: trong hốc mắt và hốc mũi tô sẫm để đọc ra là hốc"""
    c = bone(p, n)
    x, y, z = abs(p[0]), p[1], p[2]
    eye = ((x - 0.105) / 0.076) ** 2 + ((y - 6.465) / 0.07) ** 2
    nose = (x / 0.045) ** 2 + ((y - 6.345) / 0.06) ** 2
    if z > 0.1 and (eye < 1 or nose < 1) and z < 0.30 - 0.0 + 0.06 * (1 - min(eye, nose)):
        return blend(c, '#3B3027', 0.82)
    return c


for name, o in pieces.items():
    solidify(o, 0.02)
    part(PRE, name, o, skull_bone, budget=4500)

mand = [('E', (0, 6.04, 0.265), (0.06, 0.04, 0.035))]
for sx in (-1, 1):
    mand += [('C', (0, 6.05, 0.255), (sx * 0.13, 6.06, 0.18), 0.026), ('C', (sx * 0.13, 6.06, 0.18), (sx * 0.205, 6.09, 0.0), 0.026), ('C', (sx * 0.205, 6.09, 0.0), (sx * 0.225, 6.3, -0.04), 0.027),
             ('E', (sx * 0.225, 6.31, -0.04), (0.03, 0.02, 0.022)), ('C', (sx * 0.208, 6.15, 0.02), (sx * 0.2, 6.3, 0.07), 0.015)]
part(PRE, 'mandible', mb('mandible', mand, res=0.012), bone)
teeth = []
for yy in (6.158, 6.112):
    for k in range(16):
        ang = math.radians(-80 + 160 * k / 15)
        f = abs(k - 7.5) / 7.5  # 0 răng cửa … 1 răng hàm
        w = 0.013 + 0.009 * f
        teeth.append(ell('t', (0.105 * math.sin(ang), yy, 0.16 + 0.125 * math.cos(ang)), (w * 0.85, 0.021 - 0.004 * f, 0.007 + 0.013 * f), None, seg=12))
part(PRE, 'teeth', teeth, ENAMEL, rough=0.25, coat=0.5)

stats()
write_outlines('skeleton')
export_glb('body-skeleton.glb')
if PREVIEW:
    render(PREVIEW, (1.5, 4.8, 6.2), (0, 4.9, 0), lens=42, res=(1000, 1100))
    render(PREVIEW.replace('.png', '-back.png'), (-2.2, 5.0, -6.0), (0, 4.8, 0), lens=42, res=(1000, 1100))
    render(PREVIEW.replace('.png', '-skull.png'), (0.9, 6.6, 2.2), (0, 6.5, 0), lens=42, res=(800, 800))
    render(PREVIEW.replace('.png', '-hand.png'), (2.6, 3.4, 2.2), (0.9, 3.1, 0), lens=60, res=(700, 800))
