import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import type {GeoScene} from '../utils/geometryProblem';
import {geoSpeech} from '../utils/voice/geoSpeech';
import {createVoiceBuild} from '../utils/voice/voiceBuild';

type V = readonly number[];
const mid = (a: V, b: V) => a.map((x, i) => (x + b[i]) / 2);
const near = (a: V, b: V) => a.forEach((x, i) => expect(x).toBeCloseTo(b[i], 5));
const joined = (sc: GeoScene, a: string, b: string) => JSON.stringify([sc.edges, sc.aux]).match(new RegExp(`"${a}"[^{}\\[\\]]*"${b}"|"${b}"[^{}\\[\\]]*"${a}"`)) !== null;
const chop = () => geoSpeech('cho hình chóp S.ABCD đáy là hình vuông SA vuông góc với đáy', null)!.scene;

describe('một hơi nói liền: dựng hình rồi vẽ thêm', () => {
  it('chóp, trung điểm, nối, thiết diện, không dấu câu, tên điểm viết thường', () => {
    const h = geoSpeech('cho hình chóp s abcd đáy là hình vuông thêm điểm m là trung điểm sb thêm điểm n là trung điểm sd nối m với n vẽ thiết diện amn', null)!;
    expect(h.fresh).toBe(true);
    expect(h.missed).toEqual([]);
    near(h.scene.pts.M, mid(h.scene.pts.S, h.scene.pts.B));
    near(h.scene.pts.N, mid(h.scene.pts.S, h.scene.pts.D));
    expect(joined(h.scene, 'M', 'N')).toBe(true);
    expect(h.scene.sections).toHaveLength(1);
  });

  it('hình đang có trên bảng: gọi tên hình rồi vẽ thêm thì vẫn là hình ấy', () => {
    const base = chop();
    const h = geoSpeech('hình chóp S.ABCD thêm điểm M là trung điểm SB', base)!;
    expect(h.fresh).toBe(false);
    near(h.scene.pts.A, base.pts.A);
    expect(h.scene.pts.M).toBeTruthy();
  });

  it('mặt phẳng qua M song song với đáy', () => {
    const h = geoSpeech('M là trung điểm SA vẽ mặt phẳng qua M song song với đáy', chop())!;
    expect(h.missed).toEqual([]);
    expect(h.scene.sections).toHaveLength(1);
  });

  it('chữ Google viết liền tên khối, nghe rơi mất một chữ của cạnh AA\'', () => {
    const h = geoSpeech("vẽ hình lập phương abcda'b'c'd' Gọi M là trung điểm của a' Vẽ mặt phẳng qua m song song với đáy", null)!;
    expect(h.scene.order.slice(0, 8).sort()).toEqual(['A', "A'", 'B', "B'", 'C', "C'", 'D', "D'"]);
    near(h.scene.pts.M, mid(h.scene.pts.A, h.scene.pts["A'"]));
    expect(h.scene.sections).toHaveLength(1);
  });

  it('điều kiện nói sau tên hình thuộc về hình', () => {
    const h = geoSpeech('cho tam giác ABC vuông tại A AB bằng 3 AC bằng 4 kẻ đường cao AH', null)!;
    const {A, B, C, H} = h.scene.pts;
    const v = (p: V, q: V) => p.map((x, i) => q[i] - x);
    const dot = (p: V, q: V) => p.reduce((s, x, i) => s + x * q[i], 0);
    expect(dot(v(A, B), v(A, C))).toBeCloseTo(0, 6);
    expect(dot(v(A, B), v(A, B)) / dot(v(A, C), v(A, C))).toBeCloseTo(9 / 16, 6);
    expect(dot(v(A, H), v(B, C))).toBeCloseTo(0, 6);
  });

  it('hoàn tác bằng lời bỏ bước vừa nói; hết bước thì là việc của khung hình', () => {
    const base = chop();
    const h = geoSpeech('M là trung điểm SB nối M với C hoàn tác', base)!;
    expect(h.act).toBeUndefined();
    expect(h.scene.pts.M).toBeTruthy();
    expect(joined(h.scene, 'M', 'C')).toBe(false);
    expect(geoSpeech('hoàn tác', base)!.act).toEqual({do: 'undo'});
  });

  it('câu hỏi cuối đề giao cho Hỏi đáp, hình vẫn vẽ', () => {
    const h = geoSpeech('cho tam giác ABC vuông tại A tính BC', null)!;
    expect(h.fresh).toBe(true);
    expect(h.ask).toContain('tính BC');
  });

  it('không phải lời về hình: để đường khác lo', () => {
    for (const t of ['tăng góc nghiêng lên 30 độ', 'mở con lắc đơn', 'vẽ đồ thị hàm số y bằng x bình phương', 'các em trật tự nào', 'tại sao trời xanh', 'một vật hình hộp khối lượng 2 kg trượt trên mặt phẳng nghiêng']) {
      expect(geoSpeech(t, null), t).toBeNull();
      expect(geoSpeech(t, chop()), `${t} (đang có hình)`).toBeNull();
    }
  });
});

