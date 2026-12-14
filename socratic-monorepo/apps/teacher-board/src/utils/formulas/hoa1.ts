import {aminoCharge, arrhenius, bufferPH, boilingPoint, eaEff, energyProfile, isoelectric, logQ, strongAcidPH, weakAcidPH} from '../presets/hoaCurve';
import {ft, nf, t, V} from './dsl';
import type {ChartMark, FCtx, Theory} from './types';

/** Công thức Hóa: các mô hình dạng đồ thị (CURVE_LAB). `ctx.t` = vị trí con trỏ trên trục hoành. */
export const HOA1_THEORIES: Record<string, Theory<ChartMark[]>> = {};

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

// ================================================================== Giản đồ năng lượng
const en = (c: FCtx) => {
  const peak = eaEff(c.p.Ea, c.p.dH);
  const eaCat = Math.max(c.p.Ea - c.p.cat, Math.max(c.p.dH, 0) + 1);
  return {peak, eaCat, back: peak - c.p.dH};
};
HOA1_THEORIES.CHEM_ENERGETICS = {
  intro: 'Trục đứng là năng lượng của hệ. Chất đầu ở mức 0, sản phẩm ở mức ΔH, đỉnh đường cong là trạng thái chuyển tiếp.',
  lines: [
    {title: 'Biến thiên enthalpy', tex: `${t('dH', '\\Delta H')} = H_{sp} - H_{đ} = \\sum E_b(\\text{chất đầu}) - \\sum E_b(\\text{sản phẩm})`},
    {title: 'Năng lượng hoạt hóa', tex: `${t('Ea', 'E_a')}\;(\\text{thuận}),\\qquad ${t('Eb', `E_a' = ${t('Ea', 'E_a')} - ${t('dH', '\\Delta H')}`)}\;(\\text{nghịch})`},
    {title: 'Xúc tác', tex: `${t('cat', `E_{a,xt} = ${t('Ea', 'E_a')} - \\Delta E_{xt}`)}\;,\\quad \\Delta H\\text{ không đổi}`},
  ],
  terms: {
    dH: ft('Biến thiên enthalpy ΔH', 'Hiệu năng lượng giữa sản phẩm và chất đầu (mũi tên bên phải). ΔH < 0: tỏa nhiệt, sản phẩm bền hơn; ΔH > 0: thu nhiệt. Chỉ phụ thuộc trạng thái đầu và cuối, không phụ thuộc đường đi hay xúc tác.', ['dH'], (c) => V(c.p.dH, 'kJ/mol')),
    Ea: ft('Năng lượng hoạt hóa Ea', 'Năng lượng tối thiểu chất đầu cần nhận để vượt đỉnh rào năng lượng (mũi tên từ mức chất đầu lên đỉnh). Ea càng lớn phản ứng càng chậm.', ['Ea'], (c) => V(en(c).peak, 'kJ/mol')),
    Eb: ft('Năng lượng hoạt hóa chiều nghịch', 'Chiều nghịch phải leo từ mức sản phẩm lên cùng đỉnh rào: Ea nghịch = Ea thuận − ΔH. Phản ứng thuận tỏa nhiệt thì chiều nghịch có rào cao hơn.', ['Eb'], (c) => V(en(c).back, 'kJ/mol')),
    cat: ft('Ảnh hưởng của xúc tác', 'Xúc tác mở đường đi có rào thấp hơn (đường xanh đứt): Ea giảm cả hai chiều nên phản ứng nhanh hơn, nhưng ΔH và vị trí cân bằng không đổi.', ['catcurve'], (c) => V(en(c).eaCat, 'kJ/mol', 'Ea có xúc tác')),
  },
  marks: {
    dH: (c) => [{k: 'seg', x0: 0.88, y0: 0, x1: 0.88, y1: c.p.dH, label: `ΔH = ${nf(c.p.dH)}`, arrow: true}, {k: 'seg', x0: 0, y0: 0, x1: 1, y1: 0, dash: true}],
    Ea: (c) => [{k: 'seg', x0: 0.5, y0: 0, x1: 0.5, y1: en(c).peak, label: `Ea = ${nf(en(c).peak)}`, arrow: true}, {k: 'pt', x: 0.5, y: en(c).peak}],
    Eb: (c) => [{k: 'seg', x0: 0.62, y0: c.p.dH, x1: 0.62, y1: en(c).peak, label: `Ea' = ${nf(en(c).back)}`, arrow: true}],
    catcurve: (c) => [{k: 'curve', id: 'cat'}, {k: 'seg', x0: 0.38, y0: 0, x1: 0.38, y1: en(c).eaCat, label: `${nf(en(c).eaCat)}`, arrow: true}],
  },
};

// ================================================================== Tốc độ phản ứng
const kin = (c: FCtx) => {
  const k = arrhenius(c.p.Ea - c.p.cat, c.p.T);
  return {k, half: Math.LN2 / k, ref: arrhenius(50, 300), tmax: 5 / k};
};
HOA1_THEORIES.CHEM_KINETICS = {
  intro: 'Đồ thị là nồng độ chất đầu còn lại theo thời gian. Đường xám đứt là điều kiện chuẩn (300 K, Eₐ = 50 kJ/mol) để so sánh.',
  lines: [
    {title: 'Phương trình Arrhenius', tex: `${t('k', 'k')} = ${t('A', 'A')}\\,e^{-\\,${t('Ea', 'E_a')}/(${t('R', 'R')}${t('T', 'T')})}`},
    {title: 'Phản ứng bậc nhất', tex: `${t('C', `C(t) = C_0\\,e^{-${t('k', 'k')}\\,t}`)}\\qquad ${t('half', `t_{1/2} = \\dfrac{\\ln 2}{${t('k', 'k')}}`)}`},
    {title: 'Xúc tác', tex: `${t('Ea', 'E_a')} \\to ${t('Ea', 'E_a')} - ${t('cat', '\\Delta E_{xt}')}`},
  ],
  terms: {
    k: ft('Hằng số tốc độ k', 'Đặc trưng cho độ nhanh của phản ứng ở một nhiệt độ: k lớn thì nồng độ giảm dốc. Đường xanh càng dốc khi k càng lớn.', ['now'], (c) => V(kin(c).k.toExponential(2), 's⁻¹')),
    A: ft('Thừa số tần số A', 'Liên quan tần suất va chạm có hướng thuận lợi; trong mô hình này lấy 10⁶ s⁻¹ cho mọi điều kiện nên chỉ T, Ea và xúc tác làm k thay đổi.', [], () => V('10⁶', 's⁻¹')),
    Ea: ft('Năng lượng hoạt hóa Ea', 'Rào năng lượng phải vượt qua. Ea càng thấp (có xúc tác) thì tỉ lệ phân tử đủ năng lượng càng lớn, k tăng theo hàm mũ.', ['now'], (c) => V(c.p.Ea - c.p.cat, 'kJ/mol', 'đã trừ xúc tác')),
    R: ft('Hằng số khí R', 'R = 8,314 J/(mol·K): đổi nhiệt độ T thành năng lượng nhiệt trung bình cỡ RT; Ea so với RT quyết định phần phân tử vượt rào.', [], () => V('8,314', 'J/(mol·K)')),
    T: ft('Nhiệt độ T', 'Nhiệt độ tuyệt đối (kelvin). Tăng T làm nhiều phân tử đạt Ea nên k tăng; thường tăng 10 K thì tốc độ gấp 2–4 lần (đường xanh dốc hơn đường xám khi T > 300 K).', ['now', 'ref'], (c) => V(c.p.T, 'K')),
    cat: ft('Giảm Ea nhờ xúc tác', 'Xúc tác làm giảm Ea nên k tăng mạnh mà không bị tiêu hao; nhiệt độ không đổi.', ['now'], (c) => V(c.p.cat, 'kJ/mol')),
    C: ft('Nồng độ chất đầu theo thời gian', 'Phản ứng bậc nhất: nồng độ giảm theo hàm mũ. Tại con trỏ thời gian đang chọn, còn lại bao nhiêu phần trăm so với ban đầu.', ['now', 'cursor'], (c) => V(100 * Math.exp(-kin(c).k * c.t), '%')),
    half: ft('Chu kì bán hủy t½', 'Thời gian để nồng độ giảm một nửa (điểm trên đồ thị ở 50 %). Với bậc nhất t½ không phụ thuộc nồng độ đầu; k lớn thì t½ ngắn.', ['half'], (c) => V(kin(c).half, 's')),
  },
  marks: {
    now: () => [{k: 'curve', id: 'now'}],
    ref: () => [{k: 'curve', id: 'ref'}],
    cursor: (c) => [{k: 'vline', x: c.t}, {k: 'pt', x: c.t, y: 100 * Math.exp(-kin(c).k * c.t)}],
    half: (c) => [{k: 'pt', x: Math.min(kin(c).half, kin(c).tmax), y: 50, label: `t½ = ${nf(kin(c).half)} s`}, {k: 'hline', y: 50}],
  },
};

// ================================================================== Cân bằng: Q và K
HOA1_THEORIES.CHEM_EQUILIBRIUM_GENERAL = {
  intro: 'Đường xanh là lg Q theo thời gian, đường đỏ đứt là lg K. Phản ứng tiến tới cân bằng khi hai đường gặp nhau.',
  lines: [
    {title: 'Thương số phản ứng', tex: `${t('Q', `Q = \\dfrac{[C]^{c}\\,[D]^{d}}{[A]^{a}\\,[B]^{b}}`)}\\quad(\\text{nồng độ tại thời điểm xét})`},
    {title: 'Hằng số cân bằng', tex: `${t('K', 'K')} = Q_{cb}\;,\\qquad K = K(T)`},
    {title: 'So sánh Q với K', tex: `${t('dir', `Q < K \\Rightarrow \\text{thuận};\;\; Q > K \\Rightarrow \\text{nghịch};\;\; Q = K \\Rightarrow \\text{cân bằng}`)}`},
  ],
  terms: {
    Q: ft('Thương số phản ứng Q', 'Cùng biểu thức như K nhưng tính với nồng độ ở thời điểm bất kì, nên thay đổi theo thời gian (đường xanh). Chiều phản ứng do Q so với K quyết định.', ['q'], (c) => V(Math.pow(10, logQ(c.t, c.p.logK, c.p.logQ0)), undefined, 'tại thời điểm con trỏ')),
    K: ft('Hằng số cân bằng K', 'Giá trị của Q khi hệ cân bằng (đường đỏ đứt); chỉ phụ thuộc nhiệt độ, không phụ thuộc nồng độ ban đầu hay xúc tác. K lớn nghĩa là cân bằng nghiêng về sản phẩm.', ['k'], (c) => V(Math.pow(10, c.p.logK))),
    dir: ft('Chiều của phản ứng', 'Nếu Q < K còn "thiếu" sản phẩm nên phản ứng diễn ra theo chiều thuận (lg Q tăng); Q > K thì theo chiều nghịch; Q = K là cân bằng động: hai chiều cùng tốc độ.', ['gap', 'q'], (c) => V(Math.abs(c.p.logQ0 - c.p.logK) < 0.05 ? 'cân bằng' : c.p.logQ0 < c.p.logK ? 'chiều thuận' : 'chiều nghịch')),
  },
  marks: {
    q: (c) => [{k: 'curve', id: 'q'}, {k: 'pt', x: clamp(c.t, 0, 15), y: logQ(c.t, c.p.logK, c.p.logQ0)}],
    k: (c) => [{k: 'curve', id: 'k'}, {k: 'hline', y: c.p.logK, label: `lg K = ${nf(c.p.logK)}`}],
    gap: (c) => [{k: 'seg', x0: 0.4, y0: c.p.logQ0, x1: 0.4, y1: c.p.logK, label: 'lg K − lg Q', arrow: true}],
  },
};

// ================================================================== pH
HOA1_THEORIES.CHEM_ACID_BASE = {
  intro: 'Trục ngang là lg C (nồng độ acid). Con trỏ là giá trị lg C đang xét; đường xanh lá là pH của dung dịch đệm đã chọn.',
  lines: [
    {title: 'pH', tex: `${t('pH', 'pH')} = -\\lg[H^{+}]`},
    {title: 'Acid mạnh (phân li hoàn toàn)', tex: `${t('strong', `pH = -\\lg C`)}`},
    {title: 'Acid yếu (C ≫ Kₐ)', tex: `${t('weak', `pH \\approx \\tfrac12\\,\\big(${t('pKa', 'pK_a')} - \\lg C\\big)`)}`},
    {title: 'Dung dịch đệm (Henderson–Hasselbalch)', tex: `${t('buf', `pH = ${t('pKa', 'pK_a')} + \\lg\\dfrac{${t('ratio', '[A^{-}]')}}{[HA]}`)}`},
  ],
  terms: {
    pH: ft('Độ pH', 'Thước đo độ acid của dung dịch: pH càng nhỏ thì [H⁺] càng lớn. Giảm 1 đơn vị pH nghĩa là [H⁺] tăng gấp 10 lần.', ['strongc', 'weakc'], (c) => V(strongAcidPH(c.t))),
    strong: ft('pH của acid mạnh', 'Acid mạnh phân li hoàn toàn nên [H⁺] = C và pH = −lg C: đường đỏ là đường thẳng dốc −1. Khi quá loãng (C < 10⁻⁶ M) nước cũng góp H⁺ nên pH không vượt 7.', ['strongc'], (c) => V(strongAcidPH(c.t), undefined, 'tại lg C con trỏ')),
    weak: ft('pH của acid yếu', 'Acid yếu chỉ phân li một phần nên [H⁺] nhỏ hơn C; pH cao hơn acid mạnh cùng nồng độ. Công thức ½(pKa − lg C) chỉ đúng khi acid không quá loãng; đường vẽ là nghiệm đúng của cân bằng.', ['weakc'], (c) => V(weakAcidPH(c.p.pKa, c.t), undefined, 'tại lg C con trỏ')),
    pKa: ft('pKa', 'pKa = −lg Kₐ đo độ mạnh acid: pKa càng nhỏ acid càng mạnh. Đây cũng là pH của dung dịch đệm khi [A⁻] = [HA].', ['weakc', 'bufc'], (c) => V(c.p.pKa)),
    ratio: ft('Tỉ lệ [A⁻]/[HA]', 'Tỉ lệ base liên hợp và acid trong dung dịch đệm. Tăng tỉ lệ này 10 lần làm pH tăng đúng 1 đơn vị; đệm bền nhất khi tỉ lệ ≈ 1.', ['bufc'], (c) => V(c.p.ratio)),
    buf: ft('pH của dung dịch đệm', 'Không phụ thuộc nồng độ tuyệt đối (khi chưa quá loãng) nên là đường nằm ngang. Thêm ít acid hoặc base mạnh chỉ làm tỉ lệ [A⁻]/[HA] đổi chút nên pH gần như giữ nguyên.', ['bufc'], (c) => V(bufferPH(c.p.pKa, c.p.ratio))),
  },
  marks: {
    strongc: (c) => [{k: 'curve', id: 'strong'}, {k: 'pt', x: clamp(c.t, -6, 0), y: clamp(strongAcidPH(c.t), 0, 8)}],
    weakc: (c) => [{k: 'curve', id: 'weak'}, {k: 'pt', x: clamp(c.t, -6, 0), y: clamp(weakAcidPH(c.p.pKa, c.t), 0, 8)}],
    bufc: (c) => [{k: 'curve', id: 'buffer'}, {k: 'hline', y: clamp(bufferPH(c.p.pKa, c.p.ratio), 0, 8), label: `pH = ${nf(bufferPH(c.p.pKa, c.p.ratio))}`}],
  },
};

// ================================================================== Nhiệt độ sôi
const bpn = (c: FCtx) => clamp(Math.round(c.t), 1, 8);
const bpv = (f: 'alkane' | 'aldehyde' | 'alcohol' | 'acid', n: number) => {
  const v = boilingPoint(f, n);
  return Number.isFinite(v) ? v : null;
};
HOA1_THEORIES.CHEM_BOILING_POINTS = {
  intro: 'Trục ngang là số nguyên tử carbon n; con trỏ chọn n (làm tròn) để đọc nhiệt độ sôi của từng họ.',
  lines: [
    {title: 'Liên kết hydrogen giữa các phân tử', tex: `${t('hb', `R{-}O{-}H \\cdots O\\!\\!<`)}`},
    {title: 'Thứ tự nhiệt độ sôi (cùng n)', tex: `${t('ord', `t_s(\\text{acid}) > t_s(\\text{alcohol}) > t_s(\\text{aldehyde}) > t_s(\\text{alkane})`)}`},
    {title: 'Dãy đồng đẳng', tex: `${t('n', 'n')}\\uparrow\;\\Rightarrow\; M\\uparrow\;\\Rightarrow\; t_s\\uparrow`},
  ],
  terms: {
    hb: ft('Liên kết hydrogen', 'Alcohol và acid có nhóm O–H nên các phân tử hút nhau bằng liên kết hydrogen (acid còn ghép đôi thành dimer). Phải cung cấp thêm nhiều năng lượng mới tách chúng ra, nên nhiệt độ sôi cao.', ['alcohol', 'acid']),
    ord: ft('Thứ tự nhiệt độ sôi', 'Acid > alcohol > aldehyde > alkane khi cùng số carbon: liên kết hydrogen mạnh nhất ở acid, aldehyde chỉ có tương tác lưỡng cực, alkane chỉ có lực van der Waals yếu.', ['alkane', 'aldehyde', 'alcohol', 'acid'], (c) => V(`${nf(boilingPoint('acid', bpn(c)))} > ${nf(boilingPoint('alcohol', bpn(c)))} > ${nf(boilingPoint('aldehyde', bpn(c)))} > ${nf(boilingPoint('alkane', bpn(c)))}`, '°C', `n = ${bpn(c)}`)),
    n: ft('Số nguyên tử carbon n', 'Trong cùng một dãy đồng đẳng, n tăng thì khối lượng phân tử và diện tích tiếp xúc tăng, lực van der Waals mạnh hơn nên nhiệt độ sôi tăng dần.', ['cur'], (c) => V(bpn(c))),
  },
  marks: {
    alkane: (c) => (bpv('alkane', bpn(c)) === null ? [{k: 'curve', id: 'alkane'}] : [{k: 'curve', id: 'alkane'}, {k: 'pt', x: bpn(c), y: boilingPoint('alkane', bpn(c))}]),
    aldehyde: (c) => (bpv('aldehyde', bpn(c)) === null ? [{k: 'curve', id: 'aldehyde'}] : [{k: 'curve', id: 'aldehyde'}, {k: 'pt', x: bpn(c), y: boilingPoint('aldehyde', bpn(c))}]),
    alcohol: (c) => [{k: 'curve', id: 'alcohol'}, {k: 'pt', x: bpn(c), y: boilingPoint('alcohol', bpn(c))}],
    acid: (c) => [{k: 'curve', id: 'acid'}, {k: 'pt', x: bpn(c), y: boilingPoint('acid', bpn(c))}],
    cur: (c) => [{k: 'vline', x: bpn(c), label: `n = ${bpn(c)}`}],
  },
};

// ================================================================== Amino acid
HOA1_THEORIES.CHEM_AMINO_PROTEIN = {
  intro: 'Đồ thị là điện tích thực của amino acid theo pH. Chỗ đường xanh cắt đường 0 là điểm đẳng điện.',
  lines: [
    {title: 'Điện tích thực', tex: `${t('z', `z(pH) = \\dfrac{1}{1 + 10^{\\,pH - ${t('pKa1', 'pK_{a1}')}}} - \\dfrac{1}{1 + 10^{\\,${t('pKa2', 'pK_{a2}')} - pH}}`)}`},
    {title: 'Điểm đẳng điện', tex: `${t('pI', `pI = \\dfrac{${t('pKa1', 'pK_{a1}')} + ${t('pKa2', 'pK_{a2}')}}{2}`)}`},
    {title: 'Điện di', tex: `${t('mig', `pH < pI \\to \\text{về cực âm};\\quad pH > pI \\to \\text{về cực dương}`)}`},
  ],
  terms: {
    z: ft('Điện tích thực z', 'Tổng điện tích của phân tử ở pH đã cho: nhóm –NH₃⁺ cho +1, nhóm –COO⁻ cho −1. Ở pH thấp nhóm –COOH chưa phân li nên z ≈ +1; pH cao nhóm –NH₃⁺ mất H⁺ nên z ≈ −1.', ['q', 'phpt'], (c) => V(aminoCharge(c.p.pH, c.p.pKa1, c.p.pKa2))),
    pKa1: ft('pKa₁ (nhóm –COOH)', 'pH mà nửa số nhóm –COOH đã mất H⁺. Dưới giá trị này amino acid chủ yếu mang điện dương.', ['p1'], (c) => V(c.p.pKa1)),
    pKa2: ft('pKa₂ (nhóm –NH₃⁺)', 'pH mà nửa số nhóm –NH₃⁺ đã mất H⁺. Trên giá trị này amino acid chủ yếu mang điện âm.', ['p2'], (c) => V(c.p.pKa2)),
    pI: ft('Điểm đẳng điện pI', 'pH tại đó điện tích thực bằng 0 (chủ yếu là ion lưỡng cực). Với amino acid không có nhóm R phân li, pI là trung bình cộng hai pKa. Ở pI amino acid ít tan nhất và không di chuyển trong điện trường.', ['pimark'], (c) => V(isoelectric(c.p.pKa1, c.p.pKa2))),
    mig: ft('Hướng điện di', 'Ở pH nhỏ hơn pI phân tử mang điện dương nên chạy về cực âm; pH lớn hơn pI mang điện âm nên chạy về cực dương.', ['phpt', 'pimark'], (c) => V(Math.abs(c.p.pH - isoelectric(c.p.pKa1, c.p.pKa2)) < 0.3 ? 'gần như đứng yên' : c.p.pH < isoelectric(c.p.pKa1, c.p.pKa2) ? 'về cực âm' : 'về cực dương')),
  },
  marks: {
    q: () => [{k: 'curve', id: 'q'}],
    phpt: (c) => [{k: 'vline', x: c.p.pH, label: `pH = ${nf(c.p.pH)}`}, {k: 'pt', x: c.p.pH, y: aminoCharge(c.p.pH, c.p.pKa1, c.p.pKa2)}],
    p1: (c) => [{k: 'pt', x: c.p.pKa1, y: aminoCharge(c.p.pKa1, c.p.pKa1, c.p.pKa2), label: 'pKa₁'}],
    p2: (c) => [{k: 'pt', x: c.p.pKa2, y: aminoCharge(c.p.pKa2, c.p.pKa1, c.p.pKa2), label: 'pKa₂'}],
    pimark: (c) => [{k: 'pt', x: isoelectric(c.p.pKa1, c.p.pKa2), y: 0, label: `pI = ${nf(isoelectric(c.p.pKa1, c.p.pKa2))}`}, {k: 'curve', id: 'zero'}],
  },
};
