"""
Dựng mô hình 3D từ CÔNG THỨC DỰNG (dữ liệu JSON, phần `build` của một UserModelSpec) bằng đúng bộ `kit.py` của các mô hình làm tay.
Công thức không chứa mã: chỉ tên phép dựng, tên vật liệu trong bảng và số. `validate()` là ranh giới tin cậy, chạy trước khi đụng tới Blender.

Chạy:
  blender -b --factory-startup --python tools/lab-models/from_spec.py -- <thư mục ra> <ảnh bốn góc.png> <spec.json>
Ra <thư mục ra>/<id>.glb và một ảnh ghép bốn góc nhìn (trước, phải, trên, chéo) ở tư thế ban đầu (`pose` do cổng máy tính, có thể không có). Toạ độ trong công thức là toạ độ three.js (y hướng lên); kích thước `size` cũng theo (x, y, z) đó.
"""
import json
import math
import re
import struct
import sys
from pathlib import Path

NAME = re.compile(r'^[A-Za-z][A-Za-z0-9]{0,31}$')
ID = re.compile(r'^[a-z0-9][a-z0-9-]{0,47}$')
# vật liệu: tên trong công thức -> biến của kit.py ('liquid' khai báo ở dưới, kit chưa có)
MATERIALS = {k: k.upper() for k in ('wood', 'panel', 'bakelite', 'cream', 'ink', 'red', 'blue', 'orange', 'chrome', 'steel', 'iron', 'brass',
                                    'copper', 'alu', 'case', 'glass', 'rubber', 'paper', 'white')}
MATERIALS['liquid'] = None
MAX_PIECES = 800
MAX_TRIANGLES = 150_000
LIMIT = 20.0