describe('nhịp nghe khi vẽ hình và chỉnh mô hình', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  const setup = () => {
    const log: string[] = [];
    let base: GeoScene | null = null;
    let now: GeoScene | null = null;
    let open: string | undefined;
    const vb = createVoiceBuild({
      getOpenId: () => open,
      openTemplate: (id) => log.push(`open:${id}`),
      banner: () => undefined,
      deliver: (t) => log.push(`deliver:${t}`),
      finish: (n) => log.push(`finish:${n}`),
      isOrder: (t) => !!open && /^(tăng|giảm|chạy|nữa)/.test(t),
      order: (t) => (log.push(`order:${t}`), true),
      ask: (t) => log.push(`ask:${t}`),
      geo: {
        hear: (t) => geoSpeech(t, base),
        draw: (h) => {
          now = h.scene;
          log.push(`draw:${h.fresh ? 'mới ' : ''}${h.done.length}`);
        },
        act: (a) => (log.push(`act:${a.do}`), null),
        drop: () => log.push('drop'),
        commit: () => {
          base = now;
        },
        moved: () => false,
      },
    });
    vb.start();
    return {vb, log, open: (id: string) => (open = id), scene: () => now};
  };

  it('nói tới đâu vẽ tới đó, im 5 giây thì thôi nghe; không mở mô hình nào', () => {
    const {vb, log, scene} = setup();
    vb.partial('cho hình chóp S.ABCD');
    vi.advanceTimersByTime(500);
    expect(log).toEqual(['draw:mới 0']);
    vb.final('cho hình chóp S.ABCD');
    vb.partial('thêm điểm M là trung điểm SB');
    vi.advanceTimersByTime(2000);
    vb.partial('thêm điểm M là trung điểm SB nối M với C');
    vi.advanceTimersByTime(400);
    expect(log.at(-1)).toBe('draw:mới 2');
    expect(scene()!.pts.M).toBeTruthy();
    vi.advanceTimersByTime(30000); // 5 giây im, rồi 25 giây còn nghe để sửa
    expect(log.at(-1)).toMatch(/^finish:Đã vẽ: /);
    expect(log.some((l) => /^(open|deliver)/.test(l))).toBe(false);
  });

  it('xoay xong nghe tiếp lệnh sau, không xoay lại lần nữa', () => {
    const {vb, log} = setup();
    vb.final('cho hình lập phương');
    vi.advanceTimersByTime(600);
    vb.final('xoay sang trái');
    vi.advanceTimersByTime(1000);
    expect(log.filter((l) => l === 'act:turn')).toHaveLength(1);
    vb.final("nối A với C'");
    vi.advanceTimersByTime(600);
    expect(log.filter((l) => l === 'act:turn')).toHaveLength(1);
    expect(log.at(-1)).toBe('draw:1');
  });

  it('nghe tiếp hóa ra là đề Vật lí: gỡ hình vừa vẽ', () => {
    const {vb, log} = setup();
    vb.partial('hình trụ');
    vi.advanceTimersByTime(600);
    expect(log.at(-1)).toBe('draw:mới 0');
    vb.partial('hình trụ đựng nước khối lượng 2 kg');
    expect(log).toContain('drop');
  });

  it('lệnh cho mô hình đang mở: làm xong nghe tiếp, mỗi lệnh làm đúng một lần', () => {
    const {vb, log, open} = setup();
    open('PHYS_INCLINED_PLANE');
    vb.final('tăng góc nghiêng');
    vi.advanceTimersByTime(1400);
    vb.final('giảm khối lượng');
    vi.advanceTimersByTime(1400);
    vb.partial('nữa');
    vi.advanceTimersByTime(1400);
    expect(log).toEqual(['order:tăng góc nghiêng', 'order:giảm khối lượng', 'order:nữa']);
    vi.advanceTimersByTime(30000);
    expect(log.at(-1)).toBe('finish:');
  });

  it('nói với lớp giữa hai lệnh thì bỏ qua; câu hỏi thì sang Hỏi đáp, mic còn nghe', () => {
    const {vb, log, open} = setup();
    open('PHYS_INCLINED_PLANE');
    vb.final('tăng góc nghiêng');
    vi.advanceTimersByTime(1400);
    vb.final('các em nhìn kĩ nhé');
    vi.advanceTimersByTime(2300);
    expect(log.some((l) => l.startsWith('deliver'))).toBe(false);
    vb.final('vì sao vật trượt nhanh hơn');
    vi.advanceTimersByTime(2300);
    expect(log).toContain('ask:vì sao vật trượt nhanh hơn');
  });

  it('hỏi kèm hình: vẽ rồi mở Hỏi đáp với cả câu', () => {
    const {vb, log} = setup();
    vb.final('cho tam giác ABC vuông tại A tính BC');
    vi.advanceTimersByTime(2300);
    expect(log).toEqual(['draw:mới 0', 'ask:cho tam giác ABC vuông tại A. tính BC']);
  });

  it('đọc cả đề dài: không tự bật Hỏi đáp che hình, ngừng 10 giây vẫn ra lệnh tiếp được', () => {
    const {vb, log, scene} = setup();
    vb.final('cho hình chóp S.ABCD có đáy là hình vuông cạnh a SA vuông góc với đáy gọi M là trung điểm của SB chứng minh BC vuông góc với AM');
    vi.advanceTimersByTime(10000);
    expect(log.filter((l) => /^(ask|finish)/.test(l))).toEqual([]);
    vb.final('nối M với D');
    vi.advanceTimersByTime(1000);
    expect(scene()!.aux.some(([a, b]) => `${a}${b}` === 'MD')).toBe(true);
    vi.advanceTimersByTime(40000);
    expect(log.at(-1)).toMatch(/^finish:/);
  });

  it('nói với lớp sau khi vẽ: hình vẫn còn, lệnh vẽ sau vẫn ăn', () => {
    const {vb, log} = setup();
    vb.final('cho tam giác ABC');
    vi.advanceTimersByTime(1500);
    vb.final('các em chú ý nhé');
    vi.advanceTimersByTime(2400);
    vb.final('M là trung điểm BC');
    vi.advanceTimersByTime(600);
    expect(log).toEqual(['draw:mới 0', 'draw:1']);
  });

  it('chạm dừng ngay khi vừa nói xong: vẫn vẽ', () => {
    const {vb, log} = setup();
    vb.partial('cho tam giác ABC');
    vb.end();
    expect(log[0]).toBe('draw:mới 0');
    expect(log.at(-1)).toMatch(/^finish:Đã vẽ/);
  });
});

