import {thinLensImage} from '../thinLens';
import {ft, nf, t, V} from './dsl';
import {cArc, cArrow, cGuide, cLine, cPath, cRing, cSpan, cTag} from './canvasHl';
import type {CanvasMark, FCtx, Theory} from './types';

/**
 * Công thức các chế độ canvas còn lại của PhysicsSandboxEngine: con lắc đơn, thấu kính, mặt phẳng nghiêng, khay sóng, mạch RLC.
 * Engine công bố số đo hình học của khung hình qua `L` (xem các dòng `live = {...}` trong từng chế độ).
 */
export const LY_CORE2_THEORIES: Record<string, Theory<CanvasMark[]>> = {};

const deg = (r: number) => (r * 180) / Math.PI;
const rad = (d: number) => (d * Math.PI) / 180;
const f1 = (x: number) => nf(x, 3);

// ================================================================== Con lắc đơn
const pdl = (c: FCtx) => {
  const L = c.p.L ?? 2;
  const g = c.p.g ?? 9.8;
  const m = c.p.m ?? 1;
  const th0 = Math.abs(c.p.theta0 ?? 0.5);
  return {L, g, m, th0, T: 2 * Math.PI * Math.sqrt(L / g), Wmax: m * g * L * (1 - Math.cos(th0)), vmax: Math.sqrt(2 * g * L * (1 - Math.cos(th0)))};
};
const bobRing: CanvasMark = (g, L) => cRing(g, L.bx, L.by, 19);
const stringMark: CanvasMark = (g, L) => {
  cLine(g, L.px, L.py, L.bx, L.by, {w: 5});
  const nx = Math.cos(L.th);
  const ny = -Math.sin(L.th);
  cTag(g, (L.px + L.bx) / 2 + nx * 22, (L.py + L.by) / 2 + ny * 22, `ℓ = ${f1(L.Lm)} m`);
};
const velMark: CanvasMark = (g, L) => {
  const v = L.Lm * L.om;
  cRing(g, L.bx, L.by, 19);
  if (Math.abs(v) > 0.05) {
    const tx = L.bx + v * (L.kv ?? 18) * Math.cos(L.th);
    const ty = L.by - v * (L.kv ?? 18) * Math.sin(L.th);
    cArrow(g, L.bx, L.by, tx, ty);
    cTag(g, tx, ty - 14, `v = ${f1(Math.abs(v))} m/s`);
  } else cTag(g, L.bx, L.by - 28, 'v ≈ 0 (ở biên)');
};
const heightMark: CanvasMark = (g, L) => {
  const lowY = L.py + L.pl;
  cGuide(g, L.px - 70, lowY, L.px + 70, lowY);
  cGuide(g, L.px - 70, L.by, L.bx, L.by);
  cSpan(g, L.bx + 30, L.by, L.bx + 30, lowY, `h = ${f1(L.Lm * (1 - Math.cos(L.th)))} m`);
};
LY_CORE2_THEORIES.PHYS_PENDULUM = {
  intro: 'Quả nặng dao động quanh vị trí cân bằng thẳng đứng; chạm vào một đại lượng để thấy nó trên con lắc đang chuyển động.',
  lines: [
    {title: 'Chu kì dao động (biên độ nhỏ)', tex: `${t('T', 'T')} = 2\\pi\\sqrt{\\dfrac{${t('L', '\\ell')}}{${t('g', 'g')}}}`},
    {title: 'Vận tốc của quả nặng', tex: `${t('v', 'v')} = ${t('L', '\\ell')}\\,${t('om', '\\omega')}`},
    {title: 'Động năng', tex: `${t('Wk', 'W_đ')} = \\tfrac12\\,${t('m', 'm')}\\,${t('v', 'v')}^2`},
    {title: 'Thế năng trọng trường (gốc ở vị trí thấp nhất)', tex: `${t('Wp', 'W_t')} = ${t('m', 'm')}\\,${t('g', 'g')}\\,${t('L', '\\ell')}\\,(1 - \\cos ${t('th', '\\theta')})`},
    {title: 'Cơ năng', tex: `${t('W', 'W')} = ${t('Wk', 'W_đ')} + ${t('Wp', 'W_t')}`},
  ],
  terms: {
    T: ft('Chu kì T', 'Thời gian con lắc thực hiện một dao động toàn phần. Với góc lệch nhỏ T = 2π√(ℓ/g): không phụ thuộc khối lượng và biên độ, chỉ phụ thuộc chiều dài dây và gia tốc trọng trường. Góc lệch lớn thì chu kì dài hơn một chút.', ['str'], (c) => V(pdl(c).T, 's')),
    L: ft('Chiều dài dây ℓ', 'Khoảng cách từ điểm treo đến tâm quả nặng. Dây dài thì chu kì lớn (T tỉ lệ √ℓ) và quả nặng đi cùng góc lệch được quãng đường lớn hơn.', ['str'], (c) => V(pdl(c).L, 'm')),
    g: ft('Gia tốc trọng trường g', 'Lực hút của hành tinh làm quả nặng quay về vị trí cân bằng; g lớn (Trái Đất) thì con lắc đung đưa nhanh hơn ở Mặt Trăng (g nhỏ). Ở mô hình g là thông số của bài.', [], (c) => V(pdl(c).g, 'm/s²')),
    m: ft('Khối lượng m', 'Khối lượng quả nặng. Nó không ảnh hưởng chu kì (trọng lực và quán tính cùng tỉ lệ với m) nhưng quyết định độ lớn của động năng và thế năng.', ['bob'], (c) => V(pdl(c).m, 'kg')),
    th: ft('Góc lệch θ', 'Góc giữa dây và phương thẳng đứng qua điểm treo (cung vàng): bằng 0 ở vị trí cân bằng, cực đại ở biên.', ['arc'], (c) => V(deg(pdl(c).th0), '°', '\\theta_0')),
    om: ft('Tốc độ góc ω', 'Tốc độ quay của dây quanh điểm treo (rad/s): lớn nhất khi đi qua vị trí cân bằng, bằng 0 ở hai biên, nơi con lắc đổi chiều.', ['vel']),
    v: ft('Vận tốc quả nặng v', 'Vận tốc dài tiếp tuyến với quỹ đạo tròn (mũi tên vàng): v = ℓω. Cực đại ở vị trí thấp nhất, v_max = √(2gℓ(1 − cosθ₀)); bằng 0 ở biên.', ['vel'], (c) => V(pdl(c).vmax, 'm/s', 'v_{max}')),
    Wk: ft('Động năng W_đ', 'Năng lượng do chuyển động, ½mv²: lớn nhất ở vị trí cân bằng, bằng 0 ở biên (dùng v tại thời điểm đang xét).', ['vel'], (c) => V(0.5 * pdl(c).m * pdl(c).vmax ** 2, 'J', 'W_{đ,max}')),
    Wp: ft('Thế năng W_t', 'Năng lượng do độ cao của quả nặng so với vị trí thấp nhất: mgh với h = ℓ(1 − cosθ). Lớn nhất ở biên, bằng 0 ở vị trí cân bằng.', ['height'], (c) => V(pdl(c).Wmax, 'J', 'W_{t,max}')),
    W: ft('Cơ năng W', 'Tổng động năng và thế năng. Khi bỏ qua ma sát thì cơ năng không đổi; năng lượng chuyển qua lại giữa động năng và thế năng. Có ma sát nhỏ (tham số b) thì cơ năng giảm dần và biên độ tắt dần.', ['height', 'vel'], (c) => V(pdl(c).Wmax, 'J', 'W \\approx mg\\ell(1-\\cos\\theta_0)')),
  },
  marks: {
    str: () => [stringMark],
    bob: () => [bobRing],
    arc: () => [
      (g, L) => {
        cArc(g, L.px, L.py, 38, -90, -90 + deg(L.th));
        cGuide(g, L.px, L.py, L.px, L.py + L.pl + 12);
        cTag(g, L.px + 52 * Math.sin(L.th / 2), L.py + 52 * Math.cos(L.th / 2), `θ = ${f1(deg(L.th))}°`);
      },
    ],
    vel: () => [velMark],
    height: () => [heightMark],
  },
};

