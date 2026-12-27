/** Đề Hóa → mô hình: điện phân, pin, giản đồ năng lượng, nguyên tử, phân tử, cân bằng, tốc độ, pH và phương trình phản ứng. */
import {matchChemEquation, prettyFormula, type ChemAmount, type EquationMeta} from '../chemBalanceBlueprint';
import {SUBSTANCES, substance} from '../chemReact/substances';
import {EXTRA_NAMES} from '../chemReact/names';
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
  ['Sn', 'thiếc'], ['Pb', 'chì|lead'], ['Cu', 'đồng(?! (?:thời|hồ|phân|nghĩa))|copper'], ['Ag', 'bạc|silver'],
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
const REACT = /tac dung|phan ung|\bdot\b|nho .{0,60}(?:vao|len)|\bsuc\b|nhiet phan|\bnung\b|trung hoa|hoa tan|\btha\b|\bngam\b|dan .{0,40}(?:qua|vao)|\bcho\b .{0,70}(?:vao|voi)|dien phan|este hoa|trang bac|len men|thuy phan|phuong trinh|\bvao (?:nuoc|dung dich|coc|ong nghiem)|hap thu|\bkhu\b|\btron\b/;
/** câu hỏi và kết quả phía sau ("tính thể tích khí hydrogen…") không phải chất tham gia */
const ask = (p: Problem) => p.raw
  // "Tính khối lượng Fe thu được khi khử 16 g Fe2O3…": câu hỏi đứng trước, chuyện xảy ra đứng sau
  .replace(/(?<=^\s*|[.?!]\s+)(?:hãy )?(?:tính|xác định|hỏi)(?!\p{L})[^.?!]*?(?<!\p{L})(?:khi|để|nếu)\s+(?=(?:cho|khử|hòa tan|hoà tan|đốt|nung|nhiệt phân|dẫn|sục|trộn|ngâm|thả|trung hòa|trung hoà|hấp thụ|nhỏ|oxi hóa|oxi hoá|thủy phân|điện phân|lên men)(?!\p{L}))/giu, '')
  .replace(/\d[\d.,]*\s*(?:°|độ)\s*C(?!\p{L})/gu, ' ')
  .replace(/(?:,|thì)?\s*(?:thể tích|khối lượng|số mol)(?: khí)? [^.,;]*?(?:sinh ra|thu được|tạo ra|tạo thành)[^.;]*/giu, ' ')
  // "biết H = 1, Fe = 56", "biết có 6,5 g Zn": dữ kiện kèm theo, không phải chất của phương trình
  .replace(/[,(;]\s*(?:cho )?biết(?!\p{L})[^.?!]*/giu, ' ')
  .replace(/(?:không có|thiếu|không tiếp xúc với|trong môi trường không có) (?:không khí|oxi|oxygen)/giu, '')
  .split(/(?<=[.?!])\s+/)
  .map((s) => s.replace(/(?<![\p{L}])(?:tính|tinh(?= the tich| khoi luong)|nêu|xác định|hỏi|thu được|sinh ra|giải thích|viết phương trình và|sau phản ứng|để)(?![\p{L}])[\s\S]*$/iu, (m, i: number) => (i > 15 ? '' : m)))
  .filter((s) => !/^\s*(?:chất nào|tính|nêu|xác định|hỏi|giải thích|cho biết|vì sao|tại sao)/iu.test(s))
  .join(' ')
  .replace(/\s+cộng(?![\p{L}])/giu, ' +')
  .replace(/(?<![\p{L}])tạo (?:ra|thành)(?![\p{L}])/giu, '→')
  .replace(/(đồng|sắt)\s*(?:\(\s*)?(?:hai|II)(?:\s*\))?\s+(?=s|cl|ox|hi|ni|ch|br)/giu, (_, m: string) => (m.toLowerCase() === 'đồng' ? 'đồng ' : 'sắt(II) '))
  .replace(/sắt\s*(?:\(\s*)?(?:ba|III)(?:\s*\))?\s+/giu, 'sắt(III) ');
const EQ_WORD = /→|->|=>|⟶/;

// ------------------------------------------------------------------ sản phẩm phụ thuộc tỉ lệ mol
const ALKALI = /^(?:NaOH|KOH)$/;
/** [nhãn, câu mở đúng phản ứng]: đề cho lượng cả hai chất thì không khẳng định sẵn trường hợp nào */
function byRatio([a, b]: string[]): [string, string][] | null {
  const pair = (one: RegExp, two: RegExp): [string, string] | null => (one.test(a) && two.test(b) ? [a, b] : one.test(b) && two.test(a) ? [b, a] : null);
  let m = pair(/^(?:CO2|SO2)$/, /^(?:NaOH|KOH|Ca\(OH\)2|Ba\(OH\)2)$/);
  if (m) return [['Tạo muối trung hòa', `${m[0]} + ${m[1]} dư`], ['Tạo muối acid', `${m[0]} dư + ${m[1]}`]];
  m = pair(/^(?:AlCl3|Al2\(SO4\)3)$/, /^(?:NaOH|KOH|Ba\(OH\)2)$/) ?? pair(/^ZnSO4$/, /^NaOH$/);
  // Ba(OH)2 chỉ có dòng danh mục cho Al2(SO4)3
  if (m && !(m[0] === 'AlCl3' && m[1] === 'Ba(OH)2')) return [['Base vừa đủ hoặc thiếu: kết tủa còn lại', `${m[0]} dư + ${m[1]}`], ['Base dư: kết tủa tan', `${m[0]} + ${m[1]} dư`]];
  m = pair(/^Fe$/, /^AgNO3$/);
  if (m) return [['Fe còn dư', 'Fe dư + AgNO3'], ['AgNO3 còn dư', 'Fe + AgNO3 dư']];
  m = pair(/^H3PO4$/, ALKALI);
  if (m) {
    const M = m[1] === 'KOH' ? 'K' : 'Na';
    return [['Muối dihydrogen phosphate', `H3PO4 dư + ${m[1]}`], ['Muối hydrogen phosphate', `H3PO4 + ${m[1]} → ${M}2HPO4 + H2O`], ['Muối phosphate', `H3PO4 + ${m[1]} dư`]];
  }
  if (pair(/^Na2CO3$/, /^HCl$/)) return [['HCl thiếu: chưa thoát khí', 'Na2CO3 + HCl → NaHCO3 + NaCl'], ['HCl dư: thoát khí', 'Na2CO3 + HCl dư']];
  return null;
}
const RATIO_NOTE = 'Sản phẩm phụ thuộc tỉ lệ số mol. Em lập tỉ lệ rồi chọn; tỉ lệ ở khoảng giữa thì tạo cả hai muối.';

// ------------------------------------------------------------------ lượng chất đề cho
const fold = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
let NAMES: [Map<string, string>, Map<string, string>] | null = null;
/** tên chất (bỏ khoảng trắng) → công thức; bản có dấu và bản không dấu */
function names() {
  if (NAMES) return NAMES;
  const all: [string, string][] = [
    ...Object.entries(EXTRA_NAMES), ['đồng', 'Cu'], ['nước', 'H2O'], ['khí oxi', 'O2'], ['không khí', 'O2'], ['clo', 'Cl2'], ['khí clo', 'Cl2'], ['brom', 'Br2'],
    ...SUBSTANCES.flatMap((s) => s.aliases.map((a): [string, string] => [a, s.formula])),
  ];
  const exact = new Map<string, string>();
  const plain = new Map<string, string>();
  for (const [a, f] of all) {
    const k = a.toLowerCase().normalize('NFC').replace(/\s+/g, '');
    if (!exact.has(k)) exact.set(k, f);
    if (!plain.has(fold(k))) plain.set(fold(k), f);
  }
  return (NAMES = [exact, plain]);
}
/** chữ chỉ chất theo loại: "khí", "kết tủa", "chất rắn", "muối", "acid" */
type Kind = 'gas' | 'ppt' | 'solid' | 'salt' | 'acid';
const GENERIC: [Kind, RegExp][] = [
  ['ppt', /(?<![\p{L}])(?:kết tủa|ket tua)(?![\p{L}])/gu], ['solid', /(?<![\p{L}])(?:chất rắn|chat ran)(?![\p{L}])/gu], ['salt', /(?<![\p{L}])(?:muối|muoi)(?![\p{L}])/gu],
  ['gas', /(?<![\p{L}])(?:khí|khi(?= |$))(?![\p{L}])/gu], ['acid', /(?<![\p{L}])(?:acid|axit)(?![\p{L}])/gu],
];
type Mention = {f?: string; kind?: Kind; at: number; end: number};
export function mentions(p: Problem): Mention[] {
  const bare = p.raw.toLowerCase() === p.t;
  const [exact, plain] = names();
  const words = [...(bare ? p.t : p.s).matchAll(/[^\s,.;:?!+=→]+/g)].map((m) => ({w: m[0], at: m.index!, end: m.index! + m[0].length}));
  const out: Mention[] = [];
  for (let i = 0; i < words.length; i++) {
    let hit: (Mention & {n: number}) | undefined;
    for (let n = Math.min(5, words.length - i); n > 0 && !hit; n--) {
      const at = words[i].at;
      const end = words[i + n - 1].end;
      let k = words.slice(i, i + n).map((x) => x.w).join('');
      if (/^\(.*\)$/.test(k)) k = k.slice(1, -1);
      // công thức giữ nguyên hoa thường ("Co" khác "CO")
      const raw = p.raw.slice(at, end).replace(/^\((.*)\)$/, '$1').replace(/^\d+(?=[A-Z])/, '');
      const f = n === 1 && substance(raw) ? raw : (bare ? plain : exact).get(k);
      if (f) hit = {f, at, end, n};
    }
    if (hit) {
      out.push(hit);
      i += hit.n - 1;
    }
  }
  for (const [kind, re] of GENERIC) {
    for (const m of p.s.matchAll(re)) {
      const at = m.index!;
      const end = at + m[0].length;
      // "khí methane", "muối ăn": đã là tên riêng
      if (!out.some((o) => o.f && ((at >= o.at && at < o.end) || (o.at >= end && !p.s.slice(end, o.at).trim())))) out.push({kind, at, end});
    }
  }
  return out.sort((a, b) => a.at - b.at);
}
/** chữ được phép nằm giữa số và tên chất đứng sau ("2,479 L (đkc) khí …") */
const LEAD_IN = /^(?:\s|\(\s*(?:đkc|đktc|dkc|dktc)\s*\)|(?:ở )?(?:đkc|đktc)|(?:khí|kim loại|bột|dung dịch|dd|mạt|lá|thanh|đinh|mẩu|miếng|viên|hạt|tinh thể|chất|của|khi|kim loai|bot|dung dich)(?![\p{L}]))*$/u;
/** chữ được phép nằm giữa tên chất và số đứng sau ("zinc có khối lượng 6,5 g") */
const TRAIL = /^(?:[\s,():=]|(?:có|với|là|bằng|nặng|khối lượng|thể tích|số mol|nồng độ|loãng|đặc|dư|thu được|sinh ra|thoát ra|tạo ra|tạo thành|ở|đkc|đktc|co|voi|la|bang|khoi luong|the tich|so mol|nong do|thu duoc|sinh ra)(?![\p{L}]))*$/u;
const AMOUNT = new Set(['mass', 'volume', 'mol', 'conc', 'percent']);

/** gắn số với chất theo chữ đứng sát nó; không chắc thì bỏ, số đó vẫn nằm trong danh sách mô hình không dùng */
function amounts(p: Problem, left: string[], right: string[], ppt: string | undefined, used: Set<Num>): ChemAmount[] {
  const ms = mentions(p);
  const nums = p.nums.filter((n) => AMOUNT.has(n.fam));
  // nồng độ chen giữa thể tích và tên chất ("200 mL dung dịch 1 M HCl") không cắt liên kết
  const gap = (a: number, b: number) => nums.reduce((s, n) => (/conc|percent/.test(n.fam) && n.at >= a && n.end <= b ? s.replace(p.s.slice(n.at, n.end), ' ') : s), p.s.slice(a, b));
  const one = (list: string[]) => (list.length === 1 ? list[0] : undefined);
  const made = right.filter((f) => f !== 'H2O');
  const resolve = (m: Mention, at: number): string | undefined => {
    if (m.f) return m.f;
    const clause = p.t.slice(0, at).split(/[.;?!](?!\d)/).pop()!;
    const after = /thu duoc|sinh ra|thoat ra|tao ra|tao thanh|giai phong|bam/.test(clause);
    if (m.kind === 'ppt') return ppt;
    if (m.kind === 'acid') return one(left.filter((f) => /acid/.test(substance(f)?.cls ?? '')));
    if (m.kind === 'salt') return after ? one(made.filter((f) => substance(f)?.cls === 'muối')) : undefined;
    if (m.kind === 'gas') return one((after ? made : left).filter((f) => substance(f)?.state === 'g'));
    // "thu được … chất rắn" có thể gồm cả chất còn dư: chỉ nhận khi đề nói chất rắn sinh ra
    return /sinh ra|tao ra|tao thanh|giai phong|bam/.test(clause) ? one(made.filter((f) => substance(f)?.state === 's')) : undefined;
  };
  const dktc = /dktc|dieu kien tieu chuan/.test(p.t) || undefined;
  const formOf = (f: string, fam: string | undefined, lead: string): ChemAmount['form'] => {
    const s = substance(f);
    if (fam === 'conc' || fam === 'percent' || /dung d[iị]ch|(?<![\p{L}])dd(?![\p{L}])/u.test(lead)) return 'solution';
    return s?.state === 'g' ? 'gas' : s?.state === 'l' ? 'liquid' : s?.state === 'aq' ? 'solution' : 'solid';
  };
  const out: ChemAmount[] = [];
  for (const n of nums) {
    const next = () => ms.find((m) => m.at >= n.end && LEAD_IN.test(gap(n.end, m.at)));
    const prev = () => [...ms].reverse().find((m) => m.end <= n.at && TRAIL.test(gap(m.end, n.at)));
    const m = /conc|percent/.test(n.fam) ? prev() ?? next() : next() ?? prev();
    if (!m) continue;
    const f = resolve(m, n.at);
    if (!f) continue;
    const role = left.includes(f) ? 'reactant' : right.includes(f) ? 'product' : null;
    // lượng còn lại sau phản ứng không phải lượng ban đầu
    if (!role || (role === 'reactant' && /(?:thu duoc|con lai|con du|sau phan ung)[^.;]*$/.test(p.t.slice(0, n.at)))) continue;
    const lead = m.at >= n.end ? p.s.slice(n.end, m.at) : p.s.slice(Math.max(0, m.at - 12), m.at);
    const form = formOf(f, n.fam, lead);
    // phần trăm của chất rắn, chất khí là độ tinh khiết, hiệu suất, thành phần: chưa mô hình hóa
    if (n.fam === 'percent' && !/dung d[iị]ch|dd/.test(lead) && !['aq', 'l'].includes(substance(f)?.state ?? '')) continue;
    out.push({formula: f, form, fam: n.fam as ChemAmount['fam'], value: n.value, unit: n.text.replace(/^[^a-zA-Z%µ]+/, ''), text: n.text, role, ...(form === 'gas' && dktc ? {dktc} : {})});
    used.add(n);
  }
  if (!out.length) return out;
  // "200 mL dung dịch HCl 1 M": thể tích là của dung dịch
  for (const a of out) if (out.some((b) => b.formula === a.formula && b.form === 'solution')) a.form = 'solution';
  for (const m of ms) {
    const f = m.f ?? (m.kind === 'acid' ? resolve(m, m.at) : undefined);
    if (!f || !left.includes(f) || out.some((a) => a.formula === f)) continue;
    if (/^[\s,(]*(?:(?:loãng|đặc|nóng|loang|dac|nong)[\s,]*)*(?:dư|du)(?![\p{L}])/u.test(p.s.slice(m.end)) || /(?<![\p{L}])(?:dư|lượng dư|luong du) (?:(?:khí|dung dịch|dd|dung dich) )*$/u.test(p.s.slice(0, m.at))) {
      out.push({formula: f, form: formOf(f, undefined, p.s.slice(Math.max(0, m.at - 12), m.at)), text: 'dư', role: 'reactant'});
    }
  }
  return out;
}
function reaction(p: Problem): Reading | null {
  if (!REACT.test(p.t) && !EQ_WORD.test(p.raw)) return null;
  const text = ask(p);
  const q = parseQuery(text);
  if (!q || !q.left.length) return null;
  const got = matchChemEquation(text) ?? (q.left.length >= 2 ? matchChemEquation(q.left.join(' + ')) : null);
  const bp = chemBlueprint(got);
  if (!bp) return null;
  const used = new Set<Num>();
  const {species, reaction: full, kind} = got!.meta as EquationMeta;
  // "hòa tan 5,85 g NaCl vào nước được 500 ml": bài pha dung dịch, không phải phản ứng
  if (kind === 'hòa tan') return null;
  // trộn hai acid (hay hai base) không có sản phẩm: không phải phản ứng, không mở cân phương trình
  const lefts = species.filter((x) => x.side === 'L').map((x) => substance(x.formula)?.cls ?? '');
  if (lefts.length > 1 && !species.some((x) => x.side === 'R') && (lefts.every((c) => /^acid/.test(c)) || lefts.every((c) => /^base/.test(c)))) return null;
  const side = (s: 'L' | 'R') => species.filter((x) => x.side === s).map((x) => x.formula);
  const given = amounts(p, side('L'), side('R'), full?.visual.ppt?.formula, used);
  const sure = q.left.length >= 2 || EQ_WORD.test(p.raw) ? 2 : 1;
  const both = side('L').length === 2 && side('L').every((f) => given.some((a) => a.formula === f && /mass|volume|mol/.test(a.fam ?? '')));
  const options = both && !EQ_WORD.test(p.raw) && !/(?<!\p{L})(?:dư|du)(?!\p{L})/iu.test(text) ? byRatio(side('L')) : null;
  if (options) {
    const name = side('L').map(prettyFormula).join(' + ');
    // chỉ giữ chất tham gia: hệ số, sản phẩm đều chưa được khẳng định
    const meta = {species: species.filter((x) => x.side === 'L'), predicted: false, kind: '', solution: null, none: false, amounts: given, choose: {word: 'tỉ lệ', options: options.map(([label, t]) => ({label, text: t}))}, note: RATIO_NOTE.replace('muối.', /^(?:CO2|SO2|H3PO4)$/.test(side('L')[0]) || /^(?:CO2|SO2|H3PO4)$/.test(side('L')[1]) ? 'muối.' : 'sản phẩm.')};
    return {bp: {...bp, recognizedLatex: `\\text{${name}}`, parameters: [], socraticQuestion: 'Tỉ lệ số mol hai chất bằng bao nhiêu? Tỉ lệ đó ứng với trường hợp nào?', meta}, used, sure};
  }
  return {bp: {...bp, meta: {...bp.meta, ...(given.length ? {amounts: given} : {})}}, used, sure};
}

export function chem(p: Problem): Reading | null {
  // đề Lí có chữ trùng tên chất (đồng quy, chì, nước…): không phải đề Hóa
  if (/nhiet dung|can bang nhiet|(?:cuc|vien|mieng|khoi) nuoc da(?![a-z])|nhiet do (?:khi |luc )?(?:co )?can bang|no (?:dai|khoi)(?![a-z])|j ?\/ ?\(?kg|con lac|lo xo|dao dong|dong quy|thau kinh|tieu cu|dien tro|dien ap|van toc|gia toc|tu truong|khuc xa/.test(p.t)) return null;
  if (!/dien phan|pin|cau muoi|nang luong|enthalpy|entanpi|delta h|nguyen t|\bion\b|electron|hat|lewis|phan tu|cong thuc|hinh hoc|can bang|thuan nghich|\bkc\b|toc do|arrhenius|chuan do|\bph\b|\bka\b|dung dich|phan ung|tac dung|\bdot\b|\bsuc\b|nhiet phan|\bnung\b|trung hoa|hoa tan|\btha\b|\bngam\b|\bdan\b|\bcho\b|hap thu|\bkhu\b|\btron\b|phuong trinh|[→]|->|trang bac|len men|thuy phan|nhan biet/.test(p.t)) return null;
  return electrolysis(p) ?? galvanic(p) ?? energy(p) ?? kinetics(p) ?? equilibrium(p) ?? molecule(p) ?? atom(p) ?? acid(p) ?? reaction(p);
}
