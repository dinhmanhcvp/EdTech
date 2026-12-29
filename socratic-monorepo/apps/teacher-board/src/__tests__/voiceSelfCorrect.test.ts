/** Lời tự sửa và việc nghe tiếp sau khi dựng mô hình (utils/voice/selfCorrect.ts, voiceBuild.ts). */
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {liveProblem, problemModel} from '../utils/problem';
import {selfCorrect} from '../utils/voice/selfCorrect';
import {createVoiceBuild} from '../utils/voice/voiceBuild';
import {voiceParamBus} from '../utils/voice/voiceParamBus';

const FIX: [string, string][] = [
  ['một vật 2 kg à nhầm 3 kg', 'một vật 3 kg'],
  ['góc nghiêng 30 độ, không phải, 45 độ', 'góc nghiêng 45 độ'],
  ['góc nghiêng 30 độ không phải 45 độ', 'góc nghiêng 45 độ'],
  // số bị phủ nhận đã đọc trước đó: giữ số mới nói
  ['mạch có điện trở 40 ôm mắc vào nguồn 12 vôn điện trở 60 ôm không phải 40', 'mạch có điện trở 60 ôm mắc vào nguồn 12 vôn'],
  ['vật đi với vận tốc 15 m/s sửa vận tốc thành 20', 'vật đi với vận tốc 20 m/s'],
  ['xe có vận tốc 15 m/s khối lượng 2 kg vận tốc là 20 chứ không phải 15', 'xe có vận tốc 20 m/s khối lượng 2 kg'],
  ['R1 bằng 10 à 20 ôm', 'R1 bằng 20 ôm'],
  ['vật thứ nhất 2 kg vật thứ hai 4 kg đổi khối lượng vật thứ hai thành 5 kg', 'vật thứ nhất 2 kg vật thứ hai 5 kg'],
  ['vận tốc 15 m/s à nhầm 20 m/s', 'vận tốc 20 m/s'],
  ['một vật khối lượng 2 kg không phải 2 kg mà là 4 kg', 'một vật khối lượng 4 kg'],
  ['lực kéo 10 N ý tôi là 12 N hệ số ma sát 0,1', 'lực kéo 12 N hệ số ma sát 0,1'],
  ['thấu kính hội tụ tiêu cự 20 cm à nhầm phân kì', 'thấu kính phân kì tiêu cự 20 cm'],
  ['hai điện trở mắc nối tiếp à không song song', 'hai điện trở mắc song song'],
];
/** bộ chưa nhìn khi viết luật: chỉ chạy một lần để đo, sửa gì thì ghi trong báo cáo */
const UNSEEN: [string, string][] = [
  ['thả vật từ độ cao 20 m ấy nhầm 45 m', 'thả vật từ độ cao 45 m'],
  ['con lắc dài 1 m nói nhầm 2 m', 'con lắc dài 2 m'],
  ['nguồn 12 vôn sai rồi 24 vôn', 'nguồn 24 vôn'],
  ['một ô tô chạy 36 km/h à quên 54 km/h', 'một ô tô chạy 54 km/h'],
  ['vật nặng 5 cân à không 6 cân', 'vật nặng 6 cân'],
  ['hệ số ma sát 0,2 đính chính lại là 0,3', 'hệ số ma sát 0,3'],
  ['góc ném 30 độ xin lỗi 60 độ vận tốc đầu 20 m/s', 'góc ném 60 độ vận tốc đầu 20 m/s'],
  ['khối lượng 2 kg góc 30 độ đổi góc thành 60', 'khối lượng 2 kg góc 60 độ'],
  ['khối lượng 2 kg góc 30 độ thay khối lượng bằng 7 kg', 'khối lượng 7 kg góc 30 độ'],
  ['tiêu cự 10 cm vật cách 30 cm sửa tiêu cự là 15', 'tiêu cự 15 cm vật cách 30 cm'],
  ['ném ngang vận tốc 10 m/s ý thầy là ném xiên', 'ném xiên vận tốc 10 m/s'],
  ['lò xo độ cứng 100 à 200 niu tơn trên mét', 'lò xo độ cứng 200 niu tơn trên mét'],
  ['R1 bằng 10 ôm R2 bằng 15 ôm sửa R1 thành 12', 'R1 bằng 12 ôm R2 bằng 15 ôm'],
  ['cho tam giác ABC có AB bằng 3 cm à nhầm 4 cm', 'cho tam giác ABC có AB bằng 4 cm'],
];
/** bộ thứ hai: lần chạy đầu đúng 4/12, sau đó mới bổ sung luật */
const SECOND: [string, string][] = [
  ['vật có khối lượng 2 kg ơ nhầm khối lượng 3 kg', 'vật có khối lượng 3 kg'],
  ['xe chạy 10 m/s không 15 m/s', 'xe chạy 15 m/s'],
  ['góc 30 độ à mà thôi lấy 45 độ', 'góc 45 độ'],
  ['nhầm rồi nhé vật nặng 2 kg phải là 4 kg', 'nhầm rồi nhé vật nặng 2 kg phải là 4 kg'],
  ['vật 2 kg nhầm rồi nhé phải là 4 kg', 'vật 4 kg'],
  ['vận tốc đầu 20 m/s đổi lại thành 25', 'vận tốc đầu 25 m/s'],
  ['độ cao 45 m chỉnh độ cao xuống 20 m', 'độ cao 20 m'],
  ['tụ 2 micro fara à 4 micro fara', 'tụ 4 micro fara'],
  ['hai vật 2 kg và 3 kg vật đầu tiên là 5 kg chứ không phải 2 kg', 'hai vật 5 kg và 3 kg'],
  ['bán kính 5 cm quên 7 cm', 'bán kính 7 cm'],
];
const KEEP = [
  // câu sửa đứng riêng: để nguyên cho hình học và lệnh mô hình tự hiểu
  'không phải 3 mà là 6',
  'điện trở 6 ôm chứ không phải 16',
  'vận tốc là 20 chứ không phải 15',
  'AB bằng 5 chứ không phải 3',
  'bạn nào làm ra 5 chứ không phải 3 thì giơ tay',
  'cho tam giác AB bằng 3 cm bạn nào làm ra 5 chứ không phải 3 thì giơ tay',
  'lực nào không phải là lực thế',
  'đây không phải chuyển động thẳng đều, giải thích tại sao',
  'một vật không phải chịu lực ma sát',
  'các em chú ý tính nhầm là mất điểm đấy',
  'à các em mở sách trang 20',
  'sửa bài tập số 3 cho thầy',
  'đổi vở cho nhau chấm chéo',
  'cho vật 2 kg à quên, hệ số ma sát 0,1',
  'số 2 có phải số nguyên tố không, không phải số chẵn nào cũng thế',
  'tăng góc nghiêng lên 30 độ',
  'sửa vận tốc thành 20',
  'đổi sang thấu kính phân kì',
  'xin lỗi các em thầy đến muộn 5 phút',
  'từ 2 đến 5 à các em',
  'vẽ đồ thị y bằng x bình phương',
  'nhiệt độ 0 độ C không 100 lần đâu',
  'thầy nói rồi mà thôi không nhắc nữa',
  'các em đừng quên 15 phút kiểm tra',
  'vật chuyển động đến khi vận tốc bằng 0 m/s không đổi chiều',
];

