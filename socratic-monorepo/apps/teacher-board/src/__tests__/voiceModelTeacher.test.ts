/** Lời thầy cô chỉnh mô hình: các lỗi gặp khi thử như ở lớp. */
import React from 'react';
import {act, cleanup, render} from '@testing-library/react';
import {afterEach, describe, expect, it} from 'vitest';
import {SimulationWidget} from '../components/canvas/SimulationWidget';
import {clearLiveHistory, liveDo, liveFind, livePace, liveState, type LiveState} from '../utils/liveModel';
import {showOnModel} from '../utils/modelQa';
import {trialBlueprint} from '../utils/trialModel';
import {clearVoicePending, isOrder, suggestOrders, voiceOrders} from '../utils/voice/modelVoice';
import {detectPreset} from '../utils/voice/speechGeneric';
import {convert, matchUnitAt} from '../utils/voice/units';

afterEach(() => {
  cleanup();
  clearLiveHistory();
  clearVoicePending();
});

const open = async (id: string) => {
  render(React.createElement(SimulationWidget, {blueprint: trialBlueprint(id) as never}));
  await act(async () => {});
};
const hear = (text: string) => voiceOrders(text, liveState(), liveFind, []);
const run = async (text: string) => {
  const o = hear(text);
  if (!o || !('acts' in o)) return JSON.stringify(o);
  let said: {say: string}[] = [];
  await act(async () => void (said = await showOnModel(o.acts, false)));
  return said.map((x) => x.say).join('. ');
};
const value = (key: string) => liveState()!.controls.find((c) => c.key === key)!.value;

describe('đặt số', () => {
  it('"nặng N kg", "có khối lượng N cân" là đặt, không phải nâng', async () => {
    await open('PHYS_INCLINED');
    for (const [say, m] of [['vật nặng 5 kg', 5], ['cho vật nặng 500 gam', 0.5], ['vật có khối lượng 3 cân', 3]] as const) {
      await run(say);
      expect(value('m'), say).toBe(m);
    }
  });

  it('đơn vị oát, ki lô oát, tiếng, lạng, kenvin', () => {
    expect(matchUnitAt(['ki', 'lo', 'oat'], 0)?.canon).toBe('kW');
    expect(matchUnitAt(['mega', 'oat'], 0)?.canon).toBe('MW');
    expect(matchUnitAt(['tieng'], 0)?.canon).toBe('hour');
    expect(convert(2, 'kW', 'W')).toBe(2000);
    expect(convert(1, 'hour', 'min')).toBe(60);
    expect(convert(2, 'lang', 'kg')).toBeCloseTo(0.2);
    expect(convert(300, 'K', 'C')).toBeCloseTo(26.85);
  });

  it('công suất 2 ki lô oát, một tiếng, 300 kenvin vào đúng thang', async () => {
    await open('PHYS_KETTLE');
    await run('công suất 2 ki lô oát');
    expect(value(liveState()!.controls.find((c) => c.label === 'Công suất')!.key)).toBe(2000);
    cleanup();
    await open('CHEM_ELECTROLYSIS');
    await run('thời gian một tiếng');
    expect(liveState()!.controls.find((c) => c.label.startsWith('Thời gian'))!.value).toBe(60);
    await run('chọn dung dịch NaCl');
    await run('chọn dung dịch đồng sunfat');
    expect(liveState()!.controls[0].value).toBe('cuso4');
    cleanup();
    await open('CHEM_REACTION_LAB');
    // 300 K = 26,85 °C, thanh nhiệt của bài này nấc 5 độ
    expect(await run('nhiệt độ 300 kenvin')).toContain('→ 25 °C');
  });
});

describe('tên gọi "mở …"', () => {
  it('bí danh mở đúng mô hình có trong kho; tên lạ không mở gì', () => {
    expect(detectPreset('mở mạch điện một chiều')).toBe('PHYS_DC_CIRCUIT');
    expect(detectPreset('mở pha trộn dung dịch')).toBe('CHEM_SOLUTION_MIX');
    for (const s of ['mở giao thoa y âng', 'mở giao thoa Y-âng', 'mở thí nghiệm khe I âng']) expect(detectPreset(s), s).toBe('PHYS_YOUNG_INTERFERENCE');
    expect(detectPreset('mở máy gia tốc hạt')).toBeNull();
  });
});

describe('hai đại lượng một câu', () => {
  it.each([
    ['đổi khối lượng thành 4 và góc thành 20 độ', {m: 4, angle: 20}],
    ['góc 25 độ khối lượng 8 cân', {m: 8, angle: 25}],
  ])('%s', async (say, want) => {
    await open('PHYS_INCLINED');
    await run(say);
    const got = liveState()!.controls;
    expect(got.find((c) => c.label.startsWith('Khối lượng'))!.value).toBe(want.m);
    expect(got.find((c) => c.label.startsWith('Góc'))!.value).toBe(want.angle);
  });

  it('tăng khối lượng và hệ số ma sát', async () => {
    await open('PHYS_INCLINED');
    const o = hear('tăng khối lượng và hệ số ma sát');
    expect(o && 'acts' in o && o.acts.length).toBe(2);
  });

  it('lời giảng không thành lệnh', async () => {
    await open('PHYS_INCLINED');
    for (const s of ['góc này tăng thì gia tốc tăng và lực ma sát giảm', 'bạn nào ra 5 cm', 'khối lượng và hệ số ma sát các em ghi vào vở']) expect(hear(s), s).toBeNull();
  });
});

