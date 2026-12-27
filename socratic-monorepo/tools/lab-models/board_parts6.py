"""
Pha dung dịch và trao đổi chéo (engines/families/Scenes3DBlender6.tsx): cân điện tử, thuyền cân, thìa xúc, đống tinh thể, cốc có mỏ không in số,
đũa thủy tinh, bình định mức + nút mài, pipette bầu + quả bóp, bình tia nước cất, mặt bàn; chromatid co xoắn và hạt tâm động.
Mỗi bộ phận MỘT lưới mang tên cố định, gốc ở tâm đáy (pipette: đầu nhọn; đũa: đầu khuấy; chromatid: đầu trái, dọc trục x dài 4,4).
`BEAKER` và `FLASK` là biên dạng ngoài: lòng dụng cụ trong Scenes3DBlender6.tsx (`CUP_IN`, `FLASK_IN`) lùi vào bề dày thành, đổi ở đây thì đổi cả ở đó.
Cốc không in số: thể tích thật do cảnh quyết định, số in sẵn sẽ sai, và còn làm lộ đáp số khi dựng từ đề.

Chạy:
  blender --background --python tools/lab-models/board_parts6.py -- apps/teacher-board/public/models [ảnh xem thử.png chem|gene]
"""
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *  # noqa: E402,F401,F403

SHOW = argv[2] if len(argv) > 2 else 'chem'
XAXIS = (0, math.radians(90), 0)
ZAXIS = (math.radians(90), 0, 0)
SEG = 56
BODY = mat('scalebody', hexc('#ECE9E1'), rough=0.42)
BEZEL = mat('bezel', hexc('#3A3F45'), rough=0.38)
TICK = mat('tick', hexc('#4F6F90'), rough=0.5)
MARK = mat('mark', hexc('#C4261A'), rough=0.4)
CRYSTAL = mat('crystal', (0.9, 0.9, 0.88), rough=0.18)
BOAT = mat('boat', hexc('#F8F8F5'), rough=0.35)
RUBB = mat('rubberred', hexc('#B23A22'), rough=0.55)
PE = mat('pe', hexc('#F2F6F8'), rough=0.42, alpha=0.62)
CAPB = mat('capblue', hexc('#2F6FB8'), rough=0.4)
WATERB = mat('waterin', hexc('#A9D3F2'), rough=0.1, alpha=0.6)
SLAB = mat('slab', hexc('#C9BFAE'), rough=0.42)
SLABE = mat('slabedge', hexc('#8D8474'), rough=0.5)
CHROMA = mat('chromatid', hexc('#C2476A'), rough=0.5)
KINE = mat('kine', hexc('#4A423A'), rough=0.45)


def glass(name, outer, t, loc=None, closed=True, steps=SEG):
    """thủy tinh CÓ BỀ DÀY: biên dạng ngoài từ đáy lên miệng + vách trong lùi vào t, miệng bo tròn"""
    y0 = outer[0][1]
    inner = [(max(r - t, 0.0), max(y, y0 + t) if closed else y) for r, y in outer]
    rt, yt = outer[-1]
    prof = list(outer) + [(rt - t * 0.15, yt + t * 0.35), (rt - t / 2, yt + t * 0.55), (rt - t * 0.85, yt + t * 0.35)] + inner[::-1]
    if not closed:
        prof.append(outer[0])
    return lathe(name, prof, loc or T(0, 0, 0), GLASS, steps=steps)


def part(name, objs, show, group='chem'):
    o = join(name, objs) if len(objs) > 1 or objs[0].type != 'MESH' else objs[0]
    o.name = o.data.name = name
    bpy.ops.object.select_all(action='DESELECT')
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    # gốc về (0, 0, 0): join lấy gốc của vật đầu tiên
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    o.location = T(*(show if group == SHOW else (0, 500, 0)))
    return o