describe('selfCorrect', () => {
  it.each(FIX)('%s', (say, want) => expect(selfCorrect(say)).toBe(want));
  it.each(SECOND)('%s', (say, want) => expect(selfCorrect(say)).toBe(want));
  it('bộ câu mới', () => {
    const bad = UNSEEN.filter(([say, want]) => selfCorrect(say) !== want).map(([say]) => `${say} → ${selfCorrect(say)}`);
    expect(bad).toEqual([]);
  });
  it.each(KEEP)('không đụng: %s', (say) => expect(selfCorrect(say)).toBe(say));
});

function setup(over: Partial<Parameters<typeof createVoiceBuild>[0]> = {}) {
  const log: string[] = [];
  const done: string[] = [];
  const pub: Record<string, number>[] = [];
  let open: string | undefined;
  const vb = createVoiceBuild({
    getOpenId: () => open,
    openTemplate: (id) => {
      log.push(`open:${id}`);
      open = id;
    },
    banner: (t) => log.push(`banner:${t}`),
    deliver: (t) => log.push(`deliver:${t}`),
    finish: (n) => log.push(`finish:${n}`),
    publish: (_, p) => pub.push(p),
    isOrder: (t) => /^(?:tăng|giảm|đặt|đổi|hoàn tác)/i.test(t),
    order: (t) => (done.push(t), true),
    ...over,
  });
  vb.start();
  return {vb, log, done, pub};
}
const wait = (ms: number) => vi.advanceTimersByTime(ms);
const finished = (log: string[]) => log.some((l) => l.startsWith('finish'));

