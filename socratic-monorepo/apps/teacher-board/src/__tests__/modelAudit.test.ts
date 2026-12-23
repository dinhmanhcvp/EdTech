import {describe, expect, it} from 'vitest';
import {circumcenter, computeCrossSection, getCrossSectionPresets, len, makeSolid, sub} from '../utils/solids';
import {compileExpr, findRoots, fmtNum, parseExpr, toLatex} from '../utils/mathExpr';
import {areaBetween, compileGraphFns, defaultView, implicitSegments} from '../utils/graphModel';
import {parseLP, parseRecurrence, solveLP} from '../utils/stemModels';
import {formatCanvasMath, viNumbers} from '../utils/canvasMath';
import {piText, readPlane, taylor} from '../utils/planeFunction';
import {principalHalfWidth, principalOrders} from '../utils/physicsModels';
import {waveOf} from '../utils/presets/lyScene1';
import {circuitModel, circuitScene} from '../utils/circuit/scene';
import type {Circuit} from '../utils/circuit/netlist';
import {detectPhysicsModeFromFormula} from '../engines/PhysicsSandboxEngine';
import {daniellCell, daniellStep, nernstE} from '../utils/chemModels';
import {numberList} from '../utils/mathModels';
import {deltaFor, limitN} from '../utils/presets/toanScene2';
import {sci} from '../utils/presets/sceneKit';
import {cyclohexaneRing, etcRespiration, lotkaPeriod, lotkaVolterraRun, planeText} from '../utils/advancedStemModels';
import {eaCat} from '../utils/presets/hoaCurve';
import {testTubeResult} from '../utils/presets/hoaScene1';
import {CELLS, lateHydrogen} from '../utils/presets/hoaScene2';
import {offspring} from '../utils/presets/sinh2Scene';
import {classifyMutation, mutate, transcribe, translate} from '../utils/presets/sinhData';
import {aorticPressure, ventricularPressure} from '../engines/BioSystemEngine';

const at = (src: string, x: number) => compileExpr(src).eval(x, {a: 2, b: 1});

describe('Bộ đọc biểu thức', () => {
  it('log có cơ số, viết bằng LaTeX, chỉ số Unicode hay viết liền', () => {
    for (const s of ['\\log_2 x', '\\log_{2} x', 'log_2 x', 'log₂x', 'log2x', 'log2(x)']) expect(at(s, 8)).toBeCloseTo(3, 9);
    expect(at('\\log_{\\frac12} x', 8)).toBeCloseTo(-3, 9);
    expect(at('\\log_{a}(x+1)', 7)).toBeCloseTo(3, 9);
    expect(at('\\log_2^2 x', 8)).toBeCloseTo(9, 9);
    expect(at('log x', 100)).toBeCloseTo(2, 9);
    expect(at('log(2x)', 50)).toBeCloseTo(2, 9);
    expect(toLatex(parseExpr('\\log_2 x'))).toBe('\\log_{2}\\,x');
  });
  it('a\\sin x là a nhân sin x, không phải arcsin', () => {
    expect(at('a\\sin x + b', Math.PI / 2)).toBeCloseTo(3, 9);
    expect(at('x\\ln x', Math.E)).toBeCloseTo(Math.E, 9);
  });
  it('in lại không đổi nghĩa', () => {
    expect(toLatex(parseExpr('sin^2 x'))).toBe('\\sin^{2}\\,x');
    expect(toLatex(parseExpr('2*(-x)'))).toBe('2 \\left(-x\\right)');
    expect(toLatex(parseExpr('x-(-3)'))).toBe('x - \\left(-3\\right)');
    for (const s of ['sin^2(x+1)', '2*(-x)', '3-(-x)', 'log_2(x)^3', '-x^2', '(-x)^2']) expect(at(toLatex(parseExpr(s)), 1.7)).toBeCloseTo(at(s, 1.7), 9);
  });
  it('nghiệm kép không nằm trên lưới dò vẫn tìm được, không bịa nghiệm', () => {
    expect(findRoots((x) => (x - 1.234) ** 2, -6, 6)).toHaveLength(1);
    expect(findRoots((x) => x ** 4, -5.9, 6.1)[0]).toBeCloseTo(0, 3);
    expect(findRoots((x) => 1 - Math.cos(x - 0.3), -1, 8)).toHaveLength(2);
    expect(findRoots((x) => x * x + 1e-4, -6, 6)).toHaveLength(0);
    expect(findRoots((x) => Math.exp(x), -6, 6)).toHaveLength(0);
    expect(findRoots((x) => Math.abs(x) - x, -5, 5).length).toBeLessThan(4);
  });
  it('số lớn viết bình thường', () => {
    expect([fmtNum(1234), fmtNum(-0.0001), fmtNum(2.5e7)]).toEqual(['1234', '0', '2,5·10⁷']);
  });
});

