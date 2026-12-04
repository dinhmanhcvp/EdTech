import * as THREE from 'three';
import {vtubeGeo, type V3} from './bodyGeom';

/**
 * Nhánh nhỏ mọc thêm trên mô hình hệ thần kinh toàn thân (`body-nerves.glb`, tiền tố `nv`): mô hình Blender chỉ có các dây lớn
 * (ống trơn), ở đây dựng thủ tục 31 đôi rễ thần kinh tủy và hạch rễ sau, đuôi ngựa, ba thân – các bó của đám rối cánh tay,
 * dây cơ bì, dây mũ, nhánh cơ, dây thần kinh ngón tay / ngón chân, dây hiển, dây bì đùi, dây bịt, dây bắp chân, dây gan chân,
 * nhánh bì của dây gian sườn, các dây thần kinh não (khứu giác, vận nhãn, sinh ba và ba nhánh, mặt và năm nhánh, tiền đình – ốc tai,
 * thiệt hầu, hạ thiệt, phụ) và nhánh tim, phổi, dạ dày, quặt ngược của dây lang thang.
 * Toạ độ cùng hệ với `tools/lab-models/body_systems.py` (người cao ~7 đơn vị, chân ở y = 0, mặt trước +z, nửa bên x > 0, tự lấy đối xứng).
 * Mỗi bộ phận gộp thành MỘT lưới (ít lệnh vẽ) và gắn vào đúng bộ phận của mô hình: chạm nhánh = chọn dây đó, tô nổi cả nhánh.
 */
type Twig = {pts: V3[]; r: number; /** thu nhỏ dần về cuối (0 = đều) */ taper?: number};
type Knot = {at: V3; r: number};
export interface TwigSet {
  twigs: Twig[];
  knots?: Knot[];
}

// đường đi các dây lớn (đúng như kịch bản Blender) để mọc nhánh bám theo
const CORD: V3[] = [[0, 6.36, -0.1], [0, 6.0, -0.09], [0, 5.6, -0.2], [0, 5.0, -0.36], [0, 4.4, -0.18]];
const MEDN: V3[] = [[0.74, 5.42, 0.0], [0.79, 4.9, 0.07], [0.85, 4.45, 0.07], [0.88, 3.9, 0.05], [0.9, 3.35, 0.05], [0.92, 3.05, 0.04]];
const ULNN: V3[] = [[0.74, 5.42, 0.0], [0.77, 4.9, -0.04], [0.76, 4.5, -0.07], [0.83, 3.9, 0.0], [0.85, 3.35, 0.02], [0.86, 3.05, 0.02]];
const RADN: V3[] = [[0.74, 5.42, 0.0], [0.76, 4.95, -0.12], [0.86, 4.5, 0.02], [0.92, 3.9, 0.02], [0.95, 3.35, 0.03]];
const SCI: V3[] = [[0.03, 3.75, -0.3], [0.2, 3.55, -0.32], [0.33, 3.4, -0.22], [0.36, 3.0, -0.14], [0.3, 2.3, -0.1], [0.27, 2.05, -0.14]];
const TIBN: V3[] = [[0.27, 2.05, -0.14], [0.27, 1.5, -0.12], [0.25, 0.6, -0.09], [0.22, 0.25, -0.06]];
const PERN: V3[] = [[0.27, 2.05, -0.14], [0.38, 1.82, -0.06], [0.33, 1.4, 0.06], [0.3, 0.5, 0.08], [0.26, 0.12, 0.25]];
const FEMN: V3[] = [[0.3, 3.62, 0.08], [0.34, 3.2, 0.1], [0.3, 2.6, 0.08]];
const VAG: V3[] = [[0.08, 6.38, -0.06], [0.1, 6.0, 0.02], [0.08, 5.6, 0.0], [0.06, 5.15, -0.05], [0.04, 4.7, -0.02], [0.02, 4.45, 0.08]];

