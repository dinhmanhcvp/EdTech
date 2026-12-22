import {PRESETS} from '../presets';
import {compileModel, presetIdOf} from './compile';
import press from './mayEpThuyLuc.json';
import type {UserModelSpec} from './types';

/** Bản nháp kèm theo mã (đợt 1). Đợt 2: mô hình đã duyệt tải từ hub rồi đăng ký bằng cùng hàm này. */
export const DRAFT_MODELS: Record<string, UserModelSpec> = {[press.id]: press as unknown as UserModelSpec};

/** Thêm vào cuối PRESETS (preset gốc luôn được thử trước); trả mã mô phỏng. */
export function registerUserModel(spec: UserModelSpec): string {
  const id = presetIdOf(spec);
  PRESETS[id] = compileModel(spec);
  return id;
}
