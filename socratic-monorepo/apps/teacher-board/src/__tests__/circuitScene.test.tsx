import React from 'react';
import {describe, expect, it} from 'vitest';
import {fireEvent, render, screen} from '@testing-library/react';
import {CircuitEngine} from '../engines/CircuitEngine';
import {initialP, initialS} from '../engines/families/Controls';
import {speechText} from '../utils/narrate';
import {recognizeCircuit} from '../utils/circuit/sketchCircuit';
import {circuitScene, makeCircuitBlueprint} from '../utils/circuit/scene';
import {pen} from './circuitInk.fixture';

const drawn = (seed = 3) => {
  const p = pen(seed);
  return recognizeCircuit([p.line([100, 210], [100, 120], [150, 120]), p.line([150, 120], [198, 90]), p.line([208, 120], [260, 120]), ...p.meter(284, 120, 'A'), p.line([308, 120], [400, 120]), ...p.lamp(424, 120), p.line([448, 120], [540, 120], [540, 340], [340, 340]), ...p.box(300, 340, 80, 32), p.line([260, 340], [100, 340], [100, 223]), ...p.battery(100, 216, true)])!.circuit;
};
const said = (d: ReturnType<typeof circuitScene>, p: Record<string, number>, label: string) => d.readouts!.find((q) => q.label.includes(label))!.value(p, 0, initialS(d));

describe('mô hình mạch điện từ nét vẽ', () => {
  const c = drawn();
  const d = circuitScene(c);
  const p0 = initialP(d);
  const K = c.parts.find((q) => q.kind === 'switch')!;
  const R = c.parts.find((q) => q.kind === 'resistor')!;

  it('khóa mở: không dòng, có lời nhắc; đóng khóa: đúng định luật Ohm', () => {
    expect(said(d, p0, 'Dòng mạch chính')).toBe('0 A');
    expect(JSON.stringify(d.draw(p0, 0, initialS(d)))).toContain('K đang mở');
    const on = {...p0, [`${K.id}_k`]: 1, [`${R.id}_r`]: 12};
    expect(said(d, on, 'Dòng mạch chính')).toBe('0,5 A');
    expect(said(d, on, 'tương đương')).toBe('24 Ω');
    expect(said(d, on, 'Cách mắc')).toBe('Đ nối tiếp R');
  });

  it('mọi hình vẽ hữu hạn, nằm trong khung; hạt chỉ chạy khi có dòng', () => {
    const dots = (p: Record<string, number>, t: number) => d.draw(p, t, initialS(d)).filter((q) => q.t === 'circle' && q.r === 3.4) as {cx: number; cy: number}[];
    expect(dots(p0, 0).length).toBe(0);
    const on = {...p0, [`${K.id}_k`]: 1};
    const a = dots(on, 0);
    const b = dots(on, 0.1);
    expect(a.length).toBeGreaterThan(10);
    expect(JSON.stringify(a)).not.toBe(JSON.stringify(b));
    for (const q of b) expect(q.cx > 0 && q.cx < d.viewBox[0] && q.cy > 0 && q.cy < d.viewBox[1]).toBe(true);
    for (const sh of d.draw(on, 1, initialS(d))) for (const v of Object.values(sh)) if (typeof v === 'number') expect(Number.isFinite(v)).toBe(true);
  });

  it('chạm: khóa đổi trạng thái, linh kiện được chọn, chỗ trống thì không', () => {
    const hits = new Set<string>();
    for (let x = 0; x < d.viewBox[0]; x += 6) for (let y = 0; y < d.viewBox[1]; y += 6) hits.add(JSON.stringify(d.tap!(x, y, p0, initialS(d))));
    expect(hits).toContain(JSON.stringify([`${K.id}_k`, 1]));
    for (const q of c.parts.filter((x) => ['battery', 'resistor', 'lamp'].includes(x.kind))) expect(hits).toContain(JSON.stringify(['sel', q.id]));
    expect(d.tap!(d.viewBox[0] / 2, d.viewBox[1] / 2, p0, initialS(d))).toBeNull();
  });

  it('nối tắt nguồn: báo đoản mạch, không hiện số vô lí', () => {
    const s = circuitScene({parts: c.parts.filter((q) => q.kind === 'battery').map((q) => ({...q, a: {x: 0, y: 0}, b: {x: 20, y: 0}})), wires: [[{x: 0, y: 0}, {x: 0, y: 90}, {x: 20, y: 90}, {x: 20, y: 0}]]});
    expect(said(s, initialP(s), 'Dòng mạch chính')).toBe('rất lớn');
    expect(JSON.stringify(s.draw(initialP(s), 0, initialS(s)))).toContain('ĐOẢN MẠCH');
  });

  it('dựng được trên bảng, lời đọc cho học sinh khiếm thị không còn kí hiệu lạ', () => {
    render(<CircuitEngine blueprint={makeCircuitBlueprint(c)} />);
    expect(screen.getByTestId('scene-svg')).toBeTruthy();
    fireEvent.click(screen.getByText('Đóng K'));
    expect(document.body.textContent).toContain('K đóng');
    for (const q of d.readouts!) expect(speechText(`${q.label}: ${q.value({...p0, [`${K.id}_k`]: 1}, 0, initialS(d))}`)).not.toMatch(/[Ωµ∥₀-₉]/);
  });
});
