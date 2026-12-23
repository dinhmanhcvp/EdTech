/**
 * Máy khách API hub (`/api/v1/hub/*`) của trang quản lý: dùng chung phiên đăng nhập console (hub nhận token console như giáo viên).
 * Lỗi máy chủ (mã snake_case) được đổi thành câu tiếng Việt để hiện thẳng cho giáo viên.
 */
import {backendBase, getToken} from './api';

export class HubError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

const MESSAGES: Record<string, string> = {
  in_use: 'Tài nguyên đã được giao cho lớp, không xóa được.',
  not_found: 'Không tìm thấy.',
  version_conflict: 'Bài vừa được sửa ở nơi khác. Tải lại trang rồi sửa tiếp.',
  too_many_pages: 'File quá 20 trang. Hãy tách file rồi tải lên lần lượt.',
  file_too_large: 'File quá 15 MB.',
  unsupported_file_type: 'Chỉ nhận PDF hoặc ảnh (JPG, PNG). File Word hãy xuất sang PDF trước.',
  unreadable_file: 'Không đọc được file.',
  image_too_large: 'Ảnh có kích thước quá lớn.',
  one_pdf_or_images: 'Mỗi lần tải một file PDF, hoặc nhiều ảnh.',
  period_has_no_class: 'Tiết này chưa chọn lớp.',
  answer_not_gradable: 'Có đáp án máy không đọc được. Viết đáp số dạng "x = 2" hoặc "12".',
  section_full: 'Phần này đã đủ 12 mục, không thêm được.',
  section_too_large: 'Phần này quá dài để gửi cho AI.',
  duplicate_ids: 'Giáo án có mục trùng mã. Tải lại trang rồi thử lại.',
  questions_required: 'Chưa chọn câu nào.',
  too_many_questions: 'Tối đa 40 câu cho một phiếu.',
  wrong_mode: 'Câu trắc nghiệm không chấm bằng ảnh vở.',
  lines_required: 'Chưa có dòng bài làm nào để chấm.',
  too_large: 'Ảnh quá lớn (tối đa 10 MB).',
  photo_required: 'Chưa chọn ảnh.',
  notice_not_acked: 'Hãy đọc và xác nhận thông báo xử lý dữ liệu trước khi bật AI cho lớp.',
  consent_note_required: 'Ghi căn cứ đồng ý (ví dụ: phiếu đồng ý của phụ huynh ngày…) trước khi bật AI.',
  batch_ai_locked: 'Duyệt hàng loạt theo AI đang khóa cho tới khi AI được đo đạt ngưỡng trên bài thật.',
  truefalse_answer_invalid: 'Câu Đúng/Sai: đáp án phải có đủ Đ/S cho từng ý.',
  rubric_only_for_essay: 'Biểu điểm chỉ dùng cho câu tự luận.',
  due_in_past: 'Hạn nộp phải ở sau thời điểm hiện tại.',
  assignment_has_no_questions: 'Bài này chưa duyệt câu hỏi. Mở bài trong Kho tài nguyên để soạn câu trước.',
};

function message(detail: unknown, status: number): string {
  if (typeof detail === 'string') return MESSAGES[detail] || detail;
  if (Array.isArray(detail)) {
    const text = detail.map((d) => (typeof d?.msg === 'string' ? d.msg : '')).join(' ');
    const known = Object.keys(MESSAGES).find((k) => text.includes(k));
    return known ? MESSAGES[known] : 'Bài chưa hợp lệ: kiểm tra loại câu, phương án và đáp án.';
  }
  return ({401: 'Chưa đăng nhập hoặc phiên đã hết hạn.', 404: 'Không tìm thấy.'} as Record<number, string>)[status] || `Máy chủ trả lỗi ${status}.`;
}

