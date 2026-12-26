import {ft, t, V} from './dsl';
import type {Theory} from './types';

/**
 * Công thức cho ba họ chỉ có dữ liệu cố định: ANATOMY_FLOW (bộ phận), PROCESS_STEPS (vật + bước), TABLE_LAB (ô).
 * Đối tượng làm nổi là mã bộ phận/vật/ô; PROCESS_STEPS thêm `step` để nhảy tới bước có hình đó.
 * Mô hình không có công thức định lượng thật (xem HANDOFF) không có mặt ở đây.
 */
export interface FlowMark {ids: string[]; step?: number}
export const ENGINE18_THEORIES: Record<string, Theory<FlowMark[]>> = {};
const m = (ids: string[], step?: number) => () => [{ids, step}];
const v = (n: number | string, unit?: string, sub?: string) => () => V(n, unit, sub);

// ================================================================ ANATOMY_FLOW
ENGINE18_THEORIES.BIO_NEPHRON = {
  intro: 'Thận lọc máu ở cầu thận rồi tái hấp thu gần hết; hai phép tính cho thấy quy mô đó.',
  lines: [
    {title: 'Áp suất lọc hiệu dụng', tex: `${t('Pn', 'P_{lọc}')} = P_{mao\\ mạch\\ cầu\\ thận} - P_{nang} - \\pi_{keo}`},
    {title: 'Tốc độ lọc cầu thận', tex: `${t('gfr', 'GFR')} = K_f\\cdot P_{lọc}`},
    {title: 'Tỉ lệ tái hấp thu nước', tex: `${t('rea', 'H')} = \\dfrac{V_{lọc} - V_{nước\\ tiểu}}{V_{lọc}}\\times 100\\%`},
  ],
  terms: {
    Pn: ft('Áp suất lọc hiệu dụng', 'Áp suất máu đẩy nước và chất tan nhỏ qua màng lọc, trừ đi áp suất nang Bowman và áp suất keo của protein huyết tương giữ nước lại. Giá trị điển hình khoảng 60 − 18 − 32 = 10 mmHg.', ['glo'], v(10, 'mmHg', '60 - 18 - 32')),
    gfr: ft('Tốc độ lọc cầu thận', 'Lượng dịch lọc tạo ra mỗi phút ở cả hai thận, tỉ lệ thuận với áp suất lọc và hệ số lọc K_f của màng. Người trưởng thành khỏe mạnh khoảng 125 mL/phút.', ['glo', 'cap'], v(125, 'mL/phút')),
    rea: ft('Tỉ lệ tái hấp thu', 'Mỗi ngày thận lọc khoảng 180 L dịch nhưng chỉ thải khoảng 1,5 L nước tiểu, nên hơn 99 % nước được ống thận và ống góp hấp thu trở lại vào máu.', ['tub'], v('≈ 99', '%', '(180 - 1,5)/180')),
  },
  marks: {glo: m(['glomerulus', 'capsule']), cap: m(['arteriole', 'capillary']), tub: m(['tubule', 'collecting'])},
};

ENGINE18_THEORIES.BIO_HEART_CIRCULATION = {
  intro: 'Lưu lượng tim và huyết áp trung bình là hai phép tính cơ bản của vòng tuần hoàn.',
  lines: [
    {title: 'Cung lượng tim', tex: `${t('co', 'CO')} = ${t('hr', 'f_{tim}')}\\times ${t('sv', 'SV')}`},
    {title: 'Hai vòng tuần hoàn nối tiếp', tex: `${t('eq', 'CO_{phổi}')} = CO_{cơ\\ thể}`},
    {title: 'Huyết áp động mạch trung bình', tex: `${t('map', 'MAP')} \\approx P_{tr} + \\dfrac{P_{tt} - P_{tr}}{3}`},
  ],
  terms: {
    co: ft('Cung lượng tim', 'Thể tích máu một tâm thất bơm ra trong một phút. Ví dụ 70 lần/phút × 70 mL = 4 900 mL, tức khoảng 5 L/phút lúc nghỉ.', ['lv'], v('≈ 4,9', 'L/phút', '70 × 70 mL')),
    hr: ft('Nhịp tim', 'Số lần tim co bóp mỗi phút; tăng khi vận động nên cung lượng tim tăng theo nếu thể tích tâm thu không giảm.', ['lv'], v(70, 'lần/phút')),
    sv: ft('Thể tích tâm thu', 'Lượng máu một tâm thất tống ra sau mỗi lần co, khoảng 70 mL ở người lớn nghỉ ngơi.', ['lv'], v(70, 'mL')),
    eq: ft('Hai vòng bằng nhau', 'Hai tâm thất nối tiếp nhau trong một vòng kín nên trong một phút máu qua phổi bằng máu qua các cơ quan; nếu lệch nhau máu sẽ ứ lại ở một bên.', ['pul', 'sys']),
    map: ft('Huyết áp trung bình', 'Tâm trương kéo dài hơn tâm thu nên giá trị trung bình gần huyết áp tâm trương hơn. Ví dụ 120/80 mmHg cho 80 + 40/3 ≈ 93 mmHg.', ['aor'], v('≈ 93', 'mmHg', '120/80')),
  },
  marks: {lv: m(['lv']), pul: m(['rv', 'pa', 'lung', 'pv']), sys: m(['lv', 'aorta', 'body', 'vc']), aor: m(['aorta'])},
};

