/**
 * Từ một phản ứng (chất tham gia, sản phẩm, điều kiện, gợi ý của danh mục) → mô tả thí nghiệm để vẽ:
 * dụng cụ, màu dung dịch trước/sau, chất rắn tan dần, kết tủa (màu), khí (màu, mùi), kim loại bám, ngọn lửa, khói, nhiệt;
 * cùng câu hiện tượng tự viết khi danh mục không ghi, và ΔH ước tính từ ΔfH° chuẩn (chỉ khi đủ số liệu).
 */
import {hexOf} from './colors';
import {solidColorOf, substance, type Phase} from './substances';

export type Setup = 'tube' | 'beaker' | 'burn' | 'heat' | 'electro' | 'gas' | 'poly';
export interface Visual {
  setup: Setup;
  /** có dung dịch / chất lỏng trong dụng cụ */
  liquid: boolean;
  liquidFrom: string | null;
  liquidTo: string | null;
  liquidFromName?: string;
  liquidToName?: string;
  /** chất rắn ban đầu (bị tan / đổi màu) */
  solid?: {formula: string; color: string; colorName: string; consumed: boolean; excess?: boolean};
  /** màu chất rắn sau phản ứng (nung, khử oxide) */
  solidTo?: {formula: string; color: string; colorName: string};
  deposit?: {formula: string; color: string; colorName: string};
  ppt?: {formula: string; color: string; colorName: string};
  gas?: {formula: string; color: string | null; colorName: string; smell?: string};
  gasIn?: {formula: string; color: string | null};
  /** mọi khí sinh ra (điện phân: khí ở cathode và anode) */
  gases: {formula: string; color: string | null}[];
  /** dung dịch thứ hai nhỏ vào (ống nghiệm) */
  drop?: {formula: string; color: string | null};
  flame?: string;
  smoke?: string;
  light: boolean;
  /** có đun nóng (đèn cồn dưới dụng cụ) */
  heated?: boolean;
  /**
   * Chất lỏng / chất rắn không tan tách lớp: ester, chất béo, hydrocarbon thơm nổi trên dung dịch nước.
   * `appear` = lớp sinh ra dần, `vanish` = lớp tan dần, `stay` = còn nguyên, `soap` = lớp xà phòng rắn nổi lên
   */
  layer?: {formula: string; color: string; mode: 'appear' | 'vanish' | 'stay' | 'soap'};
  heat: 'exo' | 'endo' | 'none';
  /** độ tăng nhiệt độ minh họa trên nhiệt kế (°C) */
  tempDelta: number;
  /** trùng hợp / trùng ngưng / tạo liên kết peptide: các mắt xích nối thành mạch, chất nhỏ tách ra */
  poly?: {monomers: string[]; product: string; byproduct?: string};
}

const SUBD = '₀₁₂₃₄₅₆₇₈₉';
export const pretty = (f: string) => f.replace(/\d+/g, (m) => [...m].map((d) => SUBD[Number(d)]).join('')).replace(/([)\]])n$/, '$1ₙ');

const METALS = new Set(['Li', 'Na', 'K', 'Mg', 'Ca', 'Ba', 'Al', 'Zn', 'Fe', 'Cu', 'Ag', 'Au', 'Pb', 'Sn', 'Ni', 'Cr', 'Mn', 'Hg', 'Pt']);

export interface ReactionCore {
  left: string[];
  right: string[];
  coefs: number[] | null;
  cond: string[];
  kind: string;
  hints: Record<string, string>;
  none: boolean;
}

const stateOf = (f: string): Phase | undefined => substance(f)?.state;
const nameColor = (f: string) => {
  const s = substance(f);
  return s ? s.color : 'không màu';
};

