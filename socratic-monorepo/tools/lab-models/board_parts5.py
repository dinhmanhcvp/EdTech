"""
Vật lí nhiệt cho bảng: nhiệt lượng kế cắt bổ (PHYS_HEAT_MIX) và ấm đun nước có cửa kính (PHYS_KETTLE), cùng nhiệt kế, giá treo, cốc rót,
bộ thu số liệu, đế gia nhiệt, bếp. Toạ độ three.js (x phải, y lên, z về phía người xem); gốc ghi ở từng mục.
Khoét cửa ở phía trước (góc CUT mỗi bên trục z) để thấy bên trong. Cảnh `Scenes3DBlender5.tsx` dùng lại các số: CUP_R, CUP_FLOOR, CUP_TOP,
pot_r(), POT_H, THERMO_H (cao của 100 °C), chiều cao nắp. Đổi ở đây thì đổi ở đó.
Vật liệu cảnh tô màu theo tên: `cup` (cốc trong), `potmetal` (vỏ ấm), `element` (dây đốt), `lampOn` (đèn báo).

Chạy:
  blender --background --python tools/lab-models/board_parts5.py -- apps/teacher-board/public/models [ảnh xem thử.png mix|kettle|stove]
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *  # noqa: E402,F401,F403

SHOW = argv[2] if len(argv) > 2 else 'mix'
FRONT = (math.radians(90), 0, 0)
CUT = 62  # nửa góc cửa khoét (độ)
A0, A1 = math.radians(-90 + CUT), math.radians(270 - CUT)  # phần vỏ còn lại (góc Blender, trước mặt = −90°)
FAR = (0, 500, 0)


def make(name, objs, at=FAR):
    o = join(name, objs)
    bpy.context.scene.cursor.location = (0, 0, 0)
    bpy.ops.object.select_all(action='DESELECT')
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.origin_set(type='ORIGIN_CURSOR')
    o.location = T(*at)
    return o


def text(name, body, size, loc, material, parent=None, rot=(0, 0, 0), depth=0.002):
    """như `text` của kit nhưng nét cong chia thưa (chữ nhỏ, nhẹ tệp)"""
    bpy.ops.object.text_add(location=loc, rotation=rot)
    o = bpy.context.object
    o.name = name
    d = o.data
    d.body, d.font, d.size, d.align_x, d.align_y, d.extrude, d.resolution_u = body, FONT, size, 'CENTER', 'CENTER', depth, 3
    bpy.ops.object.convert(target='MESH')
    return finish(bpy.context.object, material, parent, smooth=False)


def P(*pts):
    return [T(*p) for p in pts]


# ------------------------------------------------------------------ vật liệu có vân (ảnh nhỏ, nén JPEG)
def image(name, rgb):
    h, w = rgb.shape[:2]
    img = bpy.data.images.new(name, w, h)
    img.pixels = np.concatenate([rgb, np.ones((h, w, 1))], axis=-1).astype(np.float32).ravel()
    img.file_format = 'JPEG'
    img.pack()
    return img


rng = np.random.default_rng(5)


def smooth(a, n, axis):
    for _ in range(n):
        a = (a + np.roll(a, 1, axis) + np.roll(a, -1, axis)) / 3
    return a


def brushed_image():
    """vệt xước chạy vòng quanh thân: đổi nhanh theo chiều cao, rất chậm theo vòng"""
    v = rng.random((256, 1)) * 0.6 + smooth(rng.random((256, 64)), 14, 1) * 0.8
    v = 0.8 + (v - v.mean()) * 0.34
    return image('brushed', np.repeat(np.clip(v, 0, 1)[:, :, None], 3, 2))


def foam_image():
    n = 128
    v = smooth(smooth(rng.random((n, n)), 2, 0), 2, 1)
    v = (v - v.min()) / (v.max() - v.min())
    pore = np.clip((v - 0.62) * 5, 0, 1)
    base = np.array([0.93, 0.83, 0.6])
    return image('foam', np.clip(base * (0.9 + 0.12 * v[:, :, None]) - pore[:, :, None] * np.array([0.26, 0.27, 0.27]), 0, 1))


def plank_image():
    h, w = 256, 512
    yy, xx = np.mgrid[0:h, 0:w] / [[[h]], [[w]]]
    plank = np.floor(yy * 4)
    off = plank * 1.7
    warp = 0.05 * np.sin(xx * 5 + off * 3) + 0.02 * np.sin(xx * 13 + off)
    ring = 0.5 + 0.5 * np.sin((yy + warp) * 90 + off * 5 + 3 * np.sin(xx * 3 + off))
    fibre = smooth(rng.random((h, w)), 22, 1)
    fibre = (fibre - fibre.mean()) / (fibre.std() + 1e-6) * 0.03
    v = 0.78 + 0.1 * ring + fibre + 0.05 * np.sin(plank * 2.3)
    v = np.where(np.abs(yy * 4 - np.round(yy * 4)) < 0.012, v * 0.55, v)
    return image('plank', np.clip(v[:, :, None] * np.array([0.86, 0.62, 0.37]), 0, 1))


BRUSHED = brushed_image()
SHELL = mat('shell', hexc('#C9D0D8'), metallic=1, rough=0.3, image=BRUSHED)
POTM = mat('potmetal', hexc('#D8DEE5'), metallic=1, rough=0.24, image=BRUSHED)
CUPM = mat('cup', hexc('#DDE3EA'), metallic=1, rough=0.22)
FOAM = mat('foamcut', hexc('#E6D3A2'), rough=0.95, image=foam_image())
PLANK = mat('plank', hexc('#C49A62'), rough=0.5, image=plank_image())
CUTRED = mat('cutred', hexc('#C8321E'), rough=0.45)
LIDP = mat('lidplastic', hexc('#23272E'), rough=0.38)
GRAPH = mat('graphite', hexc('#2B3038'), metallic=0.25, rough=0.42)
SOFTW = mat('softwhite', hexc('#F1F3F5'), rough=0.42)
SCREEN = mat('screen', hexc('#0C1A2C'), rough=0.18)
GRID = mat('gridline', hexc('#33506E'), rough=0.6)
AXIS = mat('axisline', hexc('#C6D6E6'), rough=0.6, emit=0.4)
MERC = mat('spirit', hexc('#D8261A'), rough=0.25)
ELEM = mat('element', hexc('#6E6A68'), metallic=0.7, rough=0.42)
LAMPON = mat('lampOn', hexc('#FF4A2B'), rough=0.3)
CORK = mat('cork', hexc('#B9854E'), rough=0.9)
LEAD = mat('lead', hexc('#5D636E'), metallic=0.75, rough=0.62)
METAL = mat('block', hexc('#C8743A'), metallic=1, rough=0.26)
STAMP = mat('stamp', hexc('#2A2320'), rough=0.7)


# ------------------------------------------------------------------ khối tiện khoét góc, ống loe
def auto_smooth(o, deg=32):
    for p in o.data.polygons:
        p.use_smooth = True
    o.data.set_sharp_from_angle(angle=math.radians(deg))
    return o


def sector(name, loop, a0, a1, material, cap=None, steps=72, tile=(1.0, 1.0), closed=True):
    """quét biên dạng (r, cao) từ góc a0 tới a1; hai mặt cắt được bịt bằng vật liệu `cap`. Có toạ độ vân: u theo vòng, v theo biên dạng."""
    n = len(loop)
    full = abs(a1 - a0 - 2 * math.pi) < 1e-6
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new('UVMap')
    rings = []
    for i in range(steps + (0 if full else 1)):
        a = a0 + (a1 - a0) * i / steps
        rings.append([bm.verts.new((r * math.cos(a), r * math.sin(a), z)) for r, z in loop])
    arc = [0.0]
    for i in range(n):
        p, q = loop[i], loop[(i + 1) % n]
        arc.append(arc[-1] + math.dist(p, q))
    rr = max(r for r, _ in loop)
    for i in range(steps):
        R, S = rings[i], rings[(i + 1) % len(rings)]
        for j in range(n if closed else n - 1):
            k = (j + 1) % n
            vs = [R[j], S[j], S[k], R[k]]
            if loop[j][0] < 1e-6 and loop[k][0] < 1e-6:
                continue
            try:
                f = bm.faces.new(vs)
            except ValueError:
                continue
            f.smooth = True
            for l, (uu, vv) in zip(f.loops, ((i, arc[j]), (i + 1, arc[j]), (i + 1, arc[j + 1]), (i, arc[j + 1]))):
                l[uv].uv = (abs(a1 - a0) * uu / steps * rr * tile[0], vv * tile[1])
    caps = []
    if not full and closed:
        for R in (rings[0], rings[-1]):
            f = bm.faces.new([bm.verts.new(v.co) for v in R])
            for l in f.loops:
                l[uv].uv = (math.hypot(l.vert.co.x, l.vert.co.y) * tile[0], l.vert.co.z * tile[1])
            f.material_index = 1
            caps.append(f)
    bmesh.ops.remove_doubles(bm, verts=[v for v in bm.verts if math.hypot(v.co.x, v.co.y) < 1e-6], dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bmesh.ops.triangulate(bm, faces=[f for f in caps if f.is_valid])
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    o.data.materials.append(material)
    o.data.materials.append(cap or material)
    return auto_smooth(o)


FULL = (0.0, 2 * math.pi)


def loft(name, path, sizes, material, up=(0, 0, 1), seg=20, cap=True):
    """ống loe theo đường `path` (three.js), tiết diện elip bán trục `sizes` = (trong mặt phẳng đường, vuông góc)"""
    pts = [np.array(T(*p), float) for p in path]
    side = np.array(T(*up), float)
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    rings = []
    for i, p in enumerate(pts):
        d = pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]
        d /= np.linalg.norm(d)
        nrm = np.cross(side, d)
        nrm /= np.linalg.norm(nrm)
        a, b = sizes[i]
        rings.append([bm.verts.new(p + nrm * a * math.cos(t) + side * b * math.sin(t)) for t in [2 * math.pi * j / seg for j in range(seg)]])
    for R, S in zip(rings, rings[1:]):
        for j in range(seg):
            bm.faces.new([R[j], R[(j + 1) % seg], S[(j + 1) % seg], S[j]])
    if cap:
        bm.faces.new(rings[0])
        bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    o.data.materials.append(material)
    return auto_smooth(o, 50)


def catmull(pts, n=8):
    """điểm mịn đi qua các điểm mốc"""
    q = [np.array(p, float) for p in pts]
    q = [2 * q[0] - q[1]] + q + [2 * q[-1] - q[-2]]
    out = []
    for i in range(1, len(q) - 2):
        for k in range(n):
            t = k / n
            a, b, c, d = q[i - 1:i + 3]
            out.append(tuple(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3)))
    out.append(tuple(q[-2]))
    return out


def B(name, sx, sy, sz, loc, m, bevel=0.01, rot=(0, 0, 0)):
    return box(name, (sx, sz, sy), T(*loc), m, bevel=bevel, rot=rot)


def drill(o, holes, depth=4):
    """khoan lỗ thẳng đứng: (x, z, bán kính) theo three.js"""
    for x, z, r in holes:
        c = cyl('drill', r, depth, T(x, 0, z), None, bevel=0, seg=32)
        md = o.modifiers.new('d', 'BOOLEAN')
        md.operation = 'DIFFERENCE'
        md.object = c
        md.solver = 'EXACT'
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.modifier_apply(modifier=md.name)
        bpy.data.objects.remove(c, do_unlink=True)
    return auto_smooth(o, 32)


# ================================================================== bàn gỗ (mặt trên y = 0,12)
BOARD_Y = 0.12
make('Bench', [B('b', 6.7, 0.12, 2.6, (0.45, 0.06, -0.12), PLANK, bevel=0.03)] + [cyl('f', 0.12, 0.05, T(0.45 + sx * 3.0, -0.02, sz * 1.0 - 0.12), RUBBER) for sx in (-1, 1) for sz in (-1, 1)], (0, 0, 0))

# ================================================================== nhiệt lượng kế: gốc ở tâm đáy; cốc trong r = 0,72, đáy 0,27, miệng 1,9; nắp 2,0 → 2,12
CUP_R, CUP_FLOOR, CUP_TOP = 0.72, 0.27, 1.9
LID_HOLE, ROD_X, THERMO_X = 0.4, -0.5, 0.61
shell = [(0.955, 0.2), (1.0, 0.2), (1.0, 1.9), (1.02, 1.93), (1.02, 1.98), (0.955, 1.98)]
foam = [(0.785, 0.2), (0.95, 0.2), (0.95, 1.95), (0.785, 1.95)]
cup = [(0.72, 0.27), (0.72, 1.9), (0.78, 1.93), (0.78, 1.96), (0.76, 1.96), (0.7, 1.93), (0.765, 1.9), (0.765, 0.22), (0.72, 0.22)]
cup = [(0.72, 0.24), (0.72, 1.95), (0.775, 1.95), (0.775, 0.24)]
cal = [
    sector('shell', shell, A0, A1, SHELL, CUTRED, tile=(0.6, 0.6)),
    sector('foam', foam, A0, A1, FOAM, FOAM, tile=(1.6, 1.6)),
    # đế liền vòng, sàn cách nhiệt dưới cốc
    sector('base', [(0, 0.05), (1.03, 0.05), (1.05, 0.08), (1.05, 0.19), (1.02, 0.22), (0, 0.22)], *FULL, GRAPH, steps=96, closed=False),
    sector('band', [(1.0, 1.02), (1.022, 1.03), (1.022, 1.1), (1.0, 1.11)], A0, A1, CHROME, CUTRED),
]
for a in (0.6, math.pi - 0.6):  # hai khóa cài nắp ở phía sau
    x, z = 1.03 * math.cos(a), -1.03 * math.sin(a)
    cal += [B('latch', 0.16, 0.34, 0.07, (x, 1.86, z), CHROME, bevel=0.02, rot=(0, 0, a + math.pi / 2)), B('latch2', 0.1, 0.12, 0.09, (x * 1.02, 1.95, z * 1.02), GRAPH, bevel=0.02, rot=(0, 0, a + math.pi / 2))]
for a in (90, 210, 330):
    cal.append(cyl('foot', 0.1, 0.07, T(0.8 * math.cos(math.radians(a)), 0.03, 0.8 * math.sin(math.radians(a))), RUBBER))
cal.append(text('nm', 'NHIỆT LƯỢNG KẾ', 0.105, T(0, 0.135, 1.056), SOFTW, rot=FRONT, depth=0.004))
make('Calorimeter', cal, (0, BOARD_Y, 0) if SHOW == 'mix' else FAR)
make('CalCup', [sector('cup', cup, A0, A1, CUPM, CUPM), sector('floor', [(0, 0.27), (0.72, 0.27), (0.775, 0.22), (0, 0.22)], *FULL, CUPM, steps=72, closed=False)], (0, BOARD_Y, 0) if SHOW == 'mix' else FAR)
pane = sector('pane', [(0.75, 0.26), (0.75, 1.94)], A1 - 2 * math.pi, A0, GLASS, closed=False, steps=32)
make('CalPane', [pane], (0, BOARD_Y, 0) if SHOW == 'mix' else FAR)

lid = sector('lid', [(0, 1.99), (1.03, 1.99), (1.08, 2.01), (1.08, 2.07), (1.05, 2.11), (0.95, 2.12), (0.93, 2.14), (0, 2.14)], *FULL, LIDP, steps=96, closed=False)
drill(lid, [(0, 0, LID_HOLE), (ROD_X, 0, 0.034), (THERMO_X, 0, 0.075), (0.15, -0.68, 0.04)])
rim = [sector('hr', [(LID_HOLE, 2.13), (LID_HOLE + 0.035, 2.13), (LID_HOLE + 0.035, 2.17), (LID_HOLE, 2.17)], *FULL, CHROME, steps=48)]
grommet = sector('gt', [(0.055, 2.12), (0.11, 2.12), (0.1, 2.2), (0.055, 2.2)], *FULL, CORK, steps=24)
grommet.location = T(THERMO_X, 0, 0)
make('CalLid', [lid, grommet] + rim, (0, BOARD_Y, 0) if SHOW == 'mix' else FAR)

# que khuấy: vòng ôm quanh vật, cần xuyên nắp; gốc ở đáy cốc (vòng ở y = 0,1)
ring = [(0.5 * math.cos(a) , 0.1, 0.5 * math.sin(a)) for a in [2 * math.pi * i / 40 for i in range(41)]]
make('Stirrer', [tube('r', P(*ring), 0.018, CHROME, smooth=False), tube('rod', P((ROD_X, 0.1, 0), (ROD_X, 2.28, 0)), 0.018, CHROME, smooth=False), lathe('h', [(0, 0.24), (0.05, 0.23), (0.07, 0.17), (0.045, 0.08), (0.055, 0.0), (0, 0.0)], T(ROD_X, 2.24, 0), RED, steps=24)],
     (0, BOARD_Y + CUP_FLOOR, 0) if SHOW == 'mix' else FAR)
# nút cao su trượt trên dây treo: gốc ở mặt trên vành lỗ nắp
make('Plug', [lathe('p', [(0, 0.1), (0.4, 0.1), (0.42, 0.08), (0.42, 0.03), (0.39, 0.0), (0.36, -0.14), (0, -0.14)], T(0, 0, 0), CORK), lathe('k', [(0, 0.16), (0.05, 0.16), (0.07, 0.1), (0, 0.1)], T(0, 0, 0), CHROME, steps=24)], (0, 2.0, 0) if SHOW == 'mix' else FAR)

# ================================================================== miếng vật thả: gốc ở đáy, cao 1,5 × bán kính (bán kính 1), móc treo ở trên
HOOK = [(0.0, 1.5, 0), (0.0, 1.62, 0), (0.13, 1.72, 0), (0.1, 1.9, 0), (-0.06, 1.92, 0), (-0.13, 1.8, 0)]
body = [(0, 0), (0.93, 0), (1.0, 0.07), (1.0, 1.08), (0.95, 1.12), (0.95, 1.2), (1.0, 1.24), (1.0, 1.43), (0.93, 1.5), (0.22, 1.5), (0.18, 1.56), (0, 1.56)]


def hook(m=CHROME):
    return tube('hk', P(*HOOK), 0.045, m)


make('BlockMetal', [sector('b', body, *FULL, METAL, steps=48, closed=False), hook()], (0, 2.7, 0) if SHOW == 'mix' else FAR)
for kind, sym in (('cu', 'Cu'), ('al', 'Al'), ('fe', 'Fe'), ('pb', 'Pb')):
    t = text('s', sym, 0.8, T(0, 0.58, 1.0), STAMP, rot=FRONT, depth=0.006)
    # uốn chữ ôm mặt trụ
    for v in t.data.vertices:
        w = t.matrix_world @ v.co
        r = -w.y + 0.004
        a = w.x
        v.co = t.matrix_world.inverted() @ __import__('mathutils').Vector((math.sin(a) * r, -math.cos(a) * r, w.z))
    make('Stamp_' + kind, [t])
rough = [(0, 0), (0.7, 0.0), (0.92, 0.1), (1.0, 0.35), (0.97, 0.8), (0.8, 1.2), (0.45, 1.43), (0.2, 1.52), (0, 1.54)]
pb = sector('pb', rough, *FULL, LEAD, steps=48, closed=False)
for v in pb.data.vertices:  # chì đúc: mặt hơi lồi lõm
    n = 0.02 * (math.sin(v.co.x * 9 + v.co.z * 5) + math.sin(v.co.y * 11 - v.co.z * 7))
    v.co.x *= 1 + n
    v.co.y *= 1 + n
make('BlockLead', [pb, hook(STEEL)])
bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=1)
gem = bpy.context.object
for v in gem.data.vertices:
    v.co.z = max(-0.72, min(0.72, v.co.z * 0.85)) + 0.72
finish(gem, GLASS, smooth=False)
make('BlockGlass', [gem, hook(), sector('gc', [(0.0, 1.42), (0.3, 1.42), (0.3, 1.5), (0.0, 1.56)], *FULL, CHROME, steps=24, closed=False)])

# ================================================================== giá treo: gốc ở chân cột; cột cao tới 4,1; tay ngang tới tâm bình (dx = 1,75, dz = 0,55) ở y = 3,92
SX, SZ = 1.75, 0.55
ARM = 3.92
arm_l = math.hypot(SX, SZ)
arm_a = math.atan2(-SZ, SX)
mid = (SX / 2, ARM, SZ / 2)
stand = [B('bs', 1.0, 0.1, 0.8, (0.1, 0.05, 0.1), IRON, bevel=0.03), cyl('rod', 0.05, 4.05, T(0, 2.05, 0), CHROME), ball('tip', 0.055, T(0, 4.08, 0), CHROME), lathe('nut', [(0, 0.12), (0.1, 0.12), (0.12, 0.08), (0.12, 0.0), (0, 0.0)], T(0, 0.1, 0), GRAPH, steps=6),
         cyl('arm', 0.036, arm_l + 0.3, T(*mid), CHROME, rot=(0, math.radians(90), arm_a)),
         B('boss', 0.2, 0.22, 0.2, (0, ARM, 0), GRAPH, bevel=0.035, rot=(0, 0, arm_a)), cyl('screw', 0.045, 0.2, T(-0.16, ARM, 0.02), BRASS, rot=(0, math.radians(90), 0), seg=24)]
make('Stand', stand, (-SX, BOARD_Y, -SZ) if SHOW == 'mix' else FAR)
# ròng rọc: gốc ở trục; dây chạy ở x = +0,1 (mép phải)
make('Pulley', [lathe('w', [(0.02, 0.035), (0.11, 0.035), (0.085, 0.0), (0.11, -0.035), (0.02, -0.035)], T(0, 0, 0), BRASS, rot=FRONT, steps=32)] + [cyl('h', 0.016, 0.09, T(0.05 * math.cos(a), 0.05 * math.sin(a), 0), GRAPH, rot=FRONT, seg=12) for a in (0, 2.1, 4.2)] + [cyl('ax', 0.022, 0.16, T(0, 0, 0), CHROME, rot=FRONT, seg=16)],
     (-0.1, BOARD_Y + ARM - 0.14, 0) if SHOW == 'mix' else FAR)
# con chạy chọn nhiệt độ đầu trên cột: gốc ở tâm cột
make('Collar', [lathe('c', [(0.052, 0.1), (0.13, 0.1), (0.15, 0.07), (0.15, -0.07), (0.13, -0.1), (0.052, -0.1)], T(0, 0, 0), ORANGE), cyl('k', 0.085, 0.1, T(0, 0, 0.2), ORANGE, rot=FRONT, seg=24), cyl('kc', 0.055, 0.02, T(0, 0, 0.255), SOFTW, rot=FRONT, seg=24)], (-SX, 1.8, -SZ) if SHOW == 'mix' else FAR)
# thang màu sau con chạy (0–200 °C, y 0,55 → 3,25)
make('RodScale', [B('p', 0.16, 2.8, 0.02, (-0.17, 1.9, 0.0), SOFTW, bevel=0.01)] + [B('t', 0.09 if i % 5 == 0 else 0.055, 0.018 if i % 5 == 0 else 0.011, 0.006, (-0.12 - (0.045 if i % 5 == 0 else 0.0275) + 0.03, 0.55 + 2.7 * i / 20, 0.013), INK, bevel=0) for i in range(21)], (-SX, 0, -SZ) if SHOW == 'mix' else FAR)

# ================================================================== cốc thủy tinh có mỏ để rót: gốc ở tâm cốc (trục kẹp); r = 0,36, cao −0,45 → 0,45, mỏ ở +x
bk = sector('bk', [(0.0, -0.45), (0.33, -0.45), (0.36, -0.42), (0.36, 0.4), (0.39, 0.45)], *FULL, GLASS, steps=48, closed=False)
for v in bk.data.vertices:
    if v.co.z > 0.3 and v.co.x > 0:
        k = max(0, 1 - abs(math.atan2(v.co.y, v.co.x)) / 0.45) * (v.co.z - 0.3) / 0.15
        v.co.x += 0.09 * k
make('Beaker', [bk])
make('BeakerMarks', [tube('m%d' % i, P(*[(0.364 * math.sin(a), -0.3 + i * 0.12, 0.364 * math.cos(a)) for a in np.linspace(-0.1, 0.35 if i % 2 else 0.6, 8)]), 0.006, SOFTW, smooth=False) for i in range(5)])
# vòng kẹp cốc và tay đòn về cột (cột ở dx = −1,0, dz = −0,55 so với tâm cốc)
make('Clamp', [sector('c', [(0.365, -0.05), (0.4, -0.05), (0.4, 0.05), (0.365, 0.05)], *FULL, GRAPH, steps=48), B('lug', 0.12, 0.12, 0.16, (0, 0, -0.44), GRAPH, bevel=0.02)])
make('ClampArm', [tube('a', P((0, 0, -0.38), (0, 0, -0.55), (-1.0, 0, -0.55)), 0.036, CHROME, smooth=False), B('boss', 0.2, 0.2, 0.2, (-1.0, 0, -0.55), GRAPH, bevel=0.035)])

# ================================================================== nhiệt kế: gốc ở vạch 0 °C; 100 °C cao THERMO_H; tâm bầu ở y = −1,85
THERMO_H, BULB = 1.3, -1.85
at = (THERMO_X, 2.42, 0) if SHOW == 'mix' else (-0.35, 2.76, 0)
make('Thermo', [sector('tb', [(0.0, BULB - 0.075), (0.045, BULB - 0.055), (0.062, BULB), (0.045, BULB + 0.06), (0.04, BULB + 0.12), (0.04, THERMO_H + 0.14), (0.025, THERMO_H + 0.18), (0.0, THERMO_H + 0.19)], *FULL, GLASS, steps=24, closed=False)], at)
make('ThermoPlate', [B('pl', 0.5, THERMO_H + 0.3, 0.02, (0.1, THERMO_H / 2, -0.055), SOFTW, bevel=0.012)] + [B('t%d' % v, 0.11 if v % 50 == 0 else 0.075 if v % 10 == 0 else 0.04, 0.012 if v % 10 == 0 else 0.007, 0.004, (0.06 + (0.055 if v % 50 == 0 else 0.0375 if v % 10 == 0 else 0.02), THERMO_H * v / 100, -0.044), INK, bevel=0) for v in range(0, 101, 5)]
     + [B('cl', 0.13, 0.05, 0.05, (0, y, -0.03), CHROME, bevel=0.01) for y in (-0.08, THERMO_H + 0.09)], at)
make('ThermoNums', [text('n%d' % v, str(v), 0.125, T(0.265, THERMO_H * v / 100, -0.043), INK, rot=FRONT, depth=0.002) for v in (0, 50, 100)], at)
make('ThermoUnit', [text('u', '°C', 0.12, T(-0.075, THERMO_H + 0.02, -0.043), RED, rot=FRONT, depth=0.002)], at)
# cột chất lỏng: cao 1 đơn vị, kéo theo y; bầu
make('ThermoCol', [cyl('c', 0.02, 1, T(0, 0.5, 0), MERC, bevel=0, seg=14)], (at[0], at[1] + BULB, at[2]))
make('ThermoBulb', [ball('b', 0.048, T(0, 0, 0), MERC)], (at[0], at[1] + BULB, at[2]))
# kẹp cam đánh dấu nhiệt độ đầu trên thang
make('Clip', [lathe('p', [(0, 0.12), (0.02, 0.1), (0.05, 0.0), (0, 0.0)], T(-0.17, 0, 0), ORANGE, rot=(0, math.radians(90), 0), steps=20), B('c', 0.05, 0.09, 0.12, (-0.16, 0, -0.03), ORANGE, bevel=0.012), ball('k', 0.085, T(-0.25, 0, 0), ORANGE)])
# kẹp xanh đánh dấu mực nước
make('LevelTag', [lathe('p', [(0, 0.14), (0.06, 0.02), (0.06, 0.0), (0, 0.0)], T(0.1, 0, 0), BLUE, rot=(0, math.radians(-90), 0), steps=3), ball('k', 0.09, T(0.16, 0, 0), BLUE), sector('kr', [(0.09, -0.015), (0.11, -0.015), (0.11, 0.015), (0.09, 0.015)], *FULL, SOFTW, steps=24)])

# ================================================================== bộ thu số liệu: gốc ở giữa cạnh dưới; màn 1,62 × 1,16 (gốc đồ thị (−0,66, 0,42), rộng 1,32, cao 0,92)
LW, LH = 1.95, 1.72
GX, GY, GW, GH = -0.68, 0.46, 1.36, 0.92
lg = [B('b', LW, LH, 0.16, (0, LH / 2, -0.02), SOFTW, bevel=0.06), B('bz', LW - 0.12, 1.38, 0.03, (0, 0.94, 0.062), GRAPH, bevel=0.03), B('s', 1.68, 1.22, 0.01, (0, 0.95, 0.08), SCREEN, bevel=0),
      B('ft', 1.3, 0.05, 0.7, (0, 0.0, -0.3), GRAPH, bevel=0.02), B('ft2', 0.5, 0.9, 0.05, (0, 0.42, -0.36), GRAPH, bevel=0.02, rot=(math.radians(18), 0, 0))]
for i, m in enumerate((GRAPH, GRAPH, ORANGE)):
    lg.append(cyl('bt', 0.055, 0.04, T(0.5 + i * 0.17, 0.13, 0.07), m, rot=FRONT, seg=24))
lg.append(text('nm', 'NHIỆT ĐỘ', 0.1, T(-0.5, 0.13, 0.064), GRAPH, rot=FRONT, depth=0.002))
lg += [B('ax', GW + 0.1, 0.014, 0.004, (GX + GW / 2 + 0.05, GY, 0.087), AXIS, bevel=0), B('ay', 0.014, GH + 0.1, 0.004, (GX, GY + GH / 2 + 0.05, 0.087), AXIS, bevel=0),
       cyl('hx', 0.035, 0.09, T(GX + GW + 0.12, GY, 0.087), AXIS, rot=(0, math.radians(90), 0), r2=0, bevel=0, seg=10), cyl('hy', 0.035, 0.09, T(GX, GY + GH + 0.12, 0.087), AXIS, r2=0, bevel=0, seg=10),
       text('xt', 'thời gian', 0.085, T(GX + GW - 0.2, GY - 0.075, 0.088), AXIS, rot=FRONT, depth=0.001), text('yt', '°C', 0.1, T(GX + 0.13, GY + GH + 0.1, 0.088), AXIS, rot=FRONT, depth=0.001)]
LAT = (2.28, BOARD_Y, 0.1) if SHOW == 'mix' else (2.28, BOARD_Y, 0.1)
make('Logger', lg, LAT)
make('LoggerGrid', [B('gy%d' % i, GW, 0.007, 0.002, (GX + GW / 2, GY + GH * i / 4, 0.0865), GRID, bevel=0) for i in range(1, 5)] + [B('gx%d' % i, 0.007, GH, 0.002, (GX + GW * i / 4, GY + GH / 2, 0.0865), GRID, bevel=0) for i in range(1, 5)], LAT)
# dây đầu đo từ bộ thu tới nắp bình / nắp ấm (toạ độ cảnh)
make('CableMix', [tube('c', P((1.5, 1.2, 0.0), (1.2, 1.9, -0.35), (0.85, 2.75, -0.66), (0.2, 2.85, -0.69), (0.15, 2.5, -0.68), (0.15, 2.2, -0.68)), 0.022, RUBBER), cyl('p', 0.035, 0.22, T(0.15, 2.32, -0.68), CHROME)], (0, 0, 0) if SHOW == 'mix' else FAR)

# ================================================================== đế gia nhiệt (chung cho ấm điện và bếp): gốc ở tâm đáy, mặt trên y = 0,5; mặt trước z = 1,08
base = [B('b', 2.5, 0.42, 2.1, (0, 0.27, 0), GRAPH, bevel=0.09), B('tp', 2.42, 0.03, 2.02, (0, 0.485, 0), SHELL, bevel=0.012), B('fp', 2.24, 0.3, 0.02, (0, 0.26, 1.052), LIDP, bevel=0.01), B('dw', 0.92, 0.25, 0.012, (0.32, 0.26, 1.064), SCREEN, bevel=0.0)]
for i in range(11):
    a = math.radians(225 - 27 * i)
    base.append(B('mk', 0.011, 0.036 if i % 5 else 0.055, 0.004, (-0.62 + 0.185 * math.cos(a), 0.26 + 0.185 * math.sin(a), 1.064), SOFTW, bevel=0, rot=(0, math.radians(90) - a, 0)))
base += [cyl('ft', 0.1, 0.07, T(sx * 1.0, 0.035, sz * 0.8), RUBBER) for sx in (-1, 1) for sz in (-1, 1)]
HAT = (-0.75, BOARD_Y, 0) if SHOW != 'mix' else FAR
make('HeatBase', base, HAT)
make('PowerLamp', [ball('l', 0.045, T(0.98, 0.26, 1.06), LAMPON), lathe('r', [(0.045, 0.02), (0.065, 0.02), (0.07, 0.0), (0.045, 0.0)], T(0.98, 0.26, 1.06), CHROME, rot=(math.radians(90), 0, 0), steps=24)], HAT)
# núm công suất: gốc ở tâm, trục hướng ra người xem (+z), vạch chỉ lên trên
make('PowerKnob', [lathe('k', [(0, 0.15), (0.105, 0.15), (0.125, 0.13), (0.135, 0.03), (0.15, 0.0), (0, 0.0)], T(0, 0, 0), ORANGE, rot=FRONT, steps=40), B('ln', 0.024, 0.1, 0.01, (0, 0.06, 0.152), SOFTW, bevel=0)], (-0.75 - 0.62, BOARD_Y + 0.26, 1.064) if SHOW != 'mix' else FAR)
make('ElecTop', [lathe('t', [(0, 0.075), (0.62, 0.075), (0.9, 0.06), (0.98, 0.0), (0, 0.0)], T(0, 0.5, 0), LIDP), tube('cord', P((0.9, 0.16, -1.0), (1.4, 0.03, -1.15), (1.9, 0.03, -0.9), (2.6, 0.03, -1.1)), 0.04, RUBBER)], HAT if SHOW == 'kettle' else FAR)
grate = [lathe('br', [(0, 0.12), (0.4, 0.12), (0.46, 0.09), (0.46, 0.02), (0.56, 0.0), (0, 0.0)], T(0, 0.5, 0), GRAPH), lathe('brc', [(0, 0.15), (0.3, 0.15), (0.34, 0.12), (0, 0.12)], T(0, 0.5, 0), BRASS), sector('rg', [(0.94, 0.5), (0.99, 0.5), (0.99, 0.55), (0.94, 0.55)], *FULL, IRON, steps=48)]
for i in range(6):
    a = i * math.pi / 3 + 0.3
    grate.append(tube('g', P((0.97 * math.cos(a), 0.52, 0.97 * math.sin(a)), (0.95 * math.cos(a), 0.74, 0.95 * math.sin(a)), (0.35 * math.cos(a), 0.74, 0.35 * math.sin(a))), 0.032, IRON, smooth=False))
make('StoveTop', grate, HAT if SHOW == 'stove' else FAR)

# ================================================================== ấm: gốc ở tâm đáy; lòng ấm r = pot_r(y), đáy 0,07, miệng POT_H; nắp cao thêm 0,16
POT_H = 1.7


def pot_r(y):
    return 0.95 - 0.02 * y - 0.05 * y * y


ys = [0.07 + (POT_H - 0.07) * i / 14 for i in range(15)]
wall = [(pot_r(y), y) for y in ys] + [(pot_r(y) + 0.05, y) for y in reversed(ys)]
W0, W1 = 0.2, 1.56  # cửa kính cao từ W0 tới W1
part = lambda lo, hi: [(pot_r(y), y) for y in np.linspace(lo, hi, 10)] + [(pot_r(y) + 0.05, y) for y in np.linspace(hi, lo, 10)]  # noqa: E731
pot = [
    sector('w', part(W0, W1), A0, A1, POTM, POTM, tile=(0.6, 0.6)),
    sector('wb', part(0.07, W0), *FULL, POTM, steps=96, tile=(0.6, 0.6)),
    sector('wt', part(W1, POT_H), *FULL, POTM, steps=96, tile=(0.6, 0.6)),
    sector('fl', [(0, 0.07), (0.95, 0.07), (1.0, 0.07), (1.0, 0.02), (0.96, 0.0), (0, 0.0)], *FULL, POTM, steps=96, closed=False),
    sector('rim', [(pot_r(POT_H) - 0.01, POT_H - 0.02), (pot_r(POT_H) + 0.07, POT_H - 0.02), (pot_r(POT_H) + 0.07, POT_H + 0.03), (pot_r(POT_H) - 0.01, POT_H + 0.03)], *FULL, CHROME, steps=96),
    sector('foot', [(0.94, -0.02), (1.02, -0.02), (1.03, 0.0), (1.03, 0.07), (1.005, 0.09), (0.94, 0.0)], *FULL, GRAPH, steps=96),
]


def edge(r_off, lo, hi, a, n=10):
    return [((pot_r(y) + r_off) * math.cos(a), y, -(pot_r(y) + r_off) * math.sin(a)) for y in np.linspace(lo, hi, n)]


# gioăng cao su ôm cửa kính: hai cạnh đứng, hai cung trên dưới
F0, F1 = A1 - 2 * math.pi, A0
arc = lambda y: [((pot_r(y) + 0.045) * math.cos(a), y, -(pot_r(y) + 0.045) * math.sin(a)) for a in np.linspace(F0, F1, 28)]  # noqa: E731
frame = arc(W0) + edge(0.045, W0, W1, F1) + arc(W1)[::-1] + edge(0.045, W1, W0, F0)
pot.append(tube('gk', P(*frame), 0.028, RUBBER, smooth=False))
# vòi rót
sp = catmull([(-0.78, 1.12, 0), (-1.02, 1.28, 0), (-1.2, 1.52, 0), (-1.42, 1.72, 0)], 6)
sz = [(0.24 - 0.13 * i / (len(sp) - 1), 0.25 - 0.13 * i / (len(sp) - 1)) for i in range(len(sp))]
pot.append(loft('sp', sp, sz, POTM, cap=False))
pot.append(loft('spi', sp[8:], [(a * 0.86, b * 0.86) for a, b in sz[8:]], GRAPH, cap=False))
pot.append(loft('spr', [sp[-1], tuple(np.array(sp[-1]) + np.array([-0.012, 0.012, 0]))], [(0.122, 0.13), (0.118, 0.126)], CHROME, cap=False))
# tay cầm
hd = catmull([(0.8, 1.56, 0), (1.12, 1.66, 0), (1.46, 1.5, 0), (1.56, 1.1, 0), (1.46, 0.68, 0), (1.2, 0.42, 0), (0.93, 0.38, 0)], 7)
pot.append(loft('hd', hd, [(0.075, 0.12)] * len(hd), LIDP, seg=20))
hi = [tuple(np.array(p) + np.array([0, 0, 0])) for p in hd]
pot.append(loft('hs', hi, [(0.079, 0.05)] * len(hi), CHROME, seg=16))
for y, x in ((1.56, 0.84), (0.38, 0.97)):
    pot.append(B('hb', 0.12, 0.2, 0.3, (x + 0.03, y, 0), GRAPH, bevel=0.03))
KAT = (-0.75, BOARD_Y + (0.575 if SHOW == 'kettle' else 0.775), 0) if SHOW != 'mix' else FAR
make('Pot', pot, KAT)
pr = [(pot_r(y) + 0.03, y) for y in np.linspace(W0, W1, 10)]
make('PotPane', [sector('pp', pr, F0, F1, GLASS, closed=False, steps=32)], KAT)
lid = sector('ld', [(0, 0.12), (0.3, 0.115), (0.6, 0.08), (0.76, 0.03), (0.84, 0.03), (0.85, 0.0), (0, 0.0)], *FULL, POTM, steps=96, closed=False, tile=(0.6, 0.6))
drill(lid, [(0.4, 0, 0.075)])
make('PotLid', [lid, lathe('kn', [(0, 0.2), (0.1, 0.2), (0.14, 0.17), (0.14, 0.13), (0.06, 0.08), (0.05, 0.0), (0, 0.0)], T(0, 0.11, 0), LIDP), sector('hr', [(0.75, 0.03), (0.77, 0.05), (0.72, 0.065), (0.7, 0.05)], *FULL, CHROME, steps=72)], (KAT[0], KAT[1] + POT_H + 0.02, KAT[2]))
spiral = []
for i in range(121):
    a = 5 * math.pi * i / 120
    r = 0.26 + 0.5 * i / 120
    spiral.append((r * math.cos(a), 0.17, r * math.sin(a)))
make('Element', [tube('e', P((0.26, 0.05, 0), (0.26, 0.12, 0), *spiral, (-0.77, 0.12, 0), (-0.77, 0.05, 0)), 0.042, ELEM, smooth=False)], KAT if SHOW == 'kettle' else FAR)
make('ElementFeet', [cyl('t', 0.07, 0.06, T(x, 0.1, 0), BRASS, seg=20) for x in (0.26, -0.77)] + [B('br', 0.05, 0.09, 0.05, (x, 0.115, z), CHROME, bevel=0.01) for x, z in ((0, 0.62), (0, -0.5), (0.5, 0))], KAT if SHOW == 'kettle' else FAR)

export_glb('board-parts5.glb')
# chỉ cho ảnh xem thử: tệp GLB giữ cỡ gốc, cảnh tự co giãn
bpy.data.objects['ThermoCol'].scale = (1, 1, 2.2)
bpy.data.objects['BlockMetal'].scale = (0.26, 0.26, 0.26)
preview((0.9, 3.2, 8.3), (0.5, 2.05, 0), lens=38)