ENGINE18_THEORIES.BIO_RESPIRATORY_SYSTEM = {
  intro: 'Thông khí phổi được tính từ nhịp thở và thể tích khí lưu thông; chỉ phần đến phế nang mới trao đổi khí.',
  lines: [
    {title: 'Thông khí phút', tex: `${t('ve', 'V_E')} = f\\times V_T`},
    {title: 'Thông khí phế nang', tex: `${t('va', 'V_A')} = f\\,(V_T - ${t('vd', 'V_D')})`},
  ],
  terms: {
    ve: ft('Thông khí phút', 'Thể tích khí đi vào phổi mỗi phút bằng nhịp thở nhân với thể tích khí lưu thông mỗi nhịp. Ví dụ 12 × 0,5 L = 6 L/phút.', ['lung'], v(6, 'L/phút', '12 × 0,5')),
    va: ft('Thông khí phế nang', 'Chỉ khí tới phế nang mới trao đổi O₂ và CO₂, nên phải trừ khí ở khoảng chết. Ví dụ 12 × (0,5 − 0,15) = 4,2 L/phút.', ['alv'], v(4.2, 'L/phút', '12 × 0,35')),
    vd: ft('Khoảng chết giải phẫu', 'Khí nằm trong mũi, khí quản và phế quản (khoảng 150 mL) không tiếp xúc phế nang nên không trao đổi khí; thở nông làm tỉ lệ này tăng.', ['dead'], v(150, 'mL')),
  },
  marks: {lung: m(['lungs', 'diaphragm']), alv: m(['alveoli']), dead: m(['nose', 'trachea', 'bronchi'])},
};

ENGINE18_THEORIES.BIO_SENSE_ORGANS = {
  intro: 'Mắt là một hệ thấu kính hội tụ cho ảnh thật, ngược chiều lên võng mạc.',
  lines: [
    {title: 'Công thức thấu kính', tex: `\\dfrac{1}{f} = \\dfrac{1}{${t('d', 'd')}} + \\dfrac{1}{${t('dp', "d'")}}`},
    {title: 'Độ tụ', tex: `${t('D', 'D')} = \\dfrac{1}{f}\\ \\ (f\\ \\text{tính bằng m})`},
  ],
  terms: {
    d: ft('Khoảng cách vật', 'Khoảng cách từ vật đến thể thủy tinh. Vật càng gần, mắt phải điều tiết (tăng độ tụ) để ảnh vẫn rơi đúng trên võng mạc.', ['lens']),
    dp: ft('Khoảng cách ảnh', 'Khoảng cách từ thể thủy tinh đến võng mạc, gần như cố định khoảng 17 mm; muốn nhìn rõ thì ảnh phải nằm đúng ở võng mạc (điểm vàng).', ['ret'], v(17, 'mm')),
    D: ft('Độ tụ của mắt', 'Giác mạc cho khoảng 43 điôp, thể thủy tinh thêm khoảng 15–20 điôp, tổng cỡ 60 điôp (tiêu cự khoảng 17 mm). Cơ vòng làm thể thủy tinh phồng lên để tăng độ tụ khi nhìn gần.', ['cor', 'lens'], v('≈ 60', 'điôp')),
  },
  marks: {lens: m(['lens']), ret: m(['retina', 'fovea']), cor: m(['cornea'])},
};

ENGINE18_THEORIES.BIO_EAR_HEARING = {
  intro: 'Tai khuếch đại áp suất âm bằng diện tích màng nhĩ và đòn bẩy xương con trước khi vào ốc tai.',
  lines: [
    {title: 'Mức cường độ âm', tex: `${t('L', 'L')} = 10\\lg\\dfrac{I}{I_0},\\quad I_0 = 10^{-12}\\ \\text{W/m}^2`},
    {title: 'Khuếch đại áp suất ở tai giữa', tex: `\\dfrac{p_{cửa\\ sổ\\ bầu\\ dục}}{p_{màng\\ nhĩ}} \\approx ${t('ar', '\\dfrac{A_{màng\\ nhĩ}}{A_{cửa\\ sổ}}')}\\times ${t('lev', 'k_{đòn\\ bẩy}')}`},
    {title: 'Dải tần nghe được', tex: `${t('f', 'f')}\\approx 20\\ \\text{Hz} \\ldots 20\\,000\\ \\text{Hz}`},
  ],
  terms: {
    L: ft('Mức cường độ âm', 'Đo bằng đêxiben, theo thang lôgarit: cường độ tăng 10 lần thì mức tăng thêm 10 dB. Ngưỡng nghe 0 dB, tiếng nói thường khoảng 60 dB, ngưỡng đau khoảng 120 dB.', ['out'], v('0 → 120', 'dB')),
    ar: ft('Tỉ số diện tích', 'Màng nhĩ rộng khoảng 17 lần cửa sổ bầu dục nên cùng một lực tạo áp suất lớn hơn nhiều lần ở cửa sổ bầu dục.', ['drum'], v(17, 'lần')),
    lev: ft('Hệ số đòn bẩy xương con', 'Chuỗi xương búa, đe, bàn đạp hoạt động như đòn bẩy tăng lực khoảng 1,3 lần. Nhân với tỉ số diện tích cho tổng khuếch đại cỡ 22 lần, giúp bù lại phần âm bị phản xạ khi truyền từ không khí vào dịch ốc tai.', ['oss'], v(1.3)),
    f: ft('Tần số nghe được', 'Ốc tai phân tích tần số theo vị trí: đáy ốc tai nhận âm cao, đỉnh nhận âm trầm. Người trẻ nghe được từ khoảng 20 Hz đến 20 kHz.', ['coch'], v('20 – 20 000', 'Hz')),
  },
  marks: {out: m(['pinna', 'canal']), drum: m(['drum']), oss: m(['ossicles']), coch: m(['cochlea'])},
};

