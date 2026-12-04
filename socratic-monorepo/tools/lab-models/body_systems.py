"""
HỆ TUẦN HOÀN và HỆ THẦN KINH toàn thân cho bảng (preset `BIO_CIRCULATION_BODY`, `BIO_NERVOUS_BODY`), cùng tư thế và toạ độ với bộ xương
(`body_kit.py`): đường đi các mạch / dây thần kinh lớn theo xương làm mốc. Mỗi hệ một GLB (`body-vessels.glb`, `body-nerves.glb`) có vỏ cơ thể
trong mờ (`<tiền tố>_skin`) và bộ xương mờ (`<tiền tố>_bones`); đường đi của dòng máu / xung thần kinh ghi vào JSON (`_flows`) để cảnh vẽ hạt chạy.

Chạy:  <python có bpy> tools/lab-models/body_systems.py -- apps/teacher-board/public/models [ảnh xem thử.png]   (cần body-skeleton.glb)
"""
import json
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import body_kit  # noqa: E402
from body_kit import DATA_DIR, decimate, flat, keep, mb, part, remap, render, smooth, stats, weld, write_outlines  # noqa: E402
from kit import OUT, PREVIEW, T, export_glb, join, tube  # noqa: E402
from organic import blend, fbm, tint  # noqa: E402
from organs import zanat  # noqa: E402
import bpy  # noqa: E402

PLAIN = body_kit.PLAIN


def path(pts, r, name='v'):
    """ống trơn qua các điểm (toạ độ three.js), bán kính r"""
    return tube(name, [T(*p) for p in pts], r, body_kit.PLAIN)


def mirror_pts(pts):
    return [(-x, y, z) for x, y, z in pts]


def pair(pts, r, name='v'):
    return [path(pts, r, name), path(mirror_pts(pts), r, name)]


def skin_and_bones(pre):
    sk = [('E', (0, 6.56, 0.0), (0.31, 0.44, 0.37)), ('C', (0, 6.12, -0.03), (0, 5.82, -0.05), 0.2), ('E', (0, 5.18, 0.0), (0.62, 0.72, 0.44)), ('E', (0, 4.32, 0.02), (0.53, 0.62, 0.38)), ('E', (0, 3.78, 0.0), (0.6, 0.44, 0.4))]
    for sx in (-1, 1):
        sk += [('C', (sx * 0.3, 5.7, 0), (sx * 0.78, 5.64, -0.03), 0.2), ('C', (sx * 0.8, 5.6, -0.03), (sx * 0.82, 4.5, -0.02), 0.16), ('C', (sx * 0.82, 4.5, -0.02), (sx * 0.9, 3.45, 0.01), 0.125), ('E', (sx * 0.93, 3.05, 0.02), (0.1, 0.32, 0.055)),
               ('C', (sx * 0.36, 3.6, 0), (sx * 0.27, 2.1, 0), 0.25), ('C', (sx * 0.27, 2.05, 0), (sx * 0.24, 0.4, -0.02), 0.165), ('C', (sx * 0.25, 0.1, -0.1), (sx * 0.27, 0.08, 0.6), 0.1)]
    skin = mb('skin', sk, res=0.07)
    smooth(skin, it=2)
    part(pre, 'skin', skin, flat('#E8C3A6', 0.03), rough=0.6, coat=0.1, budget=8000)
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(OUT, 'body-skeleton.glb'))
    bones = [o for o in set(bpy.data.objects) - before if o.type == 'MESH']
    for o in set(bpy.data.objects) - before - set(bones):
        bpy.data.objects.remove(o, do_unlink=True)
    b = join('bones', bones)
    b.data.calc_loop_triangles()
    decimate(b, 16000 / len(b.data.loop_triangles))
    keep(pre, 'bones', b)


