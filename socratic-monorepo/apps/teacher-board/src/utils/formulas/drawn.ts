import type {Shape} from '../presets/types';
import {pendulumT, slide} from '../drawn/sceneMech';
import {bloodAt} from '../drawn/sceneLife';
import {cell, MOLS, pushed, thrown} from '../drawn/sceneMore';
import {incidence, snell} from '../drawn/sceneOptics';
import {GENE_THEORIES} from './drawnGene';
import {ft, t, V} from './dsl';
import type {Theory} from './types';

/**
 * Công thức cho các mô hình đọc từ nét vẽ tay (utils/drawn). Bố cục tùy hình vẽ nên phần lớn chỉ có lời giải thích và giá trị sống;
 * đại lượng đã ghi sẵn cạnh vật trong hình.
 */
export const DRAWN_THEORIES: Record<string, Theory<Shape[]>> = {
  ...GENE_THEORIES,
  DRAWN_LEVER: {
    intro: 'Thanh quay quanh điểm tựa. Mỗi vật tạo một moment làm thanh quay về phía nó.',
    lines: [
      {title: 'Moment lực', tex: `${t('M', 'M')} = ${t('F', 'F')}\\,${t('d', 'd')}`},
      {title: 'Điều kiện cân bằng', tex: `${t('can', '\\textstyle\\sum M_{\\text{trái}} = \\sum M_{\\text{phải}}')}`},
      {title: 'Hai vật ở hai bên', tex: `${t('hai', 'F_1 d_1 = F_2 d_2 \\;\\Rightarrow\\; \\dfrac{F_1}{F_2} = \\dfrac{d_2}{d_1}')}`},
    ],
    terms: {
      M: ft('Moment lực M', 'Đại lượng cho biết lực làm vật quay mạnh hay yếu quanh điểm tựa, đơn vị N·m.', []),
      F: ft('Lực F', 'Ở đây là trọng lượng của vật treo hoặc đặt trên thanh: F = P = mg.', []),
      d: ft('Cánh tay đòn d', 'Khoảng cách từ điểm tựa tới giá của lực. Khi thanh nằm ngang, đó là khoảng cách dọc theo thanh.', []),
      can: ft('Quy tắc moment', 'Thanh cân bằng khi tổng moment làm quay sang trái bằng tổng moment làm quay sang phải.', []),
      hai: ft('Lực và cánh tay đòn tỉ lệ nghịch', 'Cánh tay đòn dài gấp bao nhiêu thì lực cần dùng nhỏ đi bấy nhiêu.', []),
    },
    marks: {},
  },
  DRAWN_INCLINE: {
    intro: 'Trọng lực được tách thành phần kéo vật xuống dốc và phần ép vật vào mặt nghiêng.',
    lines: [
      {title: 'Hai thành phần của trọng lực', tex: `${t('Px', 'P_x = mg\\sin\\alpha')}\\;;\\quad ${t('Py', 'P_y = mg\\cos\\alpha = N')}`},
      {title: 'Lực ma sát trượt', tex: `F_{ms} = ${t('mu', '\\mu')}\\,N`},
      {title: 'Gia tốc khi trượt xuống', tex: `${t('a', 'a')} = g(\\sin\\alpha - \\mu\\cos\\alpha)`},
      {title: 'Điều kiện trượt', tex: `${t('dk', '\\tan\\alpha > \\mu')}`},
    ],
    terms: {
      Px: ft('Thành phần kéo xuống', 'Song song với mặt nghiêng. Góc càng lớn, thành phần này càng lớn.', [], (c) => V(slide(c.p).px, 'N')),
      Py: ft('Thành phần ép vào mặt nghiêng', 'Vuông góc với mặt nghiêng, cân bằng với phản lực N. Góc càng lớn, thành phần này càng nhỏ.', [], (c) => V(slide(c.p).n, 'N')),
      mu: ft('Hệ số ma sát trượt μ', 'Phụ thuộc vật liệu và độ nhám của hai mặt tiếp xúc, không phụ thuộc diện tích tiếp xúc.', [], (c) => V(c.p.mu)),
      a: ft('Gia tốc a', 'Không chứa khối lượng m: vật nặng và vật nhẹ trượt như nhau.', [], (c) => V(slide(c.p).a, 'm/s²')),
      dk: ft('Khi nào vật bắt đầu trượt', 'Khi phần kéo xuống thắng ma sát nghỉ cực đại. Nếu chưa đủ, ma sát nghỉ đúng bằng phần kéo xuống và vật đứng yên.', []),
    },
    marks: {},
  },
  // mạch điện vẽ tay có nguồn xoay chiều (mạch một chiều dùng PHYS_CIRCUIT_SKETCH)
  DRAWN_CIRCUIT_AC: {
    intro: 'Trong mạch xoay chiều, tụ điện và cuộn cảm cũng cản dòng như điện trở, nhưng làm dòng và điện áp lệch nhịp. Số đo trên hình là giá trị hiệu dụng.',
    lines: [
      {title: 'Định luật Ohm cho đoạn mạch xoay chiều', tex: `${t('I', 'I')} = \\dfrac{U}{${t('Z', 'Z')}}`},
      {title: 'Tụ điện và cuộn cảm cản dòng', tex: `${t('ZC', 'Z_C = \\dfrac{1}{2\\pi f C}')}\\;;\\quad ${t('ZL', 'Z_L = 2\\pi f L')}`},
      {title: 'Khi các linh kiện mắc nối tiếp', tex: `Z = \\sqrt{R^2 + (Z_L - Z_C)^2}`},
      {title: 'Độ lệch pha (mắc nối tiếp)', tex: `${t('phi', '\\tan\\varphi = \\dfrac{Z_L - Z_C}{R}')}`},
      {title: 'Công suất tiêu thụ', tex: `${t('P', 'P = U\\,I\\cos\\varphi')}`},
      {title: 'Nếu có máy biến áp lí tưởng', tex: `${t('N', '\\dfrac{U_1}{U_2} = \\dfrac{N_1}{N_2}')}`},
    ],
    terms: {
      I: ft('Cường độ dòng điện hiệu dụng I', 'Bằng cường độ của dòng một chiều làm điện trở nóng lên như nhau trong cùng thời gian. I = I₀/√2.', []),
      Z: ft('Tổng trở Z', 'Mức cản dòng của cả đoạn mạch xoay chiều, đơn vị ôm (Ω).', []),
      ZC: ft('Dung kháng', 'Tần số hoặc điện dung càng lớn thì tụ cản dòng càng ít. Dòng một chiều có f = 0 nên không qua được tụ.', []),
      ZL: ft('Cảm kháng', 'Tần số hoặc độ tự cảm càng lớn thì cuộn cảm cản dòng càng nhiều. Với dòng một chiều, cuộn cảm chỉ như một đoạn dây.', []),
      phi: ft('Độ lệch pha φ', 'φ dương thì điện áp lên đỉnh trước dòng điện, φ âm thì lên đỉnh sau. Khi Z_L = Z_C thì hai bên cùng nhịp và dòng lớn nhất.', []),
      P: ft('Công suất P', 'Chỉ điện trở tiêu thụ điện năng. Tụ điện và cuộn cảm lưu năng lượng rồi trả lại nên công suất trung bình bằng 0.', []),
      N: ft('Máy biến áp', 'Cuộn nào nhiều vòng hơn thì điện áp hiệu dụng ở cuộn ấy lớn hơn.', []),
    },
    marks: {},
  },
  DRAWN_INCLINE_BALL: {
    intro: 'Bi đặc lăn được là nhờ ma sát: ma sát hướng lên dốc làm bi quay, nên bi xuống chậm hơn một vật trượt không ma sát.',
    lines: [
      {title: 'Hai thành phần của trọng lực', tex: `${t('Px', 'P_x = mg\\sin\\alpha')}\\;;\\quad ${t('Py', 'P_y = mg\\cos\\alpha = N')}`},
      {title: 'Ma sát khi lăn không trượt', tex: `${t('fms', 'F_{ms}')} = \\tfrac{2}{7}\\,mg\\sin\\alpha \\le ${t('mu', '\\mu')}\\,N`},
      {title: 'Gia tốc khi lăn không trượt', tex: `${t('a', 'a')} = \\tfrac{5}{7}\\,g\\sin\\alpha`},
      {title: 'Điều kiện lăn không trượt', tex: `${t('dk', '\\tan\\alpha \\le 3{,}5\\,\\mu')}`},
    ],
    terms: {
      Px: ft('Thành phần kéo xuống', 'Song song với mặt nghiêng. Góc càng lớn, thành phần này càng lớn.', [], (c) => V(slide(c.p, true).px, 'N')),
      Py: ft('Thành phần ép vào mặt nghiêng', 'Vuông góc với mặt nghiêng, cân bằng với phản lực N.', [], (c) => V(slide(c.p, true).n, 'N')),
      fms: ft('Lực ma sát', 'Khi bi lăn không trượt, đây là ma sát nghỉ, vừa đủ làm bi quay. Dốc quá thì bi vừa lăn vừa trượt, ma sát bằng μN.', [], (c) => V(slide(c.p, true).fms, 'N')),
      mu: ft('Hệ số ma sát μ', 'Phụ thuộc vật liệu và độ nhám của hai mặt tiếp xúc. Khi bi lăn không trượt, gia tốc không phụ thuộc μ.', [], (c) => V(c.p.mu)),
      a: ft('Gia tốc a', 'Nhỏ hơn g·sin α vì một phần tác dụng của trọng lực dùng để làm bi quay. Khi bi đã trượt thì a = g(sin α − μcos α).', [], (c) => V(slide(c.p, true).a, 'm/s²')),
      dk: ft('Khi nào bi lăn không trượt', 'Khi ma sát nghỉ cần có chưa vượt quá μN. Dốc hơn mức ấy, bi vừa lăn vừa trượt.', []),
    },
    marks: {},
  },
  DRAWN_PENDULUM: {
    intro: 'Vật nhỏ treo trên dây nhẹ, không dãn, dao động quanh vị trí thẳng đứng.',
    lines: [
      {title: 'Chu kì khi góc lệch nhỏ', tex: `${t('T', 'T')} = 2\\pi\\sqrt{\\dfrac{${t('l', 'l')}}{${t('g', 'g')}}}`},
      {title: 'Tốc độ tại góc lệch α', tex: `${t('v', 'v = \\sqrt{2gl(\\cos\\alpha - \\cos\\alpha_0)}')}`},
      {title: 'Lực căng dây', tex: `${t('F', 'F = mg(3\\cos\\alpha - 2\\cos\\alpha_0)')}`},
    ],
    terms: {
      T: ft('Chu kì T', 'Thời gian một lần đi và về. Công thức chỉ đúng khi góc lệch nhỏ; số ở đây tính cho đúng góc đang chọn.', [], (c) => V(pendulumT(c.p.l, c.p.g, c.p.a0), 's')),
      l: ft('Chiều dài l', 'Đo từ điểm treo tới tâm quả nặng.', [], (c) => V(c.p.l, 'm')),
      g: ft('Gia tốc rơi tự do g', 'Khoảng 9,8 m/s² trên mặt đất, 1,6 m/s² trên Mặt Trăng.', [], (c) => V(c.p.g, 'm/s²')),
      v: ft('Tốc độ v', 'Suy từ bảo toàn cơ năng. Lớn nhất ở vị trí thấp nhất, bằng 0 ở hai biên.', []),
      F: ft('Lực căng dây', 'Lớn nhất ở vị trí thấp nhất vì dây vừa giữ trọng lượng vừa tạo lực hướng tâm.', []),
    },
    marks: {},
  },
  DRAWN_SPRING: {
    intro: 'Vật gắn vào lò xo dao động điều hòa quanh vị trí cân bằng.',
    lines: [
      {title: 'Li độ', tex: `x = ${t('A', 'A')}\\cos(${t('w', '\\omega')} t + \\varphi)`},
      {title: 'Tần số góc và chu kì', tex: `\\omega = \\sqrt{\\dfrac{${t('k', 'k')}}{${t('m', 'm')}}}\\;;\\quad ${t('T', 'T')} = 2\\pi\\sqrt{\\dfrac{m}{k}}`},
      {title: 'Cơ năng', tex: `${t('W', 'W = \\tfrac{1}{2}kA^2')}`},
    ],
    terms: {
      A: ft('Biên độ A', 'Độ lệch lớn nhất khỏi vị trí cân bằng. Không ảnh hưởng tới chu kì.', [], (c) => V(c.p.A, 'cm')),
      w: ft('Tần số góc ω', 'Lò xo cứng hơn thì dao động nhanh hơn, vật nặng hơn thì chậm hơn.', [], (c) => V(Math.sqrt(c.p.k / c.p.m), 'rad/s')),
      k: ft('Độ cứng k', 'Lực cần để làm lò xo dãn thêm 1 m, đơn vị N/m.', [], (c) => V(c.p.k, 'N/m')),
      m: ft('Khối lượng m', 'Khối lượng gấp 4 thì chu kì gấp đôi.', [], (c) => V(c.p.m, 'kg')),
      T: ft('Chu kì T', 'Thời gian thực hiện một dao động.', [], (c) => V(2 * Math.PI * Math.sqrt(c.p.m / c.p.k), 's')),
      W: ft('Cơ năng W', 'Không đổi khi không có ma sát. Tỉ lệ với bình phương biên độ.', []),
    },
    marks: {},
  },
  DRAWN_BUOY: {
    intro: 'Vật nhúng trong chất lỏng bị đẩy lên. So sánh trọng lượng với lực đẩy để biết vật nổi hay chìm.',
    lines: [
      {title: 'Lực đẩy Archimedes', tex: `${t('F', 'F_A')} = ${t('rho', '\\rho_{\\text{lỏng}}')}\\,g\\,${t('V', 'V_{\\text{chìm}}')}`},
      {title: 'Trọng lượng của vật', tex: `P = ${t('rv', '\\rho_{\\text{vật}}')}\\,g\\,V`},
      {title: 'Khi vật nổi', tex: `${t('noi', '\\dfrac{V_{\\text{chìm}}}{V} = \\dfrac{\\rho_{\\text{vật}}}{\\rho_{\\text{lỏng}}}')}`},
    ],
    terms: {
      F: ft('Lực đẩy Archimedes', 'Hướng thẳng đứng lên trên, bằng trọng lượng phần chất lỏng bị vật chiếm chỗ.', []),
      rho: ft('Khối lượng riêng của chất lỏng', 'Chất lỏng càng nặng thì đẩy càng mạnh. Nước ngọt khoảng 1000 kg/m³.', [], (c) => V(c.p.rhoL, 'kg/m³')),
      V: ft('Thể tích phần chìm', 'Chỉ tính phần nằm trong chất lỏng, không phải cả vật khi vật nổi.', []),
      rv: ft('Khối lượng riêng của vật', 'Nhỏ hơn chất lỏng thì vật nổi, bằng thì lơ lửng, lớn hơn thì chìm.', [], (c) => V(c.p.rho, 'kg/m³')),
      noi: ft('Phần chìm khi vật nổi', 'Lúc nổi yên, lực đẩy vừa bằng trọng lượng, nên phần chìm bằng tỉ số hai khối lượng riêng.', []),
    },
    marks: {},
  },
  DRAWN_PULLEY: {
    intro: 'Ròng rọc cố định đổi hướng lực, ròng rọc động giảm lực kéo.',
    lines: [
      {title: 'Ròng rọc cố định, kéo đều', tex: `${t('cd', 'F = P')}`},
      {title: 'Ròng rọc động, kéo đều', tex: `${t('dong', 'F = \\dfrac{P}{2}\\;;\\quad s = 2h')}`},
      {title: 'Hai vật treo hai bên', tex: `${t('a', 'a = \\dfrac{|m_2 - m_1|}{m_1 + m_2}\\,g')}\\;;\\quad ${t('T', 'T = \\dfrac{2m_1m_2}{m_1+m_2}\\,g')}`},
    ],
    terms: {
      cd: ft('Ròng rọc cố định', 'Không lợi về lực, chỉ giúp kéo xuống thay vì nhấc lên.', []),
      dong: ft('Ròng rọc động', 'Hai nhánh dây cùng đỡ vật nên mỗi nhánh chịu một nửa trọng lượng. Đổi lại phải kéo dây dài gấp đôi.', []),
      a: ft('Gia tốc của hai vật', 'Hai vật nối bằng dây không dãn nên có cùng độ lớn gia tốc.', []),
      T: ft('Lực căng dây', 'Nằm giữa hai trọng lượng: lớn hơn trọng lượng vật nhẹ, nhỏ hơn trọng lượng vật nặng.', []),
    },
    marks: {},
  },
  DRAWN_LENS: {
    intro: 'Từ khoảng cách vật d và tiêu cự f tính được vị trí, độ lớn và tính chất của ảnh.',
    lines: [
      {title: 'Công thức thấu kính', tex: `\\dfrac{1}{${t('f', 'f')}} = \\dfrac{1}{${t('d', 'd')}} + \\dfrac{1}{${t('dp', "d'")}}`},
      {title: 'Số phóng đại', tex: `${t('k', 'k')} = -\\dfrac{d'}{d} = \\dfrac{\\overline{A'B'}}{\\overline{AB}}`},
      {title: 'Độ tụ', tex: `${t('D', 'D = \\dfrac{1}{f}')}`},
    ],
    terms: {
      f: ft('Tiêu cự f', 'Khoảng cách từ quang tâm tới tiêu điểm. Quy ước dương với kính hội tụ, âm với kính phân kì.', [], (c) => V(c.p.f, 'cm (độ lớn)')),
      d: ft('Khoảng cách vật d', 'Đo từ vật tới quang tâm của thấu kính, luôn dương với vật thật.', [], (c) => V(c.p.d, 'cm')),
      dp: ft('Khoảng cách ảnh d′', 'Dương: ảnh thật, hứng được trên màn. Âm: ảnh ảo, cùng phía với vật.', []),
      k: ft('Số phóng đại k', 'Âm: ảnh ngược chiều vật. Dương: ảnh cùng chiều. Độ lớn cho biết ảnh to gấp mấy lần vật.', []),
      D: ft('Độ tụ D', 'Đơn vị dioptre (dp) khi f tính bằng mét. Kính hội tụ mạnh hơn có độ tụ lớn hơn.', [], (c) => V(100 / c.p.f, 'dp (độ lớn)')),
    },
    marks: {},
  },
  DRAWN_MIRROR: {
    intro: 'Tia tới, tia phản xạ và pháp tuyến cùng nằm trong một mặt phẳng.',
    lines: [
      {title: 'Định luật phản xạ ánh sáng', tex: `${t('ip', "i'")} = ${t('i', 'i')}`},
      {title: 'Ảnh qua gương phẳng', tex: `${t('S', "SH = S'H")}`},
    ],
    terms: {
      ip: ft('Góc phản xạ i′', 'Góc giữa tia phản xạ và pháp tuyến, luôn bằng góc tới.', [], (c) => V(incidence(c.p), '°')),
      i: ft('Góc tới i', 'Góc giữa tia tới và pháp tuyến tại điểm tới, không phải góc với mặt gương.', [], (c) => V(incidence(c.p), '°')),
      S: ft('Ảnh S′ đối xứng với S', 'Ảnh ảo, nằm sau gương, cách gương đúng bằng khoảng cách từ S tới gương (H là chân đường vuông góc).', []),
    },
    marks: {},
  },
  DRAWN_REFRACTION: {
    intro: 'Ánh sáng đổi hướng khi qua mặt phân cách hai môi trường trong suốt.',
    lines: [
      {title: 'Định luật khúc xạ', tex: `${t('n1', 'n_1')}\\sin ${t('i', 'i')} = ${t('n2', 'n_2')}\\sin ${t('r', 'r')}`},
      {title: 'Góc tới hạn', tex: `${t('gh', '\\sin i_{gh} = \\dfrac{n_2}{n_1}\\quad (n_1 > n_2)')}`},
      {title: 'Chiết suất', tex: `${t('n', 'n = \\dfrac{c}{v}')}`},
    ],
    terms: {
      n1: ft('Chiết suất n₁', 'Chiết suất của môi trường chứa tia tới (phía trên mặt phân cách).', [], (c) => V(c.p.n1)),
      n2: ft('Chiết suất n₂', 'Chiết suất của môi trường chứa tia khúc xạ (phía dưới mặt phân cách).', [], (c) => V(c.p.n2)),
      i: ft('Góc tới i', 'Góc giữa tia tới và pháp tuyến.', [], (c) => V(c.p.i, '°')),
      r: ft('Góc khúc xạ r', 'Nhỏ hơn i khi vào môi trường chiết suất lớn hơn.', [], (c) => (snell(c.p).r === null ? {n: 'không có'} : V(snell(c.p).r!, '°'))),
      gh: ft('Phản xạ toàn phần', 'Chỉ xảy ra khi ánh sáng đi từ môi trường chiết suất lớn sang nhỏ và góc tới lớn hơn góc tới hạn.', []),
      n: ft('Ý nghĩa của chiết suất', 'Cho biết ánh sáng đi chậm hơn trong chân không bao nhiêu lần.', []),
    },
    marks: {},
  },
  DRAWN_MOTION: {
    intro: 'Đọc chuyển động từ hình dạng của đồ thị: độ dốc và diện tích đều có nghĩa.',
    lines: [
      {title: 'Đồ thị vận tốc – thời gian', tex: `${t('a', 'a = \\dfrac{\\Delta v}{\\Delta t}')}\\;;\\quad ${t('S', 'd = \\text{diện tích dưới đồ thị}')}`},
      {title: 'Đồ thị toạ độ – thời gian', tex: `${t('v', 'v = \\dfrac{\\Delta x}{\\Delta t}')}`},
    ],
    terms: {
      a: ft('Độ dốc của đồ thị v–t', 'Là gia tốc. Dốc lên: vận tốc tăng; nằm ngang: chuyển động đều.', []),
      S: ft('Diện tích dưới đồ thị v–t', 'Là độ dịch chuyển. Phần nằm dưới trục hoành tính âm vì vật đi ngược chiều.', []),
      v: ft('Độ dốc của đồ thị x–t', 'Là vận tốc. Đường nằm ngang nghĩa là vật đứng yên.', []),
    },
    marks: {},
  },
  DRAWN_ENERGY: {
    intro: 'Chất phản ứng phải vượt qua một "đỉnh" năng lượng mới thành sản phẩm.',
    lines: [
      {title: 'Biến thiên enthalpy', tex: `${t('dH', '\\Delta H')} = H_{\\text{sản phẩm}} - H_{\\text{chất đầu}}`},
      {title: 'Hai chiều của phản ứng', tex: `${t('Ea', 'E_{a,\\text{thuận}}')} - ${t('En', 'E_{a,\\text{nghịch}}')} = \\Delta H`},
      {title: 'Hằng số tốc độ (Arrhenius)', tex: `${t('k', 'k = A\\,e^{-E_a/RT}')}`},
    ],
    terms: {
      dH: ft('Biến thiên enthalpy ΔH', 'Âm: toả nhiệt. Dương: thu nhiệt. Chất xúc tác không làm đổi ΔH.', [], (c) => V(c.p.dH, 'kJ/mol')),
      Ea: ft('Năng lượng hoạt hóa chiều thuận', 'Năng lượng tối thiểu để va chạm có hiệu quả.', []),
      En: ft('Năng lượng hoạt hóa chiều nghịch', 'Tính từ mức năng lượng của sản phẩm lên đỉnh.', []),
      k: ft('Vì sao Eₐ nhỏ thì nhanh', 'Eₐ nằm trên số mũ, nên giảm Eₐ một ít cũng làm tốc độ tăng rất nhiều.', []),
    },
    marks: {},
  },
  DRAWN_ORGANIC: {
    intro: 'Đọc công thức khung: mỗi góc, mỗi đầu mạch là một nguyên tử carbon, H gắn với carbon được ngầm hiểu.',
    lines: [
      {title: 'Hóa trị', tex: `${t('ht', '\\text{C: }4\\;;\\quad \\text{N: }3\\;;\\quad \\text{O: }2\\;;\\quad \\text{H, halogen: }1')}`},
      {title: 'Độ bất bão hòa của CₓHᵧ', tex: `${t('k', 'k = \\dfrac{2x + 2 - y}{2}')}`},
      {title: 'Vòng benzene', tex: `${t('bz', '\\text{C}_6\\text{H}_6\\text{: }6\\text{ liên kết C–C như nhau}')}`},
    ],
    terms: {
      ht: ft('Đếm H còn thiếu', 'Số H gắn vào carbon bằng 4 trừ tổng số liên kết đã vẽ tại carbon đó.', []),
      k: ft('Độ bất bão hòa k', 'Mỗi vòng hoặc mỗi liên kết π tính là 1. Benzene có 1 vòng và 3 liên kết π nên k = 4.', []),
      bz: ft('Vòng tròn trong hình sáu cạnh', 'Cho biết sáu electron π dùng chung cho cả vòng, nên độ dài sáu liên kết bằng nhau.', []),
    },
    marks: {},
  },
  DRAWN_BOHR: {
    intro: 'Electron được xếp vào từng lớp, bắt đầu từ lớp gần hạt nhân nhất.',
    lines: [
      {title: 'Nguyên tử trung hòa', tex: `${t('Z', '\\text{số electron} = \\text{số proton} = Z')}`},
      {title: 'Số electron tối đa của lớp n', tex: `${t('n', '2n^2')}`},
      {title: 'Vị trí trong bảng tuần hoàn (nhóm A)', tex: `${t('vt', '\\text{chu kì} = \\text{số lớp}\\;;\\quad \\text{nhóm} = \\text{số electron lớp ngoài cùng}')}`},
    ],
    terms: {
      Z: ft('Số hiệu nguyên tử Z', 'Quyết định nguyên tố. Đổi số proton là đổi nguyên tố.', [], (c) => V(c.p.z)),
      n: ft('Sức chứa của lớp', 'Lớp 1 chứa 2, lớp 2 chứa 8, lớp 3 chứa tối đa 18. Với 20 nguyên tố đầu, lớp 3 nhận 8 electron rồi mới sang lớp 4.', []),
      vt: ft('Đọc vị trí từ vỏ electron', 'Riêng helium có 2 electron lớp ngoài cùng nhưng xếp vào nhóm VIIIA vì lớp đó đã đủ.', []),
    },
    marks: {},
  },
  DRAWN_GROWTH: {
    intro: 'Số cá thể tăng theo thời gian, bị giới hạn bởi thức ăn, chỗ ở và các yếu tố khác của môi trường.',
    lines: [
      {title: 'Môi trường lí tưởng (chữ J)', tex: `\\dfrac{\\Delta N}{\\Delta t} = ${t('r', 'r')}\\,${t('N', 'N')}`},
      {title: 'Môi trường có giới hạn (chữ S)', tex: `\\dfrac{\\Delta N}{\\Delta t} = r\\,N\\left(\\dfrac{${t('K', 'K')} - N}{K}\\right)`},
    ],
    terms: {
      r: ft('Tốc độ tăng trưởng r', 'Tỉ lệ sinh trừ tỉ lệ tử (và phần nhập cư, xuất cư).', [], (c) => V(c.p.r)),
      N: ft('Kích thước quần thể N', 'Số cá thể ở thời điểm đang xét.', []),
      K: ft('Sức chứa của môi trường K', 'Số cá thể tối đa môi trường nuôi được lâu dài. Khi N gần K, tốc độ tăng gần bằng 0.', [], (c) => V(c.p.K, 'cá thể')),
    },
    marks: {},
  },
  DRAWN_PEDIGREE: {
    intro: 'Lần theo từng cặp bố mẹ và con để loại dần các giả thuyết.',
    lines: [
      {title: 'Dấu hiệu gene lặn', tex: `${t('lan', '\\text{bố mẹ không bệnh} \\to \\text{con bệnh}')}`},
      {title: 'Phép lai hai người dị hợp', tex: `${t('Aa', 'Aa \\times Aa \\to \\tfrac{1}{4}AA : \\tfrac{2}{4}Aa : \\tfrac{1}{4}aa')}`},
      {title: 'Con không bệnh của hai người dị hợp', tex: `${t('dk', '\\tfrac{1}{3}AA : \\tfrac{2}{3}Aa')}`},
    ],
    terms: {
      lan: ft('Vì sao suy ra gene lặn', 'Bố mẹ mang allele bệnh mà không biểu hiện, nên allele đó phải là lặn. Nếu người con bệnh là con gái và bố không bệnh thì gene không nằm trên X.', []),
      Aa: ft('Mỗi con là một phép thử độc lập', 'Xác suất 1/4 áp dụng cho từng lần sinh, không phải cứ 4 con thì có đúng 1 con bệnh.', []),
      dk: ft('Xác suất có điều kiện', 'Đã biết người con không bệnh thì bỏ trường hợp aa, còn lại 1 phần AA và 2 phần Aa.', []),
    },
    marks: {},
  },
  DRAWN_PUSH: {
    intro: 'Khi vật chưa trượt, ma sát nghỉ tự điều chỉnh cho bằng lực kéo. Vật đã trượt thì ma sát trượt giữ nguyên.',
    lines: [
      {title: 'Phản lực của sàn ngang', tex: `${t('N', 'N')} = mg`},
      {title: 'Khi chưa trượt', tex: `${t('nghi', 'F_{ms} = F \\le \\mu N')}`},
      {title: 'Khi đang trượt', tex: `${t('tr', 'F_{ms}')} = ${t('mu', '\\mu')}\\,N`},
      {title: 'Định luật II Newton', tex: `${t('a', 'a')} = \\dfrac{F - F_{ms}}{m}`, when: (c) => !c.p.ang},
      {title: 'Lực kéo chếch lên góc α', tex: `N = mg - F\\sin\\alpha \\qquad ${t('a', 'a')} = \\dfrac{F\\cos\\alpha - F_{ms}}{m}`, when: (c) => !!c.p.ang},
    ],
    terms: {
      N: ft('Phản lực N', 'Sàn đỡ vật, vuông góc với mặt sàn. Sàn ngang và lực kéo ngang thì N bằng trọng lượng.', [], (c) => V(pushed(c.p).N, 'N')),
      nghi: ft('Ma sát nghỉ', 'Cùng độ lớn, ngược chiều với lực kéo, tăng dần tới mức lớn nhất rồi vật mới trượt.', []),
      tr: ft('Lực ma sát', 'Giá trị ứng với lực kéo đang chọn.', [], (c) => V(pushed(c.p).fms, 'N')),
      mu: ft('Hệ số ma sát μ', 'Phụ thuộc vật liệu và độ nhám hai mặt tiếp xúc.', [], (c) => V(c.p.mu)),
      a: ft('Gia tốc a', 'Phần lực kéo còn dư sau khi thắng ma sát làm vật nhanh dần.', [], (c) => V(pushed(c.p).a, 'm/s²')),
    },
    marks: {},
  },
  DRAWN_PUSH_CART: {
    intro: 'Bánh xe lăn trên sàn nên lực cản rất nhỏ, kéo nhẹ là xe đã chạy nhanh dần.',
    lines: [
      {title: 'Phản lực của sàn ngang', tex: `${t('N', 'N')} = mg`},
      {title: 'Lực ma sát lăn', tex: `${t('tr', 'F_{ms}')} = ${t('mu', '\\mu')}\\,N`},
      {title: 'Định luật II Newton', tex: `${t('a', 'a')} = \\dfrac{F - F_{ms}}{m}`},
    ],
    terms: {
      N: ft('Phản lực N', 'Sàn đỡ xe, vuông góc với mặt sàn. Sàn ngang và lực kéo ngang thì N bằng trọng lượng.', [], (c) => V(pushed(c.p, 'cart').N, 'N')),
      tr: ft('Lực ma sát lăn', 'Giá trị ứng với lực kéo đang chọn. Kéo chưa thắng ma sát thì ma sát đúng bằng lực kéo và xe đứng yên.', [], (c) => V(pushed(c.p, 'cart').fms, 'N')),
      mu: ft('Hệ số ma sát lăn μ', 'Nhỏ hơn hệ số ma sát trượt nhiều lần, vì thế người ta lắp bánh xe.', [], (c) => V(c.p.mu)),
      a: ft('Gia tốc a', 'Phần lực kéo còn dư sau khi thắng ma sát làm xe nhanh dần. Bỏ qua phần lực làm bánh xe quay.', [], (c) => V(pushed(c.p, 'cart').a, 'm/s²')),
    },
    marks: {},
  },
  DRAWN_PUSH_BALL: {
    intro: 'Kéo bi ở tâm: ma sát giữ cho điểm chạm sàn không trượt, nhờ vậy bi quay và lăn đi.',
    lines: [
      {title: 'Phản lực của sàn ngang', tex: `${t('N', 'N')} = mg`},
      {title: 'Ma sát khi lăn không trượt', tex: `${t('tr', 'F_{ms}')} = \\tfrac{2}{7}F \\le ${t('mu', '\\mu')}\\,N`},
      {title: 'Định luật II Newton', tex: `${t('a', 'a')} = \\dfrac{F - F_{ms}}{m} = \\dfrac{5F}{7m}`},
    ],
    terms: {
      N: ft('Phản lực N', 'Sàn đỡ bi, vuông góc với mặt sàn. Sàn ngang và lực kéo ngang thì N bằng trọng lượng.', [], (c) => V(pushed(c.p, 'ball').N, 'N')),
      tr: ft('Lực ma sát', 'Khi bi lăn không trượt, đây là ma sát nghỉ, vừa đủ làm bi quay. Kéo quá mạnh thì bi vừa lăn vừa trượt, ma sát bằng μN.', [], (c) => V(pushed(c.p, 'ball').fms, 'N')),
      mu: ft('Hệ số ma sát μ', 'Phụ thuộc vật liệu và độ nhám hai mặt tiếp xúc. Bi còn lăn không trượt thì gia tốc không phụ thuộc μ.', [], (c) => V(c.p.mu)),
      a: ft('Gia tốc a', 'Nhỏ hơn F/m vì ma sát hướng ngược lực kéo. Khi bi đã trượt thì F_ms = μN, không còn bằng 2F/7.', [], (c) => V(pushed(c.p, 'ball').a, 'm/s²')),
    },
    marks: {},
  },
  DRAWN_THROW: {
    intro: 'Tách chuyển động thành hai phần độc lập: theo phương ngang đều, theo phương đứng chịu gia tốc g.',
    lines: [
      {title: 'Theo phương ngang', tex: `x = ${t('vx', 'v_0\\cos\\alpha')}\\cdot t`},
      {title: 'Theo phương đứng', tex: `y = h + ${t('vy', 'v_0\\sin\\alpha')}\\cdot t - \\tfrac{1}{2}gt^2`},
      {title: 'Ném ngang', tex: `${t('T', 't')} = \\sqrt{\\dfrac{2h}{g}}\\;;\\quad ${t('L', 'L')} = v_0 t`},
      {title: 'Ném xiên từ mặt đất', tex: `L = ${t('L45', '\\dfrac{v_0^2\\sin 2\\alpha}{g}')}`},
    ],
    terms: {
      vx: ft('Vận tốc ngang', 'Không đổi suốt lúc bay vì không có lực theo phương ngang.', [], (c) => V(thrown(c.p).vx, 'm/s')),
      vy: ft('Vận tốc đứng ban đầu', 'Giảm dần khi bay lên, bằng 0 ở điểm cao nhất rồi tăng theo chiều xuống.', [], (c) => V(thrown(c.p).vy, 'm/s')),
      T: ft('Thời gian bay', 'Vật ném ngang chạm đất cùng lúc với vật thả rơi từ cùng độ cao.', [], (c) => V(thrown(c.p).T, 's')),
      L: ft('Tầm xa L', 'Khoảng cách theo phương ngang từ chỗ ném tới chỗ chạm đất.', [], (c) => V(thrown(c.p).R, 'm')),
      L45: ft('Góc cho tầm xa lớn nhất', 'Ném từ mặt đất, bỏ qua lực cản: 45° cho tầm xa lớn nhất, hai góc phụ nhau cho tầm xa bằng nhau.', []),
    },
    marks: {},
  },
  DRAWN_GALVANIC: {
    intro: 'Hai kim loại khác nhau nhúng trong dung dịch muối của chúng tạo ra dòng điện.',
    lines: [
      {title: 'Cực âm (anode): oxi hóa', tex: `${t('am', 'M \\to M^{n+} + ne')}`},
      {title: 'Cực dương (cathode): khử', tex: `${t('duong', 'M^{n+} + ne \\to M')}`},
      {title: 'Suất điện động chuẩn', tex: `${t('E', 'E^\\circ_{\\text{pin}}')} = E^\\circ_{(+)} - E^\\circ_{(-)}`},
    ],
    terms: {
      am: ft('Cực âm mòn dần', 'Kim loại có thế điện cực thấp hơn nhường electron, tan thành ion.', []),
      duong: ft('Cực dương dày lên', 'Ion trong dung dịch nhận electron, thành kim loại bám vào điện cực.', []),
      E: ft('Suất điện động', 'Bằng thế điện cực lớn trừ thế điện cực nhỏ nên luôn dương. Số đang hiện có tính cả nồng độ.', [], (c) => V(cell(c.p, c.s).emf, 'V')),
    },
    marks: {},
  },
  DRAWN_LEWIS: {
    intro: 'Đếm các cặp electron quanh nguyên tử trung tâm rồi suy ra hình dạng phân tử.',
    lines: [
      {title: 'Quy tắc octet', tex: `${t('oct', '\\text{mỗi nguyên tử đạt } 8\\text{ electron lớp ngoài (H: }2)')}`},
      {title: 'Kí hiệu VSEPR', tex: `${t('ax', 'AX_nE_m')}`},
      {title: 'Số cặp electron riêng', tex: `${t('lone', 'm')}\\;;\\quad ${t('goc', '\\text{góc liên kết}')}`},
    ],
    terms: {
      oct: ft('Quy tắc octet', 'Mỗi vạch là một cặp electron dùng chung. Boron trong BF₃ chỉ có 6 electron là một ngoại lệ.', []),
      ax: ft('Đếm nhóm electron', 'A là nguyên tử trung tâm, n là số nguyên tử nối vào, m là số cặp electron riêng. Liên kết đôi, ba tính là một nhóm.', []),
      lone: ft('Cặp electron riêng của nguyên tử trung tâm', 'Đẩy mạnh hơn cặp dùng chung nên làm góc liên kết nhỏ lại.', [], (c) => V(MOLS[c.s.m]?.lone ?? 0)),
      goc: ft('Góc liên kết', 'Bốn nhóm: 109,5°. Ba nhóm: 120°. Hai nhóm: 180°. Có cặp riêng thì nhỏ hơn.', [], (c) => (MOLS[c.s.m]?.e.length > 1 ? V(MOLS[c.s.m].ang, '°') : {n: 'chỉ có một liên kết'})),
    },
    marks: {},
  },
  DRAWN_CROSS: {
    intro: 'Mỗi ô là một cách gặp nhau của giao tử bố và giao tử mẹ, khả năng như nhau.',
    lines: [
      {title: 'Lai hai cây dị hợp một gene', tex: `${t('mot', 'Aa \\times Aa \\to 1AA : 2Aa : 1aa')}`},
      {title: 'Kiểu hình khi trội hoàn toàn', tex: `${t('ba', '3\\text{ trội} : 1\\text{ lặn}')}`},
      {title: 'Lai phân tích', tex: `${t('pt', 'Aa \\times aa \\to 1Aa : 1aa')}`},
      {title: 'Hai gene phân li độc lập', tex: `${t('hai', '(3:1)(3:1) = 9:3:3:1')}`},
      {title: 'Hai gene cùng quy định một tính trạng', tex: `${t('tt', '\\text{gộp các nhóm } A\\text{-}B\\text{-},\\ A\\text{-}bb,\\ aaB\\text{-},\\ aabb')}`},
      {title: 'Gene trên nhiễm sắc thể giới tính', tex: `${t('gt', '\\text{giới dị giao tử chỉ cần một allele lặn là lộ kiểu hình}')}`},
    ],
    terms: {
      mot: ft('Định luật phân li', 'Hai allele của một gene tách nhau khi tạo giao tử, mỗi giao tử chỉ mang một.', []),
      ba: ft('Vì sao 3 : 1', 'AA và Aa có cùng kiểu hình trội nên gộp lại thành 3 phần.', []),
      pt: ft('Lai với cây đồng hợp lặn', 'Giúp biết cây có kiểu hình trội là AA hay Aa.', []),
      hai: ft('Nhân xác suất', 'Hai gene nằm trên hai cặp nhiễm sắc thể khác nhau thì phân li độc lập, xác suất nhân với nhau.', []),
      tt: ft('Tương tác gene', 'Bốn nhóm kiểu gene vẫn sinh ra như phân li độc lập, chỉ khác ở chỗ nhóm nào cho kiểu hình giống nhau thì cộng lại.', []),
      gt: ft('Giới dị giao tử', 'Ở người và ruồi giấm là con đực XY, ở gà là con mái ZW. Trên Y hoặc W thường không có allele tương ứng.', []),
    },
    marks: {},
  },
  DRAWN_LINKAGE: {
    intro: 'Hai gene trên cùng một nhiễm sắc thể đi cùng nhau, trừ khi hai chromatid khác nguồn đổi đoạn cho nhau.',
    lines: [
      {title: 'Giao tử liên kết, mỗi loại', tex: `${t('lk', '\\dfrac{1 - f}{2}')}`},
      {title: 'Giao tử hoán vị, mỗi loại', tex: `${t('hv', '\\dfrac{f}{2}')}`},
      {title: 'Tần số hoán vị khi lai phân tích', tex: `${t('f', 'f = \\dfrac{\\text{số cá thể tái tổ hợp}}{\\text{tổng số cá thể}}')}`},
    ],
    terms: {
      lk: ft('Giao tử liên kết', 'Mang đúng tổ hợp allele của một trong hai nhiễm sắc thể ban đầu.', []),
      hv: ft('Giao tử hoán vị', 'Sinh ra do trao đổi chéo ở kì đầu giảm phân I, luôn ít hơn hoặc bằng giao tử liên kết.', []),
      f: ft('Tần số hoán vị', 'Tỉ lệ giao tử hoán vị trên tổng số giao tử, không vượt quá một nửa.', []),
    },
    marks: {},
  },
  DRAWN_LINKAGE3: {
    intro: 'Ba gene trên một nhiễm sắc thể: trao đổi chéo ở đoạn I, đoạn II hoặc cả hai đoạn cho các loại giao tử khác nhau.',
    lines: [
      {title: 'Khoảng cách đoạn I', tex: `${t('d1', 'd_1')} = f_{\\text{đơn I}} + f_{\\text{kép}}`},
      {title: 'Khoảng cách đoạn II', tex: `${t('d2', 'd_2')} = f_{\\text{đơn II}} + f_{\\text{kép}}`},
      {title: 'Hệ số trùng hợp và nhiễu', tex: `${t('C', 'C = \\dfrac{f_{\\text{kép quan sát}}}{d_1 \\times d_2}')}, \\quad ${t('I', 'I = 1 - C')}`},
    ],
    terms: {
      d1: ft('Khoảng cách bản đồ', '1 cM ứng với tần số trao đổi chéo 1% giữa hai gene kề nhau.', []),
      d2: ft('Khoảng cách bản đồ', 'Trao đổi chéo kép cũng là trao đổi chéo của đoạn này nên phải cộng vào.', []),
      C: ft('Hệ số trùng hợp', 'So số trao đổi chéo kép thật với số mong đợi khi hai chỗ bắt chéo không ảnh hưởng nhau.', []),
      I: ft('Nhiễu', 'Một chỗ bắt chéo làm chỗ gần đó khó bắt chéo thêm.', []),
    },
    marks: {},
  },
  DRAWN_CIRCULATION: {
    intro: 'Máu đi qua tim hai lần trong một vòng: vòng nhỏ qua phổi, vòng lớn qua các cơ quan.',
    lines: [
      {title: 'Vòng tuần hoàn nhỏ', tex: `${t('nho', '\\text{thất phải} \\to \\text{phổi} \\to \\text{nhĩ trái}')}`},
      {title: 'Vòng tuần hoàn lớn', tex: `${t('lon', '\\text{thất trái} \\to \\text{các cơ quan} \\to \\text{nhĩ phải}')}`},
      {title: 'Lưu lượng tim', tex: `${t('Q', 'Q')} = \\text{thể tích một nhịp} \\times ${t('f', '\\text{nhịp tim}')}`},
    ],
    terms: {
      nho: ft('Vòng nhỏ', 'Động mạch phổi chở máu nghèo oxygen, tĩnh mạch phổi chở máu giàu oxygen: ngược với các mạch khác.', []),
      lon: ft('Vòng lớn', `Máu rời tim với khoảng ${bloodAt(0).o2}% hemoglobin gắn oxygen, trở về còn khoảng 75% khi nghỉ ngơi.`, []),
      Q: ft('Lưu lượng tim', 'Khoảng 5 L/phút khi nghỉ, bằng gần hết lượng máu trong cơ thể.', [], (c) => V(c.p.hr * 0.07, 'L/phút')),
      f: ft('Nhịp tim', 'Tăng khi vận động để đưa máu tới cơ nhanh hơn.', [], (c) => V(c.p.hr, 'lần/phút')),
    },
    marks: {},
  },
  DRAWN_CHAIN: {
    intro: 'Mũi tên chỉ hướng năng lượng đi: từ sinh vật bị ăn sang sinh vật ăn nó.',
    lines: [
      {title: 'Hiệu suất sinh thái', tex: `${t('H', 'H')} = \\dfrac{\\text{năng lượng bậc sau}}{\\text{năng lượng bậc trước}}\\times 100\\%`},
      {title: 'Năng lượng ở bậc thứ n', tex: `E_n = ${t('E', 'E_1')}\\cdot H^{\\,n-1}`},
    ],
    terms: {
      H: ft('Hiệu suất sinh thái', 'Trung bình khoảng 10%. Phần còn lại mất qua hô hấp, chất thải và phần không ăn được.', [], (c) => V(c.p.eff, '%')),
      E: ft('Năng lượng ở sinh vật sản xuất', 'Giảm rất nhanh theo từng bậc nên chuỗi thức ăn thường không dài quá 5 bậc.', [], (c) => V(c.p.e0, 'kcal')),
    },
    marks: {},
  },
  DRAWN_RIG: {
    intro: 'Xét riêng từng vật: vẽ đủ lực lên nó rồi viết định luật II Newton. Dây không dãn nối các phương trình lại với nhau.',
    lines: [
      {title: 'Định luật II Newton cho từng vật', tex: `${t('F', '\\sum \\vec F')} = m\\,${t('a', '\\vec a')}`},
      {title: 'Dây không dãn, ròng rọc nhẹ', tex: `${t('day', 'T_1 = T_2\\;;\\; a_1 = a_2')}`},
      {title: 'Ma sát trượt', tex: `F_{ms} = ${t('mu', '\\mu')}\\,${t('N', 'N')}`},
      {title: 'Lò xo ghép', tex: `${t('ss', 'k_{ss} = k_1 + k_2')}\\;;\\quad ${t('nt', '\\dfrac{1}{k_{nt}} = \\dfrac{1}{k_1} + \\dfrac{1}{k_2}')}`},
    ],
    terms: {
      F: ft('Hợp lực lên một vật', 'Cộng véctơ mọi lực đặt lên riêng vật đó: trọng lực, phản lực, lực căng dây, ma sát, lực đàn hồi.', []),
      a: ft('Gia tốc a', 'Hai vật nối bằng một dây không dãn vắt qua ròng rọc cố định có gia tốc cùng độ lớn.', []),
      day: ft('Ràng buộc của dây', 'Trên cùng một sợi dây nhẹ, lực căng ở mọi chỗ bằng nhau. Qua ròng rọc động, vật đi được nửa quãng đường của đầu dây.', []),
      mu: ft('Hệ số ma sát μ', 'Tùy hai bề mặt tiếp xúc, không phụ thuộc diện tích tiếp xúc.', []),
      N: ft('Phản lực N', 'Lực mặt đỡ ép lại vật, vuông góc với mặt. Trên mặt nghiêng: N = mg·cos α.', []),
      ss: ft('Lò xo song song', 'Cùng chịu tải nên hệ cứng hơn từng lò xo.', []),
      nt: ft('Lò xo nối tiếp', 'Mỗi lò xo đều dãn nên hệ mềm hơn từng lò xo.', []),
    },
    marks: {},
  },
  DRAWN_BENCH: {
    intro: 'Đi lần lượt từng dụng cụ: ảnh của dụng cụ trước là vật của dụng cụ sau.',
    lines: [
      {title: 'Mỗi lần tạo ảnh', tex: `\\dfrac{1}{${t('f', 'f')}} = \\dfrac{1}{${t('d', 'd')}} + \\dfrac{1}{${t('dp', "d'")}}`},
      {title: 'Chuyển sang dụng cụ kế tiếp', tex: `${t('noi', "d_2 = \\ell - d_1'")}`},
      {title: 'Số phóng đại của hệ', tex: `${t('k', "k = k_1 k_2 \\;;\\; k_i = -\\dfrac{d_i'}{d_i}")}`},
      {title: 'Thấu kính ghép sát', tex: `${t('D', 'D = D_1 + D_2')}`},
    ],
    terms: {
      f: ft('Tiêu cự f', 'Dương với thấu kính hội tụ và gương lõm, âm với thấu kính phân kì và gương lồi.', []),
      d: ft('Khoảng cách vật d', 'Dương khi vật thật, âm khi vật ảo (chùm tia tới đang hội tụ về phía sau kính).', []),
      dp: ft("Khoảng cách ảnh d'", 'Dương khi ảnh thật, âm khi ảnh ảo.', []),
      noi: ft('Vật của dụng cụ sau', 'ℓ là khoảng cách giữa hai dụng cụ. Nếu ra số âm thì ảnh trước nằm quá dụng cụ sau và trở thành vật ảo.', []),
      k: ft('Số phóng đại k', 'Dương: ảnh cùng chiều vật; âm: ngược chiều. Trị số cho biết ảnh cao gấp mấy lần vật.', []),
      D: ft('Độ tụ', 'Bằng nghịch đảo của tiêu cự tính theo mét, đơn vị điôp.', []),
    },
    marks: {},
  },
  DRAWN_PATH: {
    intro: 'Ở mỗi mặt gặp phải, dựng pháp tuyến rồi áp dụng định luật phản xạ hoặc khúc xạ tại đúng mặt ấy.',
    lines: [
      {title: 'Phản xạ', tex: `${t('px', "i' = i")}`},
      {title: 'Khúc xạ', tex: `${t('n', 'n_1')}\\sin i = n_2\\sin r`},
      {title: 'Phản xạ toàn phần', tex: `${t('gh', '\\sin i_{gh} = \\dfrac{n_2}{n_1}\\quad (n_1 > n_2)')}`},
      {title: 'Lăng kính', tex: `${t('D', 'D = i_1 + r_2 - A')}`},
    ],
    terms: {
      px: ft('Góc phản xạ bằng góc tới', 'Cả hai góc tính từ pháp tuyến, không tính từ mặt gương.', []),
      n: ft('Chiết suất n', 'Càng lớn thì ánh sáng đi trong đó càng chậm và tia càng gần pháp tuyến.', []),
      gh: ft('Góc tới hạn', 'Đi từ môi trường chiết suất lớn sang nhỏ, góc tới lớn hơn góc này thì không còn tia khúc xạ.', []),
      D: ft('Góc lệch qua lăng kính', 'A là góc ở đỉnh, r₂ là góc của tia ló ở mặt thứ hai. Góc lệch nhỏ nhất khi tia đi đối xứng qua lăng kính.', []),
    },
    marks: {},
  },
  DRAWN_SUM: {
    intro: 'Tách mỗi lực thành phần ngang và phần đứng, cộng riêng từng phương rồi ghép lại.',
    lines: [
      {title: 'Hai thành phần của mỗi lực', tex: `${t('Fx', 'F_x = F\\cos\\alpha')}\\;;\\quad ${t('Fy', 'F_y = F\\sin\\alpha')}`},
      {title: 'Hợp lực', tex: `${t('R', 'R = \\sqrt{\\left(\\sum F_x\\right)^2 + \\left(\\sum F_y\\right)^2}')}`},
      {title: 'Điều kiện cân bằng', tex: `${t('cb', '\\sum F_x = 0\\;;\\; \\sum F_y = 0')}`},
    ],
    terms: {
      Fx: ft('Thành phần ngang', 'Bóng của mũi tên lực trên trục nằm ngang; hướng sang trái thì mang dấu âm.', []),
      Fy: ft('Thành phần đứng', 'Bóng của mũi tên lực trên trục thẳng đứng; hướng xuống thì mang dấu âm.', []),
      R: ft('Hợp lực R', 'Một lực thay được cho tất cả. Nối đuôi các mũi tên theo thứ tự nào cũng ra cùng một hợp lực.', []),
      cb: ft('Cân bằng', 'Hợp lực bằng 0: vật đứng yên hoặc chuyển động thẳng đều. Các mũi tên nối đuôi nhau khép thành vòng kín.', []),
    },
    marks: {},
  },
  DRAWN_FIELD: {
    intro: 'Mỗi điện tích gây ra lực và điện trường như thể chỉ có một mình nó. Cộng véctơ tất cả lại là kết quả.',
    lines: [
      {title: 'Định luật Coulomb', tex: `${t('F', 'F = k\\dfrac{|q_1 q_2|}{r^2}')}`},
      {title: 'Điện trường của một điện tích', tex: `${t('E', 'E = k\\dfrac{|q|}{r^2}')}`},
      {title: 'Chồng chất điện trường', tex: `${t('sum', '\\vec E = \\vec E_1 + \\vec E_2 + \\dots')}`},
      {title: 'Điện thế', tex: `${t('V', 'V = \\sum k\\dfrac{q_i}{r_i}')}`},
    ],
    terms: {
      F: ft('Lực tương tác F', 'Cùng dấu đẩy nhau, trái dấu hút nhau. Khoảng cách gấp đôi thì lực còn một phần tư. k = 9·10⁹ N·m²/C².', []),
      E: ft('Cường độ điện trường E', 'Hướng ra xa điện tích dương, hướng về điện tích âm.', []),
      sum: ft('Nguyên lí chồng chất', 'Cộng theo quy tắc véctơ, không cộng thẳng các con số.', []),
      V: ft('Điện thế V', 'Là số có dấu, cộng như số thường. Chỗ điện trường bằng 0 thì điện thế không nhất thiết bằng 0.', []),
    },
    marks: {},
  },
  DRAWN_STEPS: {
    intro: 'Mỗi đỉnh là một trạng thái chuyển tiếp, mỗi hố giữa hai đỉnh là một chất trung gian.',
    lines: [
      {title: 'Tốc độ của một bước', tex: `k_i = A_i\\,e^{-${t('Ea', 'E_{a,i}')}/RT}`},
      {title: 'Tốc độ cả phản ứng', tex: `${t('cham', 'v \\approx v_{\\text{bước chậm nhất}}')}`},
      {title: 'Biến thiên enthalpy', tex: `${t('dH', '\\Delta H = \\Delta H_1 + \\Delta H_2 + \\dots')}`},
    ],
    terms: {
      Ea: ft('Năng lượng hoạt hóa của bước', 'Độ cao phải leo từ hố ngay trước tới đỉnh của bước đó.', []),
      cham: ft('Bước quyết định tốc độ', 'Bước chậm nhất, thường là bước có năng lượng hoạt hóa lớn nhất. Làm nhanh bước khác không giúp được nhiều.', []),
      dH: ft('Biến thiên enthalpy ΔH', 'Chỉ tính từ chất đầu tới sản phẩm cuối, không phụ thuộc số bước và chiều cao các đỉnh.', []),
    },
    marks: {},
  },
  DRAWN_MOLE: {
    intro: 'Đếm số nhóm electron quanh nguyên tử trung tâm (mỗi liên kết đơn, đôi, ba đều tính là một nhóm) rồi suy ra hình dạng.',
    lines: [
      {title: 'Công thức VSEPR', tex: `AX_{${t('X', 'n')}}E_{${t('E', 'm')}}`},
      {title: 'Hình học theo số nhóm', tex: `${t('hinh', '2: 180^\\circ\\;;\\; 3: 120^\\circ\\;;\\; 4: 109{,}5^\\circ')}`},
      {title: 'Cặp electron riêng', tex: `${t('goc', 'NH_3: 107^\\circ\\;;\\; H_2O: 104{,}5^\\circ')}`},
    ],
    terms: {
      X: ft('Số nguyên tử gắn vào', 'Đếm nguyên tử, không đếm số gạch: liên kết đôi, ba vẫn chỉ là một.', []),
      E: ft('Số cặp electron riêng', 'Chiếm chỗ trong không gian nhưng không tính vào tên hình dạng.', []),
      hinh: ft('Góc khi không có cặp riêng', 'Hai nhóm: thẳng; ba nhóm: tam giác phẳng; bốn nhóm: tứ diện.', []),
      goc: ft('Góc bị ép nhỏ lại', 'Cặp electron riêng đẩy mạnh hơn cặp dùng chung nên các liên kết bị ép sát nhau hơn.', []),
    },
    marks: {},
  },
  DRAWN_WEB: {
    intro: 'Mũi tên chỉ chiều năng lượng: từ loài bị ăn sang loài ăn nó. Nhiều chuỗi có mắt xích chung ghép thành lưới.',
    lines: [
      {title: 'Hiệu suất sinh thái', tex: `${t('H', 'H = \\dfrac{E_{\\text{bậc sau}}}{E_{\\text{bậc trước}}}\\cdot 100\\%')}`},
      {title: 'Năng lượng tới bậc thứ n', tex: `${t('En', 'E_n \\approx E_1\\cdot 0{,}1^{\\,n-1}')}`},
    ],
    terms: {
      H: ft('Hiệu suất sinh thái', 'Khoảng 10%: phần còn lại mất qua hô hấp, chất thải và phần không ăn được.', []),
      En: ft('Năng lượng còn lại', 'Mỗi bậc chỉ còn khoảng một phần mười nên chuỗi thức ăn hiếm khi quá 5 mắt xích.', []),
    },
    marks: {},
  },
};