describe('điều kiện nói thêm khi hình đã vẽ', () => {
  const after = (setup: string[], say: string) => geoSpeech(say, setup.reduce<ReturnType<typeof geoSpeech>>((h, x) => geoSpeech(x, h?.scene ?? null), null)!.scene);
  const at = (h: ReturnType<typeof geoSpeech>, p: string, v: string, q: string) => {
    const [P, V, Q] = [p, v, q].map((n) => h!.scene.pts[n]);
    const d = (a: number[], b: number[]) => Math.hypot(...a.map((x, i) => x - b[i]));
    const [a, b, c] = [d(V, P), d(V, Q), d(P, Q)];
    return {deg: (Math.acos((a * a + b * b - c * c) / (2 * a * b)) * 180) / Math.PI, k: a / b};
  };
  it('góc, độ dài, hai kích thước, cạnh bên vuông góc đáy', () => {
    expect(at(after(['vẽ tam giác ABC'], 'góc B bằng 45 độ'), 'A', 'B', 'C').deg).toBeCloseTo(45, 3);
    expect(at(after(['vẽ hình chữ nhật ABCD'], 'chiều dài 8 chiều rộng 3 nhé'), 'A', 'B', 'C').k).toBeCloseTo(8 / 3, 3);
    expect(at(after(['vẽ hình chóp S.ABCD đáy là hình vuông'], 'SA vuông góc với đáy'), 'S', 'A', 'B').deg).toBeCloseTo(90, 3);
    expect(after(['vẽ hình vuông ABCD'], 'cạnh hình vuông bằng 4')!.scene.lengths?.map((l) => l.label)).toEqual(['4']);
  });
  it('giữ các nét đã dựng; góc mới thay góc vuông cũ', () => {
    const h = after(['vẽ tam giác ABC', 'kẻ đường cao AH', 'gọi M là trung điểm BC'], 'góc B bằng 60 độ');
    expect(Object.keys(h!.scene.pts)).toEqual(expect.arrayContaining(['H', 'M']));
    expect(at(h, 'A', 'H', 'B').deg).toBeCloseTo(90, 3);
    expect(at(after(['vẽ tam giác ABC vuông tại A'], 'góc A bằng 30 độ'), 'B', 'A', 'C').deg).toBeCloseTo(30, 3);
  });
  it('điểm không có trên hình thì thôi', () => expect(after(['vẽ tam giác ABC'], 'góc D bằng 30 độ')?.done.length ?? 0).toBe(0));
});

