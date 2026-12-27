/** Mô hình dựng từ đề chỉ giúp hiểu hiện tượng: số tính ra phải che, số đề cho phải còn. */
import {describe, expect, it} from 'vitest';
import {initialP, initialS} from '../engines/families/Controls';
import {circuitScene} from '../utils/circuit/scene';
import type {Circuit} from '../utils/circuit/netlist';
import {drawnScene} from '../utils/drawn';
import type {Fig} from '../utils/drawn/mech';
import {PRESETS, withNumbers} from '../utils/presets';
import type {SceneData} from '../utils/presets/types';
import {problemModel} from '../utils/problem';
import {CALC, veiledKey, veilScene, veilSpoken, veilText, type Given} from '../utils/problem/veil';
import * as A from './problems.fixture';
import * as B from './problemsReal.fixture';

const says = (o: unknown): string[] => (typeof o === 'object' && o ? [...('say' in o && typeof o.say === 'string' ? [o.say] : []), ...Object.values(o).flatMap(says)] : []);
const ALL = [...new Set([...says({...A}), ...says({...B})])];
const open = (say: string) => {
  const m = problemModel(say)!;
  const meta = m.bp.meta as {given?: Given[]; set?: Record<string, number | string>; drawn?: Fig; circuit?: Circuit};
  const full = (meta.drawn ? drawnScene(meta.drawn) : meta.circuit ? circuitScene(meta.circuit) : PRESETS[m.bp.templateId!] && withNumbers(PRESETS[m.bp.templateId!].data, meta.set ?? {})) as SceneData;
  const veil = {given: meta.given ?? [], set: meta.set && Object.keys(meta.set)};
  return {m, full, veil, d: 'draw' in (full ?? {}) ? (meta.given ? veilScene(full, veil) : full) : null};
};
const words = (d: SceneData, p = initialP(d), label = true) => {
  const s = initialS(d);
  const t = (d.time?.max ?? 0) / 2;
  return [...d.draw(p, t, s).flatMap((h) => (h.t === 'text' ? [h.s] : [])), ...(d.readouts ?? []).map((r) => `${label ? `${r.label}: ` : ''}${r.value(p, t, s)}`), d.tell?.(p, t, s) ?? ''].join(' | ');
};

