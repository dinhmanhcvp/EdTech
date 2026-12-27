/** Đề nhiệt học và vật lí hạt nhân: quá trình của khí lí tưởng, chu kì bán rã, cân bằng nhiệt, đun nước. */
import type {SimulationBlueprint} from '@socratic/types';
import {routeLocally} from '../localRouter';
import {HEAT_C} from '../presets/lyScene5';
import {R_LATM} from '../physicsModels';
import {preset, type Reader} from './index';
import type {Num, Problem} from './text';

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

// ------------------------------------------------------------------ cân bằng nhiệt, đun nước
/** đề hóa, khí, chuyển thể, mạch điện: không phải của hai cảnh này */
const NOT_HEAT = /phan ung|dung dich|a[cx]id|axit|(?<![a-z])mol(?![a-z])|nhiet tao thanh|hoa tan|dot chay|(?<![a-z])ruou|khi l[iy] tuong|khoi khi|luong khi|gian no|no vi nhiet|tu dien|cuon cam|nong chay|dong dac|nuoc cung|co the nguoi/;
// gõ có dấu thì "nước đá" khác "nước đã (hóa hơi)"
const ice = (p: Problem) => (p.s === p.t ? /nuoc da(?! (?:hoa|bay|soi|dun))(?![a-z])/.test(p.t) : /nước đá(?!\p{L})/u.test(p.s));
const METAL_KEY: Record<string, string> = {dong: 'cu', nhom: 'al', sat: 'fe', thep: 'fe', inox: 'fe', chi: 'pb', 'thuy tinh': 'glass', 'kim loai': 'other'};
interface Mention { at: number; end: number; kind: string; vessel?: boolean }

/** chỗ đề gọi tên nước, kim loại và bình đựng; "đồng thời", "đồng hồ", "chỉ" không phải kim loại */
function mentions(p: Problem): Mention[] {
  const plain = p.s === p.t;
  const metals = plain
    ? /(?<=(?:bang|mieng|qua|cau|thoi|cuc|vien|thanh|vat|binh|coc|ke|am|noi|cua) )(?:dong(?! thoi| ho| chat)|nhom|sat|thep|chi(?! tiet)|thuy tinh)(?![a-z])|kim loai|(?<![a-z])inox/g
    : /(?<!\p{L})(?:đồng(?! thời| hồ| chất| nhất| đều| loại| nhiệt)|nhôm|sắt|thép|chì|th(?:ủy|uỷ) tinh|kim loại|inox)(?!\p{L})/gu;
  const out: Mention[] = [...(plain ? p.t : p.s).matchAll(metals)].map((m) => {
    const word = p.t.slice(m.index, m.index! + m[0].length);
    return {at: m.index!, end: m.index! + m[0].length, kind: METAL_KEY[word]};
  });
  // "nhiệt lượng kế bằng đồng", "bình nhôm": kim loại ấy là vỏ bình, không phải vật thả vào
  for (const m of p.t.matchAll(/(?<![a-z])(?:nhiet luong ke|binh|coc|thung|chau|noi|am|xo|vo)(?![a-z])([^.;,0-9]{0,25}?)(?<![a-z])(dong|nhom|sat|thep|inox|thuy tinh)(?![a-z])/g)) {
    const hit = out.find((q) => q.end === m.index! + m[0].length);
    if (hit && !/mieng|qua|thoi|cuc|vien|vat|kim loai(?! bang)|tha|bo vao|nuoc (?:nong|soi)/.test(m[1])) Object.assign(hit, {at: m.index!, vessel: true});
  }
  for (const m of p.t.matchAll(/(?<![a-z])nuoc(?![a-z])/g)) out.push({at: m.index!, end: m.index! + 4, kind: 'water'});
  // "kim loại đồng": tên cụ thể thắng chữ "kim loại"
  return out.filter((q) => q.kind !== 'other' || !out.some((r) => r.kind !== 'water' && r.kind !== 'other' && r.at >= q.end && r.at - q.end <= 6)).sort((a, b) => a.at - b.at);
}
/** số này nói về ai: tên đứng ngay sau ("2 kg nước"), không thì tên gần nhất phía trước */
function owner(n: Num, all: Mention[], t: string): Mention | undefined {
  const next = all.find((q) => q.at >= n.end && /^ ?(?:cua )?$/.test(t.slice(n.end, q.at)));
  return next ?? [...all].reverse().find((q) => q.end <= n.at) ?? all.find((q) => q.at >= n.end);
}
const isMass = (n: Num) => n.fam === 'mass' || n.fam === 'volume';
const isTemp = (n: Num) => n.fam === 'temp' || n.fam === 'kelvin' || (n.fam === 'angle' && /°/.test(n.text));
const celsius = (n: Num) => (n.fam === 'kelvin' ? n.si - 273 : n.value);
const r6 = (v: number) => Number(v.toPrecision(6));
/** "nước sôi", "đun sôi": 100 °C đề đã nói bằng chữ */
/** 1 lít nước = 1 kg: số thể tích đã dùng làm khối lượng thì hình hiện được theo kg */
const asMass = (used: Set<Num>) => used.forEach((n) => { if (n.fam === 'volume') n.fam = 'mass'; });
const boiling = (at: number): Num => ({value: 100, fam: 'temp', si: 100, text: '100 °C', sym: '', before: '', after: '', at, end: at});

