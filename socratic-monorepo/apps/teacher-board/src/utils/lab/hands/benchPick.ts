/**
 * CHỌN phương án bằng cách CẦM VẬT THẬT: mỗi phương án của một lựa chọn là một vật trên khay ở mép bàn
 * (lọ thuốc thử, tiêu bản, điện trở, cuộn dây, lò xo, tấm bề mặt, âm thoa, thẻ…); học sinh chụm cầm một vật rồi đặt vào chỗ dùng (chỗ dùng ở dụng cụ).
 * Vật được đặt là phương án đang chọn, vật trước đó tự về khay. Lựa chọn kiểu "có / không" ("Chưa / Rồi", "Không thêm / Thêm…") chỉ có MỘT vật:
 * đặt vào là "có", nhấc ra / để trên khay là "không". Chỉ dùng cử chỉ 2D của webcam thường (chụm, kéo, buông).
 */
export type PickProp = 'watch' | 'bottle' | 'slide' | 'resistor' | 'coil' | 'spring' | 'plate' | 'card' | 'fork' | 'jar' | 'ruler' | 'caliper' | 'objective' | 'paper' | 'pot' | 'frog' | 'butterfly' | 'grasshopper' | 'foil' | 'fish' | 'sample' | 'packet' | 'stack' | 'strip' | 'weight' | 'jug' | 'ice' | 'disc' | 'weed';

