import type {CurriculumLevel, SimulationBlueprint} from '@socratic/types';

/**
 * Preset = một mô phỏng mới khai báo bằng DỮ LIỆU, dùng chung một họ engine (engines/families).
 * Thêm mô phỏng: viết một PresetSpec trong utils/presets/<họ>.ts; định tuyến, widget, hướng dẫn và kiểm thử tự nhận.
 */
export type P = Record<string, number>;
/** điều kiện hiện theo lựa chọn: [khóa, các giá trị]; nhiều cặp thì phải đúng hết */
export type When = [string, string[]] | [string, string[]][];
export const conds = (w?: When): [string, string[]][] => (!w ? [] : typeof w[0] === 'string' ? [w as [string, string[]]] : (w as [string, string[]][]));
export const shown = (w: When | undefined, s: Record<string, string>) => conds(w).every(([k, list]) => list.includes(s[k]));

export interface PresetParam {
  key: string;
  label: string;
  unit?: string;
  min: number;
  max: number;
  step: number;
  value: number;
  /** chỉ hiện khi lựa chọn S[khóa] nằm trong danh sách */
  when?: When;
}

// ---------------------------------------------------------------- CURVE_LAB
export interface CurveData {
  xLabel: string;
  yLabel: string;
  xRange: [number, number] | ((p: P) => [number, number]);
  yRange: [number, number] | ((p: P) => [number, number]);
  params: PresetParam[];
  curves: {id: string; label: string; color: string; fn: (x: number, p: P) => number; dashed?: boolean}[];
  readouts?: {label: string; value: (p: P) => string}[];
  /**
   * Dải "ảnh thật" đặt dưới đồ thị, cùng trục x: màu và độ sáng tại mỗi x (ví dụ hệ vân giao thoa trên màn, đúng màu của bước sóng).
   * `color` trả màu #rrggbb, `level` trả độ sáng 0–1 (nền đen).
   */
  strip?: {label: string; color: (x: number, p: P) => string; level: (x: number, p: P) => number};
  note?: string;
  /** hiện tượng ngay lúc này kể cho HS không nhìn thấy hình (như `SceneData.tell`); x = chỗ con trỏ đang đứng trên trục ngang */
  tell?: (p: P, x: number) => string;
}

// ---------------------------------------------------------------- ANATOMY_FLOW
export interface AnatomyPart {
  id: string;
  label: string;
  /** đường SVG; bộ phận dạng ống chỉ có stroke */
  d: string;
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  labelAt: [number, number];
  title: string;
  body: string;
  facts?: [string, string][];
}
export interface AnatomyData {
  viewBox: [number, number];
  parts: AnatomyPart[];
  /** đường chảy có hạt chuyển động (thức ăn, máu, khí...) */
  flow?: {label: string; d: string; color: string};
  /** thứ tự các bộ phận khi bấm "đi theo" */
  tour?: string[];
  note?: string;
  /**
   * Tập bản đồ giải phẫu 3D nhiều bộ phận nhỏ (bộ xương, não, hệ cơ…): mô hình Blender `model`, mỗi bộ phận là nút `<prefix>_<id>`.
   * Giao diện thêm: danh sách bộ phận theo nhóm + ô tìm, rê để xem tên, bật tắt từng nhóm, tách rời, đổi hướng nhìn, trò "chỉ đúng bộ phận".
   */
  atlas?: AtlasSpec;
}
export interface AtlasSpec {
  model: string;
  prefix: string;
  groups: {id: string; label: string; ids: string[]}[];
  /** khoảng cách máy quay và điểm nhìn (toạ độ three.js của mô hình) */
  dist: number;
  target: [number, number, number];
  /** các hướng nhìn có nút bấm: [nhãn, góc ngang, góc cao] */
  views?: [string, number, number][];
  /** nhóm ẩn lúc đầu (vd. da mờ che bên ngoài) */
  hidden?: string[];
  /** nhóm trong mờ, không chạm chọn (vỏ cơ thể) */
  ghost?: string[];
  /** nút đổi chế độ xem riêng của mô hình (vd. não: nguyên vẹn / bổ dọc): [khóa, nhãn, các nút ẩn đi ở chế độ đó (hậu tố tên nút)] */
  modes?: {id: string; label: string; hideSuffix?: string; hideIds?: string[]}[];
  /** mô hình cao (người đứng): khung 3D dọc 4:5 thay cho khung ngang */
  tall?: boolean;
  /** hệ số nhân màu vật liệu (< 1 làm sẫm mô hình sáng màu như xương để nổi trên nền kem) */
  tone?: number;
  /** chọn một bộ phận thì các bộ phận khác trong mờ (cơ quan nằm lồng trong nhau) */
  xray?: boolean;
  /** hạt chạy dọc đường đi (dòng máu, xung thần kinh): toạ độ three.js của mô hình, màu từng dòng; `flowLabel` cho nút bật tắt */
  flows?: {pts: number[][]; color: string}[];
  flowLabel?: string;
  hint: string;
}