describe('Đồ thị', () => {
  const g = (...t: string[]) => compileGraphFns(t.map((text, i) => ({id: `${i}`, text, color: '#000', visible: true})));
  it('đường thẳng đi đúng qua nút lưới không mất nét', () => {
    for (const [w, h] of [[600, 400], [720, 480], [640, 400]]) for (const t of ['x=0', 'x=3', 'x-y=0']) {
      const segs = implicitSegments(g(t)[0], {}, defaultView(w, h), w, h);
      const long = segs.reduce((s, [a, b, c, d]) => s + Math.hypot(c - a, d - b), 0);
      expect(long, `${t} ${w}x${h}`).toBeGreaterThan(7.5);
    }
  });
  it('diện tích: trọn miền giữa hai đồ thị, và với trục Ox khi chỉ có một hàm', () => {
    const [f, l] = g('y=x^3', 'y=x');
    expect(areaBetween(f, l, {})!.area).toBeCloseTo(0.5, 3);
    expect(areaBetween(g('y=x^2-1')[0], null, {})!.area).toBeCloseTo(4 / 3, 3);
    expect(areaBetween(g('y=x^2+1')[0], null, {})).toBeNull();
    const [s, c] = g('y=sin x', 'y=cos x');
    expect(areaBetween(s, c, {})!.area).toBeCloseTo(2 * Math.SQRT2, 3);
  });
});

describe('Quy hoạch tuyến tính, dãy truy hồi, pin', () => {
  it('miền không bị chặn vẽ đủ tới mép khung; tối ưu tại cả cạnh thì nói rõ', () => {
    const open = solveLP(parseLP('x + y >= 2; x >= 0; y >= 0; min F = 2x + y')!);
    expect(open.region.some((p) => p.x === open.bounds.xMax && p.y === open.bounds.yMax)).toBe(true);
    const tie = solveLP(parseLP('x + y <= 4; x >= 0; y >= 0; max F = x + y')!);
    expect([tie.best!, tie.alsoBest!].map((p) => p.x).sort()).toEqual([0, 4]);
    expect(solveLP(parseLP('x + 2y <= 4; x >= 0; y >= 0; max F = x + y')!).alsoBest).toBeNull();
  });
  it('hệ số thập phân viết dấu phẩy', () => expect(parseRecurrence('u_{n+1} = 0,5u_n + 1')?.expr).toContain('+ 1'));
  it('pin chỉ phóng tới E = 0', () => {
    const c = daniellCell('Ni', 'Pb')!;
    let s = {cAnode: 1, cCathode: 1, dmAnode: 0, dmCathode: 0, charge: 0, t: 0};
    for (let i = 0; i < 4000; i++) s = daniellStep(s, c, 1.5, 60);
    expect(nernstE(c, s.cAnode, s.cCathode)).toBeCloseTo(0, 6);
  });
});

describe('Khối không gian', () => {
  const kinds = ['cube', 'box', 'pyramid4', 'pyramid3', 'prism3', 'prism6', 'octahedron'] as const;
  it('mẫu thiết diện ra đúng hình ghi trên nút, với mọi kích thước', () => {
    for (const k of kinds) for (const a of [1.5, 2, 3, 5]) for (const h of [2, 4]) {
      const s = makeSolid(k, {a, h, b: 2, c: h});
      for (const p of getCrossSectionPresets(s)) {
        const got = computeCrossSection(s, p.normal, p.d).shapeName.toLowerCase();
        const want = p.label.split(' (')[0].toLowerCase();
        // hình đặc biệt hơn (thang cân, tam giác cân…) vẫn đúng tên đã ghi
        expect(got.startsWith(want) || (want === 'hình chữ nhật' && got === 'hình vuông'), `${k} a=${a} h=${h}: ${p.label} → ${got}`).toBe(true);
      }
    }
  });
  it('mặt cầu ngoại tiếp đi qua mọi đỉnh', () => {
    for (const k of kinds) for (const h of [1, 2.5, 5]) {
      const s = makeSolid(k, {a: 3, h});
      const c = circumcenter(s.verts);
      const r = s.verts.map((v) => len(sub(v, c)));
      expect(Math.max(...r) - Math.min(...r), k).toBeLessThan(1e-9);
    }
  });
});

