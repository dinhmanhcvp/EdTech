/** Đề Hóa → mô hình: điện phân, pin, giản đồ năng lượng, nguyên tử, phân tử, cân bằng, tốc độ, pH và phương trình phản ứng. */
import {matchChemEquation} from '../chemBalanceBlueprint';
import {parseQuery} from '../chemReact/complete';
import {chemBlueprint, routeLocally} from '../localRouter';
import {LEGACY_BLUEPRINTS} from '../legacyBlueprints';
import type {Skeleton} from '../drawn/molecule';
import type {Fig} from '../drawn/mech';
import {MOLS} from '../drawn/sceneMore';
import {ELEMENTS} from '../presets/hoaData';
import {shellsOf} from '../drawn/sceneChemBio';
import {drawn, preset, type Reading} from './index';
import type {Num, Problem} from './text';

/** ranh giới từ cho chữ có dấu */
export const word = (re: string) => new RegExp(`(?<![\\p{L}\\d])(?:${re})(?![\\p{L}\\d])`, 'iu');
const has = (p: Problem, re: RegExp) => re.test(p.t);

/** số (theo đơn vị gốc) của một họ, ưu tiên số đứng sau lời gọi tên */
function num(p: Problem, used: Set<Num>, fam: string, near?: RegExp): number | undefined {
  const free = p.nums.filter((n) => n.fam === fam && !used.has(n));
  const hit = near ? free.find((n) => near.test(n.before)) : free[0];
  if (hit) used.add(hit);
  return hit?.si;
}

// ------------------------------------------------------------------ điện phân
function electrolysis(p: Problem): Reading | null {
  if (!has(p, /dien phan/)) return null;
  const used = new Set<Num>();
  const I = num(p, used, 'amp');
  // "1 giờ 30 phút" là một khoảng thời gian
  const times = p.nums.filter((n) => n.fam === 'time');
  times.forEach((n) => used.add(n));
  const tm = times.length ? Number((times.reduce((s, n) => s + n.si, 0) / 60).toFixed(2)) : undefined;
  const molten = has(p, /nong chay/);
  const cell = /cuso4|copper(?: ?\(?(?:ii|2)\)?)? sulfat|dong(?: hai| ?\(?ii\)?)? (?:sun ?(?:f|ph)at|sulfat)/.test(p.t) ? 'cuso4'
    : /al2o3|nhom oxit|oxit nhom|aluminium oxide|bauxite|bo ?xit/.test(p.t) ? 'al2o3'
      : !molten && /nacl|muoi an|natri clorua|sodium chloride/.test(p.t) ? 'nacl' : null;
  if (!cell) {
    const eq = chemBlueprint(matchChemEquation(ask(p)));
    if (eq) return {bp: eq, used: new Set(), sure: 2};
    if (I === undefined && tm === undefined) return preset('CHEM_ELECTROLYSIS', {}, used, 1);
  }
  const r = preset('CHEM_ELECTROLYSIS', {I, tm}, used, cell ? 2 : 1);
  if (!r || !cell) return r;
  const meta = r.bp.meta as Record<string, unknown>;
  return {...r, bp: {...r.bp, meta: {...meta, set: {...(meta.set as object), cell}, substance: {cuso4: 'CuSO4', nacl: 'NaCl', al2o3: 'Al2O3'}[cell]}}};
}

