import {sci} from '../presets/sceneKit';
import {ft, nf, t, V} from './dsl';
import {cArrow, cLine, cPath, cRing, cSpan, cTag} from './canvasHl';
import type {CanvasMark, FCtx, Theory} from './types';

/** Công thức cho ChemistryLabEngine (canvas 620×340): chuẩn độ acid–base, tốc độ phản ứng & năng lượng hoạt hóa, mô hình phân tử 3D. */
export const ENGINE17_THEORIES: Record<string, Theory<CanvasMark[]>> = {};
export const ENGINE17_CTX: Record<string, FCtx[]> = {};
const one = (f: CanvasMark): CanvasMark[] => [f];

// ============================================================ Chuẩn độ HCl bằng NaOH
// p: Va, Ca, Cb, Vb, Veq, pH; L: pl, pr, pt, pb
const phAt = (c: FCtx, v: number) => {
  const {Va, Ca, Cb, Veq} = c.p;
  let ph = 7;
  if (v < Veq - 0.05) ph = -Math.log10(Math.max(1e-7, (Ca * Va - Cb * v) / (Va + v)));
  else if (v > Veq + 0.05) ph = 14 + Math.log10(Math.max(1e-7, (Cb * v - Ca * Va) / (Va + v)));
  return Math.max(1, Math.min(13, ph));
};
const curveSeg = (c: FCtx, L: Record<string, number>, from: number, to: number): [number, number][] => {
  const out: [number, number][] = [];
  for (let v = from; v <= to + 1e-9; v += 0.5) out.push([L.pl + (v / 50) * (L.pr - L.pl), L.pb - (phAt(c, v) / 14) * (L.pb - L.pt)]);
  return out;
};
ENGINE17_THEORIES.ENGINE_CHEM_TITR = {
  intro: 'Chuẩn độ HCl bằng NaOH: pH đổi chậm rồi nhảy vọt quanh điểm tương đương. Chạm một đại lượng để thấy nó trên đường cong chuẩn độ.',
  lines: [
    {title: 'Điểm tương đương', tex: `C_a\\,V_a = C_b\\,${t('Veq', 'V_{tđ}')}`},
    {title: 'Trước tương đương (dư acid)', tex: `${t('pre', 'pH')} = -\\lg\\dfrac{C_aV_a - C_bV_b}{V_a + V_b}`},
    {title: 'Tại tương đương (acid mạnh – base mạnh)', tex: `${t('eq', 'pH = 7')}`},
    {title: 'Sau tương đương (dư base)', tex: `${t('post', 'pH')} = 14 + \\lg\\dfrac{C_bV_b - C_aV_a}{V_a + V_b}`},
    {title: 'Chỉ thị (phenolphthalein)', tex: `${t('ind', '8{,}2 \\le pH \\le 10')}:\\ \\text{chuyển từ không màu sang hồng}`},
    {title: 'Điểm đang xét', tex: `${t('Vb', 'V_b')},\\quad ${t('now', 'pH_{hiện\\ tại}')}`},
  ],
  terms: {
    Veq: ft('Thể tích tương đương', 'Lúc số mol OH⁻ đã thêm vừa bằng số mol H⁺ ban đầu (CₐVₐ = C_bV_b); với 25 mL HCl 0,1 M và NaOH 0,1 M thì V_tđ = 25 mL.', ['eq'], (c) => V(c.p.Veq, 'mL')),
    pre: ft('pH trước tương đương', 'Còn dư H⁺: nồng độ H⁺ là số mol dư chia tổng thể tích. pH tăng rất chậm vì acid còn nhiều.', ['left'], (c) => (c.p.Vb < c.p.Veq - 0.05 ? V(nf(c.p.pH, 3)) : V('không áp dụng'))),
    eq: ft('pH tại điểm tương đương', 'Chỉ còn muối NaCl của acid mạnh và base mạnh nên dung dịch trung tính, pH = 7; đường cong dốc đứng ở đây.', ['eq'], (c) => V(7)),
    post: ft('pH sau tương đương', 'Dư OH⁻: tính [OH⁻] từ số mol base dư, rồi pH = 14 − pOH. pH cũng tăng chậm dần khi base dư nhiều.', ['right'], (c) => (c.p.Vb > c.p.Veq + 0.05 ? V(nf(c.p.pH, 3)) : V('không áp dụng'))),
    ind: ft('Khoảng đổi màu của chỉ thị', 'Phenolphthalein đổi màu trong khoảng pH 8,2–10 nằm gọn trong bước nhảy, nên dừng đúng lúc dung dịch vừa hồng nhạt là xấp xỉ điểm tương đương.', ['band']),
    Vb: ft('Thể tích base đã thêm', 'Điều chỉnh bằng thanh trượt; mực chất lỏng trong buret hạ xuống theo.', ['now'], (c) => V(c.p.Vb, 'mL')),
    now: ft('pH hiện tại', 'Giá trị trên đường cong ứng với V_b đang đặt (điểm tròn trắng).', ['now'], (c) => V(nf(c.p.pH, 3))),
  },
  marks: {
    eq: (c) => one((g, L) => { const x = L.pl + (c.p.Veq / 50) * (L.pr - L.pl); cLine(g, x, L.pt, x, L.pb, {w: 3, dash: [6, 5]}); cTag(g, x, L.pt - 6, `V_tđ = ${nf(c.p.Veq, 3)} mL`); }),
    left: (c) => one((g, L) => cPath(g, curveSeg(c, L, 0, c.p.Veq - 0.5), 5)),
    right: (c) => one((g, L) => cPath(g, curveSeg(c, L, c.p.Veq + 0.5, 50), 5)),
    band: () => one((g, L) => { const y1 = L.pb - (10 / 14) * (L.pb - L.pt); const y2 = L.pb - (8.2 / 14) * (L.pb - L.pt); cLine(g, L.pl, y1, L.pr, y1, {w: 3}); cLine(g, L.pl, y2, L.pr, y2, {w: 3}); cTag(g, L.pl + 70, (y1 + y2) / 2 + 4, '8,2 – 10'); }),
    now: (c) => one((g, L) => { const x = L.pl + (c.p.Vb / 50) * (L.pr - L.pl); const y = L.pb - (c.p.pH / 14) * (L.pb - L.pt); cRing(g, x, y, 11); cTag(g, x, y - 20, `pH ${nf(c.p.pH, 3)}`); }),
  },
};
ENGINE17_CTX.ENGINE_CHEM_TITR = [
  {p: {Va: 25, Ca: 0.1, Cb: 0.1, Vb: 20, Veq: 25, pH: 2.35}, s: {}, t: 0},
  {p: {Va: 25, Ca: 0.1, Cb: 0.1, Vb: 30, Veq: 25, pH: 11.9}, s: {}, t: 0},
];