/** Chọn dụng cụ thí nghiệm. */
function chooseSetup(r: ReactionCore): Setup {
  const h = r.hints.setup as Setup | undefined;
  if (h) return h;
  const c = r.cond.join(',');
  if (/đp/.test(c)) return 'electro';
  const L = r.left;
  const st = L.map(stateOf);
  if (/cháy/.test(r.kind) || ((L.includes('O2') || L.includes('Cl2')) && L.some((f) => METALS.has(f) || f === 'S' || f === 'P' || f === 'C'))) return 'burn';
  if (st.every((s) => s === 'g')) return 'gas';
  if (L.length === 1 && /t°/.test(c)) return 'heat';
  if (st.some((s) => s === 'aq' || s === 'l')) return 'tube';
  if (/t°/.test(c)) return 'heat';
  return 'tube';
}

function hfFor(f: string, aqueous: boolean): number | undefined {
  const s = substance(f);
  if (!s?.hf) return undefined;
  const hf = s.hf;
  if (s.state === 'g') return hf.g;
  if (f === 'H2O') return hf.l;
  if (aqueous && (s.state === 'aq' || s.soluble === 'tan') && hf.aq != null) return hf.aq;
  if (!aqueous && hf.s != null) return hf.s;
  return hf[s.state] ?? hf.aq ?? hf.s ?? hf.l;
}

/** ΔH (kJ, theo hệ số đã cân bằng) từ ΔfH° chuẩn; undefined nếu thiếu số liệu của bất kì chất nào. */
export function reactionEnthalpy(r: ReactionCore, setup: Setup): number | undefined {
  if (!r.coefs || r.none || !r.right.length) return undefined;
  const aqueous = setup === 'tube' || setup === 'beaker' || (setup === 'electro' && r.left.includes('H2O'));
  let sum = 0;
  const all = [...r.left.map((f) => ({f, sign: -1})), ...r.right.map((f) => ({f, sign: 1}))];
  for (let i = 0; i < all.length; i++) {
    const v = hfFor(all[i].f, aqueous);
    if (v == null) return undefined;
    sum += all[i].sign * r.coefs[i] * v;
  }
  return Math.round(sum * 10) / 10;
}