// ================================================================== Thấu kính mỏng
const ln = (c: FCtx) => {
  const F = Math.abs(c.p.f ?? 100);
  const f = (c.p.loai ?? 1) < 0 ? -F : F;
  const d = c.p.d ?? 220;
  const img = thinLensImage(f, d);
  return {f, d, h: c.p.h ?? 50, img, fin: Number.isFinite(img.dp)};
};
LY_CORE2_THEORIES.PHYS_OPTICS_LENS = {
  intro: 'Vật AB đặt trước thấu kính; chạm vào một đại lượng để thấy khoảng cách hay vị trí tương ứng trên trục chính.',
  lines: [
    {title: 'Công thức thấu kính', tex: `\\dfrac{1}{${t('f', 'f')}} = \\dfrac{1}{${t('d', 'd')}} + \\dfrac{1}{${t('dp', "d'")}}`},
    {title: 'Vị trí ảnh', tex: `${t('dp', "d'")} = \\dfrac{${t('d', 'd')}\\,${t('f', 'f')}}{${t('d', 'd')} - ${t('f', 'f')}}`},
    {title: 'Số phóng đại', tex: `${t('k', 'k')} = -\\dfrac{${t('dp', "d'")}}{${t('d', 'd')}} = \\dfrac{${t('img', "A'B'")}}{${t('obj', 'AB')}}`},
    {title: 'Chiều và tính chất ảnh', tex: `${t('sign', "d' > 0:\\ \\text{ảnh thật};\\quad d' < 0:\\ \\text{ảnh ảo};\\quad k < 0:\\ \\text{ngược chiều}")}`},
  ],
  terms: {
    f: ft('Tiêu cự f', 'Khoảng cách từ quang tâm đến tiêu điểm: f > 0 với thấu kính hội tụ, f < 0 với phân kì. Hai tiêu điểm F, F′ đối xứng nhau qua thấu kính.', ['focus'], (c) => V(ln(c).f, 'mm')),
    d: ft('Khoảng cách vật d', 'Khoảng cách từ vật thật đến thấu kính (đoạn đo ở dưới trục): d > 0. So d với f để biết ảnh thật hay ảo.', ['dspan'], (c) => V(ln(c).d, 'mm')),
    dp: ft("Khoảng cách ảnh d′", 'Khoảng cách từ ảnh đến thấu kính: d′ > 0 ảnh thật nằm sau thấu kính (hứng được trên màn), d′ < 0 ảnh ảo nằm cùng phía vật. Khi d = f chùm ló song song, ảnh ở vô cực.', ['dpspan'], (c) => V(ln(c).fin ? ln(c).img.dp : 'ở vô cực', ln(c).fin ? 'mm' : undefined)),
    k: ft('Số phóng đại k', 'Tỉ số chiều cao ảnh trên vật, mang dấu: k < 0 ảnh ngược chiều, k > 0 ảnh cùng chiều; |k| > 1 ảnh lớn hơn vật.', ['heights'], (c) => V(ln(c).fin ? ln(c).img.k : 'không xác định')),
    obj: ft('Vật AB', 'Mũi tên đặt vuông góc với trục chính, cách thấu kính d, cao h.', ['obj'], (c) => V(ln(c).h, 'mm')),
    img: ft("Ảnh A′B′", 'Ảnh tạo bởi thấu kính (vẽ nét liền nếu thật, nét đứt nếu ảo), cao |k|·AB.', ['img'], (c) => V(ln(c).fin ? Math.abs(ln(c).img.k) * ln(c).h : 'không có ảnh', ln(c).fin ? 'mm' : undefined)),
    sign: ft('Quy ước dấu', 'Ảnh thật: các tia ló cắt nhau thật, hứng được trên màn, thường ngược chiều vật. Ảnh ảo: chỉ là đường kéo dài của tia ló, nhìn thấy qua thấu kính và cùng chiều vật.', ['img'], (c) => V(ln(c).fin ? (ln(c).img.real ? 'ảnh thật' : 'ảnh ảo') : 'không có ảnh')),
  },
  marks: {
    focus: () => [
      (g, L) => {
        for (const [x, name] of [[L.lx - L.f * L.sc, 'F'], [L.lx + L.f * L.sc, 'F′']] as [number, string][]) {
          cRing(g, x, L.ay, 9);
          cTag(g, x, L.ay - 18, name);
        }
        cSpan(g, L.lx, L.ay + 54, L.lx + L.f * L.sc, L.ay + 54, `f = ${f1(L.f)} mm`);
      },
    ],
    dspan: () => [(g, L) => cSpan(g, L.lx - L.d * L.sc, L.ay + 32, L.lx, L.ay + 32, `d = ${f1(L.d)} mm`)],
    dpspan: () => [
      (g, L) => {
        if (!L.fin) return cTag(g, L.lx + 90, L.ay + 32, "d′ → ∞ (ảnh ở vô cực)");
        cSpan(g, L.lx, L.ay + 32, L.lx + L.dp * L.sc, L.ay + 32, `d′ = ${f1(L.dp)} mm`);
      },
    ],
    heights: () => [
      (g, L) => {
        const x1 = L.lx - L.d * L.sc - 16;
        cSpan(g, x1, L.ay, x1, L.ay - L.h * L.sc, `h = ${f1(L.h)}`);
        if (L.fin) {
          const x2 = L.lx + L.dp * L.sc + 16;
          cSpan(g, x2, L.ay, x2, L.ay - L.k * L.h * L.sc, `h′ = ${f1(Math.abs(L.k * L.h))}`);
        }
      },
    ],
    obj: () => [
      (g, L) => {
        cArrow(g, L.lx - L.d * L.sc, L.ay, L.lx - L.d * L.sc, L.ay - L.h * L.sc);
        cTag(g, L.lx - L.d * L.sc, L.ay - L.h * L.sc - 12, 'AB');
      },
    ],
    img: () => [
      (g, L) => {
        if (!L.fin) return cTag(g, L.lx + 90, L.ay - 40, 'không có ảnh (chùm ló song song)');
        cArrow(g, L.lx + L.dp * L.sc, L.ay, L.lx + L.dp * L.sc, L.ay - L.k * L.h * L.sc);
        cTag(g, L.lx + L.dp * L.sc, L.ay - L.k * L.h * L.sc + (L.k > 0 ? -12 : 20), "A′B′");
      },
    ],
  },
};

