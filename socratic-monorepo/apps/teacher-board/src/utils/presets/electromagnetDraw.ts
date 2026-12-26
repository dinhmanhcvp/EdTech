/**
 * Bản 2D của nam châm điện: đường sức tính thật (dồn vào lõi khi lõi vào ống), mũi tên chạy dọc đường sức theo độ mạnh của B,
 * kim nam châm thử quay theo từ trường, miền từ trong lõi xếp hàng khi lõi bị từ hóa, cuộn dây có khối, nguồn và chiều dòng điện,
 * thước đo B (thang log) có vạch B₀ khi không có lõi.
 */
import type {Shape} from './types';
import {C, arrow, cylH, f1, seeded, STEEL, txt} from './sceneKit';
import {along, COIL_L, COIL_R, CORE_L, CORE_R, electromagnet, fieldAt, fieldLevel, fieldLines, wiresOf} from './electromagnetField';

export const EM_VIEW: [number, number] = [640, 360];
const CX = 300;
const CY = 160;
const K = 11; // px mỗi cm
const X = (x: number) => CX + x * K;
const Y = (y: number) => CY - y * K;
/** vật cầm trên bảng phấn: tâm lõi sắt */
export const emGripAt = (p: {x: number}): [number, number] => [X(p.x), CY];
const COPPER = '#C2751A';
const LINE = '#2459C9';

/** mũi tên nhỏ (tam giác) tại (x, y) hướng góc a (rad, toạ độ màn hình) */
const head = (x: number, y: number, a: number, s: number, fill: string, o = 1): Shape => ({
  t: 'poly',
  pts: [
    [x + Math.cos(a) * s, y + Math.sin(a) * s],
    [x + Math.cos(a + 2.5) * s * 0.8, y + Math.sin(a + 2.5) * s * 0.8],
    [x + Math.cos(a - 2.5) * s * 0.8, y + Math.sin(a - 2.5) * s * 0.8],
  ],
  fill,
  o,
});

/** kim nam châm thử: nửa đỏ (cực Bắc) chỉ theo chiều B */
const needle = (x: number, y: number, a: number, o: number): Shape[] => {
  const c = Math.cos(a);
  const s = Math.sin(a);
  const L = 9;
  const W = 2.6;
  return [
    {t: 'circle', cx: x, cy: y, r: 12, fill: '#FBF9F4', stroke: '#D6D1C4', w: 1, o: 0.9},
    {t: 'poly', pts: [[x + c * L, y + s * L], [x - s * W, y + c * W], [x + s * W, y - c * W]], fill: C.red, o},
    {t: 'poly', pts: [[x - c * L, y - s * L], [x - s * W, y + c * W], [x + s * W, y - c * W]], fill: '#B8B2A5', o},
    {t: 'circle', cx: x, cy: y, r: 1.6, fill: C.ink},
  ];
};

const NEEDLES: [number, number][] = [-24, -16, -8, 0, 8, 16, 24].flatMap((x) => [8, -8, 13].map((y) => [x, y] as [number, number]));