export async function hubFetch<T>(method: string, path: string, body?: unknown, fetchImpl: typeof fetch = fetch): Promise<T> {
  const headers: Record<string, string> = {};
  const tok = getToken();
  if (tok) headers.Authorization = `Bearer ${tok}`;
  const isForm = typeof FormData !== 'undefined' && body instanceof FormData;
  if (body !== undefined && !isForm) headers['Content-Type'] = 'application/json';
  let res: Response;
  try {
    res = await fetchImpl(`${backendBase()}/api/v1/hub${path}`, {method, headers, body: body === undefined ? undefined : isForm ? (body as FormData) : JSON.stringify(body)});
  } catch {
    throw new HubError('Không kết nối được máy chủ. Kiểm tra mạng hoặc địa chỉ máy chủ.', 0);
  }
  if (!res.ok) {
    let detail: unknown = '';
    try {
      detail = (await res.json())?.detail;
    } catch {
      /* không phải JSON */
    }
    throw new HubError(message(detail, res.status), res.status);
  }
  return (await res.json()) as T;
}

/** Link phụ huynh: trang /parent/<token> của app học sinh. */
export function studentLink(studentAppBase: string, parentToken: string): string {
  return `${studentAppBase.replace(/\/+$/, '')}/parent/${parentToken}`;
}

export function studentAppBase(): string {
  const env = typeof process !== 'undefined' ? process.env.NEXT_PUBLIC_STUDENT_APP_URL || '' : '';
  const local = typeof window !== 'undefined' && ['localhost', '127.0.0.1'].includes(window.location.hostname) ? 'http://localhost:3002' : '';
  const zone = typeof window !== 'undefined' && process.env.NEXT_PUBLIC_BASE_PATH ? `${window.location.origin}/app` : '';
  return env || local || zone;
}

export type ResourceKind = 'exercise' | 'exam' | 'slides';
export type QuestionType = 'choice' | 'truefalse' | 'short' | 'essay' | 'open';
export interface Question {
  id: string;
  type: QuestionType;
  label: string;
  text: string;
  page?: number;
  box?: number[];
  options?: string[];
  answer?: string;
  kcs: {id: string; label: string}[];
  points?: number;
  level?: 'nb' | 'th' | 'vd';
  /** biểu điểm câu tự luận (chỉ giáo viên) */
  rubric?: RubricItem[];
}
export interface ResourceItem {id: string; title: string; subject: string; kind: ResourceKind; source: string; currentVersion: number; pageCount: number; updatedAt: number}
export interface Resource {
  id: string; teacherId: string; version: number; title: string; subject: string; kind: ResourceKind; source: string;
  body: {title: string; subject: string; kind: ResourceKind; questions: Question[]} | null;
  pages: {page: number; width: number; height: number}[];
}
export interface RunMetrics {
  runId: string;
  questions: {questionId: string; label: string; submittedRate: number; correctRate: number | null; firstTryRate: number | null; wrongAnswers: {answer: string; count: number}[]; pending: number}[];
  students: {studentId: string; name: string; score10: number | null; pending: number; done: number}[];
}
export interface PeriodRun {runId: string; code: string; url: string; assignmentId: string; classId: string; periodId: string | null; openedAt: number; closedAt: number | null; dueAt: number | null; phase: 'in_class' | 'homework' | 'closed'; title: string; metrics: RunMetrics}
export interface PeriodSummary {periodId: string; runs: PeriodRun[]; resources: unknown[]; pending: number; needsSupport: {studentId: string; name: string; reasons: string[]}[]}
export interface GridRow {
  submissionId: string; studentId: string; name: string; questionId: string; mode: 'choice' | 'typed' | 'photo';
  status: 'graded' | 'pending_teacher' | 'teacher_confirmed'; score: number | null; attempt: number; phase: 'in_class' | 'homework';
  answer: string | null; confirmed: string[] | null; ocr: unknown; grade: StepGrade | null; hasPhoto: boolean; byTeacher?: boolean;
}
/** Kết quả AI chấm từng bước (routers/grade_steps.py `merge`). `source = machine` là bước máy đã kiểm chứng (AI không lật lại). */
export interface GradeStep {index: number; latex: string; status: 'ok' | 'error' | 'carry' | 'warn' | 'unchecked'; kind?: string; title?: string; explain?: string; fix?: string; corrected?: string; source?: 'machine' | 'ai' | 'none'}
export interface RubricItem {step: string; points: number}
export interface StepGrade {
  status?: 'GRADED' | 'OFFLINE' | 'DISABLED'; summary?: string; first_error?: number | null; final_correct?: boolean | null; steps?: GradeStep[];
  /** chấm theo biểu điểm: AI đánh dấu từng ý; rubric_score = tổng ý đạt / tổng điểm câu */
  rubric?: (RubricItem & {met: boolean | null; note?: string})[]; rubric_score?: number;
}