describe('nghe tiếp để sửa', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    voiceParamBus.reset();
  });

  it('dựng xong 10 giây sau nói "à nhầm": số đổi, không mở lại mô hình', () => {
    const {vb, log, pub} = setup();
    vb.final('đòn bẩy vật 10 kg');
    wait(20000);
    expect(finished(log)).toBe(false);
    expect(log.at(-1)).toContain('Mic còn nghe');
    vb.final('à nhầm 12 kg');
    expect(pub).toEqual([{m1: 10}, {m1: 12}]);
    expect(log.filter((l) => l.startsWith('open')).length).toBe(1);
  });

  it('lời giảng lúc đang chờ: im lặng, không mở mô hình, không giao hỏi đáp, không kéo dài giờ nghe', () => {
    const {vb, log, done} = setup({quietMs: 1000, patientMs: 1000, standbyMs: 10000});
    vb.final('đòn bẩy vật 10 kg');
    wait(1100);
    const banners = log.length;
    for (const t of ['các em thấy đòn nghiêng chưa', 'tại sao lại thế nhỉ', 'trật tự nào']) {
      vb.final(t);
      wait(2000);
    }
    expect(log.length).toBe(banners);
    expect(done).toEqual([]);
    wait(4000);
    expect(log.at(-1)).toMatch(/^finish:Đã dựng/);
  });

  it('chạm mic lúc đang chờ: tắt ngay', () => {
    const {vb, log} = setup({quietMs: 1000, patientMs: 1000});
    vb.final('đòn bẩy vật 10 kg');
    wait(1100);
    vb.end();
    expect(log.at(-1)).toMatch(/^finish:Đã dựng/);
  });

  it('lệnh chữ chốt làm ngay; chữ tạm đứng yên 0,8 giây là làm; câu dang dở thì chờ', () => {
    const a = setup();
    a.vb.final('tăng khối lượng');
    expect(a.done).toEqual(['tăng khối lượng']);
    const b = setup();
    b.vb.partial('tăng khối lượng lên 4');
    wait(799);
    expect(b.done).toEqual([]);
    wait(2);
    expect(b.done).toEqual(['tăng khối lượng lên 4']);
    const c = setup();
    c.vb.final('đặt khối lượng thành');
    expect(c.done).toEqual([]);
    c.vb.final('5 kg');
    expect(c.done).toEqual(['đặt khối lượng thành 5 kg']);
  });

  it('sửa lệnh vừa làm: "à nhầm 45 độ"; lệnh cộng thêm thì hoàn tác trước', () => {
    const {vb, done} = setup();
    vb.final('tăng góc nghiêng lên 30 độ');
    wait(8000);
    vb.final('à nhầm 45 độ');
    expect(done).toEqual(['tăng góc nghiêng lên 30 độ', 'tăng góc nghiêng lên 45 độ']);
    vb.final('giảm bớt 5 độ');
    vb.final('à nhầm 10 độ');
    expect(done.slice(2)).toEqual(['giảm bớt 5 độ', 'hoàn tác', 'giảm bớt 10 độ']);
  });

  it('chưa hiểu: hiện nguyên câu và câu gợi ý', () => {
    const {vb, log} = setup({hint: () => ['tăng góc nghiêng', 'đặt lại', 'chạy', 'thừa']});
    vb.final('tăng khối lượng');
    vb.final('sửa cái kia đi');
    wait(2500);
    expect(log).toContain('banner:Chưa hiểu: “sửa cái kia đi”. Thử nói: “tăng góc nghiêng”, “đặt lại”, “chạy”.');
  });

  it('đề đang dựng: "à nhầm" đổi đúng số tại chỗ, không thêm vật', () => {
    let bp: any;
    const vb = createVoiceBuild({getOpenId: () => bp?.templateId, openTemplate: () => {}, banner: () => {}, deliver: () => {}, finish: () => {}, publish: () => {}, problem: problemModel, live: liveProblem, openProblem: (b) => (bp = b)});
    vb.start();
    vb.final('một xe có khối lượng 2 kg được kéo bằng lực 10 N trên mặt phẳng nằm ngang hệ số ma sát là 0,1 tính gia tốc của xe');
    wait(12000);
    const [id, voice] = [bp!.templateId, bp!.meta!.voice];
    vb.final('à nhầm khối lượng 3 kg');
    expect([bp!.templateId, bp!.meta!.voice]).toEqual([id, voice]);
    expect(bp!.meta!.told).toContain('3 kg · 10 N');
    wait(8000);
    vb.final('sửa lực kéo thành 20');
    expect(bp!.meta!.told).toContain('3 kg · 20 N');
  });

  it('"tăng góc nghiêng" đã làm, 2 giây sau mới nói "lên 30 độ": trả nấc rồi làm cả câu', () => {
    for (const tail of ['lên 30 độ', 'bằng 30', '30 độ']) {
      const {vb, done} = setup();
      vb.final('tăng góc nghiêng');
      wait(2000);
      vb.partial('lên 3');
      vb.final(tail);
      expect(done).toEqual(['tăng góc nghiêng', 'hoàn tác', `tăng góc nghiêng ${tail}`]);
    }
    const late = setup();
    late.vb.final('tăng góc nghiêng');
    wait(3500);
    late.vb.final('30 độ');
    wait(2000);
    expect(late.done).toEqual(['tăng góc nghiêng']);
  });

  it('báo vào và rời lúc chờ; tiếng máy đang đọc lọt vào micro thì bỏ qua', () => {
    const states: boolean[] = [];
    let reading = '';
    const {vb, done, log} = setup({quietMs: 1000, patientMs: 1000, onStandby: (on) => states.push(on), echo: () => reading});
    vb.final('đòn bẩy vật 10 kg');
    wait(1100);
    expect(states).toEqual([true]);
    reading = 'Đòn bẩy đang nghiêng về bên trái vì tăng khối lượng ở đầu ấy.';
    const n = log.length;
    for (const t of ['đòn bẩy', 'đòn bẩy đang nghiêng về bên trái']) vb.partial(t);
    vb.final('đòn bẩy đang nghiêng về bên trái vì tăng khối lượng');
    wait(2000);
    expect([states, done, log.length]).toEqual([[true], [], n]);
    vb.final('các em trật tự nào');
    expect(states).toEqual([true, false]);
    wait(1500);
    expect(states).toEqual([true, false, true]);
    vb.end();
    expect(states).toEqual([true, false, true, false]);
  });

  it('chỉ lấy phương án khác khi bản đầu không hiểu được', () => {
    const a = setup();
    a.vb.final('tâm khối lượng', ['tăng khối lượng']);
    expect(a.done).toEqual(['tăng khối lượng']);
    const b = setup();
    b.vb.final('giảm khối lượng', ['tăng khối lượng']);
    expect(b.done).toEqual(['giảm khối lượng']);
  });
});

