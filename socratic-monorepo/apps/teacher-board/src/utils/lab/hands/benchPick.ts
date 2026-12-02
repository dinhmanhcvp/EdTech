/**
 * CHỌN phương án bằng cách CẦM VẬT THẬT (thay cho vòng vàng "chạm để đổi"): mỗi phương án của một lựa chọn là một vật trên khay ở mép bàn
 * (lọ thuốc thử, tiêu bản, điện trở, cuộn dây, lò xo, tấm bề mặt, âm thoa, thẻ…); học sinh chụm cầm một vật rồi đặt vào chỗ dùng (vòng vàng ở dụng cụ).
 * Vật được đặt là phương án đang chọn, vật trước đó tự về khay. Lựa chọn kiểu "có / không" ("Chưa / Rồi", "Không thêm / Thêm…") chỉ có MỘT vật:
 * đặt vào là "có", nhấc ra / để trên khay là "không". Chỉ dùng cử chỉ 2D của webcam thường (chụm, kéo, buông).
 */
export type PickProp = 'bottle' | 'slide' | 'resistor' | 'coil' | 'spring' | 'plate' | 'card' | 'fork' | 'jar' | 'ruler' | 'caliper' | 'objective' | 'paper' | 'pot' | 'frog' | 'butterfly' | 'grasshopper' | 'foil' | 'fish' | 'sample' | 'packet' | 'stack' | 'strip' | 'weight';

/** vật dùng cho từng lựa chọn (mã bài → khoá lựa chọn); lựa chọn không có ở đây dùng thẻ đứng có nhãn */
export const PICK_PROP: Record<string, Record<string, PickProp | PickProp[]>> = {
  ERROR_MEASURE: {inst: ['ruler', 'caliper']},
  COLLISION_MOMENTUM: {type: ['spring', 'plate']},
  SOUND_FREQUENCY: {fork: 'fork'},
  FRICTION: {surf: 'plate'},
  HOOKE: {spring: 'spring'},
  OHM_LAW: {res: 'resistor'},
  CAPACITOR_RC: {R: 'resistor'},
  EM_INDUCTION: {N: 'coil'},
  TRANSFORMER: {ratio: 'coil'},
  SAFETY: {r1: 'paper', r2: 'paper', r3: 'paper'},
  BIOMOLECULES: {sample: 'bottle', reagent: 'bottle'},
  CELL_OBSERVE: {sample: 'slide', obj: 'objective'},
  PLASMOLYSIS: {sol: 'bottle'},
  ENZYME: {inh: 'bottle'},
  MITOSIS_SLIDE: {sample: 'slide', stain: 'bottle'},
  YOGURT: {st: 'jar'},
  VIRUS_SURVEY: {d: 'paper'},
  TRANSPIRATION: {c: 'pot'},
  PIGMENT: {b: 'paper'},
  LEAF_STARCH: {dark: 'pot', leaf: ['pot', 'foil']},
  SEED_RESPIRATION: {g: 'jar'},
  TROPISM: {ty: 'pot', grp: 'pot'},
  APICAL_DOMINANCE: {cut: 'pot'},
  METAMORPHOSIS: {sp: ['frog', 'butterfly', 'grasshopper']},
  PROPAGATION: {m: 'pot', tr: 'pot'},
  DNA_EXTRACT: {eth: 'bottle', filter: 'paper'},
  CHROMOSOME_MUTATION: {sl: 'slide'},
  MODIFICATION: {g: 'pot'},
  QUADRAT: {site: 'paper'},
  COMMUNITY: {site: 'paper'},
};
/** cờ "Chưa / Rồi" do chính bước chuẩn bị đặt: làm xong bước `n` (đếm từ 0) thì cờ tự thành "Rồi" và không còn vật để đặt */
export const AUTO_FLAG: Record<string, Record<string, number>> = {
  DNA_EXTRACT: {grind: 0, lysis: 1},
  MITOSIS_SLIDE: {stain: 0},
};
export function pickProp(expId: string, key: string, opt = 0): PickProp {
  const v = PICK_PROP[expId]?.[key];
  return Array.isArray(v) ? v[Math.min(opt, v.length - 1)] : v ?? 'card';
}

/** lựa chọn kiểu có / không: hai phương án mà phương án đầu là "chưa làm / không thêm" */
export const isToggle = (labels: string[]): boolean => labels.length === 2 && /^(chưa|không thêm)/i.test(labels[0]);

