import {describe, expect, it} from 'vitest';
import {renderScene, type GeoScene} from '../utils/geometryProblem';
import {draw, dragged} from './geoSymbolChecks';

/** Tên đỉnh nằm tại một điểm trên bảng (để đọc kí hiệu đặt ở đâu). */
const at = (s: GeoScene) => {
  const f = renderScene(s);
  const name = (p: {x: number; y: number}) => f.labels[f.verts.findIndex((v) => Math.hypot(v.x - p.x, v.y - p.y) < 1)] ?? '?';
  return {rights: f.decor!.rights.map((r) => name(r.at)).sort(), ticks: f.decor!.ticks.map((t) => t.n).sort(), arcs: f.decor!.arcs.map((a) => `${name(a.at)}${a.n}`)};
};

describe('kí hiệu tự động trên hình dựng từ đề', () => {
  it('tam giác cân, đường cao: góc vuông ở H, vạch AB = AC và HB = HC', () => {
    const m = at(draw('ΔABC cân tại A, AH ⊥ BC')!);
    expect(m.rights).toEqual(['H']);
    expect(m.ticks).toEqual([1, 1, 2, 2]);
  });

  it('tam giác vuông + đường cao + trung điểm: góc vuông ở A và H; MB = MC', () => {
    const m = at(draw('ΔABC vuông tại A, AH ⊥ BC, M: tđ BC')!);
    expect(m.rights).toEqual(['A', 'H']);
    expect(m.ticks).toEqual([1, 1]);
  });

  it('hình vuông: bốn góc + hai đường chéo; bốn cạnh một nhóm, bốn nửa đường chéo một nhóm', () => {
    const m = at(draw('hv ABCD, AC ∩ BD = O')!);
    expect(m.rights).toEqual(['A', 'B', 'C', 'D', 'O']);
    expect(m.ticks).toEqual([1, 1, 1, 1, 2, 2, 2, 2]);
  });

  it('phân giác trong: hai cung bằng nhau ở đỉnh', () => {
    expect(at(draw('ΔABC, AD: pg trong (D ∈ BC)')!).arcs).toEqual(['A1', 'A1']);
  });

  it('hai tiếp tuyến từ một điểm: MA = MB', () => {
    expect(at(draw('(O; R), M ngoài (O), tt MA, MB')!).ticks).toEqual([1, 1]);
  });

  it('đẳng thức trong giả thiết được đánh dấu, điều cần chứng minh thì không', () => {
    expect(at(draw('ΔABC, D ∈ AB: AD = AC')!).ticks).toEqual([1, 1]);
    expect(at(draw('ΔABC, M: tđ BC, AH ⊥ BC. Chứng minh AB = AC')!).ticks).toEqual([1, 1]);
  });

  it('không gian: SA ⊥ đáy (đường duy nhất vuông góc đáy) có ô vuông; lập phương không đánh dấu tràn lan', () => {
    expect(at(draw('S.ABCD, ABCD: hv, SA ⊥ (ABCD)')!).rights).toEqual(['A']);
    expect(at(draw("lập phương ABCD.A'B'C'D'")!).rights).toEqual([]);
  });

  it('kéo điểm: kí hiệu đi theo (vẫn đúng chỗ vuông góc)', () => {
    const s = draw('ΔABC, AH ⊥ BC, BK ⊥ AC')!;
    for (const {t} of dragged(s)) expect(at(t).rights).toEqual(['H', 'K']);
  });
});
