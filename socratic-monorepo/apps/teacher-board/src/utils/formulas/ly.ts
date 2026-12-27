import type {Shape} from '../presets/types';
import {CATH, MOVER_GRAPH as G, moversOf, moverView, photo, RAIL, railHalf, rodState, TUBE, UMAX, uX} from '../presets/lyScene4';
import {C, deg, rad} from '../presets/sceneKit';
import {boatDynamics} from '../presets/lyScene1';
import {kettleNow, kettleOf, mixOf, mixTemps} from '../presets/lyScene5';
import {ft, t, nf, nfT, V} from './dsl';
import type {FCtx, Theory} from './types';
import {arrowsOf, hAll, hArc, hArrow, hGuide, hLine, hRect, hRing, hSpan, hTag, linesOf, lit, litAll} from './hl';

/** Công thức các mô hình Vật lí (họ SCENE_LAB / CURVE_LAB / lõi). */
export const LY_THEORIES: Record<string, Theory<any>> = {};

// ------------------------------------------------------------------ Tổng hợp vận tốc: thuyền qua sông
const bd = (c: FCtx) => boatDynamics(c.p.vb, c.p.vr, c.p.th, c.p.W);
const boat: Theory<Shape[]> = {
  intro: 'Chỉ số của vận tốc: 1 = thuyền, 2 = nước, 3 = bờ. Chạm vào từng vectơ hoặc từng đại lượng để thấy nó trên hình.',
  lines: [
    {title: 'Công thức cộng vận tốc', tex: `${t('v13', '\\vec v_{13}')} = ${t('v12', '\\vec v_{12}')} + ${t('v23', '\\vec v_{23}')}`},
    {
      title: 'Phân tích theo hai phương (vuông góc bờ và dọc bờ)',
      tex: `${t('vperp', 'v_{\\perp}')} = ${t('projp', `${t('v12', 'v_{12}')}${t('cos', '\\cos\\theta')}`)}\\qquad ${t('vpar', 'v_{\\parallel}')} = ${t('v23', 'v_{23}')} + ${t('projl', `${t('v12', 'v_{12}')}${t('sin', '\\sin\\theta')}`)}`,
    },
    {title: 'Thời gian qua sông và quãng bị trôi', tex: `${t('T', 'T')} = ${t('Tfrac', `\\dfrac{${t('W', 'W')}}{${t('vperp', 'v_{\\perp}')}}`)}\\qquad ${t('drift', 's')} = ${t('vpar', 'v_{\\parallel}')}\\,T`},
  ],
  terms: {
    v13: ft('Vận tốc của thuyền so với bờ', 'Đây là vận tốc em thấy khi đứng trên bờ nhìn thuyền chạy: vừa tiến sang bên kia vừa bị nước cuốn xuôi. Nó bằng tổng vectơ của hai vận tốc còn lại (chỉ số "2" ở giữa nối hai vận tốc với nhau).', ['v13'], (c) => V(bd(c).speed, 'm/s', `\\sqrt{v_\\perp^2 + v_\\parallel^2}`)),
    v12: ft('Vận tốc của thuyền so với nước', 'Vận tốc do động cơ tạo ra nếu nước đứng yên. Hướng của nó là hướng mũi thuyền; độ lớn không đổi khi em đổi góc lái.', ['v12'], (c) => V(c.p.vb, 'm/s')),
    v23: ft('Vận tốc của nước so với bờ', 'Vận tốc của dòng nước đối với bờ, chảy dọc theo bờ. Thuyền nằm trong nước nên bị cuốn đi theo đúng vận tốc này.', ['v23'], (c) => V(c.p.vr, 'm/s')),
    vperp: ft('Thành phần vuông góc bờ', 'Chỉ phần vận tốc hướng thẳng sang bờ bên kia mới làm thuyền tiến lại gần bờ đối diện. Dòng nước chảy dọc bờ nên không đóng góp vào thành phần này.', ['vperp'], (c) => V(bd(c).vy, 'm/s', `${nfT(c.p.vb)}\\cdot\\cos ${nfT(c.p.th)}^\\circ`)),
    projp: ft('v₁₂·cosθ: hình chiếu của v₁₂ lên phương vuông góc bờ', 'Lấy vận tốc thuyền–nước chiếu lên phương vuông góc bờ. Vì θ đo từ phương vuông góc bờ nên hình chiếu có hệ số cosθ: lái thẳng (θ = 0) thì lấy trọn v₁₂, lái càng xiên thì phần tiến sang bờ bên kia càng nhỏ.', ['v12', 'theta', 'vperp'], (c) => V(bd(c).vy, 'm/s', `${nfT(c.p.vb)}\\cdot\\cos ${nfT(c.p.th)}^\\circ`)),
    cos: ft('cosθ, hệ số chiếu lên phương vuông góc bờ', 'θ là góc giữa mũi thuyền và phương vuông góc với bờ. Hình chiếu của một vectơ lên một phương bằng độ lớn nhân cos của góc hợp với phương đó, nên thành phần sang bờ bên kia là v₁₂cosθ.', ['theta', 'vperp'], (c) => V(Math.cos(rad(c.p.th)), undefined, `\\cos ${nfT(c.p.th)}^\\circ`)),
    vpar: ft('Thành phần dọc bờ', 'Phần vận tốc làm thuyền trôi dọc theo bờ: nước đẩy xuôi (v₂₃) cộng với phần mũi thuyền hướng xuôi hoặc ngược dòng (v₁₂sinθ, mang dấu theo góc lái).', ['vpar'], (c) => V(bd(c).vx, 'm/s', `${nfT(c.p.vr)} + ${nfT(c.p.vb)}\\cdot\\sin ${nfT(c.p.th)}^\\circ`)),
    projl: ft('v₁₂·sinθ: hình chiếu của v₁₂ lên phương dọc bờ', 'Lái xuôi dòng (θ > 0) thì cộng thêm vào vận tốc nước; lái ngược dòng (θ < 0) thì trừ bớt, và nếu đủ lớn có thể triệt tiêu dòng nước.', ['v12', 'theta', 'vpar'], (c) => V(c.p.vb * Math.sin(rad(c.p.th)), 'm/s', `${nfT(c.p.vb)}\\cdot\\sin ${nfT(c.p.th)}^\\circ`)),
    sin: ft('sinθ, hệ số chiếu lên phương dọc bờ', 'Phương dọc bờ vuông góc với phương vuông góc bờ, nên hình chiếu của v₁₂ lên nó có hệ số sinθ. Nó bằng 0 khi lái thẳng và đổi dấu khi đổi hướng lái.', ['theta', 'vpar'], (c) => V(Math.sin(rad(c.p.th)), undefined, `\\sin ${nfT(c.p.th)}^\\circ`)),
    T: ft('Thời gian qua sông', 'Thuyền tiến sang bờ bên kia đều với vận tốc v⊥ nên thời gian bằng bề rộng sông chia cho v⊥. Muốn qua nhanh nhất phải lái sao cho v⊥ lớn nhất, tức lái thẳng vuông góc bờ.', ['span-w', 'vperp'], (c) => V(bd(c).T, 's')),
    Tfrac: ft('Bề rộng sông chia vận tốc vuông góc bờ', 'Quãng đường phải đi theo phương vuông góc bờ là W, vận tốc theo phương đó là v⊥. Thời gian = quãng đường chia vận tốc.', ['span-w', 'vperp'], (c) => V(bd(c).T, 's', `\\dfrac{${nfT(c.p.W)}}{${nfT(bd(c).vy)}}`)),
    W: ft('Bề rộng sông', 'Khoảng cách giữa hai bờ, đo vuông góc với bờ.', ['span-w'], (c) => V(c.p.W, 'm')),
    drift: ft('Quãng thuyền bị trôi dọc bờ', 'Trong suốt thời gian T qua sông, thuyền còn chuyển động dọc bờ với vận tốc v∥ nên bị lệch khỏi điểm đối diện bến xuất phát một quãng s = v∥·T (âm nghĩa là lệch ngược dòng).', ['span-drift', 'vpar'], (c) => V(bd(c).drift, 'm')),
  },
  marks: {
    v12: (c) => litAll(arrowsOf(c, C.blue)),
    v23: (c) => litAll(arrowsOf(c, C.purple)),
    v13: (c) => litAll(arrowsOf(c, C.red)),
    vperp: (c) => {
      const a = arrowsOf(c, C.red)[0];
      return a ? hAll(hGuide(a.x2, a.y1, a.x2, a.y2), hArrow(a.x1, a.y1, a.x1, a.y2), hTag(a.x1 - 24, (a.y1 + a.y2) / 2, 'v⊥', {size: 12})) : [];
    },
    vpar: (c) => {
      const a = arrowsOf(c, C.red)[0];
      return a ? hAll(hGuide(a.x1, a.y2, a.x2, a.y2), hArrow(a.x1, a.y1, a.x2, a.y1), hTag((a.x1 + a.x2) / 2, a.y1 + 24, 'v∥', {size: 12})) : [];
    },
    theta: (c) => {
      const a = arrowsOf(c, C.blue)[0];
      if (!a) return [];
      const ang = (Math.atan2(-(a.y2 - a.y1), a.x2 - a.x1) * 180) / Math.PI; // góc toán học của v12
      return hAll(hLine(a.x1, a.y1, a.x1, a.y1 - 56, {w: 2.4, dash: '5 4'}), hArc(a.x1, a.y1, 34, ang, 90, {fill: true}), hTag(a.x1 + (c.p.th >= 0 ? -16 : 16), a.y1 - 44, 'θ'));
    },
    'span-w': (c) => {
      const banks = linesOf(c, '#4E7F3C').sort((u, v) => u.y1 - v.y1);
      return banks.length >= 2 ? hSpan(74, banks[1].y1, 74, banks[0].y1, `W = ${nf(c.p.W)} m`, 0) : [];
    },
    'span-drift': (c) => {
      const path = linesOf(c, C.grey).find((l) => l.dash === '5 4');
      return path ? hAll(lit(path), hLine(path.x1, path.y2, path.x2, path.y2, {w: 3.6}), hTag((path.x1 + path.x2) / 2, path.y2 - 12, `s = ${nf(bd(c).drift)} m`)) : [];
    },
  },
};
LY_THEORIES.PHYS_RELATIVE_VELOCITY = boat;
void deg;