/** bảng màu của các phương án (tô lên vật liệu `tint` của vật): cam, tím, lục, lam, đỏ, lơ */
export const TINTS = ['#E8A03A', '#7A3FB0', '#3F8F3A', '#2B6BD6', '#C4261A', '#17A2B8', '#8A6A3A'];
/** màu riêng cho các phương án có nghĩa màu sắc rõ (mẫu thử, tấm bề mặt…); không khớp thì lấy theo thứ tự */
export function tintOf(label: string, index: number): string {
  const l = label.toLowerCase();
  const by: [RegExp, string][] = [
    [/iodine|lugol/, '#8A4A12'], [/benedict/, '#2B6BD6'], [/biuret/, '#7A3FB0'], [/sudan/, '#C4261A'],
    [/nước cất|đối chứng/, '#CFE6F5'], [/nho/, '#7A2E6B'], [/khoai/, '#E8D9A8'], [/trứng/, '#F2EBD0'], [/dầu/, '#E3B341'],
    [/nacl/, '#DDE6EE'], [/cuso/, '#2B8AD6'], [/gỗ/, '#9A6B3A'], [/kính/, '#BFE3F2'], [/cao su/, '#2B2F3A'],
    [/cồn.*lạnh|để lạnh/, '#9ED0F0'], [/cồn/, '#E6F0F5'], [/orcein|nhuộm/, '#C0392B'],
  ];
  return by.find(([re]) => re.test(l))?.[1] ?? TINTS[index % TINTS.length];
}

/**
 * Xếp các vật của mọi lựa chọn thành một hàng trên khay: `groups[i]` = số vật của lựa chọn i. Trả về x (hệ bộ dụng cụ) của từng vật theo nhóm;
 * các nhóm cách nhau `gap`, vật cách nhau `step` (co lại cho vừa `width` nếu quá chật), cả hàng căn giữa.
 */
export function trayLayout(groups: number[], width = 5.6, gap = 0.4, maxStep = 0.7): number[][] {
  const items = groups.reduce((a, b) => a + b, 0);
  const G = groups.filter((g) => g > 0).length;
  if (!items) return groups.map(() => []);
  // bề rộng cả hàng = (số vật − 1) bước + (số nhóm − 1) khe; khe là khoảng cách THÊM giữa hai nhóm
  const step = items > 1 ? Math.min(maxStep, (width - (G - 1) * gap) / (items - 1)) : maxStep;
  let x = -((items - 1) * step + (G - 1) * gap) / 2;
  return groups.map((g) => {
    const row = Array.from({length: g}, (_, i) => x + i * step);
    if (g) x += g * step + gap;
    return row;
  });
}

/**
 * THÔNG SỐ SỐ chỉnh bằng VẬT THẬT (thay cho cần gạt cam trên rãnh ở các bài Sinh): thông số vẫn là `live.st.p[key]` như cũ, chỉ cách đổi là cầm vật.
 *  - `set`: mỗi vật là MỘT giá trị (lọ đệm pH 5, xấp 100 phiếu, dải giấy kẻ vạch đích 8 cm): đặt vật vào vòng vàng là chọn giá trị đó, vật cũ về khay.
 *  - `count`: mỗi vật là MỘT đơn vị (một con cá, một mẩu mẫu 5 g, một gói phân 25 kg/ha): giá trị = số vật đang nằm ở chỗ dùng × `unit`
 *    (không nhỏ hơn min của thông số); đặt thêm một vật là cộng, nhấc một vật ra là trừ — như thả từng con cá vào bể, đặt từng mẩu lên đĩa cân.
 * `from`: chỗ bày vật lúc đầu (giữa hàng / đống), `at`: chỗ dùng (vòng vàng), `box`: count — nửa bề rộng (x, z) vùng rải vật ở chỗ dùng. Hệ bộ dụng cụ.
 */
