import React from 'react';
import {afterEach, describe, expect, it} from 'vitest';
import {act, cleanup, fireEvent, render, screen, waitFor} from '@testing-library/react';
import type {SimulationBlueprint} from '@socratic/types';
import {SimulationWidget} from '../components/canvas/SimulationWidget';
import {ADVANCED_TEMPLATES} from '../utils/advancedStemModels';
import {LEGACY_BLUEPRINTS} from '../utils/legacyBlueprints';
import {makeGraphBlueprint, makeSolidBlueprint} from '../utils/localRouter';
import {liveDo, liveRun, liveState} from '../utils/liveModel';
import {isLabTemplate, makePresetBlueprint} from '../utils/presets';
import {storyOf} from '../utils/story';

afterEach(cleanup);
const legacy = LEGACY_BLUEPRINTS as unknown as Record<string, () => SimulationBlueprint>;
const own = (engine: string, templateId: string): SimulationBlueprint => ({engine, templateId, recognizedLatex: '', ocrAlternatives: [], parameters: [], socraticQuestion: '', curriculumLevel: 'THPT_STANDARD'}) as unknown as SimulationBlueprint;
/** mọi mô hình có bộ dựng riêng trên bảng */
const DEDICATED: Record<string, SimulationBlueprint> = {
  ...Object.fromEntries(Object.entries(legacy).filter(([k]) => !isLabTemplate(k)).map(([k, f]) => [k, f()])),
  ...Object.fromEntries(Object.entries(ADVANCED_TEMPLATES).map(([k, v]) => [k, own((v as {engine?: string}).engine ?? 'MATH', k)])),
  ...Object.fromEntries(
    [['PHYSICS', 'PHYS_GAS_STATE_PV'], ['PHYSICS', 'PHYS_DOUBLE_PENDULUM'], ['PHYSICS', 'PHYS_CORIOLIS_FORCE'], ['PHYSICS', 'PHYS_FRAUNHOFER_DIFF'], ['MATH', 'MATH_COBWEB_CHAOS'], ['MATH', 'MATH_LINEAR_PROGRAMMING'], ['MATH', 'MATH_STAT_BOXPLOT'], ['MATH', 'MATH_VARIATION_TABLE'], ['BIOLOGY', 'BIO_PUNNETT_SQUARE'], ['BIOLOGY', 'BIO_HARDY_WEINBERG'], ['BIOLOGY', 'BIO_STOMATA_GAS'], ['BIOLOGY', 'BIO_OSMOSIS_CELL'], ['BIOLOGY', 'BIO_OPERON_LAC'], ['CHEMISTRY', 'CHEM_MOLECULE_3D'], ['CHEMISTRY', 'CHEM_LE_CHATELIER_GAS'], ['CHEMISTRY', 'CHEM_GALVANIC_DANIELL']].map(([e, k]) => [k, own(e, k)]),
  ),
  MATH_GRAPH: makeGraphBlueprint(['y = x^3 - 3x']),
  GEO_SOLID: makeSolidBlueprint('box'),
};

