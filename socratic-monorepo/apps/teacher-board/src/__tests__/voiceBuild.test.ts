import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {createVoiceBuild} from '../utils/voice/voiceBuild';
import {voiceParamBus} from '../utils/voice/voiceParamBus';

function setup(over: Partial<Parameters<typeof createVoiceBuild>[0]> = {}) {
  const log: string[] = [];
  let open: string | undefined;
  const pub: [string, Record<string, number>][] = [];
  const vb = createVoiceBuild({
    getOpenId: () => open,
    openTemplate: (id) => {
      log.push(`open:${id}`);
      open = id;
    },
    banner: (t) => log.push(`banner:${t}`),
    deliver: (t) => log.push(`deliver:${t}`),
    finish: (n) => log.push(`finish:${n}`),
    standbyMs: 0, // các bài này kiểm nhịp tắt micro; nghe tiếp để sửa kiểm ở voiceSelfCorrect.test.ts
    publish: (id, p) => {
      pub.push([id, p]);
      voiceParamBus.publish(id, p);
    },
    ...over,
  });
  vb.start();
  return {vb, log, pub, setOpen: (id?: string) => (open = id)};
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  voiceParamBus.reset();
});

describe('createVoiceBuild', () => {
  it('nói tới đâu dựng tới đó: mở mô hình một lần, mỗi số đẩy đúng một lần', () => {
    const {vb, log, pub} = setup();
    vb.partial('đòn');
    expect(pub).toEqual([]);
    vb.partial('đòn bẩy có cánh tay đòn là');
    expect(log.filter((l) => l.startsWith('open'))).toEqual(['open:PHYS_MOMENT_LEVER']);
    vb.partial('đòn bẩy có cánh tay đòn là 50 cm');
    vb.partial('đòn bẩy có cánh tay đòn là 50 cm và 80cm');
    vb.partial('đòn bẩy có cánh tay đòn là 50 cm và 80cm');
    vb.final('đòn bẩy có cánh tay đòn là 50 cm và 80cm');
    vb.partial('với hai vật lần lượt là 10kg');
    vb.partial('với hai vật lần lượt là 10kg và 50kg');
    expect(pub.map(([, p]) => p)).toEqual([{d1: 0.5}, {d2: 0.8}, {m1: 10}, {m2: 50}]);
    expect(log.filter((l) => l.startsWith('open')).length).toBe(1);
    expect(log.at(-1)).toContain('d₁ = 50 cm');
    expect(log.at(-1)).toContain('m₂ = 50 kg');
  });

  it('"à nhầm" sửa số vừa đọc, không thành vật thứ hai', () => {
    const {vb, pub} = setup();
    vb.partial('đòn bẩy vật 10 kg');
    vb.partial('đòn bẩy vật 10 kg à nhầm vật 12 kg');
    expect(pub.map(([, p]) => p)).toEqual([{m1: 10}, {m1: 12}]);
  });

  it('mô hình đã mở sẵn thì không mở lại', () => {
    const {vb, log, setOpen} = setup();
    setOpen('PHYS_MOMENT_LEVER');
    vb.partial('đòn bẩy 10 kg');
    expect(log.some((l) => l.startsWith('open'))).toBe(false);
  });

  it('im lặng sau khi dựng: tự kết thúc kèm lời báo đã hiểu gì', () => {
    const {vb, log} = setup({quietMs: 3000});
    vb.final('đòn bẩy 50 cm 80 cm 10 kg 50 kg');
    vi.advanceTimersByTime(2999);
    expect(log.some((l) => l.startsWith('finish'))).toBe(false);
    vi.advanceTimersByTime(2);
    const fin = log.find((l) => l.startsWith('finish'))!;
    expect(fin).toContain('Đã dựng');
    expect(fin).toContain('d₂ = 80 cm');
  });

  it('nói tiếp thì hẹn giờ im lặng làm lại từ đầu', () => {
    const {vb, log} = setup({quietMs: 3000, patientMs: 3000});
    vb.partial('đòn bẩy 50 cm');
    vi.advanceTimersByTime(2500);
    vb.partial('đòn bẩy 50 cm 80 cm');
    vi.advanceTimersByTime(2500);
    expect(log.some((l) => l.startsWith('finish'))).toBe(false);
    vi.advanceTimersByTime(600);
    expect(log.some((l) => l.startsWith('finish'))).toBe(true);
  });

  it('không phải mô hình: giữ chữ chốt rồi mới giao cho đường cũ, gộp cả các mẩu nói liền nhau', () => {
    const {vb, log} = setup({idleMs: 1000});
    vb.final('tính');
    vi.advanceTimersByTime(600);
    vb.final('cạnh BC');
    vi.advanceTimersByTime(999);
    expect(log.some((l) => l.startsWith('deliver'))).toBe(false);
    vi.advanceTimersByTime(2);
    expect(log.filter((l) => !l.startsWith('banner'))).toEqual(['deliver:tính cạnh BC', 'finish:null']);
    // trong lúc nghe, dải thông báo hiện chữ đang nghe (cả lời thường)
    expect(log).toContain('banner:Đang nghe: “tính cạnh BC”');
  });

  it('Chrome gửi chữ chốt kèm partial rỗng cùng một sự kiện: hẹn giờ giao đường cũ vẫn chạy', () => {
    const {vb, log} = setup({idleMs: 1000});
    vb.final('tính cạnh BC');
    vb.partial('');
    vi.advanceTimersByTime(1001);
    expect(log.filter((l) => !l.startsWith('banner'))).toEqual(['deliver:tính cạnh BC', 'finish:null']);
  });

  it('chữ chốt không phải mô hình nhưng sau đó nói "đòn bẩy" kịp lúc: dựng mô hình, không giao đường cũ', () => {
    const {vb, log} = setup({idleMs: 1000});
    vb.final('vẽ giúp tôi');
    vi.advanceTimersByTime(500);
    vb.partial('đòn bẩy');
    vi.advanceTimersByTime(5000);
    expect(log.some((l) => l.startsWith('deliver'))).toBe(false);
    expect(log).toContain('open:PHYS_MOMENT_LEVER');
  });

  it('còn thiếu số thì kiên nhẫn hơn: không tự kết thúc sau 5 giây', () => {
    const {vb, log} = setup();
    vb.partial('đòn bẩy 50 cm');
    vi.advanceTimersByTime(14000);
    expect(log.some((l) => l.startsWith('finish'))).toBe(false);
    vi.advanceTimersByTime(1100);
    expect(log.some((l) => l.startsWith('finish'))).toBe(true);
  });

  it('bật mic lại khi đòn bẩy đang mở: số mới vẫn gắn vào đòn bẩy, không rơi sang đường Hỏi đáp', () => {
    const {vb, log, pub, setOpen} = setup({idleMs: 800});
    setOpen('PHYS_MOMENT_LEVER');
    vb.partial('vật bên phải 20 kg');
    vb.final('vật bên phải 20 kg');
    vi.advanceTimersByTime(3000);
    expect(pub.map(([, p]) => p)).toEqual([{m2: 20}]);
    expect(log.some((l) => l.startsWith('deliver'))).toBe(false);
  });

  it('đòn bẩy đang mở nhưng nói câu hỏi hoặc không có số: vẫn đi đường Hỏi đáp', () => {
    for (const t of ['vật 10 kg thì nặng bao nhiêu niutơn', 'tại sao đòn nghiêng', 'giải thích giúp tôi']) {
      const {vb, log, pub, setOpen} = setup({idleMs: 500});
      setOpen('PHYS_MOMENT_LEVER');
      vb.final(t);
      vi.advanceTimersByTime(600);
      expect(pub).toEqual([]);
      expect(log).toContain(`deliver:${t}`);
    }
  });

  it('start() xóa sạch lần trước: số cũ không rò sang lần nghe mới', () => {
    const {vb, pub} = setup();
    vb.partial('đòn bẩy 10 kg');
    vb.start();
    expect(voiceParamBus.subscribe('PHYS_MOMENT_LEVER', (p) => pub.push(['x', p]))).toBeTypeOf('function');
    expect(pub.some(([id]) => id === 'x')).toBe(false); // không có số chờ
    vb.partial('đòn bẩy 10 kg');
    expect(pub.filter(([id]) => id === 'PHYS_MOMENT_LEVER').length).toBe(2); // đẩy lại ở lần nghe mới
  });

  it('sau khi kết thúc/dispose, chữ muộn bị bỏ', () => {
    const {vb, pub} = setup();
    vb.dispose();
    vb.partial('đòn bẩy 10 kg');
    vb.final('đòn bẩy 10 kg');
    expect(pub).toEqual([]);
  });

  it('cảnh báo vượt thang hiện trong dải và lời báo cuối', () => {
    const {vb, log} = setup({quietMs: 1000, patientMs: 1000});
    vb.partial('đòn bẩy vật 500 kg');
    expect(log.at(-1)).toContain('ngoài thang');
    vi.advanceTimersByTime(1100);
    expect(log.find((l) => l.startsWith('finish'))).toContain('ngoài thang');
  });

  // ---- nghe trên điện thoại (2026-12-18): lời thường không bị cắt, không bị vứt
  it('nhận giọng qua máy chủ chỉ gửi chữ TẠM (toàn bộ chữ): lời thường vẫn tự giao đi sau khi ngừng nói (trước đây treo tới lúc chạm dừng rồi bị vứt)', () => {
    const {vb, log} = setup({idleMs: 2000});
    vb.partial('vẽ đồ thị');
    vi.advanceTimersByTime(800);
    vb.partial('vẽ đồ thị hàm số y bằng sin x');
    vi.advanceTimersByTime(1999);
    expect(log.some((l) => l.startsWith('deliver'))).toBe(false);
    vi.advanceTimersByTime(2);
    expect(log.filter((l) => !l.startsWith('banner'))).toEqual(['deliver:vẽ đồ thị hàm số y bằng sin x', 'finish:null']);
  });

  it('ngắt nghỉ giữa câu (Chrome chốt từng mẩu) dưới 2,2 giây: không cắt câu, giao cả câu', () => {
    const {vb, log} = setup();
    vb.final('cho tam giác ABC vuông tại A');
    vi.advanceTimersByTime(1800); // trước đây 1,2 giây là đã giao nửa câu
    vb.partial('đường cao AH');
    vb.final('đường cao AH');
    vi.advanceTimersByTime(2300);
    expect(log.filter((l) => l.startsWith('deliver'))).toEqual(['deliver:cho tam giác ABC vuông tại A đường cao AH']);
  });

  it('chạm dừng (end) khi đang nói dở lời thường: giao NGAY toàn bộ chữ, kể cả chữ tạm', () => {
    const {vb, log} = setup();
    vb.final('tính');
    vb.partial('độ dài cạnh BC');
    vb.end();
    expect(log.filter((l) => l.startsWith('deliver'))).toEqual(['deliver:tính độ dài cạnh BC']);
  });

  it('chạm dừng khi đã dựng mô hình: kết thúc kèm lời báo đã hiểu gì', () => {
    const {vb, log} = setup();
    vb.partial('đòn bẩy 50 cm 80 cm 10 kg 50 kg');
    vb.end();
    expect(log.find((l) => l.startsWith('finish:'))).toMatch(/^finish:Đã dựng/);
    expect(log.some((l) => l.startsWith('deliver'))).toBe(false);
  });
});
