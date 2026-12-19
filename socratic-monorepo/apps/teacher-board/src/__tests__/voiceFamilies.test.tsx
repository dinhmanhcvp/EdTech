import React from 'react';
import {afterEach, beforeEach, describe, expect, it} from 'vitest';
import {act, cleanup, render} from '@testing-library/react';
import {SimulationWidget} from '../components/canvas/SimulationWidget';
import {makePresetBlueprint, PRESETS} from '../utils/presets';
import {controlsOf} from '../utils/voice/speechGeneric';
import {voiceParamBus} from '../utils/voice/voiceParamBus';
import {interpretSpeech} from '../utils/voice/speechModels';

const mount = (id: string) => render(<SimulationWidget blueprint={makePresetBlueprint(id)} />);
const val = (r: ReturnType<typeof mount>, tid: string) => Number((r.getByTestId(tid) as HTMLInputElement).value);

beforeEach(() => voiceParamBus.reset());
afterEach(cleanup);

const CURVE = Object.keys(PRESETS).find((id) => PRESETS[id].family === 'CURVE_LAB' && controlsOf(id).length >= 2)!;
const [C1, C2] = controlsOf(CURVE);
const onStep = (c: typeof C1, f: number) => Number((c.min + c.step * Math.round(((c.max - c.min) / c.step) * f)).toFixed(6));

describe('giọng nói → các họ mô hình khác đòn bẩy', () => {
  it('đường cong (CURVE_LAB): nhận số của hai tham số', () => {
    const r = mount(CURVE);
    act(() => voiceParamBus.publish(CURVE, {[C1.key]: onStep(C1, 0.3), [C2.key]: onStep(C2, 0.6)}));
    expect([val(r, `curve-param-${C1.key}`), val(r, `curve-param-${C2.key}`)]).toEqual([onStep(C1, 0.3), onStep(C2, 0.6)]);
  });

  it('số nói trước khi mô hình mở vẫn được áp khi mô hình lên', () => {
    voiceParamBus.publish(CURVE, {[C1.key]: onStep(C1, 0.7)});
    expect(val(mount(CURVE), `curve-param-${C1.key}`)).toBe(onStep(C1, 0.7));
  });

  it('cảnh (SCENE_LAB) khác đòn bẩy: con lắc lò xo nhận biên độ và chu kì', () => {
    const r = mount('PHYS_SHM');
    act(() => voiceParamBus.publish('PHYS_SHM', interpretSpeech('con lắc lò xo biên độ 4 cm chu kì 2 giây')!.params));
    expect([val(r, 'scene-param-A'), val(r, 'scene-param-T')]).toEqual([4, 2]);
  });

  it('hệ điều hòa (FEEDBACK_SYSTEM) nhận số', () => {
    const r = mount('BIO_BLOOD_PRESSURE_REFLEX');
    act(() => voiceParamBus.publish('BIO_BLOOD_PRESSURE_REFLEX', {shock: -20}));
    expect(val(r, 'feedback-param-shock')).toBe(-20);
  });

  it('thí nghiệm lặp (TRIAL_LAB) nhận số và làm lại chuỗi thử', () => {
    const r = mount('MATH_PROBABILITY_LAB');
    act(() => voiceParamBus.publish('MATH_PROBABILITY_LAB', {p: 0.7}));
    expect(val(r, 'trial-param-p')).toBe(0.7);
    expect(r.getByTestId('trial-lab').getAttribute('data-trials')).toBe('0');
  });

  it('khóa lạ hoặc ngoài thang không phá mô hình, số kẹp vào thang', () => {
    const r = mount(CURVE);
    act(() => voiceParamBus.publish(CURVE, {khong_co: 1, [C1.key]: C1.max * 1000}));
    expect(val(r, `curve-param-${C1.key}`)).toBe(C1.max);
  });
});