describe('Vật lí', () => {
  it('mô hình đã chọn không bị chữ trong công thức kéo sang mô hình khác', () => {
    expect(detectPhysicsModeFromFormula('x = v_0 \\cos\\theta\\, t', 'PHYS_PROJECTILE')).toBe('PROJECTILE');
    expect(detectPhysicsModeFromFormula('a = g(\\sin\\theta - \\mu\\cos\\theta)', 'PHYS_INCLINED')).toBe('INCLINED');
    expect(detectPhysicsModeFromFormula('T = 2\\pi\\sqrt{l/g}', 'PHYS_PROJECTILE')).toBe('PENDULUM');
  });
  it('số trên hình viết kiểu Việt Nam', () => {
    expect(viNumbers('a = 1.25 m/s², x = -0.00')).toBe('a = 1,25 m/s², x = 0,00');
    expect(viNumbers('(1.5, 2.3)')).toBe('(1,5; 2,3)');
  });
  it('sóng dừng: bước sóng theo số bụng, tần số theo tốc độ', () => {
    const w = waveOf({n: 4, v: 2, A: 1, f: 1} as never, 'standing');
    expect(w.lam).toBeCloseTo(5, 9);
  });
  it('một khe chỉ có vân trung tâm, rộng theo bề rộng khe', () => {
    const P = {N: 1, d: 4, b: 1, lambda: 600};
    expect(principalOrders(P)).toHaveLength(1);
    expect(principalHalfWidth(P)).toBeCloseTo(0.6, 9);
  });
  it('mạch vẽ: hai nguồn đấu ngược, nguồn yếu được nạp; đoản mạch có điện trở trong; tụ chặn dòng', () => {
    const cell = (id: string, x: number) => ({id, kind: 'battery' as const, name: id, a: {x, y: 0}, b: {x, y: 40}});
    const two: Circuit = {
      parts: [cell('E1', 0), cell('E2', 200), {id: 'R1', kind: 'resistor', name: 'R₁', a: {x: 60, y: 0}, b: {x: 120, y: 0}}],
      wires: [[{x: 0, y: 0}, {x: 60, y: 0}], [{x: 120, y: 0}, {x: 200, y: 0}], [{x: 0, y: 40}, {x: 200, y: 40}]],
    };
    const txt = circuitScene(two).readouts!.map((r) => `${r.label}: ${r.value({E1_e: 12, E1_r: 1, E2_e: 6, E2_r: 1, R1_r: 10} as never, 0, {} as never)}`).join('\n');
    expect(txt).toContain('0,5 A');
    expect(txt).toMatch(/nạp/);
    const short: Circuit = {parts: [cell('E1', 0)], wires: [[{x: 0, y: 0}, {x: 60, y: 0}, {x: 60, y: 40}, {x: 0, y: 40}]]};
    expect(circuitScene(short).readouts!.map((r) => r.value({E1_e: 12, E1_r: 2} as never, 0, {} as never)).join(' ')).toContain('6 A');
    const cap: Circuit = {parts: [cell('E1', 0), {id: 'C1', kind: 'capacitor', name: 'C', a: {x: 60, y: 0}, b: {x: 60, y: 40}}], wires: [[{x: 0, y: 0}, {x: 60, y: 0}], [{x: 60, y: 40}, {x: 0, y: 40}]]};
    expect(circuitModel(cap)({E1_e: 12, E1_r: 0, C1_c: 100} as never).status).toMatch(/tụ/i);
  });
});

