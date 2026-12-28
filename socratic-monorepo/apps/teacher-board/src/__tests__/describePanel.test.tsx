import React from 'react';
import {afterEach, describe, expect, it, vi} from 'vitest';
import {act, cleanup, fireEvent, render, screen, waitFor} from '@testing-library/react';
import {SimulationWidget} from '../components/canvas/SimulationWidget';
import {matchInstantStemBlueprint} from '../components/canvas/SmartboardCanvas';
import {makeDrawnBlueprint} from '../utils/drawn';
import {liveDo, liveState} from '../utils/liveModel';
import {setNarrate} from '../utils/narrate';
import {makePresetBlueprint} from '../utils/presets';
import type {SceneData} from '../utils/presets/types';
import {storyOf} from '../utils/story';
import {SceneLab} from '../engines/families/SceneLab';
import {DescribePanel} from '../components/canvas/DescribePanel';

afterEach(() => {
  cleanup();
  act(() => setNarrate(false));
  localStorage.clear();
});
const panel = () => screen.getByTestId('describe-panel');
const scene: SceneData = {
  viewBox: [560, 340],
  sliders: [{key: 'm', label: 'Khối lượng', min: 1, max: 5, step: 1, value: 2}],
  draw: () => [],
  tell: (p: Record<string, number>) => (p.m > 3 ? 'Vật nặng kéo dây chùng xuống.' : 'Vật nhẹ, dây gần thẳng.'),
} as unknown as SceneData;

describe('mô tả hiện tượng cho học sinh khiếm thị', () => {
  for (const mode of ['HOLOGRAM', 'DOCK'] as const)
    it(`${mode}: lời mô tả ẩn khỏi mắt, trên màn hình chỉ có nút đọc; lí thuyết và công thức mở sẵn`, async () => {
      const {rerender} = render(<SimulationWidget blueprint={makePresetBlueprint('PHYS_FREE_FALL')} displayMode={mode} float={mode === 'HOLOGRAM'} />);
      await waitFor(() => expect(panel().textContent).toContain(storyOf('PHYS_FREE_FALL')!.happen));
      expect(screen.getAllByTestId('describe-panel').length).toBe(1);
      const fig = {kind: 'pendulum', num: {l: 1, a0: 30, m: 0.2, g: 9.8}, side: 1} as never;
      rerender(<SimulationWidget key="b" blueprint={makeDrawnBlueprint(fig)} displayMode={mode} float={mode === 'HOLOGRAM'} />);
      await waitFor(() => expect(panel().textContent).toContain(storyOf('DRAWN_PENDULUM')!.happen));
      expect(screen.getAllByTestId('describe-panel').length).toBe(1);
      const words = panel().querySelector('dl')!;
      expect(words.className).toBe('sr-only');
      expect(words.textContent).toContain(storyOf('DRAWN_PENDULUM')!.feel);
      expect(screen.getAllByTestId('theory-panel').length).toBe(1);
      expect(screen.getByTestId('theory-about').textContent).toBe(storyOf('DRAWN_PENDULUM')!.happen);
      expect(screen.getByTestId('theory-line-0').querySelector('.katex')).toBeTruthy();
      fireEvent.click(screen.getByTestId('theory-toggle'));
      expect(screen.queryByTestId('theory-panel')).toBeNull();
    });

  it('"Đang diễn ra" đổi theo thao tác; máy đọc màn hình được báo khi chưa bật đọc to', async () => {
    render(<><SceneLab id="THU" data={scene} /></>);
    await waitFor(() => expect(screen.getByTestId('describe-now').textContent).toBe('Vật nhẹ, dây gần thẳng.'));
    expect(screen.getByTestId('describe-now').getAttribute('aria-live')).toBe('polite');
    act(() => void liveDo({do: 'set', key: 'm', value: 5}));
    await waitFor(() => expect(screen.getByTestId('describe-now').textContent).toBe('Vật nặng kéo dây chùng xuống.'));
    expect(liveState()!.tell).toBe('Vật nặng kéo dây chùng xuống.');
    act(() => setNarrate(true));
    expect(screen.getByTestId('describe-now').hasAttribute('aria-live')).toBe(false); // máy đang đọc rồi, không đọc chồng
  });

  it('bật đọc to: đổi thao tác thì máy đọc hiện tượng mới', async () => {
    const said: string[] = [];
    vi.stubGlobal('SpeechSynthesisUtterance', class { text: string; constructor(t: string) { this.text = t; } });
    vi.stubGlobal('speechSynthesis', {speak: (u: {text: string}) => said.push(u.text), cancel: () => {}, getVoices: () => [{lang: 'vi-VN'}], addEventListener: () => {}, removeEventListener: () => {}});
    render(<SceneLab id="THU" data={scene} />);
    act(() => setNarrate(true));
    await waitFor(() => expect(said.join(' ')).toContain('Vật nhẹ, dây gần thẳng.'));
    said.length = 0;
    act(() => void liveDo({do: 'set', key: 'm', value: 5}));
    await waitFor(() => expect(said.join(' ')).toContain('Vật nặng kéo dây chùng xuống.'), {timeout: 4000});
    cleanup();
    vi.unstubAllGlobals();
  });

  it('phản ứng hóa học: lời kể đúng thí nghiệm đang hiện, sang tab Cân bằng mới nói tới chiếc cân; một chất thì kể thẻ chất', async () => {
    const open = async (q: string) => {
      render(<SimulationWidget blueprint={matchInstantStemBlueprint(q)!} />);
      return screen.findByTestId('describe-now', {}, {timeout: 20000});
    };
    expect((await open('cho sắt tác dụng với axit clohiđric')).textContent).toContain('sủi bọt khí');
    expect(screen.getByTestId('describe-panel').textContent).not.toMatch(/cân/i);
    fireEvent.click(screen.getByRole('button', {name: 'Cân bằng'}));
    expect(screen.getByTestId('describe-panel').textContent).toContain('Chiếc cân hai đĩa');
    cleanup();
    expect((await open('cho đồng tác dụng với HCl')).textContent).toContain('không đẩy được');
    cleanup();
    expect((await open('KMnO4')).textContent).toContain('chất rắn');
  }, 60000);

  it('bài chưa có công thức (bộ xương) vẫn có phần lí thuyết', async () => {
    render(<SimulationWidget blueprint={makePresetBlueprint('BIO_MUSCLES')} />);
    await waitFor(() => expect(screen.getByTestId('theory-about').textContent).toBe(storyOf('BIO_MUSCLES')!.happen), {timeout: 20000});
    expect(screen.queryByTestId('theory-line-0')).toBeNull();
  }, 30000);

  it('chưa có mô hình thì khung chỉ còn nút đọc, không vỡ', () => {
    render(<DescribePanel />);
    expect(screen.getByTestId('narrate-toggle')).toBeTruthy();
  });
});
