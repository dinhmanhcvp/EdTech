"""
Bộ dựng chung cho các mô hình CƠ THỂ NGƯỜI của bảng (`body_skeleton.py`, `body_brain.py`, `body_muscles.py`, `body_organs.py`, …).

Quy ước: người đứng thẳng tư thế giải phẫu (lòng bàn tay hướng trước), cao H = 7 đơn vị (1 đơn vị = 0,25 m, người 1,75 m),
bàn chân ở y = 0, mặt quay về +z (phía người xem), BÊN TRÁI của người ở +x. Toạ độ three.js như `kit.py`.
Mỗi BỘ PHẬN chạm chọn được là một nút GLB tên `<tiền tố>_<id>`; bộ phận có hai bên (xương đùi trái + phải) gộp chung một nút.

Ngoài GLB, mỗi kịch bản ghi một tệp JSON đường bao 2D (bao lồi của hình chiếu mặt trước từng bộ phận, tách riêng hai bên) để
bản 2D dự phòng của `AnatomyFlow` vẽ đúng hình mà không phải viết tay đường SVG: `apps/teacher-board/src/data/body/<tên>.json`.

Chạy:  <python có bpy> tools/lab-models/body_skeleton.py -- apps/teacher-board/public/models [ảnh xem thử.png]
"""
import json
import math
import os

import bpy  # trước bmesh: với mô-đun bpy cài bằng pip, bmesh chỉ nhập được sau bpy
import bmesh
from mathutils import Vector

from kit import *  # noqa: F401,F403
from kit import OUT, T, hexc, join, mat
from organic import blend, blob, boolean, cells, colored, dup, ell, fbm, origin, piece, tint, tissue  # noqa: F401

DATA_DIR = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'apps', 'teacher-board', 'src', 'data', 'body'))
PLAIN = mat('plain', (1, 1, 1), rough=0.6)


def lerp(a, b, t):
    return a + (b - a) * t


def vlerp(a, b, t):
    return tuple(a[i] + (b[i] - a[i]) * t for i in range(3))


def curve(points, t):
    """nội suy tuyến tính từng khúc qua các điểm điều khiển [(u, giá trị)] (u tăng dần)"""
    if t <= points[0][0]:
        return points[0][1]
    for (u0, v0), (u1, v1) in zip(points, points[1:]):
        if t <= u1:
            return lerp(v0, v1, (t - u0) / (u1 - u0))
    return points[-1][1]


def mb(name, elems, res=0.03):
    """khối metaball → lưới (vật liệu trắng tạm; màu thật tô sau bằng màu đỉnh)"""
    return blob(name, elems, PLAIN, res=res)


def mirrored(o, name=None):
    """bản đối xứng qua mặt phẳng dọc giữa (x → −x), pháp tuyến đã lật lại"""
    c = dup(o, name or (o.name + '_R'))
    c.scale = (-1, 1, 1)
    bpy.ops.object.select_all(action='DESELECT')
    c.select_set(True)
    bpy.context.view_layer.objects.active = c
    bpy.ops.object.transform_apply(scale=True)
    c.data.flip_normals()
    return c


def both(o):
    """[bên trái, bên phải]"""
    return [o, mirrored(o)]


def smooth(o, it=2, factor=0.5):
    md = o.modifiers.new('sm', 'SMOOTH')
    md.iterations = it
    md.factor = factor
    bpy.ops.object.select_all(action='DESELECT')
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    bpy.ops.object.modifier_apply(modifier=md.name)
    return o


def decimate(o, ratio):
    md = o.modifiers.new('dec', 'DECIMATE')
    md.ratio = ratio
    bpy.ops.object.select_all(action='DESELECT')
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    bpy.ops.object.modifier_apply(modifier=md.name)
    return o


def weld(o, dist=0.002):
    """hàn các đỉnh trùng nhau (lưới metaball có chỗ đỉnh rời: dịch đỉnh theo pháp tuyến sẽ rách)"""
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=dist)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.to_mesh(o.data)
    bm.free()
    o.data.update()
    return o


def displace(o, fn):
    """dịch từng đỉnh dọc pháp tuyến: fn(p three.js, n) → độ dịch (dương = phồng ra)"""
    me = o.data
    me.calc_loop_triangles()
    for v in me.vertices:
        d = fn((v.co.x, v.co.z, -v.co.y), v.normal)
        if d:
            v.co += v.normal * d
    me.update()
    return o


