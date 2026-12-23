import {BIO_BY_ID} from '../bio/experiments';
import {PHYS_BY_ID} from '../phys/experiments';
import type {PhysExperiment} from '../phys/types';
import type {Manual} from './manual';
import {PARAM_PICK, SELECTOR, isToggle} from './benchPick';
import {connect, place, press, pour, squeeze, stir, turn, type BenchAct} from './benchActs';
import {polarOf} from './forceBoard';

/**
 * Phần động của bộ dụng cụ Blender (`tools/lab-models/bench_parts.py` → `bench-phys.glb`, `bench-bio.glb`) trong các bài thực hành SGK:
 * nút `Mov_<MÃ BÀI>_<n>` dịch (x, y, z), co giãn dọc (sy) hoặc phóng to đều (s) theo một thanh trượt, tuyến tính từ `a` (thanh trượt ở min) tới `b` (ở max).
 * Phép dịch tính từ gốc của nút (chốt treo, điểm tựa) như trong tệp GLB.
 */
export interface BenchMove {
  n: number;
  param: string;
  /** `rz`: núm vặn quay quanh trục hướng về người nhìn (rad); kéo ngang để vặn */
  axis: 'x' | 'y' | 'z' | 'sy' | 's' | 'rz';
  a: number;
  b: number;
  /** tên bộ phận để học sinh CẦM và kéo trực tiếp (chụm vào rồi di chuyển); bỏ trống = bộ phận chỉ chạy theo, không cầm được */
  what?: string;
}
const mv = (n: number, param: string, axis: BenchMove['axis'], a: number, b: number, what?: string): BenchMove => ({n, param, axis, a, b, what});

/** Kéo bộ phận một quãng `d` (đơn vị cảnh, đã chia tỉ lệ phóng) từ lúc cầm (`startT` ∈ 0..1 của thanh trượt) → `t` mới. Bộ phận chỉ phóng to/co: 2,2 đơn vị = cả thang. */
export function dragT(m: BenchMove, startT: number, d: number): number {
  const dt = m.axis === 's' || m.axis === 'sy' || m.axis === 'rz' ? d / 2.2 : d / (m.b - m.a);
  return Math.min(1, Math.max(0, startT + dt));
}
// thông số THỜI GIAN (phút, giờ, ngày) không có cần riêng: cảnh đặt ĐỒNG HỒ HẸN GIỜ thật trên bàn (vặn kim) thay cho cần gạt trên rãnh
export const BENCH_MOVES: Record<string, BenchMove[]> = {
  SPEED: [mv(1, 's', 'x', -0.6, 2.2, 'cổng quang thứ hai')],
  // núm vặn thật trên máy (kéo ngang sang phải = vặn theo chiều kim đồng hồ = tăng)
  STANDING_WAVE: [mv(9, 'L', 'x', -0.38, 1.9, 'cầu chặn dây')], // dây dao động từ máy phát (x = −1,9) tới cầu: 3,8 đơn vị = 1 m
  OHM_LAW: [mv(9, 'U', 'rz', 2.3, -2.3, 'núm chỉnh điện áp của bộ nguồn')],
  TRANSFORMER: [mv(9, 'U1', 'rz', 2.3, -2.3, 'núm chỉnh điện áp của bộ nguồn')],
  WAVE_INTERFERENCE: [mv(9, 'f', 'rz', 2.3, -2.3, 'núm tần số của cần rung')],
  SOUND_FREQUENCY: [mv(9, 'td', 'rz', 2.3, -2.3, 'núm thang thời gian của dao động kí')], // cổng quang thứ hai
  FREE_FALL_G: [mv(1, 'h', 'y', 1.55, 0.35, 'cổng quang')], // quãng rơi từ trụ thép (y = 1,95) tới cổng quang = 2 đơn vị cho mỗi mét (thước đứng: 0,1 = 5 cm)
  EMF_INTERNAL_R: [mv(1, 'R', 'x', 1.15, 2.3, 'con chạy biến trở')], // con chạy biến trở
  NEWTON2: [mv(1, 'F', 's', 1, 1)], // móc treo cố định 10 g; thêm lực = thêm gia trọng lên móc (benchPick.PARAM_PICK)
  HOOKE: [mv(1, 'm', 'sy', 1, 1.9), mv(2, 'm', 'y', 0, -0.648)], // lò xo dãn, quả cân hạ theo (lò xo dài 0,72)
  PENDULUM_G: [mv(1, 'l', 'sy', 0.6, 1.9), mv(2, 'l', 'y', 0.4, -0.9, 'quả nặng')], // dây dài 1,0 ở tỉ lệ 1
  BOYLE: [mv(1, 'V', 'y', 0.5, 1.3, 'pit-tông')], // pit-tông
  CHARLES: [mv(1, 'T', 'x', 0.5, 1.3, 'pit-tông')], // pit-tông bị khí nóng đẩy ra
  LEVER_MOMENT: [mv(1, 'd1', 'x', -0.4, -1.6, 'móc cân bên trái'), mv(3, 'd2', 'x', -1.0, 0.6, 'móc cân bên phải')], // thước: 0,04 = 1 cm
  SOUND_SPEED: [mv(2, 'l', 'x', -2.2, 0.7, 'cần pit-tông')], // miệng ống x = −1,4; 0,05 = 1 cm
  PROJECTILE_HORIZONTAL: [mv(1, 'h', 'y', 0.44, 1.49, 'bệ máng ném')], // bệ máng ném: độ cao rơi của bi = 1,5 đơn vị cho mỗi mét
  ENZYME: [mv(1, 'T', 'x', -1.1, -0.2, 'cần gạt nhiệt độ bể')], // pH: chọn LỌ ĐỆM (benchPick.PARAM_PICK)
  YOGURT: [mv(1, 'T', 'x', -0.14, 0.34, 'cần gạt nhiệt độ ủ')],
  SEED_RESPIRATION: [mv(1, 'T', 'x', -1.55, -0.45, 'cần gạt nhiệt độ bể')],
  CELL_OBSERVE: [mv(1, 'focus', 'y', 0.44, 0.56, 'bàn kính')], // bàn kính
  TRANSPIRATION: [mv(1, 'L', 'x', 2.2, 0.6, 'đèn')], // đèn lại gần cây
  // VIRUS_SURVEY (xấp phiếu), PIGMENT (giấy kẻ vạch đích), DNA_EXTRACT (mẩu mẫu lên đĩa cân), MODIFICATION (gói phân): vật thật, benchPick.PARAM_PICK
};

/**
 * KÉO–THẢ vật chuyển động để làm thí nghiệm (thay cho "giữ chụm"): chụm vào vật `n`, kéo lệch theo hướng `dir` (hệ bộ dụng cụ, đã chuẩn hoá) tới `max`,
 * thả ra ≥ 0,2 thì thí nghiệm chạy (xe lao đi, trụ thép rơi, bi lăn, khối gỗ bị kéo…). Vật dịch theo tay khi đang kéo rồi bật về chỗ cũ.
 */