// ============================================================ Tốc độ phản ứng và năng lượng hoạt hóa
// p: conc (mol/L), T (°C), TK, cat (0/1), dEa (kJ/mol, = 45), gain (e^{ΔEa/RT}); L: el, er, et, eb
const lvl = (L: Record<string, number>) => {
  const H = L.eb - L.et;
  return {H, r: L.eb - 0.42 * H, p: L.eb - 0.22 * H, u: L.et + 0.12 * H, k: L.et + 0.32 * H};
};
ENGINE17_THEORIES.ENGINE_CHEM_REACT = {
  intro: 'Phản ứng chỉ xảy ra khi các hạt vượt được rào năng lượng hoạt hóa; nhiệt độ cao hoặc chất xúc tác làm rào dễ vượt hơn. Chạm đại lượng để thấy trên giản đồ năng lượng.',
  lines: [
    {title: 'Định luật tốc độ (bậc 1 theo chất phản ứng)', tex: `v = k\\,${t('C', '[A]')}`},
    {title: 'Phương trình Arrhenius', tex: `${t('k', 'k')} = A\\,e^{-${t('Ea', 'E_a')}/(R\\,${t('T', 'T')})}`},
    {title: 'Hiệu ứng xúc tác (Ea giảm 45 kJ/mol)', tex: `\\dfrac{k_{xt}}{k} = ${t('gain', 'e^{\\Delta E_a/RT}')}`, when: (c) => c.p.cat === 1},
    {title: 'Hiệu ứng nhiệt', tex: `${t('dH', '\\Delta H')} = H_{sản\\ phẩm} - H_{chất\\ đầu} < 0\\ \\Rightarrow\\ \\text{tỏa nhiệt}`},
  ],
  terms: {
    C: ft('Nồng độ [A]', 'Nồng độ chất phản ứng tăng thì số va chạm trong một giây tăng, nên tốc độ tăng theo; số bọt khí H₂ bay lên cũng nhiều hơn.', ['now'], (c) => V(c.p.conc, 'mol/L')),
    k: ft('Hằng số tốc độ k', 'Phụ thuộc nhiệt độ rất mạnh qua hàm mũ; mỗi lần tăng khoảng 10 °C thì k thường tăng gấp 2–4 lần.', ['ea']),
    Ea: ft('Năng lượng hoạt hóa Ea', 'Chiều cao rào năng lượng giữa chất đầu và đỉnh (đường cong đỏ). Ea càng nhỏ, càng nhiều hạt vượt qua được, phản ứng càng nhanh.', ['ea']),
    T: ft('Nhiệt độ T', 'Nhiệt độ tuyệt đối trong công thức (K = °C + 273); T tăng thì tỉ lệ hạt có đủ năng lượng tăng theo hàm mũ.', ['now'], (c) => V(nf(c.p.TK, 4), 'K', `${nf(c.p.T, 3)}\\ ^\\circ C`)),
    gain: ft('Tỉ số k có/không xúc tác', 'Xúc tác mở đường phản ứng có Ea thấp hơn (đường xanh nét đứt) nên k tăng theo e^(ΔEa/RT); xúc tác không đổi ΔH và không đổi vị trí cân bằng.', ['cat'], (c) => V(sci(c.p.gain, 1))),
    dH: ft('Hiệu ứng nhiệt ΔH', 'Sản phẩm có mức năng lượng thấp hơn chất đầu nên phản ứng tỏa nhiệt (ΔH < 0); không phụ thuộc vào rào Ea hay chất xúc tác.', ['dh']),
  },
  marks: {
    ea: () => one((g, L) => { const q = lvl(L); cSpan(g, L.el + 160, q.r, L.el + 160, q.u, 'Ea', -26); }),
    cat: () => one((g, L) => { const q = lvl(L); cSpan(g, L.el + 160, q.r, L.el + 160, q.k, 'Ea (xúc tác)', 26); }),
    dh: () => one((g, L) => { const q = lvl(L); cSpan(g, L.er - 60, q.r, L.er - 60, q.p, 'ΔH < 0', 0); }),
    now: (c) => one((g, L) => { const q = lvl(L); cTag(g, 150, 300, `[A] = ${nf(c.p.conc, 3)} M · T = ${nf(c.p.T, 3)} °C`); cArrow(g, 150, 292, 150, 270, 3); void q; }),
  },
};
ENGINE17_CTX.ENGINE_CHEM_REACT = [
  {p: {conc: 1.5, T: 25, TK: 298.15, cat: 1, dEa: 45, gain: 7.8e7}, s: {}, t: 0},
  {p: {conc: 0.5, T: 40, TK: 313.15, cat: 0, dEa: 45, gain: 1}, s: {}, t: 0},
];

