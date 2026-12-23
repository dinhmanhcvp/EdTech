import {gauss, seeded} from '../../presets/sceneKit';
import type {P, S} from '../../presets/types';
import type {Col, PhysAction, PhysCtx, PhysExperiment, PhysState, Result, Row} from './types';

export const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN);
/** Sai số tuyệt đối trung bình ΔA = trung bình |Aᵢ − Ā| (cách SGK). */
export const meanAbsDev = (xs: number[]) => {
  const m = mean(xs);
  return mean(xs.map((x) => Math.abs(x - m)));
};
export const sd = (xs: number[]) => {
  const m = mean(xs);
  return xs.length > 1 ? Math.sqrt(xs.reduce((a, x) => a + (x - m) ** 2, 0) / (xs.length - 1)) : 0;
};
/** Làm tròn theo độ chia nhỏ nhất của dụng cụ. */
export const roundTo = (v: number, res: number) => Math.round(v / res) * res;
export const noisy = (v: number, sigma: number, res: number, rng: () => number) => roundTo(v + sigma * gauss(rng), res);

/** Hồi quy tuyến tính y = a·x + b (bình phương tối thiểu). */
export function linearFit(xs: number[], ys: number[]): {slope: number; intercept: number; r2: number} {
  const n = xs.length;
  if (n < 2) return {slope: NaN, intercept: NaN, r2: NaN};
  const mx = mean(xs);
  const my = mean(ys);
  let sxx = 0;
  let sxy = 0;
  let syy = 0;
  for (let i = 0; i < n; i++) {
    sxx += (xs[i] - mx) ** 2;
    sxy += (xs[i] - mx) * (ys[i] - my);
    syy += (ys[i] - my) ** 2;
  }
  // mọi điểm cùng một hoành độ hoặc cùng một tung độ (chỉ đo ở MỘT điều kiện): chưa có đường thẳng nào để khớp
  if (sxx === 0 || syy === 0) return {slope: NaN, intercept: NaN, r2: NaN};
  const slope = sxy / sxx;
  return {slope, intercept: my - slope * mx, r2: syy === 0 ? 1 : (sxy * sxy) / (sxx * syy)};
}

/** cột ghi lựa chọn (mã 1, 2, 3… theo thứ tự phương án): bảng hiện tên phương án, không hiện mã */
export const named = (key: string, label: string, opts: readonly (readonly [string, string])[]): Col => ({key, label, labels: Object.fromEntries(opts.map((o, i) => [i + 1, o[1]]))});

/** một ô của bảng số liệu: cột mã hóa thì ghi tên, cột số thì ghi số */
/** làm tròn kiểu Việt Nam; số âm rất nhỏ làm tròn thành 0 thì không ghi "-0" */
export const viFix = (v: number, d: number): string => v.toLocaleString('vi-VN', {maximumFractionDigits: d}).replace(/^-(?=[0,]+$)/, '');
export const cellText = (c: Col, v: number) => (c.labels && (v in c.labels || c.digits === undefined) ? c.labels[v] ?? '—' : Number.isFinite(v) ? viFix(v, c.digits ?? 2) : '—');

/** khoá ẩn trong mỗi dòng: điều kiện của loạt đo (thứ tự phương án, hoặc giá trị thanh trượt) */
export const SERIES = '_s';
const seriesNow = (e: PhysExperiment, p: P, s: S): number => {
  const c = e.choices?.find((q) => q.key === e.series);
  return c ? c.options.findIndex((o) => o[0] === s[c.key]) : p[e.series!];
};
/** các dòng thuộc loạt đo của điều kiện đang chọn (bài không khai `series`: mọi dòng) */
export const seriesRows = (e: PhysExperiment, st: PhysState): Row[] => (e.series ? st.rows.filter((r) => r[SERIES] === seriesNow(e, st.p, st.s)) : st.rows);
/** cột của bảng số liệu: loạt đo theo một lựa chọn chưa có cột riêng thì thêm cột ghi tên lựa chọn đó */
export const tableCols = (e: PhysExperiment): Col[] => {
  const c = e.choices?.find((q) => q.key === e.series);
  return c && !e.columns.some((k) => k.key === c.key) ? [{key: SERIES, label: c.label, labels: Object.fromEntries(c.options.map((o, i) => [i, o[1]]))}, ...e.columns] : e.columns;
};

export const initialPhys = (e: PhysExperiment, seed = 0): PhysState => ({
  p: Object.fromEntries(e.sliders.map((q) => [q.key, q.value])),
  s: Object.fromEntries((e.choices ?? []).map((c) => [c.key, c.value])),
  rows: [],
  count: 0,
  seed,
});

export function physReducer(e: PhysExperiment, st: PhysState, a: PhysAction): PhysState {
  switch (a.type) {
    case 'set':
      return {...st, p: {...st.p, [a.key]: a.value}};
    case 'choose':
      return {...st, s: {...st.s, [a.key]: a.value}};
    case 'measure': {
      if (e.columns.length === 0 || st.rows.length >= 40 || e.block?.(st.p, st.s)) return st;
      const rng = seeded(1000 + (st.seed ?? 0) + st.count * 7919);
      const row = e.measure(st.p, st.s, rng, st.count);
      return {...st, rows: [...st.rows, e.series ? {...row, [SERIES]: seriesNow(e, st.p, st.s)} : row], count: st.count + 1};
    }
    case 'delete':
      return {...st, rows: st.rows.filter((_, i) => i !== a.i)};
    case 'clear':
      return {...st, rows: []};
  }
}

export const runPhys = (e: PhysExperiment, script: PhysAction[]): PhysState => script.reduce((s, a) => physReducer(e, s, a), initialPhys(e));

export function physCtx(e: PhysExperiment, st: PhysState): PhysCtx {
  const rows = seriesRows(e, st);
  const res = e.results(rows, st.p, st.s);
  return {
    rows,
    p: st.p,
    s: st.s,
    results: Object.fromEntries(res.map((r: Result) => [r.key, r.value])),
    distinct: (key: string) => new Set(rows.map((r) => r[key])).size,
  };
}
export const physStepsDone = (e: PhysExperiment, st: PhysState): boolean[] => {
  const c = physCtx(e, st);
  return e.steps.map((s) => {
    try {
      return s.done(c);
    } catch {
      return false;
    }
  });
};
/** nhận xét kết quả: còn bước chưa làm (hoặc chưa đủ số liệu để tính) thì chưa kết luận, nói rõ còn thiếu gì */
export function physVerdict(e: PhysExperiment, st: PhysState): {ok: boolean; text: string} {
  const done = physStepsDone(e, st);
  const miss = e.steps.filter((_, i) => !done[i]).map((s) => s.text);
  if (miss.length) return {ok: false, text: `Chưa đủ căn cứ để kết luận, còn thiếu: ${miss.join('; ')}.`};
  return e.verdict(physCtx(e, st));
}
/** thứ tự hiện các phương án của một câu hỏi: trộn cố định theo câu chữ (đáp án đúng không luôn ở vị trí đầu, mở lại vẫn như cũ) */
export function optionOrder(q: {q: string; options: string[]}): number[] {
  let h = 7;
  for (const c of q.q) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const rng = seeded(h);
  const o = q.options.map((_, i) => i);
  for (let i = o.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [o[i], o[j]] = [o[j], o[i]];
  }
  return o;
}
export type {P, S, Row};