ENGINE18_THEORIES.BIO_WATER_TRANSPORT_PLANT = {
  intro: 'Nước đi từ nơi có thế nước cao sang nơi thế nước thấp, từ đất qua rễ, thân, lá ra không khí.',
  lines: [
    {title: 'Thế nước', tex: `${t('psi', '\\Psi')} = ${t('ps', '\\Psi_s')} + \\Psi_p`},
    {title: 'Thế thẩm thấu', tex: `\\Psi_s = -\\,i\\,C\\,R\\,T`},
    {title: 'Chiều dòng nước', tex: `${t('dir', '\\Psi_{đất}>\\Psi_{rễ}>\\Psi_{thân}>\\Psi_{lá}>\\Psi_{không\\ khí}')}`},
  ],
  terms: {
    psi: ft('Thế nước', 'Thế nước là thước đo khuynh hướng di chuyển của nước: bằng tổng thế chất tan (âm) và thế áp suất. Nước luôn chảy từ thế nước cao sang thấp.', ['hair']),
    ps: ft('Thế chất tan', 'Chất tan làm giảm thế nước nên Ψs luôn ≤ 0; dịch tế bào lông hút nhiều chất tan hơn đất nên thế nước thấp hơn và nước đi vào rễ.', ['hair', 'soil']),
    dir: ft('Chiều dòng nước', 'Thế nước giảm dần dọc đường đi, nhờ đó nước được kéo qua mạch gỗ lên lá và thoát ra khí khổng; lực hút của thoát hơi nước là động lực chính của dòng này.', ['path']),
  },
  marks: {hair: m(['hair']), soil: m(['soil', 'hair']), path: m(['soil', 'hair', 'xylem', 'leaf', 'stomata'])},
};

ENGINE18_THEORIES.BIO_FLOWER_STRUCTURE = {
  intro: 'Thụ tinh kép ở thực vật hạt kín: hai tinh tử cùng tham gia, tạo hai cấu trúc khác nhau.',
  lines: [
    {title: 'Tạo hợp tử', tex: `n_{tinh\\ tử} + n_{trứng} \\to ${t('zy', '2n')}_{hợp\\ tử}`},
    {title: 'Tạo nội nhũ', tex: `n_{tinh\\ tử} + (n + n)_{nhân\\ cực} \\to ${t('en', '3n')}_{nội\\ nhũ}`},
  ],
  terms: {
    zy: ft('Hợp tử 2n', 'Một tinh tử (n) hợp với tế bào trứng (n) cho hợp tử lưỡng bội 2n, về sau phát triển thành phôi của hạt.', ['ov']),
    en: ft('Nội nhũ 3n', 'Tinh tử còn lại hợp với hai nhân cực (mỗi nhân n) của tế bào ở giữa túi phôi, cho tế bào tam bội 3n; từ đó thành mô dự trữ dinh dưỡng nuôi phôi.', ['ov']),
  },
  marks: {ov: m(['ovule', 'ovary'])},
};