export interface BenchPull {
  n: number;
  dir: [number, number, number];
  max: number;
  what: string;
  /** thông số do QUÃNG KÉO quyết định (thay núm): kéo 0,2 (ngưỡng thả) → min, kéo hết `max` → max của thông số, làm tròn theo bước */
  param?: string;
  /** nhãn cho hướng dẫn: kéo xa hơn nghĩa là gì */
  means?: string;
}
/** tỉ lệ 0..1 của thông số `pull.param` ứng với quãng đã kéo `d` (từ ngưỡng thả 0,2 tới `max`) */
export const pullParam = (pull: BenchPull, d: number) => Math.min(1, Math.max(0, (d - 0.2) / Math.max(0.01, pull.max - 0.2)));
export const BENCH_PULL: Record<string, BenchPull> = {
  SPEED: {n: 2, dir: [-1, 0, 0], max: 0.35, what: 'xe lăn: kéo lùi rồi thả cho xe lao qua hai cổng quang'},
  // kéo lùi được tới khi quả cân lên sát ròng rọc (dây không giãn): 0,3 đơn vị
  NEWTON2: {n: 2, dir: [-1, 0, 0], max: 0.3, what: 'xe lăn: kéo lùi rồi thả cho quả cân kéo xe đi'},
  SOUND_FREQUENCY: {n: 4, dir: [0, 1, 0], max: 0.5, what: 'búa cao su: nhấc lên rồi thả để gõ vào nhánh âm thoa'},
  EM_INDUCTION: {n: 1, dir: [1, 0, 0], max: 0.5, what: 'nam châm: kéo ra xa rồi thả để đưa nam châm vào lòng cuộn dây rồi rút ra', param: 'v', means: 'kéo càng xa thì nam châm lao vào cuộn dây càng nhanh'},
  PROJECTILE_HORIZONTAL: {n: 2, dir: [-1, 0, 0], max: 0.5, what: 'viên bi: kéo lùi lên máng rồi thả cho bi lăn xuống', param: 'v0', means: 'thả từ vạch càng cao trên máng thì bi rời mép bàn càng nhanh (v₀ lớn)'},
  FRICTION: {n: 2, dir: [1, 0, 0], max: 0.7, what: 'khối gỗ: kéo ra theo lực kế rồi thả'},
  // Sinh
  BIOMOLECULES: {n: 1, dir: [-1, 0, 0], max: 0.9, what: 'ống nhỏ giọt: kéo sang miệng ống mẫu rồi thả để nhỏ thuốc thử'},
  QUADRAT: {n: 1, dir: [1, 0, 0], max: 1.0, what: 'khung ô 1 m × 1 m: kéo sang vị trí mới rồi thả để đặt khung'},
  COMMUNITY: {n: 1, dir: [1, 0, 0], max: 1.0, what: 'khung ô tiêu chuẩn: kéo sang vị trí mới rồi thả để đặt khung'},
};

/** Bài điện / có nguồn: thao tác LÀM là đóng KHÓA DAO (lưỡi đồng quay mở → đóng). */
/** Âm thoa được gõ bằng búa cao su (BENCH_PULL), không qua khóa điện; bài rơi tự do: gạt khóa để NGẮT nam châm điện cho trụ thép rơi từ đúng chỗ treo. */
export const BENCH_KNIFE = new Set(['OHM_LAW', 'EMF_INTERNAL_R', 'CAPACITOR_RC', 'TRANSFORMER', 'SPECIFIC_HEAT', 'WAVE_INTERFERENCE', 'FREE_FALL_G']);
/**
 * Bài mà phép đo là BẤM GIỜ: thao tác LÀM là bấm núm của chính đồng hồ bấm giây trong bộ dụng cụ (x, z của đồng hồ theo `bench_parts.py`; núm ở z − 0,19).
 * Bài còn lại (đọc số, đếm, quan sát, cân, đo) không có vật kéo được: cầm BÚT viết dọc dòng kẻ của SỔ THÍ NGHIỆM để ghi kết quả — như khi làm thật.
 */
/**
 * Việc CHUẨN BỊ làm theo thứ tự nào cũng được, như ở phòng thí nghiệm thật; chỉ việc mà về VẬT LÍ không làm được khi chưa có việc khác
 * mới bị chặn: {bài: {việc i: việc phải xong trước}} (vd. đậy lamen khi chưa đặt tiêu bản, khép thước kẹp khi chưa có thanh).
 */
export const BENCH_AFTER: Record<string, Record<number, number>> = {
  LEVER_MOMENT: {1: 0}, // chỉnh thanh nằm ngang khi CHƯA treo gì
  MINI_ECOSYSTEM: {1: 0}, // rải cát trước, đổ nước sau cho khỏi đục
  ERROR_MEASURE: {1: 0}, // khép hàm thước kẹp vào thanh: thanh phải nằm trên thước
  NEWTON2: {1: 0}, // buộc dây vào xe: xe phải trên đường ray
  FRICTION: {1: 0}, // móc lực kế vào khối gỗ: khối gỗ phải trên mặt phẳng
  HOOKE: {1: 0}, // chỉnh số 0 của thước theo đầu lò xo: lò xo phải treo trước
  WAVE_INTERFERENCE: {1: 0}, // nhúng mũi nhọn vào mặt nước: khay phải có nước
  LEAF_STARCH: {1: 0, 2: 1}, // bọc giấy bạc → chiếu sáng → mới ngắt lá đem đun cồn
  ENZYME: {1: 0}, // cho hồ tinh bột và enzyme vào ống đang ở trong bể
  PLASMOLYSIS: {1: 0}, // đậy lamen lên tiêu bản
  MITOSIS_SLIDE: {1: 0}, // nhuộm xong mới lên kính (nhuộm trên bàn kính thì hỏng kính)
  YOGURT: {1: 0}, // rót sữa vào hũ đặt sẵn trong thùng ủ: chưa có hũ thì sữa đổ ra thùng
  VIRUS_SURVEY: {1: 0}, // phát phiếu rồi mới thu
  SEED_RESPIRATION: {1: 0}, // ống dẫn khí cắm qua nút bình
  PROPAGATION: {1: 0}, // quét auxin lên cành đã cắt
  DNA_EXTRACT: {1: 0}, // nước rửa chén và muối cho vào mẫu đã nghiền
};
export const BENCH_WATCH: Record<string, [number, number]> = {PENDULUM_G: [1.5, 0.5], ENZYME: [1.3, 0.3], CIRCULATION: [1.0, 1.05]};

/**
 * Thao tác LÀM thí nghiệm của từng bài: học sinh chạm (chụm) vào chính dụng cụ để thực hiện, thí nghiệm chạy rồi số đo mới được ghi vào bảng.
 * Bài không có trong bảng (vd. quy tắc an toàn) không có phép đo.
 */
export const BENCH_ACTION: Record<string, string> = {
  ERROR_MEASURE: 'Kẹp thước, đo thanh',
  SPEED: 'Thả xe qua hai cổng quang',
  FREE_FALL_G: 'Ngắt nam châm, thả trụ thép',
  FORCE_COMPOSITION: 'Kéo ba lực kế, đọc số',
  SOUND_FREQUENCY: 'Gõ âm thoa',
  SOUND_SPEED: 'Ghi vị trí pit-tông khi âm to nhất',
  EMF_INTERNAL_R: 'Đóng khóa K, đọc U và I',
  NEWTON2: 'Thả xe',
  FRICTION: 'Kéo đều khối gỗ',
  HOOKE: 'Treo quả cân, đọc độ dãn',
  PENDULUM_G: 'Thả con lắc, bấm giờ 20 dao động',
  BOYLE: 'Giữ pit-tông, đọc áp kế',
  OHM_LAW: 'Đóng mạch, đọc I',
  SPECIFIC_HEAT: 'Bật điện trở nung',
  CHARLES: 'Đợi cân bằng nhiệt, đọc thể tích',
  EM_INDUCTION: 'Đưa nam châm vào cuộn dây',
  WAVE_INTERFERENCE: 'Bật cần rung',
  STANDING_WAVE: 'Ghi tần số khi dây rung thành một bụng',
  CAPACITOR_RC: 'Đóng khóa nạp tụ',
  LATENT_HEAT_FUSION: 'Thả nước đá vào nhiệt lượng kế',
  LEVER_MOMENT: 'Ghi d₂ khi thanh nằm ngang',
  PROJECTILE_HORIZONTAL: 'Thả bi trên máng',
  TRANSFORMER: 'Đóng nguồn, đọc U₂',
  BIOMOLECULES: 'Nhỏ thuốc thử vào ống',
  CELL_OBSERVE: 'Nhìn vào thị kính, đo tế bào',
  PLASMOLYSIS: 'Nhỏ dung dịch lên tiêu bản',
  ENZYME: 'Trộn enzyme, bấm giờ',
  MITOSIS_SLIDE: 'Đếm tế bào trong thị trường',
  YOGURT: 'Đo pH hũ sữa',
  VIRUS_SURVEY: 'Phát phiếu khảo sát',
  TRANSPIRATION: 'Cân chậu cây sau 1 giờ',
  PIGMENT: 'Nhúng giấy vào dung môi',
  LEAF_STARCH: 'Nhỏ iodine lên lá',
  SEED_RESPIRATION: 'Dẫn khí qua nước vôi, đọc CO₂',
  CIRCULATION: 'Bóp bóng đo huyết áp, đếm mạch',
  TROPISM: 'Đo góc uốn của cây mầm',
  APICAL_DOMINANCE: 'Đếm cành bên, đo chiều cao',
  TREE_AGE: 'Đếm vòng gỗ',
  METAMORPHOSIS: 'Quan sát, đo chiều dài',
  PROPAGATION: 'Đếm cành sống',
  DNA_EXTRACT: 'Rót cồn, vớt DNA',
  CHROMOSOME_MUTATION: 'Đếm nhiễm sắc thể',
  MODIFICATION: 'Thu hoạch, cân năng suất',
  QUADRAT: 'Đặt khung, đếm cá thể',
  COMMUNITY: 'Đặt khung, đếm từng loài',
  MINI_ECOSYSTEM: 'Đo oxygen sau 7 ngày',
};

