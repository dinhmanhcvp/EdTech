"""
Dụng cụ của "Phòng phản ứng" trên bảng (engines/families/ReactionScene3D.tsx): mặt bàn thí nghiệm, ống nghiệm, cốc chia vạch,
giá sắt kẹp ống, kiềng + lưới đun, đèn cồn, bình thu khí, bình cầu, ống hút nhỏ giọt, nhiệt kế, thìa đốt, bộ nguồn điện phân, điện cực than.
Mỗi bộ phận là MỘT lưới mang tên cố định, gốc ở tâm đáy (trừ khi ghi khác). Lòng ống nghiệm / cốc giữ đúng biên dạng của
`utils/lab/chem/vessel.ts` để chất lỏng, kết tủa, bọt do cảnh vẽ nằm khít bên trong.
Vật liệu tên `glass` được cảnh thay bằng thủy tinh Fresnel.

Chạy:
  blender --background --python tools/lab-models/reaction_parts.py -- apps/teacher-board/public/models [ảnh xem thử.png]
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *  # noqa: E402,F401,F403

XAXIS = (0, math.radians(90), 0)
ZAXIS = (math.radians(90), 0, 0)
EPOXY = mat('epoxy', hexc('#4A4238'), rough=0.45)  # mặt đá ấm màu mực của hệ thống
EDGE = mat('edge', hexc('#A89F91'), metallic=1, rough=0.32)
TILE = mat('tile', hexc('#BDB4A3'), rough=0.38)  # gạch men màu đá ấm: thủy tinh và kết tủa trắng vẫn tách nền
GROUT = mat('grout', hexc('#A39A8A'), rough=0.9)
CERAMIC = mat('ceramic', hexc('#E9E6DE'), rough=0.35)
ENAMEL = mat('enamel', hexc('#5B5348'), metallic=0.2, rough=0.34)
FACE = mat('face', hexc('#D9DDE3'), rough=0.4)
CARBON = mat('carbon', hexc('#24262B'), metallic=0.3, rough=0.62)
RUBB = mat('rubberred', hexc('#7A241C'), rough=0.6)
GAUZE = mat('gauze', hexc('#777C84'), metallic=0.8, rough=0.5)
ALCOHOL = mat('alcohol', hexc('#5FA8E8'), rough=0.1, alpha=0.55)
SEG = 64


def glass(name, outer, t, loc=None, closed=True):
    """thủy tinh CÓ BỀ DÀY: biên dạng ngoài [(bán kính, cao)] từ đáy lên miệng + vách trong lùi vào t, miệng bo tròn."""
    y0 = outer[0][1]
    inner = [(max(r - t, 0.0), max(y, y0 + t) if closed else y) for r, y in outer]
    rt, yt = outer[-1]
    prof = list(outer) + [(rt - t * 0.15, yt + t * 0.35), (rt - t / 2, yt + t * 0.55), (rt - t * 0.85, yt + t * 0.35)] + inner[::-1]
    if not closed:
        prof.append(outer[0])
    return lathe(name, prof, loc or T(0, 0, 0), GLASS, steps=SEG)


def part(name, objs, show):
    o = join(name, objs)
    o.location = T(*show)
    return o


# ---- mặt bàn: tấm epoxy bo cạnh viền thép + tường gạch men phía sau; mặt bàn ở y = 0
bench = [
    box('top', (5.6, 2.5, 0.14), T(0, -0.07, 0.05), EPOXY, bevel=0.035),
    box('rim', (5.62, 0.05, 0.05), T(0, -0.035, 1.305), EDGE, bevel=0.012),
    box('wall', (5.6, 0.06, 2.9), T(0, 1.33, -1.27), GROUT, bevel=0),
]
for ix in range(10):
    for iy in range(5):
        bench.append(box('tile', (0.54, 0.03, 0.55), T(-2.52 + ix * 0.56, 0.29 + iy * 0.57, -1.235), TILE, bevel=0.012))
part('Bench', bench, (0, -1.6, 0))

# ---- ống nghiệm (bán kính 0,17, cao 1)
part('Tube', [glass('tube', [(0, 0), (0.06, 0.002), (0.1, 0.008), (0.132, 0.022), (0.153, 0.042), (0.165, 0.072), (0.17, 0.12), (0.17, 0.955), (0.182, 0.985), (0.192, 1.0)], 0.012)], (-3.0, 0, 0))

# ---- cốc chia vạch (bán kính 0,55, cao 0,85) có mỏ rót
wall = glass('wall', [(0, 0), (0.48, 0), (0.52, 0.006), (0.54, 0.025), (0.55, 0.08), (0.55, 0.79), (0.565, 0.83), (0.59, 0.85)], 0.03)
for v in wall.data.vertices:
    w = max(0.0, 1 - abs(math.atan2(v.co.y, v.co.x)) / 0.34) * max(0.0, (v.co.z - 0.7) / 0.15)
    v.co.x += 0.1 * w
    v.co.z -= 0.015 * w
beaker = [wall]
for y, n in ((0.2, '100'), (0.44, '200'), (0.68, '300')):
    beaker.append(text('num', n, 0.055, T(math.sin(-0.18) * 0.556, y, math.cos(-0.18) * 0.556), WHITE, rot=(math.radians(90), 0, -0.18)))
for i, y in enumerate((0.2, 0.32, 0.44, 0.56, 0.68)):
    a = -0.52
    for j in range(5 if i % 2 == 0 else 3):
        b = a + j * 0.045
        beaker.append(box('mark', (0.028, 0.004, 0.008), T(math.sin(b) * 0.553, y, math.cos(b) * 0.553), WHITE, bevel=0, rot=(0, 0, -b)))
beaker.append(text('unit', 'mL', 0.07, T(math.sin(-0.62) * 0.56, 0.74, math.cos(-0.62) * 0.56), WHITE, rot=(math.radians(90), 0, -0.62)))
part('Beaker', beaker, (-2.0, 0, 0))

# ---- giá sắt: đế gang, cọc mạ, khớp và kẹp đồng ôm ống; gốc ở mặt bàn dưới TRỤC ỐNG, kẹp ở cao 1,12
stand = [
    box('base', (0.9, 0.62, 0.075), T(-0.05, 0.038, -0.5), IRON, bevel=0.025),
    cyl('rod', 0.03, 2.1, T(0, 1.1, -0.55), CHROME, bevel=0.01),
    cyl('knob', 0.045, 0.05, T(0, 2.16, -0.55), CHROME, bevel=0.012),
    box('boss', (0.13, 0.13, 0.13), T(0, 1.12, -0.55), IRON, bevel=0.025),
    lathe('screw', [(0, 0.11), (0.032, 0.11), (0.038, 0.085), (0.012, 0.075), (0.012, 0.0)], T(0.06, 1.12, -0.55), BRASS, rot=XAXIS),
    cyl('arm', 0.022, 0.34, T(0, 1.12, -0.37), STEEL, rot=ZAXIS, bevel=0.004),
    tube('jaw', [T(math.sin(a) * 0.19, 1.12, math.cos(a) * 0.19) for a in [math.radians(d) for d in range(35, 326, 15)]], 0.017, STEEL),
]
for a in (35, 325):
    stand.append(ball('tip', 0.027, T(math.sin(math.radians(a)) * 0.19, 1.12, math.cos(math.radians(a)) * 0.19), RUBBER))
part('Stand', stand, (-0.9, 0, 0))

# ---- giá kẹp ống NẰM NGANG (nung chất rắn): gốc ở mặt bàn dưới chỗ kẹp; trục ống song song trục x ở cao 1,0, bán kính kẹp 0,19
hs = [
    box('base', (0.62, 0.9, 0.075), T(0, 0.038, -0.45), IRON, bevel=0.025),
    cyl('rod', 0.03, 1.7, T(0, 0.9, -0.6), CHROME, bevel=0.01),
    cyl('knob', 0.045, 0.05, T(0, 1.76, -0.6), CHROME, bevel=0.012),
    box('boss', (0.13, 0.13, 0.13), T(0, 1.0, -0.6), IRON, bevel=0.025),
    cyl('arm', 0.022, 0.4, T(0, 1.0, -0.4), STEEL, rot=ZAXIS, bevel=0.004),
    tube('jaw', [T(0, 1.0 + math.sin(a) * 0.19, -math.cos(a) * 0.19) for a in [math.radians(d) for d in range(-150, 151, 15)]], 0.017, STEEL),
]
part('StandH', hs, (-1.6, 0, -1.4))

# ---- kiềng ba chân + lưới đun (mặt lưới ở y = 0,62)
trip = [tube('ring', [T(math.cos(i / 16 * 6.2832) * 0.56, 0.595, math.sin(i / 16 * 6.2832) * 0.56) for i in range(18)], 0.022, IRON)]
for a in (90, 210, 330):
    c, s = math.cos(math.radians(a)), math.sin(math.radians(a))
    trip.append(tube('leg', [T(c * 0.56, 0.595, s * 0.56), T(c * 0.64, 0.3, s * 0.64), T(c * 0.72, 0.012, s * 0.72)], 0.022, IRON, smooth=False))
for i in range(-8, 9):
    d = i * 0.065
    h = math.sqrt(max(0.0, 0.57 ** 2 - d * d))
    trip.append(box('wx', (2 * h, 0.008, 0.008), T(0, 0.616, d), GAUZE, bevel=0))
    trip.append(box('wz', (0.008, 2 * h, 0.008), T(d, 0.62, 0), GAUZE, bevel=0))
trip.append(cyl('pad', 0.3, 0.012, T(0, 0.622, 0), CERAMIC, bevel=0.003))
part('Tripod', trip, (0.2, 0, -1.4))

# ---- đèn cồn (đầu bấc ở y = 0,47)
part('Lamp', [
    glass('font', [(0, 0), (0.18, 0), (0.25, 0.02), (0.285, 0.06), (0.29, 0.13), (0.25, 0.23), (0.11, 0.3), (0.085, 0.32)], 0.015),
    lathe('spirit', [(0, 0.022), (0.245, 0.055), (0.265, 0.12), (0.245, 0.19), (0, 0.19)], T(0, 0, 0), ALCOHOL, steps=SEG),
    lathe('holder', [(0.03, 0.315), (0.11, 0.315), (0.118, 0.335), (0.1, 0.345)], T(0, 0, 0), CERAMIC, steps=SEG),
    cyl('collar', 0.092, 0.07, T(0, 0.355, 0), BRASS, bevel=0.012),
    cyl('wick', 0.026, 0.1, T(0, 0.425, 0), CREAM, bevel=0.008),
], (0.6, 0, 0))

# ---- bình thu khí (r 0,55, cao 1,8) có nắp kính khoét lỗ cho cán thìa
part('Jar', [
    glass('wall', [(0, 0), (0.45, 0), (0.52, 0.01), (0.55, 0.05), (0.55, 1.7), (0.6, 1.74), (0.63, 1.755)], 0.03),
    lathe('lid', [(0.04, 1.778), (0.68, 1.778), (0.69, 1.8), (0.66, 1.808), (0.04, 1.808)], T(0, 0, 0), GLASS, steps=SEG),
], (1.8, 0, -1.4))

# ---- bình cầu đáy tròn (r 0,62) cổ cao, nút cao su, đế vòng gỗ
rnd_prof = [(0, 0.06)] + [(0.62 * math.sin(math.radians(a)), 0.68 - 0.62 * math.cos(math.radians(a))) for a in range(8, 166, 8)] + [(0.15, 1.3), (0.15, 1.72), (0.175, 1.76)]
part('Flask', [
    glass('wall', rnd_prof, 0.022),
    cyl('plug', 0.14, 0.16, T(0, 1.79, 0), RUBB, bevel=0.02, r2=0.165),
    lathe('cradle', [(0.26, 0.0), (0.44, 0.0), (0.46, 0.04), (0.42, 0.14), (0.36, 0.16), (0.3, 0.1), (0.26, 0.0)], T(0, 0, 0), WOOD, steps=SEG),
], (3.2, 0, 0))

# ---- ống hút nhỏ giọt: gốc ở đầu nhọn
part('Dropper', [
    glass('barrel', [(0.012, 0), (0.016, 0.02), (0.036, 0.16), (0.038, 0.56), (0.05, 0.585)], 0.006, closed=False),
    lathe('collar', [(0, 0.585), (0.058, 0.585), (0.058, 0.615), (0, 0.615)], T(0, 0, 0), WHITE),
    lathe('bulb', [(0.045, 0.61), (0.052, 0.66), (0.075, 0.72), (0.078, 0.78), (0.062, 0.835), (0.03, 0.862), (0, 0.866)], T(0, 0, 0), RUBB, steps=SEG),
], (1.0, 0.6, 1.2))

# ---- nhiệt kế: gốc ở đáy bầu; vạch chia từ y = 0,2 (0 °C) tới y = 1,3 (100 °C) — cảnh vẽ cột rượu theo đúng hai mốc này
therm = [glass('stem', [(0, 0), (0.032, 0.008), (0.045, 0.045), (0.035, 0.085), (0.03, 0.11), (0.03, 1.46), (0.022, 1.485)], 0.008)]
therm.append(box('plate', (0.1, 0.006, 1.2), T(0, 0.75, -0.035), CREAM, bevel=0.004))
for i in range(21):
    y = 0.2 + i * 0.055
    therm.append(box('mark', (0.034 if i % 2 == 0 else 0.02, 0.003, 0.005), T(0.022, y, -0.028), INK, bevel=0))
for v_, y in (('0', 0.2), ('20', 0.42), ('40', 0.64), ('60', 0.86), ('80', 1.08), ('100', 1.3)):
    therm.append(text('num', v_, 0.035, T(-0.022, y, -0.028), INK, rot=(math.radians(90), 0, 0)))
part('Thermometer', therm, (1.4, 0, 1.2))

# ---- thìa đốt: gốc ở đáy thìa; cán thẳng lên, có nắp đậy đĩa tròn ở cao 0,78
part('Spoon', [
    lathe('cup', [(0, 0), (0.07, 0.006), (0.11, 0.035), (0.125, 0.085), (0.112, 0.085), (0.095, 0.042), (0.062, 0.02), (0, 0.016)], T(0, 0, 0), STEEL, steps=SEG),
    tube('arm', [T(-0.115, 0.075, 0), T(-0.14, 0.18, 0), T(-0.05, 0.28, 0), T(0, 0.4, 0), T(0, 1.55, 0)], 0.014, STEEL),
    tube('grip', [T(0, 1.55, 0), T(0, 1.68, 0), T(0.07, 1.74, 0), T(0.13, 1.68, 0)], 0.014, STEEL),
], (-1.2, 0, 1.2))

# ---- bộ nguồn điện một chiều: mặt trước có đồng hồ, núm vặn, hai cọc đỏ / đen
supply = [box('case', (1.15, 0.62, 0.5), T(0, 0.27, 0), ENAMEL, bevel=0.05), box('face', (1.02, 0.02, 0.38), T(0, 0.27, 0.315), FACE, bevel=0.015)]
supply.append(box('screen', (0.34, 0.012, 0.15), T(-0.27, 0.34, 0.328), DARK, bevel=0.01))
supply.append(text('volt', '6 V =', 0.085, T(-0.27, 0.34, 0.338), LED, rot=(math.radians(90), 0, 0)))
for x in (0.08, 0.34):
    supply.append(cyl('knob', 0.075, 0.07, T(x, 0.34, 0.35), BAKELITE, rot=ZAXIS, bevel=0.016))
    supply.append(box('dot', (0.012, 0.008, 0.05), T(x, 0.375, 0.39), WHITE, bevel=0.002))
for x, m, s in ((-0.32, BLUE, '−'), (0.32, RED, '+')):
    supply.append(cyl('post', 0.05, 0.09, T(x, 0.16, 0.36), m, rot=ZAXIS, bevel=0.012))
    supply.append(text('sign', s, 0.11, T(x + (0.13 if x < 0 else -0.13), 0.16, 0.33), INK, rot=(math.radians(90), 0, 0)))
for x in (-0.45, 0.45):
    for z in (-0.22, 0.22):
        supply.append(cyl('foot', 0.05, 0.03, T(x, 0.012, z), RUBBER))
part('Supply', supply, (3.0, 0, 1.4))

# ---- điện cực than chì (gốc ở đầu dưới, cao 1,05) có kẹp đồng ở đầu trên
part('Electrode', [
    cyl('rod', 0.045, 1.0, T(0, 0.5, 0), CARBON, bevel=0.012),
    box('clip', (0.11, 0.11, 0.09), T(0, 1.02, 0), BRASS, bevel=0.018),
    cyl('lug', 0.028, 0.07, T(0, 1.095, 0), BRASS, bevel=0.008),
], (-2.6, 0, 1.2))

export_glb('reaction-parts.glb')
preview((0.0, 3.4, 6.4), (0.2, 0.7, -0.4), lens=40)
