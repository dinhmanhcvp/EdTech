import type {P, PresetSpec, Shape} from './types';
import {coulomb as micro, C, arrow, batteryV, box, deg, dot, f1, f2, f3, gripMark, ln, miniGraph, poly, rad, resistor, ring, seeded, gauss, tick, txt, vec} from './sceneKit';

/** con chạy biến trở dưới điện trở (cx, cy) dài len: vị trí theo R trong [1, 50] Ω, kèm dấu cầm cho bảng phấn */
const rheostat = (cx: number, cy: number, len: number, R: number): Shape[] => {
  const x = cx - len / 2 + ((R - 1) / 49) * len;
  return [ln(x, cy + 8, x, cy + 20, {stroke: '#4A4F58', w: 1.6}), poly([[x, cy + 8], [x - 5, cy + 16], [x + 5, cy + 16]], {fill: '#4A4F58'}), gripMark(x, cy + 18)];
};
import {lorentzAngle} from './physKit';
import {electromagnet} from './electromagnetField';
import {drawElectromagnet, EM_VIEW, emGripAt} from './electromagnetDraw';

// ------------------------------------------------------------------ công thức (xuất để kiểm thử)
export const K_COULOMB = 9e9;
/** Lực Coulomb giữa hai điện tích (µC) cách nhau d (m): dương = đẩy. */
export const coulomb = (q1uC: number, q2uC: number, d: number) => (K_COULOMB * q1uC * 1e-6 * q2uC * 1e-6) / (d * d);
export function circuit(mode: string, E: number, r: number, R1: number, R2: number) {
  const Rn = mode === 'parallel' ? (R1 * R2) / (R1 + R2) : R1 + R2;
  const I = E / (Rn + r);
  const U = E - I * r;
  return {Rn, I, U, P: U * I, H: U / E};
}
export const lorentzRadius = (vMs: number, BT: number) => (9.109e-31 * vMs) / (1.602e-19 * BT);
export const lorentzPeriod = (BT: number) => (2 * Math.PI * 9.109e-31) / (1.602e-19 * BT);
export const wireField = (I: number, rM: number) => (4e-7 * Math.PI * I) / (2 * Math.PI * rM);
export const wireForcePerLength = (I1: number, I2: number, dM: number) => (4e-7 * Math.PI * I1 * I2) / (2 * Math.PI * dM);
export const emfPeak = (N: number, B: number, Scm2: number, f: number) => N * B * (Scm2 * 1e-4) * 2 * Math.PI * f;
export {electromagnet};
/** Khoảng cách tiếp cận gần nhất (fm) của hạt α động năng E (MeV) tới hạt nhân Z. */
export const closestApproach = (Z: number, EMeV: number) => (1.44 * 2 * Z) / EMeV;
/** Góc tán xạ Rutherford (độ) với tham số va chạm b (fm). */
export const scatterAngle = (d0: number, b: number) => 2 * deg(Math.atan(d0 / (2 * b)));
export const chainPopulation = (k: number, g: number) => Math.pow(k, g);
export const effectiveK = (k0: number, rodPct: number) => k0 * (1 - 0.5 * (rodPct / 100));
export const criticalRod = (k0: number) => Math.max(0, Math.min(100, ((1 - 1 / k0) / 0.5) * 100));
export const idealGasPressure = (N: number, T: number, V: number) => (N * T) / V;
export const vRmsN2 = (T: number) => Math.sqrt((3 * 8.314 * T) / 0.028);

/** Tích phân quỹ đạo hạt α trong trường Coulomb (đơn vị fm, tốc độ ban đầu 1). */
export function alphaPath(d0: number, b: number, steps = 1400): [number, number][] {
  let x = -150;
  let y = b;
  let vx = 1;
  let vy = 0;
  const dt = 0.25;
  const out: [number, number][] = [[x, y]];
  for (let i = 0; i < steps; i++) {
    const r2 = x * x + y * y;
    const r = Math.sqrt(r2);
    if (r < 1.5) break;
    const a = d0 / (2 * r2);
    vx += (a * x) / r * dt;
    vy += (a * y) / r * dt;
    x += vx * dt;
    y += vy * dt;
    if (i % 4 === 0) out.push([x, y]);
    if (Math.abs(x) > 160 || Math.abs(y) > 160) break;
  }
  return out;
}

/** Đường sức điện, điểm nào cũng theo chiều E (từ dương sang âm). Vẽ từ phía dấu có tổng điện tích lớn hơn, số đường tỉ lệ với độ lớn điện tích để mật độ đường so sánh được. */
export function fieldLines(charges: {x: number; y: number; q: number}[], bounds: [number, number, number, number], perCharge = 12): [number, number][][] {
  const E = (x: number, y: number): [number, number] => {
    let ex = 0;
    let ey = 0;
    for (const c of charges) {
      const dx = x - c.x;
      const dy = y - c.y;
      const r2 = dx * dx + dy * dy + 1;
      const r = Math.sqrt(r2);
      ex += (c.q * dx) / (r2 * r);
      ey += (c.q * dy) / (r2 * r);
    }
    return [ex, ey];
  };
  const sign = charges.reduce((s, c) => s + c.q, 0) < 0 ? -1 : 1;
  const sources = charges.filter((c) => c.q * sign > 0);
  const lines: [number, number][][] = [];
  for (const c of sources) {
    const n = Math.max(4, Math.round((perCharge * Math.abs(c.q)) / 2));
    for (let i = 0; i < n; i++) {
      // lệch nửa bước: không đường nào nằm đúng trục nối, chỗ hai điện tích cùng dấu triệt tiêu nhau
      const a = (2 * Math.PI * (i + 0.5)) / n;
      let x = c.x + 10 * Math.cos(a);
      let y = c.y + 10 * Math.sin(a);
      const pts: [number, number][] = [[x, y]];
      for (let s = 0; s < 500; s++) {
        const [ex, ey] = E(x, y);
        const m = Math.hypot(ex, ey) || 1;
        x += (sign * 4 * ex) / m;
        y += (sign * 4 * ey) / m;
        pts.push([x, y]);
        if (x < bounds[0] || x > bounds[2] || y < bounds[1] || y > bounds[3]) break;
        if (charges.some((o) => o !== c && o.q * sign < 0 && Math.hypot(x - o.x, y - o.y) < 9)) break;
      }
      lines.push(sign > 0 ? pts : pts.reverse());
    }
  }
  return lines;
}

/** Vị trí phản xạ qua hai thành của hộp [0, W] sau quãng đường s. */
export const bounce = (s: number, W: number) => {
  const m = ((s % (2 * W)) + 2 * W) % (2 * W);
  return m <= W ? m : 2 * W - m;
};

const loopPoint = (pts: [number, number][], u: number): [number, number] => {
  const lens = pts.slice(1).map((q, i) => Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1]));
  const total = lens.reduce((a, b) => a + b, 0);
  let d = (((u % 1) + 1) % 1) * total;
  for (let i = 0; i < lens.length; i++) {
    if (d <= lens[i]) return [pts[i][0] + ((pts[i + 1][0] - pts[i][0]) * d) / lens[i], pts[i][1] + ((pts[i + 1][1] - pts[i][1]) * d) / lens[i]];
    d -= lens[i];
  }
  return pts[0];
};

/** nửa khoảng cách hai điện tích trên hình (px); chừa chỗ hai bên cho mũi tên lực đẩy */
export const chargeHalf = (d: number) => 25 + d * 170;