/**
 * LỰA CHỌN trên chính dụng cụ: mỗi lựa chọn của bài (mẫu, thuốc thử, dung dịch, giống…) gắn với MỘT dụng cụ thật trên bàn;
 * chạm vào dụng cụ đó là đổi sang lựa chọn kế tiếp, nhãn ngay trên dụng cụ ghi lựa chọn hiện tại.
 * Toạ độ theo hệ của bộ dụng cụ Blender (`tools/lab-models/bench_parts.py`).
 */
export const BENCH_PICK: Record<string, Record<string, [number, number, number]>> = {
  // Vật lí: chọn dụng cụ ngay trên bàn (âm thoa, mặt phẳng, lò xo, điện trở, cuộn dây…)
  ERROR_MEASURE: {inst: [-0.2, 0.2, 0.45]},
  SPEED: {timer: [0.6, 0.02, 0.95]},
  FREE_FALL_G: {timer: [-1.5, 0.02, 0.45]},
  SOUND_FREQUENCY: {fork: [-1.8, 0.7, 0]},
  SOUND_SPEED: {f: [-1.9, 0.7, 0]},
  SAFETY: {r1: [-2.0, 0.1, 0.25], r2: [-0.9, 0.1, 0.9], r3: [0.2, 0.1, 1.0]},
  FRICTION: {surf: [-1.4, 0.16, 0]},
  HOOKE: {spring: [0.3, 1.75, -0.2]},
  OHM_LAW: {res: [-0.4, 0.3, 0.5]},
  CAPACITOR_RC: {R: [-0.2, 0.22, 0.3]},
  EM_INDUCTION: {N: [-0.6, 0.95, 0]},
  TRANSFORMER: {ratio: [-0.5, 1.0, 0]},
  BIOMOLECULES: {sample: [-1.5, 0.62, 0], reagent: [0.3, 0.1, 0.4]},
  CELL_OBSERVE: {sample: [-0.6, 0.56, 0.08], obj: [-0.6, 0.95, 0.05]},
  PLASMOLYSIS: {sol: [-0.8, 0.6, 0.08]},
  ENZYME: {inh: [-0.9, 0.75, 0]},
  MITOSIS_SLIDE: {sample: [-1.4, 0.56, 0.08], stain: [1.0, 0.4, -0.3]},
  YOGURT: {st: [-1.0, 0.55, 0]},
  VIRUS_SURVEY: {d: [-1.2, 0.45, 0.4]},
  TRANSPIRATION: {c: [-0.6, 0.7, 0]},
  PIGMENT: {b: [2.0, 0.1, -0.1]},
  LEAF_STARCH: {dark: [-1.62, 1.05, 0.05], leaf: [1.7, 0.15, 0.4]},
  SEED_RESPIRATION: {g: [-1.0, 0.6, 0]},
  CIRCULATION: {st: [1.4, 0.6, -0.05]},
  TROPISM: {ty: [-0.5, 1.0, -0.4], grp: [-1.9, 0.55, 0]},
  APICAL_DOMINANCE: {cut: [0.7, 1.0, 0]},
  METAMORPHOSIS: {sp: [-1.4, 0.55, 0]},
  PROPAGATION: {m: [-1.8, 0.45, 0.3], tr: [0, 0.25, -0.95]},
  DNA_EXTRACT: {grind: [-2.2, 0.4, 0.2], lysis: [2.6, 0.35, -0.3], filter: [-0.45, 0.95, -0.3], eth: [1.3, 0.1, 0.5]},
  CHROMOSOME_MUTATION: {sl: [-1.6, 0.56, 0.08]},
  MODIFICATION: {g: [-1.4, 0.5, 0.05]},
  QUADRAT: {site: [-0.6, 0.25, 0.85]},
  COMMUNITY: {site: [-0.6, 0.25, 0.85]},
};

/**
 * CHUẨN BỊ thí nghiệm: các thao tác làm MỘT lần, theo thứ tự, trên chính dụng cụ (đặt, nối, treo, nhúng…) trước khi thao tác đo (`BENCH_ACTION`) chạy.
 * `at` là chỗ của vật trên dụng cụ. Toạ độ theo hệ của bộ dụng cụ Blender (`tools/lab-models/bench_parts.py`).
 */