def split_by(o, classify, shrink=1.0):
    """
    Tách một lưới thành nhiều lưới theo vùng: classify(tâm mặt three.js) → tên vùng. Trả {tên: vật}.
    `shrink` < 1 co nhẹ từng mảnh về tâm của nó để lộ khe (đường khớp sọ).
    """
    me = o.data
    groups = {}
    for poly in me.polygons:
        c = poly.center
        groups.setdefault(classify((c.x, c.z, -c.y)), []).append(poly.index)
    out = {}
    for name, idx in groups.items():
        keep = set(idx)
        c = dup(o, name)
        bm = bmesh.new()
        bm.from_mesh(c.data)
        bm.faces.ensure_lookup_table()
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.index not in keep], context='FACES')
        if shrink != 1.0 and bm.verts:
            ctr = sum((v.co for v in bm.verts), Vector()) / len(bm.verts)
            for v in bm.verts:
                v.co = ctr + (v.co - ctr) * shrink
        bm.to_mesh(c.data)
        bm.free()
        # mảnh vỏ mỏng: làm dày vào trong để nhìn từ phía nào cũng kín
        out[name] = c
    bpy.data.objects.remove(o, do_unlink=True)
    return out


def solidify(o, thick):
    md = o.modifiers.new('so', 'SOLIDIFY')
    md.thickness = thick
    md.offset = -1
    bpy.ops.object.select_all(action='DESELECT')
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    bpy.ops.object.modifier_apply(modifier=md.name)
    return o


def bisect(o, x=0.0, keep_left=True):
    """cắt lưới bằng mặt phẳng dọc x = const, giữ một nửa và BỊT mặt cắt (mặt cắt phẳng, kín)"""
    bm = bmesh.new()
    bm.from_mesh(o.data)
    geom = bm.verts[:] + bm.edges[:] + bm.faces[:]
    # 'inner' = phía ngược pháp tuyến (x < x0), 'outer' = phía pháp tuyến (x > x0)
    bmesh.ops.bisect_plane(bm, geom=geom, plane_co=(x, 0, 0), plane_no=(1, 0, 0), clear_inner=keep_left, clear_outer=not keep_left)
    edges = [e for e in bm.edges if e.is_boundary]
    if edges:
        # bịt bằng tam giác (đa giác lõm nhiều cạnh vẽ ra vệt đen)
        bmesh.ops.triangle_fill(bm, use_beauty=True, use_dissolve=False, edges=edges)
    bm.normal_update()
    bm.to_mesh(o.data)
    bm.free()
    return o


_parts = []


def part(prefix, pid, objs, fn, rough=0.5, coat=0.15, smooth_shade=True, budget=5000):
    """gộp các lưới thành MỘT bộ phận chạm chọn được `<prefix>_<pid>`, tô màu đỉnh bằng fn(p, n) (màu tuyến tính); quá `budget` tam giác thì giảm lưới"""
    objs = objs if isinstance(objs, (list, tuple)) else [objs]
    o = piece('%s_%s' % (prefix, pid), list(objs))
    o.data.calc_loop_triangles()
    n = len(o.data.loop_triangles)
    if budget and n > budget:
        decimate(o, budget / n)
    if smooth_shade:
        for p in o.data.polygons:
            p.use_smooth = True
    colored(o, fn, rough=rough, coat=coat, name='%s_%s_m' % (prefix, pid))
    origin(o)
    _parts.append((pid, o))
    return o


def flat(hx, var=0.0, scale=8.0):
    """màu gần phẳng (loang rất nhẹ)"""
    def fn(p, n):
        return tint(hx, 1 + var * fbm(p, scale)) if var else hexc(hx)
    return fn


def _hull(pts):
    pts = sorted(set(pts))
    if len(pts) < 3:
        return pts

    def cross(o, a, b):
        return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
    lo, up = [], []
    for p in pts:
        while len(lo) >= 2 and cross(lo[-2], lo[-1], p) <= 0:
            lo.pop()
        lo.append(p)
    for p in reversed(pts):
        while len(up) >= 2 and cross(up[-2], up[-1], p) <= 0:
            up.pop()
        up.append(p)
    return lo[:-1] + up[:-1]