ENGINE18_THEORIES.CHEM_METALLURGY = {
  intro: 'Mỗi vùng của lò cao có một phản ứng chính; chạm phương trình để thấy vùng đó.',
  lines: [
    {title: 'Vùng 200–700 °C', tex: `${t('z1', '3Fe_2O_3 + CO \\to 2Fe_3O_4 + CO_2')}`},
    {title: 'Vùng 700–1000 °C', tex: `${t('z2', 'Fe_3O_4 + CO \\to 3FeO + CO_2')}`},
    {title: 'Vùng 1000–1500 °C', tex: `${t('z3', 'FeO + CO \\to Fe + CO_2')}`},
    {title: 'Vùng cháy', tex: `${t('c', 'C + O_2 \\to CO_2')},\\quad CO_2 + C \\to 2CO`},
    {title: 'Tổng quát', tex: `${t('all', 'Fe_2O_3 + 3CO \\to 2Fe + 3CO_2')}`},
  ],
  terms: {
    z1: ft('Khử iron oxide bậc cao', 'Ở phần trên của lò, CO khử Fe₂O₃ thành Fe₃O₄. Tất cả các giai đoạn khử đều dùng CO làm chất khử.', ['z1']),
    z2: ft('Khử Fe₃O₄ thành FeO', 'Cùng lúc ở vùng này đá vôi bị nhiệt phân thành CaO và CO₂; CaO sẽ kết hợp với SiO₂ tạo xỉ.', ['z2']),
    z3: ft('Khử FeO thành sắt', 'Giai đoạn cuối: FeO bị CO khử thành sắt kim loại, đồng thời CaO tạo xỉ CaSiO₃ nổi trên gang lỏng.', ['z3']),
    c: ft('Vùng cháy', 'Than cốc cháy tỏa nhiệt làm nóng lò; CO₂ sinh ra gặp than nóng đỏ thành CO, chính là chất khử cho các vùng phía trên.', ['comb']),
    all: ft('Phương trình tổng quát', 'Cộng các giai đoạn khử ta được Fe₂O₃ + 3CO → 2Fe + 3CO₂. Tỉ lệ khối lượng: 160 g Fe₂O₃ cho 112 g sắt, tức sắt chiếm 70 % khối lượng quặng hematite tinh khiết.', ['z1', 'z2', 'z3'], v(70, '%', '112/160')),
  },
  marks: {z1: m(['zone1']), z2: m(['zone2']), z3: m(['zone3', 'hearth']), comb: m(['combustion'])},
};

// ================================================================ PROCESS_STEPS
const NST = ['c1a', 'c1b', 'c2a', 'c2b'];
ENGINE18_THEORIES.BIO_MITOSIS = {
  intro: 'Ví dụ tế bào mẹ có 2n = 4; các con số dưới đây lấy từ chính hình.',
  lines: [
    {title: 'Số chromatid ở kì giữa', tex: `${t('chr', '4n')} = 2\\times 2n = 8\\ \\text{chromatid}\\ (2n=4)`},
    {title: 'Số NST đơn ở kì sau', tex: `${t('ana', '4n')}\\ \\text{NST đơn}\\to 2\\ \\text{nhóm}\\ 2n`},
    {title: 'Kết quả', tex: `1\\ \\text{tế bào}\\ (2n) \\to ${t('two', '2')}\\ \\text{tế bào}\\ (2n)`},
    {title: 'Sau k lần nguyên phân', tex: `N = ${t('pow', '2^{k}')}`},
  ],
  terms: {
    chr: ft('Chromatid ở kì giữa', 'Sau khi nhân đôi mỗi NST gồm 2 chromatid chị em dính nhau ở tâm động. Tế bào 2n = 4 có 4 NST kép, tức 8 chromatid, xếp thành một hàng ở mặt phẳng xích đạo.', ['mid'], v(8, 'chromatid')),
    ana: ft('NST đơn ở kì sau', 'Tâm động tách đôi, mỗi chromatid thành một NST đơn nên số NST tạm thời gấp đôi: 8 NST đơn, rồi chia đều về hai cực, mỗi cực 4 (= 2n).', ['ana'], v(8, 'NST đơn')),
    two: ft('Hai tế bào con', 'Hai tế bào con có bộ NST giống hệt tế bào mẹ (2n = 4) vì mỗi chromatid chị em đi về một cực.', ['end'], v(2, 'tế bào')),
    pow: ft('Số tế bào sau k lần', 'Mỗi lần nguyên phân số tế bào nhân đôi nên sau k lần có 2^k tế bào: 3 lần cho 8 tế bào, 10 lần cho 1 024 tế bào.', ['end'], v(8, 'tế bào', 'k = 3')),
  },
  marks: {mid: m(NST, 3), ana: m(NST, 4), end: m(['cellL', 'cellR'], 5)},
};

ENGINE18_THEORIES.BIO_MEIOSIS = {
  intro: 'Giảm phân hai lần liên tiếp chỉ một lần nhân đôi NST, nên số NST giảm một nửa.',
  lines: [
    {title: 'Kết quả', tex: `1\\ \\text{tế bào}\\ ${t('mo', '2n')} \\to ${t('ga', '4')}\\ \\text{giao tử}\\ ${t('hap', 'n')}`},
    {title: 'Số loại giao tử (không trao đổi chéo)', tex: `${t('kin', '2^{n}')}`},
  ],
  terms: {
    mo: ft('Tế bào mẹ 2n', 'Tế bào lưỡng bội có 2n NST (n cặp tương đồng); các NST nhân đôi một lần ở kì trung gian.', ['mo'], v('2n = 4')),
    ga: ft('Bốn giao tử', 'Hai lần phân bào liên tiếp (giảm phân I rồi II) chỉ sau một lần nhân đôi NST, cho 4 tế bào con.', ['ga'], v(4, 'giao tử')),
    hap: ft('Bộ NST đơn bội n', 'Giảm phân I phân li các NST kép của từng cặp tương đồng về hai cực nên mỗi tế bào con chỉ còn n NST; thụ tinh sẽ khôi phục lại 2n.', ['ga']),
    kin: ft('Số loại giao tử', 'Mỗi cặp tương đồng phân li độc lập, mỗi cặp cho 2 khả năng nên có 2ⁿ tổ hợp; với n = 2 là 4 loại, chưa kể trao đổi chéo làm tăng thêm.', ['chi'], v(4, 'loại', '2² (n = 2)')),
  },
  marks: {mo: m(['ra', 'rb', 'ba', 'bb'], 0), ga: m(['g0', 'g1', 'g2', 'g3'], 5), chi: m(['lab-chiasma'], 2)},
};

