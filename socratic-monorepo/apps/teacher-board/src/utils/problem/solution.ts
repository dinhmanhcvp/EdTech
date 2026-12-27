/** Đề pha dung dịch (hòa tan, pha loãng, trộn, C% ↔ nồng độ mol) → mô hình CHEM_SOLUTION_MIX. Đề có phản ứng thì nhường bộ đọc khác. */
import {substance} from '../chemReact/substances';
import {SOLUTES} from '../presets/hoaScene3';
import {mentions} from './chemText';
import {preset, type Reading} from './index';
import type {Num, Problem} from './text';

/** tiếng Việt nói "200 ml dung dịch X 2M": lượng thuộc nồng độ đứng ngay sau nó, không có thì thuộc số đứng gần nhất */
const owner = <T extends {n: Num}>(q: Num, cs: T[]): T => cs.filter((x) => x.n.at > q.at && x.n.at - q.end < 40).sort((x, y) => x.n.at - y.n.at)[0]
  ?? cs.reduce((x, y) => (Math.abs(y.n.at - q.at) < Math.abs(x.n.at - q.at) ? y : x));
const REACTS = /phan ung|tac dung|trung hoa|ket tua|chuan do|\bph\b|dien li|dien phan|tham thau|te bao|khuc xa|chiet suat|nhiet (?:luong|dung|do can bang)|can bang|sinh ra|thoat ra|giai phong|\bsuc\b|\bdot\b|kim loai|hap thu|hon hop|vua du|toc do|len men|thuy phan|bay hoi|co can|co dac|ket tinh/;
const HYDRATE = /(CuSO4|FeSO4|MgSO4|ZnSO4|Na2CO3|CaCl2|BaCl2)\s*[.·*•]?\s*(10|[257])\s*H2O/i;
/** nhóm chất hòa vào nước mà không phản ứng: không có trong bảng thì vẽ "chất tan" */
const DISSOLVES = ['muối', 'acid', 'acid yếu', 'base kiềm', 'carbohydrate'];

/** chất tan của đề: mã trong `SOLUTES`; null = đề có chất khác loại (kim loại, oxide, hai chất) */
function soluteOf(p: Problem): string | null {
  const found = new Set<string>();
  for (const m of mentions(p)) {
    const word = p.raw.slice(m.at, m.end);
    // "C", "V" một chữ là kí hiệu đại lượng, trừ khi đứng ngay sau khối lượng đem hòa tan
    if (!m.f || m.f === 'H2O' || (word.length === 1 && !/(?:hòa tan|cho)[^,.]{0,20}\d ?g $/i.test(p.raw.slice(0, m.at)))) continue;
    found.add(m.f);
  }
  if (/(?<!\p{L})muối ăn(?!\p{L})|\bmuoi an\b/u.test(p.s)) found.add('NaCl');
  if (!found.size && /(?<!\p{L})đường(?!\p{L})/u.test(p.s)) found.add('C12H22O11');
  if (found.size > 1) return null;
  const f = [...found][0];
  if (!f) return 'X';
  if (SOLUTES[f]) return f;
  return DISSOLVES.includes(substance(f)?.cls ?? '') ? 'X' : null;
}

