import type {P, S} from '../types';
import {configuration, unpaired} from '../hoaData';
import {FLAMES, SPECTRA, irTransmittance} from '../hoaScene1';
import {outerOrbitals} from '../scene3dExtra';

const BOND: Record<string, string> = {
  H2: 'Hai nguyên tử H dùng chung 1 cặp electron, chia đều cho cả hai.',
  O2: 'Hai nguyên tử O dùng chung 2 cặp electron tạo liên kết đôi.',
  N2: 'Hai nguyên tử N dùng chung 3 cặp electron tạo liên kết ba rất bền.',
  HF: 'H và F dùng chung 1 cặp electron, cặp này lệch hẳn về F.',
  H2O: 'O giữ hai H thành hình gấp khúc, electron dùng chung lệch về O.',
  CO2: 'C nối đôi với hai O thành một đường thẳng, electron lệch về hai đầu O.',
  NH3: 'N giữ ba H thành hình chóp, electron dùng chung lệch về N.',
};

const REDOX: Record<string, string> = {
  zncu: 'Kẽm tan dần vì nhường electron thành ion. Ion đồng trong dung dịch nhận electron, bám thành lớp đồng đỏ nâu, nên dung dịch nhạt màu dần.',
  fehcl: 'Sắt tan dần vì nhường electron thành ion sắt hai. Ion H trong acid nhận electron, ghép thành khí hydrogen sủi bọt lên.',
  nacl: 'Sodium cháy sáng trong khí chlorine, tạo khói trắng là muối sodium chloride. Mỗi nguyên tử sodium nhường 1 electron cho một nguyên tử chlorine.',
  mgo2: 'Magnesium cháy sáng trắng chói trong oxygen, ngắn dần và để lại bột trắng magnesium oxide. Magnesium nhường electron, oxygen nhận.',
  cuag: 'Đồng nhường electron nên tan dần, dung dịch ngả xanh. Ion bạc nhận electron, bám thành những tinh thể bạc óng ánh.',
  h2cuo: 'Khí hydrogen đi qua copper oxide nung nóng, chất rắn đen dần thành đồng đỏ. Hydrogen nhận lấy oxygen thành hơi nước đọng ở đầu lạnh.',
};

const bondName = (label: string) =>
  label.startsWith('O–H') ? (label.includes('rộng') ? 'O H, hõm trải rất rộng' : 'O H') : label === 'C=O' ? 'đôi C O' : label === 'C–H uốn' ? 'C H đang uốn' : label === 'C–H' ? 'C H' : label === 'C–O' ? 'đơn C O' : 'C C cạnh nhóm C O';

const MS: Record<string, string> = {
  ethanol: 'vạch ion phân tử khá thấp, vạch cao nhất là mảnh nhỏ còn mang nhóm O H',
  acetone: 'vạch ion phân tử cao vừa, vạch cao nhất là mảnh còn lại sau khi đứt một nhóm CH ba',
  acetic: 'vạch ion phân tử khá cao, vạch cao nhất là mảnh còn lại sau khi mất nhóm O H',
  hexane: 'vạch ion phân tử rất thấp, mạch dài vỡ thành nhiều mảnh, mảnh bốn carbon cao nhất',
};

const ORG: Record<string, [string, string?]> = {
  butane: ['Bốn carbon nối đơn thành một mạch thẳng gấp khúc. Mạch dài nên các phân tử áp sát nhau tốt hơn loại phân nhánh, sôi quanh 0 độ.'],
  isobutane: ['Một carbon ở giữa nối ba carbon thành mạch nhánh. Phân tử gọn tròn, ít chạm nhau nên sôi thấp hơn butane, là chất khí.'],
  butene: ['Bốn carbon thành mạch, hai carbon đầu nối đôi. Phân tử không có nhóm phân cực nên là chất khí ở nhiệt độ phòng.', 'Liên kết đôi'],
  ethanol: ['Hai carbon nối nhau, đầu mạch gắn nhóm O H. Nhóm này tạo liên kết hydrogen giữa các phân tử nên ethanol là chất lỏng.', 'Nhóm hydroxyl'],
  propan2ol: ['Ba carbon thành mạch, nhóm O H gắn vào carbon giữa. Liên kết hydrogen giữ các phân tử với nhau nên chất ở thể lỏng.', 'Nhóm hydroxyl'],
  ethanal: ['Hai carbon, carbon cuối mạch nối đôi với oxygen. Không có liên kết hydrogen giữa các phân tử nên rất dễ bay hơi.', 'Nhóm aldehyde'],
  acetic: ['Carbon cuối vừa nối đôi với một oxygen vừa mang nhóm O H. Các phân tử bám nhau chặt bằng liên kết hydrogen nên sôi cao, trên 100 độ.', 'Nhóm carboxyl'],
  ester: ['Nhóm carbon nối đôi oxygen gắn tiếp một oxygen rồi tới nhóm methyl. Không còn O H nên chất dễ bay hơi hơn acid.', 'Nhóm ester'],
  benzene: ['Sáu carbon khép thành vòng phẳng, electron liên kết đôi trải đều quanh vòng nên vòng rất bền.', 'Hệ vòng thơm'],
};

