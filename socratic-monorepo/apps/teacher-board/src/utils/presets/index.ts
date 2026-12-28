import type {SimulationBlueprint} from '@socratic/types';
import {ANATOMY_PRESETS} from './anatomy';
import {BODY_ANAT_PRESETS} from './bodyAnat';
import {BODY_PRESETS} from './body';
import {matchOrgan, organInContext, type OrganFocus} from './organAtlas';
import {CURVE_PRESETS} from './curve';
import {FEEDBACK_PRESETS} from './feedback';
import {HOA_CURVE_PRESETS} from './hoaCurve';
import {HOA_FLOW_PRESETS} from './hoaFlow';
import {HOA_LAB_PRESETS} from './hoaLab';
import {HOA_SCENE1_PRESETS} from './hoaScene1';
import {HOA_SCENE2_PRESETS} from './hoaScene2';
import {HOA_SCENE3_PRESETS} from './hoaScene3';
import {HOA_TABLE_PRESETS} from './hoaTable';
import {LY_CURVE_PRESETS} from './lyCurve';
import {LY_FALL_PRESETS} from './lyFall';
import {LY_LAB_PRESETS} from './lyLab';
import {LY_SCENE1_PRESETS} from './lyScene1';
import {LY_SCENE2_PRESETS} from './lyScene2';
import {LY_SCENE3_PRESETS} from './lyScene3';
import {LY_SCENE4_PRESETS} from './lyScene4';
import {LY_SCENE5_PRESETS} from './lyScene5';
import {PROCESS_PRESETS} from './process';
import {SINH2_ANAT_PRESETS} from './sinh2Anat';
import {SINH2_CURVE_PRESETS} from './sinh2Curve';
import {SINH2_MISC_PRESETS} from './sinh2Misc';
import {SINH2_SCENE_PRESETS} from './sinh2Scene';
import {SINH3_PRESETS} from './sinh3';
import {SINH_LAB_PRESETS} from './sinhLab';
import {SINH_ANATOMY_PRESETS} from './sinhAnatomy';
import {SINH_CURVE_PRESETS} from './sinhCurve';
import {SINH_FEEDBACK_PRESETS} from './sinhFeedback';
import {SINH_PROCESS_PRESETS} from './sinhProcess';
import {TOAN_CURVE_PRESETS} from './toanCurve';
import {TOAN_SCENE1_PRESETS} from './toanScene1';
import {TOAN_SCENE2_PRESETS} from './toanScene2';
import {TOAN_TRIAL_PRESETS} from './toanTrial';
import {CURVE_TELLS} from './tells/curve';
import {HOA_TELLS} from './tells/hoa';
import {LY_TELLS} from './tells/ly';
import {SINH_TELLS} from './tells/sinh';
import {TOAN_TELLS} from './tells/toan';
import type {CurveData, PresetSpec} from './types';

export type {PresetSpec, PresetFamily} from './types';

