/**
 * Phiên ghép bảng với một tiết học của trang quản lý (services/ai-engine/routers/console.py, nhóm /api/v1/board/*).
 *
 * Bảng chung do nhiều giáo viên dùng lần lượt, mỗi tiết một giáo viên. Trong lúc ghép:
 *  - bài và ảnh chụp bảng lưu LÊN MÁY CHỦ theo tiết (không dùng localStorage dùng chung của máy bảng);
 *  - hết tiết (hoặc ghép sang tiết khác) bảng tự dọn sạch, giáo viên sau không thấy gì của người trước.
 * Mã bảng nằm trong sessionStorage của thẻ trình duyệt: làm mới trang giữa tiết vẫn khôi phục được, đóng thẻ thì mất.
 */
import {apiBase} from './apiBase';
import type {Stroke} from './lassoGeometry';
import {cleanPages} from './lessonLibrary';

export interface BoardSession {
  boardToken: string;
  roomId: string;
  roomToken: string;
  periodId: string;
  title: string;
  goals: string;
  prompts: string[];
  teacherName: string;
  /** lớp của tiết (nếu giáo viên đã chọn): ngữ cảnh cho AI hỏi đáp */
  classInfo: {name: string; grade: string; subject: string; size: number; notes: string} | null;
  /** soạn trước ở trang quản lý; phiên lưu từ bản cũ không có trường này */
  prep?: BoardPrep;
}

export type PrepPlanItem =
  | {id: string; type: 'formula'; latex: string; caption?: string}
  | {id: string; type: 'problem'; text: string; latex?: string}
  | {id: string; type: 'sim'; templateId: string}
  | {id: string; type: 'poll'; question: string; options: string[]};
export interface BoardPrep {
  resources: {id: string; title: string; kind: string; pageCount: number}[];
  sims: {id: string; title: string}[];
  plan: {id: string; version: number; body: {title: string; boardContext: string; sections: {id: string; title: string; objective: string; minutes?: number; items: PrepPlanItem[]}[]}} | null;
  simTitles: Record<string, string>;
}

const str = (v: unknown) => (typeof v === 'string' ? v : '');
const arr = (v: unknown): any[] => (Array.isArray(v) ? v : []);

/** Đọc phần chuẩn bị từ máy chủ, bỏ mục hỏng thay vì làm hỏng cả lần ghép. */
export function parsePrep(d: any): BoardPrep {
  const items = (xs: unknown): PrepPlanItem[] =>
    arr(xs).flatMap((i): PrepPlanItem[] => {
      const id = str(i?.id);
      if (i?.type === 'formula') return [{id, type: 'formula', latex: str(i.latex), ...(i.caption ? {caption: str(i.caption)} : {})}];
      // latex: công thức đi kèm đề (giáo án soạn ở console); trước đây bị bỏ nên bảng chỉ có chữ
      if (i?.type === 'problem') return [{id, type: 'problem', text: str(i.text), ...(str(i.latex).trim() ? {latex: str(i.latex).trim()} : {})}];
      if (i?.type === 'sim' && str(i.templateId)) return [{id, type: 'sim', templateId: str(i.templateId)}];
      if (i?.type === 'poll') return [{id, type: 'poll', question: str(i.question), options: arr(i.options).map(str)}];
      return [];
    });
  const p = d?.plan;
  return {
    resources: arr(d?.resources).filter((r) => str(r?.id)).map((r) => ({id: str(r.id), title: str(r.title), kind: str(r.kind), pageCount: Number(r.pageCount) || 0})),
    sims: arr(d?.sims).filter((s) => str(s?.id)).map((s) => ({id: str(s.id), title: str(s.title) || str(s.id)})),
    plan: p && p.body ? {id: str(p.id), version: Number(p.version) || 1, body: {title: str(p.body.title), boardContext: str(p.body.boardContext), sections: arr(p.body.sections).map((s) => ({id: str(s?.id), title: str(s?.title), objective: str(s?.objective), ...(Number(s?.minutes) > 0 ? {minutes: Math.round(Number(s.minutes))} : {}), items: items(s?.items)}))}} : null,
    simTitles: d?.simTitles && typeof d.simTitles === 'object' ? Object.fromEntries(Object.entries(d.simTitles).map(([k, v]) => [k, str(v)])) : {},
  };
}