export interface BenchStep {
  label: string;
  at: [number, number, number];
  /** thao tác thật với vật thật (đặt, rót, khuấy, bóp bóng) */
  act?: BenchAct;
}
const sp = (label: string, x: number, y: number, z: number): BenchStep => ({label, at: [x, y, z]});
export const BENCH_SETUP: Record<string, BenchStep[]> = {
  ERROR_MEASURE: [sp('Đặt thanh kim loại sát thước', -0.18, 0.3, 0.22), sp('Khép hàm thước kẹp vào thanh', -0.4, 0.3, 0.55)],
  SPEED: [sp('Đặt xe vào vạch xuất phát', -2.0, 0.55, 0), sp('Đặt cổng quang thứ hai đúng vạch', -0.1, 0.9, 0.3)],
  FREE_FALL_G: [sp('Gắn trụ thép vào nam châm điện', 0, 1.95, -0.2), sp('Đưa cổng quang về đúng độ cao', 0, 0.9, 0.1)],
  FORCE_COMPOSITION: [sp('Móc ba lực kế vào vòng nhẫn', 0, 1.2, -0.3), sp('Đặt thước đo góc lên bảng từ', 0, 0.95, -0.3)],
  SOUND_FREQUENCY: [sp('Đặt micro sát âm thoa', -0.75, 0.65, 0), sp('Bật dao động kí', 1.85, 0.7, 0.2)],
  SOUND_SPEED: [sp('Bật loa phát tần số', -1.9, 0.75, 0), sp('Đặt thước đo dọc ống', 0.2, 0.15, 0.45)],
  EMF_INTERNAL_R: [sp('Nối pin – biến trở – ampe kế', -1.1, 0.7, -0.4), sp('Nối vôn kế song song với pin', 0.2, 0.7, -0.4)],
  NEWTON2: [sp('Đặt xe lên đường ray', -1.6, 1.15, 0), sp('Buộc dây qua ròng rọc, treo quả cân', 2.3, 1.3, 0)],
  FRICTION: [sp('Đặt khối gỗ lên mặt phẳng', -0.8, 0.55, 0), sp('Móc lực kế vào khối gỗ', 0.75, 0.35, 0)],
  HOOKE: [sp('Treo lò xo lên giá', 0, 2.15, -0.2), sp('Đặt thước sát lò xo, chỉnh số 0', 0.3, 1.5, -0.2)],
  PENDULUM_G: [sp('Treo quả nặng vào đầu dây', 0, 2.3, -0.2), sp('Chuẩn bị đồng hồ bấm giây', 1.5, 0.35, 0.5)],
  BOYLE: [sp('Lắp xi lanh khít với áp kế', 0.7, 0.45, 0), sp('Đưa pit-tông về vạch 40 mL', 0, 1.2, 0)],
  OHM_LAW: [sp('Mắc điện trở nối tiếp ampe kế', -0.3, 0.35, 0.5), sp('Mắc vôn kế song song với điện trở', 1.2, 0.7, -0.4)],
  SPECIFIC_HEAT: [sp('Đổ nước vào nhiệt lượng kế, cân', -0.4, 0.7, 0), sp('Cắm điện trở nung vào nguồn', -1.3, 0.6, 0.1)],
  CHARLES: [sp('Nhúng bình khí vào cốc nước', -1.4, 0.7, 0.2), sp('Đặt nhiệt kế vào cốc', -1.6, 1.0, 0.1)],
  EM_INDUCTION: [sp('Nối cuộn dây với milivôn kế', 0.6, 0.45, 0.2), sp('Đặt nam châm sát miệng cuộn dây', 0.4, 0.55, 0)],
  WAVE_INTERFERENCE: [sp('Đổ nước vào khay', 0, 0.55, 0.4), sp('Nhúng hai mũi nhọn vào mặt nước', 0, 0.7, -0.3)],
  STANDING_WAVE: [sp('Nối dây với máy phát dao động', -1.9, 0.8, 0), sp('Vắt dây qua ròng rọc, treo quả cân', 2.12, 0.5, 0)],
  CAPACITOR_RC: [sp('Mắc tụ nối tiếp điện trở', -0.5, 0.35, 0.1), sp('Mắc vôn kế song song với tụ', 1.2, 0.7, -0.4)],
  LATENT_HEAT_FUSION: [sp('Cân nước ấm trong nhiệt lượng kế', -1.0, 0.7, 0), sp('Lau khô nước đá trên đĩa', 0.4, 0.3, 0.5)],
  LEVER_MOMENT: [sp('Vặn ốc cân bằng cho thanh nằm ngang', 1.75, 1.5, 0), sp('Treo hai móc cân lên thanh', 1.2, 1.2, 0)],
  PROJECTILE_HORIZONTAL: [sp('Đặt giấy than lên tờ giấy trắng', 1.3, 0.1, 0), sp('Đặt bi ở đầu máng', -1.0, 0.75, 0)],
  TRANSFORMER: [sp('Mắc cuộn sơ cấp vào nguồn xoay chiều', -0.5, 0.95, 0.2), sp('Mắc vôn kế vào cuộn thứ cấp', 0.5, 0.95, 0.2)],
  BIOMOLECULES: [sp('Đặt ống mẫu thử vào giá', -1.5, 0.55, 0), sp('Bật bếp đun cốc nước (cách thủy)', 1.9, 0.3, -0.1)],
  CELL_OBSERVE: [sp('Đặt tiêu bản lên bàn kính', -0.6, 0.55, 0.08), sp('Bật đèn, chỉnh gương', -0.6, 0.25, 0.08)],
  PLASMOLYSIS: [sp('Đặt tiêu bản lên bàn kính', -0.8, 0.55, 0.08), sp('Đậy lamen', -0.8, 0.6, 0.08)],
  ENZYME: [sp('Đặt giá ống vào bể ổn nhiệt', -0.9, 0.4, 0), sp('Cho hồ tinh bột và enzyme vào ống', -1.4, 0.65, 0)],
  MITOSIS_SLIDE: [sp('Nhuộm đầu rễ bằng orcein', 0.3, 0.3, 0.55), sp('Đặt tiêu bản lên bàn kính', -1.4, 0.55, 0.08)],
  YOGURT: [sp('Đặt vỉ hũ sạch vào thùng ủ', -1.0, 0.55, 0), sp('Rót sữa vào hũ, thêm men cái', -1.0, 0.4, 0)],
  VIRUS_SURVEY: [sp('Phát phiếu khảo sát', -1.6, 0.25, 0.3), sp('Thu phiếu về bàn tổng hợp', 0.7, 0.35, 0.2)],
  TRANSPIRATION: [sp('Bọc túi nilon quanh gốc chậu', -0.6, 0.5, 0), sp('Bật đèn chiếu', 0.9, 1.5, -0.2)],
  PIGMENT: [sp('Chấm dịch chiết lên giấy sắc kí', 0.8, 0.35, 0), sp('Đổ dung môi vào ống đong', 0.8, 0.2, 0)],
  LEAF_STARCH: [sp('Bọc giấy bạc lên một phần lá', -1.62, 0.95, 0.05), sp('Bật đèn chiếu sáng', -1.4, 1.5, -0.5), sp('Bật bếp, đun lá trong cồn (cách thủy) tới khi mất màu xanh', 0.5, 0.45, 0)],
  SEED_RESPIRATION: [sp('Cho hạt vào bình, đậy nút', -1.5, 0.5, 0), sp('Nối ống dẫn khí tới nước vôi trong', 0.4, 1.15, 0.3)],
  CIRCULATION: [sp('Quấn vòng bít vào cánh tay', -1.3, 0.4, 0), sp('Bật máy đo huyết áp', 1.7, 0.6, 0)],
  TROPISM: [sp('Đặt cây mầm vào hộp', -1.9, 0.4, 0), sp('Bật nguồn kích thích (đèn / clinostat)', -1.0, 0.75, -0.4)],
  APICAL_DOMINANCE: [sp('Đánh dấu nhóm cây đối chứng', -1.3, 0.3, 0.35), sp('Cắt ngọn nhóm thí nghiệm', 0.7, 0.9, 0)],
  TREE_AGE: [sp('Đặt kính lúp cạnh lát cắt', 0.95, 0.2, 0), sp('Đặt thước ngang lát cắt', 0, 0.2, 0.43)],
  METAMORPHOSIS: [sp('Đổ nước sạch vào bể nuôi', -1.4, 0.65, 0), sp('Đặt thước và kính lúp', 2.0, 0.3, 0.3)],
  PROPAGATION: [sp('Chuẩn bị cành, bầu giâm', -1.9, 0.45, 0.3), sp('Quét auxin lên cành', 1.2, 0.35, -0.3)],
  DNA_EXTRACT: [sp('Nghiền mẫu trong cối', -2.2, 0.35, 0.2), sp('Thêm nước rửa chén và muối', 2.6, 0.45, -0.3)],
  CHROMOSOME_MUTATION: [sp('Đặt tiêu bản lên bàn kính', -1.6, 0.55, 0.08), sp('Bật màn hình hiển thị', 1.6, 0.8, -0.3)],
  MODIFICATION: [sp('Cắm thẻ chia hai hàng giống A, B', -2.75, 0.3, 0.05), sp('Bón phân đạm đều các chậu', 0.9, 0.5, -0.2)],
  QUADRAT: [sp('Cắm cọc quanh khu vực', -1.7, 0.3, 0.85), sp('Đặt khung ô 1 m × 1 m', -0.6, 0.15, 0)],
  COMMUNITY: [sp('Cắm cọc quanh khu vực', -1.5, 0.3, 0.85), sp('Đặt khung ô tiêu chuẩn', -0.6, 0.15, 0)],
  MINI_ECOSYSTEM: [sp('Rải cát vào đáy bể', -0.5, 0.2, 0.2), sp('Đổ nước sạch vào bể', -0.5, 0.6, -0.2), sp('Bật đèn bể', -0.5, 1.2, -0.2)],
};

/**
 * Bước chuẩn bị làm THẬT bằng vật thật (xem `benchActs.ts`): đặt lam kính lên bàn kính, đặt giá ống vào bể, rót, khuấy, bóp bóng…
 * Vật nằm sẵn ở mép bàn phía người nhìn (z = 1,6), gốc vật ở giữa đáy; `at` là chỗ đặt / miệng dụng cụ cần rót / tâm cối cần khuấy.
 * Chỉ thay bước tương ứng; các bước khác của bài giữ nguyên.
 */