/** câu mới ghi bằng tiếng máy đọc, lượt đầu bảng làm sai hoặc không làm */
describe('độ dài, góc, đường kính nói thêm vào hình đang có', () => {
  const run = (...says: string[]) => says.reduce<GeoScene | null>((sc, t) => geoSpeech(t, sc)!.scene, null)!;
  const dist = (sc: GeoScene, a: string, b: string) => Math.hypot(...sc.pts[a].map((x, i) => x - sc.pts[b][i]));
  it.each(['AH dài 4', 'cho AH bằng 4', 'đường cao AH bằng 4'])('đã có đường cao AH và BC = 6, nói "%s"', (t) => {
    const sc = run('vẽ tam giác ABC', 'BC dài 6', 'kẻ đường cao AH', t);
    expect(dist(sc, 'A', 'H')).toBeCloseTo(4, 3);
    expect(dist(sc, 'B', 'C')).toBeCloseTo(6, 3);
    expect(sc.lengths?.map((l) => l.label)).toEqual(['6', '4']);
  });
  it('một câu cho cả đáy lẫn đường cao', () => {
    const sc = run('vẽ tam giác ABC', 'cạnh đáy BC là 6 còn đường cao hạ từ A là 4');
    expect([dist(sc, 'B', 'C'), dist(sc, 'A', 'H')].map((x) => +x.toFixed(3))).toEqual([6, 4]);
  });
  it('chân đường vuông góc mang đúng tên vừa đọc', () => expect(run('vẽ tam giác ABC', 'từ B hạ đường vuông góc xuống AC chân là K').pts.K).toBeTruthy());
  it('đường kính giữ đúng số vừa đọc', () => {
    const sc = run('vẽ đường tròn tâm O bán kính 3', 'đường tròn này đường kính 10 cm cơ');
    expect(sc.circles![0].r).toBeCloseTo(5, 5);
  });
  it.each([['vẽ hình chữ nhật ABCD', 'AB gấp đôi BC', 'AB', 'BC'], ['vẽ hình bình hành ABCD', 'AB = 2BC', 'AB', 'BC'], ['vẽ hình chóp S.ABCD đáy là hình vuông', 'cạnh bên SA bằng 2 lần cạnh AB đi', 'SA', 'AB']])('%s, "%s": đúng tỉ lệ, không ghi số', (a, b, p, q) => {
    const sc = run(a, b);
    expect(dist(sc, p[0], p[1]) / dist(sc, q[0], q[1])).toBeCloseTo(2, 3);
    expect(sc.lengths ?? []).toEqual([]);
  });
});

it.each(['vẽ tam giác ABC cạnh đáy BC là 6 con đường cao hạ từ A là 4', 'vẽ tam giác ABC, BC = 6, đường cao hạ từ A bằng 4'])('một hơi: %s', (t) => {
  const {pts, lengths} = geoSpeech(t, null)!.scene;
  expect(Math.hypot(...pts.A.map((x, i) => x - pts.H[i]))).toBeCloseTo(4, 3);
  expect(lengths?.map((l) => l.label)).toEqual(['6', '4']);
});