ENGINE18_THEORIES.BIO_DNA_FORK = {
  intro: 'Sao chép DNA theo nguyên tắc bổ sung và bán bảo toàn.',
  lines: [
    {title: 'Hướng tổng hợp', tex: `${t('dir', "5'\\to 3'")}\\ \\text{chỉ thêm nucleotide vào đầu 3'}`},
    {title: 'Sau k lần sao chép từ 1 DNA', tex: `${t('n', '2^{k}')}\\ \\text{DNA},\\ \\text{trong đó}\\ ${t('old', '2')}\\ \\text{DNA còn mạch gốc}`},
  ],
  terms: {
    dir: ft('Chiều 5′ → 3′', 'DNA polymerase chỉ nối nucleotide vào đầu 3′ nên một mạch tổng hợp liên tục theo chiều mở chạc, mạch kia phải tổng hợp gián đoạn thành các đoạn Okazaki rồi ligase nối lại.', ['lead', 'lag']),
    n: ft('Số phân tử DNA', 'Mỗi lần sao chép số phân tử DNA gấp đôi: sau 3 lần từ 1 DNA mẹ có 8 phân tử.', ['res'], v(8, 'DNA', 'k = 3')),
    old: ft('Hai DNA còn mạch gốc', 'Sao chép bán bảo toàn: mỗi DNA con giữ một mạch mẹ và một mạch mới, nên dù sao chép bao nhiêu lần luôn chỉ có đúng 2 DNA chứa mạch gốc ban đầu.', ['res'], v(2, 'DNA')),
  },
  marks: {lead: m(['n1a', 'pol1'], 3), lag: m(['o1', 'o2', 'o3'], 4), res: m(['res1', 'res2'], 6)},
};

ENGINE18_THEORIES.BIO_METABOLISM_PATHWAYS = {
  intro: 'Đường phân thu ròng 2 ATP và sinh NADH; lên men chỉ để oxi hóa NADH trở lại NAD⁺.',
  lines: [
    {title: 'Đường phân', tex: `C_6H_{12}O_6 + 2NAD^+ + ${t('atp', '2ADP + 2P_i')} \\to ${t('pyr', '2\\ pyruvate')} + ${t('nadh', '2NADH')} + 2ATP`},
    {title: 'Lên men lactic', tex: `${t('lac', 'pyruvate + NADH \\to lactate + NAD^+')}`},
    {title: 'Lên men rượu', tex: `${t('eth', 'pyruvate \\to CO_2 + ethanal;\\ ethanal + NADH \\to ethanol + NAD^+')}`},
  ],
  terms: {
    atp: ft('Thu ròng 2 ATP', 'Đường phân dùng 2 ATP ở giai đoạn đầu rồi tạo 4 ATP ở giai đoạn sau, nên lãi ròng 2 ATP cho mỗi glucose.', ['atp'], v(2, 'ATP', '4 - 2')),
    pyr: ft('Hai pyruvate', 'Glucose 6 carbon tách thành 2 phân tử pyruvate 3 carbon.', ['pyr']),
    nadh: ft('Hai NADH', 'NAD⁺ nhận electron thành NADH; NAD⁺ có hạn nên phải được tái tạo thì đường phân mới tiếp tục.', ['nadh']),
    lac: ft('Lên men lactic', 'Pyruvate nhận electron từ NADH thành lactate, trả lại NAD⁺ để đường phân chạy tiếp khi thiếu O₂ (ví dụ cơ khi vận động mạnh).', ['lac']),
    eth: ft('Lên men rượu', 'Ở nấm men: pyruvate mất CO₂ thành ethanal, ethanal nhận electron từ NADH thành ethanol và trả NAD⁺; sinh khí CO₂ nên bột nở.', ['eth']),
  },
  marks: {atp: m(['atp-in', 'atp', 'atp-out', 'net'], 1), pyr: m(['pyr1', 'pyr2'], 1), nadh: m(['nadh'], 1), lac: m(['lac'], 3), eth: m(['eth'], 4)},
};

