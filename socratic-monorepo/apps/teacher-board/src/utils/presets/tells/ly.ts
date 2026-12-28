import {declination, dayLengthH} from '../lyScene3';
import {G, atwood, boatDynamics, cartAccel, slideAccel, springEq, waveReal} from '../lyScene1';
import {circuit, closestApproach, effectiveK, emfPeak, idealGasPressure, lorentzRadius} from '../lyScene2';
import {rad} from '../sceneKit';
import type {P, S} from '../types';

const eq = (a: number, b: number) => Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(a), Math.abs(b));

/** Lời "Đang diễn ra" của các cảnh Vật lí chưa có `tell` ngay trong dữ liệu; gộp ở `presets/index.ts`. */
export const LY_TELLS: Record<string, (p: P, t: number, s: S) => string> = {
  PHYS_EM_WAVE_3D: (p) => {
    const gap = p.lam <= 1.5 ? 'Các đỉnh sóng nằm sát nhau nên trường đổi chiều rất nhanh.' : p.lam >= 3 ? 'Các đỉnh sóng cách nhau xa nên trường đổi chiều chậm hơn.' : 'Các đỉnh sóng nối nhau cách đều.';
    if (p.showE !== 1 && p.showB !== 1) return 'Cả hai trường đang được ẩn đi, chỉ còn lại trục mà sóng chạy dọc theo.';
    if (p.showE !== 1 || p.showB !== 1) return `Sóng điện từ chạy dọc theo trục truyền. Lúc này chỉ hiện ${p.showE === 1 ? 'điện trường' : 'từ trường'}, dao động vuông góc với hướng sóng đi. ${gap}`;
    return `Sóng điện từ chạy dọc theo trục truyền. Điện trường và từ trường vuông góc với nhau, cùng ${p.E0 >= 80 ? 'vươn lên rất cao' : p.E0 <= 35 ? 'nhích lên một chút' : 'lớn lên'} rồi cùng về không. ${gap}`;
  },

  PHYS_EARTH_SEASONS: (p) => {
    if (p.tilt === 0) return 'Trục Trái Đất đứng thẳng, không ngả về phía Mặt Trời lúc nào, nên quanh năm ngày và đêm dài bằng nhau và không có mùa.';
    const d = declination(p.tilt, p.day);
    const D = dayLengthH(p.lat, d);
    const lean = d > 1 ? 'Nửa cầu Bắc đang ngả về phía Mặt Trời nên nhận nhiều nắng hơn nửa cầu Nam.' : d < -1 ? 'Nửa cầu Nam đang ngả về phía Mặt Trời nên nhận nhiều nắng hơn nửa cầu Bắc.' : 'Không nửa cầu nào ngả về phía Mặt Trời, hai nửa nhận nắng như nhau.';
    const day = D >= 24 ? 'Mặt Trời không lặn, sáng suốt ngày đêm' : D <= 0 ? 'Mặt Trời không mọc, tối suốt ngày đêm' : D > 12.4 ? 'ngày dài hơn đêm' : D < 11.6 ? 'ngày ngắn hơn đêm' : 'ngày và đêm dài gần bằng nhau';
    return `${lean} Ở nơi đang xét, ${day}.`;
  },

  PHYS_NEWTON_CRADLE: (p) =>
    `Phía bên trái có ${Math.round(p.n)} quả được nâng ${p.th0 >= 45 ? 'rất cao' : p.th0 <= 20 ? 'thấp' : 'lên'} rồi thả. ${Math.round(p.n) === 1 ? 'Nó đập vào hàng bi và chỉ một quả ở đầu bên phải văng ra' : 'Chúng đập vào hàng bi và đúng bấy nhiêu quả văng ra phía bên phải'}, rồi quay lại đập tiếp. ${p.loss > 0 ? 'Mỗi lần va chạm mất bớt năng lượng nên các quả văng thấp dần.' : 'Va chạm không mất năng lượng nên lần nào cũng văng cao như nhau.'}`,

  PHYS_KINEMATICS_1D: (p, t, s) => {
    if (s.m === 'fall') return t >= Math.sqrt((2 * p.h) / G) ? 'Vật đã rơi tới mặt đất và dừng lại.' : 'Vật rơi thẳng xuống, càng rơi càng nhanh vì trọng lực kéo nó suốt quãng đường.';
    const a = s.m === 'uniform' ? 0 : p.a;
    const v = p.v0 + a * t;
    const side = (x: number) => (x > 0 ? 'sang phải' : 'sang trái');
    if (a === 0) return v === 0 ? 'Vật đứng yên tại chỗ.' : `Vật chạy đều ${side(v)}, mỗi giây đi thêm một quãng dài như nhau.`;
    if (Math.abs(v) < 1e-9) return `Vật đang đứng lại đúng một khoảnh khắc, gia tốc sắp đưa nó chạy ${side(a)}.`;
    return v * a > 0 ? `Vật chạy ${side(v)} và nhanh dần, vì gia tốc cùng hướng với chuyển động.` : `Vật chạy ${side(v)} nhưng chậm dần, vì gia tốc hướng ngược lại kéo nó về.`;
  },

  PHYS_RELATIVE_VELOCITY: (p, t) => {
    const {vx} = boatDynamics(p.vb, p.vr, p.th, p.W);
    if (t >= 10) return `Thuyền đã cập bờ bên kia, ${Math.abs(vx) < 0.1 ? 'ngay đối diện chỗ xuất phát' : `lệch về phía ${vx > 0 ? 'xuôi dòng' : 'ngược dòng'} so với chỗ xuất phát`}.`;
    if (Math.abs(vx) < 0.1) return p.vr === 0 ? 'Nước đứng yên nên thuyền sang thẳng bờ bên kia.' : 'Mũi thuyền chếch ngược dòng, phần chếch vừa đủ bù cho nước cuốn nên thuyền sang thẳng bờ bên kia.';
    if (vx < 0) return `Mũi thuyền chếch ngược dòng${p.vr > 0 ? ' nhiều hơn mức nước cuốn đi' : ''}, nên thuyền vừa sang bờ bên kia vừa lên phía thượng lưu.`;
    if (p.vr === 0) return 'Nước đứng yên nhưng mũi thuyền chếch sang một bên, nên thuyền sang bờ bên kia theo đường xiên.';
    return `Thuyền vừa sang ngang vừa bị nước cuốn ${p.vr > p.vb ? 'rất xa' : ''} về phía hạ lưu, nên đường đi bị xiên. ${p.th < 0 ? 'Mũi thuyền đã chếch ngược dòng nhưng chưa đủ bù cho nước chảy.' : p.th > 0 ? 'Mũi thuyền chếch xuôi dòng nên càng trôi xa hơn.' : 'Mũi thuyền vẫn hướng thẳng sang bờ.'}`.replace('  ', ' ');
  },

  PHYS_MEASUREMENT_ERROR: (p) => {
    if (p.sd === 0) return 'Lần đo nào cũng cho cùng một kết quả. Sai số còn lại chỉ do vạch chia của thước.';
    if (p.sd < p.res / 2) return 'Vạch chia của thước thưa hơn độ xê dịch khi đo, nên phần lớn các lần đo đọc ra những số giống nhau. Sai số chủ yếu do thước.';
    return `Các kết quả đo nằm rải ${p.sd >= 0.25 ? 'rất rộng' : ''} quanh giá trị thật, lần lệch lên, lần lệch xuống. ${p.n >= 15 ? 'Đo nhiều lần nên các độ lệch bù bớt nhau khi lấy trung bình.' : 'Số lần đo còn ít nên một lần lệch xa cũng kéo trung bình đi theo.'}`.replace('  ', ' ');
  },

  PHYS_MOMENT_LEVER: (p) => {
    const a = p.m1 * p.d1;
    const b = p.m2 * p.d2;
    if (a === 0 && b === 0) return 'Chưa treo vật nào, thanh nằm ngang trên điểm tựa.';
    if (eq(a, b)) return `Thanh nằm ngang, thăng bằng. ${eq(p.m1, p.m2) ? 'Hai vật nặng bằng nhau và treo cách điểm tựa bằng nhau.' : `Vật bên ${p.m1 > p.m2 ? 'trái' : 'phải'} nặng hơn nhưng treo gần điểm tựa hơn, nên hai bên làm quay mạnh như nhau.`}`;
    const [down, m, M, d, D] = a > b ? ['trái', p.m1, p.m2, p.d1, p.d2] as const : ['phải', p.m2, p.m1, p.d2, p.d1] as const;
    const why = M === 0 ? 'vì chỉ bên đó có vật treo' : m < M ? 'vật bên đó nhẹ hơn nhưng treo xa điểm tựa hơn nên làm quay mạnh hơn' : d < D ? 'vật bên đó treo gần điểm tựa hơn nhưng nặng hơn hẳn nên vẫn làm quay mạnh hơn' : `vì vật bên đó ${m > M && d > D ? 'vừa nặng hơn vừa treo xa điểm tựa hơn' : m > M ? 'nặng hơn' : 'treo xa điểm tựa hơn'}`;
    return `Thanh nghiêng xuống bên ${down}, ${why}.`;
  },

  PHYS_NEWTON_LAWS: (p, _t, s) => {
    if (s.mode === 'atwood') {
      const {a} = atwood(p.m, p.m2);
      if (a === 0) return 'Hai vật nặng bằng nhau treo hai bên ròng rọc, giữ nhau đứng yên.';
      return `Vật bên ${a > 0 ? 'trái' : 'phải'} nặng hơn nên đi xuống và kéo vật bên kia đi lên, cả hai nhanh dần như nhau. ${Math.abs(a) < 1.5 ? 'Hai vật nặng gần bằng nhau nên chúng tăng tốc chậm.' : Math.abs(a) > 5 ? 'Hai vật chênh nhau nhiều nên chúng tăng tốc rất nhanh.' : ''}`.trim();
    }
    const a = cartAccel(p.F, p.m, p.mu);
    if (p.F === 0) return 'Không có lực kéo, xe đứng yên.';
    if (a === 0) return 'Dây kéo xe về phía trước nhưng xe vẫn đứng yên, vì ma sát nghỉ giữ lại mạnh đúng bằng lực kéo.';
    return `Xe chạy về phía lực kéo và nhanh dần, ${p.mu > 0 ? 'vì lực kéo thắng được ma sát ở mặt bàn' : 'mặt bàn trơn không có ma sát cản lại'}. ${a < 1 ? 'Phần lực còn dư nhỏ so với xe nên xe tăng tốc chậm.' : a > 6 ? 'Lực còn dư lớn so với xe nên xe vọt đi rất nhanh.' : ''}`.trim();
  },

  PHYS_SPRING_HOOKE: (p, _t, s) => {
    const x = (p.m * G) / springEq(s.mode, p.k1, p.k2);
    const how = x < 0.05 ? 'rất ít' : x > 0.3 ? 'rất dài' : 'xuống một đoạn vừa';
    if (s.mode === 'series') return `Hai lò xo móc nối đuôi nhau, mỗi lò xo đều chịu trọn sức nặng của vật nên cả hai cùng giãn, cả bộ giãn ${how}. ${p.k1 === p.k2 ? 'Hai lò xo cứng như nhau nên giãn bằng nhau.' : `Lò xo ${p.k1 < p.k2 ? 'trên' : 'dưới'} mềm hơn nên giãn nhiều hơn.`}`;
    if (s.mode === 'parallel') return `Hai lò xo mắc cạnh nhau cùng đỡ vật, giãn ${how}. Chúng chia nhau sức nặng nên giãn ít hơn khi dùng riêng một lò xo. ${p.k1 === p.k2 ? 'Mỗi lò xo gánh một nửa.' : `Lò xo ${p.k1 > p.k2 ? 'bên trái' : 'bên phải'} cứng hơn nên gánh phần nặng hơn.`}`;
    return `Vật nặng kéo lò xo giãn ${how} rồi đứng yên, vì lực đàn hồi kéo lên vừa cân bằng với trọng lực kéo xuống.`;
  },

  PHYS_FLUID_PRESSURE: (p) => {
    const f = p.rhoO / p.rho;
    const body = f > 1 ? 'Khối vật chìm xuống đáy vì nó nặng hơn phần chất lỏng bị nó chiếm chỗ.' : f === 1 ? 'Khối vật lơ lửng giữa bể, lực đẩy lên vừa bằng trọng lực.' : `Khối vật nổi, ${f > 0.8 ? 'gần như chìm hết, chỉ ló một phần nhỏ' : f < 0.3 ? 'phần lớn nằm trên mặt chất lỏng' : 'một phần chìm, một phần ló lên'}, lực đẩy lên vừa bằng trọng lực.`;
    const probe = p.h === 0 ? 'Đầu dò ở ngay mặt thoáng nên chưa bị chất lỏng ép.' : p.h <= 3 ? 'Đầu dò ở nông nên bị chất lỏng ép nhẹ.' : p.h >= 7 ? 'Đầu dò xuống sâu nên bị lớp chất lỏng dày bên trên ép mạnh.' : 'Đầu dò ở lưng chừng bể, bị lớp chất lỏng bên trên ép xuống.';
    return `${body} ${probe}`;
  },

  PHYS_WORK_ENERGY: (p, t) => {
    const a = slideAccel(p.al, p.mu);
    if (a === 0) return 'Khối nằm yên trên đỉnh dốc, vì dốc thoải mà ma sát đủ lớn để giữ nó lại.';
    const heat = p.mu > 0;
    if (t >= Math.sqrt((2 * p.h) / Math.sin(rad(p.al)) / a)) return `Khối đã tới chân dốc. Thế năng lúc đầu đã chuyển ${heat ? 'một phần thành động năng, một phần thành nhiệt do ma sát' : 'hết thành động năng'}.`;
    if (t <= 0) return 'Khối đang ở đỉnh dốc, năng lượng của nó còn nguyên là thế năng.';
    return `Khối trượt xuống dốc, ${a > 6 ? 'lao nhanh dần rất gấp' : a < 1.5 ? 'nhanh dần từ từ' : 'nhanh dần'}. Thế năng giảm, chuyển thành động năng${heat ? ' và một phần thành nhiệt do ma sát' : ''}.`;
  },

  PHYS_SHM: (p) =>
    `Vật chạy qua lại quanh vị trí cân bằng, ${p.T < 1 ? 'rất nhanh' : p.T > 2.5 ? 'chậm rãi' : 'đều đặn'}, ${p.A >= 8 ? 'văng xa ra hai bên' : p.A <= 3 ? 'chỉ lệch ít sang hai bên' : 'lệch vừa phải sang hai bên'}. Nó nhanh nhất khi đi ngang qua giữa và dừng một thoáng ở hai đầu. ${p.b > 0 ? 'Vì bị cản, mỗi lượt lại hẹp hơn lượt trước.' : 'Lượt nào cũng rộng như nhau.'}`,

  PHYS_WAVE_MECH: (p, _t, s) => {
    const big = p.A >= 0.8 ? ' mạnh' : p.A <= 0.35 ? ' nhẹ' : '';
    if (s.mode === 'standing') return p.n === 1 ? `Cả dây phồng lên xẹp xuống thành một bó, ở giữa rung${big || ' rộng'} nhất, hai đầu đứng yên. Sóng không chạy đi đâu.` : `Dây rung${big} tại chỗ, chia thành ${Math.round(p.n)} bó bằng nhau. Giữa hai bó cạnh nhau có một điểm đứng yên, vì hai sóng chạy ngược chiều triệt tiêu nhau ở đó.`;
    const {lam} = waveReal(p, s.mode);
    const gap = lam <= 1.3 ? 'sát nhau' : lam >= 3 ? 'cách nhau xa' : 'cách đều nhau';
    if (s.mode === 'long') return `Đầu đẩy bên trái đẩy kéo${big}, làm các hạt dao động dọc theo hướng sóng đi. Những chỗ hạt dồn lại và những chỗ hạt giãn ra nối nhau chạy sang phải, ${gap}.`;
    return `Các gợn sóng chạy sang phải dọc theo dây, các đỉnh sóng ${gap}. Mỗi điểm trên dây chỉ nhấp nhô${big} lên xuống tại chỗ, không trôi theo sóng.`;
  },

  PHYS_DC_CIRCUIT: (p, _t, s) => {
    const c = circuit(s.mode, p.E, p.r, p.R1, p.R2);
    const flow = c.I < 0.3 ? ' yếu' : c.I > 2 ? ' mạnh' : '';
    const lost = p.r > c.Rn ? ' Hơn nửa điện áp mất ngay bên trong nguồn.' : '';
    const [small, big] = p.R1 < p.R2 ? ['thứ nhất', 'thứ hai'] : ['thứ hai', 'thứ nhất'];
    if (s.mode === 'parallel') return `Dòng điện${flow} từ nguồn tới chỗ rẽ thì tách làm hai nhánh rồi nhập lại. ${p.R1 === p.R2 ? 'Hai điện trở bằng nhau nên mỗi nhánh nhận một nửa.' : `Nhánh có điện trở ${small} cản ít hơn nên nhận phần dòng lớn hơn.`}${lost}`;
    return `Dòng điện${flow} chạy một mạch lần lượt qua hai điện trở, chỗ nào cũng mạnh như nhau. ${p.R1 === p.R2 ? 'Hai điện trở bằng nhau nên chia đều điện áp.' : `Điện trở ${big} cản nhiều hơn nên chiếm phần điện áp lớn hơn.`}${lost}`;
  },

  PHYS_OSCILLOSCOPE: (p) => {
    const n = (p.f * p.td * 10) / 1000;
    const h = p.A / p.vd;
    const wide = n < 1 ? 'Thời gian quét quá ngắn nên màn hình chưa chứa đủ một dao động.' : n > 25 ? 'Các dao động chen sát nhau, khó tách từng đỉnh.' : `Trên màn có ${n < 3 ? 'vài' : 'nhiều'} dao động nối nhau, đỉnh tách rõ.`;
    return `Vết sáng lượn đều lên xuống quanh vạch giữa màn hình. ${wide} ${h > 4 ? 'Tín hiệu vượt quá màn hình nên phần đỉnh và phần đáy bị cắt mất.' : h < 1 ? 'Vết sáng rất thấp, gần như dẹt vào vạch giữa.' : 'Đỉnh và đáy nằm gọn trong màn hình.'}`;
  },

  PHYS_KINETIC_GAS_PARTICLES: (p) => {
    const k = idealGasPressure(p.N, p.T, p.V) / idealGasPressure(40, 300, 320);
    const v = p.T >= 420 ? 'rất nhanh' : p.T <= 200 ? 'chậm' : 'nhanh';
    return `Các hạt khí bay ${v} theo mọi hướng, đập vào thành bình rồi bật lại. ${k > 1.4 ? 'Va đập dồn dập nên thành bình bị ép mạnh.' : k < 0.7 ? 'Va đập thưa nên thành bình bị ép nhẹ.' : 'Va đập đều khắp các phía nên thành bình bị ép đều.'}`;
  },

  PHYS_STATES_OF_MATTER: (p) =>
    p.T < 273
      ? `Nước đang là băng. Các phân tử xếp ngay ngắn sát nhau, mỗi phân tử chỉ rung ${p.T < 240 ? 'rất nhẹ' : 'nhẹ'} tại chỗ vì bị các phân tử bên cạnh giữ chặt.`
      : p.T < 373
        ? `Nước đang ở thể lỏng. Các phân tử vẫn nằm sát nhau nhưng không còn hàng lối, trượt qua nhau ${p.T > 340 ? 'rất nhanh' : 'liên tục'}.`
        : 'Nước đã thành hơi. Các phân tử rời hẳn nhau, bay nhanh theo mọi hướng và chiếm khắp bình.',

  PHYS_MAGNETIC_FIELD: (p, _t, s) => {
    if (s.mode === 'wire') {
      const k = p.I1 * p.I2;
      if (k === 0) return 'Có dây không mang dòng điện nên hai dây không hút cũng không đẩy nhau.';
      return `Hai dây dẫn đặt song song, dòng điện chạy ${k > 0 ? 'cùng chiều nên hai dây hút nhau' : 'ngược chiều nên hai dây đẩy nhau'}. ${p.d <= 5 ? 'Hai dây ở gần nhau nên lực rõ rệt hơn.' : p.d >= 14 ? 'Hai dây ở xa nhau nên lực yếu hơn.' : ''}`.trim();
    }
    const mm = lorentzRadius(p.v * 1e6, p.B * 1e-3) * 1000;
    return `${p.pos === 1 ? 'Hạt mang điện dương chạy vòng tròn ngược chiều kim đồng hồ' : 'Electron chạy vòng tròn theo chiều kim đồng hồ'}, vì lực từ luôn vuông góc với hướng bay và kéo hạt vào tâm. ${mm < 1.5 ? 'Từ trường bẻ cong mạnh nên vòng rất nhỏ.' : mm > 12 ? 'Hạt bay nhanh so với sức bẻ của từ trường nên vòng rất rộng.' : 'Vòng tròn rộng vừa.'}`;
  },

  PHYS_EM_INDUCTION: (p) => {
    const e = emfPeak(p.N, p.B, p.S, p.f) / emfPeak(100, 0.5, 200, 2);
    return `Khung dây quay ${p.f >= 3.5 ? 'rất nhanh' : p.f <= 1.5 ? 'chậm' : 'đều'} trong từ trường, số đường sức xuyên qua khung lúc nhiều lúc ít, nên trong khung sinh ra suất điện động đổi chiều liên tục. ${e > 2 ? 'Suất điện động rất mạnh.' : e < 0.4 ? 'Suất điện động yếu.' : 'Suất điện động mạnh vừa.'}`;
  },

  PHYS_ALPHA_SCATTERING: (p) => {
    if (p.thomson === 1) return 'Điện tích dương trải đều khắp nguyên tử nên không chỗ nào đẩy đủ mạnh. Các hạt alpha bay xuyên qua gần như thẳng, không hạt nào bật lại.';
    const d = closestApproach(p.Z, p.E);
    return `Phần lớn hạt alpha bay qua gần như thẳng. Hạt bay sát hạt nhân bị đẩy lệch hẳn, hạt đâm thẳng vào thì bật ngược trở lại. ${d > 60 ? 'Lực đẩy thắng sớm nên hạt phải quay lại từ khá xa hạt nhân.' : d < 15 ? 'Lực đẩy yếu so với đà bay nên hạt vào được rất gần hạt nhân, ít hạt bị lệch.' : ''}`.trim();
  },

  PHYS_FISSION_REACTOR: (p) => {
    const k = effectiveK(p.k0, p.rod);
    const rod = p.rod === 0 ? 'Thanh điều khiển đang rút hết ra' : p.rod >= 60 ? 'Thanh điều khiển cắm sâu, hút nhiều neutron' : 'Thanh điều khiển cắm một phần, hút bớt neutron';
    return `${rod}. ${k > 1.001 ? `Mỗi thế hệ có nhiều phân hạch hơn thế hệ trước, phản ứng bùng lên ${k > 1.5 ? 'rất nhanh' : 'dần'}.` : k < 0.999 ? 'Mỗi thế hệ có ít phân hạch hơn thế hệ trước, phản ứng tắt dần.' : 'Thế hệ sau có đúng bằng số phân hạch của thế hệ trước, phản ứng chạy đều.'}`;
  },
};
