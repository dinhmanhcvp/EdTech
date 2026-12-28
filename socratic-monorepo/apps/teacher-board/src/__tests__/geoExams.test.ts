/**
 * Đọc cả đề hình (dài, khó, trắc nghiệm lẫn tự luận) như máy nghe trả về rồi đo hình bằng tọa độ: trung điểm, chân đường vuông góc,
 * giao điểm, góc, tỉ lệ. Mỗi bộ đề có tọa độ kiểm riêng ở `geoFacts`. Không dựng được thì phải báo, không được vẽ sai mà im lặng.
 */
import {describe, expect, it} from 'vitest';
import {geoSpeech} from '../utils/voice/geoSpeech';
import {fixHeard} from '../utils/voice/heardFix';
import {FRESH} from './geoExamsFresh.fixture';
import {FRESH2} from './geoExamsFresh2.fixture';
import {FRESH3} from './geoExamsFresh3.fixture';
import {FRESH4} from './geoExamsFresh4.fixture';
import {PLANE} from './geoExamsPlane.fixture';
import {SOLID} from './geoExamsSolid.fixture';
import {unmetFacts} from './geoFacts';

const SETS: Record<string, Record<string, {say: string; facts: string[]}>> = {'đề không gian': SOLID, 'đề phẳng': PLANE, 'đề lạ 1': FRESH, 'đề lạ 2': FRESH2, 'đề lạ 3': FRESH3, 'đề lạ 4': FRESH4};
/** đề chưa dựng đủ: vẫn phải nói ra chỗ thiếu */
const OPEN = new Set(['y14']); // hai điểm trên hai đáy hình trụ

for (const [name, set] of Object.entries(SETS))
  describe(name, () => {
    it.each(Object.keys(set))('%s', (k) => {
      const h = geoSpeech(fixHeard(set[k].say), null);
      // thiết diện là câu hỏi: không vẽ hộ
      const unmet = h ? unmetFacts(h.scene, set[k].facts.filter((f) => !f.startsWith('sec'))) : ['không vẽ'];
      if (OPEN.has(k)) expect(h?.missed.length).toBeGreaterThan(0);
      else expect(unmet, h?.missed.join(' · ')).toEqual([]);
    });
  });

describe('nói dần', () => {
  // máy nghe hay viết "đường cao ah", "bằng 2ha", "gọi m là"
  it.each([
    ['tên hai chữ', (t: string) => t.replace(/(?<![\p{L}'.])[A-Z]{2}(?![\p{L}'.])/gu, (w) => w.toLowerCase())],
    ['tên một chữ', (t: string) => t.replace(/(?<=(?:là|tại|điểm|gọi) )[B-Z](?![\p{L}'.]| [A-Z\d])/gu, (w) => w.toLowerCase())],
  ])('%s viết thường thì hình vẫn đúng', (_, low) => {
    const bad: string[] = [];
    for (const set of Object.values(SETS))
      for (const [k, {say, facts}] of Object.entries(set)) {
        const h = OPEN.has(k) ? null : geoSpeech(fixHeard(low(say)), null);
        if (!OPEN.has(k) && (!h || unmetFacts(h.scene, facts.filter((f) => !f.startsWith('sec'))).length)) bad.push(k);
      }
    expect(bad).toEqual([]);
  }, 60000);

  it('đọc hết đề rồi ra lệnh liền một hơi: lệnh nào cũng chạy trên hình của đề', () => {
    const de = 'cho hình chóp S.ABCD có đáy ABCD là hình vuông cạnh a SA vuông góc với đáy và góc giữa SC và đáy bằng 45 độ gọi M là trung điểm của SB a chứng minh BC vuông góc với AM';
    const say = (t: string) => geoSpeech(`${de} ${t}`, null)!;
    const names = ['A', 'B', 'C', 'D', 'M', 'S'];
    expect(say('xoay hình sang trái').act?.do).toBe('turn');
    expect(say('phóng to hình').act?.do).toBe('zoom');
    expect(say('tô tam giác SBC').done.at(-1)).toMatch(/SBC/);
    // chiều cao do đề cho: nói rõ lí do chứ không làm sai đề
    for (const t of ['nâng đỉnh S lên', 'kéo điểm S lên cao']) expect(say(t).missed.at(-1)).toMatch(/đề quy định/);
    expect(say('đo góc SBA').tells.at(-1)).toMatch(/54,7/);
    expect(say('xóa điểm M').scene.pts.M).toBeUndefined();
    expect(say('nối M với D').done.at(-1)).toBe('Đã nối MD');
    for (const t of ['xoay hình sang trái', 'nâng đỉnh S lên']) expect(Object.keys(say(t).scene.pts).sort()).toEqual(names);
  });

  it('góc xOy: tia Ox, Oy, Oz dùng được như mọi đường; nói tiếp ở lần sau vẫn được', () => {
    const h = geoSpeech('cho góc xoy bằng 60 độ tia phân giác oz lấy điểm M trên oz kẻ MH vuông góc với ox tại H', null)!;
    const {M, H} = h.scene.pts;
    expect(Math.hypot(M[0] - H[0], M[1] - H[1]) / Math.hypot(...M)).toBeCloseTo(0.5, 6);
    expect(h.scene.merged).toMatchObject({'#X': ['x'], '#Y': ['y'], '#Z': ['z']});
    const g = geoSpeech('kẻ MK vuông góc với Oy tại K', h.scene)!;
    expect([g.missed, g.done]).toEqual([[], ['MK vuông góc với Oy']]);
    expect(Math.hypot(...g.scene.pts.K)).toBeCloseTo(Math.hypot(...H), 6);
  });

  it('điều phải chứng minh, phải tìm thì không vẽ hộ', () => {
    const h = geoSpeech('cho hình chóp S.ABCD có đáy là hình bình hành gọi M là trung điểm của SC a chứng minh N là trung điểm của SD b tìm giao điểm I của AM với mặt phẳng SBD', null)!;
    expect(Object.keys(h.scene.pts).sort()).toEqual(['A', 'B', 'C', 'D', 'M', 'S']);
  });
});