def prism(name, side, half_w, material, bevel):
    """khối đùn dọc x từ mặt cắt bên [(z, y)] theo toạ độ three.js"""
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    rows = [[bm.verts.new(T(sx * half_w, y, z)) for z, y in side] for sx in (-1, 1)]
    bm.faces.new(rows[0])
    bm.faces.new(rows[1][::-1])
    n = len(side)
    for i in range(n):
        bm.faces.new((rows[0][i], rows[1][i], rows[1][(i + 1) % n], rows[0][(i + 1) % n]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    return finish(o, material, None, bevel)


# ---- mặt bàn đá ấm, viền sẫm; mặt trên ở y = 0
part('Slab', [box('top', (6.3, 2.5, 0.12), T(0, -0.06, 0), SLAB, bevel=0.035), box('rim', (6.32, 2.52, 0.04), T(0, -0.1, 0), SLABE, bevel=0.015)], (0, 0, 0))

# ---- cân điện tử: mặt trước vát 43°, ô màn hình lõm (cảnh vẽ số lên), đĩa thép ở y = 0,46
TILT = math.atan2(0.28, 0.3)  # góc mặt vát
FC = (0.2, 0.51)  # giữa mặt vát (y, z)


def on_face(x, along, lift):
    """điểm trên mặt vát: x ngang, `along` đi lên theo mặt, `lift` nhô ra"""
    c, s = math.cos(TILT), math.sin(TILT)
    return T(x, FC[0] + along * s + lift * c, FC[1] - along * c + lift * s)


FACE = (TILT, 0, 0)
scale = [prism('body', [(-0.62, 0.05), (-0.62, 0.34), (0.36, 0.34), (0.66, 0.06), (0.66, 0.05)], 0.68, BODY, 0.035),
         box('bez', (0.82, 0.25, 0.016), on_face(-0.18, 0.0, 0.004), BEZEL, bevel=0.012, rot=FACE),
         lathe('neck', [(0, 0.45), (0.12, 0.45), (0.13, 0.36), (0.2, 0.335), (0, 0.335)], T(0, 0, -0.14), STEEL),
         lathe('pan', [(0, 0.445), (0.43, 0.445), (0.455, 0.455), (0.455, 0.468), (0.43, 0.472), (0.4, 0.462), (0, 0.462)], T(0, 0, -0.14), CHROME, steps=SEG)]
for i, m in enumerate((MARK, BEZEL)):
    scale.append(cyl('btn', 0.05, 0.03, on_face(0.36 + i * 0.16, 0.02, 0.008), m, rot=FACE, bevel=0.01))
for x in (-0.54, 0.54):
    for z in (-0.48, 0.52):
        scale.append(cyl('foot', 0.06, 0.06, T(x, 0.03, z), RUBBER, bevel=0.01))
scale.append(lathe('level', [(0, 0.352), (0.045, 0.352), (0.05, 0.345), (0.05, 0.335), (0, 0.335)], T(0.52, 0, -0.45), LED))
part('Balance', scale, (-2.0, 0, 0.1))


# ---- thuyền cân: khay nhựa vát, gốc ở đáy, miệng đổ về +x
def boat():
    me = bpy.data.meshes.new('boat')
    bm = bmesh.new()

    def ring(hx, hz, y, r):
        out = []
        for cx, cz, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)):
            for j in range(5):
                a = math.radians(a0 + j * 22.5)
                out.append(bm.verts.new(T(cx * (hx - r) + r * math.cos(a), y, cz * (hz - r) + r * math.sin(a))))
        return out
    rings = [ring(0.2, 0.15, 0, 0.06), ring(0.31, 0.24, 0.1, 0.08), ring(0.335, 0.265, 0.105, 0.09), ring(0.335, 0.265, 0.098, 0.09), ring(0.305, 0.235, 0.092, 0.08), ring(0.19, 0.14, 0.01, 0.055)]
    for a, b in zip(rings, rings[1:]):
        for i in range(20):
            bm.faces.new((a[i], a[(i + 1) % 20], b[(i + 1) % 20], b[i]))
    bm.faces.new(rings[0][::-1])
    bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new('boat', me)
    bpy.context.scene.collection.objects.link(o)
    finish(o, BOAT)
    o.modifiers.new('w', 'WEIGHTED_NORMAL')
    return o


part('Boat', [boat()], (-2.0, 0.47, -0.04))

