import React from 'react';
import {afterEach, beforeEach, describe, expect, it} from 'vitest';
import {act, cleanup, render} from '@testing-library/react';
import {SimulationWidget} from '../components/canvas/SimulationWidget';
import {makePresetBlueprint} from '../utils/presets';
import {voiceParamBus} from '../utils/voice/voiceParamBus';
import {interpretSpeech} from '../utils/voice/speechModels';

const ID = 'PHYS_MOMENT_LEVER';
const mount = () => render(<SimulationWidget blueprint={makePresetBlueprint(ID)} />);
const val = (r: ReturnType<typeof mount>, k: string) => Number((r.getByTestId(`scene-param-${k}`) as HTMLInputElement).value);

beforeEach(() => voiceParamBus.reset());
afterEach(cleanup);

describe('giọng nói → cảnh đòn bẩy đang mở', () => {
  it('đặt số khi cảnh đã mở, từng bước như đang nói', () => {
    const r = mount();
    const say = 'đòn bẩy có cánh tay đòn là 50 cm và 80cm với hai vật lần lượt là 10kg và 50kg';
    for (const cut of ['đòn bẩy có cánh tay đòn là 50 cm', 'đòn bẩy có cánh tay đòn là 50 cm và 80cm', say]) {
      act(() => voiceParamBus.publish(ID, interpretSpeech(cut)!.params));
    }
    expect([val(r, 'd1'), val(r, 'd2'), val(r, 'm1'), val(r, 'm2')]).toEqual([0.5, 0.8, 10, 50]);
  });

  it('số đặt TRƯỚC khi cảnh mở vẫn được áp khi cảnh vừa lên', () => {
    voiceParamBus.publish(ID, interpretSpeech('đòn bẩy 30 cm 40 cm 5 kg 6 kg')!.params);
    const r = mount();
    expect([val(r, 'd1'), val(r, 'd2'), val(r, 'm1'), val(r, 'm2')]).toEqual([0.3, 0.4, 5, 6]);
  });

  it('reset xóa số đang chờ: cảnh mở sau đó về mặc định', () => {
    voiceParamBus.publish(ID, {m1: 9});
    voiceParamBus.reset();
    const r = mount();
    expect(val(r, 'm1')).toBe(4);
  });

  it('50 kg thật sự làm đòn nghiêng và số đọc đúng', () => {
    const r = mount();
    act(() => voiceParamBus.publish(ID, {d1: 0.5, d2: 0.8, m1: 10, m2: 50}));
    // M₁ = 10·9,8·0,5 = 49 N·m ; M₂ = 50·9,8·0,8 = 392 N·m
    expect(r.getByTestId('scene-readout-0').textContent).toContain('49');
    expect(r.getByTestId('scene-readout-1').textContent).toContain('392');
  });
});
