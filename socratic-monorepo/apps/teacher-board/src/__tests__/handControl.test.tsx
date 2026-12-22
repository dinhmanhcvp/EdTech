// Tay trên bảng phấn điều khiển mọi mô phỏng: bộ riêng (HandControl) và bộ chung cho thanh trượt gốc (HandRangeDriver)
import React, {useRef, useState} from 'react';
import {act, cleanup, render, screen} from '@testing-library/react';
import {afterEach, beforeEach, describe, expect, it} from 'vitest';
import {CHALK_FRAME_KEY, driveRange, handBus, handFocus} from '../utils/chalkFrame';
import {HandControl, HandRangeDriver} from '../engines/families/HandControl';

const hand = (u: number) => act(() => handBus.publish({u, v: 0.5, down: true}));

const Sim: React.FC<{tid: string; explicit?: boolean}> = ({tid, explicit}) => {
  const ref = useRef<HTMLDivElement>(null);
  const [a, setA] = useState(0);
  const [b, setB] = useState(0);
  const [k, setK] = useState(0);
  return (
    <div ref={ref} data-testid={tid}>
      {explicit && <HandControl targets={[{key: 'k', label: 'K', min: 0, max: 10, step: 1}]} set={(_, v) => setK(v)} />}
      <label>
        <span>Góc</span>
        <input data-testid={`${tid}-a`} type="range" min={0} max={90} step={1} value={a} onChange={(e) => setA(Number(e.target.value))} />
      </label>
      <label>
        <span>Khối lượng</span>
        <input data-testid={`${tid}-b`} type="range" min={1} max={5} step={0.5} value={b} onChange={(e) => setB(Number(e.target.value))} />
      </label>
      <output data-testid={`${tid}-k`}>{k}</output>
      <HandRangeDriver root={ref} />
    </div>
  );
};

describe('Tay điều khiển mô phỏng', () => {
  beforeEach(() => {
    localStorage.setItem(CHALK_FRAME_KEY, JSON.stringify({on: true, handPx: 44}));
    handFocus.el = null;
  });
  afterEach(() => {
    cleanup();
    localStorage.removeItem(CHALK_FRAME_KEY);
  });

  it('driveRange: kẹp thang, làm tròn theo bước, báo sự kiện cho React', () => {
    const r = document.createElement('input');
    r.type = 'range';
    r.min = '1';
    r.max = '5';
    r.step = '0.5';
    let n = 0;
    r.addEventListener('input', () => n++);
    driveRange(r, 0.37);
    expect(r.value).toBe('2.5');
    driveRange(r, 2);
    expect(r.value).toBe('5');
    expect(n).toBe(2);
  });

  it('bộ chung: kéo thanh đầu; chạm thanh khác thì tay chuyển sang thanh đó', () => {
    render(<Sim tid="s" />);
    hand(0.5);
    expect((screen.getByTestId('s-a') as HTMLInputElement).value).toBe('45');
    expect(screen.getByTestId('hand-range').textContent).toContain('Góc');
    act(() => {
      screen.getByTestId('s-b').dispatchEvent(new Event('pointerdown', {bubbles: true}));
    });
    hand(1);
    expect((screen.getByTestId('s-b') as HTMLInputElement).value).toBe('5');
    expect((screen.getByTestId('s-a') as HTMLInputElement).value).toBe('45');
  });

  it('hai mô phỏng trên bảng: chỉ cái chạm gần nhất nhận tay', () => {
    render(
      <>
        <Sim tid="x" />
        <Sim tid="y" />
      </>,
    );
    act(() => {
      screen.getByTestId('x').dispatchEvent(new Event('pointerdown', {bubbles: true}));
    });
    hand(1);
    expect((screen.getByTestId('x-a') as HTMLInputElement).value).toBe('90');
    expect((screen.getByTestId('y-a') as HTMLInputElement).value).toBe('0');
  });

  it('mô phỏng có bộ riêng: bộ chung nhường, thanh gốc đứng yên', () => {
    render(<Sim tid="e" explicit />);
    hand(0.7);
    expect(screen.getByTestId('e-k').textContent).toBe('7');
    expect((screen.getByTestId('e-a') as HTMLInputElement).value).toBe('0');
  });

  it('bộ riêng: chạm thanh trượt của chính mô phỏng thì tay đổi sang đại lượng đó, thanh của mô phỏng khác thì không', () => {
    const Two: React.FC<{tid: string}> = ({tid}) => {
      const [v, setV] = useState<Record<string, number>>({a: 0, b: 0});
      const T = [{key: 'a', label: 'A', min: 0, max: 10, step: 1}, {key: 'b', label: 'B', min: 0, max: 10, step: 1}];
      return (
        <div data-testid={tid}>
          <HandControl targets={T} set={(k, x) => setV((s) => ({...s, [k]: x}))} />
          {T.map((q) => <input key={q.key} data-testid={`${tid}-param-${q.key}`} type="range" min={0} max={10} readOnly value={v[q.key]} />)}
        </div>
      );
    };
    render(<><Two tid="p" /><Two tid="q" /></>);
    const sel = () => (screen.getAllByTestId('scene-hand')[0].querySelector('select') as HTMLSelectElement).value;
    act(() => {
      screen.getByTestId('q-param-b').dispatchEvent(new Event('pointerdown', {bubbles: true}));
    });
    expect(sel()).toBe('a');
    act(() => {
      screen.getByTestId('p-param-b').dispatchEvent(new Event('pointerdown', {bubbles: true}));
    });
    expect(sel()).toBe('b');
    handFocus.el = screen.getByTestId('p');
    hand(0.6);
    expect((screen.getByTestId('p-param-b') as HTMLInputElement).value).toBe('6');
    expect((screen.getByTestId('p-param-a') as HTMLInputElement).value).toBe('0');
  });

  it('tắt chế độ bảng phấn: không hiện, không nhận tay', () => {
    localStorage.removeItem(CHALK_FRAME_KEY);
    render(<Sim tid="o" explicit />);
    hand(1);
    expect(screen.queryByTestId('scene-hand')).toBeNull();
    expect((screen.getByTestId('o-a') as HTMLInputElement).value).toBe('0');
  });
});
