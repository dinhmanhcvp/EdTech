/** Cả một lượt nói trên lớp: nói, ngắt nghỉ, nói với học sinh, sang bài mới, hỏi, hoàn tác. Đọc kết quả trên bảng thật. */
import React from 'react';
import {act, fireEvent, render, screen} from '@testing-library/react';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {matchInstantStemBlueprint, SmartboardCanvas} from '../components/canvas/SmartboardCanvas';
import {liveState} from '../utils/liveModel';

let rec: any;
let said: string[] = [];
beforeEach(() => {
  vi.useFakeTimers({toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'Date', 'performance', 'requestAnimationFrame', 'cancelAnimationFrame']});
  (window as any).webkitSpeechRecognition = class {
    start = vi.fn();
    abort = vi.fn();
    stop = vi.fn();
    constructor() {
      rec = this;
    }
  };
  vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new Error('không có mạng')))); // máy chủ đang bật cũng không gọi tới
  said = [];
  render(<SmartboardCanvas />);
  fireEvent.click(screen.getByTestId('ai-fab-voice'));
});
afterEach(() => {
  delete (window as any).webkitSpeechRecognition;
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const wait = async (ms: number) => {
  for (let t = 0; t < ms; t += 100) await act(async () => void vi.advanceTimersByTime(100));
};
const say = async (t: string, seconds = 2) => {
  const send = (x: string, final: boolean) => act(() => rec.onresult({resultIndex: said.length, results: [...said, x].map((y, i) => Object.assign([{transcript: y}], {isFinal: i < said.length || final}))}));
  const ws = t.split(' ');
  for (let i = 2; i < ws.length; i += 3) {
    send(ws.slice(0, i).join(' '), false);
    await wait(300);
  }
  send(t, false);
  await wait(300);
  send(t, true);
  said.push(t);
  await wait(seconds * 1000);
};
const banner = () => screen.queryByTestId('voice-notice-banner')?.textContent ?? '';
/** chữ trên từng hình đang có: "A B C" */
const figures = () => Array.from(document.querySelectorAll('[data-testid^="inline-shape"]')).map((f) => Array.from(f.querySelectorAll('svg text')).map((x) => x.textContent!.trim()).sort().join(' '));
const value = (label: string) => liveState()?.controls.find((c) => c.label.startsWith(label))?.value;
const title = () => (screen.queryByTestId('simulation-widget') ? (liveState()?.title ?? '').toLowerCase() : '');
const asked = () => Array.from(document.querySelectorAll('[data-testid="board-ask-question"]')).map((x) => x.textContent);

describe('một lượt nói trên lớp: hình học', () => {
  it('nghỉ rồi nói tiếp vẫn vẽ lên đúng hình; hoàn tác gỡ một bước', async () => {
    await say('vẽ tam giác ABC', 7);
    await say('lấy M là trung điểm BC');
    expect(figures()).toEqual(['A B C M']);
    await say('hoàn tác');
    expect(figures()).toEqual(['A B C']);
  });
  it('"vẽ thêm hình chữ nhật MNPQ" là hình thứ hai, hình cũ còn nguyên', async () => {
    await say('vẽ tam giác ABC');
    await say('vẽ thêm hình chữ nhật MNPQ');
    expect(figures()).toEqual(['A B C', 'M N P Q']);
  });
  it('xóa nhầm thì "hoàn tác" lấy lại được hình', async () => {
    await say('vẽ tam giác ABC', 7);
    await say('xóa hết đi vẽ lại');
    expect(figures()).toEqual([]);
    await say('hoàn tác');
    expect(figures()).toEqual(['A B C']);
  });
  it('"tính BC" sang Hỏi đáp, mic vẫn nghe lệnh vẽ sau đó', async () => {
    await say('vẽ tam giác ABC vuông tại A AB bằng 3 AC bằng 4', 7);
    await say('tính BC');
    expect(asked()).toEqual(['tính BC']);
    await say('kẻ đường cao AH');
    expect(figures()[0]).toContain('H');
  });
});

describe('một lượt nói trên lớp: đề và mô hình', () => {
  it('lời nói với lớp không đổi số, không hiện báo lỗi', async () => {
    await say('một vật được ném theo phương ngang từ độ cao 20 mét với vận tốc 15 m/s', 20);
    for (const t of ['vận tốc theo phương ngang không đổi', 'em Nam lên bảng', 'mở sách trang 45 ra', 'lớp mình có 40 bạn', '10 phút nữa mình chữa bài này nhé']) await say(t);
    expect([value('Tốc độ ném'), value('Độ cao')]).toEqual([15, 20]);
    expect(banner()).not.toContain('Chưa hiểu');
    expect(rec.abort).not.toHaveBeenCalled();
  });
  it('"bài tiếp theo …" thay hẳn đề cũ', async () => {
    await say('một con lắc lò xo có khối lượng 200 gam độ cứng 50 N/m', 20);
    expect(title()).toContain('con lắc lò xo');
    await say('bài tiếp theo một vật được ném theo phương ngang từ độ cao 20 mét với vận tốc 15 m/s', 6);
    expect(title()).toContain('ném');
    expect(banner()).not.toContain('không dùng');
  });
  it('"thôi bỏ bài đó đi" rồi mở mô hình khác', async () => {
    await say('một vật trượt trên mặt phẳng nghiêng góc 60 độ');
    await say('thôi bỏ bài đó đi');
    await say('mở thấu kính hội tụ', 5);
    expect(title()).toContain('thấu kính');
    expect(screen.queryByTestId('info-toast')?.textContent ?? '').not.toContain('ngoài thang');
  });
  it('đề mạch điện đọc nhiều hơi vẫn là một đề, đủ hai điện trở', async () => {
    await say('cho mạch điện gồm hai điện trở R1 bằng 6 ôm và R2 bằng 12 ôm mắc song song', 4);
    await say('vào nguồn 12 vôn', 4);
    expect([value('R₁'), value('R₂')]).toEqual([6, 12]);
  });
  it('mô hình đang mở: đổi R2 hai lần không nhảy sang mô hình khác', async () => {
    await say('mở định luật ôm', 6);
    const was = title();
    await say('R2 bằng 30 ôm', 3);
    await say('cho R2 bằng 40 ôm', 4);
    expect(value('R₂')).toBe(40);
    expect(title()).toBe(was);
  });
  it('bảng hỏi "bằng bao nhiêu?" thì nghe tiếp câu trả lời', async () => {
    await say('mở mặt phẳng nghiêng', 6);
    await say('cái góc', 4);
    expect(banner()).toContain('bằng bao nhiêu?');
    await say('40 độ', 3);
    expect(value('Góc nghiêng')).toBe(40);
  });
  it('"tại sao …" khi mô hình đang mở: sang Hỏi đáp, không đi tìm mô hình', async () => {
    await say('mở con lắc lò xo', 7);
    await say('tại sao khi tăng khối lượng thì chu kì tăng', 3);
    expect(asked()).toEqual(['tại sao khi tăng khối lượng thì chu kì tăng']);
    expect(title()).toContain('con lắc lò xo');
  });
  it('chỉ ậm ừ thì mic vẫn nghe; "tắt mic đi" thì tắt', async () => {
    await say('ơ', 3);
    await say('à ờ thì', 3);
    expect(rec.abort).not.toHaveBeenCalled();
    await say('vẽ tam giác đều', 3);
    expect(figures()).toEqual(['A B C']);
    await say('thôi tắt mic đi', 1);
    expect(rec.abort).toHaveBeenCalled();
    expect(banner()).toContain('Đã tắt mic');
  });
  it('vẽ hàm số rồi nói tiếp vẫn nghe; "đóng mô hình" thì đóng', async () => {
    await say('vẽ hàm số y bằng x bình trừ 4 x cộng 3', 6);
    expect(title()).toContain('đồ thị');
    await say('phóng to');
    expect(banner()).toContain('Đã phóng to');
    await say('đóng mô hình');
    expect(title()).toBe('');
    expect(rec.abort).not.toHaveBeenCalled();
  });
  it('"nếu là 3 lít thì sao": đổi số của đề vừa đọc', async () => {
    await say('đun nóng 2 lít nước từ 25 độ lên 100 độ', 18);
    await say('nếu là 3 lít thì sao', 4);
    expect(value('Khối lượng nước')).toBe(3);
  });
  it('kho không có mô hình: báo trên dải của mic, không mở gì', async () => {
    await say('mở nồi cơm điện', 7);
    expect(title()).toBe('');
    expect(banner()).toMatch(/chưa có mô hình/);
  });
  it('mở bằng tên: không báo số lấy từ công thức', () => {
    for (const t of ['mở giao thoa sóng nước', 'sóng nước']) {
      const bp = matchInstantStemBlueprint(t);
      expect(bp?.templateId).toBe('PHYS_RIPPLE_TANK');
      expect(bp?.meta?.saidWarnings).toBeUndefined();
    }
    expect(matchInstantStemBlueprint('giao thoa sóng nước tần số 3 Hz')?.parameters.find((p) => p.key === 'f')?.defaultValue).toBe(3);
  });
  it('đổi số của đề đã đứng yên từ lâu, máy chép dần từng chữ', async () => {
    await say('một vật trượt trên mặt phẳng nghiêng góc 30 độ hệ số ma sát 0,2 khối lượng 2 kg', 20);
    await say('đổi khối lượng thành 3 kg', 4);
    await say('đổi góc nghiêng thành 45 độ', 4);
    expect(value('Khối lượng')).toBe(3);
    expect(value('Góc nghiêng')).toBe(45);
  });
  it('sửa số của đề còn đang đọc: vận tốc không lạc sang độ cao', async () => {
    await say('một vật được ném ngang từ độ cao 20 m với vận tốc đầu 12 m/s', 2);
    await say('xin lỗi cả lớp vận tốc ném là 18 mét trên giây', 6);
    expect(value('Tốc độ ném')).toBe(18);
    expect(value('Độ cao')).toBe(20);
  });
  it('câu bị chép cụt: hỏi phần thiếu, câu sau nối vào', async () => {
    await say('vẽ tam giác ABC có AB bằng 5 AC bằng', 4);
    expect(document.body.textContent).toContain('AC bằng bao nhiêu?');
    await say('7', 3);
    expect(document.body.textContent).toContain('AC bằng 7');
    await say('nối A với', 4);
    expect(document.body.textContent).toContain('Nối A với điểm nào?');
  });
});