/** tiết không soạn trước gì: ngăn Chuẩn bị vẫn mở để chọn giáo án */
export const EMPTY_PREP: BoardPrep = {resources: [], sims: [], plan: null, simTitles: {}};

export const hasPrep = (p: BoardPrep | undefined): p is BoardPrep => !!p && (p.resources.length > 0 || p.sims.length > 0 || !!p.plan);

export interface PairResult {
  session: BoardSession;
  pages: Stroke[][];
  resumed: boolean;
}

export class SessionError extends Error {
  constructor(message: string, readonly status?: number) {
    super(message);
  }
}

const KEY = 'socratic_board_session';

export function loadSession(storage: Pick<Storage, 'getItem'> | null = typeof window !== 'undefined' ? window.sessionStorage : null): BoardSession | null {
  try {
    const v = JSON.parse(storage?.getItem(KEY) || 'null');
    return v && typeof v.boardToken === 'string' && typeof v.roomId === 'string' && typeof v.roomToken === 'string' && typeof v.periodId === 'string' ? (v as BoardSession) : null;
  } catch {
    return null;
  }
}

export function storeSession(s: BoardSession | null, storage: Pick<Storage, 'setItem' | 'removeItem'> | null = typeof window !== 'undefined' ? window.sessionStorage : null): void {
  try {
    if (s) storage?.setItem(KEY, JSON.stringify(s));
    else storage?.removeItem(KEY);
  } catch {
    /* trình duyệt chặn lưu trữ: phiên chỉ sống trong bộ nhớ trang */
  }
}

const fail = (res: Response, fallback: string, detail?: string) => new SessionError(detail || fallback, res.status);

async function detailOf(res: Response): Promise<string | undefined> {
  try {
    const j = await res.json();
    return typeof j?.detail === 'string' ? j.detail : undefined;
  } catch {
    return undefined;
  }
}

function toPairResult(d: any): PairResult {
  if (!d?.boardToken || !d?.roomId || !d?.roomToken || !d?.period?.id) throw new SessionError('Máy chủ trả về dữ liệu không đọc được.');
  return {
    session: {
      boardToken: d.boardToken,
      roomId: d.roomId,
      roomToken: d.roomToken,
      periodId: d.period.id,
      title: String(d.period.title ?? ''),
      goals: String(d.period.goals ?? ''),
      prompts: Array.isArray(d.period.prompts) ? d.period.prompts.map(String) : [],
      teacherName: String(d.teacher?.display_name ?? ''),
      classInfo: d.class ? {name: String(d.class.name ?? ''), grade: String(d.class.grade ?? ''), subject: String(d.class.subject ?? ''), size: Number(d.class.size) || 0, notes: String(d.class.notes ?? '')} : null,
      prep: parsePrep(d.prep),
    },
    pages: cleanPages(d.pages),
    resumed: !!d.resumed,
  };
}

/** Nhập mã ghép một lần; `previous` là mã bảng của lần ghép trước (nếu có) để máy chủ khép tiết cũ. */
export async function pairBoard(code: string, previous: string | null, fetchImpl: typeof fetch = fetch): Promise<PairResult> {
  let res: Response;
  try {
    res = await fetchImpl(`${apiBase()}/api/v1/board/pair`, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({code: code.trim().toUpperCase(), previous_board_token: previous ?? ''}),
    });
  } catch {
    throw new SessionError('Không kết nối được máy chủ. Kiểm tra mạng hoặc địa chỉ máy chủ trong "Kết nối AI".');
  }
  if (!res.ok) throw fail(res, res.status === 429 ? 'Thử quá nhanh, đợi vài giây rồi nhập lại.' : `Máy chủ trả lỗi ${res.status}.`, await detailOf(res));
  return toPairResult(await res.json());
}

