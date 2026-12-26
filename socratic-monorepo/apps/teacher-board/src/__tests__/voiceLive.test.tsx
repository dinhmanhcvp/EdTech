/** Đọc đề tới đâu, vật hiện tới đó: đọc từng chữ mọi đề mẫu qua đúng bộ nghe của bảng. */
import React from 'react';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {act, cleanup, fireEvent, render, screen} from '@testing-library/react';
import {SimulationWidget} from '../components/canvas/SimulationWidget';
import {DrawnEngine} from '../engines/DrawnEngine';
import {liveProblem, problemModel} from '../utils/problem';
import {PROPS_ID, propsScene, type Prop} from '../utils/problem/props';
import {createVoiceBuild} from '../utils/voice/voiceBuild';
import {CHEM_LIFE, ELECTRIC, MECHANICS} from './problems.fixture';
import {NOT_MINE, REAL} from './problemsReal.fixture';

beforeEach(() => void vi.useFakeTimers());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

/** đọc từng chữ, mỗi chữ `ms`; trả các hình đã mở kèm chữ thứ mấy */
function read(say: string, ms = 330) {
  const words = say.split(' ');
  const shown: {at: number; id: string; props: Prop[]; bp?: any}[] = [];
  const delivered: string[] = [];
  let open: string | undefined;
  let at = 0;
  let end: string | null | undefined;
  const vb = createVoiceBuild({
    getOpenId: () => open,
    openTemplate: (id: string) => void shown.push({at, id: (open = id), props: []}),
    openProblem: (bp: any) => void shown.push({at, id: (open = bp.templateId), props: bp.meta.props ?? [], bp}),
    banner: () => {}, publish: () => {}, deliver: (t: string) => void delivered.push(t), finish: (n: string | null) => void (end = n),
    problem: problemModel, live: liveProblem,
  } as any);
  vb.start();
  for (at = 1; at <= words.length; at++) {
    vb.partial(words.slice(0, at).join(' '));
    vi.advanceTimersByTime(ms);
  }
  vi.advanceTimersByTime(20000);
  return {shown, delivered, end, last: shown[shown.length - 1]};
}
const names = (q: {props: Prop[]}) => q.props.map((x) => [x.name, ...x.nums].join(' '));