# Linh kiện đã dựng tay trong các GLB của bảng (đều từ kit.py) mà công thức được mượn lại: tệp -> {tên nút: là gì}
LIBRARY = Path(__file__).resolve().parents[2] / 'apps/teacher-board/public/models'
PARTS = {
    'board-parts': {'LeverFrame': 'giá đỡ đòn bẩy có trục', 'LeverBar': 'thanh đòn bẩy có vạch', 'Weight': 'quả nặng trụ ghi kg, có móc dài', 'TankGlass': 'bể kính lớn',
                    'TankFrame': 'khung bể kính', 'GaugeBody': 'mặt áp kế tròn (chưa có kim)', 'CellBeaker': 'cốc điện phân lớn', 'Electrode': 'thanh điện cực'},
    'board-parts2': {'Track': 'đường ray thẳng có thước', 'Cart': 'xe lăn trên ray', 'SpringStand': 'giá treo cao có thước', 'Mass': 'quả nặng trụ ghi kg, có móc',
                     'Block': 'quả cân hình hộp ghi kg, có quai', 'RampBase': 'đế phẳng dài', 'AtwoodStand': 'giá ròng rọc cao', 'Pulley': 'ròng rọc', 'VacuumTube': 'ống chân không đứng',
                     'Battery': 'bộ pin', 'ResistorA': 'điện trở lớn', 'MeterBody': 'đồng hồ đo điện (chưa có kim)', 'Protractor': 'thước đo góc đứng'},
    'board-parts3': {'TubeRack': 'giá ống nghiệm', 'TestTube': 'ống nghiệm lớn', 'DropperBottle': 'lọ nhỏ giọt', 'Bunsen': 'đèn khí Bunsen có ống dẫn', 'Dish': 'đĩa thủy tinh có bột trắng',
                     'GBeaker': 'cốc thủy tinh lớn', 'SaltBridge': 'cầu muối', 'Plate': 'tấm kim loại đứng', 'GalvMeter': 'điện kế (chưa có kim)'},
    'chem-parts': {'Beaker': 'cốc thủy tinh có mỏ', 'Erlenmeyer': 'bình tam giác', 'Lamp': 'đèn cồn', 'RetortStand': 'giá sắt có kẹp', 'GasJar': 'lọ trụ miệng loe thu khí', 'WashBottle': 'bình rửa khí nút đen có hai ống',
                   'Trough': 'chậu thủy tinh', 'Generator': 'bình tam giác có phễu và ống dẫn khí', 'Tripod': 'kiềng ba chân', 'Thermo': 'nhiệt kế', 'Stopcock': 'khóa vòi xanh', 'Burette': 'burette'},
    'reaction-parts': {'Flask': 'bình cầu có nút trên vòng kê', 'Dropper': 'ống nhỏ giọt', 'Supply': 'nguồn điện một chiều', 'Jar': 'lọ trụ thủy tinh miệng loe'},
    'phys-parts': {'AirTrack': 'đệm khí dài', 'Glider': 'con trượt trên đệm khí, chở khối đen', 'Magnet': 'nam châm trụ nửa đỏ nửa xanh', 'LampHouse': 'đèn rọi trên chân đứng', 'PhotoGate': 'cổng quang có màn số', 'Spring': 'lò xo nằm ngang'},
    'eng-parts': {'Wheel': 'bánh xe có lốp', 'Flywheel': 'bánh đà', 'HandPump': 'bơm tay', 'GasBottle': 'bình khí nén', 'Gauge': 'đồng hồ áp suất nhỏ', 'LockLever': 'cần gạt núm đỏ', 'ValveWheel': 'tay van đỏ nằm ngang'},
    'machines-parts': {'EnginePiston': 'pít-tông động cơ', 'EngineConRod': 'thanh truyền', 'EngineCrankshaft': 'trục khuỷu', 'MotorStator': 'vỏ động cơ điện', 'MotorPulley': 'puli có đai đỏ', 'MotorRotor': 'rôto', 'EngineSparkPlug': 'bugi'},
    'sims-parts': {'BotWheel': 'bánh xe nhỏ', 'AlphaSource': 'hộp chì có ống phóng bằng đồng'},
    'sims2-parts': {'LaserHead': 'đầu laser', 'PhotoDetector': 'cảm biến ánh sáng', 'SlitPlate': 'màn đen có khe'},
    'bench-props': {'Prop_bulb': 'quả bóp cao su có ống', 'Prop_flask': 'bình tam giác nhỏ có nút và nước', 'Prop_coil': 'cuộn dây trên đế', 'Prop_spring': 'lò xo đứng trên đế', 'Prop_ruler': 'thước thẳng', 'Prop_balance': 'cân điện tử',
                    'Prop_weight': 'quả cân dẹt bằng đồng', 'Prop_switch': 'công tắc trên đế', 'Prop_watch': 'đồng hồ bấm giây', 'Prop_pot': 'chậu cây'},
}