describe('Công thức viết trên bảng → đồ thị', () => {
  const plane = (s: string) => {
    const p = readPlane(s)!;
    return {...p, c: p.at(Object.fromEntries(p.configs.map((q) => [q.key, q.defaultValue])))};
  };
  it('vẽ đúng hàm đã viết, không vẽ hàm mẫu', () => {
    const same = (s: string, f: (x: number) => number) => [-2.3, -0.4, 0.7, 1.9].forEach((x) => expect(plane(s).c.f(x), `${s} tại ${x}`).toBeCloseTo(f(x), 8));
    same('y = \\sin x', Math.sin);
    same('y = 2 sin x + 1', (x) => 2 * Math.sin(x) + 1);
    same('y = -2\\sin(2x - \\frac{\\pi}{3}) + 1', (x) => -2 * Math.sin(2 * x - Math.PI / 3) + 1);
    same('y = \\cos(-3x + 1)', (x) => Math.cos(1 - 3 * x));
    same('x = -3cos(2t) cm', (t) => -3 * Math.cos(2 * t));
    same('y = \\sin^2 x', (x) => Math.sin(x) ** 2);
    same('y = x^2 - 4', (x) => x * x - 4);
    same('y = -x^3 + 3x - 0,5', (x) => -(x ** 3) + 3 * x - 0.5);
  });
  it('u = 220√2 cos(100πt): biên độ, tần số góc và khung nhìn theo công thức', () => {
    const p = plane('u = 220\\sqrt{2}\\cos(100\\pi t)');
    expect([p.c.info.A, p.c.info.w]).toEqual([expect.closeTo(311.127, 2), expect.closeTo(314.159, 2)]);
    expect(p.view.x1).toBeCloseTo(0.06, 6);
    expect(p.configs[0].unit).toBe('V');
  });
  it('nguyên hàm: F′ = f với mọi dạng, kể cả dạng phải cộng dồn', () => {
    for (const s of ['x^3', '3x^2+2x', '\\sin 2x', '\\cos(3x+1)', 'e^{2x}', '2^x', '\\sqrt{x}', '\\frac{1}{x}', '\\frac{1}{2x+1}', '\\frac{1}{\\cos^2 x}', '(2x+1)^3', 'x e^x', '\\frac{3}{\\sqrt{x}}']) {
      const {c} = plane(`\\int ${s} dx`);
      for (const x of [0.4, 1.1]) expect((c.f(x + 1e-4) - c.f(x - 1e-4)) / 2e-4, `${s} tại ${x}`).toBeCloseTo(c.g!(x), 3);
    }
  });
  it('tích phân có cận dùng đúng cận đã viết', () => expect(plane('\\int_0^{\\pi} \\sin x\\,dx').range).toEqual([0, Math.PI]));
  it('Taylor của sóng có lệch pha và dịch trục', () => {
    const {c} = plane('y = 2\\cos(3x + \\frac{\\pi}{4}) + 1');
    expect(taylor(c.info, 15)(0.6)).toBeCloseTo(c.f(0.6), 5);
  });
  it('công thức viết trên canvas không vỡ phân số, số mũ', () => {
    expect(formatCanvasMath('\\frac{x^{4}}{4} + \\left(e^{2x}\\right)')).toBe('x⁴/4 + (e²ˣ)');
    expect(piText(-Math.PI / 3)).toBe('−π/3');
  });
});