// ------------------------------------------------------------------ pin điện hóa
const METAL_WORDS: [string, string][] = [
  ['Mg', 'magie|magnesium|ma ?giê'], ['Al', 'nhôm|alumin[iu]+m'], ['Zn', 'kẽm|zinc'], ['Fe', 'sắt|iron'], ['Ni', 'ni(?:c?ken|ckel)'],
  ['Sn', 'thiếc|tin'], ['Pb', 'chì|lead'], ['Cu', 'đồng(?! (?:thời|hồ|phân|nghĩa))|copper'], ['Ag', 'bạc|silver'],
];
function galvanic(p: Problem): Reading | null {
  if (!has(p, /pin (?:dien ?hoa|galvani|volta|[a-z]{2} ?- ?[a-z]{2})|pin .{0,40}(?:cau muoi|dien cuc)|cau muoi|suat dien dong .{0,30}pin|pin dien/)) return null;
  const found = METAL_WORDS.flatMap(([m, re]) => {
    const at = [p.s.search(word(re)), p.raw.search(new RegExp(`(?<![A-Za-z])${m}(?![a-z])`))].filter((i) => i >= 0);
    return at.length ? [m] : [];
  });
  if (found.length !== 2) return null;
  const order = ['Mg', 'Al', 'Zn', 'Fe', 'Ni', 'Sn', 'Pb', 'Cu', 'Ag'];
  const [L, R] = found.sort((a, b) => order.indexOf(a) - order.indexOf(b));
  return drawn({kind: 'galvanic', num: {}, pick: {L, R}} as Fig, new Set());
}

// ------------------------------------------------------------------ giản đồ năng lượng
function energy(p: Problem): Reading | null {
  if (!has(p, /nang luong hoat hoa|gian do nang luong|bien thien (?:enthalpy|entanpi)|delta h|hoat hoa .{0,30}enthalpy/)) return null;
  if (has(p, /toc do phan ung|he so nhiet do|arrhenius|can bang (?:chuyen dich|hoa hoc)|chuyen dich/)) return null;
  const used = new Set<Num>();
  const all = p.nums.filter((n) => n.fam === 'molenergy' || n.fam === 'energy');
  const kj = (n: Num) => (n.fam === 'energy' ? n.si / 1000 : n.si);
  const eaN = all.find((n) => /(?:hoat hoa|\bea)[^0-9]{0,25}$/.test(n.before));
  const dhN = all.find((n) => n !== eaN && /(?:enthalpy|entanpi|delta h|\bdh\b|toa|thu)[^0-9]{0,35}$/.test(n.before)) ?? all.find((n) => n !== eaN);
  const Ea = eaN && Math.abs(kj(eaN));
  let dH = dhN && kj(dhN);
  if (dH !== undefined && dH > 0 && /toa (?:ra |nhiet )?[^0-9]{0,20}$/.test(dhN!.before)) dH = -dH;
  if (Ea === undefined && dH === undefined) return preset('CHEM_ENERGETICS', {}, used, 1);
  if (eaN) used.add(eaN);
  if (dhN) used.add(dhN);
  const [a, h] = [Ea ?? Math.max(100, (dH ?? 0) + 40), dH ?? -50];
  const [lo, hi] = [Math.min(0, h), Math.max(a, h)];
  const half = (k: number) => (1 - Math.cos(Math.PI * k)) / 2;
  const pts = Array.from({length: 61}, (_, i): [number, number] => {
    const u = i / 60;
    const e = u < 0.5 ? a * half(2 * u) : a + (h - a) * half(2 * u - 1);
    return [u, 0.05 + (0.9 * (e - lo)) / (hi - lo || 1)];
  });
  return drawn({kind: 'energy', num: {Ea: a, dH: h}, pts, poly: false} as Fig, used);
}

