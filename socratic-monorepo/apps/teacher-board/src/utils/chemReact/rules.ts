/**
 * Luật tổng quát (dùng khi danh mục không có phản ứng): trao đổi ion theo bảng tính tan, kim loại + acid / muối / phi kim / nước,
 * oxide + nước / acid / base, khử oxide kim loại bằng H₂ – CO – C, và một số phản ứng hữu cơ theo nhóm chức.
 * Trung thực: chỉ trả sản phẩm khi luật chắc; không chắc thì trả null để bảng nói "chưa dự đoán chắc".
 */
import {parseFormula} from '../chemEquation';
import {ANIONS, CATIONS, saltExists, saltFormula, solubility, substance, type Anion, type Cation} from './substances';

export interface RuleResult {
  products: string[];
  kind: string;
  note: string;
  cond?: string[];
}
export interface RuleNone {
  none: true;
  kind: string;
  note: string;
}

// ---------------------------------------------------------------- bảng ion của các chất
type Ion = {cat: Cation | 'H'; an: Anion};
const H_ANION_ACIDS: Record<string, string> = {HCl: 'Cl', HBr: 'Br', HI: 'I', HF: 'F', HNO3: 'NO3', HNO2: 'NO2', H2SO4: 'SO4', H2SO3: 'SO3', H2CO3: 'CO3', H3PO4: 'PO4', H2S: 'S', CH3COOH: 'CH3COO'};
const STRONG_ACIDS = new Set(['HCl', 'HBr', 'HI', 'HNO3', 'H2SO4']);
const ION_MAP = new Map<string, Ion>();
for (const c of CATIONS) for (const a of ANIONS) if (saltExists(c, a)) ION_MAP.set(saltFormula(c, a), {cat: c, an: a});
for (const [f, an] of Object.entries(H_ANION_ACIDS)) ION_MAP.set(f, {cat: 'H', an: ANIONS.find((a) => a.sym === an)!});

export const ionsOf = (f: string): Ion | undefined => ION_MAP.get(f);

const acidFormula = (an: Anion): string => Object.entries(H_ANION_ACIDS).find(([, s]) => s === an.sym)![0];
/** Sản phẩm khi ghép cation với anion (H⁺ + OH⁻ → H₂O, H₂CO₃ → CO₂ + H₂O, NH₄OH → NH₃ + H₂O). null = không tồn tại trong nước. */
function combine(cat: Cation | 'H', an: Anion): string[] | null {
  if (cat === 'H') {
    if (an.sym === 'OH') return ['H2O'];
    if (an.sym === 'CO3') return ['CO2', 'H2O'];
    if (an.sym === 'SO3') return ['SO2', 'H2O'];
    if (an.sym === 'HCO3') return ['CO2', 'H2O'];
    return [acidFormula(an)];
  }
  if (cat.sym === 'NH4' && an.sym === 'OH') return ['NH3', 'H2O'];
  if (!saltExists(cat, an)) return null;
  return [saltFormula(cat, an)];
}
const isSoluble = (f: string): boolean => {
  const io = ION_MAP.get(f);
  if (io && io.cat !== 'H') return solubility(io.cat, io.an) === 'tan';
  const s = substance(f);
  return s ? s.state === 'aq' || s.soluble === 'tan' || (s.state === 'l' && s.cls === 'carboxylic acid') : false;
};
const insoluble = (f: string): boolean => {
  const io = ION_MAP.get(f);
  if (io && io.cat !== 'H') return solubility(io.cat, io.an) !== 'tan';
  const s = substance(f);
  return !!s && s.state === 's' && s.soluble !== 'tan';
};

/** chất THAM GIA ít tan (Ca(OH)2, CaSO4) vẫn phản ứng; chỉ "không tan" thật mới chặn */
const inert = (f: string): boolean => {
  const io = ION_MAP.get(f);
  return io && io.cat !== 'H' ? solubility(io.cat, io.an) === 'không' : insoluble(f);
};