export function deriveVisual(r: ReactionCore): {visual: Visual; dH?: number} {
  const setup = chooseSetup(r);
  const H = r.hints;
  const L = r.left;
  const P = r.right;
  const aqLike = (f: string) => {
    const s = stateOf(f);
    return s === 'aq' || s === 'l';
  };
  const liquid = setup === 'tube' || setup === 'beaker' || setup === 'electro' ? L.some(aqLike) || setup === 'electro' || !!H.from : false;
  const colored = (fs: string[]) => fs.map((f) => substance(f)).find((s) => s && (s.state === 'aq' || s.soluble === 'tan' || s.formula === 'Br2' || s.formula === 'I2') && !['không màu', 'trắng'].includes(s.aqColor ?? s.color));
  const fromS = colored(L);
  const toS = colored(P.filter((f) => f !== 'H2O'));
  const fromName = H.from ?? (fromS ? (fromS.aqColor ?? fromS.color) : 'không màu');
  const toName = H.to ?? (toS ? (toS.aqColor ?? toS.color) : fromS && L.includes(fromS.formula) ? 'không màu' : fromName);

  // chất tan được đem dùng ở dạng dung dịch (thuốc tím, glucose…): không vẽ thành mẩu rắn "tan dần"
  const inSolution = (f: string) => !METALS.has(f) && substance(f)?.soluble === 'tan' && (!!H.from || !!H.gasin || L.some((g) => g !== f && stateOf(g) === 'aq'));
  const solidF = H.solid ?? L.find((f) => stateOf(f) === 's' && !inSolution(f) && !(setup === 'burn' && f !== 'S' && f !== 'C' && f !== 'P' && !METALS.has(f)));
  const solidS = solidF ? substance(solidF) : undefined;
  const solid = solidF
    ? {formula: solidF, colorName: solidS ? solidColorOf(solidS) : 'xám', color: hexOf(solidS ? solidColorOf(solidS) : 'xám') ?? '#9CA3AF', consumed: !P.includes(solidF)}
    : undefined;

  const depF = H.deposit ?? (setup === 'tube' && solidF && METALS.has(solidF) ? P.find((f) => METALS.has(f) && f !== solidF) : undefined);
  const deposit = depF ? {formula: depF, colorName: nameColor(depF), color: hexOf(nameColor(depF)) ?? '#9CA3AF'} : undefined;

  const layer = layerOf(r, setup);
  const pptF = H.ppt ?? (setup === 'tube' || setup === 'beaker' || setup === 'gas' ? P.find((f) => f !== depF && f !== layer?.formula && !METALS.has(f) && stateOf(f) === 's' && f !== 'C' && f !== 'I2') : undefined); // I₂ sinh ra tan trong dung dịch muối iodide (vàng nâu)
  const pptS = pptF ? substance(pptF) : undefined;
  const ppt = pptF ? {formula: pptF, colorName: pptS?.color ?? 'trắng', color: hexOf(pptS?.color ?? 'trắng') ?? '#F5F5F4'} : undefined;

  // tráng bạc: NH₃ sinh ra tan lại trong dung dịch, không thấy khí
  const gasF = H.gas ?? P.find((f) => stateOf(f) === 'g' && f !== 'H2O' && !(f === 'NH3' && P.includes('Ag')));
  const gasS = gasF ? substance(gasF) : undefined;
  const gas = gasF && setup !== 'gas' ? {formula: gasF, colorName: gasS?.color ?? 'không màu', color: hexOf(gasS?.color), smell: gasS?.smell} : undefined;
  const gasIn = H.gasin ? {formula: H.gasin, color: hexOf(substance(H.gasin)?.color)} : undefined;

  const solidToF = H.solidto ?? (setup === 'heat' || setup === 'burn' ? P.find((f) => stateOf(f) === 's' || (METALS.has(f) && f !== 'Hg')) : undefined);
  const solidToS = solidToF ? substance(solidToF) : undefined;
  const solidTo = solidToF ? {formula: solidToF, colorName: solidToS ? solidColorOf(solidToS) : 'xám', color: hexOf(solidToS ? solidColorOf(solidToS) : 'xám') ?? '#9CA3AF'} : undefined;

  const drop = setup === 'tube' || setup === 'beaker' ? (() => {
    const aqs = L.filter((f) => aqLike(f) && f !== solidF && f !== H.gasin && f !== 'H2O');
    if (aqs.length < 2) return undefined;
    const f = aqs[1];
    return {formula: f, color: hexOf(substance(f)?.aqColor ?? substance(f)?.color)};
  })() : undefined;

  const dH = reactionEnthalpy(r, setup);
  let heat: Visual['heat'] = 'none';
  if (H.heat === 'exo' || H.heat === 'endo') heat = H.heat;
  else if (dH != null) heat = dH < -15 ? 'exo' : dH > 15 ? 'endo' : 'none';
  else if (/cháy|nhiệt nhôm|trung hòa/.test(r.kind) || setup === 'burn') heat = 'exo';
  else if (/phân hủy|điện phân/.test(r.kind)) heat = 'endo';
  const tempDelta = r.none ? 0 : heat === 'exo' ? Math.min(60, Math.max(6, Math.round(Math.abs(dH ?? 120) / 12))) : heat === 'endo' && setup !== 'heat' && setup !== 'electro' ? -Math.min(12, Math.max(3, Math.round(Math.abs(dH ?? 40) / 10))) : 0;

  return {
    visual: {
      setup,
      liquid,
      liquidFrom: liquid ? hexOf(fromName) : null,
      liquidTo: liquid ? hexOf(toName) : null,
      liquidFromName: fromName,
      liquidToName: toName,
      solid,
      solidTo: solidTo && solid && solidTo.formula !== solid.formula ? solidTo : solidTo && !solid ? solidTo : undefined,
      deposit,
      ppt,
      gas,
      gasIn,
      gases: P.filter((f) => stateOf(f) === 'g' && f !== 'H2O').map((f) => ({formula: f, color: hexOf(substance(f)?.color)})),
      drop,
      flame: H.flame ? (hexOf(H.flame) ?? '#F59E0B') : setup === 'burn' ? '#F59E0B' : undefined,
      smoke: H.smoke ? (hexOf(H.smoke) ?? '#E7E5E4') : undefined,
      light: 'light' in H,
      heated: !r.none && r.cond.includes('t°'),
      layer,
      heat,
      tempDelta,
      poly: setup === 'poly' ? {monomers: L, product: P.find((f) => f !== 'H2O') ?? P[0], byproduct: P.includes('H2O') ? 'H2O' : undefined} : undefined,
    },
    dH,
  };
}