// ================================================================== Mặt phẳng nghiêng
const inc = (c: FCtx) => {
  const al = rad(c.p.alpha ?? 30);
  const mu = c.p.mu ?? 0.15;
  const m = c.p.m ?? 2;
  const g = c.p.g ?? 9.8;
  const a = Math.max(0, g * (Math.sin(al) - mu * Math.cos(al)));
  return {al, mu, m, g, a, P: m * g, Pt: m * g * Math.sin(al), Pn: m * g * Math.cos(al), Fms: a > 0 ? mu * m * g * Math.cos(al) : m * g * Math.sin(al)};
};
const forceArrow = (name: string, dx: (L: Record<string, number>) => number, dy: (L: Record<string, number>) => number, len: (L: Record<string, number>) => number): CanvasMark => (g, L) => {
  const x2 = L.cx + dx(L) * len(L) * L.kF;
  const y2 = L.cy + dy(L) * len(L) * L.kF;
  cArrow(g, L.cx, L.cy, x2, y2);
  cTag(g, x2 + 10 * Math.sign(dx(L) || 1), y2 + 6, name, dx(L) >= 0 ? 'left' : 'right');
};
LY_CORE2_THEORIES.PHYS_INCLINED = {
  intro: 'Vật trên mặt phẳng nghiêng chịu trọng lực P, phản lực N và ma sát; chạm vào một lực để thấy vectơ của nó (cùng tỉ lệ).',
  lines: [
    {title: 'Trọng lực và hai thành phần', tex: `${t('P', 'P')} = ${t('m', 'm')}\\,${t('g', 'g')}\\qquad ${t('Pt', 'P_t')} = P\\sin ${t('al', '\\alpha')}\\qquad ${t('Pn', 'P_n')} = P\\cos ${t('al', '\\alpha')}`},
    {title: 'Phản lực pháp tuyến', tex: `${t('N', 'N')} = P\\cos\\alpha`},
    {title: 'Lực ma sát trượt', tex: `${t('Fms', 'F_{ms}')} = ${t('mu', '\\mu')}\\,N`},
    {title: 'Gia tốc khi trượt', tex: `${t('a', 'a')} = ${t('g', 'g')}\\,(\\sin\\alpha - ${t('mu', '\\mu')}\\cos\\alpha)\\quad (\\tan\\alpha > \\mu)`},
  ],
  terms: {
    P: ft('Trọng lực P', 'Lực hút của Trái Đất lên vật, thẳng đứng hướng xuống, độ lớn P = mg. Ta phân tích nó thành hai thành phần: dọc mặt dốc và vuông góc mặt dốc.', ['wt'], (c) => V(inc(c).P, 'N')),
    m: ft('Khối lượng m', 'Khối lượng của vật; làm P, N và F_ms đều tăng tỉ lệ, nhưng gia tốc a không phụ thuộc m (vì m triệt tiêu).', ['blk'], (c) => V(inc(c).m, 'kg')),
    g: ft('Gia tốc trọng trường g', 'Độ lớn gia tốc rơi tự do; quyết định cả độ lớn trọng lực và gia tốc trượt.', [], (c) => V(inc(c).g, 'm/s²')),
    Pt: ft('Thành phần dọc mặt dốc', 'P_t = P·sinα hướng xuống dốc (nét xám): chính nó kéo vật trượt xuống. Dốc càng đứng (α lớn) thì P_t càng lớn.', ['pt'], (c) => V(inc(c).Pt, 'N')),
    Pn: ft('Thành phần vuông góc mặt dốc', 'P_n = P·cosα ép vật vào mặt dốc (nét xám): bị cân bằng bởi phản lực N, nên vật không lún vào mặt dốc.', ['pn'], (c) => V(inc(c).Pn, 'N')),
    al: ft('Góc nghiêng α', 'Góc giữa mặt dốc và mặt ngang; đồng thời là góc giữa P và phương vuông góc mặt dốc nên xuất hiện trong sinα, cosα.', ['alpha'], (c) => V(deg(inc(c).al), '°')),
    N: ft('Phản lực pháp tuyến N', 'Lực mặt dốc đẩy vật theo phương vuông góc mặt phẳng, cân bằng với P_n: N = P cosα. N giảm khi dốc càng đứng.', ['nrm'], (c) => V(inc(c).Pn, 'N')),
    mu: ft('Hệ số ma sát μ', 'Đặc trưng cho độ nhám của hai bề mặt tiếp xúc (đoạn vàng dưới vật). Vật chỉ trượt khi tanα > μ, tức P_t vượt lực ma sát nghỉ cực đại μN.', ['contact'], (c) => V(inc(c).mu)),
    Fms: ft('Lực ma sát F_ms', 'Lực dọc mặt dốc ngược chiều chuyển động (hướng lên dốc). Khi trượt F_ms = μN; khi đứng yên là ma sát nghỉ, bằng đúng P_t.', ['fms'], (c) => V(inc(c).Fms, 'N')),
    a: ft('Gia tốc a', 'Theo định luật II Newton dọc mặt dốc: ma = P_t − F_ms, suy ra a = g(sinα − μcosα). Nếu giá trị này không dương, vật đứng yên (a = 0).', ['acc'], (c) => V(inc(c).a, 'm/s²')),
  },
  marks: {
    wt: () => [forceArrow('P', () => 0, () => 1, (L) => L.m * L.g)],
    pt: () => [forceArrow('P·sinα', (L) => -Math.cos(L.al), (L) => Math.sin(L.al), (L) => L.Pt)],
    pn: () => [forceArrow('P·cosα', (L) => Math.sin(L.al), (L) => Math.cos(L.al), (L) => L.Pn)],
    nrm: () => [forceArrow('N', (L) => -Math.sin(L.al), (L) => -Math.cos(L.al), (L) => L.Pn)],
    fms: () => [forceArrow('F_ms', (L) => Math.cos(L.al), (L) => -Math.sin(L.al), (L) => L.Fms)],
    alpha: () => [
      (g, L) => {
        cArc(g, L.ox, L.oy, 46, 0, deg(L.al));
        cTag(g, L.ox + 70, L.oy - 14, `α = ${f1(deg(L.al))}°`);
      },
    ],
    contact: () => [(g, L) => cLine(g, L.bx - 30 * Math.cos(L.al), L.by + 30 * Math.sin(L.al), L.bx + 30 * Math.cos(L.al), L.by - 30 * Math.sin(L.al), {w: 6})],
    blk: () => [(g, L) => cRing(g, L.cx, L.cy, 24)],
    acc: () => [
      (g, L) => {
        const len = Math.min(110, L.a * 14);
        if (len < 4) return cTag(g, L.cx, L.cy - 34, 'a = 0 (đứng yên)');
        const x2 = L.cx - Math.cos(L.al) * len;
        const y2 = L.cy + Math.sin(L.al) * len;
        cArrow(g, L.cx, L.cy, x2, y2);
        cTag(g, x2, y2 + 20, `a = ${f1(L.a)} m/s²`);
      },
    ],
  },
};