// ------------------------------------------------------------------ nguyên tử
/** tên cũ, mới, đọc → số hiệu; 30 nguyên tố đầu và vài kim loại hay gặp */
const Z_NAMES = 'hidro|hydrogen;heli|helium;liti|lithium;beri|beryllium;bo|boron;cacbon|carbon;nitơ|nitrogen;oxi|oxygen;flo|fluorine;neon|neon;natri|sodium;magie|magnesium|ma giê;nhôm|aluminium|aluminum;silic|silicon;photpho|phosphorus|phốt pho;lưu huỳnh|sulfur;clo|chlorine;argon|agon;kali|potassium;canxi|calcium;scandi;titan|titanium;vanadi;crom|chromium;mangan|manganese;sắt|iron;coban|cobalt;niken|nickel;đồng|copper;kẽm|zinc'.split(';');
function zOfName(p: Problem): number | undefined {
  const at = /(?:nguyên tử|nguyên tố|ion)(?: của)?(?: nguyên tố| nguyên tử| kim loại| phi kim| khí)? /giu;
  for (let m = at.exec(p.s); m; m = at.exec(p.s)) {
    const rest = p.s.slice(m.index + m[0].length);
    const i = Z_NAMES.findIndex((n) => new RegExp(`^(?:${n})(?![\\p{L}])`, 'u').test(rest));
    if (i >= 0) return i + 1;
    const sym = /^([A-Z][a-z]?)(?![\p{L}])/u.exec(p.raw.slice(m.index + m[0].length))?.[1];
    const el = sym && ELEMENTS.find((e) => e.sym === sym);
    if (el) return el.z;
  }
  return undefined;
}
function atom(p: Problem): Reading | null {
  if (!has(p, /nguyen (?:tu|to)\b|\bion\b|cau hinh electron|so hieu nguyen tu|vo nguyen tu|so hat/)) return null;
  if (has(p, /phan ung|tac dung|dien phan|dung dich|cong thuc (?:cau tao|lewis)/)) return null;
  const used = new Set<Num>();
  // điện tích ion: "ion X2+", "Na+", "O2-"
  const chargeM = /(?<![\d.,])(\d)?\s*([+-])(?=\s|[.,;?)]|$)/.exec(p.raw.replace(/\s+(cộng)\b/g, '+'));
  const spoken = /(?:dien tich )?(\d) ?(duong|am|cong|tru)\b/.exec(p.t);
  const ionic = /\bion\b|cation|anion/.test(p.t) || !!chargeM;
  let q = !ionic ? 0 : chargeM ? Number(chargeM[1] ?? 1) * (chargeM[2] === '+' ? 1 : -1) : spoken ? Number(spoken[1]) * (/duong|cong/.test(spoken[2]) ? 1 : -1) : 0;
  let z: number | undefined;
  let sum = false;
  const bare = p.nums.filter((n) => !n.fam);
  if (/(?:tong (?:so )?(?:cac )?(?:loai )?hat|so hat)/.test(p.t) && /mang dien/.test(p.t)) {
    const S = bare.find((n) => /tong[^0-9]*(?:hat|electron|proton|neutron|notron)[^0-9]*$|hat[^0-9]{0,20}(?:la|bang)\s*$/.test(n.before)) ?? bare[0];
    const D = bare.find((n) => n !== S && /(?:nhieu|it) hon[^0-9]*(?:la|bang)?\s*$/.test(n.before)) ?? bare.find((n) => n !== S && /hon/.test(n.after + n.before));
    if (S && D) {
      const v = (S.value + D.value + 2 * q) / 4;
      if (Number.isInteger(v)) {
        z = v;
        sum = true;
        used.add(S).add(D);
      }
    }
    if (z === undefined) return null;
  }
  if (z === undefined) {
    const n = bare.find((n) => /(?:so hieu(?: nguyen tu)?|\bz\b|so proton|dien tich hat nhan|so don vi dien tich)[^0-9]{0,25}$/.test(n.before))
      ?? bare.find((n) => /proton/.test(n.after));
    if (n && Number.isInteger(n.value)) {
      z = n.value;
      used.add(n);
    } else z = zOfName(p);
    // "ion Na+": kí hiệu dính với điện tích
    if (z === undefined) z = ELEMENTS.find((e) => new RegExp(`(?<![A-Za-z])${e.sym}(?=\\d?[+-])`).test(p.raw))?.z;
  }
  if (!z || z < 1 || z > 36) return null;
  if (!ionic) q = 0;
  if (z > 20 || z - q > 20) return preset('CHEM_ATOM_STRUCTURE', {z}, used);
  if (sum) {
    // đề hỏi X là nguyên tố nào: vẽ một nguyên tử khác làm ví dụ để thấy hạt nào mang điện, không vẽ X
    const eg = z === 6 ? 8 : 6;
    return {...drawn({kind: 'bohr', num: {z: eg, e: eg}, drawn: shellsOf(eg)} as unknown as Fig, used), open: true, tell: `Hình là nguyên tử ${eg === 6 ? 'carbon' : 'oxygen'} làm ví dụ, không phải X: proton (đỏ) và electron (xanh) mang điện, neutron (xám) thì không.`};
  }
  const e = z - q;
  return drawn({kind: 'bohr', num: {z, e}, drawn: shellsOf(e)} as unknown as Fig, used);
}