// ---------------------------------------------------------------- dãy hoạt động, hóa trị
export const ACTIVITY = ['K', 'Na', 'Li', 'Ba', 'Ca', 'Mg', 'Al', 'Mn', 'Zn', 'Cr', 'Fe', 'Ni', 'Sn', 'Pb', 'H', 'Cu', 'Hg', 'Ag', 'Pt', 'Au'];
const WATER_METALS = new Set(['K', 'Na', 'Li', 'Ba', 'Ca']);
const VAL_LOW: Record<string, number> = {Li: 1, Na: 1, K: 1, Ag: 1, Mg: 2, Ca: 2, Ba: 2, Zn: 2, Fe: 2, Ni: 2, Pb: 2, Cu: 2, Sn: 2, Mn: 2, Cr: 2, Hg: 2, Al: 3};
const VAL_HIGH: Record<string, number> = {...VAL_LOW, Fe: 3, Cr: 3};
const OXIDE: Record<string, string> = {Li: 'Li2O', Na: 'Na2O', K: 'K2O', Mg: 'MgO', Ca: 'CaO', Ba: 'BaO', Al: 'Al2O3', Zn: 'ZnO', Fe: 'Fe3O4', Cu: 'CuO', Pb: 'PbO', Ni: 'NiO', Cr: 'Cr2O3', Mn: 'MnO2', Sn: 'SnO2', Hg: 'HgO'};
const isMetal = (f: string) => f in VAL_LOW || f === 'Au' || f === 'Pt';
const cationOf = (m: string, z: number) => CATIONS.find((c) => c.sym === m && c.z === z);
const salt = (m: string, z: number, anSym: string): string | null => {
  const c = cationOf(m, z);
  const a = ANIONS.find((x) => x.sym === anSym);
  return c && a && saltExists(c, a) ? saltFormula(c, a) : null;
};

const HALOGEN_AN: Record<string, string> = {Cl2: 'Cl', Br2: 'Br', I2: 'I', F2: 'F'};

// ---------------------------------------------------------------- hữu cơ
const atomsOnly = (f: string, allowed: string[]) => {
  const at = parseFormula(f);
  return at && Object.keys(at).every((e) => allowed.includes(e)) ? at : null;
};
const sub = (n: number) => (n > 1 ? String(n) : '');
function hydrocarbonType(f: string): 'alkane' | 'alkene' | 'alkyne' | 'arene' | null {
  const s = substance(f);
  if (s && ['alkane', 'alkene', 'alkyne', 'arene'].includes(s.cls)) return s.cls as 'alkane';
  const at = atomsOnly(f, ['C', 'H']);
  if (!at || !at.C || !at.H) return null;
  if (at.H === 2 * at.C + 2) return 'alkane';
  if (at.H === 2 * at.C && at.C >= 2) return 'alkene';
  if (at.H === 2 * at.C - 2 && at.C >= 2) return 'alkyne';
  return null;
}