export const HOA_TELLS: Record<string, (p: P, t: number, s: S) => string> = {
  CHEM_ATOM_STRUCTURE: (p) => {
    const z = Math.round(p.z);
    const cfg = configuration(z).filter((x) => x.e > 0);
    const n = Math.max(...cfg.map((x) => x.n));
    const outer = cfg.filter((x) => x.n === n).reduce((a, x) => a + x.e, 0);
    const u = unpaired(z);
    const pair = u === 0 ? 'mọi electron đều ghép đôi' : `có ${u} electron còn lẻ`;
    if (p.orb === 1) {
      const o = outerOrbitals(z);
      const pe = o.p.reduce((a, b) => a + b, 0);
      return `Ở lớp ngoài cùng, đám mây s hình cầu chứa ${o.s} electron. ${n < 2 ? 'Lớp thứ nhất không có orbital p.' : pe === 0 ? 'Ba đám mây p hình hai thùy theo ba hướng còn trống.' : `Ba đám mây p hình hai thùy theo ba hướng chứa ${pe} electron.`}`;
    }
    const why =
      z === 24 ? ' Một electron rời 4s sang 3d để 3d đầy đúng một nửa, bền hơn.'
      : z === 29 ? ' Một electron rời 4s sang 3d để 3d đầy hẳn, bền hơn.'
      : [2, 10, 18, 36].includes(z) ? ' Lớp ngoài đã đầy bền nên nguyên tử rất khó phản ứng.'
      : '';
    return `${z} electron xếp từ mức năng lượng thấp lên cao thành ${n} lớp. Lớp ngoài cùng giữ ${outer} electron, ${pair}.${why}`;
  },

  CHEM_BONDING: (p, _t, s) => {
    const {r} = p;
    if (s.m === 'NaCl') {
      const f = r <= 80 ? 'bị ép rất gần nên hút nhau mạnh gần gấp đôi' : r < 100 ? 'gần nhau hơn nên hút nhau mạnh hơn' : r === 100 ? 'nằm đúng khoảng cách trong tinh thể, hút nhau chặt' : r <= 140 ? 'bị kéo xa nên lực hút yếu đi' : 'ở rất xa nên lực hút chỉ còn yếu';
      return `Sodium đã nhường 1 electron cho chlorine thành hai ion trái dấu. Hai ion ${f}.`;
    }
    const f =
      r <= 80 ? 'Hai hạt nhân bị ép sát nên đẩy nhau rất mạnh, năng lượng tăng vọt.'
      : r < 100 ? 'Hai hạt nhân hơi bị ép gần nên đẩy nhau ra.'
      : r === 100 ? 'Hai hạt nhân cách nhau vừa đúng, liên kết bền nhất.'
      : r <= 140 ? 'Liên kết bị kéo dãn nên lực hút kéo hai nguyên tử về.'
      : 'Liên kết bị kéo quá xa, sắp đứt, lực hút kéo về đã yếu.';
    return `${BOND[s.m]} ${f}`;
  },

  CHEM_REDOX: (_p, _t, s) => REDOX[s.r],

  CHEM_SPECTRA: (p, _t, s) => {
    const c = SPECTRA[s.c];
    if (s.mode === 'ms') return `Phân tử bị bắn vỡ thành các ion, mỗi vạch đứng là một loại ion, nặng dần sang phải. Ở đây ${MS[s.c]}.`;
    if (irTransmittance(c, p.x) > 85) return 'Vạch đọc đang ở đoạn gần như phẳng. Ánh sáng hồng ngoại ở đó đi qua gần hết vì không liên kết nào hấp thụ đáng kể.';
    const share = ([x0, st, w]: [number, number, number, string]) => st * Math.exp(-(((p.x - x0) / w) ** 2));
    const near = c.ir.reduce((a, b) => (share(b) > share(a) ? b : a));
    const at = Math.abs(p.x - near[0]) <= near[2] / 2 ? 'đáy hõm' : 'sườn hõm';
    const deep = near[1] >= 0.7 ? 'sâu' : 'nông';
    return `Vạch đọc đang ở ${at} ${deep} của liên kết ${bondName(near[3])}. Liên kết này rung đúng nhịp với ánh sáng hồng ngoại nên hút bớt ánh sáng.`;
  },

  CHEM_ALKALI_EARTH: (_p, _t, s) => {
    const F = FLAMES[s.ion];
    const extra = s.ion === 'K' ? ' Chỉ một chút sodium lẫn vào là màu vàng át mất màu này.' : '';
    return `Khi muối ${F.label.match(/muối (.+)\)/)![1]} nằm trong lửa, ngọn lửa nhuộm màu ${F.name.replace(/ \(.*/, '')}. Nhiệt đẩy electron lên mức cao, khi rơi về chúng phát ra đúng màu đó.${extra}`;
  },

  CHEM_ORGANIC_STRUCTURE: (p, _t, s) => {
    const [text, group] = ORG[s.m];
    return p.hl === 1 && group ? `${text} ${group} được tô nổi.` : text;
  },

  CHEM_LIPID_SOAP: (p) => {
    const hard = p.hard === 1;
    const eff = hard ? p.c * 0.45 : p.c;
    const ring = eff <= 0 ? 'Giọt dầu trơ trọi trong nước vì chưa có xà phòng.'
      : eff < 35 ? 'Chỉ lác đác vài phân tử xà phòng cắm đuôi vào giọt dầu, phần lớn mặt dầu còn hở.'
      : eff < 100 ? 'Xà phòng cắm đuôi vào dầu, đầu quay ra nước, nhưng vỏ bọc còn hở.'
      : 'Xà phòng cắm đuôi vào dầu, đầu quay ra nước, bọc kín giọt dầu nên dầu bị kéo đi.';
    const ca = !hard || eff <= 0 ? '' : ' Ion calcium trong nước cứng làm kết tủa mất phần lớn xà phòng.';
    return `${ring}${ca}${hard && eff <= 0 ? ' Nước cứng đang chứa ion calcium.' : ''}`;
  },

  CHEM_CARBOHYDRATE: (_p, _t, s) =>
    s.form === 'open'
      ? 'Glucose duỗi thành mạch thẳng sáu carbon, đầu mạch là nhóm aldehyde nên tráng bạc được. Dạng này cực hiếm vì mạch dễ khép vòng.'
      : s.form === 'alpha'
        ? 'Glucose khép vòng sáu cạnh gồm năm carbon và một oxygen. Nhóm O H ở carbon số một nằm khác phía với nhóm CH hai O H, đó là dạng alpha, chiếm hơn một phần ba.'
        : 'Glucose khép vòng sáu cạnh gồm năm carbon và một oxygen. Nhóm O H ở carbon số một nằm cùng phía với nhóm CH hai O H, ít vướng hơn nên dạng beta chiếm nhiều nhất.',

  CHEM_POLYMER: (p, _t, s) => {
    const n = Math.round(p.n);
    const len = n === 1 ? 'mới có 1 mắt xích' : n <= 4 ? `còn ngắn với ${n} mắt xích` : `đã dài với ${n} mắt xích, khối lượng lớn`;
    if (s.p === 'nylon') return `Hai loại phân tử nối xen kẽ thành nylon, chuỗi ${len}. Mỗi chỗ nối tách ra một phân tử nước, ở đây có ${2 * n - 1} phân tử.`;
    const unit = s.p === 'pvc' ? 'vinyl chloride mở liên kết đôi rồi nối nhau, mỗi mắt xích mang một nguyên tử chlorine' : 'ethylene mở liên kết đôi rồi nối nhau thành mạch carbon';
    return `Các phân tử ${unit}. Chuỗi ${len}, không tách ra chất phụ nào.`;
  },
};
