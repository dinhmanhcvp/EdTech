import type {Shape} from '../presets/types';
import {C, rad} from '../presets/sceneKit';
import {LIGHT_SPEED, cradleSpeed, declination, dayLengthH, freqFromLambda, noonElevation} from '../presets/lyScene3';
import {FALL_PLACES, fallPair, fallTime, impactSpeed} from '../presets/lyFall';
import {ft, nf, t, V} from './dsl';
import type {FCtx, Theory} from './types';
import {arrowsOf, circlesOf, hAll, hGuide, hRect, hRing, hSpan, hTag, linesOf, lit, litAll, polysOf, textsOf} from './hl';

/** Công thức Vật lí 6: sóng điện từ, mùa trên Trái Đất, con lắc Newton, rơi tự do. */
export const LY6_THEORIES: Record<string, Theory<Shape[]>> = {};

// ================================================================== Sóng điện từ
const ecurve = (c: FCtx) => polysOf(c, C.red).find((q) => q.close === false && q.w === 2.6);
const bcurve = (c: FCtx) => polysOf(c, C.blue).find((q) => q.close === false && q.w === 2.6);
/** hai đỉnh sóng liên tiếp (đỉnh = điểm cao nhất trên màn hình) của đường cong E */
const peaks = (pts: [number, number][]) => pts.map((q, i) => ({q, i})).filter(({q, i}) => i > 0 && i < pts.length - 1 && q[1] < pts[i - 1][1] && q[1] <= pts[i + 1][1]).map(({q}) => q);
LY6_THEORIES.PHYS_EM_WAVE_3D = {
  intro: 'Đường đỏ là điện trường E (dao động đứng), đường xanh là từ trường B (dao động ngang), mũi tên đen là phương truyền. Bật/tắt E, B ở các ô phía trên hình.',
  lines: [
    {title: 'Tốc độ, bước sóng, tần số', tex: `${t('c', 'c')} = ${t('lam', '\\lambda')}\\,${t('f', 'f')}`},
    {title: 'Điện trường và từ trường cùng pha', tex: `${t('E', `E = ${t('E0', 'E_0')}\\sin(kx - \\omega t)`)}\\qquad ${t('B', `B = ${t('B0', 'B_0')}\\sin(kx - \\omega t)`)}`},
    {title: 'Quan hệ về độ lớn', tex: `${t('B0', 'B_0')} = \\dfrac{${t('E0', 'E_0')}}{${t('c', 'c')}}`},
    {title: 'Ba vectơ vuông góc nhau', tex: `${t('perp', '\\vec E \\perp \\vec B \\perp \\vec v')}`},
  ],
  terms: {
    c: ft('Tốc độ ánh sáng c', 'Sóng điện từ truyền trong chân không với tốc độ c ≈ 3·10⁸ m/s, dù bước sóng hay tần số thế nào. Mũi tên đen là phương và chiều truyền.', ['axis'], () => V(LIGHT_SPEED / 1e8, '·10⁸ m/s')),
    lam: ft('Bước sóng λ', 'Khoảng cách giữa hai đỉnh liên tiếp của đường E (hoặc B): thước vàng trên hình.', ['lam'], (c) => V(c.p.lam, 'm')),
    f: ft('Tần số f', 'Số dao động mỗi giây của E và B tại một điểm. Vì c không đổi nên bước sóng càng ngắn tần số càng cao: f = c/λ.', ['Ecurve', 'Bcurve'], (c) => V(freqFromLambda(c.p.lam) / 1e6, 'MHz')),
    E: ft('Cường độ điện trường E', 'Điện trường tại mỗi điểm dọc phương truyền biến thiên tuần hoàn theo vị trí và thời gian; vẽ bằng đường đỏ, các mũi tên đỏ là vectơ E (phương đứng).', ['Ecurve', 'Estems'], (c) => V(c.p.E0, 'V/m', 'giá trị cực đại')),
    E0: ft('Biên độ điện trường E₀', 'Giá trị cực đại của E, ứng với đỉnh cao nhất của đường đỏ (vòng vàng).', ['Epeak'], (c) => V(c.p.E0, 'V/m')),
    B: ft('Cảm ứng từ B', 'Từ trường biến thiên cùng pha với E: đạt cực đại và bằng 0 ở cùng một chỗ, cùng một lúc. Vẽ bằng đường xanh, phương ngang vuông góc với E.', ['Bcurve', 'Bstems'], (c) => V((c.p.E0 / LIGHT_SPEED) * 1e9, 'nT', 'giá trị cực đại')),
    B0: ft('Biên độ từ trường B₀', 'B₀ = E₀/c rất nhỏ (cỡ nanô-tesla) vì c rất lớn; hình vẽ tăng tỉ lệ để B nhìn thấy được.', ['Bcurve'], (c) => V((c.p.E0 / LIGHT_SPEED) * 1e9, 'nT')),
    perp: ft('E ⊥ B ⊥ v: sóng điện từ là sóng ngang', 'Ba vectơ đôi một vuông góc: E dao động đứng, B dao động ngang, hướng truyền v dọc theo trục. Ba mũi tên trục tọa độ ở góc trái dưới giúp nhìn rõ vuông góc khi xoay hình.', ['Estems', 'Bstems', 'axis']),
  },
  marks: {
    axis: (c) => litAll([...arrowsOf(c, C.ink), ...textsOf(c, /c⃗/)]),
    Ecurve: (c) => lit(ecurve(c)),
    Bcurve: (c) => lit(bcurve(c)),
    Estems: (c) => litAll([...linesOf(c, C.red), ...arrowsOf(c, C.red)].filter((l) => l.w === 1.4)),
    Bstems: (c) => litAll([...linesOf(c, C.blue), ...arrowsOf(c, C.blue)].filter((l) => l.w === 1.4)),
    Epeak: (c) => {
      const e = ecurve(c);
      const pk = e ? peaks(e.pts as [number, number][]) : [];
      const top = pk.sort((a, b) => a[1] - b[1])[0];
      return top ? hAll(hRing(top[0], top[1], 11), hTag(top[0], top[1] - 18, `E₀ = ${nf(c.p.E0)} V/m`)) : [];
    },
    lam: (c) => {
      const e = ecurve(c);
      const pk = e ? peaks(e.pts as [number, number][]) : [];
      return pk.length >= 2 ? hSpan(pk[0][0], pk[0][1] - 20, pk[1][0], pk[1][1] - 20, `λ = ${nf(c.p.lam)} m`) : [];
    },
  },
};