def write_flows(name, flows):
    path_ = os.path.join(DATA_DIR, name + '.json')
    with open(path_, encoding='utf-8') as f:
        data = json.load(f)
    data['_flows'] = flows
    with open(path_, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, separators=(',', ':'))


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    body_kit._parts.clear()
    from kit import mat
    body_kit.PLAIN = mat('plain', (1, 1, 1), rough=0.6)


R = lambda p: [round(v, 3) for v in p]  # noqa: E731

# ================================================================== HỆ TUẦN HOÀN
PRE = 'vs'
skin_and_bones(PRE)
zm = zanat('ZM_')
HEART = (0.06, 5.13, 0.16)
if 'heart' in zm:
    keep(PRE, 'heart', remap(zm['heart'], lambda p: (-p[2], -p[0] + 4.60, (p[1] - 0.30) * 2.3 + 0.02)))
else:
    part(PRE, 'heart', mb('heart', [('E', HEART, (0.16, 0.2, 0.14))], res=0.02), flat('#A8322C', 0.08), coat=0.45)
for k in list(zm):
    if k != 'heart':
        bpy.data.objects.remove(zm[k], do_unlink=True)

# động mạch (bên trái của người = +x; bên phải là bản đối xứng)
ARCH = [(0.06, 5.25, 0.18), (0.05, 5.5, 0.12), (0.0, 5.58, -0.02), (-0.03, 5.5, -0.16), (-0.03, 5.2, -0.22)]
DESC = [(-0.03, 5.2, -0.22), (-0.02, 4.6, -0.2), (0.0, 4.05, -0.14)]
ILIAC = [(0.0, 4.05, -0.14), (0.12, 3.85, -0.06), (0.26, 3.6, 0.04)]
FEM = [(0.26, 3.6, 0.04), (0.3, 3.2, 0.06), (0.25, 2.5, 0.0), (0.24, 2.15, -0.1), (0.27, 1.95, -0.12)]
TIB = [(0.27, 1.95, -0.12), (0.29, 1.4, -0.06), (0.27, 0.55, -0.06), (0.24, 0.3, -0.05)]
TIB2 = [(0.27, 1.95, -0.12), (0.31, 1.7, 0.04), (0.29, 0.6, 0.06), (0.24, 0.15, 0.2)]
CAR = [(0.03, 5.56, 0.02), (0.08, 5.9, 0.08), (0.1, 6.2, 0.06), (0.11, 6.4, 0.0)]
SUB = [(0.02, 5.56, -0.02), (0.25, 5.66, 0.05), (0.6, 5.62, 0.02), (0.78, 5.45, 0.02)]
BRA = [(0.78, 5.45, 0.02), (0.79, 4.9, 0.08), (0.83, 4.45, 0.08)]
RAD = [(0.83, 4.45, 0.08), (0.9, 3.9, 0.06), (0.93, 3.45, 0.04), (0.95, 3.2, 0.03)]
ULN = [(0.83, 4.45, 0.08), (0.84, 3.9, 0.04), (0.85, 3.45, 0.02), (0.87, 3.2, 0.02)]
RENAL = [(-0.01, 4.45, -0.18), (0.3, 4.45, -0.2)]
part(PRE, 'aorta', [path(ARCH + DESC[1:], 0.05)] + pair(ILIAC, 0.032), flat('#C22C2C', 0.05), coat=0.5, budget=4000)
part(PRE, 'carotid', pair(CAR, 0.022), flat('#C8362E', 0.05), coat=0.5, budget=2000)
part(PRE, 'arm_arteries', pair(SUB + BRA[1:], 0.024) + pair(RAD, 0.014) + pair(ULN, 0.013), flat('#C8362E', 0.05), coat=0.5, budget=4000)
part(PRE, 'leg_arteries', pair(FEM, 0.03) + pair(TIB, 0.016) + pair(TIB2, 0.015), flat('#C8362E', 0.05), coat=0.5, budget=4000)
part(PRE, 'renal', pair(RENAL, 0.018), flat('#C8362E', 0.05), coat=0.5, budget=800)
part(PRE, 'kidney', [mb('k', [('E', (sx * 0.31, 4.44, -0.22), (0.1, 0.19, 0.08))], res=0.016) for sx in (1, -1)], flat('#8C3A30', 0.1), coat=0.45, budget=2000)