// ------------------------------------------------------------------ phân tử
type Spec = [string, number, {g?: Record<number, string>; o?: Record<number, number>; side?: [number, string?, number?][]; ring?: [number, string][]; cycle?: boolean}];
/** tên (bỏ dấu) → khung: số đỉnh mạch, nhóm tại đỉnh, bậc liên kết, nhánh; dài đứng trước */
const ORGANIC: Spec[] = [
  ['trinitro ?toluene|trinitrotoluen|\\btnt\\b', 6, {ring: [[0, 'CH3'], [1, 'NO2'], [3, 'NO2'], [5, 'NO2']]}],
  ['nitro ?benzene?\\b', 6, {ring: [[0, 'NO2']]}], ['benzoic|axit benzoic', 6, {ring: [[0, 'COOH']]}], ['toluene?\\b|methyl ?benzene', 6, {ring: [[0, 'CH3']]}],
  ['phenol\\b', 6, {ring: [[0, 'OH']]}], ['aniline?\\b', 6, {ring: [[0, 'NH2']]}], ['cyclohexane?\\b|xiclohexan', 6, {cycle: true}], ['benzene?\\b|benzen\\b', 6, {ring: []}],
  ['glycerol|glixerol|glyxerol', 3, {side: [[0, 'OH'], [1, 'OH'], [2, 'OH']]}],
  ['acetic acid|axit axetic|acid axetic|axit acetic|ethanoic|ch3cooh', 2, {g: {1: 'COOH'}}],
  ['propan ?-?2 ?-?ol|isopropyl', 3, {side: [[1, 'OH']]}], ['propan ?-?1 ?-?ol|propanol|ancol propylic', 4, {g: {3: 'OH'}}],
  ['ethanol|etanol|ancol etylic|ethyl alcohol|ruou etylic|c2h5oh', 3, {g: {2: 'OH'}}], ['methanol|metanol|ancol metylic|ch3oh', 2, {g: {1: 'OH'}}],
  ['acetaldehyde|axetandehit|andehit axetic|ethanal|etanal|ch3cho', 2, {g: {1: 'CHO'}}], ['formaldehyde|fomandehit|andehit fomic|methanal|hcho', 2, {g: {1: 'O'}, o: {0: 2}}],
  ['acetone|axeton|propanone', 3, {side: [[1, 'O', 2]]}],
  ['but ?-?1 ?-?(?:ene|en)\\b', 4, {o: {0: 2}}], ['but ?-?2 ?-?(?:ene|en)\\b', 4, {o: {1: 2}}],
  ['acetylene|axetilen|ethyne|etin\\b|c2h2', 2, {o: {0: 3}}], ['ethylene|etilen|ethene|eten\\b|c2h4', 2, {o: {0: 2}}], ['propene|propen\\b|propylene|propilen|c3h6', 3, {o: {0: 2}}], ['propyne|propin\\b', 3, {o: {0: 3}}],
  ['methane|metan\\b|ch4', 1, {}], ['ethane|etan\\b|c2h6', 2, {}], ['propane|propan\\b|c3h8', 3, {}], ['butane|butan\\b', 4, {}], ['pentane|pentan\\b', 5, {}], ['hexane|hexan\\b', 6, {}],
];
function skeleton([, n, {g = {}, o = {}, side = [], ring, cycle}]: Spec): Skeleton {
  if (ring) {
    const at = (k: number, r: number) => ({x: r * Math.cos((k * Math.PI) / 3), y: r * Math.sin((k * Math.PI) / 3)});
    return {
      atoms: [...Array.from({length: 6}, (_, k) => at(k, 100)), ...ring.map(([k, gr]) => ({...at(k, 200), ...(gr === 'CH3' ? {} : {g: gr})}))],
      bonds: [...Array.from({length: 6}, (_, k): [number, number, number] => [k, (k + 1) % 6, 1]), ...ring.map(([k], i): [number, number, number] => [k, 6 + i, 1])],
      arom: [[0, 1, 2, 3, 4, 5]], unread: [],
    };
  }
  if (cycle) {
    const at = (k: number) => ({x: 100 * Math.cos((k * Math.PI) / 3), y: 100 * Math.sin((k * Math.PI) / 3)});
    return {atoms: Array.from({length: 6}, (_, k) => at(k)), bonds: Array.from({length: 6}, (_, k): [number, number, number] => [k, (k + 1) % 6, 1]), arom: [], unread: []};
  }
  const atoms: Skeleton['atoms'] = Array.from({length: n}, (_, i) => ({x: i * 87, y: i % 2 ? -50 : 0, ...(g[i] ? {g: g[i]} : {})}));
  const bonds: Skeleton['bonds'] = Array.from({length: n - 1}, (_, i) => [i, i + 1, o[i] ?? 1]);
  side.forEach(([at, gr, order]) => {
    atoms.push({x: atoms[at].x, y: atoms[at].y + (at % 2 ? -100 : 100), ...(gr ? {g: gr} : {})});
    bonds.push([at, atoms.length - 1, order ?? 1]);
  });
  return {atoms, bonds, arom: [], unread: []};
}
/** công thức hay tên của các phân tử có mô hình Lewis */
const LEWIS: [string, string][] = [
  ['H2O', 'h2o\\b|nuoc'], ['NH3', 'nh3|am+onia[ck]?\\b|a ?mo ?niac'], ['CH4', 'ch4|methane|metan\\b'], ['CO2', 'co2|carbon dioxide|cacbon dioxit|cacbonic|khi cacbonic'],
  ['SO2', 'so2|sulfur dioxide|luu huynh dioxit'], ['H2S', 'h2s\\b|hydrogen sulfide|hidro sunfua'], ['PH3', 'ph3|phosphine|photphin'], ['BF3', 'bf3|boron trifluoride'],
  ['CCl4', 'ccl4|carbon tetrachloride|cacbon tetraclorua'], ['HCN', 'hcn\\b'], ['HCl', 'hcl\\b|hydrogen chloride|hidro clorua'], ['HF', 'hf\\b|hydrogen fluoride|hidro florua'],
  ['H2', 'h2\\b|phan tu (?:khi )?(?:hidro|hydrogen)'], ['Cl2', 'cl2|phan tu (?:khi )?(?:clo|chlorine)'], ['O2', 'o2\\b|phan tu (?:khi )?(?:oxi|oxygen)'], ['N2', 'n2\\b|phan tu (?:khi )?(?:nito|nitrogen)'],
];
function molecule(p: Problem): Reading | null {
  const lewis = has(p, /cong thuc (?:lewis|electron)|lewis|dang hinh hoc|hinh hoc (?:cua )?phan tu|vsepr|goc lien ket|hinh dang (?:cua )?phan tu/);
  const struct = has(p, /cong thuc (?:cau tao|phan tu|khung|cau truc)|(?:mo hinh|cau tao|cau truc) (?:cua )?phan tu|phan tu .{0,30}(?:cau tao|mo hinh)/) || (word('vẽ|viết|dựng|cấu tạo').test(p.s) && !has(p, /phan ung|phuong trinh|tac dung/));
  if (!lewis && !struct) return null;
  if (lewis) {
    const hit = LEWIS.find(([, re]) => new RegExp(`\\b(?:${re})`).test(p.t));
    if (hit && MOLS[hit[0]]) return drawn({kind: 'lewis', num: {}, mol: hit[0]} as unknown as Fig, new Set());
    return null;
  }
  const spec = ORGANIC.find(([re]) => new RegExp(`\\b(?:${re})`).test(p.t));
  return spec ? drawn({kind: 'organic', num: {}, mol: skeleton(spec)} as unknown as Fig, new Set()) : null;
}

