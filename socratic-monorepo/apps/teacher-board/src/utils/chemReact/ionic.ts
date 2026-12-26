/**
 * Phương trình ion đầy đủ và ion thu gọn cho phản ứng trong dung dịch nước.
 * Quy ước SGK: chỉ viết dạng ion các chất điện li mạnh tan trong nước (acid mạnh, kiềm, muối tan); giữ dạng phân tử
 * chất kết tủa, chất khí, nước, chất điện li yếu (CH₃COOH, HF, H₂S, H₃PO₄…), oxide, kim loại, phức chất ít phân li, chất hữu cơ.
 * H₂SO₄ đặc viết dạng phân tử. Ion có mặt ở cả hai vế (ion không tham gia) được lược bỏ, rồi chia cho ước chung.
 */
import {ionsOf} from './rules';
import {solubility, substance} from './substances';
import {pretty} from './visual';

type Ions = [string, number][];

const STRONG_ACID: Record<string, Ions> = {
  HCl: [['H+', 1], ['Cl-', 1]],
  HBr: [['H+', 1], ['Br-', 1]],
  HI: [['H+', 1], ['I-', 1]],
  HNO3: [['H+', 1], ['NO3-', 1]],
  H2SO4: [['H+', 2], ['SO4 2-', 1]],
};
const MANUAL: Record<string, Ions> = {
  NaHSO4: [['Na+', 1], ['H+', 1], ['SO4 2-', 1]],
  KMnO4: [['K+', 1], ['MnO4-', 1]],
  K2MnO4: [['K+', 2], ['MnO4 2-', 1]],
  K2Cr2O7: [['K+', 2], ['Cr2O7 2-', 1]],
  K2CrO4: [['K+', 2], ['CrO4 2-', 1]],
  Na2CrO4: [['Na+', 2], ['CrO4 2-', 1]],
  NaClO: [['Na+', 1], ['ClO-', 1]],
  KClO: [['K+', 1], ['ClO-', 1]],
  KClO3: [['K+', 1], ['ClO3-', 1]],
  KSCN: [['K+', 1], ['SCN-', 1]],
  Na2SiO3: [['Na+', 2], ['SiO3 2-', 1]],
  NaAlO2: [['Na+', 1], ['AlO2-', 1]],
  KAlO2: [['K+', 1], ['AlO2-', 1]],
  Na2ZnO2: [['Na+', 2], ['ZnO2 2-', 1]],
  NaCrO2: [['Na+', 1], ['CrO2-', 1]],
  'Na[Al(OH)4]': [['Na+', 1], ['[Al(OH)4]-', 1]],
  'K[Al(OH)4]': [['K+', 1], ['[Al(OH)4]-', 1]],
  'Ba[Al(OH)4]2': [['Ba 2+', 1], ['[Al(OH)4]-', 2]],
  'Na2[Zn(OH)4]': [['Na+', 2], ['[Zn(OH)4]2-', 1]],
  'Na[Cr(OH)4]': [['Na+', 1], ['[Cr(OH)4]-', 1]],
  '[Cu(NH3)4]SO4': [['[Cu(NH3)4] 2+', 1], ['SO4 2-', 1]],
  '[Cu(NH3)4](OH)2': [['[Cu(NH3)4] 2+', 1], ['OH-', 2]],
  '[Zn(NH3)4](OH)2': [['[Zn(NH3)4] 2+', 1], ['OH-', 2]],
  '[Ag(NH3)2]OH': [['[Ag(NH3)2]+', 1], ['OH-', 1]],
  '[Ag(NH3)2]Cl': [['[Ag(NH3)2]+', 1], ['Cl-', 1]],
  '[Ag(NH3)2]NO3': [['[Ag(NH3)2]+', 1], ['NO3-', 1]],
  NaHSO3: [['Na+', 1], ['HSO3-', 1]],
  NaH2PO4: [['Na+', 1], ['H2PO4-', 1]],
  Na2HPO4: [['Na+', 2], ['HPO4 2-', 1]],
  CrCl3: [['Cr 3+', 1], ['Cl-', 3]],
  CrCl2: [['Cr 2+', 1], ['Cl-', 2]],
  'Cr2(SO4)3': [['Cr 3+', 2], ['SO4 2-', 3]],
  NiCl2: [['Ni 2+', 1], ['Cl-', 2]],
  SnCl2: [['Sn 2+', 1], ['Cl-', 2]],
  CH3NH3Cl: [['CH3NH3+', 1], ['Cl-', 1]],
  C6H5NH3Cl: [['C6H5NH3+', 1], ['Cl-', 1]],
  C6H5ONa: [['Na+', 1], ['C6H5O-', 1]],
  CH3COONH4: [['NH4+', 1], ['CH3COO-', 1]],
  HCOONa: [['Na+', 1], ['HCOO-', 1]],
  C2H5ONa: [['Na+', 1], ['C2H5O-', 1]],
  FeBr3: [['Fe 3+', 1], ['Br-', 3]],
  AlBr3: [['Al 3+', 1], ['Br-', 3]],
};

/** quy ước khóa ion: điện tích 1 viết liền ("NH4+"), điện tích lớn hơn có dấu cách ("Fe 3+", "SO4 2-") để không lẫn với chỉ số */
const ionName = (sym: string, z: number, sign: '+' | '-') => (z === 1 ? `${sym}${sign}` : `${sym} ${z}${sign}`);