describe('chỉ nêu tên rồi nói số', () => {
  it('hỏi "bằng bao nhiêu?", số trần vào đúng đại lượng ấy', async () => {
    await open('PHYS_INCLINED');
    await run('tăng khối lượng');
    const m = liveState()!.controls.find((c) => c.label.startsWith('Khối lượng'))!.value;
    expect(await run('hệ số ma sát')).toContain('bằng bao nhiêu');
    await run('0,3');
    expect(liveState()!.controls.find((c) => c.label.includes('ma sát'))!.value).toBe(0.3);
    expect(liveState()!.controls.find((c) => c.label.startsWith('Khối lượng'))!.value).toBe(m);
  });

  it('biên độ góc', async () => {
    await open('PHYS_PENDULUM');
    expect(await run('biên độ góc')).toContain('Góc lệch đầu');
    expect(await run('chiều dài')).toContain('Chiều dài dây');
    await run('1 mét');
    expect(liveState()!.controls.find((c) => c.label.startsWith('Chiều dài'))!.value).toBe(1);
  });
});

describe('hoàn tác nhiều lần', () => {
  it.each(['hoàn tác hai lần', 'lùi hai bước', 'lùi lại 2 bước'])('%s', async (say) => {
    await open('PHYS_PENDULUM');
    await run('chiều dài 1 mét');
    await run('chiều dài 3 mét');
    await run(say);
    expect(liveState()!.controls.find((c) => c.label.startsWith('Chiều dài'))!.value).toBe(2);
  });

  it('lùi lại một bước', async () => {
    await open('PHYS_PENDULUM');
    await run('chiều dài 1 mét');
    await run('lùi lại một bước');
    expect(liveState()!.controls.find((c) => c.label.startsWith('Chiều dài'))!.value).toBe(2);
  });
});

describe('câu báo', () => {
  it('nói từ mấy sang mấy', async () => {
    await open('PHYS_INCLINED');
    expect(await run('góc nghiêng 45 độ')).toBe('Góc nghiêng (α): 30 → 45 độ');
  });

  it('lựa chọn hiện tên, không hiện mã', async () => {
    await open('PHYS_OPTICS_LENS');
    expect(await run('đổi sang thấu kính phân kì')).toBe('Loại thấu kính: hội tụ → phân kì');
  });

  it('đại lượng đang giấu đáp số thì không lộ số cũ', async () => {
    await open('PHYS_INCLINED');
    const {registerLive} = await import('../utils/liveModel');
    const off = registerLive(() => ({id: 'x', controls: [{key: 'q', label: 'Gia tốc', kind: 'number', value: 3.21, min: 0, max: 9, hidden: true}], set: () => {}}));
    expect(liveDo({do: 'set', key: 'q', value: 5}).say).not.toContain('3,21');
    off();
  });

  it('mô hình không có thanh chỉnh: gợi ý gọi tên bộ phận, không gợi "hoàn tác"', () => {
    const st = {id: 'BIO_HEART_CIRCULATION', title: 'Tim người', controls: [], readouts: [], parts: [{id: 'a', label: 'Tâm thất trái'}, {id: 'b', label: 'Tâm nhĩ phải'}], stories: [], canRun: false, canTurn: false} as unknown as LiveState;
    const tips = suggestOrders('nhịp tim 80', st);
    expect(tips).toContain('chỉ vào tâm thất trái');
    expect(tips.join()).not.toContain('hoàn tác');
  });
});

describe('lỗi gặp trên bảng thật', () => {
  it('mô hình không có khối lượng: "vật nặng 500 gam" không đổi trọng trường', async () => {
    await open('PHYS_PENDULUM');
    expect(await run('vật nặng 500 gam')).toContain('không có khối lượng');
    expect(liveState()!.controls.find((c) => c.label.startsWith('Trọng trường'))!.value).toBe(9.8);
  });

  it('"nặng lên 500 gam" là đặt 0,5 kg', () => {
    const st = {id: 'DRAWN_SPRING', title: 'Con lắc lò xo', controls: [{key: 'm', label: 'Khối lượng m', unit: 'kg', kind: 'number', value: 0.2, min: 0.1, max: 2, step: 0.1}], readouts: [], parts: [], stories: [], canRun: false, canTurn: false} as unknown as LiveState;
    expect(voiceOrders('nặng lên 500 gam', st, () => null)).toEqual({acts: [{do: 'set', key: 'm', value: 0.5}]});
  });

  it('câu mở một đề không phải lệnh chỉnh', async () => {
    await open('PHYS_DC_CIRCUIT');
    expect(isOrder('cho mạch điện gồm hai điện trở R1 bằng 6 ôm và R2 bằng 12 ôm mắc song song', liveState(), liveFind)).toBe(false);
  });
  it('"chạy chậm lại" chỉ đổi nhịp chiếu, không đụng số liệu; hoàn tác được', async () => {
    await open('PHYS_PENDULUM');
    const before = JSON.stringify(liveState()!.controls.map((c) => c.value));
    expect(await run('chạy chậm lại')).toContain('0,5 lần');
    expect(await run('cho mô hình chạy chậm thôi')).toContain('0,25 lần');
    expect(await run('chạy nhanh lên')).toContain('0,5 lần');
    await run('hoàn tác');
    expect(livePace()).toBe(0.25);
    await run('tốc độ bình thường');
    expect(livePace()).toBe(1);
    expect(JSON.stringify(liveState()!.controls.map((c) => c.value))).toBe(before);
    await run('chạy chậm lại');
    cleanup();
    expect(livePace()).toBe(1);
  });
});