// ------------------------------------------------------------------ cân bằng, tốc độ, pH
function equilibrium(p: Problem): Reading | null {
  if (!has(p, /chuyen dich (?:can bang|theo chieu)|can bang chuyen dich|thuan nghich|hang so can bang|\bkc\b|le chatelier|can bang hoa hoc/)) return null;
  const used = new Set<Num>();
  if (has(p, /n2o4|no2\b|nito dioxit|nitrogen dioxide/)) {
    const bp = routeLocally('cân bằng NO2 ⇌ N2O4 chuyển dịch Le Chatelier');
    if (bp) return {bp, used, sure: 2};
  }
  const k = p.nums.find((n) => !n.fam && /(?:\bkc\b|hang so can bang(?: kc)?)\s*(?:=|bang|la)?\s*$/.test(n.before));
  let logK: number | undefined;
  if (k && k.value > 0.01 && k.value < 100) {
    logK = Number(Math.log10(k.value).toFixed(2));
    used.add(k);
  }
  return preset('CHEM_EQUILIBRIUM_GENERAL', {logK}, used);
}
function kinetics(p: Problem): Reading | null {
  if (!has(p, /toc do (?:cua )?phan ung|toc do (?:thoat )?khi|phan ung (?:xay ra )?(?:nhanh|cham)|he so (?:nhiet|van)|arrhenius|anh huong (?:cua )?.{0,40}den toc do/)) return null;
  const used = new Set<Num>();
  const t = p.nums.find((n) => n.fam === 'temp' || n.fam === 'kelvin');
  const K = t && (t.fam === 'temp' ? t.si + 273 : t.si);
  const T = K !== undefined && K >= 280 && K <= 400 ? Math.round(K) : undefined;
  if (T !== undefined) used.add(t!);
  const e = p.nums.find((n) => n.fam === 'molenergy' && /hoat hoa|\bea\b/.test(n.before) && n.si >= 30 && n.si <= 90);
  if (e) used.add(e);
  return preset('CHEM_KINETICS', {T, Ea: e?.si}, used);
}
function acid(p: Problem): Reading | null {
  if (has(p, /chuan do/)) return {bp: {...LEGACY_BLUEPRINTS.CHEM_EQUILIBRIUM_TITRATION(), meta: {}}, used: new Set(), sure: 2};
  if (!/(?<![\p{L}])pH(?![\p{L}])/u.test(p.raw) && !has(p, /dung dich dem|hang so (?:phan li|dien li) (?:acid|axit)|\bka\b/)) return null;
  if (has(p, /enzyme|enzim|amino|dat trong|cay trong/)) return null;
  const used = new Set<Num>();
  const ka = p.nums.find((n) => !n.fam && /\bka\b[^0-9]{0,15}$/.test(n.before) && n.value > 0 && n.value < 0.1);
  const pk = p.nums.find((n) => !n.fam && /pka[^0-9]{0,15}$/.test(n.before));
  let pKa: number | undefined = pk?.value;
  if (ka) pKa = Number((-Math.log10(ka.value)).toFixed(2));
  if (ka) used.add(ka);
  else if (pk) used.add(pk);
  return preset('CHEM_ACID_BASE', {pKa}, used, 1);
}

