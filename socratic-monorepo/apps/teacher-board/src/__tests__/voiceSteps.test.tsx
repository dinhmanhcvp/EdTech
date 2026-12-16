import React from 'react';
import {afterEach, beforeEach, describe, expect, it} from 'vitest';
import {act, cleanup, render} from '@testing-library/react';
import {SimulationWidget} from '../components/canvas/SimulationWidget';
import {makePresetBlueprint, PRESETS} from '../utils/presets';
import {interpretSpeech} from '../utils/voice/speechModels';
import {stepsOf} from '../utils/voice/speechSteps';
import {voiceParamBus} from '../utils/voice/voiceParamBus';
import {createVoiceBuild} from '../utils/voice/voiceBuild';

const ids = Object.keys(PRESETS).filter((id) => stepsOf(id));
const say = (t: string, assume?: string) => interpretSpeech(t, assume);

describe('nói điều khiển mô hình chuỗi bước (PROCESS_STEPS)', () => {
  it('có đủ mô hình để kiểm', () => expect(ids.length).toBeGreaterThanOrEqual(10));

  // nói tên mô hình + "bước 2" → đúng mô hình, bước thứ hai; nói tên mà chưa có lệnh → mở ngay
  it.each(ids)('%s: tên + số bước', (id) => {
    const ex = PRESETS[id].examples[0];
    expect(say(ex)?.templateId).toBe(id);
    expect(say(`${ex} bước 2`)).toMatchObject({templateId: id, params: {step: 1, stepRel: 0}});
  });

  // đọc đúng tiêu đề một bước khi mô hình đang mở → nhảy tới đúng bước đó
  it.each(ids)('%s: tên bước', (id) => {
    stepsOf(id)!.forEach((s, i) => {
      const r = say(s.title.toLowerCase(), id);
      expect(r?.templateId, `${id} "${s.title}"`).toBe(id);
      expect(r?.params.step, `${id} "${s.title}"`).toBe(i);
    });
  });

  const ID = 'CHEM_INDUSTRIAL_PROCESS';
  it('lệnh tương đối, tuyệt đối, tự chạy', () => {
    expect(say('bước tiếp theo', ID)?.params).toEqual({stepRel: 1});
    expect(say('bước tiếp theo, tiếp theo', ID)?.params).toEqual({stepRel: 2});
    expect(say('quay lại bước trước', ID)?.params).toEqual({stepRel: -1});
    expect(say('bước thứ ba rồi sang bước sau', ID)?.params).toEqual({step: 2, stepRel: 1});
    expect(say('bước cuối', ID)?.params.step).toBe(stepsOf(ID)!.length - 1);
    expect(say('về đầu', ID)?.params).toEqual({step: 0, stepRel: 0});
    expect(say('cho tự chạy', ID)?.params).toEqual({play: 1});
    expect(say('tự chạy, tạm dừng', ID)?.params).toEqual({play: 0});
    expect(say('oxi hóa SO2', ID)?.params.step).toBe(1);
    expect(say('sang bước 3', ID)?.params).toEqual({step: 2, stepRel: 0});
    expect(say('quay lại bước 2', ID)?.params).toEqual({step: 1, stepRel: 0});
    expect(say('sang bước tiếp theo', ID)?.params).toEqual({stepRel: 1});
    expect(say('bước sau', ID)?.params).toEqual({stepRel: 1});
    expect(say('bước sáu', ID)?.warnings.join(' ')).toMatch(/bước 6/);
  });
  it('bước không có thì báo, không đoán', () => {
    expect(say('bước 9', ID)?.warnings.join(' ')).toMatch(/chỉ có \d+ bước/);
    expect(say('bước 9', ID)?.params).toEqual({});
  });
  it('không giành lời khác: câu hỏi, chữ "dùng", "phát triển", mô hình không mở', () => {
    expect(say('tại sao phải dùng xúc tác V2O5', ID)).toBeNull();
    expect(say('dùng xúc tác', ID)?.params.play).toBeUndefined();
    expect(say('phát triển phôi', 'BIO_ANIMAL_DEVELOPMENT')?.params.play).toBeUndefined();
    expect(say('bước tiếp theo')).toBeNull();
  });
});

describe('ProcessSteps nhận lệnh qua cầu nối', () => {
  beforeEach(() => voiceParamBus.reset());
  afterEach(cleanup);
  const ID = 'CHEM_INDUSTRIAL_PROCESS';
  const stepOf = (r: ReturnType<typeof render>) => Number(r.getByTestId('process-steps').getAttribute('data-step'));

  it('tuyệt đối rồi tương đối, mốc lấy lại ở lần bật mic sau', () => {
    const r = render(<SimulationWidget blueprint={makePresetBlueprint(ID)} />);
    act(() => voiceParamBus.publish(ID, {step: 2, stepRel: 0}));
    expect(stepOf(r)).toBe(2);
    act(() => voiceParamBus.publish(ID, {stepRel: 1}));
    expect(stepOf(r)).toBe(3);
    // lần bật mic mới: "bước trước" tính từ bước đang hiện (3)
    act(() => {
      voiceParamBus.reset();
      voiceParamBus.publish(ID, {stepRel: -1});
    });
    expect(stepOf(r)).toBe(2);
    // vượt hai đầu thì kẹp
    act(() => voiceParamBus.publish(ID, {stepRel: -9}));
    expect(stepOf(r)).toBe(0);
  });

  it('lệnh nói trước khi mô hình mở vẫn được áp', () => {
    voiceParamBus.publish(ID, {step: 1, stepRel: 0});
    expect(stepOf(render(<SimulationWidget blueprint={makePresetBlueprint(ID)} />))).toBe(1);
  });

  it('tự chạy / dừng đổi nút', () => {
    const r = render(<SimulationWidget blueprint={makePresetBlueprint(ID)} />);
    act(() => voiceParamBus.publish(ID, {play: 1}));
    expect(r.getByTestId('process-play').textContent).toMatch(/Dừng/);
    act(() => voiceParamBus.publish(ID, {play: 0}));
    expect(r.getByTestId('process-play').textContent).toMatch(/Tự chạy/);
  });
});

describe('cả vòng qua bộ điều phối (createVoiceBuild)', () => {
  afterEach(cleanup);
  it('nói tên quy trình → mở ngay; "bước 3" rồi "bước tiếp" → bước 4 trên mô hình', () => {
    const ID = 'CHEM_INDUSTRIAL_PROCESS';
    let open: string | undefined;
    const opened: string[] = [];
    const vb = createVoiceBuild({
      getOpenId: () => open,
      openTemplate: (id) => {
        opened.push(id);
        open = id;
      },
      banner: () => {},
      deliver: () => {},
      finish: () => {},
    });
    vb.start();
    vb.partial('sản xuất sulfuric acid');
    expect(opened).toEqual([ID]);
    const r = render(<SimulationWidget blueprint={makePresetBlueprint(ID)} />);
    act(() => vb.partial('sản xuất sulfuric acid bước 3'));
    expect(Number(r.getByTestId('process-steps').getAttribute('data-step'))).toBe(2);
    act(() => vb.final('sản xuất sulfuric acid bước 3 rồi bước tiếp theo'));
    expect(Number(r.getByTestId('process-steps').getAttribute('data-step'))).toBe(3);
    vb.dispose();
  });
});