export interface ParamPick {
  prop: PickProp;
  mode: 'set' | 'count';
  /** set: các giá trị có vật */
  values?: number[];
  /** count: giá trị của một vật; `n` = số vật có */
  unit?: number;
  n?: number;
  /** nhãn của một vật (set) / của chỗ dùng (count, theo giá trị hiện tại) */
  name: (v: number) => string;
  /** count: một vật là gì (cho hướng dẫn) */
  one?: string;
  /** tên chỗ dùng, cho hướng dẫn */
  where: string;
  from: [number, number, number];
  at: [number, number, number];
  box?: [number, number];
  /** set: co giãn dọc vật theo giá trị (xấp phiếu dày theo số phiếu) */
  grow?: boolean;
  /** set: tô màu vật theo giá trị (lọ đệm: chỉ thị vạn năng đỏ → tím) */
  tint?: (v: number) => string;
  /** count: giá trị khi chưa đặt vật nào (khối lượng riêng của xe lăn): giá trị = base + số vật × unit */
  base?: number;
  /** count: vật CHỒNG lên nhau theo chiều cao này (quả gia trọng có rãnh) thay vì rải trên lưới */
  stack?: number;
  /** count: chỗ dùng nằm trên phần động `Mov_<MÃ>_<ride>` (xe lăn): vật đặt lên đi theo phần động khi nó chạy */
  ride?: number;
  /** count: chỗ dùng là khay của CÂN ĐIỆN TỬ (`Prop_balance`, cảnh dựng cân dưới `at`): màn hình cân hiện tổng khối lượng các vật trên khay */
  scale?: boolean;
}
/** cân điện tử `Prop_balance` (bench_props.py): tâm đĩa lệch (0, −0,06) so với gốc cân; mặt trong khay cân cao 0,156; ô LCD nằm ngang */
export const BALANCE = {pan: [0, 0.156, -0.06] as const, lcd: {x: -0.09, y: 0.109, z: 0.2, w: 0.2, h: 0.07}};
/** màu chỉ thị vạn năng theo pH (đỏ acid → lục trung tính → tím kiềm) */
export const phTint = (ph: number): string => ['#D7301F', '#E8603A', '#F08C2E', '#E9C23A', '#9BC43A', '#3F9F48', '#2E8C8C', '#2B6BD6', '#4B3FB0', '#6A2E9E'][Math.max(0, Math.min(9, Math.round(ph) - 2))];
export const PARAM_PICK: Record<string, Record<string, ParamPick>> = {
  ENZYME: {pH: {prop: 'bottle', mode: 'set', values: [3, 5, 7, 9, 11], name: (v) => `Đệm pH ${v}`, where: 'giá ống trong bể (vòng vàng)', from: [-0.3, 0, 0.95], at: [-0.25, 0.25, 0.5], tint: phTint}},
  VIRUS_SURVEY: {n: {prop: 'stack', mode: 'set', values: [20, 50, 100, 150, 200], name: (v) => `Xấp ${v} phiếu`, where: 'bàn tổng hợp (vòng vàng)', from: [-1.0, 0, 0.95], at: [0.7, 0.35, -0.35], grow: true}},
  PIGMENT: {ds: {prop: 'strip', mode: 'set', values: [4, 6, 8, 10], name: (v) => `Giấy kẻ vạch ${v} cm`, where: 'miệng ống đong dung môi (vòng vàng)', from: [-0.2, 0, 0.95], at: [0.8, 0.35, 0.35]}},
  DNA_EXTRACT: {mass: {prop: 'sample', mode: 'count', unit: 5, n: 10, one: 'mẩu gan gà 5 g trên đĩa nhỏ', name: (v) => `Cân: ${v} g`, where: 'khay của cân điện tử (vòng vàng)', from: [-1.2, 0, 1.0], at: [-1.2, BALANCE.pan[1], 0.45], box: [0.125, 0.12], scale: true}},
  // NEWTON2: khối lượng xe = xe 0,3 kg + từng quả gia trọng 100 g chồng lên xe (đi theo xe khi xe chạy)
  NEWTON2: {m: {prop: 'weight', mode: 'count', unit: 0.1, base: 0.3, n: 5, stack: 0.045, ride: 2, one: 'quả gia trọng 100 g', name: (v) => `Xe + gia trọng: ${Math.round(v * 10) / 10} kg`, where: 'mặt xe lăn (vòng vàng)', from: [-0.6, 0, 1.0], at: [-1.78, 1.12, 0], box: [0, 0]}},
  MODIFICATION: {N: {prop: 'packet', mode: 'count', unit: 25, n: 8, one: 'gói phân đạm đủ bón 25 kg/ha', name: (v) => `Đã bón ${v} kg/ha`, where: 'hàng chậu (vòng vàng)', from: [-0.5, 0, 1.0], at: [0.9, 0.05, 0.5], box: [0.45, 0.1]}},
  MINI_ECOSYSTEM: {fi: {prop: 'fish', mode: 'count', unit: 1, n: 10, one: 'con cá nhỏ', name: (v) => `Trong bể: ${v} cá`, where: 'bể kính (vòng vàng)', from: [1.0, 0, 0.95], at: [-0.5, 0.45, 0.1], box: [0.85, 0.22]}},
};
/** count: số vật đang ở chỗ dùng ứng với giá trị v */
export const countOf = (pp: ParamPick, v: number): number => Math.max(0, Math.min(pp.n ?? 0, Math.round((v - (pp.base ?? 0)) / (pp.unit || 1))));
/** count: giá trị khi có `c` vật ở chỗ dùng, kẹp vào [min, max] của thông số (làm tròn để 0,3 + 3 × 0,1 không thành 0,6000000001) */
export const countValue = (pp: ParamPick, c: number, min: number, max: number): number => Math.min(max, Math.max(min, Math.round(((pp.base ?? 0) + c * (pp.unit || 1)) * 1e6) / 1e6));
/** set: giá trị có vật gần v nhất (vật được coi là đang đặt) */
export const nearestValue = (pp: ParamPick, v: number): number => (pp.values ?? [v]).reduce((a, b) => (Math.abs(b - v) < Math.abs(a - v) ? b : a));
/** count: chỗ của vật thứ i trong vùng rải ở chỗ dùng (lưới so le, không chồng nhau) */
export function countSpot(pp: ParamPick, i: number): [number, number, number] {
  if (pp.stack) return [pp.at[0], pp.at[1] + i * pp.stack, pp.at[2]];
  const [bx, bz] = pp.box ?? [0.2, 0.1];
  const n = Math.max(1, pp.n ?? 1);
  const cols = Math.ceil(Math.sqrt(n * (bx / Math.max(bz, 0.01))));
  const rows = Math.ceil(n / cols);
  const c = i % cols;
  const r = Math.floor(i / cols);
  const x = pp.at[0] - bx + (cols > 1 ? (2 * bx * c) / (cols - 1) : bx);
  const z = pp.at[2] - bz + (rows > 1 ? (2 * bz * r) / (rows - 1) : bz) + (c % 2 ? 0.02 : -0.02);
  return [x, pp.at[1], z];
}