describe('khung mô phỏng nối với kho lời mô tả', () => {
  for (const [name, bp] of Object.entries(DEDICATED))
    it(`${name}: có lời mô tả; mọi câu "Xem trên hình" đều làm được`, async () => {
      render(<SimulationWidget blueprint={bp} displayMode="DOCK" />);
      await waitFor(() => expect(liveState()?.stories.some((k) => storyOf(k))).toBe(true), {timeout: 8000});
      const id = liveState()!.stories.find(storyOf)!;
      const bad: string[] = [];
      for (const a of storyOf(id)!.asks) {
        let r: {ok: boolean; say: string}[] = [];
        await act(async () => { r = await liveRun(a.show); });
        r.forEach((x, i) => !x.ok && bad.push(`${id} ${JSON.stringify(a.show[i])}: ${x.say}`));
      }
      if (bad.length) bad.push(`có: ${liveState()!.controls.map((c) => c.key).join(' ')} | ${liveState()!.parts.map((x) => x.id).join(' ')}`);
      expect(bad).toEqual([]);
    }, 15000);

  it('hình hộp chữ nhật: gọi tên thiết diện, mặt, đoạn thì hình tự làm nổi; tên không đồng phẳng thì báo', async () => {
    render(<SimulationWidget blueprint={makeSolidBlueprint('box', {a: 4, b: 3, c: 2})} displayMode="DOCK" />);
    await waitFor(() => expect(liveState()?.parts.some((x) => x.label.startsWith('Thiết diện'))).toBe(true));
    // a = 4, b = 3, c = 2: mặt chéo chứa hai cạnh dài 4 có cạnh kia √(3² + 2²), diện tích 4√13 ≈ 14,42 là lớn nhất
    expect(liveState()!.parts.find((x) => x.label.startsWith('Thiết diện'))!.say).toContain('14,42');
    await act(async () => void (await liveRun([{do: 'mark', part: "ABC'D'"}])));
    expect(document.querySelector('[data-section-mode]')!.getAttribute('data-section-mode')).toBe('true');
    expect(document.querySelector('[data-section-shape]')!.getAttribute('data-section-shape')).toBe('Hình chữ nhật');
    let say = '';
    act(() => void (say = liveDo({do: 'mark', part: 'AC₁'}).say));
    expect(say).toContain('5,39'); // √(16 + 9 + 4)
    expect(document.querySelector('[data-section-mode]')!.getAttribute('data-section-mode')).toBe('false');
    expect(liveDo({do: 'mark', part: "ABCD'"}).ok).toBe(false);
  });

  it('đoán trước → gợi ý → xem trên hình → ý chính; ý chính không hiện sẵn', async () => {
    render(<SimulationWidget blueprint={makePresetBlueprint('PHYS_FREE_FALL')} displayMode="DOCK" />);
    await waitFor(() => expect(liveState()?.controls.length).toBeGreaterThan(0));
    fireEvent.click(screen.getByTestId('observe-bar'));
    const ask = storyOf('PHYS_FREE_FALL')!.asks[0];
    expect(screen.getByTestId('story-ask').textContent).toContain(ask.q);
    expect(screen.queryByTestId('story-key-btn')).toBeNull();
    expect(screen.getByTestId('story-panel').textContent).not.toContain(`Ý chính: `);
    fireEvent.click(screen.getByTestId('story-hint-btn'));
    expect(screen.getByTestId('story-hint').textContent).toContain(ask.hint);
    fireEvent.click(screen.getByTestId('story-key-btn'));
    expect(screen.getByTestId('story-key').textContent).toContain(ask.key);
    fireEvent.click(screen.getByTestId('story-next-btn'));
    expect(screen.queryByTestId('story-key')).toBeNull();
    expect(screen.getByTestId('socratic-content')).toBeTruthy(); // bấm trong khung không làm đóng thẻ
  });

  it('chưa có mô hình thì báo, không vỡ; nút đặt lại trả mô hình khai báo sẵn về lúc đầu', async () => {
    expect(liveDo({do: 'reset'}).ok).toBe(false);
    render(<SimulationWidget blueprint={makePresetBlueprint('PHYS_FREE_FALL')} displayMode="DOCK" />);
    await waitFor(() => expect(liveState()?.controls.length).toBeGreaterThan(0));
    const c = liveState()!.controls.find((x) => x.kind === 'number')!;
    act(() => void liveDo({do: 'set', key: c.key, value: c.max!}));
    expect(liveState()!.controls.find((x) => x.key === c.key)!.value).not.toBe(c.value);
    fireEvent.click(screen.getByTestId('reset-btn'));
    expect(liveState()!.controls.find((x) => x.key === c.key)!.value).toBe(c.value);
  });
});
