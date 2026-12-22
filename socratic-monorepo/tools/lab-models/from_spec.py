"""
Dựng mô hình 3D từ CÔNG THỨC DỰNG (dữ liệu JSON, phần `build` của một UserModelSpec) bằng đúng bộ `kit.py` của các mô hình làm tay.
Công thức không chứa mã: chỉ tên phép dựng, tên vật liệu trong bảng và số. `validate()` là ranh giới tin cậy, chạy trước khi đụng tới Blender.

Chạy:
  blender -b -Y --python tools/lab-models/from_spec.py -- <thư mục ra> <ảnh xem thử.png> <spec.json>
Ra <thư mục ra>/<id>.glb. Toạ độ trong công thức là toạ độ three.js (y hướng lên); kích thước `size` cũng theo (x, y, z) đó.
"""
import json
import math
import re
import sys

NAME = re.compile(r'^[A-Za-z][A-Za-z0-9]{0,31}$')
ID = re.compile(r'^[a-z0-9][a-z0-9-]{0,47}$')
# vật liệu: tên trong công thức -> biến của kit.py ('liquid' khai báo ở dưới, kit chưa có)
MATERIALS = {k: k.upper() for k in ('wood', 'panel', 'bakelite', 'cream', 'ink', 'red', 'blue', 'orange', 'chrome', 'steel', 'iron', 'brass',
                                    'copper', 'alu', 'case', 'glass', 'rubber', 'paper', 'white')}
MATERIALS['liquid'] = None
MAX_PIECES = 800
MAX_TRIANGLES = 150_000
LIMIT = 20.0


def _num(v, lo=-LIMIT, hi=LIMIT):
    return isinstance(v, (int, float)) and not isinstance(v, bool) and math.isfinite(v) and lo <= v <= hi


def _vec(v, lo=-LIMIT, hi=LIMIT, n=3):
    return isinstance(v, list) and len(v) == n and all(_num(x, lo, hi) for x in v)


# phép dựng -> {trường bắt buộc: kiểm}
OPS = {
    'box': {'size': lambda v: _vec(v, 0.001)},
    'cyl': {'r': lambda v: _num(v, 0.001), 'h': lambda v: _num(v, 0.001)},
    'ball': {'r': lambda v: _num(v, 0.001)},
    'lathe': {'profile': lambda v: isinstance(v, list) and 2 <= len(v) <= 64 and all(_vec(p, n=2) and p[0] >= 0 for p in v)},
    'tube': {'pts': lambda v: isinstance(v, list) and 2 <= len(v) <= 64 and all(_vec(p) for p in v), 'r': lambda v: _num(v, 0.001, 2)},
    'torus': {'R': lambda v: _num(v, 0.001), 'r': lambda v: _num(v, 0.001, 2)},
    'text': {'body': lambda v: isinstance(v, str) and 0 < len(v) <= 24, 'size': lambda v: _num(v, 0.01, 2)},
}