// ------------------------------------------------------------------ Hai vật gặp nhau, thanh trên ray, quang điện (lyScene4)
const mv = (c: FCtx) => moversOf(c.p, c.s as Record<string, string>);
const mu = (c: FCtx) => (c.s.unit === 'ms' ? {v: 'm/s', x: 'm', t: 's'} : {v: 'km/h', x: 'km', t: 'h'});
const carts = (c: FCtx, i: number) => (c.shapes ?? []).filter((h): h is Extract<Shape, {t: 'line'}> => h.t === 'line' && !!h.arrow && h.stroke === (i ? C.orange : C.blue)).flatMap((l) => hArrow(l.x1, l.y1, l.x2, l.y2));
LY_THEORIES.PHYS_TWO_MOVERS = {
  lines: [
    {title: 'Tọa độ của mỗi vật (gốc ở A)', when: (c) => c.s.dir === 'opposite' || c.s.dir === 'same', tex: `x_1 = ${t('v1', 'v_1')}\\,t\\qquad x_2 = ${t('d', 'AB')} \\mp ${t('v2', 'v_2')}\\,(t - ${t('tre', 't_0')})`},
    {title: 'Điều kiện gặp nhau', when: (c) => c.s.dir !== 'round', tex: `${t('meet', 'x_1 = x_2')}`},
    {title: 'Lượt đi, rồi lượt quay về từ B', when: (c) => c.s.dir === 'back' || c.s.dir === 'backAB', tex: `x_1 = ${t('v1', 'v_1')}\\,t\\qquad x_1 = ${t('d', 'AB')} - v_1\\,(t - t_B)`},
    {title: 'Tốc độ trung bình cả đi lẫn về', when: (c) => c.s.dir === 'round', tex: `v_{tb} = \\dfrac{2\\,${t('d', 'AB')}}{\\dfrac{AB}{${t('v1', 'v_{di}')}} + t_{nghi} + \\dfrac{AB}{${t('v2', 'v_{ve}')}}}`},
    {title: 'Vận tốc trung bình', when: (c) => c.s.dir === 'round', tex: `\\vec v = \\dfrac{\\text{độ dịch chuyển}}{\\text{thời gian}}`},
  ],
  terms: {
    v1: ft('Vận tốc vật 1', 'Vật thứ nhất đi từ A, cứ mỗi đơn vị thời gian đi thêm đúng chừng ấy quãng đường.', ['v1'], (c) => V(mv(c).v1, mu(c).v)),
    v2: ft('Vận tốc vật 2', 'Dấu trừ khi hai vật đi ngược chiều, dấu cộng khi cùng chiều, vì chiều dương chọn từ A sang B.', ['v2'], (c) => V(mv(c).v2, mu(c).v)),
    d: ft('Khoảng cách ban đầu', 'Tọa độ lúc đầu của vật thứ hai khi gốc đặt tại A.', ['d'], (c) => V(mv(c).d, mu(c).x)),
    tre: ft('Thời gian xuất phát muộn', 'Trước thời điểm này vật thứ hai còn đứng yên, công thức của nó chỉ dùng từ lúc đó trở đi.', ['tre'], (c) => V(mv(c).delay, mu(c).t)),
    meet: ft('Gặp nhau', 'Cùng một lúc hai vật ở cùng một chỗ, trên đồ thị là giao điểm của hai đường.', ['meet']),
  },
  marks: {
    v1: (c) => carts(c, 0),
    v2: (c) => carts(c, 1),
    d: (c) => { const m = mv(c); const {X} = moverView(m); return m.d > 0 ? hSpan(X(0), 200, X(m.d), 200) : []; },
    tre: (c) => { const m = mv(c); const x = G.x + (m.delay / moverView(m).T) * G.w; return m.delay > 0 && m.delay <= moverView(m).T ? hLine(x, G.y, x, G.y + G.h) : []; },
    meet: (c) => { const {meet, T, lo, hi} = moverView(mv(c)); return meet ? hRing(G.x + (meet.t / T) * G.w, G.y + G.h - ((meet.x - lo) / (hi - lo)) * G.h, 13) : []; },
  },
};
const rod = (c: FCtx) => rodState(c.p, c.s as Record<string, string>);
const lineOf = (c: FCtx, color: string) => (c.shapes ?? []).flatMap((h) => (h.t === 'line' && h.arrow && h.stroke === color ? hArrow(h.x1, h.y1, h.x2, h.y2) : []));
LY_THEORIES.PHYS_RAIL_ROD = {
  lines: [
    {title: 'Kéo thanh: suất điện động cảm ứng', tex: `${t('emf', '\\varepsilon')} = ${t('B', 'B')}\\,${t('l', 'l')}\\,${t('v', 'v')}\\qquad ${t('I', 'I')} = \\dfrac{\\varepsilon}{R}`},
    {title: 'Lực từ tác dụng lên thanh', tex: `${t('F', 'F')} = B\\,I\\,l`},
  ],
  terms: {
    B: ft('Cảm ứng từ', 'Từ trường đều, vuông góc với mặt phẳng chứa hai ray; dấu chéo là đi vào, dấu chấm là đi ra.', ['B'], (c) => V(c.p.B, 'T')),
    l: ft('Chiều dài thanh giữa hai ray', 'Chỉ đoạn thanh nằm giữa hai ray mới có dòng điện và chịu lực, tính bằng mét khi thay số.', ['l'], (c) => V(c.p.l, 'cm')),
    v: ft('Tốc độ của thanh', 'Thanh càng chạy nhanh thì diện tích của mạch kín đổi càng nhanh, từ thông đổi càng nhanh.', ['v'], (c) => (c.s.mode === 'power' ? null : V(c.p.v, 'm/s'))),
    emf: ft('Suất điện động cảm ứng', 'Xuất hiện trong thanh khi thanh cắt các đường sức từ, thanh đóng vai trò một nguồn điện.', ['I'], (c) => (c.s.mode === 'power' ? null : V(rod(c).emf, 'V'))),
    I: ft('Cường độ dòng điện', 'Chiều dòng điện cảm ứng sao cho lực từ của nó cản lại chuyển động đã sinh ra nó.', ['I'], (c) => V(rod(c).I, 'A')),
    F: ft('Lực từ', 'Lực từ lên đoạn thanh có dòng điện, chiều xác định bằng quy tắc bàn tay trái.', ['F'], (c) => V(rod(c).F, 'N')),
  },
  marks: {
    B: () => hRect(142, RAIL.y - 110, 366, 212, {rx: 10}),
    l: (c) => hSpan(118, RAIL.y - railHalf(c.p), 118, RAIL.y + railHalf(c.p)),
    v: (c) => lineOf(c, C.green),
    I: (c) => lineOf(c, C.orange),
    F: (c) => lineOf(c, C.red),
  },
};
const ph = (c: FCtx) => photo(c.p, c.s as Record<string, string>);
LY_THEORIES.PHYS_PHOTOELECTRIC = {
  lines: [
    {title: 'Năng lượng photon', tex: `${t('eps', '\\varepsilon')} = \\dfrac{hc}{${t('lam', '\\lambda')}}`},
    {title: 'Phương trình Einstein', tex: `\\dfrac{hc}{\\lambda} = ${t('A', 'A')} + ${t('Ed', 'W_{\\text{đmax}}')}`},
    {title: 'Hiệu điện thế hãm', tex: `e\\,${t('Uh', 'U_h')} = W_{\\text{đmax}}`},
  ],
  terms: {
    eps: ft('Năng lượng một photon', 'Mỗi electron chỉ hấp thụ trọn một photon, nên chính năng lượng này quyết định electron có thoát ra được không.', ['lam'], (c) => V(ph(c).eps, 'eV')),
    lam: ft('Bước sóng ánh sáng', 'Bước sóng càng ngắn thì mỗi photon mang năng lượng càng lớn.', ['lam'], (c) => V(c.p.lam, 'nm')),
    A: ft('Công thoát', 'Năng lượng tối thiểu để kéo một electron ra khỏi bề mặt kim loại, mỗi kim loại một giá trị.', ['A'], (c) => V(ph(c).A, 'eV')),
    Ed: ft('Động năng ban đầu cực đại', 'Phần năng lượng còn dư sau khi thắng công thoát, dành cho những electron ở ngay bề mặt.', ['Ed'], (c) => V(ph(c).Ed, 'eV')),
    Uh: ft('Hiệu điện thế hãm', 'Hiệu điện thế ngược vừa đủ để cả electron nhanh nhất cũng không tới được anode, khi đó dòng điện tắt.', ['Uh'], (c) => V(ph(c).Uh, 'V')),
  },
  marks: {
    lam: (c) => hRing(130 + ((c.p.lam - 100) / 900) * 300, 17.5, 11),
    A: () => hRect(CATH - 20, TUBE.cy - 46, 32, 92),
    Ed: (c) => (ph(c).emit ? hTag(290, 150, 'electron nhanh nhất') : []),
    Uh: (c) => (ph(c).emit && ph(c).Uh <= UMAX ? hTag(uX(-ph(c).Uh), 358, 'dòng tắt ở đây') : []),
  },
};