/**
 * Làm mới trang bảng giữa tiết: cùng mã bảng nhận lại tiết và ảnh chụp mới nhất.
 * 'gone' = tiết đã kết thúc hoặc bảng đã ghép sang tiết khác; 'unavailable' = mạng/máy chủ lỗi hoặc phòng mất (không đoán, để giáo viên ghép lại).
 */
export async function resumeBoard(token: string, fetchImpl: typeof fetch = fetch): Promise<PairResult | 'gone' | 'unavailable'> {
  try {
    const res = await fetchImpl(`${apiBase()}/api/v1/board/resume`, {headers: {'X-Board-Token': token}});
    if (res.status === 410) return 'gone';
    if (!res.ok) return 'unavailable';
    return toPairResult(await res.json());
  } catch {
    return 'unavailable';
  }
}

/** Lưu ảnh chụp bảng của tiết. 'gone' = tiết đã kết thúc hoặc bảng đã ghép sang tiết khác (bảng phải tự dọn). */
export async function saveSnapshot(token: string, pages: Stroke[][], fetchImpl: typeof fetch = fetch): Promise<'ok' | 'gone' | 'error'> {
  try {
    const res = await fetchImpl(`${apiBase()}/api/v1/board/snapshot`, {method: 'PUT', headers: {'Content-Type': 'application/json', 'X-Board-Token': token}, body: JSON.stringify({pages})});
    return res.ok ? 'ok' : res.status === 410 ? 'gone' : 'error';
  } catch {
    return 'error';
  }
}

/** Lưu bảng đang dạy vào kho bài của CHÍNH giáo viên đang dạy tiết này. */
export async function saveLessonToConsole(token: string, title: string, folder: string, pages: Stroke[][], fetchImpl: typeof fetch = fetch): Promise<{id: string; title: string; page_count: number}> {
  let res: Response;
  try {
    res = await fetchImpl(`${apiBase()}/api/v1/board/lessons`, {method: 'POST', headers: {'Content-Type': 'application/json', 'X-Board-Token': token}, body: JSON.stringify({title, folder, pages})});
  } catch {
    throw new SessionError('Không kết nối được máy chủ.');
  }
  if (!res.ok) throw fail(res, res.status === 410 ? 'Tiết đã kết thúc, không lưu được.' : res.status === 413 ? 'Bài quá lớn để lưu.' : `Máy chủ trả lỗi ${res.status}.`, res.status === 410 ? undefined : await detailOf(res));
  return res.json();
}

/** Gọi /api/v1/board/* bằng mã bảng; 410 = tiết đã kết thúc (bảng phải tự dọn). */
async function boardCall<T>(token: string, method: string, path: string, body?: unknown, fetchImpl: typeof fetch = fetch): Promise<T> {
  let res: Response;
  try {
    const headers: Record<string, string> = {'X-Board-Token': token};
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    res = await fetchImpl(`${apiBase()}/api/v1/board${path}`, {method, headers, body: body === undefined ? undefined : JSON.stringify(body)});
  } catch {
    throw new SessionError('Không kết nối được máy chủ.');
  }
  if (!res.ok) throw fail(res, res.status === 410 ? 'Tiết đã kết thúc hoặc bảng đã được ghép sang tiết khác.' : res.status === 413 ? 'Bài quá lớn để lưu.' : `Máy chủ trả lỗi ${res.status}.`, res.status === 410 ? undefined : await detailOf(res));
  return (await res.json()) as T;
}

/** Bài soạn trong kho của giáo viên dạy tiết (trang quản lý → Bài soạn). */
export interface ConsoleLessonMeta {id: string; title: string; folder: string; page_count: number; stroke_count: number; created_at: number; updated_at: number}

export const listConsoleLessons = async (token: string, fetchImpl: typeof fetch = fetch): Promise<ConsoleLessonMeta[]> =>
  (await boardCall<{lessons: ConsoleLessonMeta[]}>(token, 'GET', '/lessons', undefined, fetchImpl)).lessons ?? [];

