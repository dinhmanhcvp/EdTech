import type {Shape} from '../presets/types';
import {C} from '../presets/sceneKit';
import {measureStats, measurements} from '../presets/lyScene1';
import {ft, nf, t, V} from './dsl';
import type {FCtx, Theory} from './types';
import {hAll, hSpan, hTag, linesOf, litAll, circlesOf, rectsOf} from './hl';

/** Công thức Vật lí 8: sai số phép đo. */
export const LY8_THEORIES: Record<string, Theory<Shape[]>> = {};

const me = (c: FCtx) => {
  const n = Math.round(c.p.n);
  const vals = measurements(10, c.p.res, n, c.p.sd);
  return {n, vals, st: measureStats(vals, c.p.res)};
};
const X = (v: number) => 180 + (v - 10) * 250;
LY8_THEORIES.PHYS_MEASUREMENT_ERROR = {
  intro: 'Mỗi chấm xanh là một lần đo của vật dài thật 10 cm. Vạch đỏ là giá trị trung bình Ā, dải cam là khoảng A = Ā ± ΔA.',
  lines: [
    {title: 'Giá trị trung bình', tex: `${t('mean', `\\bar A = \\dfrac{A_1 + A_2 + \\dots + A_n}{${t('n', 'n')}}`)}`},
    {title: 'Sai số tuyệt đối của từng lần đo và trung bình', tex: `${t('dAi', `\\Delta A_i = |A_i - \\bar A|`)}\\qquad ${t('dA', `\\overline{\\Delta A} = \\dfrac{\\sum \\Delta A_i}{n}`)}`},
    {title: 'Sai số toàn phần', tex: `${t('tot', `\\Delta A = ${t('dA', '\\overline{\\Delta A}')} + ${t('dc', '\\Delta A\'')}`)}\\qquad ${t('dc', `\\Delta A' = \\dfrac{${t('res', '\\text{độ chia nhỏ nhất}')}}{2}`)}`},
    {title: 'Sai số tỉ đối và cách viết kết quả', tex: `${t('rel', `\\delta = \\dfrac{\\Delta A}{\\bar A}\\times 100\\%`)}\\qquad A = \\bar A \\pm \\Delta A`},
  ],
  terms: {
    mean: ft('Giá trị trung bình Ā', 'Giá trị tốt nhất ước lượng cho đại lượng đo: các sai số ngẫu nhiên dương và âm triệt tiêu lẫn nhau khi lấy trung bình. Vạch đỏ trên trục số.', ['avg'], (c) => V(me(c).st.mean, 'cm')),
    n: ft('Số lần đo n', 'Đo càng nhiều lần thì sai số ngẫu nhiên của giá trị trung bình càng nhỏ; mỗi chấm xanh là một lần đo.', ['dots'], (c) => V(me(c).n)),
    dAi: ft('Sai số tuyệt đối từng lần ΔAᵢ', 'Khoảng cách giữa từng giá trị đo và giá trị trung bình, luôn không âm. Trên trục số là khoảng cách ngang từ mỗi chấm xanh tới vạch đỏ.', ['dots', 'avg']),
    dA: ft('Sai số ngẫu nhiên trung bình', 'Trung bình các ΔAᵢ; cho biết các lần đo tản mạn quanh Ā nhiều hay ít (do cách đặt, cách nhìn, ...).', ['band'], (c) => V(me(c).st.dA, 'cm')),
    res: ft('Độ chia nhỏ nhất', 'Khoảng cách giữa hai vạch liền nhau trên dụng cụ. Đọc số không thể chính xác hơn một phần độ chia, kể cả khi đo nhiều lần.', ['dots'], (c) => V(c.p.res, 'cm')),
    dc: ft("Sai số dụng cụ ΔA′", 'Lấy bằng nửa độ chia nhỏ nhất. Không giảm được bằng cách đo nhiều lần mà chỉ giảm khi dùng dụng cụ có độ chia nhỏ hơn.', ['band'], (c) => V(c.p.res / 2, 'cm')),
    tot: ft('Sai số tuyệt đối toàn phần ΔA', 'Tổng sai số ngẫu nhiên và sai số dụng cụ; nửa độ rộng dải cam trên hình: giá trị thật nằm trong khoảng Ā ± ΔA.', ['band'], (c) => V(me(c).st.total, 'cm')),
    rel: ft('Sai số tỉ đối δ', 'Tỉ số giữa sai số toàn phần và giá trị trung bình, tính bằng phần trăm: cho biết phép đo chính xác tới mức nào so với độ lớn của đại lượng.', ['band'], (c) => V(100 * me(c).st.rel, '%')),
  },
  marks: {
    avg: (c) => litAll(linesOf(c, C.red).filter((l) => l.w === 2 && l.x1 === l.x2 && l.y1 < 200)),
    dots: (c) => litAll(circlesOf(c, C.blue).filter((q) => q.r === 3.8)),
    band: (c) => {
      const st = me(c).st;
      const x0 = Math.max(30, X(st.mean - st.total));
      const x1 = Math.min(330, X(st.mean + st.total));
      return hAll(hSpan(x0, 262 + 40, x1, 262 + 40, `ΔA = ${nf(st.total)} cm`), litAll(rectsOf(c, C.orange)), hTag((x0 + x1) / 2, 262 + 62, `A = ${nf(st.mean)} ± ${nf(st.total)} cm`));
    },
  },
};