ENGINE18_THEORIES.BIO_REFLEX_ARC = {
  intro: 'Thời gian một phản xạ gồm thời gian dẫn truyền trên sợi thần kinh và trễ ở các synapse.',
  lines: [
    {title: 'Tốc độ dẫn truyền', tex: `${t('v', 'v')} = \\dfrac{s}{t}`},
    {title: 'Thời gian phản xạ', tex: `${t('tt', 'T')} = \\sum\\dfrac{s_i}{v_i} + ${t('syn', 'n')}\\,t_{synapse}`},
  ],
  terms: {
    v: ft('Tốc độ dẫn truyền', 'Sợi có bao myelin dẫn xung theo kiểu nhảy cóc giữa các eo Ranvier nhanh khoảng 50–120 m/s, sợi không bao myelin chỉ cỡ 0,5–2 m/s.', ['sen', 'mot'], v('0,5 – 120', 'm/s')),
    tt: ft('Thời gian phản xạ', 'Cộng thời gian xung đi trên nơ-ron cảm giác và vận động với thời gian trễ qua synapse; phản xạ càng ít synapse càng nhanh, nên phản xạ tủy (rút tay khỏi vật nóng) nhanh hơn phản xạ phải qua não.', ['arc']),
    syn: ft('Số synapse', 'Mỗi synapse hóa học làm trễ khoảng 0,5 ms do phải giải phóng chất dẫn truyền và nó khuếch tán qua khe; cung phản xạ đơn giản có 1–2 synapse.', ['sy'], v('0,5', 'ms/synapse')),
  },
  marks: {sen: m(['s'], 1), mot: m(['m'], 3), arc: m(['r', 's', 'c', 'm', 'e'], 4), sy: m(['syn'], 2)},
};

ENGINE18_THEORIES.BIO_SUCCESSION_CYCLES = {
  intro: 'Mỗi giai đoạn của chu trình nitrogen là một phản ứng hóa học do một nhóm vi sinh vật xúc tác.',
  lines: [
    {title: 'Cố định đạm', tex: `${t('fix', 'N_2 + 8H^+ + 8e^- + 16ATP \\to 2NH_3 + H_2 + 16ADP + 16P_i')}`},
    {title: 'Nitrate hóa', tex: `${t('nit', 'NH_4^+ + 1{,}5O_2 \\to NO_2^- + 2H^+ + H_2O')},\\ \\ NO_2^- + 0{,}5O_2 \\to NO_3^-`},
    {title: 'Phản nitrate hóa', tex: `${t('den', '2NO_3^- + 12H^+ + 10e^- \\to N_2 + 6H_2O')}`},
  ],
  terms: {
    fix: ft('Cố định đạm', 'Enzyme nitrogenase của vi khuẩn cố định đạm bẻ liên kết ba bền của N₂ để tạo NH₃; quá trình rất tốn năng lượng (16 ATP cho mỗi phân tử N₂) và chỉ diễn ra khi thiếu O₂.', ['fix']),
    nit: ft('Nitrate hóa', 'Hai nhóm vi khuẩn hiếu khí nối tiếp oxi hóa ammonium thành nitrite rồi thành nitrate, dạng đạm mà rễ cây hấp thụ dễ nhất.', ['nit', 'plant']),
    den: ft('Phản nitrate hóa', 'Trong đất ngập nước thiếu O₂, vi khuẩn dùng NO₃⁻ làm chất nhận electron và trả N₂ về khí quyển, khép kín chu trình.', ['den']),
  },
  marks: {fix: m(['fix'], 1), nit: m(['nit'], 2), plant: m(['plant'], 2), den: m(['den', 'dien'], 4)},
};

ENGINE18_THEORIES.CHEM_INDUSTRIAL_PROCESS = {
  intro: 'Sản xuất H₂SO₄ theo phương pháp tiếp xúc gồm đốt, oxi hóa SO₂ thành SO₃ (cân bằng) rồi hấp thụ.',
  lines: [
    {title: 'Đốt lưu huỳnh', tex: `${t('f1', 'S + O_2 \\to SO_2')}`},
    {title: 'Oxi hóa (cân bằng, xúc tác V₂O₅)', tex: `${t('f2', '2SO_2 + O_2 \\rightleftharpoons 2SO_3')},\\ \\ \\Delta H<0`},
    {title: 'Hấp thụ bằng H₂SO₄ 98 %', tex: `${t('f3', 'SO_3 + H_2SO_4 \\to H_2S_2O_7')}`},
    {title: 'Pha loãng oleum', tex: `${t('f4', 'H_2S_2O_7 + H_2O \\to 2H_2SO_4')}`},
  ],
  terms: {
    f1: ft('Đốt nguyên liệu', 'Lưu huỳnh (hoặc quặng pyrite) cháy trong không khí khô tạo SO₂; phản ứng tỏa nhiệt mạnh.', ['fur']),
    f2: ft('Cân bằng SO₂ ⇄ SO₃', 'Phản ứng thuận tỏa nhiệt và giảm số mol khí nên theo nguyên lí Le Chatelier nhiệt độ thấp, áp suất cao có lợi; thực tế chọn khoảng 450 °C, 1–2 atm cùng xúc tác V₂O₅ để đủ nhanh mà hiệu suất vẫn cao.', ['con']),
    f3: ft('Hấp thụ SO₃', 'Không dùng nước trực tiếp vì tạo sương mù acid rất khó thu; SO₃ được hấp thụ vào H₂SO₄ 98 % tạo oleum H₂S₂O₇.', ['abs']),
    f4: ft('Pha loãng oleum', 'Pha oleum với lượng nước vừa đủ để có acid thương phẩm H₂SO₄ nồng độ mong muốn.', ['dil']),
  },
  marks: {fur: m(['furnace'], 0), con: m(['conv'], 1), abs: m(['abs'], 2), dil: m(['dil'], 3)},
};