/** Dự đoán sản phẩm theo luật tổng quát; cond là các điều kiện người dùng đã nêu (đặc, loãng, t°, as…). */
export function ruleProducts(reactants: string[], cond: Set<string>): RuleResult | RuleNone | null {
  const R = [...new Set(reactants)];
  const has = (f: string) => R.includes(f);
  const other = (f: string) => R.find((x) => x !== f)!;

  if (R.length === 1) return null;

  // ---------- cháy hoàn toàn chất hữu cơ
  if (R.length === 2 && has('O2')) {
    const o = other('O2');
    const at = atomsOnly(o, ['C', 'H', 'O', 'N']);
    if (at && at.C && at.H) return {products: at.N ? ['CO2', 'H2O', 'N2'] : ['CO2', 'H2O'], kind: 'phản ứng cháy', note: 'chất hữu cơ cháy hoàn toàn tạo CO₂ và H₂O', cond: ['t°']};
  }
  if (R.length !== 2) return null;
  const [a, b] = R;

  // ---------- kim loại + phi kim
  for (const m of R) {
    if (!isMetal(m)) continue;
    const x = other(m);
    if (x === 'O2') {
      if (m === 'Au' || m === 'Pt' || m === 'Ag') return {none: true, kind: 'không phản ứng', note: `${m} không bị oxi hóa bởi O₂`};
      if (OXIDE[m]) return {products: [OXIDE[m]], kind: 'phản ứng hóa hợp với oxygen', note: 'kim loại tác dụng với oxygen tạo oxide', cond: ['t°']};
    }
    if (HALOGEN_AN[x]) {
      const z = x === 'I2' ? VAL_LOW[m] : VAL_HIGH[m];
      const p = z ? salt(m, z, HALOGEN_AN[x]) : null;
      if (p) return {products: [p], kind: 'phản ứng hóa hợp với halogen', note: x === 'I2' ? 'iodine oxi hóa yếu: kim loại lên hóa trị thấp' : 'halogen oxi hóa kim loại lên hóa trị cao nhất', cond: ['t°']};
    }
    if (x === 'S') {
      const z = m === 'Cu' ? 2 : VAL_LOW[m];
      const p = z ? (salt(m, z, 'S') ?? null) : null;
      if (p) return {products: [p], kind: 'phản ứng hóa hợp với lưu huỳnh', note: 'lưu huỳnh oxi hóa kim loại lên hóa trị thấp', cond: ['t°']};
    }
  }

  // ---------- kim loại + nước
  for (const m of R) {
    if (!isMetal(m) || other(m) !== 'H2O') continue;
    if (WATER_METALS.has(m)) {
      const p = salt(m, VAL_LOW[m], 'OH');
      if (p) return {products: [p, 'H2'], kind: 'phản ứng với nước', note: 'kim loại kiềm, kiềm thổ (trừ Be, Mg) tan trong nước tạo base và H₂'};
    }
    return {none: true, kind: 'không phản ứng', note: `${m} không tác dụng với nước ở nhiệt độ thường`};
  }

  // ---------- kim loại + acid không có tính oxi hóa mạnh
  for (const m of R) {
    if (!isMetal(m)) continue;
    const acid = other(m);
    const io = ION_MAP.get(acid);
    if (!io || io.cat !== 'H') continue;
    const oxidizing = acid === 'HNO3' || (acid === 'H2SO4' && cond.has('đặc'));
    if (oxidizing) return null; // để danh mục lo (sản phẩm khử phụ thuộc nồng độ)
    if (ACTIVITY.indexOf(m) > ACTIVITY.indexOf('H') || m === 'Au' || m === 'Pt') return {none: true, kind: 'không phản ứng', note: `${m} đứng sau H trong dãy hoạt động hóa học nên không đẩy được H₂ ra khỏi acid`};
    if (['CO3', 'SO3', 'S', 'NO2'].includes(io.an.sym)) return null;
    const p = salt(m, VAL_LOW[m], io.an.sym);
    if (!p) return null;
    return {products: [p, 'H2'], kind: 'phản ứng thế (kim loại + acid)', note: m === 'Fe' ? 'Fe tạo muối sắt(II) với acid không có tính oxi hóa mạnh' : 'kim loại đứng trước H đẩy H₂ ra khỏi acid'};
  }

  // ---------- kim loại + dung dịch muối
  for (const m of R) {
    if (!isMetal(m)) continue;
    const s = other(m);
    const io = ION_MAP.get(s);
    if (!io || io.cat === 'H' || io.an.sym === 'OH') continue;
    const c = io.cat;
    if (!isSoluble(s)) return {none: true, kind: 'không phản ứng', note: `${s} không tan nên không có ion để ${m} đẩy`};
    if (WATER_METALS.has(m)) return null; // tác dụng với nước trước (danh mục có các trường hợp hay gặp)
    if (c.sym === 'NH4') return null;
    if (c.sym === 'Fe' && c.z === 3) return null; // Fe³⁺ oxi hóa kim loại theo nhiều nấc: để danh mục lo
    if (ACTIVITY.indexOf(m) >= ACTIVITY.indexOf(c.sym)) return {none: true, kind: 'không phản ứng', note: `${m} hoạt động yếu hơn ${c.sym} nên không đẩy được ${c.sym} ra khỏi muối`};
    const p = salt(m, VAL_LOW[m], io.an.sym);
    if (!p) return null;
    return {products: [p, c.sym], kind: 'phản ứng thế (kim loại + muối)', note: `${m} đứng trước ${c.sym} trong dãy hoạt động nên đẩy ${c.sym} ra khỏi dung dịch muối`};
  }

  // ---------- oxide
  const oxideOf = (f: string) => {
    const at = parseFormula(f);
    if (!at || !at.O || Object.keys(at).length !== 2) return null;
    const el = Object.keys(at).find((e) => e !== 'O')!;
    return {el, n: at[el], o: at.O, z: (2 * at.O) / at[el]};
  };
  const ACID_OXIDE: Record<string, string> = {CO2: 'H2CO3', SO2: 'H2SO3', SO3: 'H2SO4', P2O5: 'H3PO4', N2O5: 'HNO3'};
  const ACID_OXIDE_AN: Record<string, string> = {CO2: 'CO3', SO2: 'SO3', SO3: 'SO4', N2O5: 'NO3'};
  if (has('H2O')) {
    const o = other('H2O');
    const ox = oxideOf(o);
    if (o in ACID_OXIDE) return {products: [ACID_OXIDE[o]], kind: 'oxide acid + nước', note: 'oxide acid tan trong nước tạo acid'};
    if (ox && WATER_METALS.has(ox.el) && Number.isInteger(ox.z)) {
      const p = salt(ox.el, ox.z, 'OH');
      if (p) return {products: [p], kind: 'oxide base + nước', note: 'oxide của kim loại kiềm, kiềm thổ tan trong nước tạo base (kiềm)'};
    }
    if (ox && VAL_LOW[ox.el]) return {none: true, kind: 'không phản ứng', note: `${o} không tác dụng với nước`};
  }
  // oxide base + acid
  for (const o of R) {
    const ox = oxideOf(o);
    const acid = other(o);
    const io = ION_MAP.get(acid);
    if (!ox || !io || io.cat !== 'H' || !VAL_HIGH[ox.el] || !Number.isInteger(ox.z)) continue;
    if (o === 'Fe3O4') return null;
    if ((ox.el === 'Fe' && ox.z === 2 && (acid === 'HNO3' || cond.has('đặc'))) || ['CO3', 'SO3', 'S'].includes(io.an.sym)) return null;
    const p = salt(ox.el, ox.z, io.an.sym);
    if (!p) return null;
    return {products: [p, 'H2O'], kind: 'oxide base + acid', note: 'oxide base tác dụng với acid tạo muối và nước'};
  }
  // oxide acid + base kiềm / oxide base
  for (const o of R) {
    if (!(o in ACID_OXIDE_AN)) continue;
    const bse = other(o);
    const io = ION_MAP.get(bse);
    if (io && io.cat !== 'H' && io.an.sym === 'OH' && (isSoluble(bse) || bse === 'Ca(OH)2')) {
      const c = io!.cat as Cation;
      const p = salt(c.sym, c.z, ACID_OXIDE_AN[o]);
      if (p) return {products: [p, 'H2O'], kind: 'oxide acid + base', note: 'oxide acid tác dụng với dung dịch base tạo muối trung hòa và nước (base dư)'};
    }
    const ox = oxideOf(bse);
    if (ox && WATER_METALS.has(ox.el)) {
      const p = salt(ox.el, ox.z, ACID_OXIDE_AN[o]);
      if (p) return {products: [p], kind: 'oxide acid + oxide base', note: 'oxide acid tác dụng với oxide base tạo muối'};
    }
  }
  // khử oxide kim loại bằng H₂, CO, C
  for (const red of ['H2', 'CO', 'C']) {
    if (!has(red)) continue;
    const o = other(red);
    const ox = oxideOf(o);
    if (!ox || !VAL_HIGH[ox.el]) continue;
    if (ACTIVITY.indexOf(ox.el) <= ACTIVITY.indexOf('Al')) return {none: true, kind: 'không phản ứng', note: `${red} không khử được oxide của kim loại mạnh (từ Al trở về trước)`};
    return {products: [ox.el, red === 'H2' ? 'H2O' : 'CO2'], kind: 'khử oxide kim loại', note: `${red} khử oxide của kim loại đứng sau Al thành kim loại ở nhiệt độ cao`, cond: ['t°']};
  }

  // ---------- trao đổi ion (acid, base, muối)
  const ia = ION_MAP.get(a);
  const ib = ION_MAP.get(b);
  if (ia && ib && !(ia.cat === 'H' && ib.cat === 'H')) {
    const ca = ia.cat;
    const cb = ib.cat;
    const sameCat = ca !== 'H' && cb !== 'H' ? ca.sym === cb.sym && ca.z === cb.z : ca === cb;
    if (sameCat || ia.an.sym === ib.an.sym) return {none: true, kind: 'không phản ứng', note: 'hai chất có chung ion nên không trao đổi'};
    const acidA = ca === 'H' ? a : cb === 'H' ? b : null;
    const solidR = [a, b].filter(inert);
    if (solidR.length) {
      // chất không tan chỉ tan trong acid mạnh khi anion là của acid yếu / dễ bay hơi hoặc là base
      const s = solidR[0];
      const io = ION_MAP.get(s)!;
      const okSolid = acidA && STRONG_ACIDS.has(acidA) && solidR.length === 1 && (['CO3', 'SO3', 'OH', 'PO4', 'F'].includes(io.an.sym) || (io.an.sym === 'S' && io.cat !== 'H' && ['Fe', 'Zn', 'Mn'].includes(io.cat.sym)));
      if (!okSolid) return {none: true, kind: 'không phản ứng', note: `${s} không tan nên không xảy ra phản ứng trao đổi${acidA ? ' (acid không hòa tan được chất này)' : ''}`};
    }
    // hydrocarbonate + base: ion HCO₃⁻ phản ứng với OH⁻, ghép đôi ion sẽ sai; để danh mục lo
    if ([ia.an.sym, ib.an.sym].includes('HCO3') && [ia.an.sym, ib.an.sym].includes('OH')) return null;
    const p1 = combine(ca, ib.an);
    const p2 = combine(cb, ia.an);
    if (!p1 || !p2) return null;
    const prods = [...new Set([...p1, ...p2])];
    const ppt = prods.filter((p) => insoluble(p) && p !== 'H2O');
    const gas = prods.filter((p) => ['CO2', 'SO2', 'H2S', 'NH3'].includes(p));
    const water = prods.includes('H2O');
    const weak = prods.filter((p) => ['CH3COOH', 'HF', 'HNO2', 'H3PO4', 'H2S'].includes(p) && acidA && STRONG_ACIDS.has(acidA));
    const strongAcidOut = prods.find((p) => STRONG_ACIDS.has(p));
    if (strongAcidOut && ppt.length && ppt.some((x) => ['CO3', 'SO3', 'S', 'OH', 'PO4'].includes(ION_MAP.get(x)?.an.sym ?? '') && !(ION_MAP.get(x)?.an.sym === 'S' && ['Cu', 'Pb', 'Ag'].includes((ION_MAP.get(x)?.cat as Cation)?.sym)))) {
      return {none: true, kind: 'không phản ứng', note: `kết tủa ${ppt.join(', ')} sẽ tan ngay trong acid mạnh ${strongAcidOut} sinh ra`};
    }
    if (!ppt.length && !gas.length && !water && !weak.length) return {none: true, kind: 'không phản ứng', note: 'sản phẩm đều tan, không có kết tủa, khí hay nước nên phản ứng trao đổi không xảy ra'};
    const kind = water && acidA && (ia.an.sym === 'OH' || ib.an.sym === 'OH') ? 'phản ứng trung hòa' : 'phản ứng trao đổi';
    const why = [ppt.length ? `tạo kết tủa ${ppt.join(', ')}` : '', gas.length ? `tạo khí ${gas.join(', ')}` : '', water && kind !== 'phản ứng trung hòa' ? 'tạo nước' : '', weak.length ? `tạo acid yếu ${weak.join(', ')}` : ''].filter(Boolean).join(', ');
    return {products: prods, kind, note: kind === 'phản ứng trung hòa' ? `acid + base → muối + nước${why ? `, ${why}` : ''}` : `điều kiện trao đổi ion được thỏa mãn: ${why}`};
  }

  // ---------- hữu cơ theo nhóm chức
  const ht = (f: string) => hydrocarbonType(f);
  for (const h of R) {
    const t = ht(h);
    const x = other(h);
    const at = parseFormula(h);
    if (!t || !at) continue;
    const n = at.C;
    if (t === 'alkane' && x === 'Br2' && !cond.has('as')) return {none: true, kind: 'không phản ứng', note: 'alkane không làm mất màu nước bromine (chỉ thế với hơi bromine khi chiếu sáng)'};
    if (t === 'alkane' && (x === 'Cl2' || x === 'Br2') && n <= 4) return {products: [`C${sub(n)}H${2 * n + 1}${x === 'Cl2' ? 'Cl' : 'Br'}`, x === 'Cl2' ? 'HCl' : 'HBr'], kind: 'phản ứng thế', note: 'alkane thế với halogen khi chiếu sáng (sản phẩm thế một lần)', cond: ['as']};
    if (t === 'alkene' && x === 'Br2') return {products: [`C${sub(n)}H${2 * n}Br2`], kind: 'phản ứng cộng', note: 'alkene làm mất màu nước bromine'};
    if (t === 'alkene' && x === 'H2') return {products: [`C${sub(n)}H${2 * n + 2}`], kind: 'phản ứng cộng', note: 'cộng hydrogen có xúc tác Ni', cond: ['t°', 'xt:Ni']};
    if (t === 'alkene' && (x === 'HBr' || x === 'HCl')) return {products: [`C${sub(n)}H${2 * n + 1}${x === 'HBr' ? 'Br' : 'Cl'}`], kind: 'phản ứng cộng', note: 'cộng HX (alkene bất đối xứng theo quy tắc Markovnikov)'};
    if (t === 'alkyne' && x === 'Br2') return {products: [`C${sub(n)}H${2 * n - 2}Br4`], kind: 'phản ứng cộng', note: 'alkyne cộng tối đa 2 phân tử Br₂ (nước bromine mất màu)'};
    if (t === 'alkyne' && x === 'H2') return {products: [`C${sub(n)}H${2 * n + 2}`], kind: 'phản ứng cộng', note: 'cộng hydrogen hoàn toàn (xúc tác Ni)', cond: ['t°', 'xt:Ni']};
  }
  // alcohol / carboxylic acid theo đuôi công thức
  const tail = (f: string, t: string) => f.endsWith(t) && f.length > t.length;
  for (const r of R) {
    const x = other(r);
    if (tail(r, 'COOH')) {
      const base = r.slice(0, -4);
      if (x === 'NaOH' || x === 'KOH') return {products: [`${base}COO${x === 'NaOH' ? 'Na' : 'K'}`, 'H2O'], kind: 'phản ứng trung hòa', note: 'carboxylic acid tác dụng với base'};
      if (x === 'Na' || x === 'K') return {products: [`${base}COO${x}`, 'H2'], kind: 'phản ứng thế', note: 'carboxylic acid tác dụng với kim loại kiềm giải phóng H₂'};
      if (x === 'Na2CO3' || x === 'NaHCO3' || x === 'K2CO3') return {products: [`${base}COO${x.startsWith('K') ? 'K' : 'Na'}`, 'CO2', 'H2O'], kind: 'phản ứng trao đổi', note: 'carboxylic acid mạnh hơn carbonic acid: sủi bọt CO₂'};
    }
    if (tail(r, 'OH') && !tail(r, 'COOH') && atomsOnly(r, ['C', 'H', 'O']) && (x === 'Na' || x === 'K')) return {products: [`${r.slice(0, -2)}O${x}`, 'H2'], kind: 'phản ứng thế', note: 'alcohol tác dụng với kim loại kiềm giải phóng H₂'};
  }
  return null;
}
