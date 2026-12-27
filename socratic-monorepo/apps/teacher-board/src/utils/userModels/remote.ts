/** Mô hình từ hub. Dữ liệu từ máy chủ luôn qua `checkModel` trước khi vào PRESETS; không đạt thì bỏ, không dựng. */
import {apiBase} from '../apiBase';
import {PRESETS} from '../presets';
import {checkModel, presetIdOf} from './compile';
import {registerUserModel} from './index';
import {hubModels} from './request';
import type {AnyUserModel} from './types';

const root = () => `${apiBase()}/api/v1/hub/models`;

/** Đăng ký, và nhớ phiên bản hub nếu là bản AI dựng (máy chủ ghi dấu đó trong `assumptions`). */
function register(spec: AnyUserModel, mid: string, version: number, key: string): string {
  const id = registerUserModel(spec);
  if (spec.assumptions?.some((a) => a.startsWith('AI dựng'))) hubModels.set(id, {mid, version, key});
  else hubModels.delete(id);
  return id;
}

function problems(spec: AnyUserModel): string[] {
  try {
    return checkModel(spec);
  } catch (e) {
    return [`dữ liệu mô hình hỏng: ${e instanceof Error ? e.message : String(e)}`];
  }
}

async function fetchApproved(fetchImpl: typeof fetch): Promise<string[]> {
  const res = await fetchImpl(root());
  if (!res.ok) throw new Error(`hub ${res.status}`);
  const {models} = (await res.json()) as {models: {id: string; version: number; spec: AnyUserModel}[]};
  const added: string[] = [];
  for (const m of models) {
    const spec = {...m.spec, glb: `${root()}/${m.id}/${m.version}/model.glb`};
    if (Object.prototype.hasOwnProperty.call(PRESETS, presetIdOf(spec))) continue;
    const why = problems(spec);
    if (why.length) console.warn(`Bỏ mô hình ${m.id} v${m.version}: ${why[0]}`);
    else added.push(register(spec, m.id, m.version, ''));
  }
  return added;
}

let loading: Promise<string[]> | null = null;
/** Tải một lần cho mỗi trang; lỗi mạng thì bảng vẫn chạy với mô hình có sẵn và lần gọi sau thử lại. */
export function loadUserModels(fetchImpl: typeof fetch = fetch): Promise<string[]> {
  loading ??= fetchApproved(fetchImpl).catch(() => {
    loading = null;
    return [];
  });
  return loading;
}

export interface Preview {
  id: string;
  state: string;
  version: number;
  errors: string[];
}

/** Người duyệt xem một phiên bản bằng khóa xem thử; trả cả kết quả cổng máy. null = không có hoặc sai khóa. */
export async function loadPreview(mid: string, version: string, key: string, fetchImpl: typeof fetch = fetch): Promise<Preview | null> {
  const path = `${root()}/${encodeURIComponent(mid)}/${encodeURIComponent(version)}`;
  const q = `?key=${encodeURIComponent(key)}`;
  const res = await fetchImpl(`${path}${q}`).catch(() => null);
  if (!res?.ok) return null;
  const row = (await res.json()) as {version: number; state: string; spec: AnyUserModel};
  const spec = {...row.spec, glb: `${path}/model.glb${q}`};
  const errors = problems(spec);
  // không dựng được thì vẫn trả danh sách lỗi cho người duyệt đọc
  let id = '';
  try {
    id = register(spec, mid, row.version, row.state === 'approved' ? '' : key);
    if (row.state !== 'approved') PRESETS[id].title += ' (AI dựng, chưa duyệt)';
  } catch {
    /* đã có trong errors */
  }
  return {id, state: row.state, version: row.version, errors};
}