// ---------------------------------------------------------------- PROCESS_STEPS
export interface ProcessFrame {
  at: number;
  x: number;
  y: number;
  o?: number;
  label?: string;
  fill?: string;
  /** góc quay (độ, quanh gốc của vật) và hệ số phóng; chuyển mượt giữa các bước như x, y */
  rot?: number;
  scale?: number;
  /** thay bộ hình của vật `shapes` từ bước này (vd. NST dãn xoắn → co xoắn) */
  shapes?: Shape[];
  /** hình tự chuyển động theo giây (mưa, sóng, khói) thay cho `shapes`; `shapes` = lúc đứng yên */
  live?: (t: number) => Shape[];
}
export interface ProcessItem {
  id: string;
  /**
   * 'shapes': vật vẽ bằng hình của SCENE_LAB (`Shape[]`, tọa độ quanh gốc (0, 0) của vật, gốc đặt tại (x, y) của khung) —
   * dùng cho hình nhận ra được (NST có tâm động, thực khuẩn thể, chuỗi DNA, nơ-ron…); bộ dựng ở `presets/bioKit.ts`.
   */
  kind: 'rect' | 'circle' | 'pill' | 'text' | 'shapes';
  w?: number;
  h?: number;
  r?: number;
  fill: string;
  stroke?: string;
  label?: string;
  /** vật 'shapes': hình vẽ; nhãn (nếu có) đặt tại (lx, ly) tương đối gốc */
  shapes?: Shape[];
  live?: ProcessFrame['live'];
  lx?: number;
  ly?: number;
  /** căn chữ của nhãn ('text' mặc định 'start', vật khác 'middle') */
  anchor?: 'start' | 'middle' | 'end';
  size?: number;
  /** trạng thái từ bước `at` trở đi (giữ nguyên tới khung kế); trước khung đầu vật ẩn */
  frames: ProcessFrame[];
}
export interface ProcessData {
  viewBox: [number, number];
  /**
   * Bảng phấn: vật để cầm. Có `path` (mỗi bước một điểm): đưa vật dọc đường nét đứt, tới điểm nào thì quá trình tới bước đó.
   * Không có `path`: kéo vật sang phải là chạy tới, sang trái là chạy lùi. `item` = vật có sẵn trên hình (vòng cam bám theo nó); `token` = chữ trên quân cờ vẽ thêm
   */
  hold?: {name: string; item?: string; path?: [number, number][]; token?: string};
  steps: {title: string; body: string}[];
  items: ProcessItem[];
  note?: string;
}

// ---------------------------------------------------------------- FEEDBACK_SYSTEM
export type Phase = 'high' | 'ok' | 'low';
export interface FeedbackData {
  variable: {label: string; unit: string; setpoint: number; band: [number, number]; yRange: [number, number]};
  params: PresetParam[];
  toggles: {key: string; label: string; value: boolean}[];
  tMax: number;
  dt: number;
  timeUnit: string;
  eventAt: number;
  eventLabel: string;
  /** chuỗi giá trị lấy mẫu mỗi `dt`, độ dài tMax/dt + 1 */
  simulate: (p: P, on: Record<string, boolean>) => number[];
  /** bảng phấn: vật cầm kéo lên / xuống = tăng / giảm đại lượng đầu tiên của `params`; `flip`: kéo lên là giảm (nâng cốc nước = uống thêm = bớt mất nước) */
  hold: {name: string; icon: 'sugar' | 'water' | 'blood'; flip?: boolean};
  sense: string;
  states: Record<Phase, {control: string; effect: string; result: string}>;
  note?: string;
}