// ================================================================ TABLE_LAB
const CODON = ['U', 'C', 'A', 'G'].flatMap((a) => ['U', 'C', 'A', 'G'].flatMap((b) => ['U', 'C', 'A', 'G'].map((c) => a + b + c)));
ENGINE18_THEORIES.BIO_GENETIC_CODE_TABLE = {
  intro: 'Bốn loại nucleotide xếp thành bộ ba cho 64 codon mã hóa cho 20 amino acid và tín hiệu dừng.',
  lines: [
    {title: 'Số codon', tex: `4^{3} = ${t('all', '64')} = ${t('sense', '61')} + ${t('stop', '3')}`},
    {title: 'Codon mở đầu', tex: `${t('start', 'AUG')}\\to Met`},
  ],
  terms: {
    all: ft('Tổng số bộ ba', 'Ba vị trí, mỗi vị trí có 4 lựa chọn (U, C, A, G) nên có 4 × 4 × 4 = 64 bộ ba khác nhau.', ['all'], v(64)),
    sense: ft('Codon mã hóa', '61 codon mã hóa cho chỉ 20 amino acid nên mã di truyền có tính thoái hóa: nhiều codon cùng mã hóa một amino acid, thường khác nhau ở nucleotide thứ ba.', ['sense'], v(61)),
    stop: ft('Codon kết thúc', 'UAA, UAG và UGA không có tRNA tương ứng, báo hiệu dừng dịch mã.', ['stop'], v(3)),
    start: ft('Codon mở đầu', 'AUG vừa mã hóa methionine vừa là tín hiệu bắt đầu dịch mã, nên chuỗi polypeptide mới tạo thường mở đầu bằng Met.', ['start']),
  },
  marks: {all: m(CODON), sense: m(CODON.filter((c) => !['UAA', 'UAG', 'UGA'].includes(c))), stop: m(['UAA', 'UAG', 'UGA']), start: m(['AUG'])},
};

ENGINE18_THEORIES.PHYS_EM_SPECTRUM = {
  intro: 'Mọi sóng điện từ truyền trong chân không với cùng tốc độ c; bước sóng càng ngắn thì tần số và năng lượng photon càng lớn.',
  lines: [
    {title: 'Liên hệ bước sóng và tần số', tex: `c = ${t('lam', '\\lambda')}\\,${t('f', 'f')},\\quad c = 3\\times10^{8}\\ \\text{m/s}`},
    {title: 'Năng lượng photon', tex: `${t('E', 'E')} = hf = \\dfrac{hc}{\\lambda}\\ \\ \\Rightarrow\\ \\ E(\\text{eV})\\approx\\dfrac{1240}{\\lambda(\\text{nm})}`},
  ],
  terms: {
    lam: ft('Bước sóng', 'Sóng vô tuyến có bước sóng dài nhất (từ vài chục cm trở lên), tia gamma ngắn nhất (nhỏ hơn cỡ kích thước nguyên tử).', ['lo']),
    f: ft('Tần số', 'Với c không đổi, tần số tỉ lệ nghịch với bước sóng: ánh sáng nhìn thấy cỡ 4–8×10¹⁴ Hz, tia X cao hơn nhiều bậc.', ['vis']),
    E: ft('Năng lượng photon', 'Photon tia X và gamma đủ năng lượng để ion hóa nguyên tử nên nguy hiểm cho tế bào sống; photon vô tuyến thì quá yếu. Ánh sáng đỏ 700 nm có khoảng 1,8 eV, tím 400 nm khoảng 3,1 eV.', ['hi'], v('1240/λ', 'eV·nm')),
  },
  marks: {lo: m(['radio', 'gamma']), vis: m(['vis']), hi: m(['x', 'gamma'])},
};