/** Kho học liệu soạn sẵn (`data/library.json` của máy chủ). */
export type Level = 'nb' | 'th' | 'vd';
/** Trạng thái giáo viên duyệt một câu / bài của kho (chỉ tính phiếu khớp nội dung hiện tại). */
export interface ReviewInfo {ok: number; error: number; mine: 'ok' | 'error' | null; flagged: boolean}
export interface ReviewReport {id: string; kind: 'question' | 'lesson'; lessonId: string; lessonTitle: string; bookId: string; text: string; ok: number; error: number; notes: string[]; lastAt: number; flagged: boolean; fixed: boolean}
export interface BankQuestion {
  id: string; type: QuestionType; text: string; options?: string[]; answer?: string; level?: Level;
  bookId?: string; subject?: Subject; grade?: string; chapter?: string; lessonId?: string; lessonTitle?: string; kcLabel?: string;
  /** câu do AI soạn trong phiên này (chưa ai duyệt) */
  ai?: boolean;
  rubric?: RubricItem[];
  review?: ReviewInfo;
}
export interface LibraryLessonRef {id: string; title: string; questionCount: number; sims: string[]; templates: string[]}
export interface LibraryBookRef {id: string; subject: Subject; grade: string; title: string; series: string; chapters: {title: string; lessons: LibraryLessonRef[]}[]}
export interface LibraryLesson {id: string; title: string; summary: string[]; formulas: {latex: string; caption?: string}[]; mistakes: string[]; sims: string[]; templates: string[]; questions: BankQuestion[]; review?: ReviewInfo}
export interface LibraryBook extends Omit<LibraryBookRef, 'chapters'> {chapters: {title: string; lessons: LibraryLesson[]}[]}
/** Bàn làm việc giáo viên nhiều lớp (`/api/v1/hub/desk/*`). */
export interface DeskClass {
  consoleClassId: string; hubClassId: string; name: string; grade: string; subject: string; studentCount: number; pending: number; openRuns: number; runs: number;
  progress: number; lastRun: {runId: string; title: string; phase: ClassRun['phase']; openedAt: number; submittedRate: number; avgScore10: number | null} | null;
  needsSupport: {studentId: string; name: string; reasons: string[]}[]; weakKcs: {id: string; label: string; mastery: number; students: number}[];
}
export interface DeskOverview {classes: DeskClass[]; totals: {classes: number; students: number; pending: number; needsSupport: number}}
export interface QueueItem {
  submissionId: string; runId: string; hubClassId: string; className: string; title: string; questionId: string; label: string; questionText: string; type: QuestionType;
  key?: string | null; rubric?: RubricItem[] | null; points?: number; studentId: string; studentName: string; mode: GridRow['mode']; answer: string | null; confirmed: string[] | null; grade: StepGrade | null;
  hasPhoto: boolean; byTeacher: boolean; createdAt: number;
}
/** Thông tư 22: tx = thường xuyên, gk = giữa kỳ, ck = cuối kỳ, none = không tính vào sổ điểm. */
export type Assessment = 'tx' | 'gk' | 'ck' | 'none';
/** Khi nào học sinh xem đáp án của lượt giao (sau khi thu bài). */
export type Reveal = 'auto' | 'yes' | 'no';
export interface Gradebook {
  consoleClassId: string; className: string;
  runs: {runId: string; title: string; kind: ResourceKind; openedAt: number; phase: ClassRun['phase']; pending: number; assessment: Assessment; reveal?: Reveal; keyRevealed?: boolean}[];
  students: {studentId: string; name: string; code: string; scores: Record<string, number | null>; average: number | null; missing: number; tt22: {tx: number[]; gk: number | null; ck: number | null; tbm: number | null; notes: string[]}}[];
  tt22: {txRuns: string[]; gkRun: string | null; ckRun: string | null; minTx: number; periodsPerYear: number};
}
export interface Practice {className: string; subject: Subject | null; weakKcs: DeskClass['weakKcs']; chosen: {id: string; label: string}[]; questions: BankQuestion[]; unmatched: string[]; aiUsed?: boolean}
export interface AssignedRun {consoleClassId: string; className: string; runId: string; code: string; url: string; phase: ClassRun['phase']; dueAt: number | null; classHasStudents: boolean}