describe('đọc lại một số liệu kèm lời với lớp', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());
  const told = (...says: string[]) => {
    let bp: ReturnType<typeof problemModel> | null = null;
    const vb = createVoiceBuild({
      getOpenId: () => bp?.bp.templateId, openTemplate: () => {}, banner: () => {}, deliver: () => {}, finish: () => {},
      problem: problemModel, live: liveProblem, openProblem: (b) => void (bp = {bp: b} as never), standbyMs: 60000,
    });
    for (const t of says) {
      vb.final(t);
      vi.advanceTimersByTime(8000);
    }
    return String(bp!.bp.meta!.told);
  };
  it.each([
    ['một vật được ném ngang từ độ cao 20 m với vận tốc đầu 12 m/s', 'xin lỗi cả lớp vận tốc ném là 18 m/s', '18 m/s', '12 m/s'],
    ['một ô tô khởi hành chuyển động nhanh dần đều với gia tốc 2 m/s² trong thời gian 5 giây', 'thời gian ở đây là 8 giây nhé các em', '8 s', '5 s'],
  ])('%s → %s', (a, b, now, was) => {
    const t = told(a, b);
    expect(t).toContain(now);
    expect(t).not.toContain(was);
    expect(t).not.toContain('không dùng');
  });
});

describe('số nói trước, đơn vị nói sau một nhịp', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());
  const hear = (first: string, late: string) => {
    const done: string[] = [];
    const vb = createVoiceBuild({
      getOpenId: () => 'X', openTemplate: () => {}, banner: () => {}, deliver: () => {}, finish: () => {},
      isOrder: (t) => /^(?:đặt cách|hoàn tác)/.test(t), order: (t) => (done.push(t), true), standbyMs: 60000,
    });
    vb.final(first);
    vi.advanceTimersByTime(1500);
    vb.final(late);
    vi.advanceTimersByTime(2000);
    return done;
  };
  it.each([['đặt cách 35', 'cm'], ['đặt cách ba mươi lăm', 'phân']])('"%s" … "%s": trả số vừa đặt rồi làm cả câu', (a, b) => expect(hear(a, b)).toEqual([a, 'hoàn tác', `${a} ${b}`]));
  it('đã có đơn vị, hoặc câu sau không phải đơn vị: không làm lại', () => {
    expect(hear('đặt cách 35 cm', 'm')).toEqual(['đặt cách 35 cm']);
    expect(hear('đặt cách 35', 'các em')).toEqual(['đặt cách 35']);
  });
});