/** điểm trên đường gấp khúc theo tỉ lệ độ dài u ∈ [0, 1] */
export function along(pts: V3[], u: number): V3 {
  const seg = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1], p[2] - pts[i][2]));
  let d = Math.max(0, Math.min(1, u)) * seg.reduce((a, b) => a + b, 0);
  for (let i = 0; i < seg.length; i++) {
    if (d <= seg[i] || i === seg.length - 1) {
      const t = seg[i] ? Math.min(1, d / seg[i]) : 0;
      const [a, b] = [pts[i], pts[i + 1]];
      return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    }
    d -= seg[i];
  }
  return pts[pts.length - 1];
}
const add = (p: V3, d: V3): V3 => [p[0] + d[0], p[1] + d[1], p[2] + d[2]];
/** nhánh ngắn mọc từ điểm u của dây chính, đi theo các bước dời d1, d2… */
const sprout = (main: V3[], u: number, r: number, ...steps: V3[]): Twig => {
  const pts: V3[] = [along(main, u)];
  for (const d of steps) pts.push(add(pts[pts.length - 1], d));
  return {pts, r, taper: 0.6};
};
/** một ngón: dây thần kinh ngón đi dọc hai bờ ngón tới đầu ngón */
const digit = (from: V3, x: number, palmY: number, tipY: number, z: number, r = 0.0062): Twig[] =>
  [-0.011, 0.011].map((dx) => ({pts: [from, [x + dx * 0.4, palmY + 0.05, z + 0.006], [x + dx, palmY, z], [x + dx, (palmY + tipY) / 2, z - 0.004], [x + dx * 0.8, tipY, z - 0.008]], r, taper: 0.55}));

