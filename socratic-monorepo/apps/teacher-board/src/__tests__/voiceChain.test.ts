import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import type {LiveControl, LiveState, ModelAct} from '../utils/liveModel';
import {isOrder, voiceOrders} from '../utils/voice/modelVoice';
import {createVoiceBuild} from '../utils/voice/voiceBuild';

const num = (key: string, label: string, value: number, min: number, max: number): LiveControl => ({key, label, kind: 'number', value, min, max, step: 1, unit: ''}) as LiveControl;
const state = (id: string, title: string, controls: LiveControl[]): LiveState => ({id, title, readouts: [], names: [], canRun: true, canTurn: false, stories: [], parts: [], controls});
const slope = () => state('X', 'Mặt phẳng nghiêng', [num('a', 'Góc nghiêng α', 30, 0, 80), num('m', 'Khối lượng m', 5, 1, 20)]);
const acts = (t: string, st: LiveState) => (voiceOrders(t, st, () => null) as {acts: ModelAct[]} | null)?.acts;

describe('nhiều lệnh nói liền một hơi, máy nghe không chấm câu', () => {
  it('cắt ở động từ, việc sau tính từ kết quả việc trước', () => {
    const st = slope();
    const a = acts('tăng góc nghiêng nặng hơn nữa phóng to lên', st)!;
    expect(a.map((x) => (x.do === 'set' ? x.key : x.do))).toEqual(['a', 'm', 'zoom']);
    const b = acts('tăng góc nghiêng tăng thêm chút nữa dừng lại', st)!;
    expect(b.map((x) => (x.do === 'set' ? x.key : x.do))).toEqual(['a', 'a', 'run']);
    expect((b[1] as {value: number}).value).toBeGreaterThan((b[0] as {value: number}).value);
  });

  it('"giảm bớt" không nêu tên: đại lượng vừa chỉnh, đổi chiều', () => {
    const [a, b] = acts('tăng góc nghiêng giảm bớt một chút', slope())! as {key: string; value: number}[];
    expect(b.key).toBe(a.key);
    expect(b.value).toBeLessThan(a.value);
  });

  it('"tăng tốc độ quay" là một việc', () => {
    expect(acts('tăng tốc độ quay', state('Y', 'Đĩa', [num('w', 'Tốc độ quay', 5, 0, 20)]))).toHaveLength(1);
  });
});

describe('cách gọi đời thường', () => {
  const toggle = (label: string) => ({key: 'k', label, kind: 'toggle', value: 0}) as LiveControl;
  it.each<[string, LiveControl[], unknown]>([
    ['vật hai nặng 3 ki lô', [num('m1', 'm₁', 2, 1, 10), num('m2', 'm₂', 2, 1, 10)], ['m2', 3]],
    ['cho vật 1 nặng 5 kg', [num('m1', 'Khối lượng m₁', 2, 1, 10), num('m2', 'Khối lượng m₂', 2, 1, 10)], ['m1', 5]],
    ['cho m2 bằng 5 kg', [num('a', 'Vật 1', 2, 1, 10), num('b', 'Vật 2', 2, 1, 10)], ['b', 5]],
    ['cho vật 2 nặng 5 kg', [num('a', 'Vật 1', 2, 1, 10), num('b', 'Vật 2', 2, 1, 10)], ['b', 5]],
    ['bật công tắc', [toggle('Khóa K')], ['k', 1]],
    ['ngắt khóa K', [toggle('Khóa K')], ['k', 0]],
    ['đóng mạch', [toggle('Đóng mạch')], ['k', 1]],
  ])('%s', (t, controls, want) => {
    const a = acts(t, state('Z', 'Thử', controls)) as {key: string; value: number}[];
    expect(a && [a[0].key, a[0].value]).toEqual(want);
  });
});