describe('Toán, Hóa: phép tính đứng sau mô hình', () => {
  it('đọc dãy số viết kiểu Việt; N và δ nhỏ nhất/lớn nhất đúng định nghĩa', () => {
    expect(numberList('2,5; 3; -4,25')).toEqual([2.5, 3, -4.25]);
    expect(numberList('1, 2, 3, 4')).toEqual([1, 2, 3, 4]);
    const eps = 0.1;
    expect(1 / (limitN(eps) + 1)).toBeCloseTo(eps, 9);
    expect(deltaFor('hole', eps)).toBeCloseTo(eps, 5);
    expect(sci(0.00159)).toBe('1,59·10⁻³');
    expect(sci(9.999e4)).toBe('1·10⁵');
  });
  it('phương trình mặt phẳng: bỏ hệ số 0 và 1, dấu trừ thật', () => {
    expect(planeText([1, -2, 3], -1)).toBe('x − 2y + 3z − 1 = 0');
    expect(planeText([0, -1, 0], 0)).toBe('−y = 0');
  });
  it('cyclohexane: mọi C–C 1,53 Å; dạng ghế góc 109,5°', () => {
    for (const form of ['chair', 'boat', 'twist', 'inverted'] as const) {
      const r = cyclohexaneRing(form);
      r.forEach((c, i) => expect(len(sub(c, r[(i + 1) % 6])), form).toBeCloseTo(1.53, 2));
    }
    const [a, b, c] = cyclohexaneRing('chair');
    const cos = (2 * 1.53 ** 2 - len(sub(a, c)) ** 2) / (2 * 1.53 ** 2);
    expect((Math.acos(cos) * 180) / Math.PI).toBeCloseTo(109.47, 0);
    expect(b).toHaveLength(3);
  });
  it('xúc tác không hạ rào xuống dưới sản phẩm; điện phân hết ion thì thoát H₂', () => {
    expect(eaCat(80, -50, 30)).toBe(50);
    expect(eaCat(100, 90, 60)).toBe(95);
    const cu = Object.values(CELLS).find((c) => c.limit)!;
    expect(lateHydrogen(cu, 1, 1)).toBe(0);
    expect(lateHydrogen(cu, 10, 600)).toBeGreaterThan(0);
  });
  it('ống nghiệm: muối sunfat gặp BaCl₂, muối clorua gặp AgNO₃ đều có kết tủa', () => {
    expect(testTubeResult('Cu', 'bacl2', false).precip).toBeTruthy();
    expect(testTubeResult('Fe3', 'agno3', false).precip).toBeTruthy();
  });
});

describe('Sinh: phép tính đứng sau mô hình', () => {
  it('phả hệ: bố mẹ mắc bệnh được đánh dấu đúng', () => {
    expect(offspring('xr', 'c4')).toMatchObject({mother: {affected: true}, father: {affected: false}});
    expect(offspring('xr', 'c2').father).toEqual({geno: 'XᵃY', affected: true});
    expect(offspring('ar', 'c1')).toMatchObject({mother: {affected: false}, father: {affected: false}});
    expect(offspring('ad', 'c2')).toMatchObject({mother: {affected: true}, father: {affected: false}});
  });
  it('đột biến: thay trùng base, mất AUG, mất mã kết thúc', () => {
    const prot = (d: string) => translate(transcribe(d));
    const G = 'TACGGACTTAAAATT';
    const say = (kind: 'sub' | 'ins' | 'del', pos: number, b: string) => classifyMutation(prot(G), prot(mutate(G, kind, pos, b)), kind, mutate(G, kind, pos, b) === G);
    expect(say('sub', 1, 'T')).toContain('chưa có đột biến');
    expect(say('sub', 2, 'G')).toContain('mất mã mở đầu');
    expect(classifyMutation(['M', 'P', '*'], ['M', 'P', 'Q', 'L'], 'sub')).toContain('mất mã kết thúc');
  });
  it('tim: thất và động mạch chủ bằng nhau khi van mở, động mạch không xuống dưới 80 mmHg', () => {
    const ph = Array.from({length: 400}, (_, i) => i / 400);
    expect(Math.max(...ph.map(ventricularPressure))).toBeCloseTo(120, 0);
    for (const x of ph) expect(aorticPressure(x)).toBeGreaterThanOrEqual(79.9);
    expect(aorticPressure(0.3)).toBeCloseTo(ventricularPressure(0.3), 9);
    for (let i = 1; i < 400; i++) expect(Math.abs(aorticPressure(ph[i]) - aorticPressure(ph[i - 1]))).toBeLessThan(6);
  });
  it('con mồi – thú săn: đi đủ một chu kì thì về chỗ cũ; vòng lớn có chu kì dài hơn', () => {
    const T = lotkaPeriod(1, 0.1, 1, 0.05, 35, 25);
    expect(T).toBeGreaterThan(2 * Math.PI);
    const last = lotkaVolterraRun(1, 0.1, 1, 0.05, 35, 25, 101, T / 100).timeline[100];
    expect(last.prey).toBeCloseTo(35, 0);
    expect(last.predator).toBeCloseTo(25, 0);
  });
  it('thiếu hẳn O₂ thì ngừng tổng hợp ATP, kể cả khi có DNP', () => {
    expect(etcRespiration(false, false, 0)).toMatchObject({atpRate: 0, rotorSpeed: 0});
    expect(etcRespiration(false, true, 0).atpRate).toBe(0);
  });
});