def outlines(view='front'):
    """{id: {hulls: [[[x, y]…]…], c: [x, y, z], box: [[lo], [hi]]}} — bao lồi hình chiếu (mặt trước: x–y; mặt bên: z–y) của từng bộ phận"""
    out = {}
    for pid, o in _parts:
        mw = o.matrix_world
        pts = [mw @ v.co for v in o.data.vertices]
        three = [(p.x, p.z, -p.y) for p in pts]
        if not three:
            continue
        xs = [p[0] for p in three]
        sides = [three]
        if view == 'front' and min(abs(x) for x in xs) > 0.015 and min(xs) < 0 < max(xs):
            sides = [[p for p in three if p[0] < 0], [p for p in three if p[0] > 0]]
        hulls = []
        for side in sides:
            pr = [(round(p[0], 3), round(p[1], 3)) for p in side] if view == 'front' else [(round(p[2], 3), round(p[1], 3)) for p in side]
            h = _hull(pr)
            # bớt điểm: bỏ điểm quá sát điểm trước
            keep = []
            for q in h:
                if not keep or math.hypot(q[0] - keep[-1][0], q[1] - keep[-1][1]) > 0.03:
                    keep.append(q)
            hulls.append([[q[0], q[1]] for q in keep])
        lo = [min(p[i] for p in three) for i in range(3)]
        hi = [max(p[i] for p in three) for i in range(3)]
        out[pid] = {'hulls': hulls, 'c': [round((lo[i] + hi[i]) / 2, 3) for i in range(3)], 'box': [[round(v, 3) for v in lo], [round(v, 3) for v in hi]]}
    return out


def write_outlines(name, view='front'):
    os.makedirs(DATA_DIR, exist_ok=True)
    path = os.path.join(DATA_DIR, name + '.json')
    with open(path, 'w', encoding='utf-8') as f:
        json.dump(outlines(view), f, ensure_ascii=False, separators=(',', ':'))
    print('OUTLINE', path, len(_parts), 'parts')


def stats():
    tot = 0
    for pid, o in _parts:
        n = sum(len(p.vertices) - 2 for p in o.data.polygons)
        tot += n
        print('  %-22s %6d tris' % (pid, n))
    print('TOTAL', tot, 'tris,', len(_parts), 'parts')


def render(path, cam_at, look_at, lens=50, bg='#EEEAE0', res=(900, 1200)):
    """ảnh xem thử (Cycles) trên nền sáng như bảng; không nằm trong GLB"""
    sc = bpy.context.scene
    cam = bpy.data.objects.new('Cam', bpy.data.cameras.new('Cam'))
    sc.collection.objects.link(cam)
    cam.location = T(*cam_at)
    look = bpy.data.objects.new('Look', None)
    look.location = T(*look_at)
    sc.collection.objects.link(look)
    cam.constraints.new('TRACK_TO').target = look
    cam.data.lens = lens
    sc.camera = cam
    for loc, e, size in ((T(-6, 9, 8), 1500, 6), (T(7, 6, 6), 900, 5), (T(0, 5, -8), 500, 6)):
        l = bpy.data.objects.new('L', bpy.data.lights.new('L', 'AREA'))
        l.data.energy = e
        l.data.size = size
        l.location = loc
        sc.collection.objects.link(l)
        l.constraints.new('TRACK_TO').target = look
    w = bpy.data.worlds.new('W')
    w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = (*hexc(bg), 1)
    w.node_tree.nodes['Background'].inputs[1].default_value = 0.6
    sc.world = w
    sc.render.engine = 'CYCLES'
    sc.cycles.samples = 24
    sc.cycles.use_denoising = False
    sc.render.resolution_x, sc.render.resolution_y = res
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)
    for o in (cam, look):
        bpy.data.objects.remove(o, do_unlink=True)
    for o in [o for o in bpy.data.objects if o.type == 'LIGHT']:
        bpy.data.objects.remove(o, do_unlink=True)
    print('RENDER', path)


def keep(prefix, pid, o):
    """đăng kí một lưới CÓ SẴN (đã có vật liệu, màu đỉnh riêng) làm bộ phận `<prefix>_<pid>`"""
    o.name = '%s_%s' % (prefix, pid)
    o.data.name = o.name
    origin(o)
    _parts.append((pid, o))
    return o


def remap(o, fn):
    """đổi chỗ từng đỉnh: fn(p three.js) → p three.js mới (xoay / co giãn một cơ quan có sẵn về đúng chỗ trong cơ thể đứng)"""
    bpy.ops.object.select_all(action='DESELECT')
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    for v in o.data.vertices:
        x, y, z = fn((v.co.x, v.co.z, -v.co.y))
        v.co = (x, -z, y)
    o.data.update()
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.to_mesh(o.data)
    bm.free()
    return o