/** Các ion khi chất tan và phân li mạnh trong nước; null = giữ dạng phân tử. */
export function ionsOfSpecies(f: string, opts: {concH2SO4?: boolean; product?: boolean} = {}): Ions | null {
  if (f === 'H2SO4' && opts.concH2SO4) return null;
  if (STRONG_ACID[f]) return STRONG_ACID[f];
  if (MANUAL[f]) return MANUAL[f];
  // muối sodium/potassium của acid hữu cơ: XCOONa → Na⁺ + XCOO⁻
  const carbox = /^(.+COO)(Na|K)$/.exec(f);
  if (carbox && /C/.test(carbox[1]) && !ionsOf(f)) return [[`${carbox[2]}+`, 1], [`${carbox[1]}-`, 1]];
  const io = ionsOf(f);
  if (!io || io.cat === 'H') return null;
  const c = io.cat;
  // Ca(OH)₂ ít tan: chất tham gia (nước vôi trong) viết ion, sản phẩm thì coi là kết tủa
  if (f === 'Ca(OH)2') return opts.product ? null : [['Ca 2+', 1], ['OH-', 2]];
  if (solubility(c, io.an) !== 'tan') return null;
  const g = (a: number, b: number): number => (b === 0 ? a : g(b, a % b));
  const k = g(c.z, io.an.z);
  return [
    [ionName(c.sym, c.z, '+'), io.an.z / k],
    [ionName(io.an.sym, io.an.z, '-'), c.z / k],
  ];
}

export interface IonicEquation {
  /** dạng ion đầy đủ */
  full: string;
  /** dạng ion thu gọn */
  net: string;
  /** các ion không tham gia phản ứng (bị lược bỏ) */
  spectators: string[];
}

const SUP: Record<string, string> = {'0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '+': '⁺', '-': '⁻'};
/** "SO4 2-" → "SO₄²⁻", "Fe 3+" → "Fe³⁺", "NH4+" → "NH₄⁺", "[Al(OH)4]-" → "[Al(OH)₄]⁻" */
export function prettyIon(ion: string): string {
  const m = /^(.*)\s(\d+)([+-])$/.exec(ion);
  if (m) return `${pretty(m[1])}${[...m[2], m[3]].map((c) => SUP[c]).join('')}`;
  const one = /^(.*)([+-])$/.exec(ion);
  return one ? `${pretty(one[1])}${SUP[one[2]]}` : pretty(ion);
}

const gcdAll = (xs: number[]) => xs.reduce((a, b) => {
  const g = (x: number, y: number): number => (y === 0 ? x : g(y, x % y));
  return g(a, b);
}, 0);

/** Lập phương trình ion; null nếu không phải phản ứng trong dung dịch hoặc không có chất nào phân li. */
export function ionicEquation(left: string[], right: string[], coefs: number[] | null, opts: {aqueous: boolean; concH2SO4?: boolean; ppt?: Set<string>; gas?: Set<string>}): IonicEquation | null {
  if (!opts.aqueous || !coefs || !right.length) return null;
  type Term = {key: string; n: number; ion: boolean};
  const side = (fs: string[], cs: number[], product: boolean): Term[] => {
    const out: Term[] = [];
    const add = (key: string, n: number, ion: boolean) => {
      const t = out.find((x) => x.key === key);
      if (t) t.n += n;
      else out.push({key, n, ion});
    };
    fs.forEach((f, i) => {
      const ions = ionsOfSpecies(f, {concH2SO4: opts.concH2SO4, product});
      if (ions) for (const [ion, k] of ions) add(ion, k * cs[i], true);
      else add(f, cs[i], false);
    });
    return out;
  };
  const L = side(left, coefs.slice(0, left.length), false);
  const R = side(right, coefs.slice(left.length), true);
  if (![...L, ...R].some((t) => t.ion)) return null;
  const fmt = (ts: Term[]) =>
    ts
      .filter((t) => t.n > 0)
      .map((t) => `${t.n > 1 ? t.n : ''}${t.ion ? prettyIon(t.key) : pretty(t.key)}${!t.ion && opts.ppt?.has(t.key) ? '↓' : ''}${!t.ion && opts.gas?.has(t.key) ? '↑' : ''}`)
      .join(' + ');
  const full = `${fmt(L)} → ${fmt(R)}`;
  // lược ion không tham gia
  const spectators: string[] = [];
  const L2 = L.map((t) => ({...t}));
  const R2 = R.map((t) => ({...t}));
  for (const a of L2) {
    const b = R2.find((x) => x.key === a.key && x.ion && a.ion);
    if (!b) continue;
    const m = Math.min(a.n, b.n);
    a.n -= m;
    b.n -= m;
    if (m > 0) spectators.push(prettyIon(a.key));
  }
  const live = [...L2, ...R2].filter((t) => t.n > 0);
  if (!live.length || !L2.some((t) => t.n > 0) || !R2.some((t) => t.n > 0)) return null;
  const g = gcdAll(live.map((t) => t.n)) || 1;
  for (const t of [...L2, ...R2]) t.n /= g;
  return {full, net: `${fmt(L2)} → ${fmt(R2)}`, spectators};
}