// ------------------------------------------------------------------ phương trình phản ứng
const REACT = /tac dung|phan ung|\bdot\b|nho .{0,60}(?:vao|len)|\bsuc\b|nhiet phan|\bnung\b|trung hoa|hoa tan|\btha\b|\bngam\b|dan .{0,40}qua|\bcho\b .{0,70}(?:vao|voi)|dien phan|este hoa|trang bac|len men|thuy phan|phuong trinh|\bvao (?:nuoc|dung dich|coc|ong nghiem)/;
/** câu hỏi và kết quả phía sau ("tính thể tích khí hydrogen…") không phải chất tham gia */
const ask = (p: Problem) => p.raw
  .replace(/\d[\d.,]*\s*(?:°|độ)\s*C(?!\p{L})/gu, ' ')
  .replace(/(?:,|thì)?\s*(?:thể tích|khối lượng|số mol)(?: khí)? [^.,;]*?(?:sinh ra|thu được|tạo ra|tạo thành)[^.;]*/giu, ' ')
  .replace(/(?:không có|thiếu|không tiếp xúc với|trong môi trường không có) (?:không khí|oxi|oxygen)/giu, '')
  .split(/(?<=[.?!])\s+/)
  .map((s) => s.replace(/(?<![\p{L}])(?:tính|nêu|xác định|hỏi|thu được|sinh ra|giải thích|viết phương trình và|sau phản ứng|để)(?![\p{L}])[\s\S]*$/iu, (m, i: number) => (i > 15 ? '' : m)))
  .filter((s) => !/^\s*(?:tính|nêu|xác định|hỏi|giải thích|cho biết|vì sao|tại sao)/iu.test(s))
  .join(' ')
  .replace(/\s+cộng(?![\p{L}])/giu, ' +')
  .replace(/(?<![\p{L}])tạo (?:ra|thành)(?![\p{L}])/giu, '→')
  .replace(/(đồng|sắt)\s*(?:\(\s*)?(?:hai|II)(?:\s*\))?\s+(?=s|cl|ox|hi|ni|ch|br)/giu, (_, m: string) => (m.toLowerCase() === 'đồng' ? 'đồng ' : 'sắt(II) '))
  .replace(/sắt\s*(?:\(\s*)?(?:ba|III)(?:\s*\))?\s+/giu, 'sắt(III) ');