// ================================================================== Trái Đất nghiêng 23,5°: các mùa
const ss = (c: FCtx) => {
  const dec = declination(c.p.tilt, c.p.day);
  return {dec, D: dayLengthH(c.p.lat, dec), h: noonElevation(c.p.lat, dec)};
};
LY6_THEORIES.PHYS_EARTH_SEASONS = {
  intro: 'Bên trái: quỹ đạo nhìn từ trên cao. Bên phải: Trái Đất phóng to, Mặt Trời ở bên trái, ranh giới ngày – đêm là đường vàng nét đứt.',
  lines: [
    {title: 'Xích vĩ của Mặt Trời (gần đúng)', tex: `\\sin ${t('dec', '\\delta')} = \\sin ${t('eps', '\\varepsilon')}\\,\\cos\\alpha\\;,\\quad \\alpha = \\dfrac{2\\pi\\,(${t('N', 'N')} - 172)}{365}`},
    {title: 'Góc cao Mặt Trời lúc giữa trưa', tex: `${t('h', 'h')} = 90^{\\circ} - |${t('phi', '\\varphi')} - ${t('dec', '\\delta')}|`},
    {title: 'Độ dài ngày', tex: `${t('D', 'D')} = \\dfrac{24}{\\pi}\\arccos\\!\\big(-\\tan ${t('phi', '\\varphi')}\\tan ${t('dec', '\\delta')}\\big)`},
  ],
  terms: {
    dec: ft('Xích vĩ δ của Mặt Trời', 'Vĩ độ của điểm mà Mặt Trời ở thiên đỉnh vào giữa trưa. Quanh năm δ dao động giữa +ε (hạ chí 21/6) và −ε (đông chí 22/12); bằng 0 ở xuân phân và thu phân. Ở đây vẽ bằng ranh giới ngày – đêm nghiêng so với trục.', ['terminator', 'axis'], (c) => V(ss(c).dec, '°')),
    eps: ft('Độ nghiêng của trục ε', 'Góc giữa trục quay của Trái Đất và pháp tuyến mặt phẳng quỹ đạo (≈ 23,5°); trục này giữ nguyên hướng trong không gian khi Trái Đất đi quanh Mặt Trời. Chính độ nghiêng này gây ra các mùa; kéo về 0° thì không còn mùa.', ['axis'], (c) => V(c.p.tilt, '°')),
    N: ft('Ngày thứ N trong năm', 'Số thứ tự của ngày kể từ 1/1 (ngày 172 là 21/6, hạ chí). Con số trên hình là ngày/tháng của thanh trượt; vị trí Trái Đất trên quỹ đạo thay đổi theo N.', ['orbit'], (c) => V(c.p.day, 'ngày')),
    phi: ft('Vĩ độ φ của nơi quan sát', 'Vị trí của người quan sát so với xích đạo: dương ở bắc bán cầu, âm ở nam bán cầu. Đường tròn đỏ trên Trái Đất là vĩ tuyến này.', ['lat'], (c) => V(c.p.lat, '°')),
    h: ft('Góc cao Mặt Trời lúc trưa h', 'Góc giữa tia nắng và mặt đất ở trưa, càng lớn thì ánh nắng càng thẳng, đất nhận nhiều năng lượng trên mỗi đơn vị diện tích hơn: đó là lí do mùa hè nóng. Hình tròn nhỏ ở góc trái dưới vẽ tia nắng.', ['ray'], (c) => V(ss(c).h, '°')),
    D: ft('Độ dài ngày D', 'Số giờ có nắng ở vĩ độ φ. Mùa hè ngày dài vì phần vĩ tuyến nằm trong nửa sáng lớn hơn nửa tối. Ở vĩ độ cao có thể có ngày hoặc đêm kéo dài 24 giờ.', ['lat', 'terminator'], (c) => V(ss(c).D, 'giờ')),
  },
  marks: {
    terminator: (c) => litAll(linesOf(c, '#F59E0B').filter((l) => l.dash)),
    axis: (c) => litAll([...linesOf(c, C.red).filter((l) => l.w === 2), ...textsOf(c, /^[BN]$/)]),
    orbit: (c) => litAll([...polysOf(c, C.grey).filter((q) => q.dash), ...textsOf(c, /^\d+\/\d+$/)]),
    lat: (c) => litAll([...polysOf(c, '#DC2626'), ...circlesOf(c, '#DC2626')]),
    ray: (c) => litAll([...arrowsOf(c, '#F59E0B'), ...textsOf(c, /Tia nắng/)]),
  },
};