# ---- tinh thể: hình thoi dẹt vát góc; đống = 70 tinh thể xếp trong nón (bán kính 1, cao ~0,62)
rnd = random.Random(5)


def crystal(name, r, loc, rot, mt=CRYSTAL):
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    hexa = [(1, 0), (0.45, 0.62), (-0.55, 0.62), (-1, 0), (-0.45, -0.62), (0.55, -0.62)]
    lo = [bm.verts.new((x * r * 0.72, y * r * 0.72, -r * 0.5)) for x, y in hexa]
    mi = [bm.verts.new((x * r, y * r, 0)) for x, y in hexa]
    hi = [bm.verts.new((x * r * 0.6 + r * 0.12, y * r * 0.6, r * 0.5)) for x, y in hexa]
    for a, b in ((lo, mi), (mi, hi)):
        for i in range(6):
            bm.faces.new((a[i], a[(i + 1) % 6], b[(i + 1) % 6], b[i]))
    bm.faces.new(lo[::-1])
    bm.faces.new(hi)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    o.location = loc
    o.rotation_euler = rot
    bpy.context.scene.collection.objects.link(o)
    return finish(o, mt, smooth=False)


_crystal = part('Crystal', [crystal('c', 1.0, (0, 0, 0), (0, 0, 0))], (-0.6, 0.12, 0.9))
heap = []
for i in range(105):
    rr = math.sqrt(rnd.random())
    a = rnd.random() * 6.283
    top = 0.56 * (1 - rr) ** 0.85
    r = 0.1 + rnd.random() * 0.075
    y = max(r * 0.35, top * (1 - 0.35 * rnd.random() ** 2))
    heap.append(crystal('h', r, T(rr * 0.98 * math.cos(a), y, rr * 0.98 * math.sin(a)), (rnd.random() * 6, rnd.random() * 6, rnd.random() * 6)))
# lõi kín để khe giữa các hạt không nhìn xuyên
heap.append(lathe('core', [(0, 0.47), (0.25, 0.36), (0.6, 0.15), (0.9, 0.0), (0, 0.0)], T(0, 0, 0), CRYSTAL, steps=14))
_pile = part('Pile', heap, (-2.0, 0.49, -0.04))

# ---- thìa xúc hóa chất: gốc ở giữa lòng thìa, cán về +x
part('Scoop', [lathe('bowl', [(0, -0.05), (0.06, -0.045), (0.105, -0.02), (0.125, 0.015), (0.118, 0.018), (0.095, -0.01), (0.055, -0.034), (0, -0.038)], T(0, 0, 0), CHROME, steps=36),
               tube('stem', [T(0.115, 0.01, 0), T(0.25, 0.05, 0), T(0.55, 0.07, 0), T(0.95, 0.06, 0)], 0.018, CHROME), box('flat', (0.24, 0.07, 0.016), T(1.02, 0.06, 0), CHROME, bevel=0.007)], (-2.6, 0.07, 1.0))

# ---- cốc có mỏ rót về +x, vạch chia không số
BEAKER = [(0, 0), (0.38, 0), (0.44, 0), (0.48, 0), (0.52, 0.006), (0.54, 0.025), (0.55, 0.08), (0.55, 0.79), (0.565, 0.83), (0.59, 0.85)]
wall = glass('wall', BEAKER, 0.03)
for v in wall.data.vertices:
    w = max(0.0, 1 - abs(math.atan2(v.co.y, v.co.x)) / 0.34) * max(0.0, (v.co.z - 0.7) / 0.15)
    v.co.x += 0.1 * w
    v.co.z -= 0.015 * w
cup = [wall]
for i in range(11):
    y = 0.12 + i * 0.062
    for j in range(5 if i % 5 == 0 else 3):
        b = -0.42 + j * 0.045
        cup.append(box('mark', (0.026, 0.004, 0.0075), T(math.sin(b) * 0.553, y, math.cos(b) * 0.553), TICK, bevel=0, rot=(0, 0, -b)))
part('Cup', cup, (-0.55, 0, 0))