export interface ClassPrivacy {classId: string; aiAllowed: boolean; consentNote: string; updatedAt: number | null; isDefault: boolean}

export interface Slide {kind: 'title' | 'content' | 'problem' | 'poll' | 'end'; title: string; subtitle?: string; bullets?: string[]; text?: string; options?: string[]; formulas?: {latex: string; caption?: string}[]}
export interface HubStudent {id: string; name: string; loginCode: string; parentToken: string | null}
export interface ClassRun {runId: string; assignmentId: string; classId: string; periodId: string | null; openedAt: number; closedAt: number | null; dueAt: number | null; phase: 'in_class' | 'homework' | 'closed'}

export interface StudentMetrics {
  studentId: string; name: string; mastery: Record<string, number>; done: number; total: number; firstTryRate: number | null;
  hintsPerItem: number; minutes: number; lastActive: number | null; needsSupport: boolean; supportReasons: string[];
}
export interface ClassMetrics {classId: string; kcs: {id: string; label: string}[]; students: StudentMetrics[]; heatmap: Record<string, Record<string, number>>; progress: number}
export interface ParentReport {
  week: string; lessons: string[]; activeDays: number; minutes: number; done: number; improved: string[]; needsHelp: string[]; tips: string[];
  comment: string; source: 'ai' | 'template'; vsLastWeek: {minutesDelta: number; activeDaysDelta: number};
}

/** Một dòng vở ghi "Học theo SGK" của học sinh (khớp `ClassNotebookEntrySchema` của packages/types/src/hub.ts). */
export interface ClassNotebookEntry {itemKey: string; prediction: string; result: string; report?: string; done: boolean; updatedAt: number; studentId: string; studentName: string}
export type Subject = 'MATH' | 'PHYSICS' | 'CHEMISTRY' | 'BIOLOGY';
export type PlanItem =
  | {id: string; type: 'formula'; latex: string; caption?: string}
  | {id: string; type: 'problem'; text: string; latex?: string; answer?: string}
  | {id: string; type: 'sim'; templateId: string; params: Record<string, number>}
  | {id: string; type: 'poll'; question: string; options: string[]; correct?: number};
/** `minutes`: thời lượng dự kiến (tới cả bảng); `note`: ghi chú riêng của giáo viên (không rời portal). */
/** d) Tổ chức thực hiện (Công văn 5512): chuyển giao → thực hiện → báo cáo, thảo luận → kết luận, nhận định. */
export interface Steps5512 {assign: string; perform: string; report: string; conclude: string}
export interface PlanSection {
  id: string; title: string; objective: string; minutes?: number; note?: string; kcs: {id: string; label: string}[]; items: PlanItem[];
  /** mẫu 5512 (chỉ giáo viên: in / Word): b) Nội dung, c) Sản phẩm, d) Tổ chức thực hiện */
  content?: string; product?: string; steps?: Steps5512;
}
export interface PlanBody {
  title: string; subject: Subject; boardContext: string; sections: PlanSection[];
  grade?: string; objectives?: {knowledge: string; competencies: string; qualities: string}; equipment?: string;
}
export interface PlanTemplate {id: string; title: string; subject: Subject; grade: string; minutes: number; sections: number}
export type AssistWant = 'problem' | 'poll' | 'formula' | 'objective';
export interface PlanListItem {id: string; title: string; subject: Subject; currentVersion: number}
export interface SectionMetrics {sectionId: string; attemptedRate: number; firstTryRate: number | null; avgHints: number; weakestKc: string | null; needsSupport: string[]; wrongAnswers: {answer: string; count: number}[]}
export interface Suggestion {id: string; type: 'add_example' | 'add_question' | 'reorder' | 'add_note'; rationale: string; item?: PlanItem; order?: string[]; note?: string}

/** Lí do cần hỗ trợ (mã của máy chủ) → câu cho giáo viên. */
export function supportReason(code: string, kcLabel: (id: string) => string): string {
  if (code === 'three_wrong_in_a_row') return 'Sai 3 câu liên tiếp';
  if (code.startsWith('low_mastery:')) return `Chưa vững: ${kcLabel(code.slice('low_mastery:'.length))}`;
  return code;
}

