/** Đề nhiệt học và vật lí hạt nhân: quá trình của khí lí tưởng, chu kì bán rã. */
import type {SimulationBlueprint} from '@socratic/types';
import {routeLocally} from '../localRouter';
import {R_LATM} from '../physicsModels';
import {preset, type Reader} from './index';

const ATM = 101325;
const gas: Reader = (p) => {
  if (!/đẳng (?:nhiệt|áp|tích)|khí lí tưởng|khí lý tưởng|khối khí|lượng khí|bình kín|xi ?lanh|pit-?tông|bọt khí|quả bóng|săm|lốp|bơm/.test(p.s) || /phản ứng|dung dịch|tác dụng với/.test(p.s)) return null;
  const V = p.nums.filter((n) => n.fam === 'volume');
  const P = p.nums.filter((n) => n.fam === 'pressure');
  const T = p.nums.filter((n) => n.fam === 'temp' || n.fam === 'kelvin').map((n) => ({n, K: n.fam === 'temp' ? n.si + 273 : n.si}));
  const kind = /đẳng nhiệt|nhiệt độ (?:\p{L}+ ){0,3}không đổi|giữ (?:nguyên )?nhiệt độ/u.test(p.s) ? 'isothermal'
    : /đẳng áp|áp suất (?:\p{L}+ ){0,3}không đổi/u.test(p.s) ? 'isobaric'
      : /đẳng tích|thể tích (?:\p{L}+ ){0,3}không đổi|bình kín|săm|lốp/u.test(p.s) ? 'isochoric'
        : T.length < 2 && (V.length > 1 || P.length > 1) ? 'isothermal' : null;
  if (!kind) return null;
  const T0 = T[0]?.K ?? 300;
  const V0 = V[0]?.si ?? 5;
  const p0 = P[0] ? P[0].si / ATM : 1;
  // "tăng thêm 100 °C", "giảm bớt 1 atm": đó là độ thay đổi, cộng vào giá trị đầu
  const after = (n: {before: string}, base: number, v: number, step = v) => {
    const d = /(tang|giam)(?: len)? (?:them|bot|di)(?: la| mot luong)?\s*$/.exec(n.before)?.[1];
    return d ? base + (d === 'tang' ? step : -step) : v;
  };
  const V1 = V[1] && after(V[1], V0, V[1].si);
  const p1 = P[1] && after(P[1], p0, P[1].si / ATM);
  const T1 = T[1] && after(T[1].n, T0, T[1].K, T[1].n.si);
  let to: number | undefined;
  const times = /(?:giảm|tăng|nén|gấp)[^.,;0-9]{0,30}(\d+(?:,\d+)?) lần/.exec(p.s);
  const k = times && Number(times[1].replace(',', '.'));
  if (kind === 'isothermal') {
    to = V1 ?? (p1 ? (p0 * V0) / p1 : k ? (/tăng|gấp|giãn|dãn/.test(times![0]) && !/áp suất/.test(times![0]) ? V0 * k : V0 / k) : undefined);
    if (!P[0] && V[1] && !V[0]) return null;
  } else if (kind === 'isobaric') to = V1 ?? (T1 ? (V0 * T1) / T0 : undefined);
  else to = p1 ?? (T1 ? (p0 * T1) / T0 : undefined);
  if (to === undefined || !(to > 0) || !(p0 > 0) || !(T0 > 0)) return null;
  const bp = routeLocally('chu trình nhiệt khí lí tưởng đồ thị p–V') as SimulationBlueprint | null;
  if (bp?.templateId !== 'PHYS_GAS_STATE_PV') return null;
  const own = [...V.slice(0, 2), ...P.slice(0, 2), ...T.slice(0, 2).map((q) => q.n), ...p.nums.filter((n) => /^\s*lan\b/.test(n.after))];
  return {bp: {...bp, meta: {...bp.meta, gas: {kind, n: (p0 * V0) / (R_LATM * T0), T: T0, V: V0, to}}}, used: new Set(own), sure: 2};
};

const UNIT: [RegExp, string, number][] = [[/năm/, 'năm', 31557600], [/ngày/, 'ngày', 86400], [/h$|giờ/, 'giờ', 3600], [/phút/, 'phút', 60], [/s$|giây/, 'giây', 1]];
const decay: Reader = (p) => {
  if (!/chu k[ìỳ] bán rã|phóng xạ/.test(p.s) || /năng lượng liên kết|công thoát/.test(p.s)) return null;
  const times = p.nums.filter((n) => n.fam === 'time');
  const gone = times.find((n) => /(?:sau|qua|trong)(?: thoi gian| khoang)?\s*$/.test(n.before));
  const said = times.find((n) => /ban ra[^.;]{0,30}$/.test(n.before)) ?? times.find((n) => n !== gone);
  // "sau 15 ngày còn lại 1/8": 15 ngày là thời gian đã trôi, chu kì bán rã là điều đề hỏi
  const part = /con(?: lai)?[^.;]{0,30}?(?:(\d+)\s*\/\s*(\d+)|mot phan (hai|ba|tu|nam|sau|bay|tam|chin|muoi)|mot nua)/.exec(p.t);
  const pct = p.nums.find((n) => n.fam === 'percent' && n.value > 0 && n.value < 100);
  // "75% số hạt đã bị phân rã": chữ phân rã đứng sau con số
  const lost = (n: {before: string; after: string}) => /phan ra[^,.;]*$/.test(n.before) || /^[^,.;]{0,25}(?<!chua )(?:da|bi) phan ra/.test(n.after);
  const rest = pct ? (lost(pct) ? 1 - pct.value / 100 : pct.value / 100) : part ? (part[1] ? Number(part[1]) / Number(part[2]) : part[3] ? 1 / {hai: 2, ba: 3, tu: 4, nam: 5, sau: 6, bay: 7, tam: 8, chin: 9, muoi: 10}[part[3]]! : 0.5) : undefined;
  const T = said ?? (gone && rest && rest < 1 ? {...gone, si: (gone.si * Math.LN2) / -Math.log(rest)} : undefined);
  if (!T) return null;
  const u = UNIT.find(([re]) => re.test(T.text)) ?? UNIT[0];
  const left = p.nums.find((n) => n.fam === 'percent' && n.value > 0 && n.value <= 100 && !lost(n));
  const life = Number((T.si / u[2]).toPrecision(5));
  const bp = preset('PHYS_RADIOACTIVE_DECAY', {T: life, r: left?.value ?? (pct && lost(pct) ? 100 - pct.value : undefined)}, new Set([said ?? gone!, ...(left ? [left] : pct ? [pct] : [])]));
  return bp && u[1] !== 'năm' ? {...bp, bp: {...bp.bp, meta: {...bp.bp.meta, set: {...(bp.bp.meta as {set: object}).set, unit: ['năm', u[1]]}}}} : bp;
};

/** đun nước, làm tan nước đá: một khối lượng nước, không có vật khác cùng trao đổi nhiệt */
const water: Reader = (p) => {
  if (!/nước/.test(p.s) || !/nhiệt lượng|đun|nóng chảy|hóa hơi|hoá hơi|làm nóng/.test(p.s) || /nhôm|đồng|sắt|thép|chì|thả|pha|trộn|rượu|dung dịch|phản ứng|đốt/.test(p.s)) return null;
  const m = p.nums.filter((n) => n.fam === 'mass');
  return m.length === 1 && m[0].si >= 0.1 && m[0].si <= 5 ? preset('PHYS_HEAT_CALORIMETRY', {m: m[0].si}, new Set(m), 1) : null;
};

export const heatAtom: Reader = (p) => gas(p) ?? decay(p) ?? water(p);