# ---- đũa thủy tinh: gốc ở đầu khuấy, dài 1,5
part('Rod', [lathe('rod', [(0, 0), (0.016, 0.004), (0.026, 0.018), (0.028, 0.04), (0.028, 1.46), (0.026, 1.482), (0.016, 1.496), (0, 1.5)], T(0, 0, 0), GLASS, steps=20)], (-0.3, 0.05, 0.1))

# ---- bình định mức: vạch đỏ ở y = 1,5; miệng ở y = 1,86
FLASK = [(0, 0.012), (0.26, 0.004), (0.33, 0.0), (0.39, 0.02), (0.44, 0.075), (0.468, 0.16), (0.475, 0.25), (0.462, 0.35), (0.425, 0.45), (0.365, 0.54), (0.29, 0.62), (0.21, 0.695), (0.15, 0.765), (0.115, 0.84), (0.102, 0.93), (0.1, 1.05), (0.1, 1.78), (0.112, 1.82), (0.13, 1.84), (0.13, 1.86)]
part('Flask', [glass('wall', FLASK, 0.018), lathe('ring', [(0.1012, 1.491), (0.1055, 1.494), (0.1055, 1.506), (0.1012, 1.509)], T(0, 0, 0), MARK, steps=40)], (0.95, 0, 0))
part('FlaskPlug', [lathe('plug', [(0, -0.12), (0.066, -0.12), (0.08, 0.0), (0.082, 0.03), (0.055, 0.05), (0.055, 0.075), (0.12, 0.095), (0.135, 0.12), (0.12, 0.15), (0, 0.16)], T(0, 0, 0), GLASS, steps=36)], (0.95, 1.86, 0))

# ---- pipette bầu: gốc ở đầu nhọn; bầu y 0,55–0,95; vạch y = 1,12; quả bóp đỏ
part('Pipette', [glass('tubep', [(0.012, 0), (0.016, 0.02), (0.034, 0.16), (0.036, 0.5), (0.044, 0.535), (0.066, 0.57), (0.094, 0.61), (0.115, 0.66), (0.123, 0.72), (0.123, 0.78), (0.115, 0.84), (0.094, 0.89), (0.066, 0.93), (0.044, 0.965), (0.036, 1.0), (0.036, 1.26)], 0.008, closed=False, steps=32),
                 lathe('ringp', [(0.0365, 1.114), (0.04, 1.116), (0.04, 1.124), (0.0365, 1.126)], T(0, 0, 0), MARK, steps=24),
                 lathe('bulbr', [(0.03, 1.2), (0.05, 1.2), (0.052, 1.265), (0.07, 1.29), (0.094, 1.32), (0.112, 1.36), (0.118, 1.4), (0.113, 1.445), (0.095, 1.485), (0.068, 1.515), (0.04, 1.537), (0.024, 1.56), (0.022, 1.59), (0, 1.595)], T(0, 0, 0), RUBB, steps=36)], (2.0, 0.2, 0.3))

# ---- bình tia nước cất: vòi cong về −x, đầu vòi ở (−0,55; 1,16; 0)
wb = [lathe('shell', [(0, 0), (0.24, 0), (0.29, 0.03), (0.3, 0.1), (0.3, 0.62), (0.28, 0.72), (0.2, 0.8), (0.13, 0.84), (0.13, 0.88)], T(0, 0, 0), PE, steps=SEG),
      lathe('fillw', [(0, 0.015), (0.235, 0.02), (0.28, 0.06), (0.285, 0.52), (0, 0.52)], T(0, 0, 0), WATERB, steps=SEG),
      lathe('capw', [(0, 1.0), (0.07, 1.0), (0.09, 0.98), (0.155, 0.96), (0.165, 0.94), (0.165, 0.85), (0.155, 0.84), (0, 0.84)], T(0, 0, 0), CAPB, steps=40),
      tube('spoutw', [T(0, 0.96, 0), T(0, 1.18, 0), T(-0.05, 1.29, 0), T(-0.16, 1.31, 0), T(-0.4, 1.23, 0), T(-0.55, 1.16, 0)], 0.026, CAPB)]