export function drawElectromagnet(p: {N: number; I: number; x: number}, t: number): Shape[] {
  const {B, B0, pull, f} = electromagnet(p.N, p.I, p.x);
  const lv = fieldLevel(B);
  const sg = p.I < 0 ? -1 : 1;
  const on = B0 > 0;
  const out: Shape[] = [];
  // nền: lòng ống sáng lên theo B
  if (on) out.push({t: 'rect', x: X(-COIL_L / 2) - 10, y: Y(COIL_R) - 10, w: COIL_L * K + 20, h: 2 * COIL_R * K + 20, rx: 18, grad: ['#DCE6FB', '#FBF9F4'], gdir: 'r', o: 0.25 + 0.7 * lv});

  // đường sức + mũi tên chạy dọc (nhanh hơn khi B lớn)
  const lines = fieldLines(p.N, p.I, p.x);
  const speed = 0.04 + 0.18 * lv;
  lines.forEach((l, i) => {
    const d = l.map(([x, y], j) => `${j ? 'L' : 'M'}${X(x).toFixed(1)} ${Y(y).toFixed(1)}`).join(' ');
    out.push({t: 'path', d, stroke: LINE, w: 1.3 + lv, o: 0.3 + 0.55 * lv});
    for (let j = 0; j < 3; j++) {
      const q = along(l, j / 3 + t * speed + (i % 2) * 0.17);
      if (q) out.push(head(X(q.x), Y(q.y), -q.a, 4.5 + 2 * lv, LINE, 0.5 + 0.5 * lv));
    }
  });
  if (on && lines.length) out.push(txt(X(-20), Y(10.5) + 4, 'đường sức từ', {size: 12, fill: LINE}));

  // kim nam châm thử: quay theo B tại chỗ, đậm khi từ trường ở đó mạnh; tắt điện thì chỉ hướng Bắc địa lí (lên trên)
  const w = wiresOf(p.N, p.I, p.x);
  const [b0x] = on ? fieldAt(w, 0, 0) : [1];
  for (const [nx, ny] of NEEDLES) {
    if (Math.abs(nx) < COIL_L / 2 + 2 && Math.abs(ny) < COIL_R + 3) continue;
    const [bx, by] = on ? fieldAt(w, nx, ny) : [0, 0];
    const m = Math.hypot(bx, by);
    const rel = on ? Math.max(0, Math.min(1, 1 + Math.log10(m / Math.abs(b0x) + 1e-9) / 2.5)) : 0;
    const a = m > 1e-9 ? Math.atan2(-by, bx) : -Math.PI / 2;
    out.push(...needle(X(nx), Y(ny), a, 0.35 + 0.65 * rel));
  }

  // cuộn dây: nửa sau (tối, sau lõi)
  const turns = Math.max(8, Math.round(p.N / 30));
  const step = (COIL_L * K) / turns;
  const top = Y(COIL_R);
  const bot = Y(-COIL_R);
  // vòng sau nối chân vòng trước với đỉnh vòng kế bên trái: dòng điện từ cực dương vào đầu phải, đi xuống ở mặt trước, dần sang trái
  for (let i = 1; i <= turns; i++) {
    const x = X(-COIL_L / 2) + i * step;
    out.push({t: 'line', x1: x - step * 0.5, y1: top, x2: x, y2: bot, stroke: '#7A4A12', w: 2.2, o: 0.55});
  }

  // lõi sắt: trụ thép, hai đầu nhuốm màu cực khi bị từ hóa, miền từ bên trong xếp hàng theo B
  const cx0 = X(p.x - CORE_L / 2);
  const cw = CORE_L * K;
  const ch = 2 * CORE_R * K;
  const cy0 = Y(CORE_R);
  const mag = on ? Math.min(1, (B / 1.6) * (f > 0 ? 1 : 0.3) + (f > 0 ? 0.15 : 0)) : 0;
  out.push({t: 'rect', x: cx0, y: cy0, w: cw, h: ch, rx: 3, grad: cylH(STEEL), fill: STEEL, stroke: '#5E6670', sw: 1.2});
  if (mag > 0) {
    const nEnd = sg > 0 ? cx0 + cw - 18 : cx0;
    const sEnd = sg > 0 ? cx0 : cx0 + cw - 18;
    out.push({t: 'rect', x: nEnd, y: cy0, w: 18, h: ch, rx: 3, fill: C.red, o: 0.55 * mag}, {t: 'rect', x: sEnd, y: cy0, w: 18, h: ch, rx: 3, fill: LINE, o: 0.55 * mag});
  }
  const rng = seeded(7);
  for (let r = 0; r < 2; r++)
    for (let j = 0; j < 9; j++) {
      const rand = rng() * Math.PI * 2;
      const axis = sg > 0 ? 0 : Math.PI;
      // từ hóa = các miền từ quay dần về cùng chiều trục ống
      let da = axis - rand;
      da = Math.atan2(Math.sin(da), Math.cos(da));
      const a = rand + da * mag;
      const x = cx0 + ((j + 0.5) * cw) / 9;
      const y = cy0 + ((r + 0.5) * ch) / 2;
      out.push({t: 'line', x1: x - Math.cos(a) * 3.5, y1: y + Math.sin(a) * 3.5, x2: x + Math.cos(a) * 3.5, y2: y - Math.sin(a) * 3.5, stroke: '#2B2823', w: 1.1, arrow: true, o: 0.55 + 0.4 * mag});
    }
  out.push(txt(cx0 + cw / 2, Math.max(cy0 + ch, bot) + 14, mag > 0.05 ? 'lõi sắt nhiễm từ' : 'lõi sắt', {size: 11.5, bold: true, fill: '#4B5058'}));

  // cuộn dây: nửa trước (đồng sáng), mũi tên chiều dòng điện trên vài vòng
  for (let i = 0; i <= turns; i++) {
    const x = X(-COIL_L / 2) + i * step;
    // vòng phía trước trong mờ: vẫn thấy lõi và miền từ bên trong ống
    out.push({t: 'line', x1: x + step * 0.5, y1: top, x2: x, y2: bot, stroke: COPPER, w: 2.2, o: 0.5});
  }
  if (on)
    for (const i of [1, Math.round(turns / 2), turns - 1]) {
      const x = X(-COIL_L / 2) + (i + 0.25) * step;
      // nhìn từ trước: dòng điện trên mặt trước chạy xuống khi I > 0 (quy tắc nắm tay phải cho B hướng sang phải)
      const a = Math.atan2(bot - top, -step * 0.5) + (sg > 0 ? 0 : Math.PI);
      out.push(head(x, (top + bot) / 2, a, 5, C.red));
    }

  // dây nối và nguồn điện
  const lx = X(-COIL_L / 2);
  const rx = X(COIL_L / 2) + step * 0.5;
  const by0 = 318;
  out.push(
    {t: 'poly', pts: [[lx, bot], [lx, by0], [CX - 26, by0]], stroke: COPPER, w: 2, close: false},
    {t: 'poly', pts: [[rx, top], [rx, by0], [CX + 26, by0]], stroke: COPPER, w: 2, close: false},
    {t: 'rect', x: CX - 26, y: by0 - 14, w: 52, h: 28, rx: 5, fill: '#2B2823'},
    txt(CX - 15, by0 + 5, sg > 0 ? '−' : '+', {size: 15, bold: true, fill: sg > 0 ? '#9DB4E8' : '#FF8A65'}),
    txt(CX + 15, by0 + 5, sg > 0 ? '+' : '−', {size: 15, bold: true, fill: sg > 0 ? '#FF8A65' : '#9DB4E8'}),
    txt(CX, by0 + 28, `nguồn · I = ${f1(Math.abs(p.I))} A · N = ${p.N} vòng`, {size: 12, fill: C.ink}),
  );
  // hạt mang dòng điện chạy trên dây nối (nhanh hơn khi I lớn)
  if (on) {
    const path: [number, number][] = [[CX + 26, by0], [rx, by0], [rx, bot]];
    const back: [number, number][] = [[lx, bot], [lx, by0], [CX - 26, by0]];
    const v = 0.15 + 0.12 * Math.abs(p.I);
    for (const pl of sg > 0 ? [path, back] : [path.slice().reverse(), back.slice().reverse()])
      for (let j = 0; j < 3; j++) {
        const q = along(pl, j / 3 + t * v);
        if (q) out.push({t: 'circle', cx: q.x, cy: q.y, r: 2.6, fill: '#FFB74D'});
      }
  }

  // cực của nam châm điện
  if (on) {
    const nx = sg > 0 ? X(COIL_L / 2 + 3.2) : X(-COIL_L / 2 - 3.2);
    const sx = sg > 0 ? X(-COIL_L / 2 - 3.2) : X(COIL_L / 2 + 3.2);
    out.push({t: 'circle', cx: nx, cy: CY - 46, r: 13, fill: C.red}, txt(nx, CY - 41, 'N', {size: 14, bold: true, fill: '#fff', halo: false}));
    out.push({t: 'circle', cx: sx, cy: CY - 46, r: 13, fill: LINE}, txt(sx, CY - 41, 'S', {size: 14, bold: true, fill: '#fff', halo: false}));
  }

  // lực hút lõi vào ống
  if (pull > 0 && on) {
    const dir = p.x > 0 ? -1 : 1;
    const len = 14 + 50 * pull * Math.min(1, B0 / 0.02);
    const ax = dir > 0 ? cx0 + cw : cx0;
    out.push(arrow(ax, CY + 48, ax + dir * len, CY + 48, C.red, 3), txt(ax + (dir * len) / 2, CY + 65, 'lực hút', {size: 12, fill: C.red, bold: true}));
  }

  // thước đo B (thang log 0,01 mT → 1,6 T)
  const mx = 612;
  const mt = 24;
  const mh = 230;
  const yOf = (b: number) => mt + mh - (b > 0 ? Math.max(0, Math.min(1, (Math.log10(b) + 5) / (Math.log10(1.6) + 5))) : 0) * mh;
  out.push(
    {t: 'rect', x: 554, y: mt - 18, w: 84, h: mh + 64, rx: 10, fill: '#FBF9F4', stroke: '#D6D1C4', sw: 1},
    {t: 'rect', x: mx - 7, y: mt, w: 14, h: mh, rx: 7, fill: '#EDE9DF'},
    {t: 'rect', x: mx - 7, y: yOf(B), w: 14, h: mt + mh - yOf(B), rx: 7, grad: ['#6C8CFF', '#2459C9'], fill: LINE},
    txt(mx, mt - 4, 'B', {size: 12, bold: true, fill: C.ink}),
    txt(596, mt + mh + 19, B >= 1 ? `${f1(B, 2)} T` : `${f1(B * 1000, B < 0.01 ? 2 : 0)} mT`, {size: 13, bold: true, fill: LINE}),
  );
  for (const [b, s] of [[1, '1 T'], [0.1, '100 mT'], [0.01, '10 mT'], [0.001, '1 mT']] as const) out.push({t: 'line', x1: mx - 12, y1: yOf(b), x2: mx - 7, y2: yOf(b), stroke: '#8A857A', w: 1}, txt(mx - 14, yOf(b) + 4, s, {size: 11, fill: '#6F6A60', anchor: 'end'}));
  if (on) {
    out.push({t: 'line', x1: mx - 10, y1: yOf(B0), x2: mx + 12, y2: yOf(B0), stroke: C.orange, w: 2, dash: '3 2'}, txt(mx + 11, yOf(B0) + 4, 'B₀', {size: 11, bold: true, fill: C.orange, anchor: 'start'}));
    if (B / B0 > 1.5) out.push(txt(596, mt + mh + 36, `×${f1(B / B0, 0)} nhờ lõi`, {size: 11, bold: true, fill: C.red}));
  } else out.push(txt(596, mt + mh + 36, 'tắt dòng', {size: 11, fill: '#8A857A'}));
  return out;
}
