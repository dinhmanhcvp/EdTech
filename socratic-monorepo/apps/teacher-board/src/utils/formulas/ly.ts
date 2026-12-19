import type {Shape} from '../presets/types';
import {C, deg, rad} from '../presets/sceneKit';
import {boatDynamics} from '../presets/lyScene1';
import {ft, t, nf, nfT, V} from './dsl';
import type {FCtx, Theory} from './types';
import {arrowsOf, hAll, hArc, hArrow, hGuide, hLine, hSpan, hTag, linesOf, lit, litAll} from './hl';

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