// ---------------------------------------------------------------- điều khiển chung (SCENE_LAB, TRIAL_LAB)
export type S = Record<string, string>;
export interface Controls {
  /** thanh trượt: giá trị số trong P */
  sliders?: PresetParam[];
  /** công tắc: 1/0 trong P */
  toggles?: {key: string; label: string; value: boolean; when?: [string, string[]]}[];
  /** chọn một: chuỗi trong S */
  choices?: {key: string; label: string; options: [string, string][]; value: string; when?: [string, string[]]}[];
  /** ô nhập chữ: chuỗi trong S */
  texts?: {key: string; label: string; value: string; maxLength?: number}[];
}

// ---------------------------------------------------------------- SCENE_LAB
/**
 * Tô chuyển sắc cho khối (thân xe, quả cân, thủy tinh, ngọn lửa…): `grad` = dãy màu #RRGGBB chia đều theo `gdir`
 * ('v' trên→dưới, mặc định; 'h' trái→phải; 'r' từ tâm ra). Có `grad` thì `fill` chỉ là màu dự phòng.
 */
export interface Paint {
  grad?: string[];
  gdir?: 'v' | 'h' | 'r';
  /** dấu điểm cầm của vật trên bảng phấn (xem `gripMark`, `SceneData.grip`) */
  grip?: boolean;
}
/**
 * Dấu cho phần che đáp số (`utils/problem/veil.ts`), mô hình không từ đề thì không dùng tới.
 * `vec`: mũi tên của một đại lượng vectơ (lực, vận tốc…), dài theo độ lớn; giá trị là đầu phải đứng yên khi đổi độ dài ('o' gốc, 'e' ngọn).
 * `aid`: nét dựng, vạch lưới chỉ có nghĩa khi hình đúng tỉ lệ → che thì bỏ (chữ thì thay bằng câu này). `tick`: số trên trục, [đơn vị của trục, trị].
 */
export type Shape =
  | {t: 'line'; x1: number; y1: number; x2: number; y2: number; stroke?: string; w?: number; dash?: string; arrow?: boolean; o?: number; vec?: 'o' | 'e'; aid?: true}
  | ({t: 'circle'; cx: number; cy: number; r: number; fill?: string; stroke?: string; w?: number; o?: number} & Paint)
  | ({t: 'rect'; x: number; y: number; w: number; h: number; fill?: string; stroke?: string; sw?: number; rx?: number; o?: number} & Paint)
  | ({t: 'poly'; pts: [number, number][]; fill?: string; stroke?: string; w?: number; close?: boolean; dash?: string; o?: number; aid?: true} & Paint)
  | ({t: 'path'; d: string; fill?: string; stroke?: string; w?: number; dash?: string; o?: number} & Paint)
  /** `halo: false`: bỏ viền sáng quanh chữ (chữ trên màn hình tối của dụng cụ, vd. số đọc trên dao động kí) */
  | {t: 'text'; x: number; y: number; s: string; size?: number; fill?: string; anchor?: 'start' | 'middle' | 'end'; bold?: boolean; rot?: number; halo?: boolean; tick?: [string, number]; aid?: string};

