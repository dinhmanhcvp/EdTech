import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {act, cleanup, render} from '@testing-library/react';
import React from 'react';
import {changePhrase, curveWords, setNarrate, speechText} from '../utils/narrate';
import {NARRATE_SETTLE_MS, openingWords, useNarration} from '../engines/families/Narration';
import {PresetEngine} from '../engines/families';
import {PRESETS, isLabTemplate} from '../utils/presets';

describe('Lời đọc cho học sinh khiếm thị', () => {
  it('đơn vị, dấu âm, khoảng, số mũ thành chữ', () => {
    expect(speechText('B = 12,6 mT')).toContain('12,6 mi-li-tét-la');
    expect(speechText('−5 °C')).toBe('âm 5 độ C');
    expect(speechText('dung dịch copper(II) sulfate')).toBe('dung dịch copper hai sulfate');
    expect(speechText('từ 1–2 m')).toBe('từ 1 đến 2 mét');
    expect(speechText('3·10⁻⁵')).toBe('3 nhân 10 mũ âm 5');
    expect(speechText('Cu²⁺ + 2e → Cu')).toBe('Cu 2 cộng cộng 2e thành Cu');
    expect(speechText('OH⁻, SO₄²⁻')).toBe('OH trừ, SO4 2 trừ');
    expect(speechText('S = 5 cm², x − 1')).toBe('S bằng 5 xăng-ti-mét vuông, x trừ 1');
  });
  it('số cùng đơn vị: nói tăng / giảm; khác đơn vị: đổi từ … thành …', () => {
    expect(changePhrase('I', '2 A', '5 A')).toBe('I tăng từ 2 A lên 5 A');
    expect(changePhrase('N', '1.500', '900')).toBe('N giảm từ 1.500 xuống 900');
    expect(changePhrase('B', '12,6 mT', '1,01 T')).toBe('B đổi từ 12,6 mT thành 1,01 T');
    expect(changePhrase('Chế độ', 'chậm', 'nhanh')).toBe('Chế độ: nhanh');
  });
  it('mở mô hình: tả hình, hiện tượng lúc này, vì sao, trị số; ô dấu hỏi gộp một câu, không đọc thành câu hỏi', () => {
    const say = speechText(openingWords('Hình trông như sau. Vật trên dốc. Điều xảy ra. Trọng lực kéo vật xuống.', [['Đang diễn ra', 'Vật đang được giữ.'], ['Dài', '5 m'], ['Lưới', 'tắt'], ['Góc', 'chưa biết'], ['Gia tốc', '? m/s²'], ['Trượt', 'hết ? s']]));
    expect(say).toBe('Hình trông như sau. Vật trên dốc. Đang diễn ra: Vật đang được giữ. Điều xảy ra. Trọng lực kéo vật xuống. Dài: 5 mét. Còn để dấu hỏi trên hình: Góc, Gia tốc, Trượt.');
  });
  it('dáng đường đồ thị', () => {
    const f = (g: (x: number) => number) => curveWords(Array.from({length: 11}, (_, i) => [i, g(i)]), String);
    expect(f((x) => 2 * x)).toBe('đi lên từ 0 tới 20');
    expect(f(() => 3)).toBe('nằm ngang ở mức 3');
    expect(f((x) => -((x - 5) ** 2))).toContain('cao nhất 0 tại hoành độ 5');
  });
});

describe('useNarration', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    act(() => setNarrate(false));
    cleanup();
    vi.useRealTimers();
  });
  const said = () => document.querySelector('[data-testid="narrate-live"]')?.textContent ?? '';
  const M: React.FC<{v: string}> = ({v}) => {
    useNarration('Mô hình thử', [['I', v], ['N', '500']]);
    return null;
  };
  it('bật thì đọc cả lời giới thiệu; đổi thì chờ dừng tay rồi chỉ đọc cái vừa đổi', () => {
    const r = render(<M v="2 A" />);
    expect(said()).toBe('');
    act(() => setNarrate(true));
    expect(said()).toContain('Mô hình thử');
    r.rerender(<M v="3 A" />);
    act(() => void vi.advanceTimersByTime(NARRATE_SETTLE_MS - 100));
    r.rerender(<M v="5 A" />);
    act(() => void vi.advanceTimersByTime(NARRATE_SETTLE_MS - 100));
    expect(said()).toContain('Mô hình thử');
    act(() => void vi.advanceTimersByTime(200));
    expect(said()).toBe('I tăng từ 2 am-pe lên 5 am-pe');
  });
  it('lời kể đã có dấu chấm thì không đọc hai dấu chấm liền nhau', () => {
    const T: React.FC<{w: string; v: string}> = ({w, v}) => {
      useNarration('Mô hình thử', [['Đang diễn ra', w], ['I', v]]);
      return null;
    };
    const r = render(<T w="Đèn sáng yếu." v="2 A" />);
    act(() => setNarrate(true));
    r.rerender(<T w="Đèn sáng mạnh." v="5 A" />);
    act(() => void vi.advanceTimersByTime(NARRATE_SETTLE_MS + 100));
    expect(said()).toBe('Đang diễn ra: Đèn sáng mạnh. I tăng từ 2 am-pe lên 5 am-pe');
  });
  it('mỗi loại mô hình trên bảng đều có lời giới thiệu', () => {
    act(() => setNarrate(true));
    const seen = new Set<string>();
    for (const [id, spec] of Object.entries(PRESETS)) {
      if (seen.has(spec.family) || isLabTemplate(id)) continue;
      seen.add(spec.family);
      const r = render(<PresetEngine blueprint={{templateId: id} as never} />);
      expect(said(), id).toContain(speechText(spec.title).slice(0, 12));
      // chỉ tả hiện tượng: câu hỏi gợi mở, lời giao việc nằm ở khung câu hỏi và phần hỏi đáp
      expect(said(), id).not.toMatch(/\?|Câu hỏi|Cách thử|có thể thay đổi|em đoán/i);
      r.unmount();
    }
    expect(seen.size).toBeGreaterThanOrEqual(7);
  });
});