describe('che đáp số ở mô hình dựng từ đề', () => {
  it('mọi đề mẫu đều dựng được, và không số có đơn vị nào hiện ra mà đề không cho', () => {
    const bad: string[] = [];
    for (const say of ALL) {
      expect(problemModel(say), say).not.toBeNull();
      const {d, veil, m} = open(say);
      if (!m.bp.meta!.given) continue; // hình ví dụ khác với thứ đề hỏi: không có đáp số để lộ
      // che lần nữa mà chữ còn đổi tức là lần đầu bỏ sót
      if (d) for (const w of words(d, initialP(d), false).split(' | ')) if (veilText(w, veil.given) !== w) bad.push(`${say.slice(0, 40)} → ${w}`);
    }
    expect(bad).toEqual([]);
  });

  it.each([
    ['Một vật khối lượng 2 kg trượt không vận tốc đầu trên mặt phẳng nghiêng góc 30 độ so với phương ngang, hệ số ma sát trượt là 0,2. Lấy g = 10 m/s². Tính gia tốc của vật.', ['2 kg', '30°'], /3,27|17,32|3,46/],
    ['Hai điện trở R1 = 10 ôm và R2 = 15 ôm mắc nối tiếp vào nguồn 9 V. Tính hiệu điện thế giữa hai đầu mỗi điện trở.', ['10 Ω', '15 Ω', '9 V'], /0,36|3,6|5,4|25 Ω/],
    ['Ô tô nặng 5 tấn chạy 4 m/s va vào xe máy 250 kg đang đứng yên, sau đó hai xe dính vào nhau. Hỏi vận tốc sau va chạm.', ['250 kg'], /3,81|38\.095/],
    ['Thả một hòn đá rơi tự do từ miệng giếng, sau 2 s thì hòn đá chạm đáy. Lấy g = 10 m/s². Tính độ sâu của giếng.', [], /(?<!\d)(?:20|18)(?!\d)/],
    ['Cho lai cây đậu hạt vàng trơn dị hợp hai cặp gene AaBb với nhau. Xác định tỉ lệ kiểu hình ở đời con.', ['AaBb'], /9 : 3 : 3 : 1/],
    ['Một khối gỗ thể tích 200 cm³ có khối lượng riêng 600 kg/m³ được thả vào nước có khối lượng riêng 1000 kg/m³. Tính phần thể tích gỗ chìm trong nước.', ['Vật nổi'], /60 ?%|6 phần 10|120 cm/],
  ])('%s', (say, keep, leak) => {
    const {d} = open(say);
    const w = words(d!);
    for (const k of keep) expect(w).toContain(k);
    expect(w).not.toMatch(leak);
    expect(w).toContain('?');
  });

  it('đề hỏi X là nguyên tố nào: bày một nguyên tử khác làm ví dụ, nói rõ là ví dụ, không lộ X', () => {
    const {d, m} = open('Nguyên tử của nguyên tố X có tổng số hạt proton, neutron, electron là 34, trong đó số hạt mang điện nhiều hơn số hạt không mang điện là 10. Xác định X.');
    expect(m.bp.meta!.told).toMatch(/ví dụ/);
    expect(words(d!)).toContain('carbon');
    expect(words(d!)).not.toMatch(/sodium|\+11/);
  });

  it('đề hỏi kiểu gene của bố mẹ: thẻ đặt sẵn không phải đáp án, học sinh tự đổi tới khi có đứa con như đề', () => {
    for (const [say, start, answer] of [
      ['Bố nhóm máu A, mẹ nhóm máu B sinh con nhóm máu O. Xác định kiểu gene của bố mẹ.', ['QQ', 'PP'], 'Iᴬi'],
      ['Bệnh mù màu do gene lặn trên nhiễm sắc thể X. Bố mẹ đều nhìn màu bình thường, sinh con trai bị mù màu. Tìm kiểu gene của bố mẹ.', ['MM', 'MY'], 'XᴬXᵃ'],
    ] as const) {
      const {d, m} = open(say);
      const pick = (m.bp.meta!.drawn as {pick: Record<string, string>}).pick;
      expect([pick.p1, pick.p2]).toEqual(start);
      expect(words(d!)).not.toContain(answer);
      expect(m.bp.meta!.told).toContain('một cách thử');
    }
  });

  it('thầy kéo thanh trượt: số trên thanh hiện, số tính ra vẫn che; mô hình mở bằng tên thì không che', () => {
    const {full, veil, d} = open('Một lò xo treo thẳng đứng có độ cứng 100 N/m. Phải treo một vật có khối lượng bao nhiêu để lò xo dãn ra 5 cm?');
    const m = full.sliders!.find((q) => q.key === 'm')!;
    const p = initialP(full);
    expect(veiledKey(veil, m, p)).toBe(true);
    expect(veiledKey(veil, m, {...p, m: 2})).toBe(false);
    expect(words(d!, {...p, m: 2})).toContain('2 kg');
    expect(veiledKey(null, m, p)).toBe(false);
  });

  it('công thức, tên lớp và lời đọc', () => {
    const g: Given[] = [['length', 1.2], ['=', 80]];
    expect(veilText('T = 2π√(l/g), λ = 2L/n, f = 1/T, Cu²⁺ + 2e → Cu', g)).toBe('T = 2π√(l/g), λ = 2L/n, f = 1/T, Cu²⁺ + 2e → Cu');
    expect(veilText('Eₐ = 80, ΔH = 35', g)).toBe('Eₐ = 80, ΔH = ?');
    expect(veilText('300 N·m', [['force', 300]], true)).toBe('? N·m');
    // số tính ra trùng giá trị với số đề cho: vẫn che
    expect(veilText(`f = 20%, aabb: ${CALC}20%`, [['percent', 20]]).replace(CALC, '')).toMatch(/aabb: \?%/);
    expect(veilSpoken('Đời con: 2 hoa hồng : 1 hoa trắng : 1 hoa đỏ.', [])).not.toMatch(/\d/);
    expect(veilSpoken('Bè nổi, tay kéo gấp khoảng 1,4 lần, đi 1,2 m trong 3 s.', g)).toBe('Bè nổi, tay kéo gấp mấy lần, đi 1,2 m trong bao nhiêu s.');
  });
});
