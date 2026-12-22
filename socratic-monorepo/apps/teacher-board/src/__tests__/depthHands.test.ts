import {describe, expect, it} from 'vitest';
import {bestCal, depthPartner, newScore, pinchRatio3, sampleAt, scoreCal, toDepthPx, withDepth} from '../utils/lab/hands/depthHands';
import {palmRoll, pinchRatio, type Pt} from '../utils/lab/hands/handTracker';

const m = {rw: 640, rh: 360, dw: 848, dh: 480};
const hand = (): Pt[] => Array.from({length: 21}, (_, j) => ({x: 0.45 + (j % 5) * 0.02, y: 0.4 + Math.floor(j / 5) * 0.03, z: 0}));

/** dựng ảnh độ sâu: nền 900 mm, mỗi khớp tay (qua ánh xạ `cal`) là một đốm 15×15 ở độ sâu `mmOf(j)` */
function scene(pts: Pt[], cal: {s: number; sign: number; ox: number; oy: number}, mmOf: (j: number) => number) {
  const d = new Uint16Array(m.dw * m.dh).fill(900);
  pts.forEach((p, j) => {
    const [x, y] = toDepthPx(p.x, p.y, 400, cal, m).map(Math.round);
    for (let yy = y - 7; yy <= y + 7; yy++) for (let xx = x - 7; xx <= x + 7; xx++) d[yy * m.dw + xx] = mmOf(j);
  });
  return d;
}

describe('depthHands', () => {
  it('ghép camera màu với camera chiều sâu cùng khối theo tên', () => {
    const cams = [{label: 'Integrated Camera (174f:244c)'}, {label: 'Intel(R) RealSense(TM) Depth Camera 435i Depth (8086:0b3a)'}, {label: 'Intel(R) RealSense(TM) Depth Camera 435i RGB (8086:0b3a)'}];
    expect(depthPartner(cams[2].label, cams)?.label).toBe(cams[1].label);
    expect(depthPartner(cams[0].label, cams)).toBeUndefined();
    expect(depthPartner(cams[1].label, cams)).toBeUndefined();
    expect(depthPartner('', cams)).toBeUndefined();
  });

  it('lấy mẫu bỏ số giả < 20 cm và lỗ', () => {
    const d = new Uint16Array(25).fill(167);
    expect(sampleAt(d, 5, 5, 2, 2)).toBe(0);
    d.fill(400);
    expect(sampleAt(d, 5, 5, 2, 2)).toBe(400);
  });

  it('hiệu chỉnh tìm lại đúng độ dời đã giấu', () => {
    const truth = {s: 1, sign: 1, ox: 12, oy: -8};
    const pts = hand();
    const d = scene(pts, truth, () => 400);
    const score = newScore();
    expect(scoreCal(score, pts, d, m)).toBe(true);
    const c = bestCal(score);
    // sai ≤ 3 điểm ảnh độ sâu (≈ 2 mm ở 40 cm) là đủ cho ô lấy mẫu 5×5
    expect(Math.abs(c.ox - 12)).toBeLessThanOrEqual(3);
    expect(Math.abs(c.oy + 8)).toBeLessThanOrEqual(3);
    expect(c.sign).toBe(1);
  });

  it('nhón: hai đầu ngón chồng nhau trong ảnh nhưng lệch 6 cm theo chiều sâu thì không nhón', () => {
    const cal = {s: 1, sign: 1, ox: 0, oy: 0};
    const pts = hand();
    pts[0] = {x: 0.5, y: 0.6, z: 0};
    pts[9] = {x: 0.5, y: 0.45, z: 0};
    pts[4] = {x: 0.52, y: 0.4, z: 0};
    pts[8] = {x: 0.55, y: 0.4, z: 0};
    expect(pinchRatio(pts)).toBeLessThan(0.3);
    const d = scene(pts, cal, (j) => (j === 4 ? 460 : 400));
    const r = withDepth(pts, d, cal, m, 400)!;
    expect(pinchRatio3(r.pts)).toBeGreaterThan(0.5);
    const flat = withDepth(pts, scene(pts, cal, () => 400), cal, m, 400)!;
    expect(pinchRatio3(flat.pts)).toBeLessThan(0.3);
  });

  it('nghiêng cổ tay theo độ sâu đo: phía ngón út thấp hơn → góc khác 0, phẳng → 0', () => {
    const cal = {s: 1, sign: 1, ox: 0, oy: 0};
    const pts = hand();
    pts[0] = {x: 0.5, y: 0.6, z: 0};
    pts[5] = {x: 0.46, y: 0.45, z: 0};
    pts[9] = {x: 0.49, y: 0.44, z: 0};
    pts[13] = {x: 0.52, y: 0.45, z: 0};
    pts[17] = {x: 0.55, y: 0.46, z: 0};
    const flat = withDepth(pts, scene(pts, cal, () => 400), cal, m, 400)!;
    expect(Math.abs(palmRoll(flat.pts))).toBeLessThan(0.01);
    const tilt = withDepth(pts, scene(pts, cal, (j) => (j === 13 ? 420 : j === 17 ? 440 : 400)), cal, m, 400)!;
    expect(Math.abs(palmRoll(tilt.pts))).toBeGreaterThan(0.3);
  });

  it('đầu ngón rơi ra nền phía sau: giữ z của bộ nhận tay nhưng dời về cùng gốc với các khớp đo được', () => {
    const cal = {s: 1, sign: 1, ox: 0, oy: 0};
    // bộ nhận tay báo mọi khớp z = 0,05; độ sâu đo cho cả bàn tay 400 mm, riêng khớp 8 rơi ra nền 900 mm
    const pts = hand().map((p) => ({...p, z: 0.05}));
    const r = withDepth(pts, scene(pts, cal, (j) => (j === 8 ? 900 : 400)), cal, m, 400)!;
    expect(r.n).toBe(20);
    expect(r.pts[8].z).toBeCloseTo(0);
    expect(pinchRatio3(r.pts)).toBeCloseTo(pinchRatio(r.pts));
  });

  it('cả bàn tay không đo được (quá gần) → null', () => {
    expect(withDepth(hand(), new Uint16Array(m.dw * m.dh), {s: 1, sign: 1, ox: 0, oy: 0}, m, 400)).toBeNull();
  });
});
