/**
 * E2E trên bảng thật (SmartboardCanvas đầy đủ, nhận giọng Chrome GIẢ): các điểm vào giọng nói trên giao diện chính.
 *  - vòng AI → "Giọng nói" trên bảng trống: mở kèm thẻ Hỏi đáp như trước;
 *  - nói tên mô hình chuỗi bước → mô hình mở, thẻ Hỏi đáp đóng;
 *  - micro trên thanh mô hình: chỉ hiện ở mô hình nghe được lệnh; dải "Đang nghe" gợi ý đúng lệnh của mô hình; không mở thẻ đè;
 *  - "bước 2 rồi bước tiếp theo", "tự chạy"; vòng AI khi mô hình đang mở cũng không mở thẻ đè;
 *  - đổi sang mô hình thanh trượt bằng giọng, có lời tự sửa.
 */
import React from 'react';
import {afterEach, describe, expect, it, vi} from 'vitest';
import {act, cleanup, fireEvent, render, screen} from '@testing-library/react';
import {SmartboardCanvas} from '../components/canvas/SmartboardCanvas';
import {SimulationWidget} from '../components/canvas/SimulationWidget';
import {makePresetBlueprint} from '../utils/presets';
import {voiceParamBus} from '../utils/voice/voiceParamBus';
import {voiceCapable} from '../utils/voice/voiceHints';

afterEach(() => {
  cleanup();
  delete (window as any).webkitSpeechRecognition;
  vi.useRealTimers();
  voiceParamBus.reset();
});

const res = (t: string, isFinal: boolean) => Object.assign([{transcript: t}], {isFinal});

function mountBoard() {
  const inst: any[] = [];
  (window as any).webkitSpeechRecognition = class {
    abort = vi.fn();
    start = vi.fn();
    stop = vi.fn();
    constructor() {
      inst.push(this);
    }
  };
  render(<SmartboardCanvas />);
  const say = (t: string, fin = true) => act(() => inst[inst.length - 1].onresult({resultIndex: 0, results: [res(t, fin)]}));
  return {inst, say};
}
const step = () => Number(screen.getByTestId('process-steps').getAttribute('data-step'));
const micBtn = () => screen.getByTestId('holo-ctx-voice-btn');