/** Mọi preset. Thứ tự khai báo = thứ tự thử từ khóa: câu khớp nhiều preset thì lấy preset đứng trước. */
export const PRESETS: Record<string, PresetSpec> = {
  // Bài thí nghiệm Hóa đứng đầu: chúng luôn đi kèm "thí nghiệm/thực hành" nên không nuốt câu của mô phỏng khái niệm
  ...HOA_LAB_PRESETS,
  ...LY_LAB_PRESETS,
  ...SINH_LAB_PRESETS,
  ...CURVE_PRESETS,
  ...ANATOMY_PRESETS,
  ...PROCESS_PRESETS,
  ...FEEDBACK_PRESETS,
  ...SINH_CURVE_PRESETS,
  ...SINH_ANATOMY_PRESETS,
  ...SINH_PROCESS_PRESETS,
  ...SINH_FEEDBACK_PRESETS,
  ...SINH2_MISC_PRESETS,
  ...SINH3_PRESETS,
  ...SINH2_SCENE_PRESETS,
  ...SINH2_CURVE_PRESETS,
  ...SINH2_ANAT_PRESETS,
  // sơ đồ hệ (thủ tục, có khung chi tiết cơ quan) chỉ bắt câu hẹp "sơ đồ hệ thần kinh", "hệ cơ quan ở người"; câu chung về cơ thể/não/xương/thần kinh mở tập bản đồ 3D (BODY_PRESETS)
  ...BODY_ANAT_PRESETS,
  ...BODY_PRESETS,
  // 3D cụ thể (con lắc Newton, sóng điện từ, Trái Đất nghiêng) đứng trước họ cơ học chung để không bị từ khóa rộng như "va chạm" nuốt
  ...LY_SCENE3_PRESETS,
  // rơi tự do đứng trước động học chung ("chuyển động thẳng") để công thức và tên bài rơi tự do mở đúng mô phỏng riêng
  ...LY_FALL_PRESETS,
  ...LY_SCENE1_PRESETS,
  ...LY_SCENE2_PRESETS,
  // đứng trước đồ thị đun nước đá: "cân bằng nhiệt" mở bình nhiệt lượng kế
  ...LY_SCENE5_PRESETS,
  ...LY_CURVE_PRESETS,
  ...LY_SCENE4_PRESETS,
  ...HOA_SCENE1_PRESETS,
  ...HOA_SCENE2_PRESETS,
  ...HOA_SCENE3_PRESETS,
  ...HOA_CURVE_PRESETS,
  ...HOA_TABLE_PRESETS,
  ...HOA_FLOW_PRESETS,
  // Toán đứng cuối: từ khóa như "xác suất" rộng, không được nuốt câu của môn khác
  ...TOAN_SCENE1_PRESETS,
  ...TOAN_SCENE2_PRESETS,
  ...TOAN_CURVE_PRESETS,
  ...TOAN_TRIAL_PRESETS,
};
// lời "Đang diễn ra" viết ở thư mục tells/; cảnh đã có `tell` ngay trong dữ liệu thì giữ lời ấy
for (const [id, tell] of Object.entries({...LY_TELLS, ...HOA_TELLS, ...SINH_TELLS, ...TOAN_TELLS, ...CURVE_TELLS})) (PRESETS[id].data as {tell?: unknown}).tell ??= tell;

/** Bỏ dấu, hạ chữ thường: từ khóa preset viết không dấu. */
export function fold(s: string): string {
  return s.normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
}

/** không đứng giữa một từ */
const EDGE = '(?!(?<=[a-z])(?=[a-z]))';
const edged = new WeakMap<RegExp, RegExp>();
/** vị trí từ khóa trong chữ đã bỏ dấu, -1 nếu không có. Từ khóa phải trọn từ: "vuông tại A" không chứa "ống tai". */
export function keywordAt(spec: Pick<PresetSpec, 'keywords'>, folded: string): number {
  let re = edged.get(spec.keywords);
  if (!re) edged.set(spec.keywords, (re = new RegExp(`${EDGE}(?:${spec.keywords.source})${EDGE}`, spec.keywords.flags)));
  return re.exec(folded)?.index ?? -1;
}

export function matchPresetId(text: string): string | null {
  const t = fold(text || '');
  for (const [id, spec] of Object.entries(PRESETS)) {
    if (keywordAt(spec, t) < 0) continue;
    // "trái tim người lính", "tìm x" không phải quả tim
    if (/^(?:trai )?tim$/.test(edged.get(spec.keywords)!.exec(t)![0]) && !organInContext(text, 'tim')) continue;
    return id;
  }
  return null;
}

