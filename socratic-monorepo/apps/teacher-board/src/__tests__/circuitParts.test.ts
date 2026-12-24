import {describe, expect, it} from 'vitest';
import {initialP, initialS} from '../engines/families/Controls';
import {circuitScene, makeCircuitBlueprint} from '../utils/circuit/scene';
import {recognizeCircuit} from '../utils/circuit/sketchCircuit';
import {speechText} from '../utils/narrate';
import {PARTS, pen} from './circuitInk.fixture';

const scene = (name: string) => {
  const c = recognizeCircuit(PARTS[name][0](pen(3)))!.circuit;
  const d = circuitScene(c);
  const p = initialP(d);
  const id = (k: string) => c.parts.find((q) => q.kind === k)!.id;
  const say = (label: string, q = p) => d.readouts!.find((r) => r.label.includes(label))!.value(q, 0, initialS(d));
  /** chạy như trên màn hình tới giây t */
  const play = (q: Record<string, number>, from: number, to: number) => {
    let s = d.draw(q, from, initialS(d));
    for (let t = from + 0.02; t <= to; t += 0.02) s = d.draw(q, t, initialS(d));
    return JSON.stringify(s);
  };
  return {c, d, p, id, say, play};
};

describe('mô hình chạy đúng theo từng linh kiện đã vẽ', () => {
  it('mạch nào cũng vẽ được, số hữu hạn, trong khung; lời đọc không còn kí hiệu lạ', () => {
    for (const name of Object.keys(PARTS)) {
      const {c, d, p} = scene(name);
      const s = initialS(d);
      for (const t of [0, 0.4, 3.2, 0.1]) for (const sh of d.draw(p, t, s)) for (const [k, v] of Object.entries(sh)) if (typeof v === 'number') expect(Number.isFinite(v), `${name} ${sh.t}.${k}`).toBe(true);
      for (const sh of d.draw(p, 1, s)) if (sh.t === 'text') expect(sh.x > -4 && sh.x < d.viewBox[0] + 4 && sh.y > 0 && sh.y < d.viewBox[1], `${name}: "${sh.s}"`).toBe(true);
      for (const r of d.readouts!) {
        const v = r.value(p, 0, s);
        expect(v, `${name} ${r.label}`).not.toMatch(/NaN|Infinity|undefined/);
        expect(speechText(`${r.label}: ${v}`), name).not.toMatch(/[Ωµ∥₀-₉]/);
      }
      expect(makeCircuitBlueprint(c).socraticQuestion).toContain('?');
    }
  });
  it('tụ nạp dần rồi phóng qua cuộn cảm khi gạt khóa', () => {
    const {p, id, d, play} = scene('khóa hai vị trí, tụ, cuộn cảm');
    expect(play({...p, [`${id('spdt')}_k`]: 1}, 0, 0.3)).toContain('chưa có điện');
    play(p, 0, 1);
    expect(JSON.stringify(d.draw({...p, [`${id('spdt')}_k`]: 1}, 1.2, initialS(d)))).toContain('Mạch dao động');
  });
  it('cuộn cảm làm dòng lên từ từ tới đúng giá trị E / (R + r)', () => {
    const {p, play, say} = scene('cuộn cảm vẽ từng cung rời, có pin và khóa');
    expect(play(p, 0, 0.6)).toContain('chống lại sự tăng');
    expect(play(p, 0, 9)).not.toContain('chống lại sự tăng');
    expect(say('Dòng mạch chính')).toBe('1,09 A');
  });
  it('cộng hưởng: ở tần số riêng, dòng lớn nhất và cùng pha với điện áp', () => {
    const {p, id, say} = scene('nguồn ~, R, L, C nối tiếp');
    const f0 = 1 / (2 * Math.PI * Math.sqrt(0.5 * 1e-4));
    const q = {...p, [`${id('ac')}_f`]: f0};
    expect(say('Độ lệch pha', q)).toContain('cùng pha');
    expect(say('Cộng hưởng', q)).toContain('đang cộng hưởng');
    expect(say('Tổng trở', q)).toBe('11 Ω');
  });
  it('cầu chì đứt khi quá dòng, đèn tắt; nhiệt điện trở nóng thì dòng tăng; quang điện trở sáng thì dòng tăng', () => {
    const f = scene('cầu chì, đèn');
    expect(f.say('Cầu chì', {...f.p, [`${f.id('fuse')}_i`]: 0.5})).toBe('đã đứt');
    expect(f.say('Dòng mạch chính', {...f.p, [`${f.id('fuse')}_i`]: 0.5})).toBe('0 A');
    const amps = (s: string) => Number(s.replace(' A', '').replace(',', '.'));
    const t = scene('nhiệt điện trở, ampe kế');
    expect(amps(t.say('Số chỉ ampe kế', {...t.p, [`${t.id('thermistor')}_t`]: 60}))).toBeGreaterThan(2 * amps(t.say('Số chỉ ampe kế')));
    const l = scene('quang điện trở, ampe kế');
    expect(amps(l.say('Số chỉ ampe kế', {...l.p, [`${l.id('ldr')}_x`]: 1000}))).toBeGreaterThan(3 * amps(l.say('Số chỉ ampe kế')));
  });
  it('chỉnh lưu cầu: điện áp trên tải không đổi chiều, có tụ lọc thì phẳng hơn', () => {
    expect(scene('chỉnh lưu cầu, bốn điốt xếp hai cột').say('Điện áp trên')).toContain('một chiều, nhấp nhô');
    const {p, id, say} = scene('chỉnh lưu cầu hình thoi, có tụ lọc');
    expect(say('Điện áp trên', {...p, [`${id('capacitor')}_c`]: 1000, [`${id('resistor')}_r`]: 100})).toContain('gần như phẳng');
  });
  it('biến áp: U₂ theo tỉ số vòng dây; con chạy đổi phần điện trở có dòng', () => {
    const t = scene('máy biến áp, đèn');
    expect(t.say('điện áp hai cuộn', {...t.p, [`${t.id('transformer')}_n`]: 0.5})).toMatch(/U₂ = (6|5,99) V/);
    const r = scene('biến trở con chạy, đèn');
    expect(r.say('Dòng mạch chính', {...r.p, [`${r.id('pot')}_x`]: 0})).toBe('1 A');
    expect(r.d.grip?.key).toBe(`${r.id('pot')}_x`);
  });
});