const mix: Reader = (p) => {
  if (!/nuoc/.test(p.t) || NOT_HEAT.test(p.t) || ice(p) || !/can bang|nhiet luong|nhiet do|nhiet dung|°c|do c(?![a-z])/.test(p.t)) return null;
  const all = mentions(p);
  const vesselAt = all.find((q) => q.vessel);
  const named = [...new Set(all.filter((q) => !q.vessel && q.kind !== 'water').map((q) => q.kind))];
  // "c của đồng là 380" khi đồng là vỏ bình: đang nói về bình, không thêm một vật
  const metals = named.length > 1 ? named.filter((k) => k !== vesselAt?.kind) : named;
  if (metals.length > 1) return null;
  const metal = metals[0];
  if (!metal && !/(?<![a-z])(?:tron|pha(?! le)|rot|do them|do vao|them vao|hoa lan)(?![a-z])|do [^.,;]{0,30}(?:vao|voi)|can bang/.test(p.t)) return null;
  if (metal && !/tha|bo vao|cho vao|nhung|dat vao|do vao|rot|can bang/.test(p.t)) return null;
  const used = new Set<Num>();
  const masses: {n: Num; who: string}[] = [];
  const temps: {n: Num; who: string; v: number}[] = [];
  let Tf: number | undefined;
  let rise: number | undefined;
  let c1: number | undefined;
  let c2: number | undefined;
  let cv: number | undefined;
  let prev: Num | undefined;
  for (const n of p.nums) {
    const who = owner(n, all, p.t);
    const kind = who?.vessel ? 'vessel' : who?.kind ?? '';
    if (isMass(n)) masses.push({n, who: kind});
    else if (isTemp(n)) {
      const before = n.before.split(/[.;]/).pop()!;
      const heated = /(?:dun|nung|duoc lam nong)[^,;]{0,30}$/.test(before);
      const span = !!prev && /(?<![a-z])tu\s*$/.test(prev.before) && /(?<![a-z])(?:den|len|xuong|toi)(?![a-z])/.test(before);
      if (/(?:tang|nong|am|giam|nguoi)(?: len| di| xuong)? them(?: duoc)?\s*$/.test(before)) rise = n.value;
      else if (!heated && (span || /(?<![a-z])(?:can bang|cuoi cung|nhiet do cuoi|sau cung|(?:de|thu) (?:duoc|co)|deu (?:bang|la)|(?:nong|am|tang) len|nuoc[^;]{0,30}len|xuong|ha|nguoi(?: di| bot)?(?: con| den| toi))[^;]{0,40}$/.test(before))) Tf = celsius(n);
      else temps.push({n, who: kind, v: celsius(n)});
      prev = n;
      used.add(n);
    } else if (n.fam === 'heatcap' || (n.fam === '' && n.value >= 100 && n.value <= 5000 && /nhiet dung|(?<![a-z])c (?:=|la|bang)?\s*$/.test(n.before))) {
      const about = [...all].reverse().find((q) => q.end <= n.at);
      const v = n.fam === 'heatcap' ? n.si : n.value;
      if (about?.vessel || (about && about.kind === vesselAt?.kind && about.kind !== metal)) cv = v;
      else if (about?.kind === 'water') c1 = v;
      else c2 = v;
      used.add(n);
    }
  }
  // "nước sôi", "lấy ra từ nước đang sôi": nhiệt độ 100 °C của bên nóng
  const soi = /nuoc (?:dang )?soi(?! ?(?:o |co )?(?:nhiet do )?[0-9])/.exec(p.t);
  const said = soi && boiling(soi.index);
  if (said && temps.length < 2) temps.push({n: said, who: metal ? metal : 'water', v: 100});
  // "pha 3 lít nước sôi vào 5 lít nước ở 20 °C": ghép theo thứ tự nói trong đề
  temps.sort((x, y) => x.n.at - y.n.at);

  // vỏ bình: chỉ tính khi đề cho khối lượng của nó
  const shell = masses.find((q) => q.who === 'vessel');
  const mk = shell?.n.si;
  if (shell) used.add(shell.n);
  const vo = shell ? vesselAt!.kind : 'none';
  const C3 = mk ? mk * (cv ?? HEAT_C[vo]) : 0;

  let m1: Num | undefined;
  let m2: Num | undefined;
  let t1: number | undefined;
  let t2: number | undefined;
  const rest = masses.filter((q) => q !== shell);
  if (metal) {
    const of = <T extends {who: string}>(list: T[], metalSide: boolean) => list.filter((q) => (q.who === metal) === metalSide);
    if (of(rest, true).length > 1 || of(rest, false).length > 1 || of(temps, true).length > 1 || of(temps, false).length > 1) return null;
    m2 = of(rest, true)[0]?.n;
    m1 = of(rest, false)[0]?.n;
    t2 = of(temps, true)[0]?.v;
    t1 = of(temps, false)[0]?.v;
  } else {
    if (rest.length > 2 || temps.length > 2 || (rest.length < 2 && temps.length < 2) || !rest.length) return null;
    // hai phần nước: ghép khối lượng với nhiệt độ theo thứ tự nói, thiếu một số thì ghép theo chỗ đứng gần nhất
    // "…ở 20 °C vào 1 kg nước ở 90 °C": qua chữ "vào", "với", "và" là sang phần khác
    const gap = (a: Num, b: Num) => Math.abs(a.at - b.at) + (/(?<![a-z])(?:vao|voi|va)(?![a-z])/.test(p.t.slice(Math.min(a.at, b.at), Math.max(a.at, b.at))) ? 1000 : 0);
    const part: {m?: Num; t?: number}[] = [{}, {}];
    if (rest.length === 2 && temps.length === 2) temps.forEach((q, i) => (part[i] = {m: rest[i].n, t: q.v}));
    else if (rest.length === 2) {
      const i = temps.length && gap(rest[1].n, temps[0].n) < gap(rest[0].n, temps[0].n) ? 1 : 0;
      part[0].m = rest[0].n;
      part[1].m = rest[1].n;
      part[i].t = temps[0]?.v;
    } else {
      const i = gap(temps[1].n, rest[0].n) < gap(temps[0].n, rest[0].n) ? 1 : 0;
      part[0].t = temps[0].v;
      part[1].t = temps[1].v;
      part[i].m = rest[0].n;
    }
    // bên nóng là nước rót thêm; có vỏ bình thì phần nói trước là nước đang ở trong bình
    const [a, b] = part;
    const hotFirst = !shell && (a.t !== undefined && b.t !== undefined ? a.t > b.t : a.t !== undefined && Tf !== undefined ? a.t > Tf : b.t !== undefined && Tf !== undefined && b.t < Tf);
    const [bath, pour] = hotFirst ? [b, a] : [a, b];
    [m1, t1, m2, t2] = [bath.m, bath.t, pour.m, pour.t];
  }
  if (rise !== undefined && Tf === undefined && t1 !== undefined) Tf = t2 !== undefined && t2 < t1 ? t1 - rise : t1 + rise;
  if (m1) used.add(m1);
  if (m2) used.add(m2);

  const vat = metal ?? 'water';
  const cw = c1 ?? 4200;
  let a = m1?.si;
  let b = m2?.si;
  const askC = /(?:tinh|tim|xac dinh|hoi)[^.?]{0,40}nhiet dung rieng|nhiet dung rieng[^.?]{0,50}bao nhieu/.test(p.t);
  let cb = vat === 'water' ? cw : c2 ?? (vat === 'other' || askC ? undefined : HEAT_C[vat]);
  const lack = [a, t1, b, t2].filter((v) => v === undefined).length;
  let solved = c2;
  if (Tf === undefined) {
    if (lack || cb === undefined) return null;
    const C1 = a! * cw + C3;
    Tf = (C1 * t1! + b! * cb * t2!) / (C1 + b! * cb);
  } else if (lack === 0) {
    // đủ cả bốn số và nhiệt độ cuối: nhiệt dung riêng của vật là điều còn lại
    if (vat !== 'water' && c2 === undefined) solved = cb = r6(((a! * cw + C3) * (Tf - t1!)) / (b! * (t2! - Tf)));
  } else {
    cb ??= HEAT_C[vat] !== 400 ? HEAT_C[vat] : undefined;
    if (lack > 1 || cb === undefined) return null;
    if (a === undefined) a = r6(((b! * cb * (t2! - Tf)) / (Tf - t1!) - C3) / cw);
    else if (b === undefined) b = r6(((a * cw + C3) * (Tf - t1!)) / (cb * (t2! - Tf)));
    else if (t1 === undefined) t1 = r6(Tf - (b * cb * (t2! - Tf)) / (a * cw + C3));
    else t2 = r6(Tf + ((a * cw + C3) * (Tf - t1)) / (b * cb));
  }
  if (![a, b, t1, t2, cb, Tf].every((v) => Number.isFinite(v)) || !(a! > 0 && b! > 0 && cb! > 50 && cb! < 6000) || (Tf - t1!) * (t2! - Tf) <= 0) return null;
  if (said && (t1 === 100 || t2 === 100)) {
    p.nums.push(said);
    used.add(said);
  }
  asMass(used);
  return preset('PHYS_HEAT_MIX', {vat, vo, m: a, t1, m2: b, t2, c1, c2: vat === 'water' ? undefined : solved, mk, cv}, used);
};

