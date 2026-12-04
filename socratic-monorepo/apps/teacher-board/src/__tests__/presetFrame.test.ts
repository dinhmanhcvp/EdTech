import {describe, it, expect} from 'vitest';
import {PRESETS} from '../utils/presets';
import {initialP, initialS} from '../engines/families/Controls';
import type {SceneData, Shape} from '../utils/presets/types';

/**
 * Rà mọi `draw` của SCENE_LAB Sinh / Hóa / Toán (và Lí): ở giá trị đầu, min, max của từng thanh trượt (cả hai đầu cùng lúc), mọi lựa chọn,
 * mọi công tắc và vài thời điểm — không có số hỏng (NaN, Infinity) và vật rời (hình tròn, khối, chữ) không chạy ra ngoài khung quá 6 % mỗi phía.
 */
const SCENES = Object.entries(PRESETS).filter(([, s]) => s.family === 'SCENE_LAB') as [string, {data: SceneData}][];

function points(sh: Shape): number[][] {
  switch (sh.t) {
    case 'line':
      return [[sh.x1, sh.y1], [sh.x2, sh.y2]];
    case 'circle':
      return [[sh.cx - sh.r, sh.cy - sh.r], [sh.cx + sh.r, sh.cy + sh.r]];
    case 'rect':
      return [[sh.x, sh.y], [sh.x + sh.w, sh.y + sh.h]];
    case 'poly':
      return sh.pts;
    case 'text':
      return [[sh.x, sh.y]];
    default:
      return [];
  }
}

function variants(d: SceneData) {
  const p0 = initialP(d);
  const s0 = initialS(d);
  const out: {p: Record<string, number>; s: Record<string, string>; why: string}[] = [{p: p0, s: s0, why: 'đầu'}];
  for (const sl of d.sliders ?? []) for (const v of [sl.min, sl.max]) out.push({p: {...p0, [sl.key]: v}, s: s0, why: `${sl.key}=${v}`});
  const lo = {...p0};
  const hi = {...p0};
  for (const sl of d.sliders ?? []) [lo[sl.key], hi[sl.key]] = [sl.min, sl.max];
  out.push({p: lo, s: s0, why: 'mọi min'}, {p: hi, s: s0, why: 'mọi max'});
  for (const t of d.toggles ?? []) out.push({p: {...p0, [t.key]: t.value ? 0 : 1}, s: s0, why: `${t.key} đảo`});
  for (const c of d.choices ?? [])
    for (const [v] of c.options) {
      out.push({p: p0, s: {...s0, [c.key]: v}, why: `${c.key}=${v}`});
      out.push({p: lo, s: {...s0, [c.key]: v}, why: `${c.key}=${v} min`}, {p: hi, s: {...s0, [c.key]: v}, why: `${c.key}=${v} max`});
    }
  return out;
}

export function frameIssues(id: string, d: SceneData, prefix = /^(BIO|CHEM|MATH)/): string[] {
  if (!prefix.test(id)) return [];
  const [W, H] = d.viewBox;
  const mx = W * 0.06;
  const my = H * 0.06;
  const bad: string[] = [];
  const times = d.time ? [0, d.time.max * 0.37, d.time.max] : [0];
  for (const v of variants(d))
    for (const t of times) {
      let shapes: Shape[];
      try {
        shapes = d.draw(v.p, t, v.s);
      } catch (e) {
        bad.push(`${id} [${v.why}, t=${t}] lỗi: ${String(e).slice(0, 80)}`);
        continue;
      }
      for (const sh of shapes) {
        const js = JSON.stringify(sh);
        if (/NaN|Infinity|null/.test(js) && !/"s":"[^"]*(NaN|Infinity)/.test(js)) {
          bad.push(`${id} [${v.why}, t=${t}] số hỏng: ${js.slice(0, 90)}`);
          break;
        }
        // nét và đường cong đồ thị được khung SVG cắt như giấy kẻ ô (chủ ý); vật rời (hình tròn, khối, chữ) thì không được ra ngoài
        if (sh.t === 'line' || sh.t === 'poly') continue;
        const out = points(sh).find(([x, y]) => x < -mx || x > W + mx || y < -my || y > H + my);
        if (out) {
          bad.push(`${id} [${v.why}, t=${t}] ra ngoài khung ${W}×${H}: ${sh.t} (${Math.round(out[0])}, ${Math.round(out[1])})`);
          break;
        }
      }
    }
  return bad;
}

describe('khung hình các mô phỏng SCENE_LAB Sinh / Hóa / Toán', () => {
  it('không số hỏng, không vẽ ra ngoài khung ở mọi giá trị biên', () => {
    const all = SCENES.flatMap(([id, s]) => frameIssues(id, s.data));
    expect([...new Set(all.map((x) => x.replace(/ \[.*?\]/, '')))].slice(0, 60)).toEqual([]);
  });
});
