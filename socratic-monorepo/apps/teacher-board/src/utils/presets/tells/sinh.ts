import type {P, S} from '../types';
import {AA_FULL, classifyMutation, mutate, transcribe, translate, type MutationKind} from '../sinhData';
import {driftPath, expectedPath, offspring} from '../sinh2Scene';

const membrane = (p: P, _t: number, s: S) => {
  const g = p.out - p.in;
  const crowd = g === 0 ? 'Hai bên màng đông hạt như nhau' : `${g > 0 ? 'Bên ngoài' : 'Bên trong'} tế bào đông hạt hơn ${g > 0 ? 'bên trong' : 'bên ngoài'}${Math.abs(g) > 5 ? ' rất nhiều' : Math.abs(g) <= 2 ? ' một chút' : ''}`;
  if (s.m === 'active') {
    if (p.atp !== 1) return `${crowd}. Không có ATP nên bơm đứng yên, không hạt nào được chuyển qua màng.`;
    if (g === 0) return `${crowd}. Bơm vẫn dùng ATP đẩy hạt từ ngoài vào trong, nên đang tạo ra chênh lệch giữa hai bên.`;
    return `${crowd}. Bơm dùng ATP đẩy hạt ${g > 0 ? 'từ trong ra ngoài' : 'từ ngoài vào trong'}, về phía đông hơn, ngược với chiều khuếch tán.`;
  }
  const way = s.m === 'facil' ? 'qua kênh protein' : 'thẳng qua lớp kép phospholipid';
  if (g === 0) return `${crowd}. Hạt qua lại ${way} theo hai chiều bằng nhau nên không có dòng thực.`;
  const speed = Math.abs(g) > 5 ? 'dồn dập' : Math.abs(g) <= 2 ? 'thưa thớt' : 'đều đặn';
  return `${crowd}. Hạt tự đi ${speed} ${g > 0 ? 'từ ngoài vào trong' : 'từ trong ra ngoài'} ${way}, xuôi chiều nồng độ và không tốn ATP.`;
};

const transcription = (p: P, _t: number, s: S) => {
  const clean = (s.dna ?? '').toUpperCase().replace(/[^ATGC]/g, '').slice(0, 24);
  if (!clean) return 'Chưa có mạch gốc DNA nên không có gì để phiên mã và dịch mã.';
  const mrna = transcribe(clean);
  const orig = translate(mrna);
  const stop = orig[orig.length - 1] === '*';
  const count = orig.length - (stop ? 1 : 0);
  const kind = s.kind as MutationKind;
  if (kind === 'none') {
    return orig.length
      ? `Mạch gốc DNA được phiên mã thành mRNA theo cặp bổ sung. Ribosome đọc từng bộ ba từ mã mở đầu, nối được ${count} amino acid ${stop ? 'rồi dừng ở mã kết thúc' : 'và hết mạch mà chưa gặp mã kết thúc'}.`
      : 'Mạch gốc DNA được phiên mã thành mRNA theo cặp bổ sung. Trên mRNA không có mã mở đầu nên ribosome không dịch mã.';
  }
  const pos = Math.max(1, Math.min(clean.length, Math.round(p.pos)));
  const mutated = mutate(clean, kind, pos, s.base);
  const mut = translate(transcribe(mutated));
  const what = kind === 'sub' ? `Cặp nucleotide số ${pos} được thay, mạch gốc nhận ${s.base}` : kind === 'ins' ? `Thêm một cặp ngay sau cặp số ${pos}, mạch gốc có thêm ${s.base}` : `Mất cặp nucleotide số ${pos}`;
  const verdict = classifyMutation(orig, mut, kind, mutated === clean);
  if (mutated === clean) return `Nucleotide thay vào ở cặp số ${pos} trùng với nucleotide cũ nên gene không đổi, chuỗi polypeptide giữ nguyên.`;
  if (!orig.length && !mut.length) return `${what}. mRNA vẫn không có mã mở đầu nên ribosome không dịch mã.`;
  const start = mrna.indexOf('AUG');
  const atStart = start >= 0 && (kind === 'ins' ? pos < start + 3 : pos <= start + 3);
  const diff = mut.findIndex((a, i) => a !== orig[i]);
  const effect = verdict.startsWith('đột biến im lặng') ? 'Chuỗi polypeptide vẫn y như cũ.'
    : !orig.length ? 'Đột biến tạo ra một mã mở đầu mới nên ribosome bắt đầu dịch mã được.'
    : !mut.length ? 'Mã mở đầu bị mất nên ribosome không dịch mã được, không có chuỗi polypeptide.'
    : atStart ? 'Mã mở đầu thay đổi nên ribosome bắt đầu đọc từ một chỗ khác, chuỗi polypeptide khác đi.'
    : kind !== 'sub' ? (diff < 0 && mut.length < orig.length ? 'Phần cuối không còn đủ bộ ba nên chuỗi polypeptide ngắn đi.'
      : `Khung đọc bị lệch, các bộ ba phía sau đọc sai${mut.length < orig.length && mut[mut.length - 1] === '*' ? ' và gặp mã kết thúc sớm, chuỗi ngắn đi' : mut.length > orig.length ? ', chuỗi dài thêm' : ', chuỗi polypeptide đổi khác'}.`)
    : stop && mut[mut.length - 1] !== '*' ? 'Mã kết thúc bị mất nên ribosome không dừng ở chỗ cũ.'
    : mut.length < orig.length || mut[diff] === '*' ? 'Một bộ ba thành mã kết thúc sớm nên chuỗi polypeptide bị cắt ngắn.'
    : `Chỉ một amino acid bị đổi thành ${AA_FULL[mut[diff]].replace(' (mã mở đầu)', '')}, phần còn lại giữ nguyên.`;
  return `${what}. ${effect}`;
};