// ================================================================== Khay sóng giao thoa
const rp = (c: FCtx) => {
  const lam = c.p.lambda ?? 24;
  const f = c.p.f ?? 2.5;
  const d = c.p.d ?? 130;
  const dphi = c.p.deltaPhi ?? 0;
  return {lam, f, d, dphi, v: (lam * f) / 10, N: 2 * Math.ceil(d / lam) - 1};
};
const hyper = (L: Record<string, number>, diff: number): [number, number][] => {
  const pts: [number, number][] = [];
  const a = diff / 2;
  const cc = L.d / 2;
  if (Math.abs(a) >= cc) return pts;
  const mid = L.kL + L.kW / 2;
  for (let y = L.kT + 25; y <= L.kT + L.kH - 15; y += 4) {
    const dy = y - L.cy;
    if (a === 0) pts.push([mid, y]);
    else {
      const b = Math.sqrt(cc * cc - a * a);
      const px = mid + a * Math.sqrt(1 + (dy * dy) / (b * b));
      if (px >= L.kL && px <= L.kL + L.kW) pts.push([px, y]);
    }
  }
  return pts;
};
const probe = (L: Record<string, number>) => {
  const px = (L.s1x + L.s2x) / 2 + 0.35 * L.d;
  const py = L.cy - 95;
  const d1 = Math.hypot(px - L.s1x, py - L.cy);
  const d2 = Math.hypot(px - L.s2x, py - L.cy);
  return {px, py, d1, d2};
};
LY_CORE2_THEORIES.PHYS_RIPPLE_TANK = {
  intro: 'Hai nguồn S₁, S₂ cùng tạo sóng tròn trên mặt nước; các đường cong là những chỗ hai sóng giao thoa cực đại hoặc cực tiểu.',
  lines: [
    {title: 'Vận tốc truyền sóng', tex: `${t('v', 'v')} = ${t('lam', '\\lambda')}\\,${t('f', 'f')}`},
    {title: 'Hiệu đường đi', tex: `${t('dd', '\\Delta d = d_2 - d_1')}`},
    {title: 'Cực đại giao thoa', tex: `${t('max', `\\Delta d = k\\,\\lambda`)}\\quad (k \\in \\mathbb{Z})`},
    {title: 'Cực tiểu giao thoa', tex: `${t('min', `\\Delta d = (k + \\tfrac12)\\,\\lambda`)}`},
    {title: 'Biên độ tại một điểm', tex: `${t('amp', `A_M = 2A\\left|\\cos\\left(\\dfrac{\\pi\\,\\Delta d}{\\lambda} - \\dfrac{\\Delta\\varphi}{2}\\right)\\right|`)}`},
    {title: 'Độ lệch pha hai nguồn', tex: `${t('dphi', '\\Delta\\varphi')}`},
    {title: 'Số cực đại trên đoạn S₁S₂ (hai nguồn cùng pha)', tex: `${t('N', `N = 2\\left\\lceil \\dfrac{${t('dsrc', 'd')}}{\\lambda}\\right\\rceil - 1`)}`},
  ],
  terms: {
    v: ft('Vận tốc truyền sóng v', 'Quãng đường sóng đi được trong một giây: v = λf. Với mặt nước đã cho, v phụ thuộc môi trường; đổi f thì λ đổi theo (ở mô hình đang chọn cả hai).', [], (c) => V(rp(c).v, 'cm/s')),
    lam: ft('Bước sóng λ', 'Khoảng cách giữa hai đỉnh sóng liên tiếp (khoảng cách giữa hai vòng tròn nét đứt quanh nguồn): quãng đường sóng truyền đi trong một chu kì.', ['lam'], (c) => V(rp(c).lam, 'mm')),
    f: ft('Tần số f', 'Số dao động của mỗi nguồn trong một giây (hai chấm nhấp nhô). Hai nguồn kết hợp phải có cùng tần số và hiệu pha không đổi.', ['src'], (c) => V(rp(c).f, 'Hz')),
    dd: ft('Hiệu đường đi Δd', 'Chênh lệch khoảng cách từ điểm đang xét tới hai nguồn (hai đoạn đi từ điểm vàng). Quyết định hai sóng gặp nhau cùng pha hay ngược pha.', ['probe']),
    max: ft('Cực đại', 'Khi Δd bằng số nguyên lần λ, hai sóng cùng pha và tăng cường nhau: biên độ cực đại 2A. Các điểm này tạo thành những đường hypebol (nét vàng) nhận hai nguồn làm tiêu điểm; đường giữa ứng với k = 0.', ['maxl'], (c) => V(rp(c).N, undefined, 'N cực đại trên S_1S_2')),
    min: ft('Cực tiểu', 'Khi Δd bằng số bán nguyên lần λ, hai sóng ngược pha và triệt tiêu nhau: mặt nước đứng yên (biên độ 0). Cực tiểu nằm xen kẽ giữa các cực đại.', ['minl'], (c) => V(rp(c).N + 1, undefined, 'N cực tiểu trên S_1S_2')),
    amp: ft('Biên độ giao thoa', 'Đường cong ở khung bên phải vẽ biên độ dao động theo vị trí trên trục nối hai nguồn: cực đại 2A tại các bụng, bằng 0 tại các nút, tuần hoàn với chu kì λ/2.', ['plot'], (c) => V(rp(c).lam / 2, 'mm', '\\lambda/2')),
    dphi: ft('Độ lệch pha hai nguồn Δφ', 'Hai nguồn lệch pha thì cả hệ vân dịch đi: các cực đại không còn đối xứng qua đường trung trực. Cùng pha (Δφ = 0) thì đường trung trực là cực đại.', ['src'], (c) => V(rp(c).dphi, 'rad')),
    N: ft('Số cực đại', 'Số giá trị nguyên k thỏa |kλ| < d: hai nguồn càng xa (so với λ) thì càng nhiều vân. Ở đây không tính hai nguồn.', ['maxl'], (c) => V(rp(c).N)),
    dsrc: ft('Khoảng cách hai nguồn d', 'Độ dài đoạn S₁S₂; nằm ngang giữa hai chấm nguồn.', ['dspan'], (c) => V(rp(c).d, 'mm')),
  },
  marks: {
    lam: () => [(g, L) => cSpan(g, L.s1x, L.cy + 30, L.s1x + L.lam, L.cy + 30, `λ = ${f1(L.lam)} mm`)],
    src: () => [
      (g, L) => {
        cRing(g, L.s1x, L.cy, 12);
        cRing(g, L.s2x, L.cy, 12);
        cTag(g, L.s1x, L.cy + 28, 'S₁');
        cTag(g, L.s2x, L.cy + 28, 'S₂');
      },
    ],
    dspan: () => [(g, L) => cSpan(g, L.s1x, L.cy - 34, L.s2x, L.cy - 34, `d = ${f1(L.d)} mm`)],
    probe: () => [
      (g, L) => {
        const q = probe(L);
        cLine(g, L.s1x, L.cy, q.px, q.py, {w: 3});
        cLine(g, L.s2x, L.cy, q.px, q.py, {w: 3});
        cRing(g, q.px, q.py, 8);
        cTag(g, q.px, q.py - 14, `d₂ − d₁ = ${f1(q.d2 - q.d1)} mm = ${f1((q.d2 - q.d1) / L.lam)}λ`);
      },
    ],
    maxl: () => [
      (g, L) => {
        const M = Math.floor(L.d / L.lam) + 1;
        const sh = (L.dphi * L.lam) / (2 * Math.PI);
        for (let m = -M; m <= M; m++) cPath(g, hyper(L, m * L.lam - sh), m === 0 ? 5 : 3.5);
      },
    ],
    minl: () => [
      (g, L) => {
        const M = Math.floor(L.d / L.lam) + 1;
        const sh = (L.dphi * L.lam) / (2 * Math.PI);
        for (let m = -M - 1; m <= M; m++) cPath(g, hyper(L, (m + 0.5) * L.lam - sh), 3.5);
      },
    ],
    plot: () => [
      (g, L) => {
        cPath(g, [[L.rL, L.rT], [L.rR, L.rT], [L.rR, L.rB], [L.rL, L.rB], [L.rL, L.rT]], 3);
        cTag(g, (L.rL + L.rR) / 2, L.rT - 8, 'A_M theo vị trí');
      },
    ],
  },
};