for i in range(20):  # gân nắp
    a = i / 20 * 6.2832
    wb.append(box('rib', (0.012, 0.012, 0.08), T(0.164 * math.cos(a), 0.895, 0.164 * math.sin(a)), CAPB, bevel=0, rot=(0, 0, -a)))
part('Wash', wb, (2.75, 0, -0.1))

# ================================================================== nhiễm sắc thể
LEN, RAD, CEN_U = 4.4, 0.17, 0.16
NU, NV = 264, 24


def chromatid():
    """một chromatid duỗi thẳng dọc x: sợi chất nhiễm sắc cuộn thành gờ xoắn kép, gồ ghề nhẹ, thắt ở tâm động, tròn hai đầu"""
    rng = np.random.default_rng(3)
    u = np.linspace(0, 1, NU)
    v = np.arange(NV) / NV * 2 * np.pi
    x = u * LEN
    end = np.sqrt(np.clip(1 - np.clip(1 - np.minimum(x, LEN - x) / (RAD * 1.05), 0, 1) ** 2, 0, 1))
    waist = 1 - 0.42 * np.exp(-((u - CEN_U) / 0.022) ** 2)
    uu, vv = np.meshgrid(u, v, indexing='ij')
    coil = np.abs(np.sin(vv + 2 * np.pi * 13 * uu)) ** 0.8
    fine = np.sin(4 * vv - 2 * np.pi * 44 * uu)
    ph = rng.random(8) * 6.28
    lump = sum(np.sin((3 + 5 * i) * uu * 6.283 + (i % 3 + 1) * vv + ph[i]) for i in range(8)) / 8
    r = RAD * (end * waist)[:, None] * (0.76 + 0.30 * coil + 0.045 * fine + 0.12 * lump)
    me = bpy.data.meshes.new('chromatid')
    bm = bmesh.new()
    grid = [[bm.verts.new(T(float(x[i]), float(r[i, j] * math.cos(v[j])), float(r[i, j] * math.sin(v[j])))) for j in range(NV)] for i in range(1, NU - 1)]
    a, b = bm.verts.new(T(0, 0, 0)), bm.verts.new(T(LEN, 0, 0))
    for p, q in zip(grid, grid[1:]):
        for j in range(NV):
            bm.faces.new((p[j], p[(j + 1) % NV], q[(j + 1) % NV], q[j]))
    for j in range(NV):
        bm.faces.new((a, grid[0][(j + 1) % NV], grid[0][j]))
        bm.faces.new((b, grid[-1][j], grid[-1][(j + 1) % NV]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new('chromatid', me)
    bpy.context.scene.collection.objects.link(o)
    return finish(o, CHROMA)


part('Chromatid', [chromatid()], (-2.2, 0.6, 0), 'gene')
# hạt tâm động: hai vành protein ôm quanh chỗ thắt, gốc ở tâm
part('Kinetochore', [lathe('k', [(0.06, -0.075), (0.125, -0.06), (0.15, -0.02), (0.15, 0.02), (0.125, 0.06), (0.06, 0.075)], T(0, 0, 0), KINE, rot=XAXIS, steps=28)], (-2.2 + LEN * CEN_U, 0.6, 0), 'gene')
# vòng locus: vòng tròn ôm quanh chromatid, gốc ở tâm, trục x
bpy.ops.mesh.primitive_torus_add(major_radius=0.205, minor_radius=0.026, major_segments=36, minor_segments=10, rotation=XAXIS)
part('LocusRing', [finish(bpy.context.object, WHITE)], (0.3, 0.6, 0), 'gene')

export_glb('board-parts6.glb')
print('TRIS', {o.name: sum(len(p.vertices) - 2 for p in o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data.polygons) for o in bpy.data.objects if o.type == 'MESH'})
if SHOW == 'chem':
    # chỉ thu nhỏ cho ảnh xem thử, sau khi đã xuất: cảnh tự đặt cỡ theo khối lượng
    _crystal.scale = (0.08, 0.08, 0.08)
    _pile.scale = (0.2, 0.2, 0.2)
    preview((0.3, 2.6, 6.4), (0.1, 0.7, 0), lens=42)
else:
    preview((0, 1.6, 5.2), (0, 0.6, 0), lens=46)