const NERVE_TWIGS: Record<string, TwigSet> = {
  // 31 đôi rễ thần kinh tủy (8 cổ, 12 ngực, 5 thắt lưng, 5 cùng, 1 cụt) và hạch rễ sau; dưới đốt thắt lưng I–II là đuôi ngựa
  spinal_cord: (() => {
    const twigs: Twig[] = [];
    const knots: Knot[] = [];
    for (let i = 0; i < 21; i++) {
      const p = along(CORD, 0.1 + (0.9 * i) / 20);
      const dz = 0.03;
      const g: V3 = [0.075, p[1] - 0.035, p[2] + dz];
      twigs.push({pts: [[0.012, p[1] + 0.012, p[2] - 0.012], [0.04, p[1] - 0.005, p[2] - 0.004], g], r: 0.0055, taper: 0.2}); // rễ sau
      twigs.push({pts: [[0.012, p[1] - 0.012, p[2] + 0.014], [0.045, p[1] - 0.025, p[2] + 0.03], g], r: 0.005, taper: 0.2}); // rễ trước
      twigs.push({pts: [g, [0.13, p[1] - 0.07, p[2] + dz + 0.05], [0.17, p[1] - 0.1, p[2] + dz + 0.1]], r: 0.0075, taper: 0.5}); // dây thần kinh tủy
      knots.push({at: g, r: 0.014});
    }
    // đuôi ngựa: rễ thắt lưng – cùng – cụt chạy thẳng xuống trong ống sống rồi tỏa ra
    for (let i = 0; i < 6; i++) twigs.push({pts: [[0.006 * i, 4.42, -0.18], [0.01 + 0.008 * i, 4.05, -0.23], [0.015 + 0.012 * i, 3.75 - 0.02 * i, -0.3]], r: 0.0045, taper: 0.3});
    return {twigs, knots};
  })(),
  // đám rối cánh tay: 5 rễ (C5–T1) → 3 thân (trên, giữa, dưới) → các ngành → 3 bó (ngoài, sau, trong); thêm dây cơ bì, dây mũ
  brachial_plexus: (() => {
    const U: V3 = [0.3, 5.78, -0.05];
    const M: V3 = [0.31, 5.7, -0.06];
    const L: V3 = [0.31, 5.61, -0.07];
    const lat: V3 = [0.56, 5.6, 0.03];
    const post: V3 = [0.57, 5.55, -0.07];
    const med: V3 = [0.58, 5.5, 0.0];
    const end: V3 = [0.74, 5.42, 0.0];
    const root = (y: number, to: V3): Twig => ({pts: [[0.015, y, along(CORD, (6.36 - y) / 1.96)[2]], [0.14, (y + to[1]) / 2 + 0.01, -0.07], to], r: 0.011, taper: 0.15});
    return {
      twigs: [
        root(5.98, U), root(5.9, U), root(5.82, M), root(5.74, L), root(5.66, L),
        {pts: [U, [0.44, 5.7, 0.0], lat], r: 0.01}, {pts: [U, [0.44, 5.66, -0.07], post], r: 0.009},
        {pts: [M, [0.45, 5.64, -0.02], lat], r: 0.009}, {pts: [M, [0.45, 5.6, -0.08], post], r: 0.009},
        {pts: [L, [0.45, 5.55, -0.04], med], r: 0.01}, {pts: [L, [0.46, 5.54, -0.09], post], r: 0.008},
        {pts: [lat, [0.66, 5.5, 0.03], end], r: 0.011}, {pts: [post, [0.67, 5.46, -0.05], end], r: 0.011}, {pts: [med, [0.67, 5.45, 0.0], end], r: 0.011},
        // dây cơ bì: xuyên cơ quạ – cánh tay, xuống mặt trước cánh tay (cơ nhị đầu), tận hết thành dây bì cẳng tay ngoài
        {pts: [lat, [0.72, 5.3, 0.1], [0.8, 4.9, 0.12], [0.86, 4.45, 0.11], [0.92, 4.0, 0.08], [0.96, 3.5, 0.06]], r: 0.009, taper: 0.6},
        // dây mũ: vòng quanh cổ phẫu thuật xương cánh tay ra cơ delta
        {pts: [post, [0.7, 5.45, -0.1], [0.8, 5.48, -0.08], [0.86, 5.52, 0.0], [0.84, 5.55, 0.07]], r: 0.008, taper: 0.5},
        // dây ngực dài (xuống thành ngực bên, cơ răng trước) và dây trên vai
        {pts: [[0.25, 5.76, -0.06], [0.4, 5.4, -0.08], [0.48, 5.0, -0.05], [0.5, 4.6, -0.02]], r: 0.006, taper: 0.5},
        {pts: [U, [0.45, 5.78, -0.1], [0.6, 5.72, -0.16]], r: 0.006, taper: 0.5},
      ],
    };
  })(),
  // dây giữa: nhánh cơ gập ở cẳng tay, dây gian cốt trước, nhánh mô cái và dây ngón cho ngón cái, trỏ, giữa, nửa ngón nhẫn
  median_n: (() => {
    const w: V3 = [0.92, 3.05, 0.045];
    return {
      twigs: [
        sprout(MEDN, 0.55, 0.007, [0.03, -0.12, 0.03], [0.02, -0.15, 0.0]),
        sprout(MEDN, 0.62, 0.007, [-0.04, -0.1, 0.02], [-0.01, -0.15, 0.0]),
        sprout(MEDN, 0.66, 0.006, [0.0, -0.2, -0.04], [0.01, -0.25, -0.01]),
        sprout(MEDN, 0.75, 0.006, [0.04, -0.1, 0.02]),
        {pts: [w, [0.97, 3.0, 0.06], [1.01, 2.97, 0.05]], r: 0.006, taper: 0.5}, // nhánh mô cái
        ...digit(w, 1.03, 2.98, 2.88, 0.04), ...digit(w, 0.98, 2.92, 2.78, 0.045), ...digit(w, 0.935, 2.92, 2.75, 0.045),
        {pts: [w, [0.905, 2.97, 0.05], [0.9, 2.92, 0.045], [0.897, 2.8, 0.04], [0.895, 2.77, 0.035]], r: 0.0058, taper: 0.55},
      ],
    };
  })(),
  // dây trụ: nhánh cơ (gấp cổ tay trụ), nhánh mu tay, nhánh nông – sâu ở bàn tay, dây ngón cho ngón út và nửa ngón nhẫn
  ulnar_n: (() => {
    const w: V3 = [0.86, 3.05, 0.025];
    return {
      twigs: [
        sprout(ULNN, 0.6, 0.006, [-0.04, -0.12, 0.02], [-0.01, -0.12, 0.0]),
        sprout(ULNN, 0.78, 0.006, [0.0, -0.1, -0.05], [0.04, -0.1, -0.02], [0.04, -0.06, 0.0]), // nhánh mu tay
        {pts: [w, [0.9, 2.98, 0.0], [0.95, 2.94, 0.0]], r: 0.0055, taper: 0.5}, // nhánh sâu
        ...digit(w, 0.855, 2.94, 2.82, 0.035), {pts: [w, [0.882, 2.97, 0.04], [0.887, 2.92, 0.04], [0.89, 2.8, 0.035], [0.892, 2.77, 0.03]], r: 0.0058, taper: 0.55},
      ],
    };
  })(),
  // dây quay: nhánh cơ tam đầu, cơ duỗi; dây gian cốt sau; nhánh nông ra mu bàn tay và mu các ngón phía ngón cái
  radial_n: (() => {
    const s: V3 = [0.95, 3.35, 0.03];
    return {
      twigs: [
        sprout(RADN, 0.15, 0.007, [0.03, -0.12, -0.06], [0.02, -0.15, -0.02]),
        sprout(RADN, 0.28, 0.007, [0.04, -0.15, -0.05]),
        sprout(RADN, 0.62, 0.007, [-0.03, -0.15, -0.06], [-0.01, -0.3, -0.01], [0.0, -0.2, 0.0]), // gian cốt sau
        {pts: [s, [0.98, 3.2, 0.0], [1.0, 3.06, -0.02], [1.03, 2.95, -0.015], [1.04, 2.9, -0.01]], r: 0.007, taper: 0.6},
        {pts: [[0.98, 3.2, 0.0], [0.99, 3.05, -0.025], [0.985, 2.93, -0.02], [0.98, 2.85, -0.015]], r: 0.006, taper: 0.6},
        {pts: [[0.98, 3.2, 0.0], [0.96, 3.04, -0.025], [0.94, 2.92, -0.02], [0.935, 2.84, -0.015]], r: 0.0055, taper: 0.6},
      ],
    };
  })(),
  // dây gian sườn: nhánh bì ngoài (đường nách giữa) và nhánh bì trước (cạnh xương ức) của mỗi đôi; 5 đôi dưới đi tiếp vào thành bụng
  intercostal: (() => {
    const twigs: Twig[] = [];
    for (let i = 0; i < 11; i++) {
      const y = 5.55 - i * 0.1;
      const a = 0.3 + 0.025 * Math.min(i, 6);
      const pt = (t: number): V3 => [a * Math.sin((t * Math.PI) / 180) + 0.03, y - (0.004 * t) / 10 - 0.15 * (t / 150) ** 1.4, -0.12 + (0.3 + 0.012 * i) * -Math.cos((t * Math.PI) / 180) + 0.06];
      const lat = pt(80);
      twigs.push({pts: [lat, add(lat, [0.06, -0.02, -0.03]), add(lat, [0.08, -0.06, -0.06])], r: 0.0055, taper: 0.5});
      twigs.push({pts: [lat, add(lat, [0.06, -0.02, 0.04]), add(lat, [0.07, -0.05, 0.09])], r: 0.0055, taper: 0.5});
      const end = pt(145);
      if (i >= 6) twigs.push({pts: [end, [end[0] * 0.6, end[1] - 0.1, end[2] + 0.04], [0.08, end[1] - 0.22, end[2] + 0.05]], r: 0.007, taper: 0.5});
      else twigs.push({pts: [end, add(end, [-0.04, -0.01, 0.05]), add(end, [0.0, -0.02, 0.08])], r: 0.005, taper: 0.5});
    }
    return {twigs};
  })(),
  // đám rối thắt lưng: rễ L1–L4, dây chậu – hạ vị, chậu – bẹn, sinh dục – đùi, bì đùi ngoài, dây bịt
  lumbar_plexus: {
    twigs: [
      ...[0, 1, 2, 3].map((i): Twig => ({pts: [[0.012, 4.3 - 0.09 * i, -0.21 - 0.02 * i], [0.08, 4.15 - 0.08 * i, -0.16], [0.16, 3.97 - 0.03 * i, -0.1]], r: 0.009, taper: 0.2})),
      {pts: [[0.1, 4.2, -0.17], [0.35, 4.05, -0.06], [0.42, 3.85, 0.12], [0.25, 3.72, 0.3]], r: 0.007, taper: 0.5},
      {pts: [[0.12, 4.12, -0.15], [0.36, 3.95, -0.02], [0.38, 3.75, 0.18], [0.18, 3.6, 0.32]], r: 0.007, taper: 0.5},
      {pts: [[0.14, 4.02, -0.12], [0.16, 3.8, 0.0], [0.17, 3.6, 0.12], [0.14, 3.42, 0.2]], r: 0.006, taper: 0.5},
      {pts: [[0.18, 3.95, -0.1], [0.36, 3.75, 0.0], [0.42, 3.58, 0.12], [0.44, 3.2, 0.14], [0.42, 2.8, 0.13]], r: 0.007, taper: 0.6},
      {pts: [[0.16, 3.95, -0.1], [0.18, 3.65, 0.0], [0.22, 3.4, 0.05], [0.24, 3.1, 0.06], [0.23, 2.8, 0.04]], r: 0.008, taper: 0.5}, // dây bịt
    ],
  },
  // dây đùi: chùm nhánh cơ tứ đầu và cơ may, nhánh bì trước đùi; dây hiển chạy mặt trong cẳng chân tới bờ trong bàn chân
  femoral_n: {
    twigs: [
      sprout(FEMN, 0.18, 0.007, [0.08, -0.25, 0.05], [0.02, -0.3, 0.0]),
      sprout(FEMN, 0.22, 0.007, [0.03, -0.35, 0.07], [0.0, -0.3, 0.0]),
      sprout(FEMN, 0.25, 0.007, [-0.06, -0.3, 0.05], [-0.02, -0.3, 0.0]),
      sprout(FEMN, 0.35, 0.006, [0.1, -0.2, 0.03], [0.04, -0.3, 0.0]),
      sprout(FEMN, 0.3, 0.006, [-0.02, -0.4, 0.08], [0.0, -0.35, 0.0]),
      {pts: [along(FEMN, 0.4), [0.27, 3.0, 0.07], [0.23, 2.5, 0.04], [0.2, 2.0, 0.0], [0.19, 1.2, -0.01], [0.19, 0.5, 0.0], [0.18, 0.18, 0.08], [0.18, 0.12, 0.22]], r: 0.0075, taper: 0.5}, // dây hiển
    ],
  },
  // dây hông to: rễ L4–S3 (đám rối cùng), dây mông trên – dưới, dây bì đùi sau, nhánh cơ ụ ngồi – cẳng chân
  sciatic_n: {
    twigs: [
      ...[0, 1, 2, 3, 4].map((i): Twig => ({pts: [[0.015, 4.0 - 0.07 * i, -0.28 - 0.01 * i], [0.1, 3.75 - 0.04 * i, -0.3], [0.2, 3.56, -0.32]], r: 0.012, taper: 0.2})),
      {pts: [[0.2, 3.58, -0.32], [0.32, 3.65, -0.34], [0.44, 3.62, -0.3]], r: 0.008, taper: 0.5},
      {pts: [[0.22, 3.52, -0.33], [0.32, 3.45, -0.36], [0.4, 3.4, -0.32]], r: 0.008, taper: 0.5},
      {pts: [[0.22, 3.5, -0.33], [0.26, 3.1, -0.24], [0.27, 2.6, -0.2], [0.26, 2.0, -0.2], [0.26, 1.6, -0.18]], r: 0.0065, taper: 0.5},
      sprout(SCI, 0.55, 0.008, [-0.06, -0.15, -0.03], [-0.02, -0.2, 0.0]),
      sprout(SCI, 0.65, 0.008, [0.06, -0.15, -0.03], [0.02, -0.2, 0.0]),
      sprout(SCI, 0.75, 0.007, [-0.05, -0.2, -0.02]),
    ],
  },
  // dây chày: nhánh cơ bụng chân, cơ dép; dây bắp chân (mặt sau, bờ ngoài bàn chân); dây gan chân trong – ngoài và dây ngón chân
  tibial_n: (() => {
    const a: V3 = [0.22, 0.25, -0.06];
    const mp: V3 = [0.2, 0.06, 0.05];
    const lp: V3 = [0.28, 0.05, 0.06];
    const toe = (from: V3, x: number): Twig => ({pts: [from, [x, 0.04, 0.3], [x, 0.045, 0.48], [x, 0.05, 0.6]], r: 0.0065, taper: 0.55});
    return {
      twigs: [
        sprout(TIBN, 0.08, 0.009, [0.06, -0.15, -0.06], [0.0, -0.25, -0.02]),
        sprout(TIBN, 0.1, 0.009, [-0.05, -0.15, -0.06], [0.0, -0.25, -0.02]),
        sprout(TIBN, 0.2, 0.007, [0.03, -0.25, -0.03], [0.0, -0.3, 0.0]),
        {pts: [[0.27, 1.95, -0.15], [0.26, 1.5, -0.16], [0.28, 0.8, -0.14], [0.31, 0.3, -0.1], [0.34, 0.12, -0.02], [0.36, 0.1, 0.2]], r: 0.007, taper: 0.5}, // dây bắp chân
        {pts: [a, [0.2, 0.12, -0.04], mp], r: 0.011, taper: 0.2},
        {pts: [a, [0.25, 0.1, -0.03], lp], r: 0.01, taper: 0.2},
        toe(mp, 0.16), toe(mp, 0.21), toe(mp, 0.255), toe(lp, 0.3), toe(lp, 0.34),
      ],
    };
  })(),
  // dây mác chung: chia dây mác nông (mu bàn chân, các ngón) và dây mác sâu (cơ chày trước, kẽ ngón cái – ngón hai)
  peroneal_n: (() => {
    const e: V3 = [0.26, 0.12, 0.25];
    const toe = (x: number): Twig => ({pts: [e, [x, 0.13, 0.38], [x, 0.12, 0.5], [x, 0.11, 0.6]], r: 0.0058, taper: 0.55});
    return {
      twigs: [
        {pts: [along(PERN, 0.32), [0.31, 1.2, 0.08], [0.28, 0.8, 0.07], [0.25, 0.4, 0.08], [0.23, 0.16, 0.3], [0.2, 0.15, 0.5]], r: 0.0085, taper: 0.5}, // mác sâu
        sprout(PERN, 0.35, 0.007, [0.05, -0.2, 0.0], [0.0, -0.25, 0.0]),
        sprout(PERN, 0.42, 0.006, [-0.04, -0.2, 0.0]),
        toe(0.19), toe(0.24), toe(0.29), toe(0.33),
      ],
    };
  })(),
  // các dây thần kinh não khác (mô hình chỉ có dây thị giác): I khứu giác, III–IV–VI vận nhãn, V sinh ba (3 nhánh), VII mặt (5 nhánh),
  // VIII tiền đình – ốc tai, IX thiệt hầu, XII hạ thiệt, XI phụ
  cranial: (() => {
    const bs: V3 = [0.03, 6.4, -0.05];
    const v: V3 = [0.12, 6.42, 0.06];
    const pes: V3 = [0.27, 6.36, 0.12];
    return {
      twigs: [
        {pts: [[0.02, 6.48, 0.08], [0.025, 6.49, 0.2], [0.025, 6.5, 0.3]], r: 0.009, taper: 0.3},
        ...[-0.012, 0, 0.012].map((d): Twig => ({pts: [[0.025, 6.5, 0.3], [0.025 + d, 6.47, 0.34], [0.025 + d * 1.5, 6.42, 0.36]], r: 0.003})),
        {pts: [bs, [0.06, 6.44, 0.1], [0.1, 6.46, 0.24]], r: 0.005}, {pts: [bs, [0.08, 6.43, 0.1], [0.14, 6.48, 0.25]], r: 0.004}, {pts: [bs, [0.07, 6.41, 0.08], [0.15, 6.45, 0.26]], r: 0.004},
        {pts: [bs, [0.08, 6.41, 0.0], v], r: 0.011},
        {pts: [v, [0.12, 6.52, 0.26], [0.11, 6.68, 0.32], [0.1, 6.82, 0.3]], r: 0.006, taper: 0.5},
        {pts: [v, [0.16, 6.42, 0.24], [0.17, 6.38, 0.32]], r: 0.006, taper: 0.5},
        {pts: [v, [0.16, 6.32, 0.14], [0.14, 6.2, 0.26], [0.07, 6.14, 0.3]], r: 0.0065, taper: 0.5},
        {pts: [bs, [0.15, 6.4, -0.04], [0.25, 6.38, 0.02], pes], r: 0.008},
        {pts: [pes, [0.27, 6.5, 0.18], [0.24, 6.66, 0.22]], r: 0.005, taper: 0.5},
        {pts: [pes, [0.28, 6.44, 0.22], [0.24, 6.46, 0.3]], r: 0.005, taper: 0.5},
        {pts: [pes, [0.27, 6.34, 0.24], [0.2, 6.3, 0.32]], r: 0.005, taper: 0.5},
        {pts: [pes, [0.24, 6.24, 0.22], [0.15, 6.14, 0.3]], r: 0.005, taper: 0.5},
        {pts: [pes, [0.24, 6.16, 0.12], [0.2, 6.0, 0.12]], r: 0.005, taper: 0.5},
        {pts: [bs, [0.15, 6.4, -0.08], [0.27, 6.43, -0.04]], r: 0.007},
        {pts: [bs, [0.08, 6.32, -0.02], [0.08, 6.24, 0.12], [0.05, 6.22, 0.22]], r: 0.005},
        {pts: [bs, [0.05, 6.3, 0.0], [0.07, 6.18, 0.12], [0.04, 6.16, 0.24]], r: 0.006},
        {pts: [[0.03, 6.36, -0.1], [0.12, 6.1, -0.12], [0.3, 5.82, -0.12], [0.55, 5.66, -0.12]], r: 0.006, taper: 0.4},
      ],
      knots: [{at: v, r: 0.024}],
    };
  })(),
  // dây lang thang: nhánh quặt ngược thanh quản, nhánh tim, nhánh phổi, nhánh dạ dày – đám rối tạng
  vagus: {
    twigs: [
      {pts: [along(VAG, 0.55), [0.07, 5.0, 0.04], [0.04, 5.05, 0.07], [0.035, 5.4, 0.05], [0.03, 5.85, 0.04]], r: 0.005},
      sprout(VAG, 0.6, 0.005, [-0.04, -0.12, 0.08], [-0.06, -0.1, 0.04]),
      sprout(VAG, 0.68, 0.005, [-0.05, -0.08, 0.1], [-0.05, -0.06, 0.04]),
      sprout(VAG, 0.72, 0.005, [0.1, -0.05, -0.02], [0.08, -0.06, 0.0]),
      sprout(VAG, 0.8, 0.005, [0.12, -0.04, 0.0], [0.08, -0.08, 0.02]),
      {pts: [VAG[VAG.length - 1], [0.0, 4.3, 0.14], [-0.06, 4.15, 0.18]], r: 0.006, taper: 0.4},
      {pts: [VAG[VAG.length - 1], [0.05, 4.3, 0.15], [0.1, 4.12, 0.16]], r: 0.006, taper: 0.4},
      {pts: [VAG[VAG.length - 1], [0.02, 4.25, 0.1], [0.0, 4.0, 0.1]], r: 0.006, taper: 0.4},
    ],
  },
};