describe('nói đến đâu, vật hiện đến đó', () => {
  const ALL = [...MECHANICS, ...ELECTRIC, ...CHEM_LIFE, ...Object.values(REAL).flat()];
  it('mọi đề mẫu: hiện hình từ sớm, ra đúng mô hình, không lùi từ mô hình về vật rời', () => {
    const wrong: string[] = [];
    let early = 0;
    for (const {say, id} of ALL) {
      const {shown, last} = read(say);
      if (!last || (id !== '*' && !id.split('|').includes(last.id))) wrong.push(`${last?.id} ≠ ${id}: ${say.slice(0, 60)}`);
      if (shown[0]?.at <= 7) early++;
      const built = shown.findIndex((q) => q.bp && q.id !== PROPS_ID);
      if (built >= 0 && shown.slice(built).some((q) => q.id === PROPS_ID)) wrong.push(`lùi về vật rời: ${say.slice(0, 60)}`);
      for (const q of shown) if (q.props.length) expect(propsScene(q.props).draw({}, 0, {}).length).toBeGreaterThan(q.props.length);
    }
    expect(wrong).toEqual([]);
    // phần còn lại mở đầu bằng lời dẫn chưa nhắc tới vật nào
    expect(early / ALL.length).toBeGreaterThan(0.85);
  }, 60000);

  it('từng vật, từng số vào theo lời; đủ tình huống thì ghép thành mô hình', () => {
    const {shown, end} = read('Hai vật khối lượng m1 bằng 3 kg và m2 bằng 2 kg treo ở hai đầu một sợi dây vắt qua ròng rọc cố định. Tính gia tốc của mỗi vật và lực căng dây.');
    expect(names(shown[0])).toEqual(['vật', 'vật']);
    expect(shown.map(names)).toContainEqual(['vật m₁ = 3 kg', 'vật']);
    expect(shown.map(names)).toContainEqual(['vật m₁ = 3 kg', 'vật m₂ = 2 kg', 'sợi dây']);
    expect(shown[shown.length - 1].id).toBe('DRAWN_PULLEY');
    expect(end).toMatch(/3 kg.*2 kg/);
  });

  it('số cuối câu còn đọc dở thì chưa hiện ("5" rồi "50"); ngừng một nhịp thì hiện', () => {
    const {shown} = read('Một vật nặng 5', 100);
    expect(shown.map(names)).not.toContainEqual(['vật nặng 5 kg']);
    const fast = read('Một vật nặng 50 kg đặt trên bàn', 100).shown.map(names);
    expect(fast).toContainEqual(['vật nặng 50 kg']);
  });

  it('bỏ dấu thì giống tên vật nhưng là chữ khác: không bày nhầm', () => {
    const seen = ALL.flatMap(({say}) => liveProblem(say)?.bp.meta?.props as Prop[] ?? []).map((q) => q.name);
    for (const say of ['Một nhóm có tổng cộng 4 bạn đi đến 5 trường', 'Một người chạy từ nhà đến trường']) seen.push(...((liveProblem(say)?.bp.meta?.props as Prop[]) ?? []).map((q) => q.name));
    expect(seen.filter((n) => /^(?:đến|chạy|chuyển|diện tích|ó|hóm)/i.test(n))).toEqual([]);
  });

  it('lời giảng, lời dặn, đề toán: không bày vật nào', () => {
    const talk = ['các em mở sách trang 25 làm bài tập số 3', 'hôm nay cô giao cho lớp hai bài tập về nhà', 'một bạn lên bảng làm bài giúp cô', 'cho cô mượn cái thước dài', 'hai bạn ngồi cuối lớp trật tự', 'em nào cho cô biết nước sôi ở bao nhiêu độ'];
    for (const say of [...NOT_MINE, ...talk]) expect(read(say).shown.filter((q) => q.bp).map((q) => `${q.id}: ${say}`)).toEqual([]);
  });

  it('chưa ra tình huống nào thì vẫn giao cả câu cho đường cũ đọc tiếp', () => {
    const {last, delivered} = read('Cho một cái kính lúp và một ngọn nến đặt trên bàn');
    expect(last.id).toBe(PROPS_ID);
    expect(delivered).toEqual(['Cho một cái kính lúp và một ngọn nến đặt trên bàn']);
  });

  it('nghe thêm số thì sửa ngay trong hình đang mở: chỗ thầy đã chỉnh giữ nguyên', () => {
    const at = (say: string) => ({...liveProblem(say)!.bp, meta: {...liveProblem(say)!.bp.meta, voice: 1}});
    const first = at('Kéo một thùng hàng nặng 10 kg trên sàn nằm ngang bằng một lực 40 N');
    const more = at('Kéo một thùng hàng nặng 10 kg trên sàn nằm ngang bằng một lực 60 N, hệ số ma sát trượt là 0,2');
    expect([first.templateId, more.templateId]).toEqual(['DRAWN_PUSH', 'DRAWN_PUSH']);
    const {rerender} = render(<DrawnEngine blueprint={first as any} />);
    const lab = screen.getByTestId('scene-lab');
    const slider = (k: string) => screen.getByTestId(`scene-param-${k}`) as HTMLInputElement;
    fireEvent.change(slider('m'), {target: {value: '20'}});
    act(() => rerender(<DrawnEngine blueprint={more as any} />));
    expect(screen.getByTestId('scene-lab')).toBe(lab);
    expect(slider('m').value).toBe('20');
    expect(slider('F').value).toBe('60');
  });
});

describe('mô hình từ đề trên màn hình', () => {
  const show = (say: string) => render(<SimulationWidget blueprint={(problemModel(say) ?? liveProblem(say))!.bp as any} />).container.textContent ?? '';
  it('tiêu đề ghi "theo đề bài", không ghi "vừa vẽ"; bàn các vật không lộ mã', () => {
    const w = show('Một vật khối lượng 2 kg trượt trên mặt phẳng nghiêng góc 30 độ, hệ số ma sát 0,2. Tính gia tốc của vật.');
    expect(w).toContain('THEO ĐỀ BÀI');
    expect(w).not.toMatch(/VỪA VẼ/);
    cleanup();
    const bench = show('Cho một thấu kính');
    expect(bench).toContain('CÁC VẬT TRONG ĐỀ');
    expect(bench).not.toContain('DRAWN_PROPS');
  });
  it('phản ứng dựng từ đề: chỉ nói tỏa hay thu nhiệt, không ghi số ΔH', () => {
    const w = show('Đốt cháy hoàn toàn 5,6 gam sắt trong khí clo. Tính khối lượng muối thu được.');
    expect(w).toMatch(/ΔH/);
    expect(w).not.toMatch(/ΔH[^\d]{0,4}≈?\s*[-−]?\d{2,}/);
  });
});