def validate(spec):
    """Danh sách lỗi của công thức (rỗng = dựng được)."""
    if not isinstance(spec, dict) or not isinstance(spec.get('id'), str) or not ID.match(spec['id']):
        return ['id không hợp lệ']
    asm = (spec.get('build') or {}).get('assemblies')
    if not isinstance(asm, list) or not 1 <= len(asm) <= 40:
        return ['build.assemblies phải có 1–40 cụm']
    errors, names, pieces = [], set(), 0
    for a in asm:
        name = a.get('name') if isinstance(a, dict) else None
        if not isinstance(name, str) or not NAME.match(name) or name in names:
            errors.append(f'tên cụm không hợp lệ hoặc trùng: {name!r}')
            continue
        names.add(name)
        if not _vec(a.get('origin', [0, 0, 0])):
            errors.append(f'{name}: origin sai')
        ops = a.get('ops')
        if not isinstance(ops, list) or not 1 <= len(ops) <= 200:
            errors.append(f'{name}: ops phải có 1–200 phép')
            continue
        for i, op in enumerate(ops):
            where = f'{name}[{i}]'
            kind = op.get('op') if isinstance(op, dict) else None
            if kind not in OPS:
                errors.append(f'{where}: phép lạ {kind!r}')
                continue
            if op.get('mat') not in MATERIALS:
                errors.append(f'{where}: vật liệu ngoài bảng {op.get("mat")!r}')
            errors += [f'{where}: thiếu hoặc sai "{k}"' for k, ok in OPS[kind].items() if not ok(op.get(k))]
            for k in ('at', 'rot'):
                if k in op and not _vec(op[k], -360, 360):
                    errors.append(f'{where}: "{k}" sai')
            if 'r2' in op and not _num(op['r2'], 0):
                errors.append(f'{where}: r2 sai')
            if 'bevel' in op and not _num(op['bevel'], 0, 0.1):
                errors.append(f'{where}: bevel sai')
            n = 1
            rep = op.get('repeat')
            if rep is not None:
                if not (isinstance(rep, dict) and isinstance(rep.get('n'), int) and 2 <= rep['n'] <= 100 and (_vec(rep.get('step')) or rep.get('around') in ('x', 'y', 'z'))):
                    errors.append(f'{where}: repeat sai')
                else:
                    n = rep['n']
            pieces += n
    if pieces > MAX_PIECES:
        errors.append(f'quá nhiều chi tiết ({pieces} > {MAX_PIECES})')
    return errors


def floating(boxes, tol=0.03):
    """Tên các cụm có chi tiết không chạm (trực tiếp hay gián tiếp) xuống sàn. `boxes` = [(tên, min, max)], trục thứ ba hướng lên."""
    reached = [i for i, (_, lo, _hi) in enumerate(boxes) if lo[2] <= 0.06]
    seen = set(reached)
    while reached:
        _, lo, hi = boxes[reached.pop()]
        for j, (_, lo2, hi2) in enumerate(boxes):
            if j not in seen and all(lo2[k] <= hi[k] + tol and hi2[k] >= lo[k] - tol for k in range(3)):
                seen.add(j)
                reached.append(j)
    return sorted({n for i, (n, _, _) in enumerate(boxes) if i not in seen})