const blobCache = new Map<string, string>();

/** Tải tệp (Word…) có kiểm quyền: fetch kèm token rồi trả Blob để lưu về máy. */
export async function fileBlob(path: string): Promise<Blob> {
  let res: Response;
  try {
    res = await fetch(`${backendBase()}/api/v1/hub${path}`, {headers: {Authorization: `Bearer ${getToken()}`}});
  } catch {
    throw new HubError('Không kết nối được máy chủ.', 0);
  }
  if (!res.ok) throw new HubError(res.status === 404 ? 'Không tìm thấy.' : `Máy chủ trả lỗi ${res.status}.`, res.status);
  return res.blob();
}

async function blob(path: string): Promise<string> {
  const hit = blobCache.get(path);
  if (hit) return hit;
  const res = await fetch(`${backendBase()}/api/v1/hub${path}`, {headers: {Authorization: `Bearer ${getToken()}`}});
  if (!res.ok) throw new HubError('Không tải được ảnh.', res.status);
  const url = URL.createObjectURL(await res.blob());
  blobCache.set(path, url);
  return url;
}

function stream(path: string, onEvent: (e: {type: string; [k: string]: unknown}) => void): () => void {
  let stopped = false;
  let ctrl: AbortController | null = null;
  let delay = 1000;
  const run = async () => {
    while (!stopped) {
      ctrl = new AbortController();
      try {
        const res = await fetch(`${backendBase()}/api/v1/hub${path}`, {headers: {Authorization: `Bearer ${getToken()}`}, signal: ctrl.signal});
        if (!res.ok || !res.body) throw new Error('stream');
        delay = 1000;
        const reader = res.body.getReader();
        const dec = new TextDecoder();
        let buf = '';
        for (;;) {
          const {value, done} = await reader.read();
          if (done) break;
          buf += dec.decode(value, {stream: true});
          const blocks = buf.split('\n\n');
          buf = blocks.pop() || '';
          for (const b of blocks) {
            const line = b.split('\n').find((l) => l.startsWith('data: '));
            if (line) {
              try {
                onEvent(JSON.parse(line.slice(6)));
              } catch {
                /* bỏ qua sự kiện hỏng */
              }
            }
          }
        }
      } catch {
        /* mất kết nối: thử lại */
      }
      if (stopped) return;
      await new Promise((r) => setTimeout(r, delay));
      delay = Math.min(delay * 2, 15000);
    }
  };
  void run();
  return () => {
    stopped = true;
    ctrl?.abort();
  };
}

