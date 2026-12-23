import type {P, PresetParam, S, Shape} from '../../presets/types';

export type Row = Record<string, number>;

export interface Col {
  key: string;
  label: string;
  unit?: string;
  digits?: number;
  /** cột mã hóa (loại mẫu, có / không): tên hiện trong bảng thay cho con số */
  labels?: Record<number, string>;
}

export interface Result {
  key: string;
  label: string;
  value: number;
  unit?: string;
  digits?: number;
}

export interface PhysState {
  p: P;
  s: S;
  rows: Row[];
  /** số lần đã đo (dùng làm hạt giống nhiễu: mỗi lần đo cho số khác nhau nhưng lặp lại được) */
  count: number;
  /** hạt giống riêng của phiên đo: mỗi em ra bộ số khác nhau (không khai = 0: thao tác mẫu và kiểm thử luôn ra cùng số) */
  seed?: number;
}

export type PhysAction =
  | {type: 'set'; key: string; value: number}
  | {type: 'choose'; key: string; value: string}
  | {type: 'measure'}
  | {type: 'delete'; i: number}
  | {type: 'clear'};

export interface PhysCtx {
  rows: Row[];
  p: P;
  s: S;
  results: Record<string, number>;
  distinct: (key: string) => number;
}

export interface PhysExperiment {
  id: string;
  lesson: string;
  title: string;
  goal: string;
  hazards: string[];
  /** dụng cụ cần dùng, hiển thị cho học sinh */
  apparatus: string;
  sliders: PresetParam[];
  choices?: {key: string; label: string; options: [string, string][]; value: string}[];
  /** để trống = bài không đo (ví dụ an toàn phòng thực hành) */
  columns: Col[];
  /** một lần đo: giá trị thật cộng nhiễu ngẫu nhiên, làm tròn theo độ chia nhỏ nhất của dụng cụ */
  measure: (p: P, s: S, rng: () => number, n: number) => Row;
  /**
   * điều kiện phải giữ nguyên trong MỘT loạt đo (bề mặt, lò xo, điện trở, khối lượng xe…): khoá của `choices` hoặc `sliders`.
   * Mỗi dòng nhớ điều kiện lúc đo; bước làm, kết quả và đồ thị chỉ tính các dòng cùng điều kiện đang chọn, không trộn hai loạt.
   */
  series?: string;
  /** nội dung tờ hướng dẫn phải đọc, theo khoá của lựa chọn "Đã đọc…" */
  reading?: Record<string, string[]>;
  /** dụng cụ chưa ở trạng thái đọc được số (thanh chưa thăng bằng, dây chưa có sóng dừng…): câu nói vì sao; null = đo được */
  block?: (p: P, s: S) => string | null;
  viewBox: [number, number];
  scene: (p: P, s: S, last: Row | null) => Shape[];
  results: (rows: Row[], p: P, s: S) => Result[];
  chart?: {x: string; y: string; xLabel: string; yLabel: string; fit: boolean};
  /** nhận xét kết quả so với giá trị chuẩn (chỉ hiện khi học sinh bấm kiểm tra) */
  verdict: (c: PhysCtx) => {ok: boolean; text: string};
  steps: {text: string; done: (c: PhysCtx) => boolean}[];
  questions: {q: string; options: string[]; answer: number; why: string}[];
  keywords: RegExp;
  examples: string[];
  /** thao tác mẫu: dùng cho kiểm thử và nút "Xem thao tác mẫu" */
  script: PhysAction[];
}