# tĩnh mạch: cạnh động mạch, lệch ra trước / ra ngoài một chút
off = lambda pts, dx=0.045, dz=0.03: [(x + (dx if x >= 0 else -dx), y, z + dz) for x, y, z in pts]  # noqa: E731
SVC = [(-0.08, 5.62, 0.04), (-0.08, 5.3, 0.1), (-0.04, 5.18, 0.14)]
IVC = [(0.0, 4.05, -0.08), (-0.06, 4.6, -0.12), (-0.07, 4.95, 0.0), (-0.03, 5.05, 0.12)]
JUG = [(0.13, 6.35, 0.0), (0.12, 6.0, 0.06), (0.1, 5.7, 0.05), (-0.0, 5.62, 0.04)]
part(PRE, 'vena_cava', [path(SVC, 0.042), path(IVC, 0.046)] + pair([(0.0, 4.05, -0.08), (0.14, 3.85, -0.02), (0.29, 3.6, 0.08)], 0.03), flat('#3A5CB5', 0.05), coat=0.5, budget=3500)
part(PRE, 'jugular', pair(JUG, 0.026), flat('#3F63BE', 0.05), coat=0.5, budget=2000)
part(PRE, 'arm_veins', pair(off(SUB) + off(BRA)[1:] + off(RAD)[1:], 0.022), flat('#3F63BE', 0.05), coat=0.5, budget=3500)
part(PRE, 'leg_veins', pair(off(FEM) + off(TIB)[1:], 0.028), flat('#3F63BE', 0.05), coat=0.5, budget=3500)
SAPH = [(0.29, 3.55, 0.12), (0.2, 3.0, 0.15), (0.13, 2.1, 0.12), (0.17, 1.4, 0.1), (0.2, 0.35, 0.14)]
part(PRE, 'saphenous', pair(SAPH, 0.014), flat('#5B7FD0', 0.05), coat=0.5, budget=1500)
PA = [(0.02, 5.2, 0.2), (0.04, 5.38, 0.12), (0.3, 5.36, 0.0), (0.5, 5.25, 0.0)]
PV = [(0.48, 5.12, -0.02), (0.25, 5.1, -0.04), (0.12, 5.12, 0.02)]
part(PRE, 'pulmonary', [path(PA, 0.03), path([(0.04, 5.38, 0.12), (-0.3, 5.36, 0.0), (-0.5, 5.25, 0.0)], 0.03)], flat('#4A6FC8', 0.05), coat=0.5, budget=1500)
part(PRE, 'pulm_veins', pair(PV, 0.022), flat('#D24A3E', 0.05), coat=0.5, budget=1200)

# lưới mao mạch: chấm mờ ở đầu chi (để hạt máu đổi màu)
stats()
write_outlines('vessels')
SIDE = lambda pts: [R(p) for p in pts]  # noqa: E731
flows_a = [SIDE(ARCH + DESC[1:]) + SIDE(ILIAC[1:] + FEM[1:] + TIB[1:]), SIDE(ARCH + DESC[1:]) + SIDE(mirror_pts(ILIAC)[1:] + mirror_pts(FEM)[1:] + mirror_pts(TIB)[1:]),
           SIDE(ARCH[:2] + SUB[1:] + BRA[1:] + RAD[1:]), SIDE(ARCH[:2] + mirror_pts(SUB)[1:] + mirror_pts(BRA)[1:] + mirror_pts(ULN)[1:]), SIDE(ARCH[:2] + CAR[1:]), SIDE(PA), SIDE([(0.04, 5.38, 0.12), (-0.3, 5.36, 0.0), (-0.5, 5.25, 0.0)])]