/** Lưới gộp các nhánh của một bộ phận (cả hai bên trái – phải) hoặc null nếu bộ phận không có nhánh thêm. */
export function nerveTwigGeometry(id: string, color?: [number, number, number]): THREE.BufferGeometry | null {
  const set = NERVE_TWIGS[id];
  if (!set) return null;
  const parts: THREE.BufferGeometry[] = [];
  for (const sx of [1, -1]) {
    const m = (p: V3): V3 => [p[0] * sx, p[1], p[2]];
    for (const t of set.twigs) {
      const tp = t.taper ?? 0;
      parts.push(vtubeGeo(t.pts.map(m), (u) => t.r * (1 - tp * u), {segs: Math.max(6, t.pts.length * 4), radial: 6, caps: true}));
    }
    for (const k of set.knots ?? []) {
      const g = new THREE.SphereGeometry(k.r, 10, 8);
      const [x, y, z] = m(k.at);
      g.translate(x, y, z);
      parts.push(g);
    }
  }
  const g = mergeTubes(parts);
  // mô hình GLB tô bằng màu đỉnh (vật liệu vertexColors): nhánh thêm mang cùng màu với dây gốc, không thì ra đen
  if (color) {
    const n = g.attributes.position.count;
    const c = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) c.set(color, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  }
  return g;
}

/** gộp nhiều lưới (vị trí, pháp tuyến, chỉ số) thành một */
function mergeTubes(gs: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const pos: number[] = [];
  const nor: number[] = [];
  const idx: number[] = [];
  for (const g of gs) {
    const base = pos.length / 3;
    const p = g.attributes.position as THREE.BufferAttribute;
    if (!g.attributes.normal) g.computeVertexNormals();
    const n = g.attributes.normal as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      pos.push(p.getX(i), p.getY(i), p.getZ(i));
      nor.push(n.getX(i), n.getY(i), n.getZ(i));
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) idx.push(base + g.index.getX(i));
    else for (let i = 0; i < p.count; i++) idx.push(base + i);
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setIndex(idx);
  out.computeBoundingSphere();
  return out;
}

/** số bộ phận có nhánh thêm (cho kiểm thử) */
export const NERVE_TWIG_IDS = Object.keys(NERVE_TWIGS);