export async function getConsoleLesson(token: string, id: string, fetchImpl: typeof fetch = fetch): Promise<ConsoleLessonMeta & {pages: Stroke[][]}> {
  const r = await boardCall<ConsoleLessonMeta & {pages: unknown}>(token, 'GET', `/lessons/${encodeURIComponent(id)}`, undefined, fetchImpl);
  return {...r, pages: cleanPages(r.pages)};
}

export const updateConsoleLesson = (token: string, id: string, title: string, folder: string, pages: Stroke[][], fetchImpl: typeof fetch = fetch) =>
  boardCall<{id: string; title: string; page_count: number}>(token, 'PUT', `/lessons/${encodeURIComponent(id)}`, {title, folder, pages}, fetchImpl);

/** Giáo án của giáo viên dạy tiết (trang quản lý → Giáo án); current = giáo án gắn với tiết. */
export interface PlanMeta {id: string; title: string; subject: string; currentVersion: number}
export const listPlans = (token: string, fetchImpl: typeof fetch = fetch) => boardCall<{plans: PlanMeta[]; current: string | null}>(token, 'GET', '/plans', undefined, fetchImpl);

/** Một giáo án (đã bỏ đáp án) dạng phần chuẩn bị của tiết: chỉ có plan + simTitles. */
export async function getPlanPrep(token: string, id: string, fetchImpl: typeof fetch = fetch): Promise<Pick<BoardPrep, 'plan' | 'simTitles'>> {
  const {plan, simTitles} = parsePrep(await boardCall<unknown>(token, 'GET', `/plans/${encodeURIComponent(id)}`, undefined, fetchImpl));
  return {plan, simTitles};
}

/** Gói tiết: dàn bài Vi bài giảng + số liệu + giáo án đang mở của tiết đang dạy (máy chủ suy ra chủ đề cho luyện tập của lớp). */
export interface PackageOutlineSection {title: string; moments: {kind: string; label: string; detail?: string; t: number}[]}
export interface PackageInput {title: string; outline: PackageOutlineSection[]; stats: Record<string, number>; plan_id?: string | null; pages?: Stroke[][]}
export interface PackageTopic {id: string; label: string; source: 'plan' | 'board'}
export interface PackageMeta {
  period_id: string; class_id: string | null; class_name: string | null; title: string; topics: PackageTopic[]; stats: Record<string, number>;
  sections: number; started_at: number | null; ended_at: number | null; status: string; has_pages: boolean; source: 'board' | 'auto'; updated_at: number;
}

export const savePackage = (token: string, body: PackageInput, fetchImpl: typeof fetch = fetch) =>
  boardCall<{period_id: string; title: string; topics: PackageTopic[]; updated_at: number}>(token, 'PUT', '/package', body, fetchImpl);

export const listPackages = async (token: string, fetchImpl: typeof fetch = fetch): Promise<PackageMeta[]> =>
  (await boardCall<{packages: PackageMeta[]}>(token, 'GET', '/packages', undefined, fetchImpl)).packages ?? [];

export async function getPackage(token: string, periodId: string, fetchImpl: typeof fetch = fetch): Promise<{title: string; outline: PackageOutlineSection[]; topics: PackageTopic[]; pages: Stroke[][]}> {
  const r = await boardCall<{title: string; outline: PackageOutlineSection[]; topics: PackageTopic[]; pages: unknown}>(token, 'GET', `/packages/${encodeURIComponent(periodId)}`, undefined, fetchImpl);
  return {title: r.title, outline: Array.isArray(r.outline) ? r.outline : [], topics: Array.isArray(r.topics) ? r.topics : [], pages: cleanPages(r.pages)};
}