// ================================================================== Con lắc Newton
LY6_THEORIES.PHYS_NEWTON_CRADLE = {
  intro: 'Quả cam là quả đang chuyển động. Đúng bấy nhiêu quả được nâng lên thì bấy nhiêu quả bật ra ở phía đối diện.',
  lines: [
    {title: 'Vận tốc ngay trước va chạm (bảo toàn cơ năng khi lắc)', tex: `${t('v', 'v')} = \\sqrt{2\\,g\\,${t('L', 'L')}\\,(1 - \\cos ${t('th', '\\theta_0')})}`},
    {title: 'Động lượng của các quả chuyển động', tex: `${t('p', `p = ${t('n', 'n')}\\,m\\,${t('v', 'v')}`)}`},
    {title: 'Có hao hụt: biên độ sau k lần va chạm', tex: `${t('ak', `\\theta_k = \\theta_0\\,(1 - ${t('loss', '\\varepsilon')})^{k}`)}`},
  ],
  terms: {
    v: ft('Vận tốc v ngay trước va chạm', 'Quả được nâng lên độ cao L(1 − cosθ₀) rồi thả; thế năng đó đổi hết thành động năng ở điểm thấp nhất nên v = √(2gh). Không phụ thuộc khối lượng quả. Dòng chữ đầu hình ghi giá trị này.', ['txtv', 'moving'], (c) => V(cradleSpeed(c.p.L / 100, c.p.th0), 'm/s')),
    L: ft('Chiều dài dây L', 'Dây dài thì quả rơi từ độ cao lớn hơn (với cùng góc) nên v lớn hơn.', ['strings'], (c) => V(c.p.L / 100, 'm')),
    th: ft('Góc nâng ban đầu θ₀', 'Góc lệch của dây so với phương thẳng đứng khi thả. θ₀ càng lớn, quả nâng càng cao và v càng lớn.', ['moving'], (c) => V(c.p.th0, '°')),
    n: ft('Số quả nâng lên n', 'Số quả được nâng; sau va chạm bật ra đúng n quả ở phía bên kia, mỗi quả có cùng vận tốc v. Chỉ cách này bảo toàn đồng thời động lượng và động năng.', ['moving'], (c) => V(Math.round(c.p.n))),
    p: ft('Động lượng p', 'Tổng động lượng của các quả chuyển động trước va chạm (m = 50 g mỗi quả). Tổng này truyền nguyên vẹn qua dãy quả sang phía bên kia.', ['txtp'], (c) => V(Math.round(c.p.n) * 0.05 * cradleSpeed(c.p.L / 100, c.p.th0), 'kg·m/s')),
    loss: ft('Hệ số hao hụt ε', 'Phần năng lượng (và biên độ) mất đi sau mỗi lần va chạm vì ma sát, biến dạng và tiếng động; ε = 0 là lí tưởng.', ['moving'], (c) => V(c.p.loss)),
    ak: ft('Biên độ sau k lần va chạm', 'Mỗi lần va chạm biên độ nhân với (1 − ε); sau 5 lần: θ₀(1 − ε)⁵. Trong ô là giá trị sau 5 lần.', ['moving'], (c) => V(c.p.th0 * Math.pow(1 - c.p.loss, 5), '°')),
  },
  marks: {
    txtv: (c) => litAll(textsOf(c, /^Vận tốc ngay trước/)),
    txtp: (c) => litAll(textsOf(c, /^Động lượng truyền đi/)),
    moving: (c) => litAll([...circlesOf(c, '#FB923C').filter((q) => q.r > 4), ...textsOf(c, /Quả đang chuyển động/)]),
    strings: (c) => litAll(linesOf(c, C.grey).filter((l) => l.w === 1.2)),
  },
};

