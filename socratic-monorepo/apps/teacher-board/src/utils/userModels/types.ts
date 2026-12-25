/**
 * Mô hình khai báo HOÀN TOÀN bằng dữ liệu (JSON), dựng trên các họ mô hình có sẵn của bảng (`family`). Không có mã.
 * Mọi chỗ kiểu `Expr` là số hoặc chuỗi biểu thức (utils/mathExpr) theo tên tham số / biến; họ SCENE_LAB có thêm `t` (giây), CURVE_LAB có thêm `x`.
 * Thiết kế: docs/superpowers/specs/2026-12-20-agent-dung-mo-hinh-design.md.
 */
import type {PresetParam, ProcessData} from '../presets/types';

export type Expr = number | string;
export type V3 = [Expr, Expr, Expr];

interface UserModelBase {
  /** địa chỉ GLB khi tải từ hub; không có = tệp kèm theo mã */
  glb?: string;
  schema: 1;
  id: string;
  engine: 'PHYSICS' | 'CHEMISTRY' | 'BIOLOGY' | 'MATH';
  title: string;
  subject: string;
  grade: number;
  /** chuỗi đã bỏ dấu, chữ thường (không phải regex) */
  keywords: string[];
  examples: string[];
  predict: string;
  see?: string;
  note?: string;
  sources: {url: string; quote: string; supports: string}[];
  assumptions: string[];
}
interface Computed {
  params: PresetParam[];
  /** tính theo thứ tự khai báo; biến sau được dùng biến trước */
  vars: Record<string, string>;
  readouts: {label: string; expr: string; unit?: string}[];
  /** phép thử số (SCENE_LAB: tại t = 0) */
  /** `equals`: số, hoặc phép tính theo số và thanh trượt (vd. "2*pi*sqrt(0.04/0.16)") để máy tính, AI hay tính nhẩm sai */
  checks: {set: Record<string, number>; expect: string; equals: Expr}[];
}

/** Họ CURVE_LAB: đồ thị một đại lượng theo x, kéo tham số thì đường đổi. `expr` dùng `x`, tham số và biến. */
export interface UserCurveSpec extends UserModelBase, Computed {
  family: 'CURVE_LAB';
  curve: {
    xLabel: string;
    yLabel: string;
    xRange: [Expr, Expr];
    yRange: [Expr, Expr];
    curves: {id: string; label: string; color: string; expr: string; dashed?: boolean}[];
  };
}
/**
 * Hình lấy từ kho vẽ sẵn (`art.ts`), dùng được trong `view2d.shapes` và trong `shapes` của vật / khung ở PROCESS_STEPS:
 * {"t":"art","art":"tree","x":120,"y":290,"h":110}. (x, y) là chỗ đặt gốc của hình; `scale` phóng quanh gốc; `o` độ mờ; `color` đổi màu chính;
 * `label` chữ khắc trên hình (hình nào có); còn lại là tham số riêng của hình. Ở SCENE_LAB mọi số đều nhận biểu thức.
 */
export interface ArtShape {
  t: 'art';
  art: string;
  x: Expr;
  y: Expr;
  scale?: Expr;
  o?: Expr;
  color?: string;
  label?: string;
  [arg: string]: Expr | undefined;
}
/** Họ PROCESS_STEPS: chuỗi bước / chu trình, các vật di chuyển, đổi hình, đổi nhãn theo bước (xem ProcessData). */
export interface UserProcessSpec extends UserModelBase {
  family: 'PROCESS_STEPS';
  process: Omit<ProcessData, 'note'>;
}
export type AnyUserModel = UserModelSpec | UserCurveSpec | UserProcessSpec;

/** Họ SCENE_LAB (mặc định): dụng cụ, thí nghiệm, cơ cấu – hình 2D và cảnh 3D cùng một bộ tham số. */
export interface UserModelSpec extends UserModelBase, Computed {
  family?: 'SCENE_LAB';
  /** cảnh 3D chưa đạt cổng máy: bảng chỉ mở hình 2D (vẫn cầm vật được), không có tệp GLB */
  only2d?: boolean;
  /** hiện tượng chạy theo thời gian: `t` tăng từ 0 đến `max` giây. `loop`: tuần hoàn, `t` tăng liên tục qua các vòng nên biểu thức phải tuần hoàn */
  time?: {max: number; loop?: boolean; autoplay?: boolean; label?: string; unit?: string};
  /** vật cầm được: rê vật thì thanh trượt `key` nhận giá trị đưa vật tới gần tay nhất. `at` = chỗ vật trên hình 2D, `at3` = chỗ vật trong cảnh 3D */
  grips: {key: string; name: string; at: [Expr, Expr]; at3: V3}[];
  view2d: {viewBox: [number, number]; shapes: Record<string, unknown>[]};
  /** công thức dựng cho tools/lab-models/from_spec.py */
  build: {assemblies: {name: string; origin?: number[]; ops: Record<string, unknown>[]}[]; camera?: unknown};
  view3d: {
    dist: number;
    target: [number, number, number];
    bind: {node: string; position?: V3; scale?: V3; rotationX?: Expr; rotationY?: Expr; rotationZ?: Expr}[];
    arrows?: {color: string; from: V3; to: V3; label?: string}[];
    labels?: {at: V3; text: string}[];
  };
  parts: {node: string; label: string; body: string; facts?: [string, string][]}[];
  /** hiện tượng xảy ra khi `when` > 0 */
  phenomena: {when: string; text: string; node?: string}[];
}