/** Ngữ cảnh tiết/lớp gửi kèm câu hỏi AI để câu trả lời đúng mức độ (không có thì bỏ). */
export function lessonContext(s: BoardSession | null): {title: string; goals?: string; class?: {name: string; grade?: string; subject?: string; size?: number; notes?: string}} | undefined {
  if (!s) return undefined;
  const c = s.classInfo;
  // ghi chú giáo án cho AI (boardContext) đi cùng mục tiêu tiết
  const goals = [s.goals, s.prep?.plan?.body.boardContext ?? ''].filter(Boolean).join('\n');
  return {
    title: s.title.slice(0, 160),
    ...(goals ? {goals: goals.slice(0, 600)} : {}),
    ...(c ? {class: {name: c.name, ...(c.grade ? {grade: c.grade} : {}), ...(c.subject ? {subject: c.subject} : {}), ...(c.size ? {size: c.size} : {}), ...(c.notes ? {notes: c.notes.slice(0, 600)} : {})}} : {}),
  };
}

/** Bảng chưa ghép xin mã chờ để hiện QR / mã: giáo viên quét bằng điện thoại và chọn tiết, không phải gõ gì trên bảng. */
export interface Hello {helloId: string; secret: string; code: string; expiresIn: number}

export async function boardHello(previous: string | null, fetchImpl: typeof fetch = fetch): Promise<Hello> {
  let res: Response;
  try {
    res = await fetchImpl(`${apiBase()}/api/v1/board/hello`, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({previous_board_token: previous ?? ''})});
  } catch {
    throw new SessionError('Không kết nối được máy chủ. Kiểm tra mạng hoặc địa chỉ máy chủ trong "Kết nối AI".');
  }
  if (!res.ok) throw fail(res, `Máy chủ trả lỗi ${res.status}.`, await detailOf(res));
  const d = await res.json();
  if (!d?.helloId || !d?.secret || !d?.code) throw new SessionError('Máy chủ trả về dữ liệu không đọc được.');
  return {helloId: String(d.helloId), secret: String(d.secret), code: String(d.code), expiresIn: Number(d.expiresIn) || 600};
}

/** 'waiting' = chưa ai nhận; 'expired' = xin mã mới; 'error' = mạng chập chờn (thử lại); PairResult = đã ghép. */
export async function pollHello(h: Hello, fetchImpl: typeof fetch = fetch): Promise<PairResult | 'waiting' | 'expired' | 'error'> {
  try {
    const res = await fetchImpl(`${apiBase()}/api/v1/board/hello/${encodeURIComponent(h.helloId)}`, {headers: {'X-Hello-Secret': h.secret}});
    if (res.status === 404 || res.status === 410) return 'expired';
    if (!res.ok) return 'error';
    const d = await res.json();
    return d?.status === 'paired' ? toPairResult(d) : 'waiting';
  } catch {
    return 'error';
  }
}

/** Địa chỉ trang quản lý để mã QR trên bảng mở thẳng trang nhận bảng trên điện thoại giáo viên. */
export function consoleBase(): string {
  const env = typeof process !== 'undefined' ? process.env.NEXT_PUBLIC_CONSOLE_URL || '' : '';
  if (typeof window === 'undefined') return env.startsWith('/') ? '' : env.replace(/\/+$/, '');
  // link chung: '/console' cùng tên miền → địa chỉ đầy đủ cho mã QR
  if (env) return (env.startsWith('/') ? window.location.origin + env : env).replace(/\/+$/, '');
  const {protocol, hostname} = window.location;
  // chạy cục bộ / mạng LAN: trang quản lý ở cổng 3003 cùng máy
  if (/^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(hostname)) return `${protocol}//${hostname}:3003`;
  // đoán theo quy ước đặt tên (board.truong.vn → console.truong.vn, socratic-board.vercel.app → socratic-console.vercel.app);
  // triển khai thật nên đặt NEXT_PUBLIC_CONSOLE_URL
  return `${protocol}//${hostname.replace(/board/, 'console')}`;
}

export const claimUrl = (code: string, base = consoleBase()) => `${base}/pair?b=${encodeURIComponent(code)}`;