const edge = (x: number): [number, number, number] => [Math.max(-2.8, Math.min(2.8, x)), 0, 1.6];
const WATER_C = '#8CC8F0';
const withAct = (id: string, i: number, step: BenchStep) => {
  const list = BENCH_SETUP[id];
  if (list) list[i] = step;
};
// Sinh: đặt tiêu bản lên bàn kính (lam kính thật), đậy lamen, đặt giá ống vào bể, rót, nghiền, bóp bóng bơm
withAct('CELL_OBSERVE', 0, place('Đặt tiêu bản lên bàn kính', 'slide', edge(0.2), [-0.6, 0.56, 0.08]));
withAct('PLASMOLYSIS', 0, place('Đặt tiêu bản lên bàn kính', 'slide', edge(0.0), [-0.8, 0.56, 0.08]));
withAct('PLASMOLYSIS', 1, place('Đậy lamen', 'cover', edge(0.6), [-0.78, 0.575, 0.08]));
withAct('MITOSIS_SLIDE', 1, place('Đặt tiêu bản lên bàn kính', 'slide', edge(-0.6), [-1.4, 0.56, 0.08]));
withAct('CHROMOSOME_MUTATION', 0, place('Đặt tiêu bản lên bàn kính', 'slide', edge(-0.8), [-1.6, 0.56, 0.08]));
withAct('ENZYME', 0, place('Đặt giá ống vào bể ổn nhiệt', 'rack', edge(-0.4), [-0.9, 0.4, 0], {rest: [-0.9, 0.2, 0]}));
withAct('ENZYME', 1, pour('Cho hồ tinh bột và enzyme vào ống', 'bottle', edge(-1.3), [-0.9, 0.95, 0], {color: '#EFE7D2', fills: []}));
withAct('YOGURT', 1, pour('Rót sữa vào hũ, thêm men cái', 'jug', edge(-1.4), [-1.0, 0.55, 0], {color: '#F6F1E4', fills: ['milk']}));
withAct('DNA_EXTRACT', 0, stir('Nghiền mẫu trong cối', 'pestle', edge(-1.4), [-2.2, 0.35, 0.2], {n: 3}));
withAct('DNA_EXTRACT', 1, pour('Thêm nước rửa chén và muối', 'bottle', edge(1.2), [-1.4, 0.55, -0.3], {color: '#BFE3F2', fills: []}));
withAct('PIGMENT', 1, pour('Đổ dung môi vào ống đong', 'bottle', edge(2.0), [0.8, 0.2, 0], {color: '#E3B341', fills: ['solv']}));
withAct('LEAF_STARCH', 0, place('Bọc giấy bạc lên một phần lá', 'foil', edge(-1.6), [-1.62, 0.95, 0.05], {rot: 0.4}));
withAct('CIRCULATION', 1, squeeze('Bóp bóng bơm căng vòng bít', 'bulb', edge(-0.2), [-0.2, 0.3, 1.1], {n: 5}));
BENCH_SETUP.CIRCULATION.push(sp('Bật máy đo huyết áp', 1.7, 0.6, 0));
// Vật lí: rót nước vào nhiệt lượng kế / khay sóng, nhúng bình vào cốc
withAct('SPECIFIC_HEAT', 0, pour('Đổ nước vào nhiệt lượng kế, cân', 'jug', edge(-1.2), [-0.4, 0.7, 0], {color: WATER_C}));
withAct('LATENT_HEAT_FUSION', 0, pour('Cân nước ấm trong nhiệt lượng kế', 'jug', edge(-1.5), [-1.0, 0.7, 0], {color: WATER_C}));
withAct('WAVE_INTERFERENCE', 0, pour('Đổ nước vào khay', 'jug', edge(-1.2), [0, 0.55, 0.4], {color: WATER_C, fills: ['water']}));
withAct('CHARLES', 0, place('Nhúng bình khí vào cốc nước', 'flask', edge(-1.6), [-1.4, 0.7, 0], {rest: [-1.4, 0.24, 0]}));

// Vật lí: bước NỐI DÂY làm bằng phích cắm có dây. Mỗi dây có đầu CỐ ĐỊNH ở cực của thiết bị (`src`) và chốt cần cắm (`at`) đúng như mạch trong
// bộ dụng cụ Blender (`bench_parts.py` đã bỏ đúng những dây này khỏi hình tĩnh nên không bị trùng). Dây đỏ = cực dương, đen = cực âm, xanh = nhánh vôn kế.
type P3 = [number, number, number];
const RED_W = {color: '#C4261A', r: 0.014};
const BLK_W = {color: '#1D1B16', r: 0.014};
const BLU_W = {color: '#2459C9', r: 0.014};
const wireUp = (id: string, i: number, src: P3, to: P3, cable = RED_W, label?: string) => {
  const st = BENCH_SETUP[id]?.[i];
  if (!st) return;
  st.at = to;
  if (label) st.label = label;
  st.act = connect(st.label, 'plug', edge(to[0] + (to[0] < src[0] ? -0.6 : 0.6)), to, {src, cable}).act;
};
wireUp('EMF_INTERNAL_R', 0, [-2.3, 0.46, 0.2], [-1.1, 0.56, -0.5], RED_W, 'Nối cực (+) của pin tới cực (+) ampe kế');
wireUp('EMF_INTERNAL_R', 1, [0.95, 0.4, 0.3], [0, 0.56, -0.5], BLU_W, 'Nối đầu biến trở tới cực (+) vôn kế');
wireUp('OHM_LAW', 0, [-0.2, 0.14, 0.5], [0.5, 0.56, -0.4], RED_W, 'Mắc điện trở nối tiếp ampe kế');
wireUp('OHM_LAW', 1, [-0.6, 0.14, 0.5], [1.7, 0.56, -0.4], BLU_W, 'Mắc vôn kế song song với điện trở');
wireUp('CAPACITOR_RC', 0, [0, 0.14, 0.3], [-0.8, 0.46, 0], RED_W, 'Mắc điện trở nối tiếp với tụ điện');
wireUp('CAPACITOR_RC', 1, [-0.8, 0.46, 0], [1.0, 0.56, -0.4], BLU_W, 'Mắc vôn kế song song với tụ');
wireUp('TRANSFORMER', 0, [-2.5, 0.12, 0.24], [-0.8, 0.5, 0.2], RED_W, 'Mắc cuộn sơ cấp vào nguồn xoay chiều');
wireUp('TRANSFORMER', 1, [0.8, 0.5, 0.2], [1.7, 0.56, -0.1], BLU_W, 'Mắc vôn kế vào cuộn thứ cấp');
wireUp('EM_INDUCTION', 0, [-0.9, 0.2, 0.3], [1.7, 0.56, -0.4], RED_W, 'Nối cuộn dây với milivôn kế');
wireUp('SPECIFIC_HEAT', 1, [-0.5, 0.62, 0], [-2.3, 0.12, 0.14], RED_W, 'Cắm điện trở nung vào cực (+) nguồn');
// sợi dây đàn hồi của bài sóng dừng: đầu kia đã vắt qua ròng rọc, học sinh buộc đầu này vào cần rung của máy phát
wireUp('STANDING_WAVE', 0, [2.0, 0.66, 0], [-1.9, 0.78, 0], {color: '#EDE7D6', r: 0.007}, 'Buộc dây vào cần rung của máy phát');
void BLK_W;
/** bài có KHÓA DAO: hai dây cố định nối hai cực của khóa (a: cực trái, b: cực phải) vào mạch, để khóa thật sự nằm trong mạch chứ không đứng riêng */
export const BENCH_LOOP: Record<string, {a: P3; b: P3; color: string}> = {
  OHM_LAW: {a: [-2.4, 0.12, 0.14], b: [-0.6, 0.14, 0.5], color: RED_W.color},
  EMF_INTERNAL_R: {a: [-2.3, 0.04, 0.32], b: [2.45, 0.4, 0.3], color: BLK_W.color},
  CAPACITOR_RC: {a: [-2.5, 0.12, 0.14], b: [-0.4, 0.14, 0.3], color: RED_W.color},
  TRANSFORMER: {a: [-2.2, 0.12, 0.24], b: [-0.8, 0.7, 0.2], color: BLK_W.color},
  SPECIFIC_HEAT: {a: [-2.0, 0.12, 0.14], b: [-0.3, 0.62, 0.05], color: BLK_W.color},
  WAVE_INTERFERENCE: {a: [-2.5, 0.46, 0.5], b: [-1.75, 0.1, 0.05], color: RED_W.color},
  FREE_FALL_G: {a: [-0.09, 2.2, -0.2], b: [1.3, 0.12, 0.64], color: RED_W.color},
};