/** vật dùng cho từng lựa chọn (mã bài → khoá lựa chọn); lựa chọn không có ở đây dùng thẻ đứng có nhãn */
export const PICK_PROP: Record<string, Record<string, PickProp | PickProp[]>> = {
  ERROR_MEASURE: {inst: ['ruler', 'caliper']},
  SPEED: {timer: 'watch'},
  FREE_FALL_G: {timer: 'watch'},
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
/** lựa chọn là NẤC trên một máy (không phải vật rời): công tắc xoay ở mép bàn, chụm một lần sang nấc kế tiếp */
export const SELECTOR: Record<string, string[]> = {SOUND_SPEED: ['f']};
/** lựa chọn mà BỘ DỤNG CỤ đã thể hiện vật đang dùng (lò xo treo trên giá, cuộn dây trên đế…): vật nhỏ trên khay đặt vào là nhập vào bộ, không nằm chồng lên */
export const MERGED: Record<string, string[]> = {ERROR_MEASURE: ['inst'], HOOKE: ['spring'], FRICTION: ['surf'], OHM_LAW: ['res'], EM_INDUCTION: ['N'], TRANSFORMER: ['ratio'],
  BIOMOLECULES: ['sample'], CELL_OBSERVE: ['sample', 'obj'], PLASMOLYSIS: ['sol'], ENZYME: ['inh'], MITOSIS_SLIDE: ['sample'], YOGURT: ['st'], TRANSPIRATION: ['c'], LEAF_STARCH: ['dark', 'leaf'],
  SEED_RESPIRATION: ['g'], TROPISM: ['ty', 'grp'], APICAL_DOMINANCE: ['cut'], METAMORPHOSIS: ['sp'], PROPAGATION: ['m', 'tr'], DNA_EXTRACT: ['filter'], CHROMOSOME_MUTATION: ['sl'], MODIFICATION: ['g']};
/** cờ "Chưa / Rồi" do chính bước chuẩn bị đặt: làm xong bước `n` (đếm từ 0) thì cờ tự thành "Rồi" và không còn vật để đặt */
export const AUTO_FLAG: Record<string, Record<string, number>> = {
  DNA_EXTRACT: {grind: 0, lysis: 1},
  MITOSIS_SLIDE: {stain: 0},
};
export function pickProp(expId: string, key: string, opt = 0): PickProp {
  const v = PICK_PROP[expId]?.[key];
  return Array.isArray(v) ? v[Math.min(opt, v.length - 1)] : v ?? 'card';
}

/** lựa chọn kiểu có / không: hai phương án mà phương án đầu là "chưa làm / không thêm" hoặc dụng cụ gắn sẵn trên giá (cổng quang) */
export const isToggle = (labels: string[]): boolean => labels.length === 2 && /^(chưa|không thêm|cổng quang)/i.test(labels[0]);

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
 *  - `set`: mỗi vật là MỘT giá trị (lọ đệm pH 5, xấp 100 phiếu, dải giấy kẻ vạch đích 8 cm): đặt vật vào chỗ dùng là chọn giá trị đó, vật cũ về khay.
 *  - `count`: mỗi vật là MỘT đơn vị (một con cá, một mẩu mẫu 5 g, một gói phân 25 kg/ha): giá trị = số vật đang nằm ở chỗ dùng × `unit`
 *    (không nhỏ hơn min của thông số); đặt thêm một vật là cộng, nhấc một vật ra là trừ — như thả từng con cá vào bể, đặt từng mẩu lên đĩa cân.
 * `from`: chỗ bày vật lúc đầu (giữa hàng / đống), `at`: chỗ dùng, `box`: count — nửa bề rộng (x, z) vùng rải vật ở chỗ dùng. Hệ bộ dụng cụ.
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
  /** set: cỡ của vật theo giá trị (lát cắt thân cây theo đường kính) */
  size?: (v: number) => number;
  /** set: đặt xong thì vật nhập vào dụng cụ (dải giấy treo trong ống đong do cảnh vẽ), không nằm lại bên cạnh */
  merged?: boolean;
  /** bước chuẩn bị phải xong trước khi dùng vật (thả cá sau khi bể đã có nước) */
  after?: number;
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
const vn = (v: number) => (Math.round(v * 100) / 100).toLocaleString('vi-VN');
export const PARAM_PICK: Record<string, Record<string, ParamPick>> = {
  ENZYME: {pH: {prop: 'bottle', mode: 'set', values: [3, 5, 7, 9, 11], name: (v) => `Đệm pH ${v}`, where: 'giá ống trong bể', from: [-0.3, 0, 0.95], at: [0.1, 0.25, 0.55], tint: phTint}},
  VIRUS_SURVEY: {n: {prop: 'stack', mode: 'set', values: [20, 50, 100, 150, 200], name: (v) => `Xấp ${v} phiếu`, where: 'bàn tổng hợp', from: [-1.0, 0, 0.95], at: [1.7, 0.2, -0.3], grow: true}},
  PIGMENT: {ds: {prop: 'strip', mode: 'set', values: [4, 6, 8, 10], name: (v) => `Giấy kẻ vạch ${v} cm`, where: 'miệng ống đong dung môi', from: [-0.2, 0, 0.95], at: [0.8, 0.35, 0.35], merged: true}},
  DNA_EXTRACT: {mass: {prop: 'sample', mode: 'count', unit: 5, n: 10, one: 'mẩu gan gà 5 g trên đĩa nhỏ', name: (v) => `Cân: ${v} g`, where: 'khay của cân điện tử', from: [-1.2, 0, 1.0], at: [-1.2, BALANCE.pan[1], 0.45], box: [0.125, 0.12], scale: true}},
  // NEWTON2: khối lượng hệ (xe + quả cân treo) = 0,3 kg + từng quả gia trọng 100 g chồng lên xe (đi theo xe khi xe chạy); lực kéo = móc 10 g + từng quả 10 g
  NEWTON2: {
    m: {prop: 'weight', mode: 'count', unit: 0.1, base: 0.3, n: 5, stack: 0.045, ride: 2, one: 'quả gia trọng 100 g', name: (v) => `Khối lượng hệ (xe + quả cân treo): ${vn(v)} kg`, where: 'mặt xe lăn', from: [-1.0, 0, 1.0], at: [-1.78, 1.12, 0], box: [0, 0]},
    F: {prop: 'weight', mode: 'count', unit: 0.1, base: 0.1, n: 4, stack: 0.045, ride: 1, one: 'quả cân 10 g (0,1 N)', name: (v) => `Lực kéo F: ${vn(v)} N`, where: 'móc treo ở đầu dây', from: [0.6, 0, 1.0], at: [2.44, 0.69, 0], box: [0, 0]},
  },
  FRICTION: {m: {prop: 'weight', mode: 'count', unit: 0.2, base: 0.2, n: 4, stack: 0.045, ride: 2, one: 'quả cân 200 g', name: (v) => `Khối gỗ + quả cân: ${vn(v)} kg`, where: 'mặt khối gỗ', from: [1.6, 0, 1.0], at: [-0.8, 0.36, 0], box: [0, 0]}},
  HOOKE: {m: {prop: 'weight', mode: 'count', unit: 0.05, base: 0.05, n: 5, stack: 0.045, ride: 2, one: 'quả cân 50 g', name: (v) => `Đang treo: ${Math.round(v * 1000)} g`, where: 'móc treo dưới lò xo', from: [-1.0, 0, 0.9], at: [0, 1.26, -0.2], box: [0, 0]}},
  LEVER_MOMENT: {
    m1: {prop: 'weight', mode: 'count', unit: 0.1, base: 0.1, n: 4, stack: 0.045, ride: 1, one: 'quả cân 100 g', name: (v) => `m₁ = ${vn(v)} kg`, where: 'móc cân bên trái', from: [-1.4, 0, 1.0], at: [0, 1.2, 0], box: [0, 0]},
    m2: {prop: 'weight', mode: 'count', unit: 0.1, base: 0.1, n: 4, stack: 0.045, ride: 3, one: 'quả cân 100 g', name: (v) => `m₂ = ${vn(v)} kg`, where: 'móc cân bên phải', from: [1.0, 0, 1.0], at: [1.2, 1.2, 0], box: [0, 0]},
  },
  LATENT_HEAT_FUSION: {
    mi: {prop: 'ice', mode: 'count', unit: 10, n: 6, one: 'viên nước đá 10 g', name: (v) => `Trên cân: ${v} g nước đá`, where: 'đĩa cân', from: [1.0, 0, 1.1], at: [2.0, 0.26, 0], box: [0.14, 0.1]},
    T1: {prop: 'jug', mode: 'set', values: [40, 50, 60, 70], name: (v) => `Nước ${v} °C`, where: 'chỗ cạnh nhiệt lượng kế', from: [-1.45, 0, 1.15], at: [-0.3, 0.2, 0.4], tint: (v) => ({40: '#BFE0F0', 50: '#E3D9C9', 60: '#EDC2A0', 70: '#EFA27C'})[v] ?? '#BFE0F0'},
  },
  MODIFICATION: {N: {prop: 'packet', mode: 'count', unit: 25, n: 8, one: 'gói phân đạm đủ bón 25 kg/ha', name: (v) => `Đã bón ${v} kg/ha`, where: 'hàng chậu', from: [-0.5, 0, 1.0], at: [-1.4, 0.05, 0.05], box: [0.9, 0.05]}},
  TREE_AGE: {D: {prop: 'disc', mode: 'set', values: [10, 20, 30, 40, 50, 60], name: (v) => `Lát cắt thân ${v} cm`, where: 'tấm gỗ kê', from: [-0.45, 0, 1.25], at: [0, 0.05, 0], size: (v) => (v * 0.0065) / 0.31}},
  MINI_ECOSYSTEM: {
    pl: {prop: 'weed', mode: 'count', unit: 1, n: 10, after: 1, one: 'cụm rong', name: (v) => `Trong bể: ${v} cụm rong`, where: 'đáy bể', from: [-1.7, 0, 1.0], at: [-0.5, 0.1, -0.12], box: [0.95, 0.24]},
    fi: {after: 1, prop: 'fish', mode: 'count', unit: 1, n: 10, one: 'con cá nhỏ', name: (v) => `Trong bể: ${v} cá`, where: 'bể kính', from: [1.0, 0, 0.95], at: [-0.5, 0.45, 0.1], box: [0.85, 0.22]},
  },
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

/** nhãn ngắn của vật trên khay: quá 18 kí tự thì bỏ phần chú thêm sau dấu phẩy / ngoặc, còn dài nữa mới cắt */
export const trayLabel = (label: string): string => {
  const main = label.length > 18 ? label.split(/, | \(/)[0] : label;
  return main.length > 18 ? `${main.slice(0, 17).trimEnd()}…` : main;
};
