import {writeFileSync} from 'node:fs';
import {it} from 'vitest';
import {thinLensImage} from '../../utils/thinLens';
import {computeProjectile} from '../../utils/physics';
import {gasFromVT, makeProcess, heatWork, carnotCycle, cycleStats, intensity, dpStep, dpEnergy, along, R_GAS, type DPParams, type DPState} from '../../utils/physicsModels';
import {lcEquilibrium, daniellCell, nernstE, ELECTRODES} from '../../utils/chemModels';
import {lotkaVolterraRun, revolution} from '../../utils/advancedStemModels';
import {solveLP, type LPProblem} from '../../utils/stemModels';
import {makeSolid, volume, surfaceArea} from '../../utils/solids';
import {osmoticPressure} from '../../utils/bioModels';

const rows: {model: string; subject: string; sets: number; maxRel: number; at: string; kind: string}[] = [];
function m(model: string, subject: string, kind: string, cases: [string, number, number][]) {
  let maxRel = 0, at = '';
  const sets = new Set(cases.map((c) => c[0].split('|')[0]));
  for (const [tag, got, ref] of cases) {
    const rel = ref === 0 ? Math.abs(got) : Math.abs(got - ref) / Math.abs(ref);
    if (!(rel <= maxRel)) (maxRel = rel), (at = `${tag}: ${got} vs ${ref}`);
  }
  rows.push({model, subject, sets: sets.size, maxRel, at, kind});
}
it('accuracy', () => {
  // thấu kính: giao của tia song song trục (qua F') và tia qua quang tâm
  m('Thấu kính mỏng (thinLensImage)', 'Lí', 'độc lập: dựng giao hai tia đặc biệt', [[180, 50], [180, 350], [40, 350], [40, 50], [100, 220], [-180, 50], [-40, 350], [100, 110]].flatMap(([f, d]) => {
    const h = 50;
    // tia qua O: y = -(h/d) x ; tia song song trục tới thấu kính tại (0,h) rồi qua (f,0): y = h - (h/f) x
    const x = h / (h / f - h / d);
    const r = thinLensImage(f, d);
    const tag = `f=${f},d=${d}`;
    return [[tag, r.dp, x], [tag, r.k, (-(h / d) * x) / h]] as [string, number, number][];
  }));
  m('Ném xiên (computeProjectile)', 'Lí', 'độc lập: tích phân số theo bước thời gian', [[5, 15, 1.6], [50, 85, 25], [5, 85, 25], [50, 15, 1.6], [22, 45, 9.8]].flatMap(([v, a, g]) => {
    const r = computeProjectile(v, a, g);
    let x = 0, y = 0, t = 0, vy = v * Math.sin((a * Math.PI) / 180), top = 0;
    const vx = v * Math.cos((a * Math.PI) / 180), dt = ((2 * vy) / g) / 200000;
    for (;;) {
      const nv = vy - g * dt, ny = y + ((vy + nv) / 2) * dt;
      if (ny < 0 && t > 0) { const k = y / (y - ny); x += vx * dt * k; t += dt * k; break; }
      y = ny; vy = nv; x += vx * dt; t += dt; top = Math.max(top, y);
    }
    const tag = `v0=${v},α=${a},g=${g}`;
    return [[tag, r.lMax, x], [tag, r.hMax, top], [tag, r.tFlight, t]] as [string, number, number][];
  }));
  const work: [string, number, number][] = [];
  for (const [kind, n, V1, T, V2, g] of [['isothermal', 0.5, 1, 350, 6, 5 / 3], ['isothermal', 3, 2, 900, 3, 1.4], ['adiabatic', 0.5, 1, 350, 6, 5 / 3], ['adiabatic', 3, 2, 900, 12, 1.4], ['adiabatic', 1, 4, 600, 1, 1.4], ['isothermal', 1, 6, 500, 1, 5 / 3]] as const) {
    const pr = makeProcess(kind, gasFromVT(n, V1, T), V2, n, g);
    let W = 0; const N = 20000;
    for (let i = 0; i < N; i++) W += along(pr, (i + 0.5) / N, n, g).p * ((V2 - V1) / N) * 101.325;
    work.push([`${kind},n=${n},V=${V1}->${V2},T=${T}`, heatWork(pr, n, 1.5, g).W, W]);
  }
  m('Khí lí tưởng: công đẳng nhiệt/đoạn nhiệt', 'Lí', 'độc lập: tích phân số ∫p dV', work);
  m('Hiệu suất chu trình Carnot (cycleStats)', 'Lí', 'độc lập: định lí Carnot 1 − Tc/Th', [[350, 200, 1.5, 5 / 3], [900, 200, 6, 5 / 3], [900, 850, 1.5, 1.4], [350, 300, 6, 1.4], [600, 300, 3, 5 / 3]].map(([Th, Tc, r, g]) => [`Th=${Th},Tc=${Tc},r=${r},γ=${g.toFixed(2)}`, cycleStats(carnotCycle(1, Th, Tc, 1, r, g), 1, 1 / (g - 1), g).eta, 1 - Tc / Th]));
  const gr: [string, number, number][] = [];
  for (const [N, d, b, lam] of [[1, 1, 0.2, 380], [50, 20, 20, 780], [2, 5, 1, 500], [6, 4, 0.2, 650], [50, 1, 1, 380]]) {
    for (const s of [0.013, 0.071, 0.19, 0.43]) {
      const k = (2 * Math.PI) / (lam * 1e-3);
      let re = 0, im = 0; const M = 4000;
      for (let n = 0; n < N; n++) for (let j = 0; j < M; j++) { const x = n * d + ((j + 0.5) / M - 0.5) * b; re += Math.cos(k * s * x); im += Math.sin(k * s * x); }
      const ref = (re * re + im * im) / (N * M) ** 2;
      // sai số tuyệt đối trên thang I0 = 1 (tại cực tiểu giá trị chuẩn ~0 nên sai số tương đối vô nghĩa)
      gr.push([`N=${N},d=${d},b=${b},λ=${lam}|s=${s}`, 1 + (intensity(s, {N, d, b, lambda: lam}) - ref), 1]);
    }
  }
  m('Nhiễu xạ N khe (intensity)', 'Lí', 'độc lập: cộng pha số; sai số tuyệt đối trên thang I0=1', gr);
  const dp: [string, number, number][] = [];
  for (const [a, b, L2, m2] of [[180, 180, 1.6, 3], [90, 90, 1, 1], [30, 0, 0.4, 0.2], [180, 0, 1, 3], [120, 150, 1.6, 0.2]]) {
    const P = {L1: 1, L2, m1: 1, m2, g: 9.8} as DPParams;
    let S: DPState = [(a * Math.PI) / 180, (b * Math.PI) / 180, 0, 0];
    const E0 = dpEnergy(S, P), scale = E0 - dpEnergy([0, 0, 0, 0], P);
    let worst = 0;
    for (let i = 0; i < 8000; i++) { S = dpStep(S, P, 0.0025); worst = Math.max(worst, Math.abs(dpEnergy(S, P) - E0)); }
    dp.push([`θ=${a},${b},L2=${L2},m2=${m2}`, 1 + worst / scale, 1]);
  }
  m('Con lắc kép (RK4, 20 s, h=2,5 ms)', 'Lí', 'độc lập: bảo toàn cơ năng (độ trôi / cơ năng kích thích)', dp);
  m('Cân bằng 2NO2 ⇌ N2O4 (lcEquilibrium)', 'Hóa', 'độc lập về cách giải (nghiệm bậc hai); cùng hằng số Kp, ΔH', [[0.4, -20], [3, 120], [0.4, 120], [3, -20], [1.5, 25]].map(([V, C]) => {
    const T = C + 273.15, N0 = 0.02, K = 6.8 * Math.exp((57.2e3 / 8.314) * (1 / T - 1 / 298.15)), c = (K * 0.082057 * T) / V;
    const ref = (4 * c * N0 + 1 - Math.sqrt((4 * c * N0 + 1) ** 2 - 16 * c * c * N0 * N0)) / (8 * c);
    return [`V=${V}L,t=${C}°C`, lcEquilibrium(N0, V, T), ref];
  }));
  const RT = (8.314462618 * 298.15) / 96485.33212;
  const E0 = Object.fromEntries(ELECTRODES.map((e) => [e.metal, e.E0]));
  m('Pin Galvani – Nernst (nernstE)', 'Hóa', 'gần tự kiểm: cùng công thức, hằng số CODATA thay 0,05916; E° lấy từ chính mô hình', ([['Zn', 'Cu', 0.001, 2.5], ['Zn', 'Cu', 2.5, 0.001], ['Mg', 'Cu', 1, 1], ['Pb', 'Cu', 2.5, 0.001], ['Ni', 'Pb', 2.5, 0.001], ['Fe', 'Ni', 0.001, 2.5]] as const).map(([a, c, x, y]) => [`${a}/${c},${x}M,${y}M`, nernstE(daniellCell(a, c)!, x, y), E0[c] - E0[a] - (RT / 2) * Math.log(x / y)]));
  const lv: [string, number, number][] = [];
  for (const [a, b, g, d, x0, y0] of [[0.2, 0.02, 0.2, 0.01, 5, 3], [2.5, 0.3, 2.5, 0.2, 35, 25], [1, 0.1, 1, 0.05, 15, 8], [2.5, 0.02, 0.2, 0.2, 35, 3], [0.2, 0.3, 2.5, 0.01, 5, 25]]) {
    const r = lotkaVolterraRun(a, b, g, d, x0, y0, 100, 0.1);
    const H = (x: number, y: number) => d * x - g * Math.log(x) + b * y - a * Math.log(y);
    const x1 = g / d, y1 = a / b, base = H(x0, y0) - H(x1, y1);
    let worst = 0;
    // chỉ xét điểm đủ lớn: chuỗi trả về làm tròn 2 chữ số
    for (const q of r.timeline) if (q.prey >= 1 && q.predator >= 1) worst = Math.max(worst, Math.abs(H(q.prey, q.predator) - H(x0, y0)));
    lv.push([`α=${a},β=${b},γ=${g},δ=${d},x0=${x0},y0=${y0}`, 1 + worst / base, 1]);
  }
  m('Lotka–Volterra (lotkaVolterraRun)', 'Sinh', 'độc lập: bất biến H; lẫn sai số làm tròn 2 chữ số của chuỗi hiển thị', lv);
  m('Áp suất thẩm thấu NaCl (osmoticPressure)', 'Sinh', 'tự kiểm: cùng công thức π = iCRT, i = 1,86', [0, 0.05, 0.9, 3, 6].map((c) => [`c=${c}%`, osmoticPressure(c), 1.86 * ((c * 10) / 58.44) * 0.082057 * 310.15]));
  const rv: [string, number, number][] = [], rvd: [string, number, number][] = [];
  for (const [e, a, b, n, V] of [['x', -5, 5, 5, (Math.PI * 250) / 3], ['x', 0, 4, 100, (Math.PI * 64) / 3], ['x^2', -4, 4, 5, (Math.PI * 2048) / 5], ['x^2', -4, 4, 100, (Math.PI * 2048) / 5], ['sin(x)', 0, 3, 20, Math.PI * (1.5 - Math.sin(6) / 4)], ['sqrt(x)', 1, 4, 5, Math.PI * 7.5]] as const) {
    const r = revolution(e, a, b, n);
    rvd.push([`${e}[${a},${b}],n=${n}`, r.volume, V]);
    rv.push([`${e}[${a},${b}],n=${n}`, r.reference, V]);
  }
  m('Khối tròn xoay: thể tích tham chiếu (Simpson)', 'Toán', 'độc lập: nguyên hàm giải tích', rv);
  m('Khối tròn xoay: tổng n đĩa trung điểm (sai số rời rạc hóa có chủ đích)', 'Toán', 'độc lập: nguyên hàm giải tích', rvd);
  const lp: [string, number, number][] = [];
  for (const [p, q, A, B] of [[3, 2, 4, 6], [1, 5, 10, 12], [5, 1, 100, 150], [2, 3, 1, 1], [7, 7, 8, 9]]) {
    const pb: LPProblem = {constraints: [{a: 1, b: 1, c: A, op: '<=', text: ''}, {a: 1, b: 3, c: B, op: '<=', text: ''}, {a: 1, b: 0, c: 0, op: '>=', text: ''}, {a: 0, b: 1, c: 0, op: '>=', text: ''}], objective: {a: p, b: q, c0: 0, sense: 'max'}};
    const ok = (x: number, y: number) => x >= -1e-9 && y >= -1e-9 && x + y <= A + 1e-9 && x + 3 * y <= B + 1e-9;
    let best = 0; // đỉnh = giao từng cặp đường biên
    const L = [[1, 1, A], [1, 3, B], [1, 0, 0], [0, 1, 0]];
    for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) { const D = L[i][0] * L[j][1] - L[j][0] * L[i][1]; if (!D) continue; const x = (L[i][2] * L[j][1] - L[j][2] * L[i][1]) / D, y = (L[i][0] * L[j][2] - L[j][0] * L[i][2]) / D; if (ok(x, y)) best = Math.max(best, p * x + q * y); }
    lp.push([`F=${p}x+${q}y,A=${A},B=${B}`, solveLP(pb).best!.value, best]);
  }
  m('Quy hoạch tuyến tính (solveLP)', 'Toán', 'độc lập: vét mọi giao điểm biên', lp);
  const so: [string, number, number][] = [];
  for (const k of [1, 1.5, 2, 3.5, 5]) {
    const cube = makeSolid('cube', {a: k}), box = makeSolid('box', {a: k, b: 1, c: 5});
    so.push([`cube a=${k}`, volume(cube), k ** 3], [`cube a=${k}`, surfaceArea(cube), 6 * k * k], [`box ${k}x1x5`, volume(box), 5 * k], [`box ${k}x1x5`, surfaceArea(box), 2 * (k + 5 * k + 5)]);
  }
  m('Hình khối lập phương/hộp (volume, surfaceArea)', 'Toán', 'độc lập: công thức hình học', so);
  void R_GAS;
  writeFileSync(`${process.env.DO}/acc.json`, JSON.stringify(rows, null, 1));
});