// Ống mềm: một đầu đã gắn vào thiết bị, học sinh cầm ĐẦU ỐNG còn lại cắm khít vào núm (áp kế ↔ xi lanh; nút bình hạt ↔ ống nước vôi)
const HOSE = {color: '#2B2C30', r: 0.03};
const SILICONE = {color: '#D9E6EC', r: 0.026, opacity: 0.55};
const hoseUp = (id: string, i: number, label: string, src: P3, to: P3, cable: {color: string; r: number; opacity?: number}) => {
  const list = BENCH_SETUP[id];
  if (!list) return;
  list[i] = connect(label, 'nozzle', edge(to[0] + (to[0] < src[0] ? -0.7 : 0.7)), to, {src, cable, verb: 'Cắm'});
};
hoseUp('BOYLE', 0, 'Cắm ống áp kế khít vào núm xi lanh', [1.05, 0.2, 0], [0.36, 0.2, 0], HOSE);
BENCH_SETUP.SEED_RESPIRATION.splice(2, 0, sp('', 0, 0, 0));
hoseUp('SEED_RESPIRATION', 1, 'Nối ống dẫn khí bình hạt sống → ống nước vôi 1', [-1.5, 0.98, 0], [1.0, 0.66, 0.3], SILICONE);
hoseUp('SEED_RESPIRATION', 2, 'Nối ống dẫn khí bình hạt luộc → ống nước vôi 2', [-0.5, 0.98, 0], [1.5, 0.66, 0.3], SILICONE);

// các bước "Bật máy / đèn": bấm công tắc thật trên chính thiết bị (giữ nhãn và chỗ `at`)
/** chân thiết bị trên mặt bàn (dây công tắc đi tới đây), khi không nằm ngay dưới `at` */
const SWITCH_TO: Record<string, P3> = {'TRANSPIRATION.1': [1.4, 0.04, -0.2], 'SOUND_SPEED.0': [-2.4, 0.04, 0.1], 'LEAF_STARCH.1': [-0.9, 0.04, -0.5], 'TROPISM.1': [-0.5, 0.04, -0.4], 'MINI_ECOSYSTEM.2': [0.72, 0.04, -0.55], 'CHROMOSOME_MUTATION.1': [1.6, 0.04, -0.1]};
for (const [id, i] of [['SOUND_FREQUENCY', 1], ['SOUND_SPEED', 0], ['CELL_OBSERVE', 1], ['TRANSPIRATION', 1], ['LEAF_STARCH', 1], ['LEAF_STARCH', 2], ['BIOMOLECULES', 1], ['CIRCULATION', 2], ['CHROMOSOME_MUTATION', 1], ['PENDULUM_G', 1]] as const) {
  const st = BENCH_SETUP[id]?.[i];
  if (!st) continue;
  const src = SWITCH_TO[`${id}.${i}`] ?? [st.at[0], 0.04, st.at[2]];
  st.act = press(st.label, id === 'PENDULUM_G' ? 'self' : 'switch', [src[0], 0, src[2] + 0.85], st.at, {src}).act; // đồng hồ bấm giây: nút nằm ngay trên đồng hồ
}

// Cơ học: cầm CHÍNH phần động của bộ dụng cụ (xe, cổng quang, quả cân, khối gỗ, bi, pit-tông, lò xo…) đặt vào chỗ của nó; không dựng thêm vật nên không trùng
const fit = (id: string, i: number, part: number, name?: string) => {
  const st = BENCH_SETUP[id]?.[i];
  if (st) st.act = place(st.label, '', edge(st.at[0] + (st.at[0] < 0 ? 0.9 : -0.9)), st.at, {part, name}).act;
};
for (const [id, i, part, name] of [['SPEED', 0, 2, 'xe'], ['SPEED', 1, 1, 'cổng quang'], ['NEWTON2', 0, 2, 'xe'], ['NEWTON2', 1, 1, 'quả cân và dây'], ['FREE_FALL_G', 0, 2, 'trụ thép'], ['FREE_FALL_G', 1, 1, 'cổng quang'], ['FRICTION', 0, 2, 'khối gỗ'], ['HOOKE', 0, 1, 'lò xo'], ['PENDULUM_G', 0, 2, 'con lắc'], ['BOYLE', 1, 1, 'pit-tông'], ['LEVER_MOMENT', 1, 3, 'móc cân'], ['PROJECTILE_HORIZONTAL', 1, 2, 'viên bi'], ['ERROR_MEASURE', 1, 1, 'thước kẹp'], ['EM_INDUCTION', 1, 1, 'nam châm'], ['QUADRAT', 1, 1, 'khung vuông'], ['COMMUNITY', 1, 1, 'khung vuông']] as const) fit(id, i, part, name);

// Sinh thực vật và thí nghiệm "rót / quét / bón / phát phiếu": dùng lọ, hũ, tờ phiếu và vòng bít thật (bench-props.glb)
withAct('MITOSIS_SLIDE', 0, pour('Nhuộm đầu rễ bằng orcein', 'bottle', edge(-1.6), [0.3, 0.3, 0.55], {color: '#C0392B', n: 1.4, fills: ['orcein']}));
withAct('PIGMENT', 0, pour('Chấm dịch chiết lên giấy sắc kí', 'bottle', edge(1.4), [0.8, 0.35, 0], {color: '#3F8F3A', n: 1.2, fills: []}));
withAct('PROPAGATION', 1, pour('Quét auxin lên cành', 'bottle', edge(0.4), [-1.8, 0.65, 0.3], {color: '#E3B341', n: 1.4, fills: []}));
withAct('MODIFICATION', 1, pour('Tưới nước đều các chậu', 'jug', edge(0.2), [-1.4, 0.75, 0.05], {color: WATER_C, fills: []}));
withAct('MINI_ECOSYSTEM', 0, pour('Rải cát vào đáy bể', 'jar', edge(-1.4), [-0.5, 0.2, 0.2], {color: '#D9C49A', fills: ['sand']}));
withAct('SEED_RESPIRATION', 0, pour('Cho hạt vào bình, đậy nút', 'jar', edge(-0.6), [-1.5, 0.5, 0], {color: '#C9A66A', n: 1.4, fills: ['leaf2', 'boiled']}));
withAct('VIRUS_SURVEY', 0, place('Phát phiếu khảo sát', 'paper', edge(-0.7), [-1.6, 0.25, 0.3]));
withAct('VIRUS_SURVEY', 1, place('Thu phiếu về bàn tổng hợp', 'paper', edge(0.1), [1.7, 0.15, 0.3]));
withAct('CIRCULATION', 0, place('Quấn vòng bít vào cánh tay', 'cuff', edge(-0.4), [-1.3, 0.4, 0], {rest: [-1.3, 0.3, 0]}));

