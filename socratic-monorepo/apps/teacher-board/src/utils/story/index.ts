import type {P, S, SceneData} from '../presets/types';
import {fitControl, type LiveControl, type ModelAct} from '../liveModel';
import {TOAN} from './toan';
import {LY} from './ly';
import {HOA} from './hoa';
import {SINH} from './sinh';
import {MAY} from './may';
import {VE_TAY} from './veTay';

/**
 * KHO LỜI MÔ TẢ VÀ CÂU HỎI GỢI MỞ của từng mô hình trực quan. Dùng chung cho: giọng đọc cho học sinh khiếm thị, khung "Mô tả" / "Câu hỏi",
 * lời dặn AI khi hỏi đáp về mô hình, và bài kiểm tra cuối tiết. Viết dạng văn bản gọn (xem `parseStories`):
 *
 *   # MÃ_MÔ_HÌNH [MÃ_KHÁC …]
 *   T: hình trông thế nào (chỗ nào có gì)
 *   H: điều gì xảy ra, theo thứ tự
 *   V: so với cái quen thuộc sờ được, nghe được, làm được bằng tay
 *   ? câu hỏi | gợi ý (không lộ đáp án) | ý cốt lõi cần nói ra được | việc làm trên hình để thấy đáp án
 *
 * Việc làm trên hình: `khóa=giá trị`, `@bộ phận` (làm nổi), `chạy`, cách nhau bằng dấu chấm phẩy.
 */
export interface Ask {
  q: string;
  hint: string;
  key: string;
  show: ModelAct[];
}
export interface Story {
  see: string;
  happen: string;
  feel: string;
  asks: Ask[];
}

export const parseActs = (s: string): ModelAct[] =>
  s.split(';').map((x) => x.trim()).filter(Boolean).map((x): ModelAct => {
    if (x === 'chạy') return {do: 'run', on: true};
    if (x.startsWith('@')) return {do: 'mark', part: x.slice(1)};
    const i = x.indexOf('=');
    const v = x.slice(i + 1).trim();
    return {do: 'set', key: x.slice(0, i).trim(), value: v !== '' && Number.isFinite(Number(v)) ? Number(v) : v};
  });