// ============================================================ Mô hình phân tử 3D (giải thích, không có hình làm nổi vì phân tử xoay liên tục)
// p: TK; s: name, shape, angle, hyb, note
const MOL: Record<string, {name: string; shape: string; angle: string; hyb: string; note: string}> = {
  BENZENE: {name: 'benzene C₆H₆', shape: 'vòng lục giác phẳng', angle: '120°', hyb: 'sp²', note: 'Sáu electron π không định cư chung cả vòng nên các liên kết C–C đều dài như nhau (0,139 nm), giữa độ dài đơn và đôi.'},
  WATER: {name: 'nước H₂O', shape: 'gấp khúc (chữ V)', angle: '104,5°', hyb: 'sp³ (2 cặp electron tự do)', note: 'Hai cặp electron tự do đẩy mạnh hơn cặp liên kết nên góc H–O–H nhỏ hơn 109,5°; phân tử phân cực.'},
  METHANE: {name: 'methane CH₄', shape: 'tứ diện đều', angle: '109,5°', hyb: 'sp³', note: 'Bốn liên kết C–H giống hệt nhau, đối xứng nên phân tử không phân cực.'},
  AMMONIA: {name: 'ammonia NH₃', shape: 'chóp tam giác', angle: '107°', hyb: 'sp³ (1 cặp electron tự do)', note: 'Một cặp electron tự do ép góc H–N–H xuống 107°; phân tử phân cực và tạo được liên kết hydrogen.'},
  ETHANOL: {name: 'ethanol C₂H₅OH', shape: 'hai C tứ diện nối với nhóm O–H gấp khúc', angle: '≈ 109°', hyb: 'sp³ (C và O)', note: 'Nhóm –OH phân cực tạo liên kết hydrogen nên ethanol sôi cao hơn nhiều so với dimethyl ether cùng công thức phân tử.'},
};
export const CHEM_MOL = MOL;
ENGINE17_THEORIES.ENGINE_CHEM_MOL = {
  intro: 'Hình dạng phân tử do các cặp electron quanh nguyên tử trung tâm đẩy nhau (VSEPR). Chạm một đại lượng để xem giải thích và giá trị cho phân tử đang chọn.',
  lines: [
    {title: 'Phân tử', tex: `${t('name', '\\text{phân tử}')}`},
    {title: 'Hình học', tex: `${t('shape', '\\text{hình dạng}')},\\quad \\text{góc liên kết}\\ ${t('angle', '\\theta')}`},
    {title: 'Lai hóa', tex: `${t('hyb', '\\text{kiểu lai hóa}')}`},
    {title: 'Động năng tịnh tiến trung bình', tex: `\\bar{E}_k = \\tfrac32\\,k_B\\,${t('T', 'T')}`},
  ],
  terms: {
    name: ft('Phân tử đang chọn', 'Chọn phân tử bằng các nút bên dưới hình; hình 3D xoay được bằng cách kéo chuột.', [], (c) => V(c.s.name)),
    shape: ft('Hình dạng phân tử', 'Quyết định bởi số cặp electron (liên kết và tự do) quanh nguyên tử trung tâm: chúng tự sắp xếp xa nhau nhất có thể.', [], (c) => V(c.s.shape)),
    angle: ft('Góc liên kết θ', 'Cặp electron tự do chiếm chỗ nhiều hơn cặp liên kết nên làm các góc liên kết hẹp lại so với góc lí tưởng của dạng lai hóa.', [], (c) => V(c.s.angle)),
    hyb: ft('Kiểu lai hóa', 'sp³: 4 obitan lai hóa hướng về đỉnh tứ diện; sp²: 3 obitan nằm trong một mặt phẳng (góc 120°) và còn 1 obitan p tạo liên kết π.', [], (c) => V(c.s.hyb)),
    T: ft('Nhiệt độ T', 'Nhiệt độ càng cao thì các nguyên tử dao động quanh vị trí cân bằng càng mạnh (độ rung trong hình); động năng trung bình tỉ lệ thuận với T tuyệt đối.', [], (c) => V(sci(1.5 * 1.380649e-23 * c.p.TK), 'J', `T = ${nf(c.p.TK, 4)}\\ K`)),
  },
  marks: {},
};
ENGINE17_CTX.ENGINE_CHEM_MOL = [{p: {TK: 298}, s: {name: 'nước H₂O', shape: 'gấp khúc (chữ V)', angle: '104,5°', hyb: 'sp³'}, t: 0}];