describe('mở mô hình rồi ra lệnh trong cùng một hơi', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());
  const setup = () => {
    let open: string | undefined;
    const live = state('PHYS_SPRING_PENDULUM', 'Con lắc lò xo', [num('A', 'Biên độ A', 5, 1, 12)]);
    const done: ModelAct[] = [];
    const deps = {
      getOpenId: () => open,
      openTemplate: (id: string) => void (open = id),
      banner: vi.fn(),
      deliver: vi.fn(),
      finish: vi.fn(),
      publish: vi.fn(),
      isOrder: (t: string) => isOrder(t, open ? live : null, () => null),
      order: (t: string) => {
        const o = voiceOrders(t, open ? live : null, () => null);
        if (!o || !('acts' in o)) return false;
        done.push(...o.acts);
        return true;
      },
    };
    const v = createVoiceBuild(deps);
    v.start();
    return {v, deps, done};
  };

  it('làm đủ các lệnh, không mở lại mô hình', () => {
    const {v, deps, done} = setup();
    v.partial('mở con lắc lò xo tăng biên độ tăng thêm chút nữa dừng lại');
    vi.advanceTimersByTime(1500);
    expect(done.map((x) => x.do)).toEqual(['set', 'set', 'run']);
    vi.advanceTimersByTime(60000); // gồm cả lúc còn nghe để sửa
    expect(done).toHaveLength(3);
    expect(deps.finish).toHaveBeenCalledTimes(1);
    expect(deps.deliver).not.toHaveBeenCalled();
  });

  it('chạm dừng ngay khi vừa nói xong vẫn làm lệnh', () => {
    const {v, done} = setup();
    v.partial('mở con lắc lò xo tăng biên độ');
    v.end();
    expect(done).toHaveLength(1);
  });

  it('mô hình gọi bằng tên, mở chậm: lệnh chờ mở xong rồi làm, micro vẫn nghe tiếp', () => {
    let open: string | undefined = 'CU';
    const st = slope();
    const done: ModelAct[] = [];
    const openNamed = vi.fn(() => void setTimeout(() => (open = 'X'), 3000));
    const deliver = vi.fn();
    const finish = vi.fn();
    const run = (t: string) => (voiceOrders(t, open ? st : null, () => null) as {acts: ModelAct[]} | null)?.acts;
    const v = createVoiceBuild({getOpenId: () => open, openTemplate: vi.fn(), banner: vi.fn(), deliver, finish, openNamed, publish: vi.fn(), isOrder: (t) => !!run(t), order: (t) => !!run(t) && done.push(...run(t)!) > 0});
    v.start();
    v.partial('mở mặt phẳng nghiêng tăng góc nghiêng nặng hơn nữa');
    vi.advanceTimersByTime(2300);
    expect(openNamed).toHaveBeenCalledWith('mở mặt phẳng nghiêng');
    vi.advanceTimersByTime(1000);
    expect(done).toHaveLength(0); // mô hình cũ còn mở: chưa làm
    vi.advanceTimersByTime(3000);
    expect(done.map((a) => (a.do === 'set' ? a.key : a.do))).toEqual(['a', 'm']);
    v.partial('mở mặt phẳng nghiêng tăng góc nghiêng nặng hơn nữa phóng to lên');
    vi.advanceTimersByTime(1500);
    expect(done).toHaveLength(3);
    expect(deliver).not.toHaveBeenCalled();
    vi.advanceTimersByTime(60000);
    expect(finish).toHaveBeenCalledTimes(1);
  });

  it('"mở giảm phân" không bị cắt thành lệnh giảm', () => {
    const openNamed = vi.fn();
    const v = createVoiceBuild({getOpenId: () => undefined, openTemplate: vi.fn(), banner: vi.fn(), deliver: vi.fn(), finish: vi.fn(), openNamed, publish: vi.fn()});
    for (const t of ['mở nguyên phân và giảm phân', 'mở thí nghiệm nhảy dây']) {
      v.start();
      v.partial(t);
      vi.advanceTimersByTime(2300);
      expect(openNamed).toHaveBeenLastCalledWith(t);
    }
  });

  it('chỉ mở mô hình thì không có lệnh nào', () => {
    const {v, done} = setup();
    v.partial('mở con lắc lò xo biên độ 5 cm');
    vi.advanceTimersByTime(20000);
    expect(done).toHaveLength(0);
  });
});
