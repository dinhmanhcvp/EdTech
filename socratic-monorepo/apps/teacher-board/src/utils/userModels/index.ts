import {PRESETS, fold} from '../presets';
import {compileModel, presetIdOf} from './compile';
import press from './mayEpThuyLuc.json';
import type {AnyUserModel, UserModelSpec} from './types';

/** Bản nháp kèm theo mã (đợt 1). Đợt 2: mô hình đã duyệt tải từ hub rồi đăng ký bằng cùng hàm này. */
export const DRAFT_MODELS: Record<string, UserModelSpec> = {[press.id]: press as unknown as UserModelSpec};

/** Thêm vào cuối PRESETS (preset gốc luôn được thử trước); trả mã mô phỏng. */
export function registerUserModel(spec: AnyUserModel): string {
  const id = presetIdOf(spec);
  PRESETS[id] = compileModel(spec);
  return id;
}

const words = (s: string) => fold(s).replace(/[^a-z0-9]+/g, ' ').trim();
/**
 * Câu trùng TRỌN tên đã nhờ dựng: mở đúng mô hình đó, trước cả bộ định tuyến gốc. Mô hình được dựng chính vì thầy cô thấy bảng
 * chọn sai cho câu này ("con lắc xoắn" → con lắc đơn); chỉ so trọn câu nên không lấy mất câu nào khác.
 */
export function userModelFor(text: string): string | null {
  const q = words(text);
  return Object.keys(PRESETS).find((id) => id.startsWith('USER_') && PRESETS[id].examples.some((e) => words(e) === q)) ?? null;
}