const WHY: Record<string, Record<string, string>> = {
  ar: {
    c1: 'Bố mẹ đều mang một allele lặn ẩn, con nhận đủ hai allele lặn thì mắc.',
    c2: 'Bố chỉ cho allele lặn, còn mẹ cho allele trội hoặc lặn ngang nhau.',
    c3: 'Con nào cũng nhận một allele trội từ mẹ nên chỉ mang gene bệnh mà không mắc.',
    c4: 'Bố mẹ chỉ có allele lặn để truyền cho con.',
  },
  ad: {
    c1: 'Chỉ cần một allele trội là mắc, con thoát bệnh khi nhận allele lặn từ cả bố lẫn mẹ.',
    c2: 'Mẹ truyền allele trội gây bệnh hoặc allele lặn ngang nhau, bố chỉ truyền allele lặn.',
    c3: 'Mẹ chỉ có allele trội gây bệnh nên con nào cũng nhận được.',
    c4: 'Bố mẹ không có allele trội gây bệnh để truyền cho con.',
  },
  xr: {
    c1: 'Con trai lấy nhiễm sắc thể X từ mẹ, con gái luôn nhận thêm X lành từ bố.',
    c2: 'Mẹ truyền X bệnh hoặc X lành ngang nhau, bố mắc truyền X bệnh cho con gái.',
    c3: 'Con trai nhận X lành từ mẹ, con gái nhận X bệnh từ bố nhưng chỉ mang gene.',
    c4: 'Con trai chỉ có một X lấy từ mẹ, con gái có thêm X lành từ bố nên chỉ mang gene.',
  },
};

const pedigree = (_p: P, _t: number, s: S) => {
  const r = offspring(s.mode, s.cross);
  const parents = r.father.affected ? (r.mother.affected ? 'Bố mẹ đều mắc bệnh' : 'Bố mắc bệnh, mẹ không mắc') : r.mother.affected ? 'Mẹ mắc bệnh, bố không mắc' : 'Bố mẹ đều không mắc bệnh';
  const share = (x: number) => (x === 0 ? 'không mắc' : x === 1 ? 'chắc chắn mắc' : x > 0.5 ? 'dễ mắc' : 'có thể mắc');
  const kids = r.son === r.daughter ? `Con trai và con gái đều ${share(r.son)}` : `Con trai ${share(r.son)}; con gái ${share(r.daughter)}`;
  return `${parents}. ${kids}. ${(WHY[s.mode] ?? WHY.xr)[s.cross] ?? ''}`;
};

const evolution = (p: P) => {
  const ends = [3, 4, 5, 6, 7].map((sd) => driftPath(p.N, p.p0, p.s, p.m, 100, sd).slice(-1)[0]);
  const fixed = ends.filter((v) => v === 0 || v === 1).length;
  const noise = p.N <= 50 ? 'Quần thể nhỏ nên tần số nhảy mạnh' : p.N <= 250 ? 'Quần thể cỡ vừa nên tần số dao động vừa phải' : 'Quần thể lớn nên tần số chỉ dao động nhẹ';
  const from = p.p0 < 0.35 ? 'còn hiếm' : p.p0 > 0.65 ? 'rất phổ biến' : 'ở mức lưng chừng';
  const d = expectedPath(p.p0, p.s, p.m, 100).slice(-1)[0] - p.p0;
  const forces = [p.s !== 0 && `chọn lọc ${Math.abs(p.s) >= 0.1 ? 'mạnh' : 'yếu'} ${p.s > 0 ? 'ủng hộ' : 'chống lại'} A`, p.m > 0 && `di nhập ${p.m >= 0.05 ? 'mạnh' : 'ít'} kéo về mức một nửa`].filter(Boolean).join(', ');
  const trend = !forces ? 'Không chọn lọc, không di nhập nên chỉ có may rủi.' : `Do ${forces}, xu hướng chung ${d > 0.05 ? 'tăng' : d < -0.05 ? 'giảm' : 'gần như đi ngang'}.`;
  const end = !fixed ? 'Cuối cùng cả 5 quần thể vẫn còn hai allele.'
    : p.m > 0 ? `Cuối cùng có ${fixed} quần thể tạm thời chỉ còn một allele.`
    : `Cuối cùng ${fixed} trong 5 quần thể đã cố định, ${ends.includes(1) ? (ends.includes(0) ? 'nơi toàn A, nơi mất A' : 'đều toàn A') : 'đều mất A'}.`;
  return `${noise}, allele A lúc đầu ${from}. ${trend} ${end}`;
};

