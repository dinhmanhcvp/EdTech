/**
 * Mô hình khai báo HOÀN TOÀN bằng dữ liệu (JSON): một bộ tham số và biến tính toán dùng chung cho hình 2D và cảnh 3D.
 * Mọi chỗ kiểu `Expr` là số hoặc chuỗi biểu thức (utils/mathExpr) theo tên tham số / biến. Không có mã.
 * Thiết kế: docs/superpowers/specs/2026-12-20-agent-dung-mo-hinh-design.md.
 */
import type {PresetParam} from '../presets/types';

export type Expr = number | string;
export type V3 = [Expr, Expr, Expr];

export interface UserModelSpec {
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
  params: PresetParam[];
  /** tính theo thứ tự khai báo; biến sau được dùng biến trước */
  vars: Record<string, string>;
  predict: string;
  see?: string;
  note?: string;
  view2d: {viewBox: [number, number]; shapes: Record<string, unknown>[]};
  /** công thức dựng cho tools/lab-models/from_spec.py */
  build: {assemblies: {name: string; origin?: number[]; ops: Record<string, unknown>[]}[]; camera?: unknown};
  view3d: {
    dist: number;
    target: [number, number, number];
    bind: {node: string; position?: V3; scale?: V3; rotationZ?: Expr}[];
    arrows?: {color: string; from: V3; to: V3; label?: string}[];
    labels?: {at: V3; text: string}[];
  };
  parts: {node: string; label: string; body: string; facts?: [string, string][]}[];
  /** hiện tượng xảy ra khi `when` > 0 */
  phenomena: {when: string; text: string; node?: string}[];
  readouts: {label: string; expr: string; unit?: string}[];
  checks: {set: Record<string, number>; expect: string; equals: number}[];
  sources: {url: string; quote: string; supports: string}[];
  assumptions: string[];
}
