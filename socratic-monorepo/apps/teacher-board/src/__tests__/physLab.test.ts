import {describe, it, expect} from 'vitest';
import {PHYS_EXPERIMENTS} from '../utils/lab/phys/experiments';
import type {PhysAction} from '../utils/lab/phys/types';
import {initialPhys, linearFit, mean, meanAbsDev, noisy, optionOrder, physCtx, physReducer, physStepsDone, physVerdict, roundTo, runPhys, tableCols} from '../utils/lab/phys/engine';

describe('Phòng thực hành Vật lí: công cụ thống kê', () => {
  it('trung bình, sai số tuyệt đối trung bình, làm tròn theo độ chia', () => {
    expect(mean([1, 2, 3])).toBe(2);
    expect(meanAbsDev([9.9, 10.1, 10, 10.2, 9.8])).toBeCloseTo(0.12, 10);
    expect(roundTo(12.347, 0.1)).toBeCloseTo(12.3, 10);
    expect(roundTo(12.347, 0.002)).toBeCloseTo(12.348, 10);
  });

  it('hồi quy: đường thẳng chính xác cho R² = 1; thiếu điểm cho NaN', () => {
    const fit = linearFit([1, 2, 3, 4], [3, 5, 7, 9]);
    expect(fit.slope).toBeCloseTo(2, 10);
    expect(fit.intercept).toBeCloseTo(1, 10);
    expect(fit.r2).toBeCloseTo(1, 10);
    expect(Number.isNaN(linearFit([1], [1]).slope)).toBe(true);
    expect(Number.isNaN(linearFit([2, 2, 2], [1, 2, 3]).slope)).toBe(true);
    expect(Number.isNaN(linearFit([0.86, 0.85, 0.87], [0.3, 0.3, 0.3]).r2)).toBe(true); // đo lặp ở một quãng đường: chưa có đồ thị
  });

  it('nhiễu có hạt giống lặp lại được và thay đổi giữa các lần đo', () => {
    const e = PHYS_EXPERIMENTS.find((x) => x.id === 'FREE_FALL_G')!;
    const a = runPhys(e, [{type: 'measure'}, {type: 'measure'}, {type: 'measure'}]);
    const b = runPhys(e, [{type: 'measure'}, {type: 'measure'}, {type: 'measure'}]);
    expect(a.rows).toEqual(b.rows);
    expect(new Set(a.rows.map((r) => r.t)).size).toBeGreaterThan(1);
    // mỗi phiên đo có hạt giống riêng: hai em không ra cùng một bộ số
    const of = (seed: number) => physReducer(e, initialPhys(e, seed), {type: 'measure'}).rows;
    expect(of(7)).not.toEqual(of(8));
    expect(noisy(1, 0, 0.01, () => 0.5)).toBeCloseTo(1, 10);
  });
});

describe('Phòng thực hành Vật lí: dữ liệu bài', () => {
  it('mã bài không trùng, có bước, câu hỏi hợp lệ, thao tác mẫu', () => {
    expect(new Set(PHYS_EXPERIMENTS.map((e) => e.id)).size).toBe(PHYS_EXPERIMENTS.length);
    for (const e of PHYS_EXPERIMENTS) {
      expect(e.steps.length, e.id).toBeGreaterThanOrEqual(2);
      expect(e.script.length, e.id).toBeGreaterThan(0);
      for (const q of e.questions) expect(q.answer >= 0 && q.answer < q.options.length, e.id).toBe(true);
      for (const sl of e.sliders) expect(sl.value >= sl.min && sl.value <= sl.max, `${e.id}/${sl.key}`).toBe(true);
    }
  });
});

