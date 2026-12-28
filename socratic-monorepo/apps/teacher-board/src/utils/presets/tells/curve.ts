import type {P} from '../types';
import {toleranceCurve} from '../curve';
import {REST_MV, THRESHOLD_MV, membranePotential} from '../sinhCurve';
import {auxinResponse, bestDose, conditioning, norm, OPT_AUXIN, ovulationDay, phaseOfGrowth, yieldResponse} from '../sinh2Curve';
import {bindingPerNucleon, fringeSpacing, heatStages, transmissionLoss} from '../lyCurve';
import {aminoCharge, arrhenius, eaCat, eaEff, isoelectric, strongAcidPH, weakAcidPH} from '../hoaCurve';
import {boxVolume, compound, quadRoots} from '../toanCurve';

/** "Đang diễn ra" của đồ thị: x = chỗ con trỏ trên trục ngang; lời chỉ đổi khi sang vùng hay qua ngưỡng. */
export const CURVE_TELLS: Record<string, (p: P, x: number) => string> = {
  BIO_ECOLOGICAL_LIMITS: (p, x) => {
    const a = toleranceCurve(x, p.tmin, p.topt, p.tmax);
    const here = x <= p.tmin ? 'Lạnh quá giới hạn dưới nên loài A không sống được.'
      : x >= p.tmax ? 'Nóng quá giới hạn trên nên loài A không sống được.'
      : a >= 0.9 ? 'Nhiệt độ sát điểm cực thuận, loài A hoạt động mạnh nhất.'
      : a >= 0.5 ? 'Đây là khoảng thuận lợi, loài A sống khỏe.'
      : `Trời ${x < p.topt ? 'lạnh' : 'nóng'} làm loài A bị ức chế, sống yếu nhưng chưa chết.`;
    const w = p.tmax - p.tmin;
    const like = p.topt <= 26 ? 'ưa mát' : p.topt >= 33 ? 'ưa nóng' : 'ưa ấm';
    return `${here} Loài B giới hạn hẹp ${x > 20 && x < 33 ? 'đang sống được' : 'không sống được ở đây'}. A ${like}, chịu được khoảng nhiệt ${w >= 36 ? 'rất rộng' : w <= 26 ? 'tương đối hẹp' : 'rộng'}.`;
  },

  PHYS_RADIOACTIVE_DECAY: (p, x) => {
    const k = x / p.T;
    const here = k < 0.1 ? 'Mới bắt đầu, gần như mọi hạt nhân còn nguyên.'
      : k < 0.9 ? 'Chưa tới một chu kì bán rã, còn hơn một nửa số hạt và đang phân rã dồn dập.'
      : k < 1.1 ? 'Vừa một chu kì bán rã, còn lại một nửa số hạt.'
      : k < 1.9 ? 'Số hạt còn lại nằm giữa một nửa và một phần tư.'
      : k < 2.1 ? 'Vừa hai chu kì bán rã, còn lại một phần tư.'
      : k < 3.5 ? 'Còn rất ít hạt nên số hạt phân rã mỗi lúc một thưa.'
      : 'Gần như đã phân rã hết, chỉ còn một phần rất nhỏ.';
    const speed = p.T <= 100 ? 'nhanh' : p.T >= 3000 ? 'rất chậm, qua hàng nghìn năm' : 'chậm, qua hàng trăm năm';
    const age = p.r >= 100 ? 'còn nguyên nên tuổi bằng không' : p.r > 50 ? 'chưa qua một chu kì' : p.r > 12.5 ? 'đã qua một đến ba chu kì' : 'rất già, đã qua ít nhất ba chu kì';
    return `${here} Chất này phân rã ${speed}. Mẫu cần định tuổi ${age}.`;
  },

  BIO_ENZYME_ACTIVITY: (p, x) => {
    const td = Math.max(p.tden, p.topt + 3);
    const a = toleranceCurve(x, 0, p.topt, td);
    const here = x <= 0 ? 'Lạnh tới đóng băng, enzyme A gần như ngừng làm việc nhưng chưa hỏng.'
      : x >= td ? 'Enzyme A đã biến tính vì quá nóng, mất hình dạng nên không còn giữ được cơ chất.'
      : a >= 0.85 ? 'Enzyme A đang làm việc mạnh gần nhất, nhiệt độ sát mức tối ưu.'
      : x < p.topt ? `Còn ${a < 0.4 ? 'lạnh nên phân tử ít va chạm, enzyme A làm việc chậm' : 'hơi mát, enzyme A làm việc khá nhanh'}.`
      : 'Quá mức tối ưu, enzyme A đang mất dần hình dạng và yếu đi nhanh.';
    const like = p.topt <= 32 ? 'ưa mát' : p.topt <= 42 ? 'hợp nhiệt độ quanh thân nhiệt người' : 'ưa nóng';
    return `${here} A ${like}${td - p.topt <= 8 ? ', chỉ nóng thêm chút là hỏng' : ''}. Enzyme B chịu nhiệt ${x > 20 && x < 85 ? 'vẫn hoạt động' : 'không hoạt động'} ở đây.`;
  },

  BIO_LIGHT_COMPENSATION: (p, x) => {
    const net = p.pmax * (1 - Math.exp(-x / 25)) - p.rd;
    const here = x < 1 ? (p.rd > 0 ? 'Trời tối, cây chỉ hô hấp nên nhả khí carbon dioxide.' : 'Trời tối và hô hấp đặt bằng không nên cây không trao đổi khí.')
      : net < -0.5 ? 'Ánh sáng yếu, quang hợp chưa bù nổi hô hấp nên cây C3 vẫn nhả khí.'
      : net <= 0.5 && p.rd > 0 ? 'Đang quanh điểm bù, cây C3 quang hợp vừa đủ bù hô hấp.'
      : x < 40 ? 'Cây C3 đã tích lũy chất hữu cơ, sáng thêm thì tăng nhanh.'
      : x < 75 ? 'Cây C3 tăng chậm dần, sắp bão hòa ánh sáng.'
      : 'Cây C3 đã gần bão hòa, còn cây C4 vẫn tăng và hấp thụ nhiều hơn.';
    const resp = p.rd <= 0 ? 'Không hô hấp nên hễ có sáng là cây có lãi' : p.rd <= 2 ? 'Hô hấp yếu nên chỉ cần ít sáng đã bù đủ' : p.rd >= 4.5 ? 'Hô hấp mạnh nên phải sáng khá nhiều mới bù đủ' : 'Hô hấp vừa phải';
    return `${here} ${resp}${p.pmax <= 15 ? ', sức quang hợp thấp' : p.pmax >= 25 ? ', sức quang hợp cao' : ''}.`;
  },

  BIO_IMMUNE_RESPONSE: (p, x) => {
    const d = x - p.t2;
    const here = d < 0
      ? x <= 8 ? 'Mầm bệnh vừa vào lần đầu, cơ thể còn đang nhận diện nên chưa có kháng thể.'
        : x <= 17 ? 'Đáp ứng lần đầu đang diễn ra, kháng thể ra chậm và ít.'
        : x <= 30 ? 'Kháng thể lần đầu đang giảm dần, tế bào nhớ được giữ lại.'
        : 'Kháng thể lần đầu gần hết, chỉ còn tế bào nhớ chờ sẵn.'
      : d <= 2 ? 'Vừa gặp lại mầm bệnh, tế bào nhớ đã nhận ra nhưng kháng thể chưa kịp tăng.'
        : d <= 10 ? 'Tế bào nhớ phản ứng ngay, kháng thể đợt hai dâng nhanh tới đỉnh.'
        : d <= 25 ? 'Kháng thể đợt hai đang giảm dần sau đỉnh.'
        : 'Đợt hai đã lắng, kháng thể còn lại rất ít.';
    const power = p.boost <= 1 ? 'chỉ cao ngang lần đầu' : p.boost < 3 ? 'cao hơn lần đầu một chút' : p.boost < 7 ? 'mạnh hơn lần đầu nhiều' : 'mạnh vượt trội lần đầu';
    return `${here} Đợt hai ${power}${p.t2 < 20 ? ', đến khi đợt đầu còn chưa tắt' : p.t2 >= 50 ? ', dù cách lần đầu rất lâu' : ''}.`;
  },

  BIO_ACTION_POTENTIAL: (p, x) => {
    const need = THRESHOLD_MV - REST_MV;
    const v = membranePotential(x, p.stim);
    if (p.stim < need) {
      const here = x <= 1 || p.stim <= 0 ? 'Màng đang nghỉ, trong âm ngoài dương.' : v - REST_MV > p.stim * 0.3 ? 'Màng chỉ nhích lên một chút rồi sẽ tắt.' : 'Màng đã gần về mức nghỉ.';
      return `${here} ${p.stim <= 0 ? 'Chưa có kích thích' : 'Kích thích dưới ngưỡng'} nên cổng sodium không mở ồ ạt, không có xung nào truyền đi.`;
    }
    const here = x <= 1 ? 'Màng đang nghỉ, chờ kích thích tới.'
      : x <= 1.5 ? 'Cổng sodium mở, ion sodium ùa vào làm màng đảo cực, trong thành dương.'
      : x < 3 ? 'Cổng potassium mở, ion potassium đi ra kéo điện thế xuống.'
      : v < REST_MV - 2 ? 'Màng đang quá phân cực, âm hơn lúc nghỉ một chút.'
      : 'Màng đã trở về mức nghỉ.';
    const way = p.myelin >= 1 ? 'Sợi có bao myelin nên xung nhảy cóc qua các eo, rất nhanh.' : 'Sợi không có bao myelin nên xung lan liên tiếp, chậm.';
    return `${here} ${way}${p.stim === need ? ' Kích thích vừa chạm ngưỡng mà xung vẫn đủ cỡ.' : p.stim >= 30 ? ' Kích thích mạnh cũng không làm xung cao hơn.' : ''}`;
  },

  BIO_POPULATION_GROWTH: (p, x) => {
    const f = 1 / (1 + ((p.K - p.N0) / p.N0) * Math.exp(-p.r * x));
    const here = f < 0.1 ? 'Quần thể còn thưa, thức ăn dư dả, số con sinh ra ngày một nhiều.'
      : f < 0.4 ? 'Quần thể đang đông lên ngày càng nhanh.'
      : f < 0.6 ? 'Quần thể quanh nửa sức chứa, đang tăng nhanh nhất.'
      : f < 0.9 ? 'Chỗ ở và thức ăn bắt đầu thiếu nên quần thể tăng chậm lại.'
      : 'Quần thể gần chạm sức chứa, gần như không đông thêm.';
    const j = p.N0 * Math.exp(p.r * x) - f * p.K > 0.2 * p.K ? ' Nếu không bị giới hạn thì đã đông hơn nhiều.' : '';
    const r = p.r <= 0.2 ? 'Sinh sản chậm' : p.r >= 0.65 ? 'Sinh sản rất nhanh' : 'Sinh sản vừa phải';
    const room = p.K <= 250 ? ', môi trường chỉ nuôi được ít' : p.K >= 700 ? ', môi trường nuôi được rất đông' : '';
    const start = p.N0 <= 3 ? ', ban đầu chỉ vài cá thể' : p.N0 >= 30 ? ', ban đầu đã khá đông' : '';
    return `${here}${j} ${r}${room}${start}.`;
  },

  BIO_PLANT_GROWTH: (_p, x) => {
    const say = (xo: number) => {
      const v = auxinResponse(x, xo);
      return v > 60 ? 'được kích thích mạnh' : v > 15 ? 'được thúc nhẹ' : v > -15 ? 'gần như bình thường' : v > -60 ? 'bị kìm hãm' : 'bị kìm hãm mạnh';
    };
    const why = x < -11 ? 'Auxin quá loãng nên tác dụng còn yếu.' : x > -3 ? 'Auxin quá đặc thì cơ quan nào cũng bị hại.' : 'Rễ nhạy nhất, chỉ cần rất ít auxin, còn thân cần nhiều hơn hẳn.';
    return `Rễ ${say(OPT_AUXIN.root)}, chồi ${say(OPT_AUXIN.bud)}, thân ${say(OPT_AUXIN.stem)}. ${why}`;
  },

  BIO_HUMAN_REPRODUCTION: (p, x) => {
    const ov = ovulationDay(p.len);
    const here = x <= 5 ? 'Đang hành kinh, niêm mạc bong ra, hormone FSH thúc nang trứng mới lớn lên.'
      : x < ov - 3 ? 'Nang trứng lớn dần và tiết estrogen làm niêm mạc tử cung dày lại.'
      : x <= ov - 1 ? 'Estrogen lên cao, báo cho tuyến yên chuẩn bị tung hormone LH.'
      : x < ov + 1 ? 'Hormone LH tăng vọt, trứng đang rụng.'
      : x <= ov + 3 ? 'Trứng vừa rụng, thể vàng hình thành và tiết progesterone tăng dần.'
      : x <= p.len - 4 ? 'Thể vàng tiết nhiều progesterone, giữ niêm mạc dày chờ trứng làm tổ.'
      : 'Không có thai nên thể vàng thoái hóa, hormone tụt, niêm mạc sắp bong.';
    return `${here} ${p.len <= 26 ? 'Chu kì ngắn nên trứng rụng sớm.' : p.len >= 31 ? 'Chu kì dài nên trứng rụng muộn.' : 'Trứng rụng quanh giữa chu kì.'}`;
  },

  BIO_MICROBE_LAB: (p, x) => {
    const phase = phaseOfGrowth(x, p.lag, p.gen, p.logK, p.td);
    const full = p.lag + ((p.logK - 4) * p.gen) / Math.log10(2) < p.td;
    const here = phase === 'tiềm phát' ? (p.lag <= 0 ? 'Vừa cấy, không có pha tiềm phát nên vi khuẩn sắp nhân đôi ngay.' : 'Vi khuẩn đang ở pha tiềm phát, chưa tăng vì còn làm quen môi trường.')
      : phase === 'lũy thừa' ? 'Vi khuẩn đang ở pha lũy thừa, đủ thức ăn nên cứ nhân đôi đều đặn.'
      : phase === 'cân bằng' ? 'Pha cân bằng, thức ăn cạn dần nên số sinh ra chỉ bằng số chết.'
      : 'Pha suy vong, hết thức ăn và tích chất độc nên số chết nhiều hơn số sinh.';
    const gen = p.gen <= 0.6 ? 'Loài này nhân đôi rất nhanh' : p.gen >= 1.5 ? 'Loài này nhân đôi chậm' : 'Loài này nhân đôi khá nhanh';
    const lag = p.lag >= 4 ? ', làm quen lâu' : '';
    const end = !full ? ', chưa kịp đầy đã tới lúc suy vong' : p.logK >= 9.5 ? ', môi trường giàu nên đạt rất đông' : p.logK <= 8.5 ? ', môi trường nghèo nên sớm hết chỗ' : '';
    return `${here} ${gen}${lag}${end}.`;
  },

  BIO_MINERAL_NUTRITION: (p, x) => {
    const best = bestDose(p.km, p.kt);
    const y = yieldResponse(x, p.km, p.kt);
    const here = x <= 0 ? 'Không bón gì, cây thiếu khoáng nên hầu như không cho năng suất.'
      : y >= 90 ? 'Lượng phân vừa đủ, cây cho năng suất gần cao nhất.'
      : x < best ? (y < 60 ? 'Cây đang thiếu khoáng, còi cọc, bón thêm là lớn nhanh.' : 'Cây còn hơi thiếu khoáng, bón thêm vẫn có lợi.')
      : y >= 50 ? 'Bón đã thừa, cây bắt đầu ngộ độc và năng suất giảm.'
      : 'Bón thừa quá nhiều, rễ khó hút nước, cây bị độc nặng.';
    const need = p.km <= 20 ? 'Cây cần ít phân' : p.km >= 60 ? 'Cây cần nhiều phân' : 'Cây có nhu cầu phân vừa phải';
    return `${here} ${need}${p.kt <= 130 ? ' và rất dễ ngộ độc' : p.kt >= 240 ? ' và chịu được liều cao' : ''}.`;
  },

  BIO_PLANT_RESPIRATION: (p, x) => {
    const here = x < 10 ? 'Trời lạnh, enzyme chậm chạp nên hô hấp rất yếu.'
      : x < 25 ? 'Nhiệt độ mát, hô hấp ở mức vừa và tăng khi ấm lên.'
      : x < 35 ? 'Trời ấm nên hô hấp tăng nhanh.'
      : x <= 41 ? 'Nhiệt độ này hô hấp đang quanh mức mạnh nhất.'
      : x < 46 ? 'Nóng quá, enzyme bắt đầu biến tính nên hô hấp tụt nhanh.'
      : 'Enzyme hỏng gần hết, hô hấp gần như ngừng.';
    const wet = p.w <= 0.25 ? 'Hạt khô nên hô hấp yếu ở mọi nhiệt độ, dễ bảo quản' : p.w >= 0.7 ? 'Hạt ẩm nên hô hấp mạnh, tiêu hao chất và dễ nóng' : 'Hạt hơi ẩm nên hô hấp ở mức trung bình';
    const q = p.q10 < 1.9 ? 'chưa tới gấp đôi' : p.q10 < 2.5 ? 'khoảng gấp đôi' : 'gần gấp ba';
    return `${here} ${wet}. Khi chưa quá nóng, ấm thêm mười độ thì hô hấp nhanh ${q}.`;
  },

  BIO_ANIMAL_BEHAVIOR: (p, x) => {
    const v = conditioning(x, p.alpha, p.ext);
    const left = Math.exp(-0.25 * (x - p.ext));
    const here = x < 1 ? 'Chưa ghép lần nào, chó nghe chuông mà chưa tiết nước bọt.'
      : x <= p.ext ? `Chuông đang đi cùng thức ăn. ${v < 35 ? 'Chó mới tiết chút nước bọt khi nghe chuông' : v < 70 ? 'Nghe chuông chó đã tiết nước bọt rõ' : v < 90 ? 'Nghe chuông chó tiết nhiều nước bọt' : 'Phản xạ đã vững, nghe chuông là chó chảy nước bọt'}.`
      : `Chuông reo mà không cho ăn, phản xạ ${left > 0.6 ? 'bắt đầu yếu đi' : left > 0.15 ? 'đã nhạt đi nhiều' : 'gần như tắt hẳn'}.`;
    const learn = p.alpha >= 0.25 ? 'Con vật học nhanh' : p.alpha <= 0.1 ? 'Con vật học chậm' : 'Con vật học vừa phải';
    return `${here} ${learn}${conditioning(p.ext, p.alpha, p.ext) < 90 ? ', ngừng cho ăn khi phản xạ chưa thật vững' : ''}.`;
  },

  BIO_REACTION_NORM: (p, x) => {
    const h = norm.himalaya(x, p.tc);
    const w = norm.wide(x);
    const fur = h > 70 ? 'lạnh nên lông thỏ Himalaya mọc đậm' : h >= 30 ? 'quanh ngưỡng nên lông thỏ Himalaya đậm nhạt nửa chừng' : 'ấm nên lông thỏ Himalaya gần như trắng';
    const at = p.tc <= 19 ? ' Thỏ này phải khá lạnh lông mới đậm.' : p.tc >= 27 ? ' Thỏ này trời còn ấm lông đã đậm.' : '';
    return `Môi trường ${fur}. Kiểu gene phản ứng rộng biểu hiện ${w < 45 ? 'yếu' : w < 75 ? 'vừa' : 'mạnh'}, kiểu gene phản ứng hẹp gần như không đổi.${at}`;
  },

  PHYS_YOUNG_INTERFERENCE: (p, x) => {
    const i = fringeSpacing(p.lam, p.a, p.D);
    if (i < 0.4) return 'Vân sáng và vân tối xếp san sát, chỉ xê một chút là từ sáng sang tối. Hai khe càng gần nhau, màn càng xa, bước sóng càng dài thì vân càng thưa.';
    const level = Math.cos((Math.PI * x) / i) ** 2;
    const here = level > 0.75 ? (Math.abs(x) < i / 2 ? 'Chỗ này là vân sáng chính giữa, hai sóng đi quãng đường bằng nhau nên cùng nhịp.' : 'Chỗ này trên màn là vân sáng vì hai sóng tới cùng nhịp.')
      : level < 0.25 ? 'Chỗ này là vân tối vì hai sóng tới trái nhịp và triệt tiêu nhau.'
      : 'Chỗ này nằm giữa vân sáng và vân tối, ánh sáng mờ vừa.';
    return `${here} Các vân ${i < 1 ? 'nằm khá dày' : i < 2.5 ? 'cách nhau vừa phải' : 'rất thưa và rộng'}.`;
  },

  PHYS_CAPACITOR: (p, x) => {
    const here = x < 0.5 ? 'Chưa đặt hiệu điện thế nên tụ chưa tích điện.'
      : x < 7 ? 'Hiệu điện thế thấp, tụ tích ít điện và giữ rất ít năng lượng.'
      : x < 14 ? 'Hiệu điện thế vừa, điện tích dồn thêm trên hai bản và năng lượng tăng nhanh.'
      : 'Hiệu điện thế cao, tụ tích nhiều điện, nạp thêm càng tốn công.';
    const size = p.C <= 10 ? 'Tụ thứ nhất nhỏ' : p.C >= 50 ? 'Tụ thứ nhất lớn' : 'Tụ thứ nhất cỡ vừa';
    const add = p.C2 >= 3 * p.C ? 'tăng lên gấp nhiều lần' : 3 * p.C2 <= p.C ? 'chỉ tăng thêm chút ít' : 'tăng rõ';
    return `${here} ${size}, ghép song song với tụ thứ hai thì điện dung ${add}, ghép nối tiếp thì nhỏ hơn cả hai tụ.`;
  },

  PHYS_HEAT_CALORIMETRY: (p, x) => {
    const {q} = heatStages(p.m);
    let i = 0;
    let r = x;
    while (i < 4 && r > q[i]) r -= q[i++];
    const early = r < q[i] / 2;
    const here = [
      'Nước đá còn dưới không độ, đang nóng dần lên mà chưa tan.',
      `Nước đá đang tan nên nhiệt độ đứng yên dù vẫn cấp nhiệt, ${early ? 'còn nhiều đá' : 'đá sắp tan hết'}.`,
      `Toàn là nước lỏng và đang nóng dần, ${early ? 'còn nguội' : 'đã khá nóng'}.`,
      `Nước đang sôi nên nhiệt độ đứng yên, nhiệt dùng để hóa hơi, ${early ? 'còn nhiều nước' : 'nước sắp cạn'}. Đoạn này tốn nhiệt nhất.`,
      'Nước đã thành hơi hết, hơi nước đang nóng thêm.',
    ][i];
    return `${here} ${p.m < 0.5 ? 'Lượng nước ít nên mỗi giai đoạn qua nhanh.' : p.m >= 2 ? 'Lượng nước nhiều nên mỗi giai đoạn tốn rất nhiều nhiệt.' : 'Lượng nước vừa phải.'}`;
  },

  PHYS_THERMOMETER: (p, x) => {
    const here = Math.abs(x + 40) <= 1 ? 'Ở đây thang Celsius và thang Fahrenheit ghi cùng một số.'
      : x < -1 ? `Lạnh dưới điểm đóng băng của nước, số Fahrenheit ${x < -40 ? 'còn nhỏ hơn' : 'lớn hơn'} số Celsius.`
      : x <= 1 ? 'Đây là điểm nước đá đang tan.'
      : x < 35 ? 'Nhiệt độ từ mát lạnh tới ấm, nước vẫn ở thể lỏng.'
      : x <= 40 ? 'Đây là cỡ thân nhiệt người.'
      : x < 99 ? 'Nước nóng nhưng chưa sôi.'
      : x <= 101 ? 'Đây là điểm sôi của nước ở áp suất thường.'
      : 'Nóng quá điểm sôi, nước đã thành hơi.';
    const t = p.T < 0 ? 'dưới điểm đóng băng' : p.T < 100 ? 'giữa điểm đóng băng và điểm sôi' : 'từ điểm sôi trở lên';
    return `${here} Số Kelvin luôn lớn hơn và không âm. Nhiệt độ cần đổi nằm ${t}.`;
  },

  PHYS_TRANSFORMER_GRID: (p, x) => {
    const loss = transmissionLoss(p.P, p.R, x);
    const here = loss >= 1 ? 'Điện áp quá thấp so với công suất này, dây nóng nuốt hết điện nên không tải nổi.'
      : loss >= 0.2 ? 'Dòng trên dây rất lớn, hao phí vì tỏa nhiệt cực nhiều.'
      : loss >= 0.05 ? 'Dây còn nóng đáng kể, hao phí khá lớn.'
      : loss >= 0.01 ? 'Dòng đã nhỏ, hao phí trên dây ở mức ít.'
      : 'Điện áp cao nên dòng rất nhỏ, gần như toàn bộ điện tới nơi.';
    const u2 = p.u1 * p.n;
    const tf = Math.abs(p.n - 1) < 0.05 ? 'giữ nguyên điện áp' : p.n < 1 ? 'đang hạ áp, dòng ra lớn hơn dòng vào' : `đang tăng áp, dòng ra nhỏ đi${u2 >= 110 ? ', đủ cao để tải đi xa' : ', nhưng điện áp ra còn thấp để tải đi xa'}`;
    return `${here} Máy biến áp ${tf}.`;
  },

  PHYS_NUCLEAR_BINDING: (_p, x) => {
    const e = bindingPerNucleon(x);
    return x < 2 ? 'Chỉ có một nucleon nên chưa có liên kết hạt nhân nào.'
      : x < 20 ? `Hạt nhân nhẹ, mỗi nucleon ${e < 5 ? 'còn bị giữ lỏng lẻo' : 'đã bị giữ khá chặt'}. Chúng hợp lại thành hạt nặng hơn thì tỏa năng lượng, đó là nhiệt hạch.`
      : x < 45 ? 'Hạt nhân cỡ trung bình nhẹ, liên kết đã chặt và tiến gần mức bền nhất.'
      : x <= 75 ? 'Vùng quanh sắt, nucleon được giữ chặt nhất nên đây là những hạt nhân bền nhất.'
      : x < 170 ? 'Hạt nhân nặng dần, lực đẩy giữa các proton tăng nên liên kết riêng yếu đi từ từ.'
      : 'Hạt nhân rất nặng, liên kết riêng kém hơn vùng giữa. Vỡ thành hai mảnh thì tỏa năng lượng, đó là phân hạch.';
  },

  CHEM_ENERGETICS: (p, x) => {
    const ea = eaEff(p.Ea, p.dH);
    const down = ea - eaCat(p.Ea, p.dH, p.cat);
    const end = p.dH < 0 ? 'thấp hơn chất đầu, phản ứng tỏa nhiệt' : p.dH > 0 ? 'cao hơn chất đầu, phản ứng thu nhiệt' : 'ngang chất đầu, không tỏa cũng không thu nhiệt';
    const here = x < 0.1 ? 'Các chất đầu chưa phản ứng, còn đứng dưới chân rào năng lượng.'
      : x < 0.4 ? 'Các phân tử đang gom năng lượng để leo lên rào.'
      : x <= 0.6 ? `Đang ở đỉnh rào ${ea >= 150 ? 'rất cao, ít phân tử vượt nổi' : ea <= 60 ? 'thấp, dễ vượt' : 'khá cao'}, liên kết cũ đứt và liên kết mới hình thành.`
      : x <= 0.9 ? 'Đã qua đỉnh, liên kết mới đang hình thành và năng lượng được trả ra.'
      : 'Đã thành sản phẩm.';
    const cat = p.cat <= 0 ? 'Chưa có xúc tác.' : down < 0.5 ? 'Rào đã sát đáy nên xúc tác không hạ thêm được.' : `Xúc tác mở lối đi có đỉnh thấp hơn ${down >= ea / 2 ? 'hẳn' : 'một phần'}.`;
    return `${here} Sản phẩm ${end}. ${cat}`;
  },

  CHEM_KINETICS: (p, x) => {
    const k = arrhenius(p.Ea - p.cat, p.T);
    const c = Math.exp(-k * x);
    const here = c > 0.9 ? 'Phản ứng vừa bắt đầu, chất đầu còn gần nguyên.'
      : c > 0.6 ? 'Chất đầu đang hao nhanh, còn hơn một nửa.'
      : c > 0.4 ? 'Chất đầu còn khoảng một nửa.'
      : c > 0.1 ? 'Chất đầu còn ít nên phản ứng chậm dần.'
      : 'Chất đầu gần hết.';
    const half = Math.LN2 / k;
    const time = half < 1 ? 'chưa tới một giây' : half < 60 ? 'vài giây' : half < 3600 ? 'cỡ vài phút' : half < 86400 ? 'hàng giờ' : half < 31557600 ? 'nhiều ngày' : 'hàng năm trời';
    const r = k / arrhenius(50, 300);
    const vs = r > 10 ? 'nhanh hơn hẳn mức chuẩn' : r > 1.05 ? 'nhanh hơn mức chuẩn' : r >= 0.95 ? 'ngang mức chuẩn' : r >= 0.1 ? 'chậm hơn mức chuẩn' : 'chậm hơn hẳn mức chuẩn';
    return `${here} Mất ${time} để hao một nửa, ${vs}${p.cat > 0 ? ', nhờ có xúc tác hạ đỉnh năng lượng' : ''}.`;
  },

  CHEM_EQUILIBRIUM_GENERAL: (p, x) => {
    const d = p.logQ0 - p.logK;
    const gap = Math.abs(d) * Math.exp(-x / 3);
    const way = d < 0 ? 'thuận, tạo thêm sản phẩm' : 'nghịch, trả lại chất đầu';
    const here = Math.abs(d) < 0.05 ? 'Hệ cân bằng ngay từ đầu, hai chiều vẫn phản ứng nhanh như nhau nên nồng độ đứng yên.'
      : gap < 0.05 ? 'Hệ đã gần cân bằng, hai chiều phản ứng nhanh gần như nhau nên trông như đứng yên.'
      : gap > Math.abs(d) / 2 ? `Hệ còn xa cân bằng, phản ứng đang đi mạnh theo chiều ${way}.`
      : `Hệ đang tiến gần cân bằng, vẫn đi theo chiều ${way} nhưng chậm dần.`;
    return `${here} ${p.logK > 0.5 ? 'Hằng số cân bằng lớn nên cuối cùng sản phẩm chiếm ưu thế.' : p.logK < -0.5 ? 'Hằng số cân bằng nhỏ nên cuối cùng chất đầu còn nhiều.' : 'Hằng số cân bằng gần bằng một nên cuối cùng cả hai phía đều đáng kể.'}`;
  },

  CHEM_ACID_BASE: (p, x) => {
    const gap = weakAcidPH(p.pKa, x) - strongAcidPH(x);
    const weak = gap > 1.5 ? 'acid yếu phân li rất ít nên pH cao hơn hẳn' : gap > 0.3 ? 'acid yếu chỉ phân li một phần nên pH cao hơn' : 'acid yếu cũng phân li gần hết nên pH gần bằng';
    const here = x < -4 ? `Dung dịch cực loãng, nước góp đáng kể ion hydrogen; ${weak} acid mạnh.`
      : `Dung dịch ${x > -1.5 ? 'đặc' : 'loãng'}, acid mạnh phân li hết; ${weak}.`;
    const mix = p.ratio > 2 ? 'nhiều base liên hợp' : p.ratio < 0.5 ? 'nhiều acid' : 'hai phần gần cân nhau, đệm tốt nhất';
    const b = p.pKa + Math.log10(p.ratio);
    return `${here} Dung dịch đệm có ${mix}, nằm ở vùng ${b < 6 ? 'acid' : b <= 8 ? 'gần trung tính' : 'base'}.`;
  },

  CHEM_BOILING_POINTS: (_p, x) =>
    x < 2.5 ? 'Mạch rất ngắn, alkane và aldehyde sôi thấp nên dễ bay hơi. Alcohol và acid sôi cao hơn hẳn nhờ liên kết hydrogen giữ các phân tử lại.'
    : x < 4.5 ? 'Mạch ngắn, alkane còn ở thể khí khi trời ấm, trong khi alcohol và acid là chất lỏng. Acid sôi cao nhất vì hai phân tử bám nhau thành cặp.'
    : x <= 6 ? 'Mạch dài hơn nên phân tử bám nhau mạnh hơn, cả bốn loại sôi cao dần. Thứ tự vẫn là acid cao nhất, rồi alcohol, aldehyde, alkane thấp nhất.'
    : 'Mạch dài, cả ba loại còn vẽ đều sôi rất cao, acid cao nhất, alkane thấp nhất. Mạch càng dài thì liên kết hydrogen càng bớt trội nên chênh lệch thu hẹp.',

  CHEM_AMINO_PROTEIN: (p, x) => {
    const q = aminoCharge(x, p.pKa1, p.pKa2);
    const here = q > 0.9 ? 'Môi trường acid mạnh, phân tử nhận thêm ion hydrogen nên hầu hết mang điện dương.'
      : q > 0.1 ? 'Một phần phân tử mang điện dương, phần còn lại là ion lưỡng cực.'
      : q >= -0.1 ? 'Chủ yếu là ion lưỡng cực, có cả đầu dương và đầu âm nên tổng điện tích gần bằng không.'
      : q >= -0.9 ? 'Một phần phân tử đã mất ion hydrogen và mang điện âm.'
      : 'Môi trường base, hầu hết phân tử mang điện âm.';
    const d = p.pH - isoelectric(p.pKa1, p.pKa2);
    const slow = Math.abs(aminoCharge(p.pH, p.pKa1, p.pKa2)) < 0.05 ? ' rất chậm' : '';
    const run = Math.abs(d) < 0.3 ? 'gần như đứng yên' : d < 0 ? `đi${slow} về cực âm` : `đi${slow} về cực dương`;
    return `${here} Khi điện di ở độ pH đã chọn, nó ${run}.`;
  },

  MATH_QUADRATIC: (p, x) => {
    const line = Math.abs(p.a) < 1e-9;
    if (line && !p.b && !p.c) return 'Ba hệ số đều bằng không nên đồ thị nằm trùng trục hoành, giá trị ở đâu cũng bằng không.';
    const y = p.a * x * x + p.b * x + p.c;
    const roots = quadRoots(p.a, p.b, p.c);
    const v = line ? NaN : -p.b / (2 * p.a);
    const sign = roots.some((r) => Math.abs(x - r) < 0.1) ? 'Đây là một nghiệm, đồ thị gặp trục hoành.'
      : `Giá trị đang ${y > 0 ? 'dương' : 'âm'}${Math.abs(y) > 10 ? ', vượt ra ngoài khung' : ''}.`;
    if (line) return `${sign} Hệ số a bằng không nên đồ thị là đường thẳng ${p.b > 0 ? 'đi lên' : p.b < 0 ? 'đi xuống' : 'nằm ngang'}, không có đỉnh.`;
    const spot = Math.abs(x - v) < 0.1 ? `Con trỏ ở đỉnh, điểm ${p.a > 0 ? 'thấp' : 'cao'} nhất.` : `Con trỏ ở bên ${x < v ? 'trái' : 'phải'} đỉnh, giá trị đang ${x < v === p.a > 0 ? 'giảm' : 'tăng'}.`;
    const width = Math.abs(p.a) >= 2 ? ' và hẹp' : Math.abs(p.a) <= 0.5 ? ' và rộng' : '';
    const side = Math.abs(v) < 1e-9 ? 'trên trục tung' : v < 0 ? 'bên trái trục tung' : 'bên phải trục tung';
    return `${sign} ${spot} Parabol ${p.a > 0 ? 'ngửa' : 'úp'}${width}, đỉnh ${side}, ${roots.length === 2 ? 'cắt trục hoành hai lần' : roots.length === 1 ? 'chạm trục hoành một lần' : 'không gặp trục hoành'}.`;
  },

  MATH_EXP_LOG: (p, x) => {
    if (Math.abs(p.a - 1) < 1e-9) return 'Cơ số bằng một nên hàm mũ luôn bằng một, nằm ngang. Lúc này không có hàm lôgarit.';
    const up = p.a > 1;
    const y = Math.pow(p.a, x);
    const exp = Math.abs(x) < 0.05 ? 'Hàm mũ đi qua giá trị một' : y > 8 ? 'Hàm mũ đã vọt khỏi khung' : y > 1 ? 'Hàm mũ đang lớn hơn một' : 'Hàm mũ dương nhỏ hơn một';
    const log = x <= 0 ? 'lôgarit chưa xác định' : Math.abs(x - 1) < 0.05 ? 'lôgarit bằng không' : x > 1 === up ? 'lôgarit dương' : 'lôgarit âm';
    const trend = up ? `Cơ số lớn hơn một nên cả hai cùng tăng${p.a >= 3 ? ', hàm mũ tăng rất dữ' : ''}` : `Cơ số nhỏ hơn một nên cả hai cùng giảm${p.a <= 0.4 ? ', hàm mũ tụt rất nhanh' : ''}`;
    const root = Math.log(p.b) / Math.log(p.a);
    const sol = Math.abs(x - root) < 0.05 ? 'Con trỏ ngay tại nghiệm của phương trình' : `Nghiệm của phương trình ${Math.abs(p.b - 1) < 1e-9 ? 'là không' : root > 0 ? 'là số dương' : 'là số âm'}`;
    return `${exp}, ${log}. ${trend}. ${sol}.`;
  },

  MATH_OPTIMIZATION: (p, x) => {
    const best = p.a / 6;
    const here = boxVolume(x, p.a) <= 0.001 ? (x < best ? 'Chưa cắt góc nên hộp không có thành, không chứa được gì.' : 'Cắt tới giữa cạnh thì đáy biến mất, hộp không chứa được gì.')
      : Math.abs(x - best) <= p.a / 60 ? 'Cắt cỡ một phần sáu cạnh, đáy và chiều cao cân nhau nên hộp chứa được nhiều nhất.'
      : x < best ? `Hộp ${x < best / 2 ? 'rất nông, đáy rộng' : 'còn hơi thấp, đáy rộng'}, cắt sâu thêm thì chứa được nhiều hơn.`
      : `Hộp ${x > 2 * best ? 'cao mà đáy bé tí' : 'hơi cao, đáy thu hẹp'}, cắt sâu thêm thì chứa được ít đi.`;
    return `${here} ${p.a <= 16 ? 'Tấm bìa nhỏ nên hộp nào cũng nhỏ.' : p.a >= 24 ? 'Tấm bìa lớn nên hộp to hơn nhiều.' : 'Tấm bìa cỡ vừa.'}`;
  },

  MATH_FINANCE_GROWTH: (p, x) => {
    const c = compound(p.P0, p.r, x);
    const k = c / (p.P0 * (1 + (p.r / 100) * x));
    const here = x <= 1 ? 'Mới gửi chưa quá một năm, lãi đơn và lãi kép gần như bằng nhau.'
      : k < 1.05 ? 'Lãi kép đã nhỉnh hơn lãi đơn nhưng chưa đáng kể.'
      : k < 1.3 ? 'Lãi kép đang tách rõ khỏi lãi đơn vì tiền lãi lại đẻ ra lãi.'
      : k < 2 ? 'Lãi kép hơn lãi đơn nhiều, mỗi năm số tiền thêm càng lớn.'
      : 'Lãi kép đã hơn gấp đôi lãi đơn, lãi chồng lên lãi.';
    const rate = p.r <= 4 ? 'Lãi suất thấp nên tiền lớn chậm' : p.r >= 10 ? 'Lãi suất cao nên tiền lớn rất nhanh' : 'Lãi suất vừa phải';
    const cap = p.P0 <= 50 ? ', vốn gửi nhỏ' : p.P0 >= 200 ? ', vốn gửi lớn' : '';
    return `${here} ${c >= 2 * p.P0 ? 'Tiền đã gấp đôi vốn trở lên. ' : ''}${rate}${cap}.`;
  },
};