describe('giọng nói trên giao diện chính của bảng', () => {
  it('vòng AI → nói tên quy trình → mô hình mở, thẻ Hỏi đáp đóng; micro trên thanh mô hình điều khiển bước', () => {
    const {inst, say} = mountBoard();
    fireEvent.click(screen.getByTestId('ai-fab-voice'));
    expect(screen.getByTestId('board-ask-card')).toBeTruthy(); // bảng trống: như trước
    say('sản xuất sulfuric acid');
    expect(screen.getByTestId('process-steps').getAttribute('data-preset')).toBe('CHEM_INDUSTRIAL_PROCESS');
    expect(screen.queryByTestId('board-ask-card')).toBeNull();
    expect(micBtn().getAttribute('aria-pressed')).toBe('true'); // vẫn đang nghe phiên này

    // chạm micro trên thanh mô hình: dừng thật
    fireEvent.click(micBtn());
    expect(inst[0].abort).toHaveBeenCalled();
    expect(micBtn().getAttribute('aria-pressed')).toBe('false');

    // chạm lại: phiên mới, gợi ý đúng lệnh mô hình, không mở thẻ Hỏi đáp
    fireEvent.click(micBtn());
    expect(inst.length).toBe(2);
    const banner = screen.getByTestId('voice-notice-banner').textContent ?? '';
    expect(banner).toContain('Sản xuất sulfuric acid');
    expect(banner).toContain('bước tiếp');
    expect(screen.queryByTestId('board-ask-card')).toBeNull();
    say('bước 2', false);
    expect(step()).toBe(1);
    say('bước 2 rồi bước tiếp theo');
    expect(step()).toBe(2);
    expect(screen.getByTestId('voice-notice-banner').textContent).toContain('tiến 1 bước');

    // lần bật mic sau: "quay lại" tính từ bước đang hiện
    fireEvent.click(micBtn());
    fireEvent.click(micBtn());
    say('quay lại');
    expect(step()).toBe(1);

    // vòng AI khi mô hình đang mở: không mở thẻ đè lên mô hình
    fireEvent.click(micBtn());
    fireEvent.click(screen.getByTestId('ai-fab-voice'));
    expect(screen.queryByTestId('board-ask-card')).toBeNull();
    say('tự chạy');
    expect(screen.getByTestId('process-play').textContent).toMatch(/Dừng/);
  });

  it('đọc đề mô hình thanh trượt có lời tự sửa: số mới thắng', () => {
    const {say} = mountBoard();
    fireEvent.click(screen.getByTestId('ai-fab-voice'));
    say('con lắc lò xo biên độ 4 cm à nhầm 6 cm chu kì 2 giây');
    expect(Number((screen.getByTestId('scene-param-A') as HTMLInputElement).value)).toBe(6);
    expect(Number((screen.getByTestId('scene-param-T') as HTMLInputElement).value)).toBe(2);
    expect(micBtn()).toBeTruthy();
  });

  it('nút micro trên mô hình chỉ hiện khi nghe được lệnh, không hiện ở màn học sinh', () => {
    const on = vi.fn();
    const r = render(<SimulationWidget blueprint={makePresetBlueprint('CHEM_INDUSTRIAL_PROCESS')} displayMode="HOLOGRAM" onVoice={on} />);
    fireEvent.click(r.getByTestId('holo-ctx-voice-btn'));
    expect(on).toHaveBeenCalledTimes(1);
    cleanup();
    // nửa bảng (DOCK): nút có chữ
    const d = render(<SimulationWidget blueprint={makePresetBlueprint('PHYS_SHM')} onVoice={on} />);
    expect(d.getByTestId('sim-voice-btn').textContent).toContain('Nói lệnh');
    cleanup();
    // giải phẫu và bảng tra nghe lệnh (chọn bộ phận / ô); bài thực hành (bench) thì chưa
    for (const id of ['BIO_DIGESTIVE_SYSTEM', 'BIO_GENETIC_CODE_TABLE']) {
      expect(voiceCapable(id)).toBe(true);
      const y = render(<SimulationWidget blueprint={makePresetBlueprint(id)} displayMode="HOLOGRAM" onVoice={on} />);
      expect(y.getByTestId('holo-ctx-voice-btn')).toBeTruthy();
      cleanup();
    }
    for (const id of ['PHYS_LAB_SAFETY']) {
      expect(voiceCapable(id)).toBe(false);
      const x = render(<SimulationWidget blueprint={makePresetBlueprint(id)} displayMode="HOLOGRAM" onVoice={on} />);
      expect(x.queryByTestId('holo-ctx-voice-btn')).toBeNull();
      cleanup();
    }
    const s = render(<SimulationWidget blueprint={makePresetBlueprint('PHYS_SHM')} displayMode="HOLOGRAM" onVoice={on} student />);
    expect(s.queryByTestId('holo-ctx-voice-btn')).toBeNull();
  });

  it('giải phẫu và bảng tra trên bảng: nói tên mô hình rồi tên bộ phận / ô; micro trên mô hình ra lệnh tiếp', () => {
    const {say} = mountBoard();
    fireEvent.click(screen.getByTestId('ai-fab-voice'));
    say('hệ tiêu hóa, cho xem gan');
    expect(screen.getByTestId('anatomy-flow').getAttribute('data-selected')).toBe('liver');
    expect(screen.queryByTestId('board-ask-card')).toBeNull();
    fireEvent.click(micBtn()); // dừng
    fireEvent.click(micBtn()); // phiên mới: gợi ý lệnh giải phẫu
    expect(screen.getByTestId('voice-notice-banner').textContent).toContain('tên bộ phận');
    say('dạ dày');
    expect(screen.getByTestId('anatomy-flow').getAttribute('data-selected')).toBe('stomach');
    // đổi sang bảng tuần hoàn bằng giọng, chọn ô và tô màu
    say('dạ dày. bảng tuần hoàn, nguyên tố sắt, tô theo độ âm điện');
    expect(screen.getByTestId('table-lab').getAttribute('data-selected')).toBe('Fe');
    expect(screen.getByTestId('table-lab').getAttribute('data-colorby')).toBe('en');
  });
});
