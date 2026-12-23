"""
Dụng cụ hóa học dùng chung của /lab (engines/families/HandsChem3D.tsx và các bài hóa): ống nghiệm, cốc thủy tinh, giá gỗ,
chai hóa chất, đèn cồn, thùng thải. Mỗi dụng cụ là MỘT lưới mang tên cố định, gốc toạ độ ở tâm đáy.
Vật liệu mang tên để cảnh đổi màu đúng chỗ: `glass` (thủy tinh), `liquid` (chất trong chai), `cap` (nút chai theo nhóm chất),
`alcohol` (cồn trong đèn).

Chạy:
  blender --background --python tools/lab-models/chem_parts.py -- apps/teacher-board/public/models [ảnh xem thử.png]
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *  # noqa: E402,F401,F403

LIQUID = mat('liquid', (0.75, 0.86, 0.95), rough=0.25)
CAP = mat('cap', (0.9, 0.9, 0.9), rough=0.45)
ALCOHOL = mat('alcohol', hexc('#5FA8E8'), rough=0.1, alpha=0.55)
PLASTIC = mat('plastic', hexc('#3A3E7A'), rough=0.5)


def glass(name, outer, t, closed=True, rot=(0, 0, 0), loc=None):
    """thủy tinh CÓ BỀ DÀY: biên dạng ngoài [(bán kính, cao)] từ đáy lên miệng + vách trong lùi vào t, miệng bo tròn.
    closed: đáy kín (điểm đầu ở trục); ống hở hai đầu thì closed=False."""
    y0 = outer[0][1]
    inner = [(max(r - t, 0.0), max(y, y0 + t) if closed else y) for r, y in outer]
    rt, yt = outer[-1]
    prof = list(outer) + [(rt - t / 2, yt + t * 0.45)] + inner[::-1]
    if not closed:
        prof.append(outer[0])
    return lathe(name, prof, loc or T(0, 0, 0), GLASS, rot=rot)


def drill(o, holes, r):
    """khoan lỗ đứng (trục cao) xuyên vật o tại các điểm holes (toạ độ Blender)"""
    for loc in holes:
        bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=1, location=loc, vertices=32)
        c = bpy.context.object
        m = o.modifiers.new('hole', 'BOOLEAN')
        m.object = c
        m.operation = 'DIFFERENCE'
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.modifier_apply(modifier=m.name)
        bpy.data.objects.remove(c)
    return o


def part(name, objs, show):
    o = join(name, objs)
    o.location = T(*show)
    return o


# ---- ống nghiệm (bán kính 0,17, cao 1): đáy bo, miệng loe
part('TestTube', [glass('tube', [(0, 0), (0.1, 0.006), (0.15, 0.03), (0.167, 0.075), (0.17, 0.12), (0.17, 0.955), (0.182, 0.985), (0.19, 1.0)], 0.012)], (-2.6, 0, 0))

# ---- cốc thủy tinh (bán kính 0,55, cao 0,85) có vạch chia và mỏ rót
wall = glass('wall', [(0, 0), (0.5, 0), (0.54, 0.025), (0.55, 0.08), (0.55, 0.79), (0.565, 0.83), (0.59, 0.85)], 0.03)
for v in wall.data.vertices:  # mỏ rót: kéo miệng cốc ra về phía +x
    w = max(0.0, 1 - abs(math.atan2(v.co.y, v.co.x)) / 0.34) * max(0.0, (v.co.z - 0.7) / 0.15)
    v.co.x += 0.1 * w
    v.co.z -= 0.015 * w
beaker = [wall]
for y, n in ((0.2, '50'), (0.44, '100'), (0.68, '150')):
    beaker.append(text('num', n, 0.05, T(math.sin(-0.2) * 0.556, y, math.cos(-0.2) * 0.556), WHITE, rot=(math.radians(90), 0, -0.2)))
for i, y in enumerate((0.2, 0.32, 0.44, 0.56, 0.68)):
    a = -0.5
    for j in range(5 if i % 2 == 0 else 3):  # vạch dài / vạch ngắn uốn theo thành cốc
        b = a + j * 0.045
        beaker.append(box('mark', (0.028, 0.004, 0.008), T(math.sin(b) * 0.553, y, math.cos(b) * 0.553), WHITE, bevel=0, rot=(0, 0, -b)))
beaker.append(text('unit', 'mL', 0.07, T(math.sin(-0.62) * 0.56, 0.74, math.cos(-0.62) * 0.56), WHITE, rot=(math.radians(90), 0, -0.62)))
part('Beaker', beaker, (-1.5, 0, 0))

# ---- giá ống nghiệm bằng gỗ (dài 3,4, sâu 0,7): mặt đế cao 0,1 để ống đứng lên
rack = [box('plank', (3.4, 0.7, 0.1), T(0, 0.05, 0), WOOD, bevel=0.02)]
for sx in (-1, 1):
    rack.append(box('post', (0.09, 0.62, 0.62), T(sx * 1.63, 0.4, 0), WOOD, bevel=0.015))
rack.append(drill(box('top', (3.3, 0.62, 0.05), T(0, 0.64, 0), WOOD, bevel=0), [T(x, 0.64, 0) for x in (-1.2, -0.8, -0.4, 0.0, 0.4, 0.8, 1.2)], 0.21))
for x in (-1.2, -0.4, 0.4, 1.2):  # hõm đỡ đáy ống trên mặt đế
    rack.append(lathe('seat', [(0.2, 0.101), (0.21, 0.106), (0.17, 0.106), (0.16, 0.101)], T(x, 0, 0), PANEL))
for sx in (-1, 1):
    for sz in (-1, 1):
        rack.append(lathe('peg', [(0, 0.012), (0.025, 0.012), (0.03, 0)], T(sx * 1.63, 0.71, sz * 0.27), BRASS))
part('Rack', rack, (0.6, 0, -1.6))

# ---- chai hóa chất: thân thủy tinh, chất bên trong, nhãn giấy, nút mài
part('Bottle', [
    glass('body', [(0, 0), (0.135, 0), (0.15, 0.015), (0.15, 0.33), (0.143, 0.375), (0.115, 0.42), (0.076, 0.45), (0.068, 0.47), (0.068, 0.53), (0.086, 0.545), (0.086, 0.562)], 0.012),
    lathe('content', [(0, 0.016), (0.134, 0.02), (0.134, 0.3), (0, 0.3)], T(0, 0, 0), LIQUID),
    lathe('label', [(0.1515, 0.1), (0.1515, 0.27)], T(0, 0, 0), CREAM),
    lathe('stopper', [(0, 0.69), (0.072, 0.69), (0.086, 0.678), (0.086, 0.652), (0.072, 0.638), (0.036, 0.622), (0.036, 0.6), (0.052, 0.578), (0.054, 0.5), (0, 0.5)], T(0, 0, 0), CAP),
], (-0.4, 0, 0))

# ---- đèn cồn: bầu thủy tinh, cồn, cổ đồng, bấc
part('Lamp', [
    glass('font', [(0, 0), (0.2, 0), (0.28, 0.045), (0.3, 0.13), (0.25, 0.25), (0.11, 0.32), (0.085, 0.345)], 0.015),
    lathe('holder', [(0.03, 0.34), (0.11, 0.34), (0.115, 0.355), (0.1, 0.365)], T(0, 0, 0), WHITE),
    lathe('spirit', [(0, 0.02), (0.255, 0.055), (0.275, 0.13), (0.25, 0.2), (0, 0.2)], T(0, 0, 0), ALCOHOL),
    cyl('collar', 0.095, 0.07, T(0, 0.375, 0), BRASS),
    cyl('wick', 0.028, 0.1, T(0, 0.45, 0), CREAM, bevel=0),
], (0.5, 0, 0))

# ---- thùng thải
part('Bin', [lathe('bucket', [(0, 0), (0.36, 0), (0.4, 0.03), (0.46, 0.5), (0.49, 0.52), (0.49, 0.56), (0.44, 0.56), (0.4, 0.06), (0, 0.06)], T(0, 0, 0), PLASTIC)], (1.6, 0, 0))

# ================================================================== dụng cụ cho các bài hóa có thao tác (chuẩn độ, NO₂, clo, kim loại kiềm)
XAXIS = (0, math.radians(90), 0)
ZAXIS = (math.radians(90), 0, 0)
CORK = mat('cork', hexc('#B98A55'), rough=0.95)
STEEL_C = mat('steelc', (0.55, 0.57, 0.6), metallic=1, rough=0.35)

# ---- bình tam giác: đáy r 0,5, cao 0,95
erl = [glass('wall', [(0, 0), (0.45, 0), (0.49, 0.015), (0.5, 0.05), (0.5, 0.08), (0.19, 0.7), (0.16, 0.76), (0.155, 0.9), (0.17, 0.93), (0.185, 0.95)], 0.018)]
for i, y in enumerate((0.2, 0.32, 0.44)):  # vạch chia trên thành nghiêng (bán kính giảm dần theo chiều cao)
    rr = 0.5 - (y - 0.08) * 0.5 + 0.004
    for j in range(4 if i % 2 == 0 else 2):
        b = -0.5 + j * 0.05
        erl.append(box('mark', (0.026, 0.004, 0.008), T(math.sin(b) * rr, y, math.cos(b) * rr), WHITE, bevel=0, rot=(0, 0, -b)))
part('Erlenmeyer', erl, (-2.6, 0, 1.4))

# ---- buret: gốc ở đầu vòi; thân chia vạch từ y = 0,5 tới 2,4; khóa ở y = 0,36
bur = [glass('tip', [(0.02, 0), (0.035, 0.22), (0.035, 0.3)], 0.008, closed=False), glass('body', [(0.035, 0.42), (0.085, 0.5), (0.085, 2.4), (0.1, 2.45)], 0.012, closed=False), cyl('cockBody', 0.055, 0.2, T(0, 0.36, 0), GLASS, rot=ZAXIS, bevel=0.004), cyl('cockNut', 0.04, 0.03, T(0, 0.36, -0.115), WHITE, rot=ZAXIS, bevel=0.004)]
for i in range(21):
    bur.append(box('mark', (0.07 if i % 5 == 0 else 0.04, 0.004, 0.006), T(0, 0.6 + i * 0.085, 0.086), INK, bevel=0))
part('Burette', bur, (-1.7, 0, 1.4))
# Stopcock: khóa buret (tay vặn), gốc trên trục khóa; cảnh quay quanh trục z để mở
part('Stopcock', [box('key', (0.05, 0.03, 0.22), T(0, 0, 0.16), BLUE, bevel=0.012), cyl('hub', 0.04, 0.05, T(0, 0, 0.125), BLUE, rot=ZAXIS, bevel=0.006), cyl('stem', 0.03, 0.24, T(0, 0, 0.0), WHITE, rot=ZAXIS, bevel=0, r2=0.022)], (-1.3, 0.36, 1.4))

# ---- giá sắt có hai kẹp: gốc ở mặt bàn ngay dưới trục dụng cụ được kẹp; cọc ở x = −0,6
rs = [box('base', (1.2, 0.75, 0.06), T(-0.3, 0.03, 0), IRON, bevel=0.02), cyl('rod', 0.035, 3.4, T(-0.6, 1.73, 0), CHROME)]
for y in (1.3, 2.5):
    rs.append(box('boss', (0.14, 0.14, 0.14), T(-0.6, y, 0), IRON, bevel=0.02))
    rs.append(box('arm', (0.42, 0.045, 0.045), T(-0.36, y, 0), STEEL_C, bevel=0.008))
    for z in (-0.1, 0.1):
        rs.append(box('jaw', (0.24, 0.03, 0.045), T(-0.04, y, z), STEEL_C, bevel=0.006))
        rs.append(box('pad', (0.16, 0.012, 0.05), T(0.0, y, z * 0.82), CORK, bevel=0.003))
    rs.append(lathe('jawScrew', [(0, 0.09), (0.035, 0.09), (0.04, 0.07), (0.012, 0.06), (0.012, 0.0)], T(-0.12, y, 0.115), BRASS, rot=ZAXIS))
    rs.append(lathe('thumb', [(0, 0.1), (0.04, 0.1), (0.05, 0.07), (0.02, 0.06), (0.02, 0.0)], T(-0.6, y, 0.09), BRASS, rot=ZAXIS))
part('RetortStand', rs, (-0.7, 0, 1.4))

# ---- bình thu khí có tấm kính đậy: r 0,55, cao 1,8
part('GasJar', [glass('wall', [(0, 0), (0.5, 0), (0.55, 0.04), (0.55, 1.7), (0.6, 1.74), (0.64, 1.755), (0.64, 1.775)], 0.03), cyl('lid', 0.72, 0.03, T(0, 1.8, 0), GLASS, bevel=0.004)], (0.4, 0, 1.4))

# ---- bình rửa khí: chất lỏng mang vật liệu `liquid`, hai ống thủy tinh (dài: khí vào, ngắn: khí ra)
part('WashBottle', [
    glass('body', [(0, 0), (0.34, 0), (0.38, 0.04), (0.38, 0.6), (0.2, 0.78), (0.16, 0.82), (0.16, 0.93), (0.18, 0.95)], 0.02),
    lathe('content', [(0, 0.02), (0.35, 0.05), (0.35, 0.4), (0, 0.4)], T(0, 0, 0), LIQUID),
    cyl('stopper', 0.165, 0.12, T(0, 0.98, 0), mat('rubberc', hexc('#3A2A20'), rough=0.9), bevel=0.01),
    cyl('inTube', 0.022, 1.3, T(-0.07, 0.77, 0), GLASS, bevel=0),
    cyl('outTube', 0.022, 0.55, T(0.07, 1.14, 0), GLASS, bevel=0),
], (1.5, 0, 1.4))

# ---- chậu thủy tinh: r 1,4, cao 0,9
part('Trough', [lathe('wall', [(0, 0), (1.3, 0), (1.4, 0.05), (1.4, 0.85), (1.45, 0.9), (1.38, 0.9), (1.34, 0.08), (0, 0.06)], T(0, 0, 0), GLASS)], (3.4, 0, -1.4))

# ---- xi-lanh thủy tinh nằm ngang: gốc ở tâm đáy kín, thân dài 3,6 về +x, có vạch chia
syr = [lathe('barrel', [(0.06, -0.22), (0.06, -0.02), (0.2, 0.0), (0.5, 0.02), (0.52, 0.06), (0.52, 3.6), (0.66, 3.6), (0.66, 3.66), (0.5, 3.66)], T(0, 0, 0), GLASS, rot=XAXIS)]
for i in range(13):
    syr.append(box('mark', (0.008, 0.006, 0.16 if i % 3 == 0 else 0.09), T(0.3 + i * 0.25, 0.3, 0.432), INK, bevel=0))
part('SyringeBarrel', syr, (-3.4, 0.9, -1.6))
# SyringePlunger: gốc ở mặt pít-tông, cán về +x
part('SyringePlunger', [cyl('piston', 0.47, 0.14, T(0.07, 0, 0), mat('rubberp', hexc('#15171B'), rough=0.85), rot=XAXIS, bevel=0.01), cyl('rodp', 0.07, 3.4, T(1.84, 0, 0), STEEL_C, rot=XAXIS, bevel=0), cyl('thumb', 0.4, 0.06, T(3.57, 0, 0), WHITE, rot=XAXIS, bevel=0.012)], (-3.4, 0.9, -2.6))

# ---- bể nước hình hộp bằng kính: lòng 4 × 1,6, cao 0,55
tank = [box('floor', (4.1, 1.7, 0.04), T(0, 0.02, 0), GLASS, bevel=0)]
for z in (-0.83, 0.83):
    tank.append(box('wallL', (4.1, 0.04, 0.55), T(0, 0.295, z), GLASS, bevel=0))
for x in (-2.03, 2.03):
    tank.append(box('wallS', (0.04, 1.7, 0.55), T(x, 0.295, 0), GLASS, bevel=0))
part('Tank', tank, (0.4, 0, -2.4))

# ---- bình điều chế khí: bình tam giác + nút + phễu nhỏ giọt + ống dẫn ra
part('Generator', [
    glass('flask', [(0, 0), (0.45, 0), (0.49, 0.015), (0.5, 0.05), (0.5, 0.08), (0.19, 0.7), (0.16, 0.76), (0.155, 0.9), (0.17, 0.93), (0.185, 0.95)], 0.018),
    cyl('plug', 0.15, 0.1, T(0, 0.97, 0), mat('rubberg', hexc('#3A2A20'), rough=0.9), bevel=0.01),
    glass('funnel', [(0.022, 0.35), (0.022, 1.3), (0.035, 1.36), (0.15, 1.48), (0.2, 1.64), (0.16, 1.82), (0.075, 1.9), (0.07, 1.96), (0.085, 1.98)], 0.01, closed=False, loc=T(-0.05, 0, 0)),
    lathe('funnelStopper', [(0, 2.06), (0.06, 2.06), (0.085, 2.04), (0.085, 2.01), (0.058, 1.99), (0.055, 1.93), (0, 1.93)], T(-0.05, 0, 0), GLASS),
    box('funnelCock', (0.16, 0.03, 0.04), T(-0.05, 1.25, 0.03), BLUE, bevel=0.006),
    tube('outlet', [T(0.08, 0.9, 0), T(0.08, 1.3, 0), T(0.2, 1.42, 0), T(0.7, 1.42, 0)], 0.022, GLASS),
], (-3.4, 0, -0.2))

# ---- mảnh vải màu treo trên móc: gốc ở tâm mảnh vải; vải mang vật liệu `tint`
part('Cloth', [box('fabric', (0.8, 0.02, 1.0), T(0, 0, 0), mat('tint', (0.76, 0.1, 0.36), rough=0.95), bevel=0.004), tube('hook', [T(0, 0.5, 0), T(0, 0.75, 0), T(0.1, 0.85, 0), T(0.2, 0.78, 0)], 0.012, CHROME)], (2.4, 0.6, 1.4))

# ================================================================== dụng cụ cầm tay của bàn hóa: dẫn khí, đo, kẹp, đun, an toàn
RUBBERD = mat('rubberd', hexc('#6B2E1E'), rough=0.85)
CARBON = mat('carbon', hexc('#1B1C20'), rough=0.6)
SAFERED = mat('safered', hexc('#C4141C'), rough=0.3)
CLOTHW = mat('clothw', hexc('#E9E6DD'), rough=0.95)

# ---- nút cao su cắm ống thủy tinh cong: gốc ở mặt miệng ống nghiệm (nút tụt vào miệng 0,1); đầu ra ở (0,42; 0,42; 0)
part('GasStopper', [lathe('bung', [(0, -0.12), (0.135, -0.12), (0.165, 0.03), (0.185, 0.06), (0.185, 0.1), (0, 0.1)], T(0, 0, 0), RUBBERD),
    tube('bend', [T(0, -0.2, 0), T(0, 0.3, 0), T(0.04, 0.39, 0), T(0.12, 0.42, 0), T(0.42, 0.42, 0)], 0.024, GLASS)], (-3.6, 0.3, 2.6))
# ---- đầu ống thủy tinh thẳng nhúng vào ống thu: gốc ở đầu dưới (nhúng), đầu trên y = 0,95 nối ống cao su
part('GasTip', [tube('tip', [T(0, 0, 0), T(0, 0.95, 0)], 0.022, GLASS), cyl('grip', 0.036, 0.12, T(0, 0.93, 0), RUBBERD, bevel=0.006)], (-3.0, 0, 2.6))
# ---- kẹp gỗ giữ ống nghiệm: gốc ở tâm ống được kẹp, cán về +x
part('TubeClamp', [box('jawA', (0.42, 0.05, 0.1), T(0.02, 0, 0.2), WOOD, bevel=0.012), box('jawB', (0.42, 0.05, 0.1), T(0.02, 0, -0.2), WOOD, bevel=0.012),
    box('armA', (1.0, 0.06, 0.09), T(0.68, 0, 0.09), WOOD, bevel=0.012, rot=(0, 0, math.radians(9))), box('armB', (0.7, 0.06, 0.09), T(0.55, 0, -0.1), WOOD, bevel=0.012, rot=(0, 0, math.radians(-10))),
    cyl('spring', 0.05, 0.2, T(0.5, 0, 0), CHROME, rot=ZAXIS, bevel=0.004)], (-1.9, 0.2, 2.6))
# ---- kiềng ba chân và lưới amiăng: mặt lưới ở y = 0,98
tri = [lathe('ring', [(0.5, 0.94), (0.54, 0.94), (0.54, 0.975), (0.5, 0.975), (0.5, 0.94)], T(0, 0, 0), IRON), box('gauze', (1.05, 1.05, 0.012), T(0, 0.982, 0), STEEL_C, bevel=0.002), cyl('ceramic', 0.36, 0.016, T(0, 0.986, 0), CLOTHW, bevel=0.002)]
for i in range(3):
    a = math.radians(90 + i * 120)
    tri.append(tube('leg', [T(0.52 * math.cos(a), 0.95, 0.52 * math.sin(a)), T(0.62 * math.cos(a), 0, 0.62 * math.sin(a))], 0.026, IRON))
part('Tripod', tri, (-0.2, 0, 2.8))
# ---- nhiệt kế rượu: gốc ở đáy bầu, thang chia từ y = 0,3 (0 °C) tới 1,5 (100 °C); cột rượu do cảnh vẽ
th = [glass('stem', [(0, 0), (0.03, 0.01), (0.045, 0.06), (0.045, 0.12), (0.034, 0.17), (0.034, 1.66), (0.02, 1.7), (0, 1.71)], 0.01), lathe('bulb', [(0, 0.012), (0.024, 0.02), (0.034, 0.06), (0.034, 0.12), (0, 0.15)], T(0, 0, 0), SAFERED), box('back', (0.03, 0.004, 1.3), T(0, 0.9, -0.014), WHITE, bevel=0)]
for i in range(21):
    th.append(box('mark', (0.03 if i % 2 == 0 else 0.018, 0.003, 0.005), T(0.012, 0.3 + i * 0.06, 0.034), INK, bevel=0))
part('Thermo', th, (0.9, 0, 2.6))
# ---- bộ thử tính dẫn điện: đế gỗ, pin, đui bóng đèn (bóng do cảnh thắp), hai cọc nối dây
part('TesterBase', [box('plank', (1.15, 0.7, 0.08), T(0, 0.04, 0), WOOD, bevel=0.015), box('batt', (0.42, 0.26, 0.2), T(-0.28, 0.18, 0), CARBON, bevel=0.02), box('band', (0.14, 0.264, 0.204), T(-0.38, 0.18, 0), BRASS, bevel=0.02),
    cyl('socket', 0.09, 0.12, T(0.28, 0.14, 0), BRASS, bevel=0.01), cyl('base', 0.13, 0.04, T(0.28, 0.09, 0), WHITE, bevel=0.008), cyl('postR', 0.035, 0.1, T(0.05, 0.13, 0.25), SAFERED, bevel=0.006), cyl('postB', 0.035, 0.1, T(0.48, 0.13, 0.25), CARBON, bevel=0.006),
    tube('w1', [T(-0.07, 0.18, 0.05), T(0.05, 0.16, 0.12), T(0.05, 0.12, 0.25)], 0.012, SAFERED), tube('w2', [T(0.28, 0.1, 0.1), T(0.4, 0.1, 0.18), T(0.48, 0.12, 0.25)], 0.012, CARBON)], (2.2, 0, 2.8))
part('TesterBulb', [lathe('bulb', [(0.05, 0), (0.06, 0.05), (0.11, 0.13), (0.115, 0.2), (0.08, 0.27), (0, 0.295)], T(0, 0, 0), mat('lampglass', hexc('#FFF6DC'), rough=0.1, alpha=0.35)), tube('fil', [T(-0.04, 0.06, 0), T(-0.03, 0.15, 0), T(0, 0.18, 0), T(0.03, 0.15, 0), T(0.04, 0.06, 0)], 0.006, mat('filament', hexc('#FFB347'), rough=0.4))], (2.48, 0.2, 2.8))
# ---- hai điện cực than trên tay cầm nhựa: gốc ở đầu dưới, dây ra ở đỉnh y = 1,3
part('Electrodes', [cyl('c1', 0.026, 1.05, T(-0.06, 0.525, 0), CARBON, bevel=0.004), cyl('c2', 0.026, 1.05, T(0.06, 0.525, 0), CARBON, bevel=0.004), box('handle', (0.26, 0.12, 0.28), T(0, 1.15, 0), BLUE, bevel=0.03)], (3.3, 0, 2.6))
# ---- kính bảo hộ: gốc ở đáy, mặt kính về +z
gg = []
for sx in (-1, 1):
    gg.append(box('lens', (0.27, 0.014, 0.17), T(sx * 0.155, 0.13, 0.02), mat('lens', hexc('#BFE0EE'), rough=0.05, alpha=0.3), bevel=0.012))
    for y in (0.04, 0.22):
        gg.append(box('rimH', (0.3, 0.05, 0.026), T(sx * 0.155, y, 0.01), BLUE, bevel=0.01))
    for x in (0.02, 0.295):
        gg.append(box('rimV', (0.026, 0.05, 0.2), T(sx * x, 0.13, 0.01), BLUE, bevel=0.01))
    gg.append(box('shield', (0.016, 0.22, 0.15), T(sx * 0.305, 0.13, -0.11), mat('shield', hexc('#BFE0EE'), rough=0.05, alpha=0.35), bevel=0.004))
    gg.append(box('temple', (0.018, 0.5, 0.035), T(sx * 0.3, 0.2, -0.26), BLUE, bevel=0.006))
part('GogglesReal', gg, (-3.6, 0, 3.8))
# ---- bình chữa cháy CO2: gốc ở đáy, loa phun về +x ở y = 0,86
part('Extinguisher', [lathe('body', [(0, 0), (0.17, 0), (0.185, 0.03), (0.185, 0.72), (0.15, 0.83), (0.06, 0.9), (0.05, 0.96), (0, 0.96)], T(0, 0, 0), SAFERED), box('labelE', (0.2, 0.004, 0.26), T(0, 0.42, 0.186), WHITE, bevel=0), cyl('valve', 0.045, 0.1, T(0, 1.0, 0), BRASS, bevel=0.006),
    box('leverT', (0.3, 0.05, 0.025), T(-0.1, 1.09, 0), CARBON, bevel=0.006, rot=(0, math.radians(-10), 0)), box('leverB', (0.28, 0.05, 0.025), T(-0.1, 1.02, 0), CARBON, bevel=0.006), tube('hose', [T(0.04, 1.0, 0), T(0.18, 1.0, 0), T(0.26, 0.92, 0)], 0.024, CARBON), cyl('horn', 0.05, 0.3, T(0.38, 0.8, 0), CARBON, rot=(0, math.radians(135), 0), bevel=0.004, r2=0.1)], (-2.6, 0, 3.8))
# ---- khăn ướt gấp (dập đèn cồn, lau bàn): gốc ở đáy
part('DampCloth', [box('f1', (0.62, 0.46, 0.05), T(0, 0.03, 0), CLOTHW, bevel=0.02), box('f2', (0.58, 0.43, 0.05), T(0.01, 0.08, 0.005), CLOTHW, bevel=0.02), box('stripe', (0.07, 0.435, 0.052), T(-0.2, 0.08, 0.005), BLUE, bevel=0.018)], (-1.6, 0, 3.8))
# ---- hộp bột NaHCO3 và chai dung dịch acid citric loãng (trung hòa acid / kiềm đổ), bình xịt rửa mắt
part('SodaBox', [box('carton', (0.36, 0.22, 0.5), T(0, 0.25, 0), WHITE, bevel=0.01), box('stripeO', (0.364, 0.224, 0.14), T(0, 0.38, 0), mat('sodaor', hexc('#E08A2B'), rough=0.7), bevel=0.01), text('sd', 'NaHCO3', 0.085, T(0, 0.2, 0.113), INK, rot=(math.radians(90), 0, 0))], (-0.7, 0, 3.8))
part('CitricBottle', [glass('wall', [(0, 0), (0.15, 0), (0.17, 0.02), (0.17, 0.36), (0.07, 0.46), (0.06, 0.52), (0.07, 0.53)], 0.012), lathe('liq', [(0, 0.02), (0.15, 0.03), (0.15, 0.32), (0, 0.32)], T(0, 0, 0), mat('boric', hexc('#D7ECF5'), rough=0.1, alpha=0.6)), cyl('capB', 0.075, 0.08, T(0, 0.57, 0), BLUE, bevel=0.01), lathe('lab', [(0.172, 0.1), (0.172, 0.28)], T(0, 0, 0), WHITE), text('h3', 'CITRIC', 0.062, T(0, 0.17, 0.176), INK, rot=(math.radians(90), 0, 0))], (0.1, 0, 3.8))
# ---- đèn chiếu cổ cong (chiếu sáng ống nghiệm): gốc ở đế, chụp đèn chiếu về −z ở y = 0,75
part('SpotLamp', [cyl('foot', 0.24, 0.05, T(0, 0.025, 0), IRON, bevel=0.012), tube('neck', [T(0, 0.04, 0.1), T(0, 0.5, 0.2), T(0, 0.82, 0.14), T(0, 0.85, 0.0)], 0.022, CHROME), lathe('shade', [(0.05, 0.12), (0.07, 0.08), (0.17, -0.1), (0.165, -0.1), (0.06, 0.07)], T(0, 0.8, -0.05), BLUE, rot=(math.radians(-62), 0, 0)), ball('bulbS', 0.06, T(0, 0.77, -0.1), mat('lampbulb', hexc('#FFF6DC'), rough=0.3))], (1.9, 0, 3.8))
part('EyeWash', [lathe('bot', [(0, 0), (0.17, 0), (0.185, 0.03), (0.185, 0.42), (0.13, 0.54), (0.06, 0.58), (0.06, 0.64), (0, 0.64)], T(0, 0, 0), mat('ewash', hexc('#BFE8D8'), rough=0.3, alpha=0.8)), box('cross1', (0.16, 0.004, 0.05), T(0, 0.26, 0.186), mat('green', hexc('#1F7A4D'), rough=0.6), bevel=0), box('cross2', (0.05, 0.005, 0.16), T(0, 0.26, 0.186), mat('green2', hexc('#1F7A4D'), rough=0.6), bevel=0), tube('spout', [T(0, 0.62, 0), T(0, 0.76, 0), T(0.1, 0.82, 0), T(0.24, 0.8, 0)], 0.02, WHITE), lathe('cup', [(0.02, 0.0), (0.07, 0.05), (0.1, 0.06), (0.1, 0.07), (0.06, 0.06)], T(0.26, 0.74, 0), WHITE)], (0.9, 0, 3.8))

export_glb('chem-parts.glb')
preview((0.0, 3.4, 8.2), (0.0, 0.4, 3.0), lens=34)