export const hub = {
  linkClass: (consoleClassId: string) => hubFetch<{hubClassId: string}>('POST', `/console/classes/${consoleClassId}/link`),
  students: (hubClassId: string) => hubFetch<{students: HubStudent[]}>('GET', `/classes/${hubClassId}/students`).then((r) => r.students),
  addStudents: (hubClassId: string, names: string[]) => hubFetch<{students: HubStudent[]}>('POST', `/classes/${hubClassId}/students`, {names}).then((r) => r.students),
  rotateParentLink: (studentId: string) => hubFetch<{parentToken: string}>('POST', `/students/${studentId}/parent-link`),
  reportNow: (studentId: string) => hubFetch<ParentReport>('POST', `/students/${studentId}/reports`),
  classMetrics: (hubClassId: string) => hubFetch<ClassMetrics>('GET', `/classes/${hubClassId}/metrics`),
  classNotebook: (hubClassId: string) => hubFetch<{entries: ClassNotebookEntry[]}>('GET', `/classes/${hubClassId}/notebook`).then((r) => r.entries),

  plans: () => hubFetch<{plans: PlanListItem[]}>('GET', '/plans').then((r) => r.plans),
  plan: (id: string) => hubFetch<{id: string; version: number; body: PlanBody}>('GET', `/plans/${id}`),
  createPlan: (body: PlanBody) => hubFetch<{id: string; version: number; body: PlanBody}>('POST', '/plans', {body}),
  savePlan: (id: string, body: PlanBody, baseVersion: number) => hubFetch<{id: string; version: number; body: PlanBody}>('PUT', `/plans/${id}`, {body, baseVersion}),
  /** Thư viện giáo án mẫu soạn sẵn; `planTemplate` trả bản sao (mã mới) để giáo viên sửa rồi lưu thành giáo án của mình. */
  planTemplates: () => hubFetch<{templates: PlanTemplate[]}>('GET', '/plans/templates').then((r) => r.templates),
  planTemplate: (id: string) => hubFetch<{body: PlanBody}>('GET', `/plans/templates/${id}`).then((r) => r.body),
  /** AI soạn nháp cả giáo án (không lưu); `body = null` kèm `note` khi AI chưa sẵn sàng hoặc trả nội dung hỏng. */
  draftPlan: (req: {title: string; subject: Subject; grade: string; minutes: number; request: string}) => hubFetch<{body: PlanBody | null; source: string; note?: string}>('POST', '/plans/draft', req),
  /** AI gợi ý thêm cho một phần đang soạn (chưa cần lưu). */
  assistSection: (req: {want: AssistWant; title: string; subject: Subject; section: PlanSection; grade?: string; request?: string}) =>
    hubFetch<{items: PlanItem[]; objective?: string; source: string; note?: string}>('POST', '/plans/assist', req),
  /** Kế hoạch bài dạy theo mẫu Công văn 5512 dạng Word (.docx). */
  planDocx: (id: string) => fileBlob(`/plans/${id}/docx`),
  /** Đề / phiếu dạng Word: ba phần theo định dạng mới + tự luận, đáp án và biểu điểm, bảng đặc tả. */
  assignmentDocx: (id: string) => fileBlob(`/assignments/${id}/docx`),
  deletePlan: (id: string) => hubFetch<{ok: boolean}>('DELETE', `/plans/${id}`),
  sectionMetrics: (planId: string, sectionId: string, hubClassId: string) => hubFetch<SectionMetrics>('GET', `/plans/${planId}/sections/${sectionId}/metrics?classId=${encodeURIComponent(hubClassId)}`),
  suggest: (planId: string, sectionId: string, hubClassId: string) => hubFetch<{suggestions: Suggestion[]; source: string; note?: string; grounded?: boolean}>('POST', `/plans/${planId}/sections/${sectionId}/suggestions`, {classId: hubClassId}),
  applySuggestion: (planId: string, sgId: string) => hubFetch<{version: number; body: PlanBody}>('POST', `/plans/${planId}/suggestions/${sgId}/apply`),

  resources: (subject?: string) => hubFetch<{assignments: ResourceItem[]}>('GET', `/assignments${subject ? `?subject=${subject}` : ''}`).then((r) => r.assignments),
  upload: ({title, subject, kind, files}: {title: string; subject: string; kind: ResourceKind; files: File[]}) => {
    const form = new FormData();
    form.set('title', title);
    form.set('subject', subject);
    form.set('kind', kind);
    if (files.length === 1 && files[0].type === 'application/pdf') form.set('file', files[0]);
    else files.forEach((f) => form.append('files', f));
    return hubFetch<{id: string; pages: number}>('POST', '/assignments/upload', form);
  },
  remove: (id: string) => hubFetch<{ok: boolean}>('DELETE', `/assignments/${id}`),
  resource: (id: string) => hubFetch<Resource>('GET', `/assignments/${id}`),
  extract: (id: string) => hubFetch<{questions: Question[]; source: string}>('POST', `/assignments/${id}/extract`),
  quickKey: (text: string) => hubFetch<{questions: Question[]}>('POST', '/assignments/quick-key', {text}).then((r) => r.questions),
  save: (id: string, body: NonNullable<Resource['body']>, baseVersion: number) => hubFetch<{id: string; version: number}>('PUT', `/assignments/${id}`, {body, baseVersion}),

  /** Giao bài cho lớp ngoài giờ (không qua bảng): học sinh làm qua mã/QR, hoặc giáo viên thu vở rồi chụp chấm. */
  openRun: (assignmentId: string, hubClassId: string) => hubFetch<{runId: string; code: string; url: string; classHasStudents: boolean}>('POST', '/runs', {assignmentId, classId: hubClassId}),
  classRuns: (hubClassId: string) => hubFetch<{runs: ClassRun[]}>('GET', `/runs?classId=${encodeURIComponent(hubClassId)}`).then((r) => r.runs),
  periodSummary: (periodId: string) => hubFetch<PeriodSummary>('GET', `/console/periods/${periodId}/summary`),
  runSubmissions: (runId: string) => hubFetch<{submissions: GridRow[]}>('GET', `/runs/${runId}/submissions`).then((r) => r.submissions),
  review: (submissionId: string, score: number) => hubFetch<{status: string}>('POST', `/submissions/${submissionId}/review`, {score}),
  show: (runId: string, submissionId: string) => hubFetch<unknown>('POST', `/runs/${runId}/show`, {submissionId}),
  closeRun: (runId: string) => hubFetch<unknown>('POST', `/runs/${runId}/close`),
  setDue: (runId: string, dueAt: number) => hubFetch<unknown>('PUT', `/runs/${runId}`, {dueAt}),
  submissionBlobUrl: (submissionId: string) => blob(`/files/submission/${submissionId}`),
  /** Giáo viên chụp vở của một học sinh cho một câu → OCR → hàng chờ duyệt; AI chấm từng bước chạy nền (báo qua submission_update). */
  teacherPhoto: (runId: string, studentId: string, questionId: string, photo: File) => {
    const form = new FormData();
    form.set('studentId', studentId);
    form.set('questionId', questionId);
    form.set('photo', photo);
    return hubFetch<{submissionId: string; status: string; lines: string[]; ocr: boolean; aiDisabled?: boolean}>('POST', `/runs/${runId}/teacher-photos`, form);
  },
  regrade: (submissionId: string, lines: string[]) => hubFetch<{submissionId: string; lines: string[]}>('POST', `/submissions/${submissionId}/regrade`, {lines}),
  reviewLines: (submissionId: string, score: number, lines?: string[]) => hubFetch<{status: string}>('POST', `/submissions/${submissionId}/review`, {score, ...(lines ? {lines} : {})}),
  runMetrics: (runId: string) => hubFetch<RunMetrics>('GET', `/runs/${runId}/metrics`),

  desk: () => hubFetch<DeskOverview>('GET', '/desk/overview'),
  reviewQueue: (consoleClassId?: string) => hubFetch<{items: QueueItem[]}>('GET', `/desk/review-queue${consoleClassId ? `?classId=${encodeURIComponent(consoleClassId)}` : ''}`).then((r) => r.items),
  reviewBatch: (items: {submissionId: string; score: number}[], source: 'teacher' | 'ai' = 'teacher') => hubFetch<{done: string[]; failed: {submissionId: string; reason: string}[]}>('POST', '/desk/review-batch', {items, source}),
  /** AI chấm bài đã được đo trên bài thật và đạt ngưỡng chưa (mở "duyệt hàng loạt theo AI"). */
  aiStatus: () => hubFetch<{batchApprove: boolean; thresholds: {n: number; exact: number; within_quarter: number; qwk: number}; evaluation: {metrics: Record<string, number>; passed: boolean} | null}>('GET', '/desk/ai-status'),
  /** Giao một bài cho nhiều lớp; có `dueAt` (giây) → bài về nhà tới hạn. */
  assignMany: (assignmentId: string, classIds: string[], dueAt?: number | null, assessment: Assessment = 'tx', reveal: Reveal = 'auto') =>
    hubFetch<{runs: AssignedRun[]}>('POST', '/desk/assign', {assignmentId, classIds, assessment, reveal, ...(dueAt ? {dueAt} : {})}),
  /** Học sinh xem đáp án / lời giải sau khi thu bài: auto (phiếu có, đề chờ công bố) | yes | no. */
  setReveal: (runId: string, reveal: Reveal) => hubFetch<unknown>('PUT', `/desk/runs/${runId}/reveal`, {reveal}),
  gradebook: (consoleClassId: string, periodsPerYear = 105) => hubFetch<Gradebook>('GET', `/desk/classes/${consoleClassId}/gradebook?periodsPerYear=${periodsPerYear}`),
  setAssessment: (runId: string, assessment: Assessment) => hubFetch<unknown>('PUT', `/desk/runs/${runId}/assessment`, {assessment}),
  setStudentCode: (studentId: string, code: string) => hubFetch<{ok: boolean}>('PUT', `/desk/students/${studentId}/code`, {code}),
  practice: (consoleClassId: string, kcIds: string[] = []) => hubFetch<Practice>('POST', `/desk/classes/${consoleClassId}/practice`, {kcIds}),

  privacyNotice: () => hubFetch<{version: string; title: string; items: string[]; retentionDays: number; acked: boolean}>('GET', '/privacy/notice'),
  privacyAck: () => hubFetch<{acked: boolean}>('POST', '/privacy/ack'),
  classPrivacy: (hubClassId: string) => hubFetch<ClassPrivacy>('GET', `/privacy/classes/${hubClassId}`),
  setClassPrivacy: (hubClassId: string, aiAllowed: boolean, consentNote: string) => hubFetch<ClassPrivacy>('PUT', `/privacy/classes/${hubClassId}`, {aiAllowed, consentNote}),
  exportStudent: (studentId: string) => hubFetch<Record<string, unknown>>('GET', `/privacy/students/${studentId}/export`),
  deleteStudent: (studentId: string) => hubFetch<{ok: boolean; deleted: Record<string, number>}>('DELETE', `/privacy/students/${studentId}`),
  purgePhotos: (days?: number) => hubFetch<{removed: number}>('POST', '/privacy/purge-photos', days ? {days} : {}),
  auditLog: () => hubFetch<{items: {action: string; target: string; detail: string; at: number}[]}>('GET', '/privacy/audit').then((r) => r.items),

  library: () => hubFetch<{note: string; books: LibraryBookRef[]; mySubjects: Subject[]}>('GET', '/library'),
  libraryBook: (id: string) => hubFetch<LibraryBook>('GET', `/library/books/${id}`),
  bank: (f: {subject?: string; grade?: string; level?: string; q?: string; lessonId?: string}) => {
    const qs = new URLSearchParams(Object.entries(f).filter(([, v]) => v) as [string, string][]).toString();
    return hubFetch<{questions: BankQuestion[]}>('GET', `/library/bank${qs ? `?${qs}` : ''}`).then((r) => r.questions);
  },
  reviewItem: (id: string, verdict: 'ok' | 'error' | null, note = '') => hubFetch<ReviewInfo>('POST', `/library/items/${encodeURIComponent(id)}/review`, {verdict, note}),
  libraryReviews: (all = false) =>
    hubFetch<{reports: ReviewReport[]; coverage: {questions: number; checked: number; flagged: number; mine: number}; flagAfter: number}>('GET', `/library/reviews${all ? '?all=true' : ''}`),
  compose: (req: {title: string; subject: Subject; kind: 'exercise' | 'exam'; questions: BankQuestion[]; showLevel: boolean}) =>
    hubFetch<{id: string; pages: number; questions: number}>('POST', '/library/compose', req),
  generate: (req: {subject: Subject; grade: string; topic: string; count: number; level: '' | Level; kinds?: QuestionType[]; seed?: string}) =>
    hubFetch<{questions: BankQuestion[]; source: string; note?: string}>('POST', '/library/generate', req),
  planSlides: (planId: string, ai: boolean, grade = '') => hubFetch<{id: string; pages: number; slides: Slide[]; source: string; note?: string}>('POST', `/plans/${planId}/slides`, {ai, grade}),
  /** Luồng sự kiện giáo viên (submission_update, metric_delta…): fetch có header, tự nối lại; trả hàm hủy. */
  streamTeacher: (onEvent: (e: {type: string; [k: string]: unknown}) => void) => stream('/stream/teacher', onEvent),

  /** Ảnh trang (có kiểm quyền): tải bằng fetch có token rồi giữ object URL trong bộ nhớ đệm. */
  pageBlobUrl: async (id: string, page: number): Promise<string> => {
    const key = `${id}:${page}`;
    const hit = blobCache.get(key);
    if (hit) return hit;
    const res = await fetch(`${backendBase()}/api/v1/hub/files/page/${id}/${page}`, {headers: {Authorization: `Bearer ${getToken()}`}});
    if (!res.ok) throw new HubError('Không tải được trang.', res.status);
    const url = URL.createObjectURL(await res.blob());
    blobCache.set(key, url);
    return url;
  },
};