ENGINE18_THEORIES.CHEM_ELECTROCHEM_SERIES = {
  intro: 'Thế điện cực chuẩn cho biết chiều phản ứng và sức điện động của pin. Ví dụ trên bảng: pin Zn–Cu.',
  lines: [
    {title: 'Sức điện động chuẩn', tex: `${t('E', 'E^\\circ_{pin}')} = E^\\circ_{cathode} - E^\\circ_{anode}`},
    {title: 'Ví dụ pin Zn–Cu', tex: `E^\\circ = ${t('cu', '+0{,}34')} - (${t('zn', '-0{,}76')}) = 1{,}10\\ \\text{V}`},
    {title: 'Công điện và hằng số cân bằng', tex: `${t('dg', '\\Delta G^\\circ')} = -nFE^\\circ,\\quad \\lg K = \\dfrac{nE^\\circ}{0{,}0592}`},
  ],
  terms: {
    E: ft('Sức điện động chuẩn', 'Cặp có E° lớn hơn là cathode (xảy ra sự khử), cặp có E° nhỏ hơn là anode (xảy ra sự oxi hóa); hiệu hai giá trị luôn dương với phản ứng tự xảy ra.', ['zc']),
    cu: ft('E° của Cu²⁺/Cu', 'Đồng có E° dương lớn hơn kẽm nên Cu²⁺ bị khử ở cathode.', ['cu'], v(0.34, 'V')),
    zn: ft('E° của Zn²⁺/Zn', 'Kẽm có E° âm hơn đồng nên Zn bị oxi hóa thành Zn²⁺ ở anode, electron chạy từ Zn sang Cu qua dây dẫn.', ['zn'], v(-0.76, 'V')),
    dg: ft('Biến thiên năng lượng tự do', 'ΔG° = −nFE° (F = 96 485 C/mol). Với pin Zn–Cu, n = 2 nên ΔG° ≈ −212 kJ/mol; E° > 0 đồng nghĩa ΔG° < 0, phản ứng tự xảy ra. Ở 25 °C, lg K = nE°/0,0592.', ['zc'], v(-212, 'kJ/mol', '-2 × 96485 × 1,10')),
  },
  marks: {zc: m(['Zn', 'Cu']), cu: m(['Cu']), zn: m(['Zn'])},
};

ENGINE18_THEORIES.CHEM_TRANSITION_COMPLEX = {
  intro: 'Màu của phức chất do electron nhảy giữa các obitan d đã bị tách mức bởi phối tử.',
  lines: [
    {title: 'Điều kiện hấp thụ ánh sáng', tex: `${t('dd', '\\Delta_o')} = h\\nu = \\dfrac{hc}{\\lambda}`},
    {title: 'Ion không màu', tex: `${t('d0', 'd^{0}')}\\ \\text{và}\\ ${t('d10', 'd^{10}')}\\ \\Rightarrow\\ \\text{không có chuyển dời d–d}`},
  ],
  terms: {
    dd: ft('Độ tách mức Δ_o', 'Phối tử làm 5 obitan d tách thành hai nhóm năng lượng khác nhau. Ion hấp thụ photon có năng lượng đúng bằng hiệu đó để chuyển electron lên mức cao; màu ta thấy là màu bù của ánh sáng bị hấp thụ.', ['mid']),
    d0: ft('Cấu hình d⁰', 'Không còn electron d nào để nhảy lên mức cao hơn nên ion như Sc³⁺ không hấp thụ ánh sáng nhìn thấy và không màu.', ['d0']),
    d10: ft('Cấu hình d¹⁰', 'Các obitan d đã đầy nên không còn chỗ trống cho electron nhảy lên; Zn²⁺ và Cu⁺ vì thế không màu.', ['d10']),
  },
  marks: {mid: m(['i1', 'i2', 'i4', 'i5', 'i6', 'i7', 'i8']), d0: m(['i0']), d10: m(['i9', 'i10'])},
};

ENGINE18_THEORIES.BIO_EVIDENCE_PHYLOGENY = {
  intro: 'Càng ít amino acid khác nhau ở cytochrome C thì hai loài càng gần nhau về mặt tiến hóa.',
  lines: [
    {title: 'Tỉ lệ khác biệt (cytochrome C có khoảng 104 amino acid)', tex: `${t('p', 'p')} = \\dfrac{${t('diff', 'số\\ amino\\ acid\\ khác')}}{104}\\times100\\%`},
    {title: 'Đồng hồ phân tử', tex: `${t('clk', 'số\\ khác\\ biệt')}\\ \\propto\\ \\text{thời gian kể từ tổ tiên chung}`},
  ],
  terms: {
    p: ft('Tỉ lệ khác biệt', 'Ví dụ ngựa khác người 12 amino acid, tức 12/104 ≈ 11,5 %; nấm men khác 44/104 ≈ 42 %. Số này càng lớn, họ hàng càng xa.', ['far'], v('≈ 11,5', '%', '12/104')),
    diff: ft('Số amino acid khác người', 'Người và tinh tinh giống hệt nhau (0 khác biệt), khỉ Rhesus khác 1; chó 10, gà 13, cá ngừ 21, ruồi giấm 25, nấm men 44.', ['near', 'far'], v('0 → 44')),
    clk: ft('Đồng hồ phân tử', 'Đột biến trung tính tích lũy gần đều theo thời gian nên số khác biệt tỉ lệ với thời gian phân li; đây chỉ là xấp xỉ vì tốc độ có thể khác nhau giữa các nhánh.', ['near', 'far']),
  },
  marks: {near: m(['s0', 's1', 's2']), far: m(['s4', 's9', 's10'])},
};