const mx = (c: FCtx) => mixOf(c.p, c.s as Record<string, string>);
LY_THEORIES.PHYS_HEAT_MIX = {
  intro: 'Trong bình cách nhiệt, nhiệt chỉ truyền qua lại giữa nước, vật thả vào và thành bình.',
  lines: [
    {title: 'Nhiệt lượng khi đổi nhiệt độ', tex: `${t('Q', 'Q')} = ${t('m', 'm')}\\,${t('c', 'c')}\\,${t('dt', '\\Delta t')}`},
    {title: 'Phương trình cân bằng nhiệt', tex: `${t('toa', 'Q_{\\text{tỏa}}')} = ${t('thu', 'Q_{\\text{thu}}')}`},
    {title: 'Nhiệt độ cân bằng', tex: `${t('tcb', 't_{cb}')} = \\dfrac{\\sum m_i c_i t_i}{\\sum m_i c_i}`},
  ],
  terms: {
    Q: ft('Nhiệt lượng', 'Phần nội năng một vật nhận thêm hay mất đi khi đổi nhiệt độ mà không chuyển thể.', ['body', 'water']),
    m: ft('Khối lượng', 'Khối lượng của từng vật trao đổi nhiệt, tính bằng kg khi thay số.', ['body', 'water'], (c) => V(c.p.m2, 'kg')),
    c: ft('Nhiệt dung riêng', 'Nhiệt lượng để 1 kg chất tăng thêm 1 °C. Nước lớn hơn các kim loại nhiều lần nên đổi nhiệt độ chậm.', ['body']),
    dt: ft('Độ biến thiên nhiệt độ', 'Lấy nhiệt độ cao trừ nhiệt độ thấp của riêng vật đó, không lấy hiệu giữa hai vật.', ['thermo']),
    toa: ft('Nhiệt lượng tỏa ra', 'Tổng nhiệt lượng của những vật nguội đi.', ['body'], (c) => (mx(c).bad ? null : V(mx(c).Qtoa, 'J'))),
    thu: ft('Nhiệt lượng thu vào', 'Tổng nhiệt lượng của những vật ấm lên; hệ cách nhiệt nên đúng bằng phần tỏa ra.', ['water'], (c) => (mx(c).bad ? null : V(mx(c).Qthu, 'J'))),
    tcb: ft('Nhiệt độ cân bằng', 'Mức nhiệt độ chung, nằm giữa các nhiệt độ đầu và gần phía vật có tích mc lớn hơn.', ['thermo'], (c) => (mx(c).bad ? null : V(mx(c).Teq, '°C'))),
  },
  marks: {
    water: () => hRect(122, 240, 156, 116, {fill: false}),
    body: (c) => (mixTemps(c.p, c.s as Record<string, string>, c.t) && c.s.vat !== 'water' ? hRing(200, c.t > 1.5 ? 330 : 96, 30) : hRect(114, 44, 84, 58, {fill: false})),
    thermo: () => hRect(250, 44, 18, 296, {rx: 9}),
  },
};
const ke = (c: FCtx) => kettleOf(c.p, c.s as Record<string, string>);
LY_THEORIES.PHYS_KETTLE = {
  lines: [
    {title: 'Nhiệt lượng cần để đun', tex: `${t('Q', 'Q')} = \\big(${t('m', 'm')}\\,${t('c', 'c')} + m_{\\text{vỏ}}c_{\\text{vỏ}}\\big)\\,${t('dt', '\\Delta t')}`},
    {title: 'Điện năng và hiệu suất', tex: `${t('A', 'A')} = ${t('P', 'P')}\\,${t('tau', '\\tau')} \\qquad ${t('H', 'H')} = \\dfrac{Q}{A}`},
    {title: 'Khi đã sôi', tex: `Q = ${t('L', 'L')}\\,m_{\\text{hơi}}`},
  ],
  terms: {
    Q: ft('Nhiệt lượng có ích', 'Phần nhiệt nước và vỏ ấm nhận để nóng lên tới nhiệt độ cần đạt.', ['water'], (c) => V(ke(c).Q, 'J')),
    m: ft('Khối lượng nước', 'Một lít nước nặng xấp xỉ một kilogam.', ['water'], (c) => V(c.p.m, 'kg')),
    c: ft('Nhiệt dung riêng của nước', 'Nhiệt lượng để 1 kg nước tăng thêm 1 °C, khoảng 4200 J/(kg·K).', ['water']),
    dt: ft('Độ tăng nhiệt độ', 'Nhiệt độ cần đạt trừ nhiệt độ đầu của nước.', ['thermo'], (c) => V(Math.max(0, ke(c).td - c.p.t0), '°C')),
    A: ft('Điện năng tiêu thụ', 'Toàn bộ năng lượng lấy từ nguồn, gồm cả phần thất thoát ra không khí.', ['knob'], (c) => V(ke(c).A, 'J')),
    P: ft('Công suất', 'Năng lượng bếp hay ấm cung cấp mỗi giây.', ['knob'], (c) => V(c.p.P, 'W')),
    tau: ft('Thời gian đun', 'Khoảng thời gian cấp điện tới lúc nước đạt nhiệt độ cần đạt.', ['graph'], (c) => V(ke(c).heat, 's')),
    H: ft('Hiệu suất', 'Tỉ số giữa nhiệt lượng có ích và điện năng tiêu thụ, luôn không quá 100 %.', ['knob'], (c) => V(c.p.H, '%')),
    L: ft('Nhiệt hóa hơi riêng', 'Nhiệt lượng để 1 kg nước đang sôi hóa hơi hết, lúc này nhiệt độ không tăng.', ['steam']),
  },
  marks: {
    water: (c) => (kettleNow(c.p, c.t, c.s as Record<string, string>).gone < c.p.m ? hRect(88, 170, 134, 148, {fill: false}) : []),
    thermo: () => hRect(197, 44, 18, 262, {rx: 9}),
    knob: () => hRect(72, 352, 166, 20, {rx: 10, fill: false}),
    graph: () => hRect(324, 34, 224, 266, {fill: false}),
    steam: () => hRing(46, 110, 36),
  },
};