export function solution(p: Problem): Reading | null {
  const {t} = p;
  if (!/dung dich|\bdd\b|nong do|hoa tan|pha loang|pha che|do tan|bao hoa/.test(t) || REACTS.test(t) || /(?<!\p{L})khí(?!\p{L})/u.test(p.s)) return null;
  const hyd = HYDRATE.exec(p.raw);
  const chat = hyd ? Object.keys(SOLUTES).find((k) => k.toLowerCase() === hyd[1].toLowerCase())! : soluteOf(p);
  if (!chat) return null;
  const M = SOLUTES[chat].M;

  const used = new Set<Num>();
  // số của độ tan không phải lượng đem pha
  // độ tan đề cho: số gam chất trong 100 g nước (bỏ chính số "100 g nước")
  const sol = p.nums.find((n) => n.fam === 'mass' && /do tan[^.;]*$/.test(p.t.slice(0, n.at)) && !/^\s*nuoc/.test(n.after));
  const nums = p.nums.filter((n) => n !== sol && !/do tan[^.;]*$/.test(n.before) && !/^\s*\/\s*$/.test(n.before));
  const of = (fam: string) => nums.filter((n) => n.fam === fam);
  const isWater = (n: Num) => /^\s*(?:nuoc)/.test(n.after) || /nuoc(?: cat)?(?: la| bang| co khoi luong)?\s*$/.test(n.before);
  // "200 g dung dịch", "dung dịch có khối lượng 150 g"
  const isSol = (n: Num) => /^\s*(?:dung dich|dd\b)/.test(n.after) || /(?:dung dich|\bdd\b)(?:(?!hoa tan)[^0-9]){0,25}$/.test(n.before);
  const D = of('density')[0];
  const d = D ? D.si / 1000 : 0;
  const concs = of('conc');
  const pcts = of('percent');
  const masses = of('mass');
  const vols = of('volume');
  const mols = of('mol');
  const g = (n: Num) => n.si * 1000; // kg → g
  const mL = (n: Num) => n.si * 1000; // lít → mL
  const take = (...ns: Num[]) => ns.forEach((n) => used.add(n));
  const build = (params: Record<string, number | string>, tell?: string): Reading | null => {
    if (D) take(D);
    const set = Object.fromEntries(Object.entries({chat, ...params, ...(d && {D: d})}).map(([k, v]) => [k, typeof v === 'number' ? Number(v.toPrecision(6)) : v]));
    // số âm, số vô lí: đọc sai đề, thà không dựng
    if (Object.values(set).some((v) => typeof v === 'number' && !(v > 0 && Number.isFinite(v)))) return null;
    const r = preset('CHEM_SOLUTION_MIX', set, used);
    return r && tell ? {...r, tell} : r;
  };
  const ADDS = 'Coi thể tích các phần cộng được với nhau.';

  const mixing = /\btron\b|pha tron|do lan|rot chung|them(?![^.]{0,25}nuoc)[^.]{0,60}(?:dung dich|\bdd\b)/.test(t);
  // một C% và một nồng độ mol: lấy dung dịch đặc (có D) pha thành dung dịch mol; thiếu D, M thì không dựng
  const stock = concs.length === 1 && pcts.length === 1;
  if (concs.length && pcts.length && (mixing || !stock || !d || !M)) return null;
  const diluting = stock || /pha loang|them[^.]{0,30}nuoc|nuoc[^.]{0,20}(?:can )?them/.test(t) || (/(?:tu|lay)[^.]{0,30}(?:dung dich|\bdd\b)/.test(t) && concs.length + pcts.length > 1);

  // ---------------------------------------------------------------- trộn hai dung dịch cùng chất
  if (mixing && (concs.length > 1 || pcts.length > 1)) {
    const cm = concs.length > 1;
    const [cs, qs] = cm ? [concs, vols] : [pcts, masses.filter((n) => !isWater(n))];
    const val = (n: Num) => (cm ? n.si : n.value);
    const amt = cm ? mL : g;
    if (cs.length === 2 && qs.length === 2) {
      take(...cs, ...qs);
      return build(cm ? {mode: 'tron', c1: val(cs[0]), v1: amt(qs[0]), c2: val(cs[1]), vb: amt(qs[1])} : {mode: 'tronPt', a1: val(cs[0]), m1: amt(qs[0]), a2: val(cs[1]), mb: amt(qs[1])}, cm ? ADDS : undefined);
    }
    // cần trộn bao nhiêu dung dịch này với lượng đã biết của dung dịch kia để được nồng độ cho trước
    if (cs.length === 3 && qs.length === 1) {
      const target = cs.find((n) => /(?:duoc|thu|thanh)[^0-9]*$/.test(n.before)) ?? cs[2];
      const two = cs.filter((n) => n !== target);
      const known = owner(qs[0], two.map((n) => ({n}))).n;
      const other = two.find((n) => n !== known)!;
      const x = (amt(qs[0]) * (val(target) - val(known))) / (val(other) - val(target));
      take(...cs, ...qs);
      return build(cm ? {mode: 'tron', c1: val(other), v1: x, c2: val(known), vb: amt(qs[0])} : {mode: 'tronPt', a1: val(other), m1: x, a2: val(known), mb: amt(qs[0])}, cm ? ADDS : undefined);
    }
    return null;
  }

  // ---------------------------------------------------------------- pha loãng
  if (diluting && (concs.length || pcts.length)) {
    const water = [...vols, ...masses].find(isWater);
    // "98% (D = 1,84 g/ml)" pha thành dung dịch tính theo mol: đổi dung dịch đầu sang nồng độ mol
    const mixed = concs.length === 1 && pcts.length === 1 && d && M;
    const cm = concs.length > 0;
    const cs = mixed ? [{n: pcts[0], v: (10 * pcts[0].value * d) / M}, {n: concs[0], v: concs[0].si}] : (cm ? concs : pcts).map((n) => ({n, v: cm ? n.si : n.value}));
    const qs = (cm ? vols : masses).filter((n) => n !== water);
    const amt = cm ? mL : g;
    const w = water && (water.fam === 'mass' ? g(water) : mL(water));
    if (cs.length > 2 || !qs.length) return null;
    const [hi, lo] = cs.length === 2 && cs[1].v > cs[0].v ? [cs[1], cs[0]] : [cs[0], cs[1]];
    let v1: number;
    let v2: number;
    if (lo) {
      // lượng đứng gần nồng độ loãng là lượng sau pha
      const q = qs[0];
      const after = owner(q, [hi, lo]) === lo;
      v1 = after ? (amt(q) * lo.v) / hi.v : amt(q);
      v2 = after ? amt(q) : (amt(q) * hi.v) / lo.v;
      take(q);
    } else if (w !== undefined) {
      v1 = amt(qs[0]);
      v2 = v1 + w;
      take(qs[0]);
    } else if (qs.length === 2) {
      [v1, v2] = [amt(qs[0]), amt(qs[1])].sort((a, b) => a - b);
      take(...qs);
    } else return null;
    if (water) take(water);
    take(hi.n, ...(lo ? [lo.n] : []));
    // D của dung dịch đặc đã dùng để đổi đơn vị, không phải của dung dịch sau pha
    if (mixed) {
      take(D);
      const r = preset('CHEM_SOLUTION_MIX', {chat, mode: 'loang', c1: Number(hi.v.toPrecision(6)), v1: Number(v1.toPrecision(6)), v2: Number(v2.toPrecision(6))}, used);
      return r;
    }
    return build(cm ? {mode: 'loang', c1: hi.v, v1, v2} : {mode: 'loangPt', a1: hi.v, m1: v1, m2: v2});
  }
  if (concs.length > 1 || pcts.length > 1 || mixing) return null;

  // ---------------------------------------------------------------- hòa tan, pha chế, đổi nồng độ
  const k = hyd ? Number(hyd[2]) : 0;
  const ngam = {ngam: String(k)};
  /** chất đem cân ứng với `dry` gam chất khan */
  const weigh = (dry: number) => (k ? (dry * (M + 18 * k)) / M : dry);
  const water = [...masses, ...vols].find(isWater);
  const w = water && (water.fam === 'mass' ? g(water) : mL(water));
  const solM = masses.find((n) => n !== water && isSol(n));
  const solute = masses.find((n) => n !== water && n !== solM);
  const solV = vols.find((n) => n !== water);
  const c = concs[0];
  const a = pcts[0];
  if (c) {
    if (!M) return null;
    if (solV) {
      take(c, solV);
      return build({mode: 'dm', ...ngam, V: mL(solV), m: weigh((c.si * mL(solV) * M) / 1000)});
    }
    if (solute) {
      take(c, solute);
      return build({mode: 'dm', ...ngam, m: g(solute), V: (g(solute) * (k ? M / (M + 18 * k) : 1) * 1000) / M / c.si});
    }
    if (d && !a && /nong do|c%/.test(t)) {
      take(c);
      return build({mode: 'dm', ...ngam, V: 1000, m: weigh(c.si * M)}, 'Hình xét 1 lít dung dịch làm mốc.');
    }
    return null;
  }
  if (a) {
    const pc = a.value / 100;
    if (pc >= 1) return null;
    if (solM) {
      take(a, solM);
      const m = weigh(pc * g(solM));
      return build({mode: 'tan', ...ngam, m, w: g(solM) - m});
    }
    if (solute) {
      const mdd = (g(solute) * (k ? M / (M + 18 * k) : 1)) / pc;
      take(a, solute);
      return build({mode: 'tan', ...ngam, m: g(solute), w: mdd - g(solute)});
    }
    if (w !== undefined && !k) {
      take(a, water!);
      return build({mode: 'tan', m: (pc * w) / (1 - pc), w});
    }
    if (d && M && /nong do mol|\bcm\b/.test(t)) {
      take(a);
      return build({mode: 'dm', V: 1000, m: pc * d * 1000}, 'Hình xét 1 lít dung dịch làm mốc.');
    }
    return null;
  }
  // chỉ có lượng chất: đề hỏi nồng độ, hoặc dung dịch bão hòa / độ tan
  const full = /bao hoa|toi da|nhieu nhat/.test(t) && !k;
  if (!full && !sol && !/nong do|c%/.test(t)) return null;
  const moles = mols[0];
  const m = solute ?? (solM && w === undefined ? undefined : masses.find((n) => n !== water));
  const dry = moles && M ? moles.si * M : undefined;
  const grams = m ? g(m) : dry !== undefined ? weigh(dry) : undefined;
  if (sol) take(sol);
  if (grams === undefined) {
    // cho độ tan, hỏi lượng chất nhiều nhất hòa được trong chừng ấy nước
    if (!sol || !full || w === undefined) return null;
    take(water!);
    return build({mode: 'tan', m: (g(sol) * w) / 100, w, S: g(sol)});
  }
  const amount = m ?? moles;
  if (w !== undefined) {
    take(amount, water!);
    // bão hòa thì vừa tan hết: độ tan suy từ hai số của đề, không lấy số trong bảng
    const S = sol ? g(sol) : full ? (grams * 100) / w : undefined;
    return build({mode: 'tan', ...ngam, m: grams, w, ...(S && {S})});
  }
  if (solM && solM !== m) {
    take(amount, solM);
    return build({mode: 'tan', ...ngam, m: grams, w: g(solM) - grams});
  }
  if (solV) {
    take(amount, solV);
    return build({mode: 'dm', ...ngam, m: grams, V: mL(solV)});
  }
  return null;
}
