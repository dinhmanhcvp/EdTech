import {describe, expect, it} from 'vitest';
import {compileNode, parseExpr} from '../utils/mathExpr';
import {PRESETS, fold, matchPresetId} from '../utils/presets';
import {DRAFT_MODELS, registerUserModel} from '../utils/userModels';
import {checkModel, compileModel, evaluator} from '../utils/userModels/compile';
import curveSample from '../utils/userModels/mauDoThi.json';
import processSample from '../utils/userModels/mauQuyTrinh.json';
import {solveGripAll} from '../engines/families/HandControl';
import type {UserCurveSpec, UserModelSpec, UserProcessSpec} from '../utils/userModels/types';

const press = DRAFT_MODELS['may-ep-thuy-luc'];
const clone = (): UserModelSpec => JSON.parse(JSON.stringify(press));

describe('mô hình khai báo bằng dữ liệu', () => {
  it('biểu thức nhận tên nhiều kí tự khi được khai báo', () => {
    expect(compileNode(parseExpr('F1*S2/S1', ['F1', 'S1', 'S2']))({F1: 50, S1: 2, S2: 20})).toBe(500);
  });

  it('máy ép thủy lực qua mọi cổng máy', () => {
    expect(checkModel(press)).toEqual([]);
  });

  it('cổng máy bắt được: sai công thức, thanh trượt vô tác dụng, ra khỏi khung, nút 3D thiếu, cướp câu mẫu', () => {
    const wrong = clone();
    wrong.vars.F2 = 'F1*S1/S2';
    expect(checkModel(wrong).join()).toContain('phép thử "F2"');
    expect(checkModel({...press, id: 'thu-gach-noi', keywords: ['xi lanh pit tong thu'], examples: ['xi-lanh, pít-tông thử']})).toEqual([]);
    const twice = compileModel({...press, params: press.params.map((q) => ({...q, label: `${q.label} (${q.unit})`}))});
    expect((twice.data as {sliders: {label: string}[]}).sliders.map((q) => q.label)).toEqual(press.params.map((q) => q.label));
    const {num, env, text} = evaluator({params: press.params, vars: {}});
    expect(text('α = {floor(3.7)}°, {F1} N, {sai(}', env({F1: 5}))).toBe('α = 3°, 5 N, {sai(}');
    const raw = clone();
    raw.view2d.shapes.push({t: 'text', x: 60, y: 300, s: 'M = {khongCo(}'});
    expect(checkModel(raw).join()).toContain('còn nguyên ngoặc nhọn');
    expect([num('max(0, min(3, (1+4)*2)) + 1', env({})), num('min(-2, max(-5, -7))', env({}))]).toEqual([4, -5]);
    const c0 = press.checks[0];
    expect(checkModel({...press, checks: [{...c0, equals: `${c0.equals}*2/2`}, ...press.checks.slice(1)]})).toEqual([]);
    expect(checkModel({...press, checks: [{...c0, equals: `${c0.equals}*2`}]}).join()).toContain(`(= ${c0.equals}*2)`);
    const dead = clone();
    dead.params.push({key: 'k', label: 'Thừa', min: 0, max: 1, step: 1, value: 0});
    expect(checkModel(dead).join()).toContain('thanh k không đổi gì');
    const far = clone();
    far.view2d.shapes.push({t: 'line', x1: 0, y1: 0, x2: '10*F1', y2: 0});
    expect(checkModel(far).join()).toMatch(/ra ngoài khung.*"x2":"10\*F1"/);
    const noNode = clone();
    noNode.view3d.bind.push({node: 'Ghost'});
    expect(checkModel(noNode).join()).toContain('Ghost');
    // chỉ mở 2D thì cảnh 3D hỏng không chặn nữa, còn lỗi của hình 2D vẫn chặn
    expect(checkModel({...noNode, only2d: true})).toEqual([]);
    expect(checkModel({...far, only2d: true}).join()).toContain('ra ngoài khung');
    const steal = clone();
    const taken = Object.values(PRESETS)[0].examples[0];
    steal.keywords.push(fold(taken).replace(/[^a-z0-9 ]/g, ''));
    steal.examples.push(taken);
    expect(checkModel(steal).join()).toContain('đã thuộc mô phỏng');
  });

  it('đăng ký lúc chạy: từ khóa mở đúng mô hình, có cả 2D và 3D', () => {
    expect(matchPresetId('máy ép thủy lực')).toBeNull();
    const id = registerUserModel(press);
    expect(matchPresetId('máy ép thủy lực')).toBe(id);
    const spec = PRESETS[id];
    if (spec.family !== 'SCENE_LAB') throw new Error('sai họ');
    const p = {F1: 50, S1: 2, S2: 20, h1: 5};
    expect(spec.data.draw(p, 0, {}).some((s) => s.t === 'text' && s.s === 'F2 = 500 N')).toBe(true);
    expect(spec.data.view3d).toBe(press);
    delete PRESETS[id];
  });

  it('vật cầm: rê cần pít-tông tới chỗ nào thì thanh trượt nhận đúng giá trị ở chỗ đó; vật đứng yên thì không đạt', () => {
    const made = compileModel(press);
    if (made.family !== 'SCENE_LAB') throw new Error('sai họ');
    const p = {F1: 50, S1: 2, S2: 20, h1: 5};
    const target = made.data.grip!.at!({...p, h1: 8}, {}, 0)!;
    expect(solveGripAll(made.data, p, {}, target, 0, made.data.grip!).h1).toBeCloseTo(8, 1);
    const stuck = clone();
    stuck.grips![0].at = [130, 200];
    expect(checkModel(stuck).join()).toContain('đứng yên trên hình 2D');
  });

  it('chuyển động theo t: phải thấy ở cả 2D và 3D, cảnh lặp không được trôi khỏi khung', () => {
    const still = clone();
    still.time = {max: 4, loop: true};
    expect(checkModel(still).join()).toMatch(/2D đứng yên.*3D đứng yên/);
    const drift = clone();
    drift.time = {max: 4, loop: true};
    drift.view2d.shapes.push({t: 'circle', cx: '100 + 40*t', cy: 20, r: 4});
    expect(checkModel(drift).join()).toContain('ra ngoài khung');
    const swing = clone();
    swing.time = {max: 4, loop: true};
    swing.view2d.shapes.push({t: 'circle', cx: '460 + 20*sin(pi*t/2)', cy: 20, r: 4});
    swing.view3d.bind.push({node: 'Gauge', rotationZ: '0.05*sin(pi*t/2)', rotationY: '30*t'}); // quay đều: góc lớn không phải là bay xa
    expect(checkModel(swing)).toEqual([]);
  });

  it('họ đồ thị và họ quy trình: mẫu đạt, hỏng thì bắt được', () => {
    const curve = curveSample as unknown as UserCurveSpec;
    const steps = processSample as unknown as UserProcessSpec;
    expect(checkModel(curve)).toEqual([]);
    expect(checkModel(steps)).toEqual([]);
    const made = compileModel(curve);
    if (made.family !== 'CURVE_LAB') throw new Error('sai họ');
    expect(made.data.curves[0].fn(0, {T0: 80, Tm: 20, k: 0.1})).toBe(80);
    const bent = (expr: string) => checkModel({...curve, curve: {...curve.curve, curves: [{...curve.curve.curves[0], expr}, ...curve.curve.curves.slice(1)]}}).join();
    const base = curve.curve.curves[0].expr;
    expect(bent(`${base} + 40*(1+sign(x-5))/2`)).toContain('nhảy dựng đứng tại x = 5');
    expect(bent(`${base} + 40/(1+exp(-60*(x-5)))`)).not.toContain('nhảy dựng đứng'); // dốc nhưng liên tục
    const c = structuredClone(curve);
    c.curve.curves[0].expr = 'T0*50';
    expect(checkModel(c).join()).toContain('nằm ngoài khung');
    const s = structuredClone(steps);
    s.process.items = s.process.items.map((q) => ({...q, frames: q.frames.filter((f) => f.at !== 4)}));
    expect(checkModel(s).join()).toContain('không đổi gì trên hình');
    s.process.items[0].fill = 'url(https://x.example/a)';
    expect(checkModel(s).join()).toContain('màu không hợp lệ (cần #RRGGBB): ');
  });
});
