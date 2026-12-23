import type {SimParam} from '../../utils/lab/hands/sims/types';

/** Vị trí dụng cụ đang kéo → giá trị tham số: kẹp trong khoảng cho phép, làm tròn tới số lẻ đọc được trên thước (0,1). */
export const fromDrag = (p: SimParam, x: number): number => Math.round(Math.min(p.max, Math.max(p.min, x)) * 10) / 10;

/** Laser ở (dx, dz) so với tâm bảng chia độ → góc tới (độ) và tia đi từ phía nào: phía trước (dz > 0) là phía khối bán trụ. */
export const sideOf = (dx: number, dz: number): {i: number; out: boolean} => ({i: Math.round((Math.atan2(Math.max(0, -dx), Math.abs(dz)) * 1800) / Math.PI) / 10, out: dz > 0});