type GripAt = (p: P, s: S, t: number) => [number, number] | null;
/** một vật cầm được của mô hình (xem `SceneData.grip`) */
export interface Grip {
  /** đại lượng (thanh trượt) hoặc lựa chọn mà vật điều khiển; lựa chọn: vật đứng ở chỗ ứng với từng phương án, tay đưa tới đâu chọn cái đó */
  key: string;
  /** vật dời được hai chiều: đại lượng thứ hai (cần `at`) */
  key2?: string;
  /** tên vật, hiện cạnh vòng cam: "điểm M", "đỉnh C"… */
  name?: string;
  /** chỗ của vật ứng với từng giá trị (viewBox); null = lúc này không có vật. Hình tự co giãn theo giá trị thì cho đường đi cố định ở đây, còn chỗ vẽ thật ở `show` */
  at?: GripAt;
  /** chỗ vật thật sự đang vẽ, khi khác `at` */
  show?: GripAt;
  /** chỉ có vật này khi lựa chọn S[khóa] nằm trong danh sách; trùng `key` thì tay cũng chỉ chọn trong danh sách đó */
  when?: [string, string[]];
  /** vật là các thẻ của lựa chọn `key` xếp thành khay ngay dưới hình (cả bản 2D lẫn 3D): cầm thẻ đang chọn đưa sang thẻ khác */
  tray?: boolean;
  /** buông tay là chạy (thả viên bi) */
  release?: 'play';
}

export interface SceneData extends Controls {
  viewBox: [number, number];
  /** bài có cả hai bản nhưng hình phẳng dễ đọc hơn (sơ đồ, đồ thị, lực trong một mặt phẳng): mở sẵn 2D, nút 3D vẫn còn; 'only': chỉ xem 2D (bản 3D vẽ mũi tên đúng tỉ lệ, đo ra được số đang che) */
  flat?: boolean | 'only';
  /** dữ liệu cố định chỉ bản 3D cần, gộp vào các lựa chọn khi giao cho cảnh 3D */
  s3?: S;
  /** sân khấu: 'studio' (mặc định) nền xám kem mờ có lưới sàn, vật mờ có bóng; 'night' nền chàm sâu, nét phát sáng (thế giới vi mô, vũ trụ) */
  stage?: 'studio' | 'night' | 'glass';
  /** "Tự tay thử": việc học sinh làm với thanh trượt (câu lệnh ngắn) */
  tryIt?: string;
  /** "Em sẽ thấy": điều cần quan sát sau khi làm */
  see?: string;
  /**
   * có `time` thì hiện nút chạy và thanh thời gian; draw nhận t (giây mô phỏng).
   * `loop`: hiện tượng tuần hoàn / trạng thái dừng — thanh thời gian quay vòng về 0 nhưng draw nhận thời gian TĂNG LIÊN TỤC (t + số vòng × max)
   * nên hình không giật ở chỗ nối vòng; kéo tay thanh thời gian thì đếm lại từ vòng 0.
   */
  time?: {max: number; loop?: boolean; autoplay?: boolean; label?: string; unit?: string};
  /** hàm thuần: cùng (p, t, s) cho cùng hình */
  draw: (p: P, t: number, s: S) => Shape[];
  /** mô hình khai báo bằng dữ liệu (utils/userModels): cảnh 3D dựng từ GLB + biểu thức, thay cho cảnh viết tay trong Scenes3D */
  view3d?: import('../userModels/types').UserModelSpec;
  /** `when`: chỉ hiện (và chỉ đọc) số đo khi lựa chọn S[khóa] nằm trong danh sách, như thanh trượt */
  readouts?: {label: string; value: (p: P, t: number, s: S) => string; when?: [string, string[]]}[];
  /**
   * Hiện tượng NGAY LÚC NÀY, kể cho học sinh không nhìn thấy hình (hiện trên khung mô hình và đọc thành tiếng): cái gì ở đâu, đang đi về phía nào,
   * nhanh hay chậm, mạnh hay yếu, VÌ SAO như thế. 1–3 câu trọn nghĩa, không dựa vào màu hay "như hình", không đọc lại dãy số đo.
   * Phải đổi theo p, t, s: đổi thanh trượt làm hiện tượng khác đi thì lời cũng khác đi.
   */
  tell?: (p: P, t: number, s: S) => string;
  /** lời "Bản chất" ghép theo đúng thứ có trong hình vẽ tay; không có thì lấy lời trong kho `story` */
  why?: string;
  note?: string;
  /**
   * Vật cầm trên bảng phấn: vòng cam đặt đúng lên vật (lõi sắt, xe, quả lắc…); tay đặt trúng vòng rồi kéo → đại lượng `key` nhận giá trị
   * làm vật tới gần tay nhất. Vị trí vật: `at(p, s, t)` (toạ độ viewBox), không có thì lấy dấu `gripMark` mà `draw` đặt tại vật.
   * Bản 3D cầm vật `k.drag` của cảnh.
   */
  grip?: Grip & {
    /** vật cầm khác trên cùng hình (đỉnh thứ hai, bán kính…), hoặc vật của nội dung khác (`when`) */
    alt?: Grip[];
  };
  /** chạm vào hình (toạ độ viewBox): trả [khóa, giá trị mới] của một lựa chọn (chuỗi) hay đại lượng / công tắc (số); null = chỗ không chạm được */
  tap?: (x: number, y: number, p: P, s: S) => [string, number | string] | null;
  /** mọi nút chọn, công tắc đều có chỗ chạm ngay trên hình: khung hẹp thì ẩn hàng nút, dành chỗ cho cảnh */
  tapAll?: true;
  /** bộ công thức riêng khi cùng một mô hình mà vật khác bản chất (bi lăn, xe có bánh); không có thì theo mã mô hình */
  theory?: string;
}