export const SINH_TELLS: Record<string, (p: P, t: number, s: S) => string> = {
  BIO_POPULATION_ECOLOGY: (p, _t, s) => {
    if (s.mode === 'pyr') {
      return s.kind === 'expand' ? 'Tháp có đáy rất rộng và đỉnh hẹp: nhóm trước sinh sản đông nhất. Nhiều cá thể sắp bước vào tuổi sinh sản nên quần thể tăng nhanh.'
        : s.kind === 'stable' ? 'Tầng đáy rộng bằng tầng giữa, tầng đỉnh hẹp hơn một chút. Lớp trẻ vừa đủ thay lớp đang sinh sản nên quần thể giữ ổn định.'
        : 'Tháp có đáy hẹp và đỉnh rộng: cá thể già đông, lớp trẻ ít. Không đủ cá thể thay thế nên quần thể suy giảm.';
    }
    const f = p.M / p.N;
    const marked = f > 0.8 ? 'gần như con nào cũng có dấu' : f >= 0.4 ? 'khoảng một nửa số cá có dấu' : f >= 0.15 ? 'một phần nhỏ số cá có dấu' : 'cá có dấu rất thưa';
    const m = Math.round((p.n * p.M) / p.N);
    const pond = p.N <= 250 ? 'Ao ít cá' : p.N >= 700 ? 'Ao rất đông cá' : 'Ao khá đông cá';
    const haul = p.n <= 30 ? 'mẻ nhỏ' : p.n >= 70 ? 'mẻ lớn' : 'mẻ vừa';
    return `${pond}, ${marked}. Lần hai bắt một ${haul}, ${m === 0 ? 'dự kiến không gặp con có dấu nên không ước lượng được tổng số' : m < 5 ? 'dự kiến chỉ gặp vài con có dấu nên ước lượng tổng số dễ lệch nhiều' : 'tỉ lệ con có dấu trong mẻ cho phép suy ra tổng số'}.`;
  },
  BIO_SCALE_CELL_TYPES: (p, _t, s) => {
    if (s.mode !== 'sv') return 'Bên trái là tế bào nhân sơ nhỏ, có roi, vùng nhân không màng và plasmid. Bên phải là tế bào nhân thực lớn hơn nhiều, có nhân bọc màng và các bào quan.';
    const size = p.L <= 2 ? 'rất nhỏ, mỗi phần thể tích có rất nhiều bề mặt nên trao đổi chất nhanh' : p.L < 8 ? 'cỡ vừa, bề mặt cho mỗi phần thể tích ở mức trung bình' : 'lớn, mỗi phần thể tích có ít bề mặt nên trao đổi chất khó khăn';
    return `Hai khối lập phương, khối sau có cạnh gấp đôi khối trước. Khối trước ${size}; khối sau chỉ còn một nửa tỉ lệ diện tích trên thể tích.`;
  },
  BIO_BIOMOLECULES: (p, _t, s) => {
    if (s.m === 'water') return 'Các phân tử nước phân cực hút nhau: đầu hydrogen của phân tử này chĩa vào oxygen của phân tử kia, tạo liên kết hydrogen.';
    if (s.m === 'lipid') return 'Phospholipid xếp thành hai lớp. Đầu ưa nước quay ra hai phía tiếp xúc với nước, đuôi kị nước chụm vào giữa để tránh nước.';
    if (s.m === 'nucleic') return 'Hai mạch nucleic acid nối nhau bằng các cặp bổ sung. Cặp A với T có 2 liên kết hydrogen, cặp G với C có 3 nên bền hơn.';
    return ['',
      'Protein bậc 1: các amino acid nối nhau thành một chuỗi thẳng bằng liên kết peptide.',
      'Protein bậc 2: chuỗi amino acid xoắn đều như lò xo, gọi là xoắn alpha, được giữ bằng liên kết hydrogen. Kiểu còn lại là gấp nếp beta.',
      'Protein bậc 3: một chuỗi cuộn gấp thành khối ba chiều đặc trưng. Hình dạng này quyết định chức năng, mất hình dạng là mất chức năng.',
      'Protein bậc 4: 4 chuỗi polypeptide, 2 alpha và 2 beta, ghép lại thành một phân tử lớn như hemoglobin.',
    ][Math.round(p.lvl)];
  },
  BIO_MEMBRANE_TRANSPORT: membrane,
  BIO_PLANT_TROPISM: (p, t, s) => {
    if (s.mode === 'grav') {
      if (t < 0.5) return 'Cây non đặt nằm ngang, ngọn và rễ còn thẳng. Trọng lực làm auxin dồn xuống mặt dưới của cả thân và rễ.';
      return `Ngọn ${t < 4 ? 'đang cong dần lên, rễ đang cong dần xuống' : 'đã cong hẳn lên, rễ đã cong hẳn xuống'}. Auxin dồn ở mặt dưới làm mặt dưới của thân dài nhanh, còn ở rễ lại kìm hãm mặt dưới.`;
    }
    if (p.tip !== 1) return 'Cây non đã bị cắt đỉnh ngọn nên không còn nguồn auxin. Dù được chiếu sáng, thân vẫn đứng thẳng.';
    if (p.ang === 0) return 'Ánh sáng chiếu từ ngay trên đỉnh nên auxin chia đều hai bên thân. Hai bên dài như nhau, cây mọc thẳng.';
    const side = p.ang > 0 ? 'phải' : 'trái';
    const dark = p.ang > 0 ? 'trái' : 'phải';
    const a = Math.abs(p.ang);
    if (t < 0.5) return `Ánh sáng chiếu từ bên ${side}, thân còn thẳng. Auxin đang dồn sang bên ${dark} là phía tối.`;
    const amount = a <= 20 ? 'nhẹ' : a <= 50 ? 'vừa phải' : 'mạnh';
    return `Thân ${t < 4 ? `đang cong dần sang ${side}, hướng tới mức cong ${amount}` : `đã cong ${amount} sang ${side}`} về phía sáng. Auxin dồn ở phía tối bên ${dark} làm phía đó dài nhanh hơn.`;
  },
  BIO_TRANSCRIPTION_TRANSLATION: transcription,
  BIO_CHROMOSOME: (_p, _t, s) => ({
    del: 'Đoạn C bị đứt khỏi nhiễm sắc thể nên nhiễm sắc thể ngắn đi và mất gene, thường gây hại.',
    dup: 'Đoạn gồm B và C xuất hiện hai lần liền nhau nên nhiễm sắc thể dài thêm, số bản sao gene tăng.',
    inv: 'Đoạn từ C đến E đứt ra, quay ngược rồi gắn lại. Số gene giữ nguyên, chỉ trật tự thay đổi.',
    trans: '2 nhiễm sắc thể không tương đồng đổi đoạn cuối cho nhau, nên một số gene chuyển sang nhóm liên kết mới.',
    tri: 'Cặp nhiễm sắc thể ngắn nhất có 3 chiếc thay vì 2, tế bào có 7 chiếc. Đây là thể ba, do một cặp không phân li.',
    mono: 'Cặp nhiễm sắc thể ngắn nhất chỉ còn 1 chiếc, tế bào có 5 chiếc. Đây là thể một, do một cặp không phân li.',
    tri3: 'Cả 3 loại nhiễm sắc thể đều có 3 chiếc, tổng 9 chiếc. Đây là tam bội, khó chia đều khi giảm phân nên thường bất thụ.',
    tetra: 'Cả 3 loại nhiễm sắc thể đều có 4 chiếc, tổng 12 chiếc. Đây là tứ bội, tế bào và cơ quan sinh dưỡng thường lớn hơn.',
  }[s.k] ?? ''),
  BIO_PEDIGREE: pedigree,
  BIO_POPULATION_EVOLUTION: evolution,
  BIO_FOOD_WEB_ENERGY: (p) => {
    const base = p.e0 <= 5000 ? 'ít' : p.e0 >= 50000 ? 'rất nhiều' : 'khá nhiều';
    const keep = p.eff <= 8 ? 'chưa tới một phần mười' : p.eff <= 12 ? 'khoảng một phần mười' : p.eff <= 16 ? 'khoảng một phần bảy' : 'khoảng một phần năm';
    return `Sinh vật sản xuất ở đáy tháp có ${base} năng lượng, mỗi bậc trên chỉ giữ ${keep} của bậc dưới vì hô hấp và tỏa nhiệt.${p.ddt === 1 ? ' DDT khó phân hủy nên đậm đặc gấp 10 lần sau mỗi bậc, cao nhất ở đỉnh.' : ' Bậc trên cùng còn lại rất ít.'}`;
  },
};