const kettle: Reader = (p) => {
  if (!/nuoc/.test(p.t) || !/(?<![a-z])(?:dun|bep|am (?:dien|sieu toc|dun|nhom|dong))(?![a-z])/.test(p.t) || NOT_HEAT.test(p.t) || ice(p) || /(?<![a-z])(?:tha|tron)(?![a-z])|phan luc/.test(p.t)) return null;
  const all = mentions(p);
  if (all.some((q) => !q.vessel && q.kind !== 'water' && q.kind !== 'other')) return null;
  const used = new Set<Num>();
  const take = (ok: (n: Num) => boolean): Num | undefined => {
    const n = p.nums.find((q) => !used.has(q) && ok(q));
    if (n) used.add(n);
    return n;
  };
  const gone = take((n) => isMass(n) && (/^[^.;,0-9]{0,20}(?:hoa hoi|bay hoi)/.test(n.after) || /(?:hoa hoi|bay hoi)[^.;,0-9]{0,20}$/.test(n.before)));
  const shell = take((n) => n.fam === 'mass' && !!owner(n, all, p.t)?.vessel);
  const mass = take(isMass);
  if (p.nums.some((n) => !used.has(n) && isMass(n))) return null;
  const vo = all.find((q) => q.vessel)?.kind;
  const c = take((n) => n.fam === 'heatcap' && owner(n, all.filter((q) => q.end <= n.at), p.t)?.kind === 'water')?.si;
  const cv = take((n) => n.fam === 'heatcap')?.si;
  const L = take((n) => n.fam === 'latent')?.si;

  let t0: number | undefined;
  let td: number | undefined;
  let rise: number | undefined;
  for (const n of p.nums.filter(isTemp)) {
    const before = n.before.split(/[.;]/).pop()!;
    if (/them\s*$/.test(before)) rise = n.value;
    else if (/(?:den|toi|len|dat|soi (?:o|la))(?: nhiet do| muc)?\s*$/.test(before)) td = celsius(n);
    else t0 = celsius(n);
    used.add(n);
  }
  const soi = /(?<![a-z])soi(?![a-z])/.exec(p.t);
  let said: Num | undefined;
  if (td === undefined && rise === undefined && soi) {
    said = boiling(soi.index);
    td = 100;
  }
  if (rise !== undefined && td === undefined && t0 !== undefined) td = t0 + rise;

  const extra = take((n) => n.fam === 'time' && /them[^0-9]{0,15}$|sau khi (?:nuoc )?soi[^0-9]{0,30}$/.test(n.before))?.si;
  const time = take((n) => n.fam === 'time')?.si;
  let power = take((n) => n.fam === 'power')?.si;
  const U = take((n) => n.fam === 'volt')?.si;
  const R = take((n) => n.fam === 'ohm')?.si;
  const I = take((n) => n.fam === 'amp')?.si;
  if (power === undefined && U && R) power = r6((U * U) / R);
  if (power === undefined && U && I) power = r6(U * I);
  const pct = take((n) => n.fam === 'percent');
  const lost = pct && /(?:hao phi|that thoat|mat mat|toa ra (?:moi truong|ngoai)|mat di)/.test(`${pct.before} ${pct.after}`);
  let H = pct ? (lost ? 100 - pct.value : pct.value) : undefined;
  const askH = H === undefined && /(?:tinh|tim|xac dinh)[^.?]{0,30}hieu suat|hieu suat[^.?]{0,40}bao nhieu/.test(p.t);
  if (power === undefined && time === undefined && H === undefined && t0 === undefined && td === undefined) return null;

  const cw = c ?? 4200;
  const vat = vo === 'cu' ? 'cu' : vo === 'fe' ? 'fe' : 'al';
  const Cshell = shell ? shell.si * (cv ?? HEAT_C[vat]) : 0;
  let m = mass?.si;
  const start = t0 ?? 25;
  if (m === undefined) {
    if (!/bao nhieu (?:lit|kg|kilogam)/.test(p.t) || !power || !time || td === undefined || td <= start) return null;
    m = r6(((power * time * (H ?? 100)) / 100 / (td - start) - Cshell) / cw);
  }
  const C = m * cw + Cshell;
  let boil = /hóa hơi|hoá hơi|bay hơi|cạn|hoa hoi|bay hoi/.test(p.s);
  let them = extra;
  if (askH) {
    if (!power || !time || td === undefined) return null;
    H = r6((C * (td - start) * 100) / (power * time));
    if (!(H > 0 && H <= 100.5)) return null;
  }
  H ??= 100;
  if (td === undefined && power && time && t0 !== undefined) {
    // cho thời gian, hỏi nhiệt độ: nhiệt độ cuối tính ra, quá 100 °C thì phần dư dùng để hóa hơi
    td = r6(t0 + (power * H * time) / 100 / C);
    if (td > 100) {
      them = r6(time - (C * (100 - t0) * 100) / (power * H));
      td = 100;
      boil = true;
    }
  }
  if (td === undefined && gone && t0 === 100) td = 100;
  if (td === undefined) return null;
  if (power === undefined && time) power = r6((C * (td - start) * 100) / (H * time));
  power ??= 1500;
  if (gone && them === undefined) them = r6((gone.si * (L ?? 2.26e6) * 100) / (power * H));
  if (!(m > 0 && power > 0 && H > 0 && H <= 100.5) || td > 100 || start > 100 || (start === 100 && !boil) || td < start) return null;
  if (said) {
    p.nums.push(said);
    used.add(said);
  }
  const stove = /(?<![a-z])bep(?![a-z])/.test(p.t) && !/am (?:dien|sieu toc)|bep dien tu/.test(p.t);
  asMass(used);
  return preset('PHYS_KETTLE', {loai: stove ? 'bep' : 'dien', hoa: boil ? 'boil' : 'stop', vo: vat, m, t0: start, td, P: power, H: Math.min(100, H), mv: shell?.si ?? 0, them: boil && them !== undefined ? r6(them / 60) : undefined, c, cv, L: L && L / 1000}, used);
};

/** đun nước, làm tan nước đá: một khối lượng nước, không có vật khác cùng trao đổi nhiệt */
const water: Reader = (p) => {
  if (!/nước/.test(p.s) || !/nhiệt lượng|đun|nóng chảy|hóa hơi|hoá hơi|làm nóng/.test(p.s) || /nhôm|đồng|sắt|thép|chì|thả|pha|trộn|rượu|dung dịch|phản ứng|đốt/.test(p.s)) return null;
  const m = p.nums.filter((n) => n.fam === 'mass');
  return m.length === 1 && m[0].si >= 0.1 && m[0].si <= 5 ? preset('PHYS_HEAT_CALORIMETRY', {m: m[0].si}, new Set(m), 1) : null;
};

export const heatAtom: Reader = (p) => gas(p) ?? decay(p) ?? mix(p) ?? kettle(p) ?? water(p);