// Phần còn lại: vật đã có sẵn trong bộ dụng cụ nay là phần động riêng (bench_parts.py) để học sinh cầm CHÍNH nó đặt vào chỗ
for (const [id, i, part, name] of [
  ['ERROR_MEASURE', 0, 2, 'thanh kim loại lên thước'],
  ['FORCE_COMPOSITION', 0, 1, 'vòng nhẫn có ba lực kế lên chốt bảng từ'],
  ['FORCE_COMPOSITION', 1, 2, 'thước đo góc'],
  ['SOUND_FREQUENCY', 0, 3, 'micro'],
  ['SOUND_SPEED', 1, 1, 'thước dọc ống'],
  ['FRICTION', 1, 4, 'lực kế'],
  ['HOOKE', 1, 3, 'thước đứng'],
  ['CHARLES', 1, 2, 'nhiệt kế'],
  ['WAVE_INTERFERENCE', 1, 1, 'thanh hai mũi nhọn'],
  ['STANDING_WAVE', 1, 1, 'dây + quả cân'],
  ['PROJECTILE_HORIZONTAL', 0, 3, 'giấy than'],
  ['BIOMOLECULES', 0, 3, 'giá ống mẫu'],
  ['TRANSPIRATION', 0, 2, 'túi nilon'],
  ['APICAL_DOMINANCE', 1, 3, 'kéo'],
  ['TREE_AGE', 0, 1, 'kính lúp'],
  ['TREE_AGE', 1, 2, 'thước'],
  ['TROPISM', 0, 2, 'khay cây mầm'],
  ['YOGURT', 0, 2, 'vỉ bốn hũ'],
  ['METAMORPHOSIS', 1, 2, 'kính lúp + thước'],
  ['PROPAGATION', 0, 1, 'bầu giâm có cành'],
] as const) fit(id, i, part, name);
withAct('LATENT_HEAT_FUSION', 1, stir('Lau khô nước đá trên đĩa', 'towel', edge(1.3), [0.45, 0.12, 0.5], {n: 2, verb: 'Lau'}));
withAct('APICAL_DOMINANCE', 0, place('Cắm thẻ đánh dấu nhóm cây đối chứng', 'card', edge(-0.6), [-1.3, 0.3, 0.35], {rest: [-1.3, 0, 0.35]}));
withAct('MODIFICATION', 0, place('Cắm thẻ chia hai hàng giống A, B', 'card', edge(-2.0), [-2.75, 0.3, 0.05], {rest: [-2.75, 0, 0.05], rot: Math.PI / 2}));
withAct('METAMORPHOSIS', 0, pour('Đổ nước sạch vào bể nuôi', 'jug', edge(-0.4), [-1.4, 0.65, 0], {color: WATER_C, fills: ['water']}));
withAct('MINI_ECOSYSTEM', 1, pour('Đổ nước sạch vào bể', 'jug', edge(0.6), [-0.5, 0.6, -0.2], {color: WATER_C, fills: ['water']}));
// thanh đòn lúc đầu lệch (đầu phải chúc xuống); cầm ốc cân bằng ở đầu thanh và vặn đủ 2 vòng thì thanh về nằm ngang
withAct('LEVER_MOMENT', 0, turn('Vặn ốc cân bằng cho thanh nằm ngang', '', [0, 0, 0], [1.86, 1.5, 0], {n: 2, tilt: {part: 2, angle: -0.14}}));
for (const [id, i] of [['TROPISM', 1], ['MINI_ECOSYSTEM', 2]] as const) {
  const st = BENCH_SETUP[id]?.[i];
  if (st) st.act = press(st.label, 'switch', [st.at[0], 0, st.at[2] + 0.85], st.at, {src: SWITCH_TO[`${id}.${i}`]}).act;
}

// Sinh thái: mang BỘ 4 CỌC (phần động `Mov_*_2`) ra cắm quanh khu vực; điểm nhắm ở giữa khu vực
for (const [id, cx] of [['QUADRAT', -0.8], ['COMMUNITY', -0.6]] as const) {
  const st = BENCH_SETUP[id]?.[0];
  if (st) {
    st.at = [cx, 0.3, 0];
    fit(id, 0, 2);
    st.act!.from[2] = 2.0; // hai cọc sau phải nằm NGOÀI thảm cỏ (cọc ở z ∓0,85 so với tâm bộ cọc): mang ra mép bàn rồi mới cắm
  }
}

/** tên vật hiện khi trỏ vào và dùng trong tab Hướng dẫn */
const PROP_NAME: Record<string, string> = {slide: 'lam kính', cover: 'lamen', rack: 'giá ống nghiệm', bottle: 'lọ thuốc thử', jug: 'cốc nước', pestle: 'chày', rod: 'đũa thủy tinh', bulb: 'bóng bơm', flask: 'bình tam giác', disc: 'lát cắt thân cây', foil: 'lá nhôm', jar: 'hũ', plug: 'phích cắm', cuff: 'vòng bít', paper: 'tờ phiếu', towel: 'giấy thấm', card: 'thẻ', pot: 'chậu cây', nozzle: 'đầu ống mềm', weed: 'cụm rong', switch: 'công tắc nguồn', self: 'nút bấm'};
/** tên riêng của lọ / cốc / hũ trong từng bài (trên nhãn lọ ngoài đời có ghi) */
const ACT_NAME: Record<string, string> = {'ENZYME.1': 'lọ hồ tinh bột + enzyme', 'YOGURT.1': 'cốc sữa đã pha men cái', 'DNA_EXTRACT.1': 'lọ nước rửa chén pha muối', 'PIGMENT.1': 'lọ dung môi', 'PIGMENT.0': 'lọ dịch chiết lá', 'MITOSIS_SLIDE.0': 'lọ thuốc nhuộm orcein', 'PROPAGATION.1': 'lọ auxin', 'MODIFICATION.1': 'cốc nước tưới', 'MINI_ECOSYSTEM.0': 'hũ cát', 'SEED_RESPIRATION.0': 'hũ hạt', 'LATENT_HEAT_FUSION.0': 'cốc nước ấm', 'LEVER_MOMENT.0': 'ốc cân bằng', 'PENDULUM_G.1': 'nút đồng hồ bấm giây'};
export const actName = (id: string, i: number): string => {
  const a = BENCH_SETUP[id]?.[i]?.act;
  return ACT_NAME[`${id}.${i}`] ?? a?.name ?? PROP_NAME[a?.prop ?? ''] ?? 'dụng cụ';
};
/** cách làm bằng tay của từng kiểu thao tác thật (cho tab Hướng dẫn); chỉ cần chụm, kéo, giữ yên, di qua di lại, chụm–nhả */
const ACT_HOW: Record<BenchAct['kind'], (a: BenchAct, name: string) => string> = {
  place: (_, n) => `chụm cầm ${n}, đưa tới chỗ cần đặt: tới gần thì vật tự vào khớp, buông tay là xong. Đặt xuống chỗ khác trên bàn cũng được, vật nằm yên ở đó.`,
  pour: (a, n) => `chụm cầm ${n}, đưa miệng tới trên dụng cụ rồi giữ yên: lọ tự nghiêng và rót (chừng ${a.n ?? 2} giây là đủ); nhấc ra thì ngừng, phần đã rót vẫn còn.`,
  stir: (a, n) => `chụm cầm ${n}, đưa vào dụng cụ rồi di qua di lại hoặc xoay tròn cho tới khi ${a.verb.toLowerCase()} xong.`,
  press: (_, n) => `nhấn (chụm một lần) vào ${n}; phím đỏ lật xuống và đèn báo sáng là đã bật.`,
  connect: (a, n) => (a.prop === 'nozzle' ? `ống đã gắn sẵn một đầu; chụm cầm ${n}, đưa tới núm cần cắm: tới gần thì ống tự khít vào, buông tay.` : `dây đã gắn sẵn một đầu; chụm cầm ${n}, đưa tới chốt cần nối: tới gần thì phích tự vào chốt, buông tay.`),
  turn: (_, n) => `chụm vào ${n} rồi xoay hoặc miết ngang; thanh dịch dần, thấy thanh nằm ngang là được.`,
  squeeze: (a, n) => `chụm giữ ${n} để bóp, nhả ra cho phồng lại; làm ${a.n ?? 5} nhịp.`,
};
/** cách làm bước chuẩn bị `i` của bài */
export const actHow = (id: string, i: number): string => {
  const a = BENCH_SETUP[id]?.[i]?.act;
  const s = a ? ACT_HOW[a.kind](a, actName(id, i)) : '';
  return s && s[0].toUpperCase() + s.slice(1);
};