// ---------------------------------------------------------------- TRIAL_LAB
export interface TrialData extends Controls {
  outcomes: (p: P, s: S) => {label: string; color: string}[];
  /** xác suất lí thuyết, cùng thứ tự outcomes, tổng 1 */
  theory: (p: P, s: S) => number[];
  /** một lần thử → chỉ số kết quả; rng() ∈ [0,1) */
  trial: (rng: () => number, p: P, s: S) => number;
  unit: string;
  /** bảng phấn: tên vật cầm mà lắc (vd. 'cốc xóc') */
  holdName: string;
  note?: string;
}

// ---------------------------------------------------------------- TABLE_LAB
export interface TableCell {
  id: string;
  label: string;
  sub?: string;
  row: number;
  col: number;
  group: string;
  title: string;
  body?: string;
  props?: Record<string, number | string>;
}
export interface TableData {
  cols: number;
  rows: number;
  groups: {id: string; label: string; color: string}[];
  /** thuộc tính số để tô màu theo gradient; mặc định tô theo nhóm */
  propDefs: {key: string; label: string; unit?: string; numeric?: boolean}[];
  cells: TableCell[];
  /** ô nhỏ (chữ ô nhỏ hơn) cho bảng dày như bảng mã 16×4 */
  dense?: boolean;
  note?: string;
}

// ---------------------------------------------------------------- CHEM_BENCH
export interface BenchData {
  /** mã bài thí nghiệm mở sẵn; null = tự do */
  experiment: string | null;
}

export interface PhysBenchData {
  experiment: string;
}

// ---------------------------------------------------------------- khai báo chung
interface Base {
  engine: SimulationBlueprint['engine'];
  title: string;
  question: string;
  level?: CurriculumLevel;
  /** viết trên chuỗi đã bỏ dấu, chữ thường */
  keywords: RegExp;
  /** câu mẫu: phải mở đúng mô phỏng; được kiểm tự động */
  examples: string[];
}
export type PresetSpec =
  | (Base & {family: 'CURVE_LAB'; data: CurveData})
  | (Base & {family: 'ANATOMY_FLOW'; data: AnatomyData})
  | (Base & {family: 'PROCESS_STEPS'; data: ProcessData})
  | (Base & {family: 'FEEDBACK_SYSTEM'; data: FeedbackData})
  | (Base & {family: 'SCENE_LAB'; data: SceneData})
  | (Base & {family: 'TRIAL_LAB'; data: TrialData})
  | (Base & {family: 'TABLE_LAB'; data: TableData})
  | (Base & {family: 'CHEM_BENCH'; data: BenchData})
  | (Base & {family: 'PHYS_BENCH'; data: PhysBenchData});
export type PresetFamily = PresetSpec['family'];