export function parseStories(text: string): Record<string, Story> {
  const out: Record<string, Story> = {};
  for (const block of text.split(/^# /m).slice(1)) {
    const [head, ...lines] = block.split('\n').map((l) => l.trim());
    const pick = (k: string) => lines.find((l) => l.startsWith(`${k}: `))?.slice(3) ?? '';
    const st: Story = {
      see: pick('T'), happen: pick('H'), feel: pick('V'),
      asks: lines.filter((l) => l.startsWith('? ')).map((l) => {
        const [q, hint = '', key = '', act = ''] = l.slice(2).split(' | ').map((x) => x.trim());
        return {q, hint, key, show: parseActs(act)};
      }),
    };
    for (const id of head.split(/\s+/)) out[id] = st;
  }
  return out;
}

export const STORIES: Record<string, Story> = Object.assign({}, ...[TOAN, LY, HOA, SINH, MAY, VE_TAY].map(parseStories));
/** Bộ dựng riêng đăng ký lời mô tả bằng mã ENGINE_…, còn bảng ghi lại mã mẫu đã mở: nối hai mã với nhau. */
const ENGINE_OF: Record<string, string> = Object.fromEntries(`
PHYS_GAS_STATE_PV GAS; PHYS_DOUBLE_PENDULUM DOUBLE_PENDULUM; PHYS_CORIOLIS_FORCE CORIOLIS; PHYS_FRAUNHOFER_DIFF FRAUNHOFER
CHEM_MOLECULE_3D VSEPR; CHEM_LE_CHATELIER_GAS LE_CHATELIER; CHEM_GALVANIC_DANIELL DANIELL; CHEM_CFT_COMPLEX_3D CFT; CHEM_CRYSTAL_LATTICE LATTICE
CHEM_ORGANIC_SKELETAL CYCLOHEXANE; CHEM_EQUILIBRIUM_TITRATION CHEM_TITR; CHEM_REACTION_LAB CHEM_REACT; CHEM_MOLECULE_2D3D CHEM_MOL
MATH_GRAPH GRAPH; MATH_FUNC_2D RIEMANN; MATH_TRIG_WAVE MATHPLOT; GEO_SOLID GEOMETRY; MATH_LINEAR_PROGRAMMING LP; MATH_COBWEB_CHAOS COBWEB
MATH_STAT_BOXPLOT BOXPLOT; MATH_VARIATION_TABLE VARIATION; MATH_3D_OXYZ OXYZ; MATH_INTEGRAL_3D_REVOLVE REVOLUTION; MATH_DYNAMIC_GEOMETRY DYNGEO
BIO_STOMATA_GAS STOMATA; BIO_OSMOSIS_CELL OSMOSIS; BIO_OPERON_LAC LAC; BIO_PUNNETT_SQUARE PUNNETT; BIO_HARDY_WEINBERG HARDY_WEINBERG
BIO_LOTKA_VOLTERRA LOTKA; BIO_CELL_RESPIRATION ETC; BIO_CELL_SIGNALING SIGNAL; BIO_DNA_HELIX BIO_DNA; BIO_PHOTOSYNTHESIS BIO_LEAF; BIO_HEART_CYCLE BIO_HEART`
  .split(/[;\n]/).map((x) => x.trim().split(' ')).filter((x) => x[1]).map(([id, engine]) => [id, `ENGINE_${engine}`]));
/** tra theo mã mẫu trên bảng hoặc mã của bộ dựng riêng */
export const byModel = <T,>(o: Record<string, T>, id: string): T | null => {
  const has = (k: string) => Object.prototype.hasOwnProperty.call(o, k);
  const via = Object.prototype.hasOwnProperty.call(ENGINE_OF, id) ? ENGINE_OF[id] : '';
  return has(id) ? o[id] : has(via) ? o[via] : null;
};
export const storyOf = (id: string): Story | null => byModel(STORIES, id);

// ------------------------------------------------------------------ câu "nếu tăng … thì …" tính thẳng từ mô hình, không viết tay
const nums = (v: string) => [...v.matchAll(/[−-]?\d[\d.]*(?:,\d+)?/g)].map((m) => Number(m[0].replace('−', '-').replace(/\./g, '').replace(',', '.')));
/** nhãn, giá trị ghép "A · B" tách thành từng đại lượng */
const split = ([l, v]: [string, string]): [string, string][] => {
  const [a, b] = [l.split(' · '), v.split(' · ')];
  return a.length > 1 && a.length === b.length ? a.map((x, i) => [x, b[i]]) : [[l, v]];
};
const shape = (q: number[]): string => {
  const eps = Math.max(...q.map(Math.abs)) * 1e-3;
  const d = q.slice(1).map((v, i) => (Math.abs(v - q[i]) <= eps ? 0 : Math.sign(v - q[i])));
  const up = d.includes(1);
  const down = d.includes(-1);
  if (!up && !down) return 'không đổi';
  if (up && down) return d.find((x) => x) === 1 ? 'tăng rồi giảm' : 'giảm rồi tăng';
  return up ? 'tăng' : 'giảm';
};
const lower = (s: string) => (/^[A-ZĐÀ-Ỹ][a-zà-ỹđ]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s);
export interface EffectRow {
  label: string;
  /** cách đổi ("tăng", "giảm", "không đổi", "tăng rồi giảm"…) → các số đo đổi như thế */
  say: Map<string, string[]>;
}
/** Kéo từng thanh trượt từ nhỏ tới lớn thì từng số đo đi thế nào. `read(p)` trả các số đo ở bộ tham số `p`. */
export function effectRows(controls: LiveControl[], p: P, read: (p: P) => [string, string][]): EffectRow[] {
  const out: EffectRow[] = [];
  for (const c of controls) {
    if (c.kind !== 'number') continue;
    const rows = Array.from({length: 7}, (_, i) => read({...p, [c.key]: Number(fitControl(c, c.min! + ((c.max! - c.min!) * i) / 6))}).flatMap(split));
    const say = new Map<string, string[]>();
    rows[0].forEach(([label], k) => {
      const vals = rows.map((r) => r[k]?.[1] ?? '');
      const q = vals.map(nums);
      if (rows.some((r) => r[k]?.[0] !== label)) return;
      const how = q.every((x) => x.length === 1) ? shape(q.map((x) => x[0])) : vals.every((v) => v === vals[0]) ? 'không đổi' : vals.some((v, i) => i && v !== vals[0]) && q.every((x) => !x.length) ? `đổi từ “${vals[0]}” sang “${vals[6]}”` : '';
      if (how && !(how.startsWith('đổi') && vals[0] === vals[6])) say.set(how, [...(say.get(how) ?? []), lower(label.replace(/\s*[=≈].*$/, '').trim())]);
    });
    out.push({label: lower(c.label), say});
  }
  return out;
}
/** Mỗi thanh trượt một câu "tăng … thì …" */
export function effects(controls: LiveControl[], p: P, read: (p: P) => [string, string][]): string[] {
  return effectRows(controls, p, read).flatMap(({label, say}) => {
    const order = ['tăng', 'giảm', 'tăng rồi giảm', 'giảm rồi tăng'];
    const parts = [...order.filter((h) => say.has(h)), ...[...say.keys()].filter((h) => h.startsWith('đổi'))].map((h) => `${say.get(h)!.join(', ')} ${h}`);
    return parts.length ? [`Tăng ${label} thì ${parts.join('; ')}${say.has('không đổi') ? `; còn ${say.get('không đổi')!.join(', ')} không đổi` : ''}.`] : [];
  });
}
/** Bản cho cảnh SCENE_LAB: bỏ số đo đổi theo thời gian (đang chạy thì không so được). */
export const sceneEffects = (d: SceneData, controls: LiveControl[], p: P, s: S): string[] => effects(controls, p, stillReads(d, p, s));
/** số đo không phụ thuộc thời gian của một cảnh */
export function stillReads(d: SceneData, p: P, s: S): (q: P) => [string, string][] {
  const T = d.time?.max ?? 0;
  const still = (d.readouts ?? []).filter((r) => (!r.when || r.when[1].includes(s[r.when[0]])) && [0.31, 0.77].every((f) => r.value(p, f * T, s) === r.value(p, 0, s)));
  return (q) => still.map((r) => [r.label, r.value(q, 0, s)]);
}