export const LY_SCENE2_PRESETS: Record<string, PresetSpec> = {
  PHYS_ELECTRIC_FIELD: {
    family: 'SCENE_LAB',
    engine: 'PHYSICS',
    title: 'Điện trường, đường sức và định luật Coulomb',
    question: 'Trước khi đổi khoảng cách: em đoán tăng gấp đôi khoảng cách thì lực Coulomb còn bao nhiêu? Sau khi thử: ghi F em đọc được ở ba khoảng cách của em. Một bạn nói "điện tích lớn hơn chịu lực lớn hơn điện tích nhỏ" — số liệu của em và định luật 3 Newton phản biện thế nào?',
    keywords: /dinh luat coulomb|\bcoulomb\b|duong suc dien|dien truong deu|cuong do dien truong|dien tich diem|luc tuong tac tinh dien/,
    examples: ['định luật Coulomb', 'đường sức điện', 'cường độ điện trường', 'điện tích điểm'],
    data: {
      viewBox: [560, 320],
      sliders: [
        {key: 'q1', label: 'Điện tích q₁', unit: 'µC', min: -5, max: 5, step: 1, value: 3},
        {key: 'q2', label: 'Điện tích q₂', unit: 'µC', min: -5, max: 5, step: 1, value: -3},
        {key: 'd', label: 'Khoảng cách', unit: 'm', min: 0.2, max: 1, step: 0.05, value: 0.5},
      ],
      // bảng phấn: cầm điện tích q₂ kéo xa gần (vị trí tính thẳng, không gọi lại hình vẽ có lần đường sức)
      grip: {key: 'd', at: (p) => [280 + chargeHalf(p.d), 160]},
      draw: (p) => {
        const half = chargeHalf(p.d);
        const cs = [{x: 280 - half, y: 160, q: p.q1}, {x: 280 + half, y: 160, q: p.q2}].filter((c) => c.q !== 0);
        const out: Shape[] = [];
        // quầng sáng quanh hạt: điện tích càng lớn quầng càng rộng
        for (const c of cs) out.push({t: 'circle', cx: c.x, cy: 160, r: 24 + 9 * Math.abs(c.q), fill: c.q > 0 ? C.red : C.blue, grad: c.q > 0 ? ['rgba(217,72,28,0.34)', 'rgba(217,72,28,0)'] : ['rgba(36,89,201,0.32)', 'rgba(36,89,201,0)'], gdir: 'r', o: 0.85});
        for (const pts of fieldLines(cs, [10, 10, 550, 310], 12)) {
          out.push(poly(pts, {stroke: '#7C93C9', w: 1.4, close: false}));
          const k = Math.floor(pts.length / 2);
          if (pts.length < 12) continue;
          const [[x0, y0], [x1, y1]] = [pts[k - 2], pts[k + 2]];
          const a = Math.atan2(y1 - y0, x1 - x0);
          out.push(poly([0, 2.5, -2.5].map((z, i): [number, number] => [pts[k][0] + Math.cos(a + z) * (i ? 5 : 7), pts[k][1] + Math.sin(a + z) * (i ? 5 : 7)]), {fill: '#4A66AE', close: true}));
        }
        const F = coulomb(p.q1, p.q2, p.d);
        for (const [x, q, s, name] of [[280 - half, p.q1, -1, 'q₁'], [280 + half, p.q2, 1, 'q₂']] as const) {
          out.push(dot(x, 160, 15, q > 0 ? C.red : q < 0 ? C.blue : C.grey), txt(x, 166, q > 0 ? '+' : q < 0 ? '−' : '0', {fill: '#fff', size: 18, bold: true}), txt(x, 196, `${name} = ${micro(q)}`, {size: 13, bold: true, halo: true}));
          if (!F) continue;
          // hai lực trực đối: luôn dài bằng nhau dù hai điện tích khác nhau
          const u = F > 0 ? s : -s;
          const L = Math.min(22 + 20 * Math.sqrt(Math.abs(F)), F > 0 ? 70 : half - 24);
          out.push(vec(x + u * 16, 160, x + u * (16 + L), 160, C.green, 4), txt(x + u * (16 + L / 2), 148, 'F', {size: 14, bold: true, fill: C.green, halo: true}));
        }
        const [l, r] = [280 - half, 280 + half];
        out.push(ln(l, 292, r, 292, {stroke: C.ink, w: 1.4}), ln(l, 286, l, 298, {stroke: C.ink, w: 1.4}), ln(r, 286, r, 298, {stroke: C.ink, w: 1.4}), txt(280, 286, `r = ${f2(p.d)} m`, {size: 13, bold: true, halo: true}));
        return out;
      },
      readouts: [
        {label: 'Lực Coulomb F = k|q₁q₂|/r²', value: (p) => `${f2(Math.abs(coulomb(p.q1, p.q2, p.d)))} N`},
        {label: 'Tương tác', value: (p) => (p.q1 * p.q2 > 0 ? 'đẩy nhau (cùng dấu)' : p.q1 * p.q2 < 0 ? 'hút nhau (trái dấu)' : 'không tương tác')},
        {label: 'Khi khoảng cách tăng gấp đôi lực còn', value: (p) => `${f3(Math.abs(coulomb(p.q1, p.q2, 2 * p.d)))} N${p.q1 * p.q2 ? ' (giảm 4 lần)' : ''}`},
      ],
      tell: (p) => {
        if (!p.q1 && !p.q2) return 'Cả hai hạt đều không mang điện nên quanh chúng không có điện trường, không hạt nào bị hút hay đẩy.';
        const one = p.q1 || p.q2;
        if (!p.q1 || !p.q2) return `Chỉ hạt bên ${p.q1 ? 'trái' : 'phải'} mang điện ${one > 0 ? 'dương, đường sức tỏa thẳng ra mọi phía như gai nhím' : 'âm, đường sức từ mọi phía chụm thẳng vào nó'}. Hạt kia không mang điện nên không có lực điện.`;
        const F = Math.abs(coulomb(p.q1, p.q2, p.d));
        const how = F > 0.8 ? 'rất mạnh' : F < 0.08 ? 'rất yếu' : 'vừa phải';
        const same = Math.abs(p.q1) === Math.abs(p.q2) ? 'Hai lực dài bằng nhau, ngược chiều' : 'Dù điện tích lớn nhỏ khác nhau, hai lực vẫn bằng nhau, ngược chiều';
        return p.q1 * p.q2 < 0 ? `Hạt ${p.q1 > 0 ? 'trái dương, hạt phải âm' : 'trái âm, hạt phải dương'} nên hút nhau ${how}, đường sức cong từ hạt dương sang hạt âm. ${same}.` : `Hai hạt cùng ${p.q1 > 0 ? 'dương' : 'âm'} nên đẩy nhau ${how}, đường sức hai bên uốn né nhau, chừa một khoảng trống ở giữa. ${same}.`;
      },
      note: 'Đường sức đi ra từ điện tích dương, đi vào điện tích âm, không cắt nhau; chỗ đường sức dày điện trường mạnh. Điện tích lớn gấp đôi thì vẽ số đường gấp đôi.',
    },
  },

  PHYS_DC_CIRCUIT: {
    family: 'SCENE_LAB',
    engine: 'PHYSICS',
    title: 'Mạch điện một chiều: định luật Ohm cho toàn mạch',
    question: 'Trước khi đổi cách mắc: em đoán mắc song song thì dòng mạch chính tăng hay giảm? Sau khi thử: ghi I và U hai cực em đọc được khi nối tiếp và song song. Bạn em nói "hiệu điện thế hai cực pin luôn bằng suất điện động" — số liệu nào của em bác bỏ, và khi nào câu đó mới đúng?',
    keywords: /mach dien mot chieu|dinh luat ohm|dinh luat om|ohm cho toan mach|suat dien dong|dien tro trong cua nguon|mach noi tiep|mach song song|cong suat tieu thu|hieu suat cua nguon/,
    examples: ['định luật Ohm cho toàn mạch', 'suất điện động và điện trở trong', 'mạch nối tiếp và song song'],
    data: {
      viewBox: [560, 320],
      flat: true,
      choices: [{key: 'mode', label: 'Mắc điện trở', value: 'series', options: [['series', 'Nối tiếp'], ['parallel', 'Song song']]}],
      grip: {key: 'R2'},
      sliders: [
        {key: 'E', label: 'Suất điện động E', unit: 'V', min: 1, max: 24, step: 0.5, value: 12},
        {key: 'r', label: 'Điện trở trong r', unit: 'Ω', min: 0, max: 5, step: 0.1, value: 1},
        {key: 'R1', label: 'R₁', unit: 'Ω', min: 1, max: 50, step: 1, value: 10},
        {key: 'R2', label: 'R₂', unit: 'Ω', min: 1, max: 50, step: 1, value: 20},
      ],
      time: {max: 10, loop: true, autoplay: true, label: 'Thời gian', unit: 's'},
      draw: (p, t, s) => {
        const c = circuit(s.mode, p.E, p.r, p.R1, p.R2);
        // sơ đồ mạch: nguồn (vạch dài là cực +) bên trái; dòng điện quy ước đi từ cực + qua mạch ngoài về cực −.
        // Song song: hai nhánh tách ở nút M, nhập lại ở nút N (trước đây vẽ hai điện trở trên cùng một dây, tức vẫn là nối tiếp).
        const wire = (pts: [number, number][]) => poly(pts, {stroke: '#B5651D', w: 2.4, close: false});
        const out: Shape[] = [];
        const paths: [number, number][][] = [];
        if (s.mode === 'series') {
          const loop: [number, number][] = [[60, 80], [300, 80], [300, 240], [60, 240], [60, 80]];
          paths.push(loop);
          out.push(wire(loop), ...resistor(135, 80, 54, '#D8C39A', `R₁ = ${f1(p.R1, 0)} Ω`), ...resistor(230, 80, 54, '#D8C39A', `R₂ = ${f1(p.R2, 0)} Ω`), ...rheostat(230, 80, 54, p.R2));
        } else {
          const up: [number, number][] = [[60, 104], [120, 104], [120, 60], [250, 60], [250, 104], [300, 104], [300, 240], [60, 240], [60, 104]];
          const down: [number, number][] = [[60, 104], [120, 104], [120, 148], [250, 148], [250, 104], [300, 104], [300, 240], [60, 240], [60, 104]];
          paths.push(up, down);
          out.push(wire(up), wire(down), ...resistor(185, 60, 54, '#D8C39A', `R₁ = ${f1(p.R1, 0)} Ω`), ...resistor(185, 148, 54, '#D8C39A', `R₂ = ${f1(p.R2, 0)} Ω`), ...rheostat(185, 148, 54, p.R2), dot(120, 104, 3.5, '#B5651D'), dot(250, 104, 3.5, '#B5651D'), txt(108, 96, 'M', {size: 11}), txt(262, 96, 'N', {size: 11}));
        }
        out.push(...batteryV(60, 172, true, 'E, r'));
        // hạt chạy theo chiều dòng điện quy ước, nhanh chậm theo I; nhánh song song chia SỐ hạt theo tỉ lệ dòng (I₁/I₂ = R₂/R₁)
        const total = 14;
        const share = s.mode === 'series' ? [total] : [Math.round((total * p.R2) / (p.R1 + p.R2)), total - Math.round((total * p.R2) / (p.R1 + p.R2))];
        paths.forEach((path, k) => {
          for (let i = 0; i < share[k]; i++) {
            const [x, y] = loopPoint(path, i / Math.max(1, share[k]) + (t * c.I) / 40 + k * 0.035);
            if (Math.abs(x - 60) < 1 && y > 150 && y < 194) continue; // không vẽ hạt đè lên kí hiệu nguồn
            out.push(dot(x, y, 3.2, C.red));
          }
        });
        out.push(arrow(210, 258, 150, 258, C.red, 1.6), txt(216, 262, 'chiều dòng điện I (từ cực + qua mạch ngoài về cực −)', {size: 10, fill: C.red, anchor: 'start'}));
        // đặc tuyến U = E − I r
        const gx = 340;
        const gy = 250;
        const Imax = p.r > 0 ? p.E / p.r : p.E / 0.5;
        const X = (i: number) => gx + (i / Imax) * 190;
        const Y = (u: number) => gy - (u / p.E) * 170;
        out.push(ln(gx, gy, gx + 200, gy, {stroke: C.ink}), ln(gx, gy, gx, gy - 180, {stroke: C.ink}), txt(gx + 200, gy + 14, 'I', {size: 11}), txt(gx - 8, gy - 182, 'U', {size: 11}), ln(X(0), Y(p.E), X(Imax), Y(p.E - Imax * p.r), {stroke: C.blue, w: 2.4}), dot(Math.min(X(c.I), gx + 190), Y(c.U), 5.5, C.red));
        return out;
      },
      readouts: [
        {label: 'Điện trở ngoài · dòng điện I = E/(R + r)', value: (p, _t, s) => {
          const c = circuit(s.mode, p.E, p.r, p.R1, p.R2);
          return `${f2(c.Rn)} Ω · ${f2(c.I)} A`;
        }},
        {label: 'Hiệu điện thế hai cực U = E − Ir', value: (p, _t, s) => `${f2(circuit(s.mode, p.E, p.r, p.R1, p.R2).U)} V`},
        {label: 'Công suất mạch ngoài · hiệu suất', value: (p, _t, s) => {
          const c = circuit(s.mode, p.E, p.r, p.R1, p.R2);
          return `${f2(c.P)} W · ${f1(100 * c.H)} %`;
        }},
      ],
      note: 'Công suất ngoài lớn nhất khi R = r (khi đó hiệu suất chỉ 50 %). Đường xanh: U giảm tuyến tính theo I với độ dốc −r.',
    },
  },

  PHYS_OSCILLOSCOPE: {
    family: 'SCENE_LAB',
    engine: 'PHYSICS',
    title: 'Dao động kí điện tử: đọc chu kì và biên độ',
    question: 'Trước khi đổi thang thời gian: em đoán một chu kì chiếm nhiều ô hơn hay ít ô hơn? Sau khi thử: ghi số ô một chu kì và điện áp đỉnh – đỉnh em đọc được ở hai thang. Một bạn đọc chu kì sai vì quên nhân với thang đo — em kiểm lại bằng số liệu nào?',
    keywords: /dao dong ky|dao dong ki|\boscilloscope\b|man hinh dao dong ky|time\/?div|thang thoi gian/,
    examples: ['dao động kí', 'đọc chu kì trên màn hình dao động kí', 'thang thời gian ms/div'],
    data: {
      viewBox: [560, 320],
      flat: true,
      grip: {
        key: 'td', name: 'núm TIME/DIV', at: (p) => [430 + 24 * p.td, 78], show: () => [490, 78],
        alt: [{key: 'vd', name: 'núm VOLTS/DIV', at: (p) => [350 + 24 * p.vd, 78], show: () => [410, 78]}],
      },
      sliders: [
        {key: 'f', label: 'Tần số tín hiệu', unit: 'Hz', min: 50, max: 2000, step: 10, value: 500},
        {key: 'A', label: 'Biên độ tín hiệu', unit: 'V', min: 0.5, max: 8, step: 0.5, value: 3},
        {key: 'vd', label: 'Thang điện áp', unit: 'V/div', min: 0.5, max: 5, step: 0.5, value: 2},
        {key: 'td', label: 'Thang thời gian', unit: 'ms/div', min: 0.1, max: 5, step: 0.1, value: 0.5},
      ],
      draw: (p) => {
        // máy dao động kí để bàn: vỏ máy, màn hình phosphor 10 × 8 ô có vạch chia phụ trên trục giữa, vết sáng xanh lục có quầng,
        // số đọc thang đo trên màn hình, núm VOLTS/DIV và TIME/DIV có kim chỉ theo thang đang chọn, ổ BNC kênh 1 có dây đo
        const D = 30; // px / ô
        const x0 = 36;
        const y0 = 44;
        const W = 10 * D;
        const H = 8 * D;
        const out: Shape[] = [
          {t: 'rect', x: 8, y: 10, w: 544, h: 300, rx: 14, fill: '#D9D6CF', grad: ['#ECEAE4', '#CFCBC2', '#B9B4AA'], stroke: '#8C877C', sw: 1.2},
          {t: 'rect', x: x0 - 16, y: y0 - 18, w: W + 32, h: H + 36, rx: 9, fill: '#2B2D31', grad: ['#3A3D42', '#1C1D20']},
          {t: 'rect', x: x0 - 4, y: y0 - 4, w: W + 8, h: H + 8, rx: 5, fill: '#07130D', grad: ['#0E2318', '#06100B'], gdir: 'r'},
        ];
        const g = '#2E6B4C';
        for (let i = 0; i <= 10; i++) out.push(ln(x0 + i * D, y0, x0 + i * D, y0 + H, {stroke: g, w: i === 0 || i === 10 ? 1.1 : 0.7, dash: i === 0 || i === 10 || i === 5 ? undefined : '1 3', o: 0.9}));
        for (let j = 0; j <= 8; j++) out.push(ln(x0, y0 + j * D, x0 + W, y0 + j * D, {stroke: g, w: j === 0 || j === 8 ? 1.1 : 0.7, dash: j === 0 || j === 8 || j === 4 ? undefined : '1 3', o: 0.9}));
        // vạch chia phụ 0,2 ô trên hai trục giữa
        for (let i = 0; i <= 50; i++) out.push(ln(x0 + i * (D / 5), y0 + H / 2 - (i % 5 ? 3 : 5), x0 + i * (D / 5), y0 + H / 2 + (i % 5 ? 3 : 5), {stroke: g, w: 0.8}));
        for (let j = 0; j <= 40; j++) out.push(ln(x0 + W / 2 - (j % 5 ? 3 : 5), y0 + j * (D / 5), x0 + W / 2 + (j % 5 ? 3 : 5), y0 + j * (D / 5), {stroke: g, w: 0.8}));
        // vết sáng: kích (trigger) ở sườn lên qua 0 tại mép trái; vượt màn hình thì bị xén như máy thật
        const pts: [number, number][] = [];
        for (let i = 0; i <= 600; i++) {
          const x = (i / 600) * W;
          const tMs = (x / D) * p.td;
          const v = p.A * Math.sin(2 * Math.PI * p.f * (tMs / 1000));
          pts.push([x0 + x, Math.max(y0 + 1, Math.min(y0 + H - 1, y0 + H / 2 - (v / p.vd) * D))]);
        }
        out.push(poly(pts, {stroke: '#3BFF8A', w: 7, close: false, o: 0.12}), poly(pts, {stroke: '#4DFF95', w: 3.4, close: false, o: 0.35}), poly(pts, {stroke: '#D8FFE6', w: 1.3, close: false}));
        // số đọc trên màn hình (như máy số)
        const scr = (x: number, y: number, s1: string, a: 'start' | 'end' = 'start') => txt(x, y, s1, {size: 10, fill: '#8CF5B6', anchor: a, halo: false});
        out.push(scr(x0 + 6, y0 + H - 6, `CH1  ${f1(p.vd)} V/div`), scr(x0 + W - 6, y0 + H - 6, `${f1(p.td)} ms/div`, 'end'), scr(x0 + 6, y0 + 13, 'CH1 ▲ kích sườn lên'), txt(x0 - 9, y0 + H / 2 + 4, '▸', {size: 11, fill: '#F2B33D', halo: false}));
        // núm vặn: kim chỉ quay theo giá trị thanh trượt trong khoảng min–max (−135° … +135°)
        const knob = (cx: number, cy: number, r: number, frac: number, label: string, val: string, cap: string) => {
          const a = rad(-135 + 270 * Math.max(0, Math.min(1, frac)));
          const sh: Shape[] = [];
          for (let k = 0; k <= 10; k++) {
            const b = rad(-135 + 27 * k);
            sh.push(ln(cx + Math.sin(b) * (r + 4), cy - Math.cos(b) * (r + 4), cx + Math.sin(b) * (r + (k % 5 ? 8 : 11)), cy - Math.cos(b) * (r + (k % 5 ? 8 : 11)), {stroke: '#3E3B35', w: 1}));
          }
          sh.push({t: 'circle', cx, cy: cy + 2, r: r + 1, fill: '#00000033'}, {t: 'circle', cx, cy, r, fill: '#2B2D31', grad: ['#5A5E66', '#2B2D31', '#16171A'], gdir: 'r', stroke: '#111', w: 1});
          sh.push({t: 'circle', cx, cy, r: r * 0.62, fill: cap, grad: [cap, '#1B1C20'], gdir: 'r'});
          sh.push(ln(cx + Math.sin(a) * r * 0.2, cy - Math.cos(a) * r * 0.2, cx + Math.sin(a) * r * 0.95, cy - Math.cos(a) * r * 0.95, {stroke: '#F4F1EA', w: 2.4}));
          sh.push(txt(cx, cy - r - 16, label, {size: 9.5, fill: '#3E3B35', bold: true}), txt(cx, cy + r + 18, val, {size: 10, fill: '#1D1B16', bold: true}));
          return sh;
        };
        out.push(...knob(410, 78, 22, (p.vd - 0.5) / 4.5, 'VOLTS/DIV', `${f1(p.vd)} V`, '#C8A23A'));
        out.push(...knob(490, 78, 22, (p.td - 0.1) / 4.9, 'TIME/DIV', `${f1(p.td)} ms`, '#5D8FD8'));
        // núm vị trí nhỏ, nút nguồn, ổ BNC có dây đo
        for (const [cx, lb] of [[410, 'POS ↕'], [490, 'POS ↔']] as [number, string][]) out.push({t: 'circle', cx, cy: 168, r: 10, fill: '#2B2D31', grad: ['#5A5E66', '#1C1D20'], gdir: 'r'}, ln(cx, 160, cx, 164, {stroke: '#F4F1EA', w: 1.6}), txt(cx, 192, lb, {size: 9, fill: '#3E3B35'}));
        out.push({t: 'rect', x: 395, y: 222, w: 30, h: 16, rx: 3, fill: '#2B2D31'}, {t: 'circle', cx: 437, cy: 230, r: 4, fill: '#3BFF8A'}, txt(410, 252, 'POWER', {size: 9, fill: '#3E3B35'}));
        out.push({t: 'circle', cx: 492, cy: 236, r: 13, fill: '#B9BEC6', grad: ['#EEF0F3', '#8D949E'], gdir: 'r', stroke: '#5E646D', w: 1}, {t: 'circle', cx: 492, cy: 236, r: 5, fill: '#2B2D31'}, txt(492, 214, 'CH1', {size: 9.5, fill: '#3E3B35', bold: true}));
        out.push({t: 'path', d: 'M492 249 C 492 290, 470 300, 440 306', stroke: '#1D1B16', w: 4}, txt(500, 280, `${f1(p.f, 0)} Hz`, {size: 10, fill: '#1D1B16', anchor: 'start'}));
        return out;
      },
      readouts: [
        {label: 'Chu kì thực T = 1/f', value: (p) => `${f2(1000 / p.f)} ms`},
        {label: 'Số ô ngang cho một chu kì', value: (p) => `${f2(1000 / p.f / p.td)} ô → T = ${f2((1000 / p.f / p.td) * p.td)} ms`},
        {label: 'Điện áp đỉnh – đỉnh đọc được', value: (p) => `${f2(2 * p.A)} V = ${f2((2 * p.A) / p.vd)} ô × ${f1(p.vd)} V/ô${p.A / p.vd > 4 ? ' (vượt màn hình!)' : ''}`},
      ],
      note: 'T = (số ô ngang của một chu kì) × (ms/ô); U₀ = (số ô theo phương đứng) × (V/ô). Chọn thang phù hợp để thấy 1–3 chu kì đầy đủ.',
    },
  },

  PHYS_KINETIC_GAS_PARTICLES: {
    family: 'SCENE_LAB',
    engine: 'PHYSICS',
    title: 'Mô hình động học phân tử của chất khí',
    question: 'Trước khi tăng nhiệt độ: em đoán áp suất và tốc độ hạt thay đổi thế nào? Sau khi thử: ghi áp suất tỉ đối và tốc độ căn quân phương em đọc được ở hai nhiệt độ. Bạn em nói "nhiệt độ tăng gấp đôi thì tốc độ hạt tăng gấp đôi" — số liệu của em ủng hộ hay bác bỏ?',
    keywords: /mo hinh dong hoc phan tu|chuyen dong nhiet cua phan tu khi|ap suat chat khi theo|dong nang tinh tien trung binh|phuong trinh clapeyron|toc do can quan phuong/,
    examples: ['mô hình động học phân tử', 'chuyển động nhiệt của phân tử khí', 'phương trình Clapeyron', 'tốc độ căn quân phương'],
    data: {
      viewBox: [560, 320],
      grip: {key: 'V'},
      sliders: [
        {key: 'T', label: 'Nhiệt độ', unit: 'K', min: 100, max: 600, step: 10, value: 300},
        {key: 'V', label: 'Chiều rộng bình (thể tích)', unit: 'đvtđ', min: 120, max: 400, step: 10, value: 320},
        {key: 'N', label: 'Số hạt', min: 10, max: 80, step: 5, value: 40},
      ],
      time: {max: 20, loop: true, autoplay: true, label: 'Thời gian', unit: 's'},
      draw: (p, t) => {
        const rng = seeded(11);
        const H = 220;
        const out: Shape[] = [box(60, 50, p.V, H, undefined, C.ink), box(60 + p.V, 50, 12, H, C.grey, C.ink), gripMark(66 + p.V, 50 + H / 2)]; // bảng phấn: cầm pít-tông
        const sp = 24 * Math.sqrt(p.T / 300);
        for (let i = 0; i < p.N; i++) {
          const fx = rng() * p.V;
          const fy = rng() * H;
          const ang = rng() * 2 * Math.PI;
          const mag = sp * (0.4 + 1.2 * Math.abs(gauss(rng)) * 0.6);
          out.push(dot(60 + bounce(fx + mag * Math.cos(ang) * t, p.V), 50 + bounce(fy + mag * Math.sin(ang) * t, H), 4.2, p.T > 400 ? C.red : C.blue));
        }
        return out;
      },
      readouts: [
        {label: 'Áp suất tỉ đối p ∝ N·T/V (so với trạng thái đầu)', value: (p) => f2(idealGasPressure(p.N, p.T, p.V) / idealGasPressure(40, 300, 320))},
        {label: 'Tốc độ căn quân phương của N₂', value: (p) => `${Math.round(vRmsN2(p.T))} m/s`},
        {label: 'Động năng tịnh tiến trung bình (3/2)kT', value: (p) => `${f2(1.5 * 1.38e-23 * p.T * 1e21)} × 10⁻²¹ J`},
      ],
      note: 'Áp suất là kết quả va chạm của rất nhiều hạt vào thành bình. Nhiệt độ tuyệt đối tỉ lệ với động năng tịnh tiến trung bình của hạt.',
    },
  },

  PHYS_STATES_OF_MATTER: {
    family: 'SCENE_LAB',
    engine: 'PHYSICS',
    title: 'Mô hình phân tử của chất rắn, lỏng, khí và sự chuyển thể',
    question: 'Trước khi đun: em đoán khoảng cách và chuyển động của phân tử nước đổi thế nào khi chuyển thể? Sau khi kéo nhiệt độ: ghi thể, khoảng cách, chuyển động em đọc được ở ba nhiệt độ. Một bạn nói "khi nước đá tan, phân tử nước biến thành phân tử khác" — mô hình em quan sát bác bỏ thế nào?',
    keywords: /cau tao chat|mo hinh phan tu (?:cua )?(?:chat )?(?:ran|long|khi)|su chuyen the|chat ran chat long chat khi|noi nang cua vat|su nong chay|su hoa hoi/,
    examples: ['cấu tạo chất', 'mô hình phân tử của chất rắn lỏng khí', 'sự chuyển thể', 'nội năng của vật'],
    data: {
      viewBox: [560, 300],
      grip: {key: 'T'},
      sliders: [{key: 'T', label: 'Nhiệt độ của nước', unit: 'K', min: 200, max: 450, step: 5, value: 250}],
      time: {max: 20, loop: true, autoplay: true, label: 'Thời gian', unit: 's'},
      draw: (p, t) => {
        const state = p.T < 273 ? 'ran' : p.T < 373 ? 'long' : 'khi';
        const rng = seeded(5);
        const out: Shape[] = [box(60, 40, 400, 220, undefined, C.ink)];
        const cols = 8;
        const rows = 5;
        for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
          const bx = 110 + c * 42;
          const by = 80 + r * 38;
          const a = rng() * 6.28;
          const b = rng() * 6.28;
          if (state === 'ran') out.push(dot(bx + 3 * Math.sin(3 * t + a) * (p.T / 273), by + 3 * Math.cos(3 * t + b) * (p.T / 273), 8, C.blue));
          else if (state === 'long') out.push(dot(bx + 16 * Math.sin(0.9 * t + a) + 10 * Math.sin(2 * t + b), 120 + (r * 30 + 18 * Math.cos(0.7 * t + b)) * 0.75 + 30, 8, C.teal));
          else out.push(dot(60 + 10 + bounce(rng() * 380 + 60 * Math.cos(a) * t * (p.T / 373), 380), 40 + 10 + bounce(rng() * 200 + 60 * Math.sin(b) * t * (p.T / 373), 200), 7, C.red));
        }
        out.push(txt(525, 150, state === 'ran' ? 'RẮN' : state === 'long' ? 'LỎNG' : 'KHÍ', {size: 14, bold: true}));
        // nhiệt kế cạnh bình: cột đỏ theo T (200–450 K), vạch 273 K và 373 K; bảng phấn cầm đỉnh cột kéo lên xuống
        const ty = (T: number) => 250 - ((T - 200) / 250) * 200;
        out.push({t: 'rect', x: 480, y: 42, w: 12, h: 216, rx: 6, fill: '#FBF9F4', stroke: '#A39E93', sw: 1}, {t: 'rect', x: 483, y: ty(p.T), w: 6, h: 258 - ty(p.T), rx: 3, fill: C.red}, dot(486, 262, 9, C.red));
        for (const [T, lab] of [[273, '0 °C'], [373, '100 °C']] as const) out.push(ln(476, ty(T), 480, ty(T), {stroke: C.ink, w: 1}), txt(474, ty(T) + 3, lab, {size: 8.5, fill: '#78716C', anchor: 'end'}));
        out.push(gripMark(486, ty(p.T)));
        return out;
      },
      readouts: [
        {label: 'Thể', value: (p) => (p.T < 273 ? 'rắn (băng): dưới 273 K' : p.T < 373 ? 'lỏng (nước): 273–373 K' : 'khí (hơi nước): trên 373 K')},
        {label: 'Khoảng cách phân tử', value: (p) => (p.T < 273 ? 'nhỏ, sắp xếp có trật tự' : p.T < 373 ? 'nhỏ, không trật tự' : 'rất lớn so với kích thước phân tử')},
        {label: 'Chuyển động', value: (p) => (p.T < 273 ? 'dao động quanh vị trí cân bằng' : p.T < 373 ? 'dao động và trượt qua nhau' : 'chuyển động hỗn loạn tự do')},
      ],
      note: 'Lực liên kết giảm dần từ rắn tới khí. Khi nóng chảy hay sôi, nhiệt cung cấp làm tăng thế năng phân tử (phá liên kết) nên nhiệt độ giữ nguyên.',
    },
  },

  PHYS_MAGNETIC_FIELD: {
    family: 'SCENE_LAB',
    engine: 'PHYSICS',
    title: 'Từ trường: lực Lorentz và từ trường của dòng điện thẳng',
    question: 'Trước khi tăng cảm ứng từ: em đoán bán kính quỹ đạo electron lớn lên hay nhỏ đi? Sau khi thử: ghi bán kính em đọc được ở hai giá trị B và hai tốc độ. Bạn em nói "hai dòng điện cùng chiều thì đẩy nhau như hai cực cùng tên" — kết quả khi em cho I₁, I₂ cùng chiều nói gì?',
    keywords: /luc lorentz|\blorentz\b|tu truong cua dong dien thang|quy tac ban tay (?:trai|phai)|duong suc tu|cam ung tu|luc tu tac dung len day dan/,
    examples: ['lực Lorentz', 'từ trường của dòng điện thẳng', 'quy tắc bàn tay phải', 'đường sức từ'],
    data: {
      viewBox: [560, 320],
      choices: [{key: 'mode', label: 'Hiện tượng', value: 'lorentz', options: [['lorentz', 'e⁻ trong từ trường đều'], ['wire', 'Hai dây thẳng song song']]}],
      grip: {key: 'v'},
      sliders: [
        {key: 'v', label: 'Tốc độ electron', unit: '10⁶ m/s', min: 0.5, max: 5, step: 0.5, value: 1, when: ['mode', ['lorentz']]},
        {key: 'B', label: 'Cảm ứng từ B', unit: 'mT', min: 1, max: 50, step: 1, value: 1, when: ['mode', ['lorentz']]},
        {key: 'I1', label: 'Dòng I₁ (dây thẳng)', unit: 'A', min: -10, max: 10, step: 1, value: 5, when: ['mode', ['wire']]},
        {key: 'I2', label: 'Dòng I₂', unit: 'A', min: -10, max: 10, step: 1, value: 5, when: ['mode', ['wire']]},
        {key: 'd', label: 'Khoảng cách hai dây', unit: 'cm', min: 2, max: 20, step: 1, value: 10, when: ['mode', ['wire']]},
      ],
      toggles: [{key: 'pos', label: 'Hạt mang điện dương', value: false, when: ['mode', ['lorentz']]}],
      time: {max: 12, loop: true, autoplay: true, label: 'Thời gian', unit: 's'},
      draw: (p, t, s) => {
        const out: Shape[] = [];
        if (s.mode === 'lorentz') {
          for (let i = 0; i < 9; i++) for (let j = 0; j < 5; j++) out.push(ring(80 + i * 55, 60 + j * 55, 6, '#A8A29E', 1), ln(76 + i * 55, 56 + j * 55, 84 + i * 55, 64 + j * 55, {stroke: '#A8A29E', w: 1}), ln(84 + i * 55, 56 + j * 55, 76 + i * 55, 64 + j * 55, {stroke: '#A8A29E', w: 1}));
          const r = lorentzRadius(p.v * 1e6, p.B * 1e-3);
          // bán kính vẽ tỉ lệ đúng với v; từ trường mạnh thì phóng to, vạch thước ghi lại độ dài thật
          const zoom = p.B < 5 ? 1 : p.B < 20 ? 5 : 20;
          const rpx = 26 * (r / 5.7e-3) * zoom;
          out.push(ln(440, 30, 440 + 26 * (10 / 5.7), 30, {stroke: C.ink, w: 2}), txt(440 + 13 * (10 / 5.7), 22, `${f1(10 / zoom)} mm`, {size: 11}));
          const dir = p.pos === 1 ? 1 : -1;
          const cx = 220;
          const cy = 165;
          // tần số góc ω = |q|B/m chỉ phụ thuộc B: đổi tốc độ hạt thì vòng tròn to nhỏ khác nhau nhưng thời gian quay một vòng như nhau
          const ang = (dir * Math.PI) / 2 - dir * lorentzAngle(p.B, t);
          const x = cx + rpx * Math.cos(ang);
          const y = cy + rpx * Math.sin(ang);
          out.push(ring(cx, cy, rpx, 'rgba(37,99,235,0.35)', 1.6), dot(x, y, 7, p.pos === 1 ? C.red : C.blue), txt(x + 12, y - 8, p.pos === 1 ? '+' : '−', {size: 14, bold: true}), gripMark(x, y)); // bảng phấn: kéo hạt ra xa tâm = nhanh hơn
          out.push(txt(460, 306, 'B hướng vào trang (×)', {size: 11, fill: C.grey}));
        } else {
          const d = p.d * 18;
          const x1 = 280 - d / 2;
          const x2 = 280 + d / 2;
          const draw = (x: number, I: number, col: string) => {
            out.push(ring(x, 160, 14, col, 2.4), I > 0 ? dot(x, 160, 4, col) : txt(x, 165, '×', {size: 16, fill: col, bold: true}));
            for (const rr of [30, 55, 80]) out.push(ring(x, 160, rr, 'rgba(120,113,108,0.25)', 1));
          };
          draw(x1, p.I1, C.blue);
          draw(x2, p.I2, C.red);
          const F = wireForcePerLength(p.I1, p.I2, p.d / 100);
          const att = F > 0;
          if (F !== 0) out.push(vec(x1, 160, x1 + (att ? 1 : -1) * Math.min(70, Math.abs(F) * 3e4), 160, C.green, 3), vec(x2, 160, x2 - (att ? 1 : -1) * Math.min(70, Math.abs(F) * 3e4), 160, C.green, 3));
        }
        return out;
      },
      readouts: [
        {label: 'Bán kính quỹ đạo r = mv/(eB)', when: ['mode', ['lorentz']], value: (p) => `${f2(lorentzRadius(p.v * 1e6, p.B * 1e-3) * 1000)} mm`},
        {label: 'Chu kì quay T = 2πm/(eB)', when: ['mode', ['lorentz']], value: (p) => `${f2(lorentzPeriod(p.B * 1e-3) * 1e9)} ns`},
        {label: 'B do I₁ gây ra tại dây 2 · lực trên 1 m dây', when: ['mode', ['wire']], value: (p) => `${f2(Math.abs(wireField(p.I1, p.d / 100)) * 1e6)} µT · ${f2(Math.abs(wireForcePerLength(p.I1, p.I2, p.d / 100)) * 1000)} mN (${p.I1 * p.I2 > 0 ? 'hút nhau' : p.I1 * p.I2 < 0 ? 'đẩy nhau' : '0'})`},
      ],
      note: 'Lực Lorentz F = |q|vB sin α luôn vuông góc với v nên không sinh công, chỉ đổi hướng chuyển động. Hai dòng điện cùng chiều hút nhau, ngược chiều đẩy nhau.',
    },
  },

  PHYS_EM_INDUCTION: {
    family: 'SCENE_LAB',
    engine: 'PHYSICS',
    title: 'Cảm ứng điện từ: từ thông và suất điện động của khung dây quay',
    question: 'Trước khi tăng tần số quay: em đoán suất điện động cực đại đổi thế nào? Sau khi thử: ghi E₀ em đọc được ở hai tần số và hai số vòng dây. Một bạn nói "suất điện động lớn nhất khi từ thông lớn nhất" — khi em theo dõi khung quay, hai giá trị đó đạt cực đại cùng lúc không?',
    keywords: /cam ung dien tu|dong dien cam ung|dinh luat faraday|\bfaraday\b|dinh luat lenz|\blenz\b|tu thong|suat dien dong cam ung|may phat dien xoay chieu|may phat dien/,
    examples: ['cảm ứng điện từ', 'định luật Faraday', 'định luật Lenz', 'máy phát điện xoay chiều'],
    data: {
      viewBox: [560, 340],
      grip: {key: 'S'},
      sliders: [
        {key: 'B', label: 'Cảm ứng từ B', unit: 'T', min: 0.1, max: 1, step: 0.1, value: 0.5},
        {key: 'N', label: 'Số vòng dây N', min: 10, max: 200, step: 10, value: 100},
        {key: 'S', label: 'Diện tích khung S', unit: 'cm²', min: 50, max: 400, step: 10, value: 200},
        {key: 'f', label: 'Tần số quay', unit: 'Hz', min: 1, max: 5, step: 0.5, value: 2},
      ],
      time: {max: 2, loop: true, label: 'Thời gian', unit: 's'},
      draw: (p, t) => {
        const w = 2 * Math.PI * p.f;
        const th = w * t;
        const E0 = emfPeak(p.N, p.B, p.S, p.f);
        const phi = (u: number) => p.N * p.B * p.S * 1e-4 * Math.cos(w * u);
        const e = (u: number) => E0 * Math.sin(w * u);
        const out: Shape[] = [];
        for (let i = 0; i < 4; i++) out.push(arrow(40, 50 + i * 22, 140, 50 + i * 22, 'rgba(37,99,235,0.45)', 1.4));
        out.push(txt(90, 38, 'B', {fill: C.blue, bold: true}));
        const cx = 90;
        const cy = 160;
        // nửa cạnh khung theo đúng diện tích S (khung vuông cạnh √S): S lớn thì khung to (trước đây khung luôn một cỡ)
        const hl = 2.75 * Math.sqrt(p.S);
        out.push(ln(cx - hl * Math.sin(th), cy - hl * Math.cos(th), cx + hl * Math.sin(th), cy + hl * Math.cos(th), {stroke: C.orange, w: 6}), dot(cx, cy, 4), gripMark(cx + hl * Math.sin(th), cy + hl * Math.cos(th))); // bảng phấn: kéo mép khung = diện tích
        out.push(txt(90, 235, 'khung dây (nhìn từ trên)', {size: 10, fill: C.grey}));
        out.push(...miniGraph(180, 20, 360, 130, phi, 0, 2, C.blue, 'Φ(t)', t), ...miniGraph(180, 175, 360, 130, e, 0, 2, C.red, 'e(t)', t));
        return out;
      },
      readouts: [
        {label: 'Suất điện động cực đại E₀ = NBSω', value: (p) => `${f2(emfPeak(p.N, p.B, p.S, p.f))} V`},
        {label: 'Giá trị hiệu dụng E = E₀/√2', value: (p) => `${f2(emfPeak(p.N, p.B, p.S, p.f) / Math.SQRT2)} V`},
        {label: 'Từ thông cực đại Φ₀ = NBS', value: (p) => `${f3(p.N * p.B * p.S * 1e-4)} Wb`},
      ],
      note: 'e = −dΦ/dt: e cực đại khi Φ bằng 0 (khung song song với B) và e = 0 khi Φ cực đại. Φ và e lệch pha π/2.',
    },
  },

  PHYS_ELECTROMAGNET: {
    family: 'SCENE_LAB',
    engine: 'PHYSICS',
    title: 'Nam châm điện: đưa lõi sắt qua ống dây có dòng điện',
    question: 'Trước khi đẩy lõi sắt vào: em đoán cảm ứng từ trong ống tăng bao nhiêu lần? Sau khi thử: ghi B em đọc được khi chưa có lõi, lõi vào một nửa và lõi vào hết. Bạn em nói "lõi sắt tự sinh ra từ trường nên tắt dòng điện vẫn hút" — kết quả khi em đặt I = 0 nói gì?',
    keywords: /nam cham dien|loi sat|tu truong (?:cua|trong) ong day|ong day co dong dien|cuon day co loi/,
    examples: ['nam châm điện', 'lõi sắt trong ống dây', 'từ trường của ống dây'],
    data: {
      viewBox: EM_VIEW,
      sliders: [
        {key: 'x', label: 'Vị trí lõi sắt (lệch tâm ống)', unit: 'cm', min: -18, max: 18, step: 0.5, value: -14},
        {key: 'I', label: 'Dòng điện I (âm = đổi chiều)', unit: 'A', min: -5, max: 5, step: 0.1, value: 2},
        {key: 'N', label: 'Số vòng dây N', min: 100, max: 1000, step: 50, value: 500},
      ],
      time: {max: 10, loop: true, autoplay: true, label: 'Thời gian', unit: 's'},
      draw: (p, t) => drawElectromagnet({N: p.N, I: p.I, x: p.x}, t),
      grip: {key: 'x', at: (p) => emGripAt({x: p.x})},
      tell: (p) => {
        if (!p.I) return 'Dòng điện đang tắt nên cuộn dây không còn là nam châm, lõi sắt nằm im, không bị hút. Các kim nam châm nhỏ đều quay về hướng Bắc.';
        const {pull, f, B} = electromagnet(p.N, p.I, p.x);
        const side = p.x < 0 ? 'bên trái' : 'bên phải';
        const poles = `Dòng điện biến cuộn dây thành nam châm, cực Bắc ở đầu ${p.I > 0 ? 'phải' : 'trái'}, cực Nam ở đầu ${p.I > 0 ? 'trái' : 'phải'}.`;
        if (f === 1) return `${poles} Lõi sắt ở chính giữa, hai bên kéo ngang nhau nên đứng yên; từ trường mạnh nhất${B >= 1.6 ? ' và sắt đã nhiễm từ hết mức' : ''}.`;
        if (f > 0) return `${poles} Lõi sắt đã vào một phần nên nhiễm từ, bị kéo mạnh từ ${side} vào giữa, từ trường tăng vọt.`;
        return `${poles} Lõi sắt ${pull > 0 ? `đã tới gần miệng ống ${side}, bắt đầu bị kéo nhẹ vào trong` : `còn ở xa ${side} nên chưa bị hút, từ trường trong ống còn yếu`}.`;
      },
      readouts: [
        {label: 'Cảm ứng từ ở tâm ống B', value: (p) => {
          const {B} = electromagnet(p.N, p.I, p.x);
          return B >= 1 ? `${f2(B)} T` : `${f1(B * 1000, 1)} mT`;
        }},
        {label: 'Khi không có lõi B₀ = μ₀NI/ℓ', value: (p) => `${f1(electromagnet(p.N, p.I, p.x).B0 * 1000, 2)} mT`},
        {label: 'Phần lõi nằm trong ống', value: (p) => `${f1(electromagnet(p.N, p.I, p.x).f * 100, 0)} %`},
      ],
      note: 'Lõi sắt bị từ hóa nên B tăng mạnh (ở đây nhân ≈ 100 lần, đến khi bão hòa ≈ 1,6 T). Đổi chiều dòng điện thì đổi cực N/S nhưng lõi vẫn bị hút. Tắt dòng điện (I = 0) thì sắt non mất từ tính. Trên bảng phấn: bàn tay rê ngang là kéo lõi sắt.',
    },
  },

  PHYS_ALPHA_SCATTERING: {
    family: 'SCENE_LAB',
    engine: 'PHYSICS',
    title: 'Thí nghiệm tán xạ hạt α của Rutherford',
    question: 'Trước khi bắn: em đoán với mẫu Thomson có hạt α nào bật ngược lại không? Sau khi thử: ghi góc lệch em thấy với mẫu Thomson và mẫu hạt nhân, cùng động năng. Bạn em nói "hạt α bật ngược vì va vào electron" — số liệu của em và khối lượng electron phản biện thế nào?',
    keywords: /tan xa (?:hat )?alpha|tan xa rutherford|\brutherford\b|thi nghiem rutherford|mau hanh tinh nguyen tu|cau tao hat nhan/,
    examples: ['tán xạ hạt alpha', 'thí nghiệm Rutherford', 'mẫu hành tinh nguyên tử', 'cấu tạo hạt nhân'],
    data: {
      viewBox: [560, 320],
      grip: {key: 'E'},
      sliders: [
        {key: 'Z', label: 'Số proton của bia (Z)', min: 2, max: 82, step: 1, value: 79},
        {key: 'E', label: 'Động năng hạt α', unit: 'MeV', min: 2, max: 10, step: 0.5, value: 5},
      ],
      toggles: [{key: 'thomson', label: 'Mẫu Thomson (bánh pudding)', value: false}],
      draw: (p) => {
        const d0 = p.thomson === 1 ? 0.04 : closestApproach(p.Z, p.E);
        const k = 1.8;
        const X = (x: number) => 280 + x * k;
        const Y = (y: number) => 160 - y * k;
        const out: Shape[] = [];
        const bs = [-48, -36, -26, -18, -11, -6, -2.5, 2.5, 6, 11, 18, 26, 36, 48];
        bs.forEach((b, i) => {
          const pts = alphaPath(d0, b).map(([x, y]) => [X(x), Y(y)] as [number, number]);
          out.push(poly(pts, {stroke: i % 2 ? C.blue : C.teal, w: 1.6, close: false}));
        });
        out.push(dot(280, 160, p.thomson === 1 ? 70 : 4, p.thomson === 1 ? 'rgba(220,38,38,0.12)' : C.red), txt(280, 188, p.thomson === 1 ? 'điện tích dương trải đều' : 'hạt nhân', {size: 10, fill: C.red}));
        // vòng khoảng cách gần nhất (bắn thẳng vào): kéo vòng vào gần hạt nhân = động năng lớn hơn
        if (p.thomson !== 1) out.push({t: 'path', d: `M${280 - d0 * k} 160 a${d0 * k} ${d0 * k} 0 1 0 ${2 * d0 * k} 0 a${d0 * k} ${d0 * k} 0 1 0 ${-2 * d0 * k} 0`, stroke: C.orange, w: 1.4, dash: '4 3'}, txt(280 - d0 * k - 4, 150, 'r gần nhất', {size: 9.5, fill: C.orange, anchor: 'end'}), gripMark(280 - d0 * k, 160));
        return out;
      },
      readouts: [
        {label: 'Khoảng cách tiếp cận gần nhất khi đâm thẳng d₀', value: (p) => (p.thomson === 1 ? 'không có (hạt α xuyên qua nguyên tử)' : `${f1(closestApproach(p.Z, p.E))} fm`)},
        {label: 'Góc lệch với tham số va chạm b = 6 fm', value: (p) => (p.thomson === 1 ? 'gần 0° (không hạt nào bật lại)' : `${f1(scatterAngle(closestApproach(p.Z, p.E), 6))}°`)},
        {label: 'Bán kính hạt nhân ≈ 1,2·A^(1/3)', value: (p) => (p.thomson === 1 ? 'mẫu này không có hạt nhân' : `${f1(1.2 * Math.cbrt(2.4 * p.Z))} fm`)},
      ],
      note: 'tan(θ/2) = d₀/(2b): tham số va chạm b càng nhỏ góc lệch càng lớn. Hạt α bật ngược chứng tỏ điện tích dương tập trung trong hạt nhân rất nhỏ.',
    },
  },

  PHYS_FISSION_REACTOR: {
    family: 'SCENE_LAB',
    engine: 'PHYSICS',
    title: 'Phân hạch dây chuyền và thanh điều khiển lò phản ứng',
    question: 'Trước khi cắm thanh điều khiển: em đoán hệ số nhân k cần bằng bao nhiêu để lò chạy ổn định? Sau khi thử: ghi k và số phân hạch ở thế hệ cuối em đọc được ở ba độ cắm. Một bạn nói "k càng lớn lò càng tốt vì ra nhiều năng lượng" — số liệu của em cho thấy rủi ro gì?',
    keywords: /phan hach|phan ung day chuyen|lo phan ung hat nhan|thanh dieu khien|nha may dien hat nhan|he so nhan neutron|ban toi han/,
    examples: ['phân hạch', 'phản ứng dây chuyền', 'lò phản ứng hạt nhân', 'thanh điều khiển'],
    data: {
      viewBox: [560, 320],
      grip: {key: 'rod'},
      sliders: [
        {key: 'k0', label: 'Hệ số nhân khi chưa có thanh điều khiển', min: 1.0, max: 2.0, step: 0.05, value: 1.3},
        {key: 'rod', label: 'Thanh điều khiển cắm sâu', unit: '%', min: 0, max: 100, step: 5, value: 0},
        {key: 'g', label: 'Số thế hệ', min: 1, max: 8, step: 1, value: 5},
      ],
      draw: (p) => {
        const k = effectiveK(p.k0, p.rod);
        const out: Shape[] = [box(30, 40, 200, 220, '#F5F5F4', C.ink), txt(130, 30, 'Vùng hoạt', {size: 11})];
        for (let i = 0; i < 5; i++) out.push(box(50 + i * 36, 70, 14, 170, '#D97706', undefined));
        for (let i = 0; i < 4; i++) out.push(box(68 + i * 36 + 4, 40, 8, 40 + (p.rod / 100) * 150, '#1C1917', undefined));
        out.push(gripMark(112, 80 + (p.rod / 100) * 150)); // bảng phấn: cầm đầu thanh điều khiển đẩy xuống
        out.push(txt(130, 276, 'nâu: nhiên liệu · đen: thanh điều khiển', {size: 9, fill: C.grey}));
        const g = Math.round(p.g);
        const bars = Array.from({length: g + 1}, (_, i) => Math.pow(k, i));
        const mx = Math.max(...bars, 1);
        const barH = (v: number) => Math.max(0, (Math.log10(Math.max(v, 1e-3) * 10) / Math.log10(mx * 10)) * 190) + 4;
        bars.forEach((v, i) => out.push(box(270 + i * 28, 260 - barH(v), 22, barH(v), k > 1.001 ? C.red : k < 0.999 ? C.blue : C.green), txt(281 + i * 28, 276, String(i), {size: 10})));
        out.push(txt(400, 36, `k = ${f2(k)} → ${k > 1.001 ? 'trên tới hạn' : k < 0.999 ? 'dưới tới hạn' : 'tới hạn'}`, {size: 13, bold: true, fill: k > 1.001 ? C.red : k < 0.999 ? C.blue : C.green}));
        return out;
      },
      readouts: [
        {label: 'Hệ số nhân hiệu dụng k', value: (p) => f2(effectiveK(p.k0, p.rod))},
        {label: 'Số phân hạch ở thế hệ cuối (xuất phát 1)', value: (p) => f1(chainPopulation(effectiveK(p.k0, p.rod), Math.round(p.g)))},
        {label: 'Độ cắm thanh để lò tới hạn (k = 1)', value: (p) => `${f1(criticalRod(p.k0))} %`},
      ],
      note: 'k < 1: phản ứng tắt dần; k = 1: ổn định (lò hoạt động); k > 1: tăng theo cấp số nhân (nguy hiểm). Thanh điều khiển hấp thụ neutron nên giảm k.',
    },
  },
};
export type {P};