flows_v = [SIDE(list(reversed(off(TIB))) + list(reversed(off(FEM)))[1:] + [(0.29, 3.6, 0.08), (0.14, 3.85, -0.02)] + IVC), SIDE(list(reversed(off(RAD))) + list(reversed(off(BRA)))[1:] + list(reversed(off(SUB)))[1:] + SVC),
           SIDE(JUG + SVC[1:]), SIDE(PV)]
write_flows('vessels', [{'pts': f, 'color': '#E0453A'} for f in flows_a] + [{'pts': f, 'color': '#3D6FD8'} for f in flows_v])
export_glb('body-vessels.glb')
if PREVIEW:
    bpy.data.objects['vs_skin'].hide_render = True
    render(PREVIEW, (1.4, 3.7, 11.5), (0, 3.5, 0), lens=42, res=(900, 1200))

# ================================================================== HỆ THẦN KINH
reset()
PRE = 'nv'
skin_and_bones(PRE)
YEL = '#E0A91F'
brain = mb('brain', [('E', (0.0, 6.68, -0.02), (0.25, 0.235, 0.31))], res=0.022)
weld(brain)
gyr = lambda p: max(0.0, 1 - abs(fbm(p, 9.0, 2)) / 0.25)  # noqa: E731
from body_kit import displace  # noqa: E402
displace(brain, lambda p, n: -0.014 * gyr(p))
smooth(brain, it=2)
part(PRE, 'brain', brain, lambda p, n: blend(tint('#DDAE9F', 1 + 0.06 * fbm(p, 20)), '#7E4F4A', 0.7 * gyr(p)), coat=0.4)
part(PRE, 'cerebellum', mb('cb', [('E', (0.0, 6.42, -0.22), (0.18, 0.09, 0.12))], res=0.014), lambda p, n: blend('#D8A294', '#8E5F58', 0.5 * max(0.0, math.sin(p[1] * 260))), coat=0.4, budget=1500)
CORD = [(0, 6.36, -0.1), (0, 6.0, -0.09), (0, 5.6, -0.2), (0, 5.0, -0.36), (0, 4.4, -0.18)]
part(PRE, 'spinal_cord', [path(CORD, 0.03), path([(0, 4.4, -0.18), (0, 4.0, -0.22), (0, 3.55, -0.34)], 0.012)], flat('#EDE1C8', 0.04), coat=0.3, budget=1500)
PLEX = [(0.02, 5.85, -0.12), (0.2, 5.72, -0.06), (0.5, 5.62, -0.02), (0.74, 5.42, 0.0)]
RADN = [(0.74, 5.42, 0.0), (0.76, 4.95, -0.12), (0.86, 4.5, 0.02), (0.92, 3.9, 0.02), (0.95, 3.35, 0.03)]
MEDN = [(0.74, 5.42, 0.0), (0.79, 4.9, 0.07), (0.85, 4.45, 0.07), (0.88, 3.9, 0.05), (0.9, 3.35, 0.05), (0.92, 3.05, 0.04)]
ULNN = [(0.74, 5.42, 0.0), (0.77, 4.9, -0.04), (0.76, 4.5, -0.07), (0.83, 3.9, 0.0), (0.85, 3.35, 0.02), (0.86, 3.05, 0.02)]
part(PRE, 'brachial_plexus', pair(PLEX, 0.034), flat(YEL, 0.05), coat=0.3, budget=1500)
part(PRE, 'radial_n', pair(RADN, 0.0204), flat(YEL, 0.05), coat=0.3, budget=1500)
part(PRE, 'median_n', pair(MEDN, 0.0204), flat(YEL, 0.05), coat=0.3, budget=1500)
part(PRE, 'ulnar_n', pair(ULNN, 0.0187), flat(YEL, 0.05), coat=0.3, budget=1500)
ic = []
for i in range(11):
    y = 5.55 - i * 0.1
    a = 0.3 + 0.025 * min(i, 6)
    pts = [(0.03, y, -0.32 + 0.01 * i)] + [(a * math.sin(math.radians(t)) + 0.03, y - 0.004 * t / 10 - 0.15 * (t / 150) ** 1.4, -0.12 + (0.3 + 0.012 * i) * -math.cos(math.radians(t)) + 0.06) for t in (40, 80, 115, 145)]
    ic += pair(pts, 0.0119, 'ic')