// ================================================================== Mạch RLC nối tiếp, giản đồ Fresnel
const rl = (c: FCtx) => {
  const R = c.p.R ?? 50;
  const L = c.p.L ?? 0.5;
  const C = (c.p.C ?? 50) * 1e-6;
  const w = c.p.omega ?? 200;
  const U = c.p.U ?? 120;
  const ZL = w * L;
  const ZC = 1 / (w * C);
  const Z = Math.hypot(R, ZL - ZC);
  const I = U / Z;
  return {R, L, C, w, U, ZL, ZC, Z, I, phi: Math.atan((ZL - ZC) / R), cosphi: R / Z, P: U * I * (R / Z), w0: 1 / Math.sqrt(L * C)};
};
const vec = (name: string, fx: (L: Record<string, number>) => number, fy: (L: Record<string, number>) => number): CanvasMark => (g, L) => {
  const x2 = fx(L);
  const y2 = fy(L);
  cArrow(g, L.cx, L.cy, x2, y2);
  cTag(g, x2 + (x2 > L.cx ? 8 : 0), y2 + (y2 < L.cy ? -10 : 18), name, x2 > L.cx ? 'left' : 'center');
};
LY_CORE2_THEORIES.PHYS_RLC_PHASOR = {
  intro: 'Giản đồ Fresnel: mỗi hiệu điện thế là một vectơ; U_R cùng pha với dòng điện, U_L sớm pha 90°, U_C trễ pha 90°. Chạm vào đại lượng để thấy vectơ hoặc điểm trên đường cộng hưởng.',
  lines: [
    {title: 'Cảm kháng và dung kháng', tex: `${t('ZL', 'Z_L')} = ${t('w', '\\omega')}\\,${t('L', 'L')}\\qquad ${t('ZC', 'Z_C')} = \\dfrac{1}{${t('w', '\\omega')}\\,${t('C', 'C')}}`},
    {title: 'Tổng trở', tex: `${t('Z', 'Z')} = \\sqrt{${t('R', 'R')}^2 + (${t('ZL', 'Z_L')} - ${t('ZC', 'Z_C')})^2}`},
    {title: 'Cường độ dòng điện hiệu dụng', tex: `${t('I', 'I')} = \\dfrac{${t('U', 'U')}}{${t('Z', 'Z')}}`},
    {title: 'Hiệu điện thế trên từng phần tử', tex: `${t('UR', 'U_R')} = I\\,R\\qquad ${t('UL', 'U_L')} = I\\,Z_L\\qquad ${t('UC', 'U_C')} = I\\,Z_C`},
    {title: 'Độ lệch pha', tex: `${t('phi', '\\varphi')}:\\quad \\tan\\varphi = \\dfrac{Z_L - Z_C}{R}`},
    {title: 'Công suất', tex: `${t('P', 'P')} = U\\,I\\,${t('cos', '\\cos\\varphi')} = I^2R`},
    {title: 'Cộng hưởng', tex: `${t('w0', '\\omega_0')} = \\dfrac{1}{\\sqrt{LC}}\\;\\Rightarrow\\; Z = R,\\; I = I_{max}`},
  ],
  terms: {
    R: ft('Điện trở R', 'Tiêu thụ điện năng thành nhiệt; hiệu điện thế U_R cùng pha dòng điện (vectơ nằm ngang, sang phải).', ['ur'], (c) => V(rl(c).R, 'Ω')),
    L: ft('Độ tự cảm L', 'Cuộn cảm chống lại sự biến thiên của dòng điện; L càng lớn thì cảm kháng Z_L càng lớn.', ['ul'], (c) => V(rl(c).L, 'H')),
    C: ft('Điện dung C', 'Tụ điện cản dòng xoay chiều bằng dung kháng Z_C = 1/(ωC): C càng lớn thì Z_C càng nhỏ.', ['uc'], (c) => V(rl(c).C * 1e6, 'µF')),
    w: ft('Tần số góc ω', 'Tốc độ biến thiên của dòng xoay chiều (rad/s); Z_L tăng còn Z_C giảm khi ω tăng. Điểm vàng trên đường cong chạy theo ω.', ['pt'], (c) => V(rl(c).w, 'rad/s')),
    ZL: ft('Cảm kháng Z_L', 'Điện trở "ảo" của cuộn cảm, tỉ lệ với tần số: Z_L = ωL. U_L = I·Z_L sớm pha 90° so với dòng (vectơ hướng lên).', ['ul'], (c) => V(rl(c).ZL, 'Ω')),
    ZC: ft('Dung kháng Z_C', 'Điện trở "ảo" của tụ điện, tỉ lệ nghịch với tần số: Z_C = 1/(ωC). U_C trễ pha 90° so với dòng (vectơ hướng xuống).', ['uc'], (c) => V(rl(c).ZC, 'Ω')),
    Z: ft('Tổng trở Z', 'Điện trở tương đương của cả mạch: tổng hình học (không phải tổng số) của R và hiệu Z_L − Z_C. Nhỏ nhất (bằng R) khi cộng hưởng.', ['ut'], (c) => V(rl(c).Z, 'Ω')),
    U: ft('Hiệu điện thế hiệu dụng U', 'Hiệu điện thế hai đầu mạch: vectơ tổng (mũi tên đỏ) của U_R với U_L − U_C, độ dài U = I·Z.', ['ut'], (c) => V(rl(c).U, 'V')),
    I: ft('Cường độ dòng điện I', 'Định luật Ôm cho mạch xoay chiều: I = U/Z. Đạt cực đại U/R khi Z nhỏ nhất, tức ở đỉnh đường cong cộng hưởng.', ['pt'], (c) => V(rl(c).I, 'A')),
    UR: ft('Hiệu điện thế trên R', 'U_R = I·R, cùng pha với dòng điện; là hình chiếu của U lên trục dòng điện.', ['ur'], (c) => V(rl(c).I * rl(c).R, 'V')),
    UL: ft('Hiệu điện thế trên L', 'U_L = I·Z_L, có thể lớn hơn U khi gần cộng hưởng (hiện tượng quá điện áp).', ['ul'], (c) => V(rl(c).I * rl(c).ZL, 'V')),
    UC: ft('Hiệu điện thế trên C', 'U_C = I·Z_C, ngược chiều U_L trên giản đồ nên hai hiệu điện thế này triệt tiêu một phần nhau.', ['uc'], (c) => V(rl(c).I * rl(c).ZC, 'V')),
    phi: ft('Độ lệch pha φ', 'Góc giữa vectơ U và vectơ dòng điện (cung đỏ). φ > 0: mạch có tính cảm kháng, u sớm pha hơn i; φ < 0: tính dung kháng; φ = 0 khi cộng hưởng.', ['phi'], (c) => V(deg(rl(c).phi), '°')),
    cos: ft('Hệ số công suất cosφ', 'Tỉ số R/Z: phần của dòng điện thực sự sinh công. cosφ = 1 khi cộng hưởng; mạch kém hiệu quả khi cosφ nhỏ.', ['phi'], (c) => V(rl(c).cosphi)),
    P: ft('Công suất tiêu thụ P', 'Chỉ điện trở R tiêu thụ điện năng: P = UIcosφ = I²R. Cuộn cảm và tụ điện chỉ trao đổi năng lượng với nguồn, không tiêu hao.', [], (c) => V(rl(c).P, 'W')),
    w0: ft('Tần số cộng hưởng ω₀', 'Tần số làm Z_L = Z_C nên hai điện áp triệt tiêu nhau, Z = R, I cực đại (đỉnh đường cong), u cùng pha i.', ['res'], (c) => V(rl(c).w0, 'rad/s')),
  },
  marks: {
    ur: () => [vec('U_R', (L) => L.cx + L.UR * L.vs, (L) => L.cy)],
    ul: () => [vec('U_L', (L) => L.cx, (L) => L.cy - L.UL * L.vs)],
    uc: () => [vec('U_C', (L) => L.cx, (L) => L.cy + L.UC * L.vs)],
    ut: () => [
      (g, L) => {
        const x2 = L.cx + L.UR * L.vs;
        const y2 = L.cy - (L.UL - L.UC) * L.vs;
        cArrow(g, L.cx, L.cy, x2, y2);
        cGuide(g, x2, L.cy, x2, y2);
        cTag(g, x2 + 8, y2 - 10, `U = ${f1(L.U)} V`, 'left');
      },
    ],
    phi: () => [
      (g, L) => {
        cArc(g, L.cx, L.cy, 38, 0, deg(L.phi));
        cTag(g, L.cx + 60, L.cy - 12 * Math.sign(L.phi || 1), `φ = ${f1(deg(L.phi))}°`);
      },
    ],
    pt: () => [
      (g, L) => {
        cRing(g, L.px, L.py, 10);
        cTag(g, L.px, L.py - 16, `I = ${f1(L.I)} A`);
      },
    ],
    res: () => [
      (g, L) => {
        const x = L.plL + ((L.w0 - L.mnW) / (L.mxW - L.mnW)) * L.plW;
        cLine(g, x, L.plB, x, L.plB - L.plH, {w: 4, dash: [6, 4]});
        cTag(g, x, L.plB + 18, `ω₀ = ${f1(L.w0)}`);
      },
    ],
  },
};
