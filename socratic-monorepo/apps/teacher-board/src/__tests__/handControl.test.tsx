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

  it('mô hình nạp chậm: bộ riêng xuất hiện sau thì bộ chung cất nút, không hiện hai dãy', async () => {
    const wait = (ms: number) => act(() => new Promise<void>((r) => setTimeout(r, ms)));
    const {rerender} = render(<Sim tid="l" />);
    await wait(400);
    expect(screen.queryByTestId('hand-range')).not.toBeNull();
    rerender(<Sim tid="l" explicit />);
    await wait(700);
    expect(screen.queryByTestId('hand-range')).toBeNull();
    expect(screen.queryByTestId('scene-hand')).not.toBeNull();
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
    const sel = () => screen.getAllByTestId('scene-hand')[0].getAttribute('data-key');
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

  it('tay hóa ra là tay tì (cancel): bộ riêng và bộ chung trả đại lượng về như trước khi tay đặt xuống', () => {
    const One: React.FC = () => {
      const [v, setV] = useState(3);
      return (
        <div data-testid="c">
          <HandControl targets={[{key: 'a', label: 'A', min: 0, max: 10, step: 1}]} set={(_, x) => setV(x)} />
          <input data-testid="c-param-a" type="range" min={0} max={10} readOnly value={v} />
        </div>
      );
    };
    render(<><One /><Sim tid="g" /></>);
    handFocus.el = screen.getByTestId('c');
    hand(0.9);
    expect((screen.getByTestId('c-param-a') as HTMLInputElement).value).toBe('9');
    act(() => handBus.publish({u: 0.9, v: 0.5, down: false, cancel: true}));
    expect((screen.getByTestId('c-param-a') as HTMLInputElement).value).toBe('3');
    handFocus.el = screen.getByTestId('g');
    hand(0.5);
    expect((screen.getByTestId('g-a') as HTMLInputElement).value).toBe('45');
    act(() => handBus.publish({u: 0.5, v: 0.5, down: false, cancel: true}));
    expect((screen.getByTestId('g-a') as HTMLInputElement).value).toBe('0');
  });

  it('vùng tay = khung mô hình: tay đặt ngoài khung không điều khiển; trong khung thì chạy theo bề ngang khung; nhãn to chọn đại lượng', () => {
    const W = window.innerWidth;
    const H = window.innerHeight;
    const Z: React.FC = () => {
      const [v, setV] = useState<Record<string, number>>({a: 0, b: 0});
      const T = [{key: 'a', label: 'A', min: 0, max: 10, step: 1}, {key: 'b', label: 'B', min: 0, max: 10, step: 1}];
      return (
        <div data-testid="simulation-widget">
          <HandControl targets={T} set={(k, x) => setV((s) => ({...s, [k]: x}))} />
          <output data-testid="z-a">{v.a}</output>
          <output data-testid="z-b">{v.b}</output>
        </div>
      );
    };
    render(<Z />);
    // khung mô hình chiếm nửa phải màn, nửa trên
    const zone = screen.getByTestId('simulation-widget');
    zone.getBoundingClientRect = () => ({left: W / 2, right: W, top: 0, bottom: H / 2, width: W / 2, height: H / 2, x: W / 2, y: 0, toJSON: () => ({})}) as DOMRect;
    const at = (u: number, v: number, down = true) => act(() => handBus.publish({u, v, down}));
    at(0.2, 0.3); // ngoài khung: cả lượt không điều khiển
    at(0.9, 0.3);
    expect(screen.getByTestId('z-a').textContent).toBe('0');
    at(0.9, 0.3, false);
    at(0.75, 0.25); // trong khung, giữa bề ngang khung → 5
    expect(screen.getByTestId('z-a').textContent).toBe('5');
    at(0.75, 0.25, false);
    act(() => screen.getByTestId('hand-pick-b').click());
    expect(screen.getByTestId('hand-pick-b').getAttribute('aria-pressed')).toBe('true');
    at(1, 0.1);
    expect(screen.getByTestId('z-b').textContent).toBe('10');
    expect(screen.getByTestId('z-a').textContent).toBe('5');
  });

  it('tắt chế độ bảng phấn: không hiện, không nhận tay', () => {
    localStorage.removeItem(CHALK_FRAME_KEY);
    render(<Sim tid="o" explicit />);
    hand(1);
    expect(screen.queryByTestId('scene-hand')).toBeNull();
    expect((screen.getByTestId('o-a') as HTMLInputElement).value).toBe('0');
  });
});