part(PRE, 'intercostal', ic, flat(YEL, 0.05), coat=0.3, budget=5000)
LUMB = [(0.03, 4.2, -0.2), (0.16, 3.95, -0.1), (0.3, 3.62, 0.08)]
FEMN = [(0.3, 3.62, 0.08), (0.34, 3.2, 0.1), (0.3, 2.6, 0.08)]
SCI = [(0.03, 3.75, -0.3), (0.2, 3.55, -0.32), (0.33, 3.4, -0.22), (0.36, 3.0, -0.14), (0.3, 2.3, -0.1), (0.27, 2.05, -0.14)]
TIBN = [(0.27, 2.05, -0.14), (0.27, 1.5, -0.12), (0.25, 0.6, -0.09), (0.22, 0.25, -0.06)]
PERN = [(0.27, 2.05, -0.14), (0.38, 1.82, -0.06), (0.33, 1.4, 0.06), (0.3, 0.5, 0.08), (0.26, 0.12, 0.25)]
part(PRE, 'lumbar_plexus', pair(LUMB, 0.0272), flat(YEL, 0.05), coat=0.3, budget=1200)
part(PRE, 'femoral_n', pair(FEMN, 0.0238), flat(YEL, 0.05), coat=0.3, budget=1200)
part(PRE, 'sciatic_n', pair(SCI, 0.0476), flat(YEL, 0.05), coat=0.3, budget=2000)
part(PRE, 'tibial_n', pair(TIBN, 0.0238), flat(YEL, 0.05), coat=0.3, budget=1500)
part(PRE, 'peroneal_n', pair(PERN, 0.0204), flat(YEL, 0.05), coat=0.3, budget=1500)
VAG = [(0.08, 6.38, -0.06), (0.1, 6.0, 0.02), (0.08, 5.6, 0.0), (0.06, 5.15, -0.05), (0.04, 4.7, -0.02), (0.02, 4.45, 0.08)]
part(PRE, 'vagus', pair(VAG, 0.0136), flat('#E8C35A', 0.05), coat=0.3, budget=1200)
OPT = [(0.125, 6.47, 0.3), (0.07, 6.5, 0.12), (0.0, 6.5, 0.05)]
part(PRE, 'cranial', pair(OPT, 0.0204) + [mb('eye', [('E', (sx * 0.125, 6.475, 0.3), (0.045, 0.045, 0.045))], res=0.01) for sx in (1, -1)], flat('#EADBB8', 0.04), coat=0.4, budget=1500)
stats()
write_outlines('nerves')
up = lambda pts: [R(p) for p in reversed(pts)]  # noqa: E731
down = lambda pts: [R(p) for p in pts]  # noqa: E731
flows = [{'pts': up(TIBN) + up(SCI)[1:] + up(CORD), 'color': '#3D9BE0'}, {'pts': up(mirror_pts(MEDN)) + up(mirror_pts(PLEX))[1:] + up(CORD[:2]), 'color': '#3D9BE0'},
         {'pts': down(CORD) + down(LUMB) + down(FEMN), 'color': '#F28C28'}, {'pts': down(CORD[:2]) + down(PLEX) + down(RADN)[1:], 'color': '#F28C28'}, {'pts': down(VAG), 'color': '#F28C28'}]
write_flows('nerves', flows)
export_glb('body-nerves.glb')
if PREVIEW:
    bpy.data.objects['nv_skin'].hide_render = True
    render(PREVIEW.replace('.png', '-nerves.png'), (1.4, 3.7, 11.5), (0, 3.5, 0), lens=42, res=(900, 1200))
