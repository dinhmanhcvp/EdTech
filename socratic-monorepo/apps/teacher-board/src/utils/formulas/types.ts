import type {P, S, Shape} from '../presets/types';

/**
 * CÔNG THỨC LIÊN QUAN của một mô hình trực quan (nút "Lý thuyết").
 * Mỗi mô hình khai báo bằng DỮ LIỆU: các dòng công thức (LaTeX, đại lượng bọc bằng `t(id, tex)`), lời giải thích và giá trị sống của từng đại lượng,
 * và đối tượng trên hình cần làm nổi. Thành phần `TheoryPanel` (engines/families) dùng chung cho mọi họ engine.
 */

/** Trạng thái hiện tại của mô hình: tham số (thanh trượt, công tắc), lựa chọn, thời gian mô phỏng. */
export interface FCtx {
  p: P;
  s: S;
  t: number;
  /** SCENE_LAB: các hình đang vẽ (để chọn đúng hình cần làm nổi theo màu/chữ thay vì tính lại tọa độ) */
  shapes?: Shape[];
}

/** Giá trị số sống của một đại lượng: `n` đã tính từ thanh trượt; `sub` = phép thay số bằng LaTeX (tùy chọn). */
export interface FVal {
  n: number | string;
  unit?: string;
  sub?: string;
}

export interface FTerm {
  /** tên đại lượng/cụm, ngắn: "Thành phần thẳng đứng của v₀" */
  name: string;
  /** lời giải thích đúng khoa học, 1–3 câu, cho học sinh THPT */
  say: string;
  /** giá trị tính từ trạng thái hiện tại; null = chưa xác định (vd. chia cho 0) */
  val?: (c: FCtx) => FVal | null;
  /** id các đối tượng trên hình cần làm nổi (khóa của `marks`); [] = không có đối tượng riêng (hệ số số học) */
  hl: string[];
}

export interface FLine {
  /** tiêu đề nhỏ phía trên dòng ("Vận tốc theo phương thẳng đứng") */
  title?: string;
  /** LaTeX; đại lượng bọc bằng `t(id, tex)` */
  tex: string;
  /** chỉ hiện khi đúng (vd. chỉ khi đang chọn một chế độ của mô hình); mặc định luôn hiện */
  when?: (c: FCtx) => boolean;
}

/** Bộ công thức của một mô hình; `M` = kiểu hình làm nổi của họ engine (SCENE_LAB: Shape[]). */
export interface Theory<M = Shape[]> {
  lines: FLine[];
  terms: Record<string, FTerm>;
  /** id đối tượng → hình làm nổi, tính lại theo trạng thái hiện tại */
  marks: Record<string, (c: FCtx) => M>;
  /** một câu nhắc cách đọc, hiện ở đầu khung (tùy chọn) */
  intro?: string;
}

/** Hình làm nổi trên đồ thị của CURVE_LAB / FEEDBACK_SYSTEM: tọa độ theo ĐƠN VỊ DỮ LIỆU của trục. */
export type ChartMark =
  | {k: 'curve'; id: string}
  | {k: 'vline'; x: number; label?: string}
  | {k: 'hline'; y: number; label?: string}
  | {k: 'pt'; x: number; y: number; label?: string}
  | {k: 'seg'; x0: number; y0: number; x1: number; y1: number; label?: string; arrow?: boolean; dash?: boolean}
  | {k: 'band'; x0?: number; x1?: number; y0?: number; y1?: number; label?: string}
  | {k: 'area'; id: string; x0: number; x1: number; to?: number};

/** Hình làm nổi của TRIAL_LAB: thanh kết quả và các đường trên đồ thị tần suất tích lũy. */
export type TrialMark = {k: 'bar'; i: number} | {k: 'theory'; i: number} | {k: 'freq'; i: number} | {k: 'count'};

/**
 * Hình làm nổi của engine vẽ bằng canvas (ném xiên, con lắc, RLC…): hàm vẽ trực tiếp lên canvas; `L` = số đo hình học và trạng thái tức thời do engine công bố
 * (tọa độ điểm đặt, tỉ lệ, thời gian bay…). Engine gọi mỗi khung hình sau khi vẽ xong cảnh gốc.
 */
export type CanvasMark = (g: CanvasRenderingContext2D, L: Record<string, number>) => void;