describe('Phòng thực hành Vật lí: làm theo thao tác mẫu', () => {
  for (const e of PHYS_EXPERIMENTS) {
    it(`${e.id}: hoàn thành mọi bước và kết quả đạt`, () => {
      const st = runPhys(e, e.script);
      const done = physStepsDone(e, st);
      expect(e.steps.filter((_, i) => !done[i]).map((s) => s.text)).toEqual([]);
      expect(e.verdict(physCtx(e, st)).ok, e.verdict(physCtx(e, st)).text).toBe(true);
    });
    it(`${e.id}: chưa đo thì chưa xong bước nào cần số liệu`, () => {
      const st = initialPhys(e);
      const done = physStepsDone(e, st);
      if (e.columns.length) expect(done.some(Boolean)).toBe(false);
    });
  }
});

describe('Phòng thực hành Vật lí: kết quả định lượng', () => {
  const get = (id: string) => PHYS_EXPERIMENTS.find((e) => e.id === id)!;
  it('đo g bằng rơi tự do và con lắc đơn cho ≈ 9,79', () => {
    const r1 = physCtx(get('FREE_FALL_G'), runPhys(get('FREE_FALL_G'), get('FREE_FALL_G').script));
    const r2 = physCtx(get('PENDULUM_G'), runPhys(get('PENDULUM_G'), get('PENDULUM_G').script));
    expect(r1.results.gfit).toBeGreaterThan(9.5);
    expect(r1.results.gfit).toBeLessThan(10.1);
    expect(r2.results.g).toBeGreaterThan(9.4);
    expect(r2.results.g).toBeLessThan(10.2);
  });

  it('pin: E ≈ 1,52 V, r ≈ 0,82 Ω; chỉ đo một điểm thì không có kết quả', () => {
    const e = get('EMF_INTERNAL_R');
    const c = physCtx(e, runPhys(e, e.script));
    expect(c.results.E).toBeCloseTo(1.52, 1);
    expect(c.results.r).toBeGreaterThan(0.6);
    expect(c.results.r).toBeLessThan(1.05);
    const one = physCtx(e, runPhys(e, [{type: 'measure'}]));
    expect(Number.isNaN(one.results.E)).toBe(true);
  });

  it('sai số phép đo: thước kẹp cho sai số tỉ đối nhỏ hơn thước thẳng; ghi kết quả chứa giá trị thật', () => {
    const e = get('ERROR_MEASURE');
    const ruler = physCtx(e, runPhys(e, [{type: 'choose', key: 'inst', value: 'ruler'}, ...Array(6).fill({type: 'measure'})]));
    const cal = physCtx(e, runPhys(e, [{type: 'choose', key: 'inst', value: 'caliper'}, ...Array(6).fill({type: 'measure'})]));
    expect(cal.results.rel).toBeLessThan(ruler.results.rel / 5);
    expect(Math.abs(cal.results.mean - 12.347)).toBeLessThanOrEqual(cal.results.dL);
  });

  it('chọn thang không phù hợp (một chu kì chiếm quá ít ô) cho kết quả kém chính xác', () => {
    const e = get('SOUND_FREQUENCY');
    const good = physCtx(e, runPhys(e, [{type: 'set', key: 'td', value: 0.5}, ...Array(6).fill({type: 'measure'})]));
    const bad = physCtx(e, runPhys(e, [{type: 'set', key: 'td', value: 2}, ...Array(6).fill({type: 'measure'})]));
    expect(Math.abs(bad.results.fmean - 440)).toBeGreaterThan(Math.abs(good.results.fmean - 440));
    expect(Math.abs(good.results.fmean - 440)).toBeLessThan(8);
  });

  it('va chạm: động lượng bảo toàn; mềm mất nhiều động năng hơn đàn hồi', () => {
    const e = get('COLLISION_MOMENTUM');
    const c = physCtx(e, runPhys(e, e.script));
    expect(c.results.dpmean).toBeLessThan(6);
    expect(c.results.lossEl).toBeLessThan(5);
    expect(c.results.lossSoft).toBeGreaterThan(20);
  });

  it('dụng cụ chưa ở trạng thái đọc được thì không ghi dòng nào: đòn bẩy nghiêng, dây chưa có sóng dừng, ống chưa cộng hưởng', () => {
    for (const id of ['LEVER_MOMENT', 'STANDING_WAVE', 'SOUND_SPEED']) {
      const st = initialPhys(get(id));
      expect(get(id).block!(st.p, st.s), id).toBeTruthy();
      expect(physReducer(get(id), st, {type: 'measure'}).rows, id).toEqual([]);
    }
    // hai bụng sóng (2f₁) không được tính là f₁
    const w = get('STANDING_WAVE');
    expect(w.block!({L: 0.8, f: 60}, {})).toContain('hai bụng');
    expect(w.block!({L: 0.8, f: 30}, {})).toBeNull();
  });

  it('không trộn hai loạt đo: đổi bề mặt / lò xo thì chỉ tính các dòng của điều kiện đang chọn', () => {
    const e = get('FRICTION');
    const run = (surf: string, ms: number[]): PhysAction[] => [{type: 'choose', key: 'surf', value: surf}, ...ms.flatMap((m): PhysAction[] => [{type: 'set', key: 'm', value: m}, {type: 'measure'}])];
    const st = runPhys(e, [...run('wood', [0.2, 0.4, 0.6, 0.8]), ...run('rubber', [0.2, 0.4])]);
    expect(st.rows.length).toBe(6);
    expect(physCtx(e, st).rows.length).toBe(2);
    expect(physVerdict(e, st)).toMatchObject({ok: false});
    expect(physVerdict(e, st).text).toContain('còn thiếu');
    const full = runPhys(e, run('rubber', [0.2, 0.4, 0.6, 0.8]));
    expect(physVerdict(e, full).ok, physVerdict(e, full).text).toBe(true);
    expect(tableCols(e)[0].labels![2]).toBe('Cao su');
  });

  it('đáp án đúng không nằm cố định ở vị trí đầu', () => {
    const at = PHYS_EXPERIMENTS.flatMap((e) => e.questions.map((q) => optionOrder(q).indexOf(q.answer)));
    expect(new Set(at).size).toBeGreaterThan(2);
    for (const q of PHYS_EXPERIMENTS.flatMap((e) => e.questions)) expect([...optionOrder(q)].sort()).toEqual(q.options.map((_, i) => i));
  });

  it('chọn đồng hồ bấm giây: số đo chỉ tới 0,01 s, tản mạn hơn hẳn cổng quang, và hai loạt đo không trộn vào nhau', () => {
    for (const [id, key] of [['SPEED', 's'], ['FREE_FALL_G', 'h']] as const) {
      const e = get(id);
      const many = Array(20).fill({type: 'measure'});
      const st = runPhys(e, [...many, {type: 'choose', key: 'timer', value: 'watch'}, ...many]);
      const hand = physCtx(e, st);
      expect(hand.rows.length, id).toBe(20);
      for (const r of hand.rows) {
        expect(Math.abs(r.t * 100 - Math.round(r.t * 100)), id).toBeLessThan(1e-6);
        expect(r.t).toBeGreaterThan(0);
      }
      const gate = physCtx(e, physReducer(e, st, {type: 'choose', key: 'timer', value: 'gate'}));
      expect(gate.rows.length, id).toBe(20);
      expect(hand.results.rel, id).toBeGreaterThan(5 * gate.results.rel);
      expect(st.p[key]).toBeGreaterThan(0);
    }
  });

  it('tối đa 40 lần đo; xóa dòng và xóa hết hoạt động', () => {
    const e = get('SPEED');
    let st = runPhys(e, Array(50).fill({type: 'measure'}));
    expect(st.rows.length).toBe(40);
    st = physReducer(e, st, {type: 'delete', i: 0});
    expect(st.rows.length).toBe(39);
    st = physReducer(e, st, {type: 'clear'});
    expect(st.rows).toEqual([]);
    expect(runPhys(get('SAFETY'), [{type: 'measure'}]).rows).toEqual([]);
  });
});