const EQ_WORD = /→|->|=>|⟶/;
function reaction(p: Problem): Reading | null {
  if (!REACT.test(p.t) && !EQ_WORD.test(p.raw)) return null;
  const text = ask(p);
  const q = parseQuery(text);
  if (!q || !q.left.length) return null;
  const got = matchChemEquation(text) ?? (q.left.length >= 2 ? matchChemEquation(q.left.join(' + ')) : null);
  const bp = chemBlueprint(got);
  return bp ? {bp: {...bp, meta: bp.meta ?? {}}, used: new Set(), sure: q.left.length >= 2 || EQ_WORD.test(p.raw) ? 2 : 1} : null;
}

export function chem(p: Problem): Reading | null {
  // đề Lí có chữ trùng tên chất (đồng quy, chì, nước…): không phải đề Hóa
  if (/nhiet dung|can bang nhiet|nhiet do (?:khi |luc )?(?:co )?can bang|no (?:dai|khoi)(?![a-z])|j ?\/ ?\(?kg|con lac|lo xo|dao dong|dong quy|thau kinh|tieu cu|dien tro|dien ap|van toc|gia toc|tu truong|khuc xa/.test(p.t)) return null;
  if (!/dien phan|pin|cau muoi|nang luong|enthalpy|entanpi|delta h|nguyen t|\bion\b|electron|hat|lewis|phan tu|cong thuc|hinh hoc|can bang|thuan nghich|\bkc\b|toc do|arrhenius|chuan do|\bph\b|\bka\b|dung dich|phan ung|tac dung|\bdot\b|\bsuc\b|nhiet phan|\bnung\b|trung hoa|hoa tan|\btha\b|\bngam\b|\bdan\b|\bcho\b|phuong trinh|[→]|->|trang bac|len men|thuy phan|nhan biet/.test(p.t)) return null;
  return electrolysis(p) ?? galvanic(p) ?? energy(p) ?? kinetics(p) ?? equilibrium(p) ?? molecule(p) ?? atom(p) ?? acid(p) ?? reaction(p);
}
