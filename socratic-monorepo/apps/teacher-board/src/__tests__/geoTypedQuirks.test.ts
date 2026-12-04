import {expect, it} from 'vitest';
import {splitParts} from '../utils/geometryProblem';
import {commasToClauses} from '../utils/geoSymbols';
import {draw, shownNames} from './geoSymbolChecks';

const pts = (t: string) => {
  const s = draw(t);
  return s ? shownNames(s).join('') : 'NULL';
};

it('nhãn câu a) b) chỉ nhận ở ngoài ngoặc: "(m khac a va b)", "(O; 2)" không cắt đề', () => {
  expect(splitParts('cho tam giac abc (b nam giua m va c). goi i la trung diem bc').map((p) => p.label)).toEqual(['Đề']);
  expect(splitParts('Cho đường tròn (O; 2). Lấy điểm A thuộc (O)').map((p) => p.label)).toEqual(['Đề']);
  expect(splitParts('Cho tam giác ABC. a) Tính BC. b) Chứng minh').map((p) => p.label)).toEqual(['Đề', 'a)', 'b)']);
});

it('dấu phẩy: danh sách "M, N lần lượt" giữ nguyên, mệnh đề mới "đường chéo / qua" tách ra, ngữ cảnh "qua D kẻ …, kẻ …" dùng chung', () => {
  expect(commasToClauses('hình chữ nhật ABCD, kẻ BH vuông góc AC tại H, M, N lần lượt : tđ AH và CD.')).toContain('M, N lần lượt');
  expect(commasToClauses('M, N lần lượt là trung điểm AB và CD, đường chéo BD cắt AN, CM lần lượt tại E và F')).toContain('CD; đường chéo');
  expect(commasToClauses('phân giác AD, qua D kẻ đường thẳng song song với AB cắt AC tại E, kẻ đường thẳng song song với AC')).toContain('tại E, kẻ');
  expect(commasToClauses('trên nửa đường tròn (O; R) đường kính BC , lấy điểm A')).toContain('BC , lấy');
});

it('đề gõ không dấu: tia ax/by, "co dinh", "diem thu hai", "dk", "tt" khi có đường tròn', () => {
  expect(pts('cho nua duong tron tam o duong kinh ab. ke cac tiep tuyen ax, by voi nua duong tron. lay diem m thuoc nua duong tron (m khac a va b). tiep tuyen tai m cat ax, by lan luot tai c va d.')).toBe('ABCDMO');
  expect(pts('nua dtr tam o dk ab, ke cac tt ax, by voi nua dtr, lay diem m ∈ nua dtr, tiep tuyen tai m cat ax, by lan luot tai c va d.')).toBe('ABCDMO');
  expect(pts('dtr (o; r) co dk ab, diem c ∈ dtr (c khac a, b), h la hinh chieu cua c tren ab, e, f lan luot la hinh chieu cua h tren ca, cb.')).toBe('ABCEFHO');
  expect(pts('cho duong tron (o; r), duong kinh ab, day cd vuong goc ab tai h. duong thang ch cat duong tron tai diem thu hai e')).toContain('E');
});

it('"kẻ bán kính OA" vẽ đoạn OA', () => {
  const s = draw('Cho đường tròn (O; 2). Lấy điểm A thuộc (O), kẻ bán kính OA');
  expect(s?.aux.some(([a, b]) => [a, b].sort().join('') === 'AO')).toBe(true);
});

it('ghi chú điểm trên cung không lặp tên ("M thuộc M thuộc nửa đường tròn")', () => {
  for (const t of ['Cho nửa đường tròn tâm O đường kính AB, lấy điểm M thuộc nửa đường tròn', 'Cho đường tròn (O) dây AB, M là điểm bất kì trên cung nhỏ AB']) {
    const notes = draw(t)!.notes.join(' | ');
    expect(notes).toMatch(/M thuộc (?:nửa đường tròn|cung nhỏ AB)/);
    expect(notes).not.toMatch(/M thuộc M/);
  }
});