def glb_nodes(path):
    """{tên nút: kích thước (x, y, z)} của một GLB, đọc thẳng phần JSON (không cần giải nén hình học)."""
    data = Path(path).read_bytes()
    doc = json.loads(data[20:20 + struct.unpack('<I', data[12:16])[0]])
    out = {}
    for n in doc.get('nodes', []):
        if 'mesh' not in n:
            continue
        acc = [doc['accessors'][p['attributes']['POSITION']] for p in doc['meshes'][n['mesh']]['primitives']]
        lo = [min(a['min'][k] for a in acc) for k in range(3)]
        hi = [max(a['max'][k] for a in acc) for k in range(3)]
        x, y, z, w = n.get('rotation', [0, 0, 0, 1])
        sc = n.get('scale', [1, 1, 1])
        rot = [[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
               [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]]
        # bề rộng khung bao sau khi quay = tổng trị tuyệt đối từng cột
        out[n['name']] = [round(sum(abs(rot[i][k]) * (hi[k] - lo[k]) * abs(sc[k]) for k in range(3)), 2) for i in range(3)]
    return out


def catalogue():
    """Danh mục linh kiện cho agent: `tệp/tên (rộng × cao × sâu) là gì`."""
    lines = []
    for file, parts in PARTS.items():
        size = glb_nodes(LIBRARY / f'{file}.glb')
        lines += [f"{file}/{name} ({' × '.join(map(str, size[name]))}): {what}" for name, what in parts.items() if name in size]
    return lines


def _part(v):
    file, _, name = v.partition('/') if isinstance(v, str) else ('', '', '')
    return name in PARTS.get(file, {})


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
    # linh kiện có sẵn (PARTS): giữ vật liệu của nó nên không cần "mat"; `at` = tâm ĐÁY của linh kiện, `scale` phóng đều (mặc định 1)
    'part': {'part': _part},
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
            if kind != 'part' and op.get('mat') not in MATERIALS:
                errors.append(f'{where}: vật liệu ngoài bảng {op.get("mat")!r}; có: {", ".join(sorted(MATERIALS))}')
            errors += [f'{where}: {kind} cần "{k}", đang là {str(op.get(k))[:60]}' for k, ok in OPS[kind].items() if not ok(op.get(k))]
            for k in ('at', 'rot'):
                if k in op and not _vec(op[k], -360, 360):
                    errors.append(f'{where}: "{k}" phải là 3 số [x, y, z] (độ nếu là rot), không phải biểu thức; đang là {str(op[k])[:60]}')
            if 'scale' in op and not (kind == 'part' and _num(op['scale'], 0.05, 5)):
                errors.append(f'{where}: scale sai (chỉ dùng cho part, 0.05–5)')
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
    """Các chi tiết không chạm (trực tiếp hay gián tiếp) xuống sàn, lọc từ `boxes`. `boxes` = [(tên, min, max)], trục thứ ba hướng lên."""
    reached = [i for i, (_, lo, _hi) in enumerate(boxes) if lo[2] <= 0.06]
    seen = set(reached)
    while reached:
        _, lo, hi = boxes[reached.pop()]
        for j, (_, lo2, hi2) in enumerate(boxes):
            if j not in seen and all(lo2[k] <= hi[k] + tol and hi2[k] >= lo[k] - tol for k in range(3)):
                seen.add(j)
                reached.append(j)
    return [b for i, b in enumerate(boxes) if i not in seen]


def where(boxes):
    """{tên cụm: [min, max]} theo toạ độ three.js (x, y lên, z), để báo lỗi nói được chi tiết đang nằm ở đâu."""
    out = {}
    for n in sorted({b[0] for b in boxes}):
        lo = [min(b[1][k] for b in boxes if b[0] == n) for k in range(3)]
        hi = [max(b[2][k] for b in boxes if b[0] == n) for k in range(3)]
        out[n] = [[round(v, 2) for v in (lo[0], lo[2], -hi[1])], [round(v, 2) for v in (hi[0], hi[2], -lo[1])]]
    return out


def nudge(boxes, lost):
    """{tên cụm: [dx, dy, dz]} theo toạ độ three.js: đoạn dời ngắn nhất để chi tiết lơ lửng chạm vật đã đứng vững."""
    out = {}
    for n in sorted({b[0] for b in lost}):
        moves = [[g[2][k] - b[1][k] if b[1][k] > g[2][k] else g[1][k] - b[2][k] if b[2][k] < g[1][k] else 0 for k in range(3)]
                 for b in lost if b[0] == n for g in boxes if g not in lost]
        if moves:
            m = min(moves, key=lambda v: math.hypot(*v))
            out[n] = [round(m[0], 2), round(m[2], 2), round(-m[1], 2)]
    return out


def off_model(boxes, points, tol=0.3):
    """Thứ tự các vật cầm (toạ độ three.js) không nằm trên hay sát chi tiết nào: kéo ở đó là kéo vào khoảng không."""
    def gap(p, lo, hi):
        q = (p[0], -p[2], p[1])
        return math.dist(q, [min(max(q[k], lo[k]), hi[k]) for k in range(3)])
    return [i for i, p in enumerate(points) if min(gap(p, lo, hi) for _, lo, hi in boxes) > tol]


def build(spec, out_dir):
    import bpy
    import kit
    from mathutils import Matrix, Vector

    liquid = kit.mat('liquid', kit.hexc('#2F8FE0'), rough=0.15, alpha=0.62)
    mats = {name: liquid if var is None else getattr(kit, var) for name, var in MATERIALS.items()}
    T = kit.T
    # trục three.js -> trục Blender
    AXIS = {'x': Vector((1, 0, 0)), 'y': Vector((0, 0, 1)), 'z': Vector((0, -1, 0))}

    library = {}

    def borrow(key):
        """linh kiện trong kho, đã nướng phép biến đổi và đặt gốc ở tâm đáy; mỗi tệp chỉ nhập một lần"""
        file, name = key.split('/')
        if file not in library:
            had = set(bpy.data.objects)
            bpy.ops.import_scene.gltf(filepath=str(LIBRARY / f'{file}.glb'))
            new = [o for o in bpy.data.objects if o not in had]
            bpy.context.view_layer.update()
            library[file] = {o.name.split('.')[0]: o for o in new if o.type == 'MESH'}
            for o in new:
                # tránh trùng tên với cụm của công thức (Blender sẽ thêm .001 vào cụm, cảnh không tìm thấy nút)
                o.name = f'LIB_{file}_{o.name}'
                o.hide_render = True
        src = library[file][name]
        o = src.copy()
        o.data = src.data.copy()
        o.parent = None
        o.hide_render = False
        bpy.context.scene.collection.objects.link(o)
        o.data.transform(src.matrix_world)
        c = [v.co for v in o.data.vertices]
        lo, hi = [min(q[k] for q in c) for k in range(3)], [max(q[k] for q in c) for k in range(3)]
        o.data.transform(Matrix.Translation((-(lo[0] + hi[0]) / 2, -(lo[1] + hi[1]) / 2, -lo[2])))
        o.matrix_world = Matrix.Identity(4)
        return o

    def make(op, name):
        kind, m = op['op'], mats.get(op.get('mat'))
        at = T(*op.get('at', [0, 0, 0]))
        r = op.get('rot', [0, 0, 0])
        rot = (math.radians(r[0]), math.radians(-r[2]), math.radians(r[1]))
        if kind == 'part':
            o = borrow(op['part'])
            o.name = name
            o.location, o.rotation_euler, o.scale = at, rot, [op.get('scale', 1)] * 3
            return o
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

    pose = (spec.get('pose') or {}).get('nodes') or {}
    stats, boxes, used, placed = {}, [], set(), []
    for a in spec['build']['assemblies']:
        objs = []
        origin = Vector(T(*a.get('origin', [0, 0, 0])))
        # tư thế lúc mở mô hình (bind của cảnh): khung bao, lơ lửng và ảnh chụp đều xét ở tư thế này
        q = pose.get(a['name'], {})
        sx, sy, sz = q.get('scale') or (1, 1, 1)
        rx, ry, rz = q.get('rotation') or (0, 0, 0)  # trục của three.js, cùng thứ tự XYZ
        posed = (Matrix.Translation(Vector(T(*q['position'])) if q.get('position') else origin)
                 @ Matrix.Rotation(rx, 4, 'X') @ Matrix.Rotation(ry, 4, 'Z') @ Matrix.Rotation(-rz, 4, 'Y') @ Matrix.Diagonal((sx, sz, sy, 1)))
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
                to = posed @ Matrix.Translation(-origin) @ o.matrix_world
                corners = [to @ Vector(c) for c in o.bound_box]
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
        used |= {m.name.split('.')[0] for m in o.data.materials if m}
        placed.append((o, posed))

    for parts in library.values():
        for o in parts.values():
            bpy.data.objects.remove(o)
    total = sum(s['triangles'] for s in stats.values())
    lo = [min(b[1][k] for b in boxes) for k in range(3)]
    hi = [max(b[2][k] for b in boxes) for k in range(3)]
    # khung bao theo toạ độ three.js (x, y lên, z) để đặt máy quay
    frame = {'min': [lo[0], lo[2], -hi[1]], 'max': [hi[0], hi[2], -lo[1]]}
    print('STATS', json.dumps({'triangles': total, 'nodes': stats, 'materials': len(used), 'floating': where(floating(boxes)), 'nudge': nudge(boxes, floating(boxes)), 'frame': frame,
                               'off_grips': off_model(boxes, (spec.get('pose') or {}).get('grips') or [])}))
    if total > MAX_TRIANGLES:
        raise SystemExit(f'quá {MAX_TRIANGLES} tam giác: {total}')
    kit.export_glb(spec['id'] + '.glb')
    for o, m in placed:
        o.matrix_world = m
    return frame


def sheet(frame, handles, path):
    """Ghép bốn góc nhìn vào một ảnh để người và AI soi: trước, phải, trên, chéo. Chấm cam = chỗ của vật cầm. Gọi SAU khi xuất GLB."""
    import bpy
    import kit
    import numpy as np
    from mathutils import Vector

    W, H = 720, 540
    lo, hi = frame['min'], frame['max']
    mid = [(a + b) / 2 for a, b in zip(lo, hi)]
    size = [max(b - a, 0.4) for a, b in zip(lo, hi)]
    glow = kit.mat('handle', kit.hexc('#FF7A1A'), emit=3.0)
    for at in handles:
        kit.ball('Handle', 0.09, kit.T(*at), glow)
    kit.box('Table', (60, 60, 0.1), kit.T(0, min(0, lo[1]) - 0.06, 0), kit.mat('table', kit.hexc('#D9D4C8'), rough=0.9), bevel=0)
    sc = bpy.context.scene
    world = bpy.data.worlds.new('W')
    world.use_nodes = True
    world.node_tree.nodes['Background'].inputs[0].default_value = (*kit.hexc('#EDEAE2'), 1)
    world.node_tree.nodes['Background'].inputs[1].default_value = 0.7
    sc.world = world
    look = kit.empty('Look', kit.T(*mid))
    for loc, e in (((-4, 7, 5), 420), ((5, 5, 4), 200)):
        lamp = bpy.data.objects.new('L', bpy.data.lights.new('L', 'AREA'))
        lamp.data.energy, lamp.data.size = e, 5
        lamp.location = kit.T(*loc)
        lamp.constraints.new('TRACK_TO').target = look
        sc.collection.objects.link(lamp)
    cam = bpy.data.objects.new('Cam', bpy.data.cameras.new('Cam'))
    sc.collection.objects.link(cam)
    cam.data.lens = 50
    sc.camera = cam
    sc.render.engine = 'BLENDER_EEVEE_NEXT'
    sc.view_settings.view_transform = 'Standard'
    sc.render.resolution_x, sc.render.resolution_y = W, H
    tiles = []
    for d in ((0, 0.05, 1), (1, 0.05, 0), (0, 1, 0.02), (0.6, 0.45, 1)):
        way = Vector(kit.T(*d)).normalized()
        # đủ xa để thấy trọn khung bao ở đúng góc này (ống kính 50 mm: nửa bề ngang = 0,36 × khoảng cách)
        wide, tall, deep = ((size[2], size[1], size[0]) if d[0] == 1 else (size[0], size[2], size[1]) if d[1] == 1 else
                            size if d[0] == 0 else ((size[0] + size[2]) * 0.85, size[1] + size[2] * 0.4, max(size)))
        cam.location = Vector(kit.T(*mid)) + way * (max(wide, tall * W / H) / 0.72 * 1.12 + deep / 2)
        cam.rotation_euler = way.to_track_quat('Z', 'Y').to_euler()
        sc.render.filepath = path
        bpy.ops.render.render(write_still=True)
        img = bpy.data.images.load(path)
        px = np.empty(W * H * 4, dtype=np.float32)
        img.pixels.foreach_get(px)
        tiles.append(px.reshape(H, W, 4))
        bpy.data.images.remove(img)
    # điểm ảnh của Blender tính từ dưới lên: hàng dưới trước
    both = np.concatenate([np.concatenate(tiles[2:], 1), np.concatenate(tiles[:2], 1)], 0)
    out = bpy.data.images.new('sheet', W * 2, H * 2)
    out.pixels.foreach_set(both.ravel())
    out.filepath_raw = path
    out.file_format = 'PNG'
    out.save()
    print('PREVIEW', path)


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
    frame = build(spec, argv[0])
    sheet(frame, (spec.get('pose') or {}).get('grips') or [], argv[1])


if __name__ == '__main__':
    try:
        main()
    except SystemExit:
        raise
    except BaseException:
        import traceback
        traceback.print_exc()
        sys.exit(1)  # Blender mặc định thoát 0 cả khi kịch bản lỗi