def build(spec, out_dir):
    import bpy
    import kit
    from mathutils import Matrix, Vector

    liquid = kit.mat('liquid', kit.hexc('#2F8FE0'), rough=0.15, alpha=0.62)
    mats = {name: liquid if var is None else getattr(kit, var) for name, var in MATERIALS.items()}
    T = kit.T
    # trục three.js -> trục Blender
    AXIS = {'x': Vector((1, 0, 0)), 'y': Vector((0, 0, 1)), 'z': Vector((0, -1, 0))}

    def make(op, name):
        kind, m = op['op'], mats[op['mat']]
        at = T(*op.get('at', [0, 0, 0]))
        r = op.get('rot', [0, 0, 0])
        rot = (math.radians(r[0]), math.radians(-r[2]), math.radians(r[1]))
        if kind == 'box':
            x, y, z = op['size']
            bevel = op.get('bevel', min(0.012, 0.3 * min(x, y, z)))
            return kit.box(name, (x, z, y), at, m, bevel=bevel, rot=rot)
        if kind == 'cyl':
            return kit.cyl(name, op['r'], op['h'], at, m, bevel=op.get('bevel', min(0.006, 0.3 * min(op['r'], op['h']))), rot=rot, r2=op.get('r2'), seg=48)
        if kind == 'ball':
            return kit.ball(name, op['r'], at, m)
        if kind == 'lathe':
            return kit.lathe(name, [tuple(p) for p in op['profile']], at, m, rot=rot)
        if kind == 'tube':
            return kit.tube(name, [T(*p) for p in op['pts']], op['r'], m, smooth=op.get('smooth', False))
        if kind == 'torus':
            # xuyến nằm ngang (trục y của three.js) khi rot = 0
            bpy.ops.mesh.primitive_torus_add(major_radius=op['R'], minor_radius=op['r'], major_segments=64, minor_segments=14, location=at, rotation=rot)
            return kit.finish(bpy.context.object, m)
        # chữ: mặc định đứng thẳng, quay mặt về phía người xem (+z của three.js)
        return kit.text(name, op['body'], op['size'], at, m, rot=(math.radians(90) + rot[0], rot[1], rot[2]))

    stats, boxes = {}, []
    for a in spec['build']['assemblies']:
        objs = []
        origin = Vector(T(*a.get('origin', [0, 0, 0])))
        for i, op in enumerate(a['ops']):
            rep = op.get('repeat') or {'n': 1, 'step': [0, 0, 0]}
            for j in range(rep['n']):
                o = make(op, f'{a["name"]}_{i}_{j}')
                bpy.context.view_layer.update()
                if 'around' in rep:
                    move = Matrix.Rotation(2 * math.pi * j / rep['n'], 4, AXIS[rep['around']])
                else:
                    move = Matrix.Translation(Vector(T(*rep['step'])) * j)
                # toạ độ công thức là tương đối so với gốc cụm
                o.matrix_world = Matrix.Translation(origin) @ move @ o.matrix_world
                bpy.context.view_layer.update()
                objs.append(o)
                corners = [o.matrix_world @ Vector(c) for c in o.bound_box]
                boxes.append((a['name'], [min(c[k] for c in corners) for k in range(3)], [max(c[k] for c in corners) for k in range(3)]))
        o = kit.join(a['name'], objs) if len(objs) > 1 else objs[0]
        if len(objs) == 1:
            bpy.context.view_layer.objects.active = o
            # một chi tiết duy nhất có thể là ống / chữ (đường cong): đổi sang lưới, áp luôn modifier
            bpy.ops.object.select_all(action='DESELECT')
            o.select_set(True)
            bpy.ops.object.convert(target='MESH')
            o = bpy.context.view_layer.objects.active
            o.name = a['name']
        # nướng phép biến đổi vào lưới rồi đặt gốc nút đúng chỗ: cảnh co giãn / dời quanh gốc này
        o.data.transform(Matrix.Translation(-origin) @ o.matrix_world)
        o.matrix_world = Matrix.Translation(origin)
        o.data.calc_loop_triangles()
        stats[a['name']] = {'triangles': len(o.data.loop_triangles), 'materials': len(o.data.materials)}

    total = sum(s['triangles'] for s in stats.values())
    lo = [min(b[1][k] for b in boxes) for k in range(3)]
    hi = [max(b[2][k] for b in boxes) for k in range(3)]
    # khung bao theo toạ độ three.js (x, y lên, z) để đặt máy quay
    frame = {'min': [lo[0], lo[2], -hi[1]], 'max': [hi[0], hi[2], -lo[1]]}
    print('STATS', json.dumps({'triangles': total, 'nodes': stats, 'floating': floating(boxes), 'frame': frame}))
    if total > MAX_TRIANGLES:
        raise SystemExit(f'quá {MAX_TRIANGLES} tam giác: {total}')
    kit.export_glb(spec['id'] + '.glb')


def main():
    import os
    argv = sys.argv[sys.argv.index('--') + 1:]
    with open(argv[2], encoding='utf-8') as f:
        spec = json.load(f)
    errors = validate(spec)
    if errors:
        print('\n'.join(errors))
        sys.exit(1)
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    build(spec, argv[0])
    import kit
    cam = spec['build'].get('camera') or {'at': [3.2, 3.2, 6.4], 'look': [0, 1.0, 0]}
    kit.preview(cam['at'], cam['look'], lens=40)


if __name__ == '__main__':
    try:
        main()
    except SystemExit:
        raise
    except BaseException:
        import traceback
        traceback.print_exc()
        sys.exit(1)  # Blender mặc định thoát 0 cả khi kịch bản lỗi