// ================================================================== Rơi tự do
const ff = (c: FCtx) => {
  const st = fallPair(c.p.h, c.s.g, c.s.air === 'air', c.t);
  const k = (300 - 34) / c.p.h;
  const tAll = Math.max(st.ball.tEnd, st.feather.tEnd);
  const pl = FALL_PLACES[c.s.g] ?? FALL_PLACES.earth;
  return {st, k, Y: (m: number) => 34 + m * k, tAll, g: pl.g, tc: Math.min(c.t, tAll), vac: !st.inAir};
};
LY6_THEORIES.PHYS_FREE_FALL = {
  intro: 'Bi thép và lông chim thả cùng lúc. Trong chân không (hoặc trên Mặt Trăng) chúng rơi ngang nhau; công thức dưới đây đúng cho chân không.',
  lines: [
    {title: 'Quãng đường rơi', tex: `${t('s', 'h')} = \\tfrac12\\,${t('g', 'g')}\\,${t('t', 't')}^{2}`},
    {title: 'Vận tốc', tex: `${t('v', 'v')} = ${t('g', 'g')}\\,${t('t', 't')}\\qquad v^{2} = 2\\,${t('g', 'g')}\\,${t('s', 'h')}`},
    {title: 'Thời gian rơi và vận tốc chạm đất', tex: `${t('T', `t_{rơi} = \\sqrt{\\dfrac{2\\,${t('hh', 'H')}}{g}}`)}\\qquad ${t('vend', `v_{chạm} = \\sqrt{2\\,g\\,${t('hh', 'H')}}`)}`},
    {title: 'Trong không khí (sức cản tỉ lệ v²)', tex: `${t('vgh', 'v_{gh}')}\\;\\text{: vận tốc giới hạn, công thức trên không còn đúng}`, when: (c) => c.s.air === 'air' && (FALL_PLACES[c.s.g]?.rho ?? 1) > 0},
  ],
  terms: {
    s: ft('Quãng đường rơi h', 'Độ cao vật đã rơi tính từ vị trí thả, đọc trên thước bên trái. Tỉ lệ với t², nên các ảnh hoạt nghiệm cách đều thời gian có khoảng cách 1 : 3 : 5 : 7.', ['ballpos', 'strobe'], (c) => V(ff(c).st.ball.s, 'm')),
    g: ft('Gia tốc rơi tự do g', 'Gia tốc của mọi vật chỉ chịu tác dụng của trọng lực ở cùng một nơi: 9,8 m/s² trên Trái Đất, 3,72 trên Sao Hỏa, 1,62 trên Mặt Trăng. Không phụ thuộc khối lượng, nên bi thép và lông chim rơi ngang nhau khi không có không khí. Là độ dốc của đồ thị v(t).', ['gv'], (c) => V(ff(c).g, 'm/s²')),
    t: ft('Thời gian rơi t', 'Thời gian kể từ lúc thả; vạch đỏ trên hai đồ thị đánh dấu thời điểm đang xét.', ['cursor'], (c) => V(ff(c).tc, 's')),
    v: ft('Vận tốc v', 'Tốc độ tại thời điểm t, tăng đều theo thời gian; mũi tên đỏ cạnh bi dài theo v. Mỗi giây tăng thêm g.', ['varrow', 'gv'], (c) => V(ff(c).st.ball.v, 'm/s')),
    hh: ft('Độ cao thả H', 'Khoảng cách từ vị trí thả tới đất (thanh trượt "Độ cao thả").', ['ruler'], (c) => V(c.p.h, 'm')),
    T: ft('Thời gian rơi hết độ cao H', 'Nghiệm của H = ½gt²: thời gian chỉ phụ thuộc H và g, không phụ thuộc khối lượng vật.', ['ruler'], (c) => V(fallTime(c.p.h, ff(c).g), 's')),
    vend: ft('Vận tốc chạm đất', 'Vận tốc ngay khi chạm đất trong chân không. Cùng độ cao, trên Mặt Trăng vật chạm đất chậm hơn (g nhỏ).', ['vgraph'], (c) => V(impactSpeed(c.p.h, ff(c).g), 'm/s')),
    vgh: ft('Vận tốc giới hạn v_gh', 'Khi lực cản không khí cân bằng trọng lực thì vật không nhanh thêm nữa: v_gh. Bi thép khoảng 74 m/s, lông chim chỉ khoảng 1,3 m/s nên lông chim rơi rất chậm trong không khí.', ['vgraph']),
  },
  marks: {
    ballpos: (c) => {
      const q = ff(c);
      return hAll(hRing(128, q.Y(q.st.ball.s), 16), hSpan(34, q.Y(0), 34, q.Y(q.st.ball.s), `${nf(q.st.ball.s)} m`));
    },
    strobe: (c) => litAll(linesOf(c, C.blue).filter((l) => l.dash)),
    gv: () => hRect(292, 176, 240, 118),
    cursor: (c) => {
      const q = ff(c);
      const x = 292 + (q.tc / q.tAll) * 240;
      return hAll(hGuide(x, 28, x, 146), hGuide(x, 176, x, 294), hTag(x, 22, `t = ${nf(q.tc)} s`));
    },
    varrow: (c) => litAll(arrowsOf(c, C.red)),
    ruler: (c) => hAll(hRect(40, 28, 14, 281), hSpan(30, 34, 30, 300, `H = ${nf(c.p.h)} m`)),
    vgraph: () => hRect(292, 176, 240, 118),
  },
};
void rad;