/** Lớp không tan nhìn thấy được (chỉ những trường hợp chắc chắn: chất béo, ester, benzene / toluene trong ống nghiệm, cốc). */
function layerOf(r: ReactionCore, setup: Setup): Visual['layer'] {
  if (setup !== 'tube' && setup !== 'beaker') return undefined;
  const cls = (f: string) => substance(f)?.cls;
  const of = (f: string, mode: NonNullable<Visual['layer']>['mode']) => ({formula: f, color: hexOf(substance(f)?.color) ?? '#FDE68A', mode});
  const oily = r.left.find((f) => cls(f) === 'chất béo' || cls(f) === 'ester' || cls(f) === 'arene');
  if (r.none) return oily ? of(oily, 'stay') : undefined;
  if (oily && /xà phòng hóa/.test(r.kind) && cls(oily) === 'chất béo') {
    const soap = r.right.find((f) => cls(f) === 'muối');
    return soap ? of(soap, 'soap') : of(oily, 'vanish');
  }
  if (oily && /xà phòng hóa|thủy phân/.test(r.kind) && cls(oily) !== 'arene') return of(oily, 'vanish');
  const ester = r.right.find((f) => cls(f) === 'ester');
  return ester ? of(ester, 'appear') : undefined;
}

export interface Phenomenon {
  kind: 'color' | 'ppt' | 'gas' | 'deposit' | 'layer' | 'solid' | 'flame' | 'light' | 'smoke' | 'heat' | 'smell' | 'none';
  text: string;
  /** ô màu trước → sau (mã màu; null = không màu) */
  from?: string | null;
  to?: string | null;
}

/** Danh sách hiện tượng ngắn để đọc nhanh trên bảng: chỉ lấy từ mô tả thí nghiệm, không thêm điều dữ liệu không có. */
export function phenomena(v: Visual, none: boolean, dH?: number, kind = ''): Phenomenon[] {
  if (kind === 'hòa tan') return [{kind: 'none', text: 'Chất tan dần vào nước thành dung dịch đồng nhất, không sinh ra chất mới'}];
  if (none) return [{kind: 'none', text: 'Không có phản ứng: không thấy thay đổi'}];
  const out: Phenomenon[] = [];
  const color = (c: string) => (c === 'không màu' ? 'không màu' : `màu ${c}`);
  if (v.liquid && v.liquidFromName && v.liquidToName && v.liquidFromName !== v.liquidToName) out.push({kind: 'color', text: `Dung dịch: ${color(v.liquidFromName)} → ${color(v.liquidToName)}`, from: v.liquidFrom, to: v.liquidTo});
  if (v.ppt) out.push({kind: 'ppt', text: `Kết tủa ${v.ppt.colorName} ${pretty(v.ppt.formula)}`, to: v.ppt.color});
  if (v.gas) out.push({kind: 'gas', text: `Khí ${pretty(v.gas.formula)} thoát ra, ${v.gas.colorName === 'không màu' ? 'không màu' : `màu ${v.gas.colorName}`}`, to: v.gas.color});
  const smells = [...new Set([v.gas?.formula, v.layer?.mode === 'appear' ? v.layer.formula : undefined].filter((f): f is string => !!f))];
  for (const f of smells) {
    const s = substance(f);
    if (s?.smell) out.push({kind: 'smell', text: `${pretty(f)}: ${s.smell}${s.hazard ? ` (${s.hazard})` : ''}`});
  }
  if (v.solid?.consumed && (v.setup === 'tube' || v.setup === 'beaker') && v.layer?.formula !== v.solid.formula) out.push({kind: 'solid', text: `${pretty(v.solid.formula)} tan dần`, from: v.solid.color});
  if (v.solidTo) out.push({kind: 'solid', text: `Chất rắn thành màu ${v.solidTo.colorName} (${pretty(v.solidTo.formula)})`, from: v.solid?.color, to: v.solidTo.color});
  if (v.deposit) out.push({kind: 'deposit', text: `${pretty(v.deposit.formula)} màu ${v.deposit.colorName} bám vào`, to: v.deposit.color});
  if (v.layer) out.push({kind: 'layer', text: v.layer.mode === 'soap' ? 'Lớp xà phòng rắn nổi lên trên' : v.layer.mode === 'appear' ? `Tách lớp: ${pretty(v.layer.formula)} nổi trên mặt` : v.layer.mode === 'vanish' ? `Lớp ${pretty(v.layer.formula)} tan dần` : `Tách hai lớp, ${pretty(v.layer.formula)} nổi trên`, to: v.layer.color});
  if (v.flame) out.push({kind: 'flame', text: 'Có ngọn lửa', to: v.flame});
  if (v.light) out.push({kind: 'light', text: 'Phát sáng chói'});
  if (v.smoke) out.push({kind: 'smoke', text: 'Có khói', to: v.smoke});
  if (v.heat !== 'none') out.push({kind: 'heat', text: `${v.heat === 'exo' ? 'Tỏa nhiệt' : 'Thu nhiệt'}${dH != null ? ` (ΔH ≈ ${dH.toLocaleString('vi-VN')} kJ)` : ''}`});
  return out;
}