/** lệch đúng một chữ cái (thay, thiếu hoặc thừa; chữ số khác nhau là bài khác) */
function oneLetterOff(a: string, b: string): boolean {
  if (a === b || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (a[i] === b[i]) i++;
  const skipA = a.length >= b.length ? 1 : 0;
  const skipB = b.length >= a.length ? 1 : 0;
  return a.slice(i + skipA) === b.slice(i + skipB) && !/\d/.test((a[i] ?? '') + (b[i] ?? ''));
}
let names: [string, string][] | null = null;
/** Gõ sai một chữ trong tên bài dài → đúng bài đó, trước khi một từ khóa rộng hơn ("ma sát") giành mất câu. */
export function nearPresetId(text: string): string | null {
  const t = text.trim().normalize('NFC').toLowerCase();
  if (t.length < 12 || t.split(/\s+/).length < 3 || /[=<>^|]| \+ /.test(t)) return null;
  names ??= Object.entries(PRESETS).flatMap(([id, spec]) => spec.examples.map((e): [string, string] => [e.normalize('NFC').toLowerCase(), id]));
  if (names.some(([n]) => n === t)) return null;
  const ids = new Set(names.filter(([n]) => oneLetterOff(t, n)).map(([, id]) => id));
  return ids.size === 1 ? [...ids][0] : null;
}

export function makePresetBlueprint(id: string, focus?: OrganFocus): SimulationBlueprint {
  const spec = PRESETS[id];
  const f = focus && focus.preset === id && (focus.part || focus.detail) ? JSON.parse(JSON.stringify({part: focus.part, detail: focus.detail, sub: focus.sub})) : null;
  return {
    engine: spec.engine,
    templateId: id,
    recognizedLatex: `\\text{${spec.title}}`,
    ocrAlternatives: [],
    parameters: [],
    meta: f ? {preset: spec.family, focus: f} : {preset: spec.family},
    socraticQuestion: spec.question,
    curriculumLevel: spec.level ?? 'THPT_STANDARD',
  };
}

/** Trả blueprint nếu `text` khớp một preset; chỉ gọi SAU các bộ định tuyến cũ để không cướp câu của chúng. */
export function matchPreset(text: string): SimulationBlueprint | null {
  const id = matchPresetId(text);
  // atlas cơ thể người: "gan", "ruột non", "môn vị", "tủy sống"… → sơ đồ cả hệ, bộ phận tô nổi sẵn (hoặc mở thẳng khung chi tiết)
  const organ = matchOrgan(text);
  if (id) return makePresetBlueprint(id, organ ?? undefined);
  return organ && Object.prototype.hasOwnProperty.call(PRESETS, organ.preset) ? makePresetBlueprint(organ.preset, organ) : null;
}

/** Mô phỏng Hóa kiểu làm thí nghiệm (ống nghiệm ảo, chuẩn độ) cũng thuộc /lab dù không phải họ bench; chuẩn độ là template lõi, không phải preset. */
const LAB_EXTRA = new Set(['CHEM_HALOGEN_LAB', 'CHEM_VIRTUAL_TESTTUBE', 'CHEM_EQUILIBRIUM_TITRATION']);
/** Bài thực hành / thí nghiệm thuộc phòng thực hành `/lab`, không dựng trên bảng. */
export const isLabTemplate = (templateId: string): boolean => {
  const f = Object.prototype.hasOwnProperty.call(PRESETS, templateId) ? PRESETS[templateId].family : null;
  return f === 'CHEM_BENCH' || f === 'PHYS_BENCH' || LAB_EXTRA.has(templateId);
};
export const labHref = (templateId: string): string => `/lab?bai=${encodeURIComponent(templateId)}`;

/** mở bài với số liệu và phương án cho sẵn; số ngoài thang thì nới thang, không kẹp thành số khác */
/** `set.unit` = ["năm", "ngày"]: đề đo bằng đơn vị khác của bài thì đổi chữ đơn vị ở trục, thanh trượt và ô số đo */
export function withNumbers<D extends object>(source: D, set: Record<string, unknown>): D {
  const data = Array.isArray(set.unit) ? inUnit(source as unknown as CurveData, set.unit[0], set.unit[1]) as unknown as D : source;
  const fit = <Q extends {key: string}>(q: Q): Q => {
    const v = set[q.key];
    const r = q as Q & {min?: number; max?: number; options?: [string, string][]};
    if (r.options) return r.options.some(([k]) => k === v) ? {...q, value: v} : q;
    return typeof v === 'number' && Number.isFinite(v) && r.min !== undefined && r.max !== undefined ? {...q, value: v, min: Math.min(r.min, v), max: Math.max(r.max, v)} : q;
  };
  const d = data as {sliders?: {key: string}[]; params?: {key: string}[]; choices?: {key: string}[]; texts?: {key: string; value: string; maxLength?: number}[]};
  return {...data, ...(d.sliders && {sliders: d.sliders.map(fit)}), ...(d.params && {params: d.params.map(fit)}), ...(d.choices && {choices: d.choices.map(fit)}), ...(d.texts && {texts: d.texts.map((q) => (typeof set[q.key] === 'string' ? {...q, value: (set[q.key] as string).slice(0, q.maxLength)} : q))})};
}
const inUnit = (d: CurveData, from: string, to: string): CurveData => ({
  ...d, xLabel: d.xLabel.replace(from, to), params: d.params.map((q) => (q.unit === from ? {...q, unit: to} : q)),
  readouts: d.readouts?.map((q) => ({...q, value: (p) => q.value(p).replace(from, to)})),
});