/** thông số THỜI GIAN (đơn vị s, phút, giờ, ngày): chỉnh bằng đồng hồ hẹn giờ trên bàn thay cho con trượt */
export const isTimeUnit = (unit?: string): boolean => /^(s|phút|giờ|ngày)$/.test(unit ?? '');

/** Bộ phận cầm được của một thanh trượt (nếu có): bài đó kéo thẳng dụng cụ thay vì kéo con trượt trên ray. */
export function grabOf(expId: string, param: string): (BenchMove & {what: string}) | undefined {
  const all = (BENCH_MOVES[expId] ?? []).filter((m): m is BenchMove & {what: string} => m.param === param && !!m.what);
  return all.find((m) => m.axis !== 's') ?? all[0];
}

/** cách làm thí nghiệm (sau chuẩn bị) của bài có bảng số liệu: kéo–thả vật, đóng khóa dao, bấm đồng hồ, hoặc viết vào sổ — đúng như cảnh `HandsBench3D` dựng */
export function doHow(id: string): string {
  const pull = BENCH_PULL[id];
  if (pull) return `chụm vào ${pull.what.split(':')[0]}, kéo lệch rồi thả (${pull.what.split(': ')[1] ?? 'thả ra để chạy'}); vật bật về chỗ cũ, kéo lại để đo lần nữa.`;
  if (BENCH_KNIFE.has(id)) return 'nắm tay cầm của KHÓA DAO trước bộ dụng cụ, gạt lưỡi đồng xuống đóng hẳn mạch; thả ra khóa tự bật mở.';
  if (BENCH_WATCH[id]) return 'chụm (nhấn) vào núm bấm của ĐỒNG HỒ BẤM GIÂY trên bàn để bắt đầu đo; đồng hồ chạy và số đo được ghi.';
  return 'cầm BÚT đặt trên SỔ THÍ NGHIỆM trước bộ dụng cụ, viết dọc hết dòng kẻ để ghi kết quả; buông ra bút về đầu dòng, dòng đã ghi lưu lại trong sổ.';
}

/** Bài thực hành SGK theo mã preset (`PHYS_LAB_<MÃ>` / `BIO_LAB_<MÃ>`); `file` = tệp mô hình chứa bộ dụng cụ. */
export function benchOf(presetId: string): {e: PhysExperiment; file: 'phys' | 'bio'} | null {
  const m = /^(PHYS|BIO)_LAB_(.+)$/.exec(presetId);
  if (!m) return null;
  const e = (m[1] === 'PHYS' ? PHYS_BY_ID : BIO_BY_ID)[m[2]];
  return e ? {e, file: m[1] === 'PHYS' ? 'phys' : 'bio'} : null;
}

/** Tab "Hướng dẫn" của bài thực hành SGK, suy ra từ chính khai báo của bài (bước làm, dụng cụ, câu hỏi sau thí nghiệm). */
export function benchManual(presetId: string): Manual | null {
  const b = benchOf(presetId);
  if (!b) return null;
  const {e} = b;
  return {
    goal: e.goal,
    tools: [
      `Trên bàn: ${e.apparatus}.`,
      ...e.sliders.map((p) => {
        const g = grabOf(e.id, p.key);
        const range = `từ ${p.min} đến ${p.max}${p.unit ? ` ${p.unit}` : ''}`;
        const pp = PARAM_PICK[e.id]?.[p.key];
        const pb = polarOf(e.id, p.key);
        const pl = BENCH_PULL[e.id];
        if (pl?.param === p.key) return `"${p.label}": không có núm — ${pl.what.split(':')[0]} kéo xa hay gần quyết định (${pl.means}); ${range}.`;
        if (pb)
          return pb.angle === p.key
            ? `"${p.label}": kéo lực kế đỏ hoặc xanh vòng quanh vòng nhẫn trên bảng từ, góc giữa hai lực kế là góc giữa hai lực (bước ${p.step}°, ${range}); đọc góc trên thước đo góc.`
            : `"${p.label}": chụm vào chốt ở đầu ngoài ${pb.arms.find((a) => a.F === p.key)?.what ?? 'lực kế'} rồi kéo trên bảng từ — kéo xa vòng nhẫn thì lò xo dãn, lực kế chỉ số lớn hơn (${range}); lực kế lục tự cân bằng và chỉ hợp lực.`;
        if (pp)
          return pp.mode === 'set'
            ? `Chọn "${p.label}" bằng vật thật: trên bàn bày ${pp.values!.map(pp.name).join('; ')}; chụm cầm một vật đặt vào ${pp.where} là chọn, vật đang dùng tự về chỗ cũ.`
            : `Chỉnh "${p.label}" bằng cách đếm vật thật: mỗi vật là một ${pp.one} chụm cầm từ đống trên bàn đặt vào ${pp.where} là cộng thêm, nhấc một vật ra là bớt đi; ${range}.`;
        return g
          ? `${g.what[0].toUpperCase()}${g.what.slice(1)}: chụm vào chính dụng cụ này rồi kéo để đổi "${p.label}" (${range}); trỏ đúng thì dụng cụ viền sáng.`
          : isTimeUnit(p.unit)
            ? `Đồng hồ hẹn giờ "${p.label}" (mép bàn phía trước, bên trái): chụm vào đồng hồ rồi kéo ngang để quay kim; ${range}.`
            : `Núm vặn "${p.label}" (mép bàn phía trước, cùng hàng với đồng hồ hẹn giờ): chụm vào núm rồi kéo ngang, sang phải là tăng, vạch trên núm chỉ trên thang chia; ${range}.`;
      }),
      ...(e.choices ?? []).map((c) => {
        const labels = c.options.map((o) => o[1]);
        if (SELECTOR[e.id]?.includes(c.key)) return `"${c.label}": công tắc xoay ở mép bàn phía trước; mỗi lần chụm là sang nấc kế tiếp (${labels.join('; ')}).`;
        return isToggle(labels)
          ? `Chọn "${c.label}": trên khay ở mép bàn có một vật (${labels[1]}); chụm cầm vật đó đặt vào dụng cụ là "${labels[1]}", nhấc ra để về khay là "${labels[0]}".`
          : `Chọn "${c.label}": trên khay ở mép bàn bày từng phương án (${labels.join('; ')}); chụm cầm một vật rồi đặt vào dụng cụ để chọn, vật đang chọn tự về khay.`;
      }),
      ...(b.file === 'phys' ? ['Dụng cụ tự chuyển động đúng theo quy luật của bài (xe lăn, bi rơi, con lắc đung đưa, dòng điện chạy, sóng lan…); vặn núm hoặc kéo bộ phận để đổi thông số thì chuyển động đổi theo ngay.'] : []),
      ...((BENCH_SETUP[e.id] ?? []).length ? [`CHUẨN BỊ (làm một lần): ${(BENCH_SETUP[e.id] ?? []).map((s, i) => `${i + 1}. ${s.label}`).join('; ')}. Mọi vật cần dùng đã bày trên bàn, trỏ vào vật nào thì vật đó viền sáng và hiện tên; việc nào phải làm trước thì cảnh sẽ nhắc.`] : []),
      ...(BENCH_SETUP[e.id] ?? []).flatMap((s, i) => (s.act ? [`${s.label}: ${actHow(e.id, i)}`] : [])),
      ...(e.columns.length ? [`LÀM thí nghiệm (sau khi chuẩn bị xong) — "${BENCH_ACTION[e.id] ?? 'Đo'}": ${doHow(e.id)} Mỗi lần làm, thí nghiệm chạy và một dòng số đo được ghi vào bảng ở tab Thao tác.`] : []),
    ],
    steps: e.steps.map((s) => ({do: s.text, why: ''})),
    conclude: e.questions.map((q) => q.why).join(' '),
  };
}