const displayName = (f: string) => {
  const s = substance(f);
  return s ? `${pretty(f)}` : pretty(f);
};

/** Câu hiện tượng tự viết từ mô tả thí nghiệm (dùng khi danh mục không ghi). */
export function autoObservations(r: ReactionCore, v: Visual): string[] {
  if (r.none) return [];
  const out: string[] = [];
  if (v.setup === 'burn' || (v.setup === 'gas' && /cháy/.test(r.kind))) {
    const fuel = v.solid?.formula ?? r.left.find((f) => f !== 'O2' && f !== 'Cl2');
    out.push(`${fuel ? displayName(fuel) : 'Chất'} cháy${v.light ? ' sáng chói' : ''}, tỏa nhiều nhiệt; tạo ${r.right.map(displayName).join(' và ')}`);
    if (r.right.includes('CO2')) out.push('Khí sinh ra làm vẩn đục nước vôi trong (CO₂)');
    return out;
  }
  if (v.solid && v.solid.consumed && (v.setup === 'tube' || v.setup === 'beaker')) out.push(`${displayName(v.solid.formula)} tan dần`);
  if (v.solidTo && v.solid && v.setup === 'heat') out.push(`Chất rắn chuyển từ màu ${v.solid.colorName} sang màu ${v.solidTo.colorName} (${displayName(v.solidTo.formula)})`);
  if (v.gas) out.push(`${v.setup === 'heat' ? 'Có khí' : 'Sủi bọt khí'} ${displayName(v.gas.formula)} ${v.gas.colorName === 'không màu' ? 'không màu' : `màu ${v.gas.colorName}`}${v.gas.smell ? `, ${v.gas.smell}` : ''}`);
  if (v.ppt) out.push(`Xuất hiện kết tủa ${v.ppt.colorName} ${displayName(v.ppt.formula)}`);
  if (v.deposit) out.push(`Có ${displayName(v.deposit.formula)} màu ${v.deposit.colorName} bám vào bề mặt kim loại`);
  if (v.liquid && v.liquidFromName && v.liquidToName && v.liquidFromName !== v.liquidToName) out.push(v.liquidToName === 'không màu' ? `Dung dịch nhạt dần rồi mất màu ${v.liquidFromName}` : v.liquidFromName === 'không màu' ? `Dung dịch chuyển sang màu ${v.liquidToName}` : `Dung dịch chuyển từ màu ${v.liquidFromName} sang màu ${v.liquidToName}`);
  if (v.smoke) out.push('Có khói bay lên');
  if (!out.length) out.push('Không có hiện tượng dễ quan sát; nhận biết sản phẩm bằng thuốc thử hoặc đo nhiệt độ');
  return out;
}
