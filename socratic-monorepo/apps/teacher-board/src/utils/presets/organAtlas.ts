/**
 * Atlas cơ thể người (logic thuần): từ một cơ quan / bộ phận viết trên bảng ("gan", "ruột non", "môn vị", "tủy sống", "cơ thể người")
 * tìm sơ đồ 3D của CẢ HỆ chứa nó, bộ phận được tô nổi sẵn, và (với tên phần nhỏ như "môn vị", "dịch vị") mở thẳng khung chi tiết của cơ quan.
 *
 * So khớp có dấu khi chữ viết có dấu (để "gần" không thành "gan", "phơi" không thành "phổi"); chữ viết không dấu thì so với bản bỏ dấu
 * của cùng mẫu. Ranh giới từ theo chữ cái Unicode (\b của JS không hiểu chữ có dấu).
 */
export interface OrganFocus {
  /** preset của cả hệ */
  preset: string;
  /** bộ phận được chọn sẵn (tô nổi) trong hệ */
  part?: string;
  /** khung chi tiết cơ quan mở ngay (khóa của ORGAN_DETAIL) */
  detail?: string;
  /** phần nhỏ được chọn sẵn trong khung chi tiết */
  sub?: string;
}

const DIG = 'BIO_DIGESTIVE_SYSTEM';
const RES = 'BIO_RESPIRATORY_SYSTEM';
const HEART = 'BIO_HEART_CIRCULATION';
const NEPH = 'BIO_NEPHRON';
const NERV = 'BIO_NERVOUS_SYSTEM';
const BODY = 'BIO_BODY_SYSTEMS';
const EYE = 'BIO_SENSE_ORGANS';
const EAR = 'BIO_EAR_HEARING';

/** mẫu viết thường, có dấu; `<` / `>` = ranh giới từ */
type Entry = [pattern: string, focus: OrganFocus];

/** Cụ thể trước, chung sau: "dịch vị" (phần nhỏ của dạ dày) đứng trước "dạ dày", "ruột non" trước "ruột". */
const ENTRIES: Entry[] = [
  // ---- cả cơ thể
  ['<(?:cơ thể (?:con )?người|các hệ cơ quan|hệ cơ quan(?: (?:ở|của) người)?|giải phẫu (?:cơ thể )?người|human body)>', {preset: BODY}],
  ['<(?:hệ vận động|bộ xương(?: người)?|xương người|hệ xương|hệ cơ xương)>', {preset: BODY, part: 'skeletal'}],
  ['<(?:hệ nội tiết|tuyến nội tiết)>', {preset: BODY, part: 'endocrine'}],
  // ---- dạ dày: phần nhỏ → mở thẳng khung chi tiết
  ['<(?:dịch vị|dịch dạ dày|acid dạ dày|acid dạ dày|hcl dạ dày)>', {preset: DIG, part: 'stomach', detail: 'stomach', sub: 'juice'}],
  ['<tâm vị>', {preset: DIG, part: 'stomach', detail: 'stomach', sub: 'cardia'}],
  ['<(?:đáy vị|phình vị|thượng vị)>', {preset: DIG, part: 'stomach', detail: 'stomach', sub: 'fundus'}],
  ['<thân vị>', {preset: DIG, part: 'stomach', detail: 'stomach', sub: 'body'}],
  ['<(?:hang vị|hạ vị)>', {preset: DIG, part: 'stomach', detail: 'stomach', sub: 'antrum'}],
  ['<môn vị>', {preset: DIG, part: 'stomach', detail: 'stomach', sub: 'pylorus'}],
  ['<(?:niêm mạc dạ dày|nếp gấp dạ dày|tuyến vị)>', {preset: DIG, part: 'stomach', detail: 'stomach', sub: 'mucosa'}],
  ['<(?:dạ dày|bao tử|stomach)>', {preset: DIG, part: 'stomach'}],
  // ---- gan, mật
  ['<(?:tiểu thùy gan|tế bào gan)>', {preset: DIG, part: 'liver', detail: 'liver', sub: 'lobule'}],
  ['<(?:tĩnh mạch cửa)>', {preset: DIG, part: 'liver', detail: 'liver', sub: 'portal'}],
  ['<túi mật>', {preset: DIG, part: 'gallbladder'}],
  ['<(?:dịch mật|ống mật(?: chủ)?|mật)>', {preset: DIG, part: 'gallbladder', detail: 'liver', sub: 'duct'}],
  ['<(?:lá gan|gan|liver)>', {preset: DIG, part: 'liver'}],
  // ---- ruột
  ['<tá tràng>', {preset: DIG, part: 'small', detail: 'small', sub: 'duodenum'}],
  ['<hỗng tràng>', {preset: DIG, part: 'small', detail: 'small', sub: 'jejunum'}],
  ['<hồi tràng>', {preset: DIG, part: 'small', detail: 'small', sub: 'ileum'}],
  ['<(?:lông ruột|nhung mao(?: ruột)?|vi nhung mao)>', {preset: DIG, part: 'small', detail: 'small', sub: 'villi'}],
  ['<dịch ruột>', {preset: DIG, part: 'small', detail: 'small', sub: 'juice'}],
  ['<(?:ruột thừa|manh tràng)>', {preset: DIG, part: 'large', detail: 'large', sub: 'cecum'}],
  ['<(?:kết tràng|đại tràng)(?: (?:lên|ngang|xuống|sigma))?>', {preset: DIG, part: 'large'}],
  ['<trực tràng>', {preset: DIG, part: 'large', detail: 'large', sub: 'rectum'}],
  ['<ruột non>', {preset: DIG, part: 'small'}],
  ['<ruột già>', {preset: DIG, part: 'large'}],
  ['<(?:ruột|đường ruột|intestine)>', {preset: DIG, part: 'small'}],
  // ---- các cơ quan tiêu hóa khác
  ['<(?:dịch tụy|tuyến tụy|tụy|tuỵ)>', {preset: DIG, part: 'pancreas'}],
  ['<thực quản>', {preset: DIG, part: 'esophagus'}],
  ['<(?:khoang miệng|tuyến nước bọt|nước bọt|răng|lưỡi)>', {preset: DIG, part: 'mouth'}],
  ['<hậu môn>', {preset: DIG, part: 'anus'}],
  // ---- hô hấp
  ['<(?:phổi phải|phổi trái|thùy phổi|màng phổi|lá phổi|phổi|lung)>', {preset: RES, part: 'lungs'}],
  ['<(?:thanh quản|hầu|họng|khoang mũi|mũi)>', {preset: RES, part: 'nose'}],
  ['<cơ hoành>', {preset: RES, part: 'diaphragm'}],
  ['<khí quản>', {preset: RES, part: 'trachea'}],
  ['<(?:phế quản|tiểu phế quản)>', {preset: RES, part: 'bronchi'}],
  ['<phế nang>', {preset: RES, part: 'alveoli'}],
  ['<(?:hệ hô hấp|hô hấp(?! tế))>', {preset: RES}],
  // ---- tuần hoàn
  ['<(?:hệ tuần hoàn|tuần hoàn máu|mạch máu|động mạch|tĩnh mạch|mao mạch|tim mạch)>', {preset: HEART}],
  // ---- thần kinh (trước bài tiết: viết không dấu "than kinh" không được nhận thành "thận")
  ['<(?:thùy trán)>', {preset: NERV, part: 'brain', detail: 'brain', sub: 'frontal'}],
  ['<(?:thùy đỉnh)>', {preset: NERV, part: 'brain', detail: 'brain', sub: 'parietal'}],
  ['<(?:thùy thái dương)>', {preset: NERV, part: 'brain', detail: 'brain', sub: 'temporal'}],
  ['<(?:thùy chẩm)>', {preset: NERV, part: 'brain', detail: 'brain', sub: 'occipital'}],
  ['<tiểu não>', {preset: NERV, part: 'cerebellum'}],
  ['<(?:thân não|hành não|hành tủy|cầu não|não giữa)>', {preset: NERV, part: 'brainstem'}],
  ['<chất xám>', {preset: NERV, part: 'spinal', detail: 'spinal', sub: 'gray'}],
  ['<chất trắng>', {preset: NERV, part: 'spinal', detail: 'spinal', sub: 'white'}],
  ['<rễ trước>', {preset: NERV, part: 'spinal', detail: 'spinal', sub: 'ventral'}],
  ['<rễ sau>', {preset: NERV, part: 'spinal', detail: 'spinal', sub: 'dorsal'}],
  ['<(?:cung phản xạ tủy|lát cắt tủy sống)>', {preset: NERV, part: 'spinal', detail: 'spinal'}],
  ['<(?:tủy sống|tuỷ sống|spinal cord)>', {preset: NERV, part: 'spinal'}],
  ['<(?:dây thần kinh|thần kinh ngoại biên|dây thần kinh tủy|dây thần kinh tuỷ)>', {preset: NERV, part: 'nerves'}],
  ['<(?:hạch thần kinh|thần kinh giao cảm|giao cảm|đối giao cảm|thần kinh sinh dưỡng)>', {preset: NERV, part: 'ganglia'}],
  ['<(?:đại não|vỏ não|bộ não|não bộ|não|brain)>', {preset: NERV, part: 'brain'}],
  ['<(?:hệ thần kinh|thần kinh trung ương|nervous system)>', {preset: NERV}],
  // ---- bài tiết
  ['<(?:vỏ thận|tủy thận|tuỷ thận|tháp thận)>', {preset: NEPH, detail: 'kidney', sub: 'cortex'}],
  ['<bể thận>', {preset: NEPH, part: 'pelvis', detail: 'kidney', sub: 'pelvis'}],
  ['<(?:niệu quản|bàng quang|niệu đạo)>', {preset: NEPH, part: 'pelvis', detail: 'kidney', sub: 'ureter'}],
  ['<(?:quả thận|thận|kidney|hệ bài tiết|bài tiết nước tiểu)>', {preset: NEPH, detail: 'kidney'}],
  // ---- giác quan (chỉ khi viết riêng tên cơ quan: "tai", "mắt" ngắn, dễ trùng)
  ['^\\s*(?:con |đôi |cái )?(?:mắt|nhãn cầu)(?: người)?\\s*$', {preset: EYE}],
  ['^\\s*(?:đôi |cái )?tai(?: người)?\\s*$', {preset: EAR}],
];

/** Bỏ dấu, hạ chữ thường (giống `fold` của preset, nhưng giữ khoảng trắng, dấu câu). */
export function foldVi(s: string): string {
  return s.normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
}
const toRe = (pat: string) => new RegExp(pat.replace(/</g, '(?<![\\p{L}\\p{N}])').replace(/>/g, '(?![\\p{L}\\p{N}])'), 'u');
const COMPILED = ENTRIES.map(([pat, focus]) => ({accent: toRe(pat), plain: toRe(foldVi(pat)), focus}));

/** chữ đi kèm không làm đổi nghĩa tên cơ quan ("lá gan của người", "vẽ quả tim") */
const COMPANY = new Set('la qua trai cai con nguoi cua o trong va ve xem mo phong hinh so do 3d hai doi bo'.split(' '));
const CUE = '<(?:cấu tạo|chức năng|giải phẫu|bộ phận|cơ quan|hoạt động|máu|hô hấp|tiêu hóa|bài tiết|thần kinh|nước tiểu|enzyme|co bóp|lọc|trao đổi khí|tế bào|bệnh)>';
const CUE_RE = {accent: toRe(CUE), plain: toRe(foldVi(CUE))};

/** Tên cơ quan một tiếng ("gan", "thận", "trái tim") trong câu dài chỉ tính khi câu có dấu hiệu môn học ("cẩn thận" không phải thận). */
export function organInContext(text: string, word: string): boolean {
  const raw = (text || '').normalize('NFC').toLowerCase();
  const plain = foldVi(raw);
  if (plain === raw ? CUE_RE.plain.test(raw) : CUE_RE.accent.test(raw)) return true;
  return plain.replace(toRe(`<${foldVi(word)}>`), ' ').split(/[^a-z0-9]+/).every((w) => !w || COMPANY.has(w));
}

/** Cơ quan / hệ viết trong chữ → hệ chứa nó, bộ phận tô nổi, khung chi tiết (nếu là phần nhỏ); null nếu không nhắc cơ quan nào. */
export function matchOrgan(text: string): OrganFocus | null {
  const raw = (text || '').normalize('NFC').toLowerCase();
  if (!raw.trim()) return null;
  const plainOnly = foldVi(raw) === raw; // viết không dấu
  for (const c of COMPILED) {
    const hit = (plainOnly ? c.plain : c.accent).exec(raw)?.[0].trim();
    if (hit !== undefined && (/\s/.test(hit) || organInContext(raw, hit))) return c.focus;
  }
  return null;
}

/** Từ khóa cơ quan, viết liền không dấu: bộ khớp gần đúng tên mô phỏng (viKeywords) không được "sửa" chúng thành tên khác ("hệ thần kinh" ≠ "thấu kính"). */
export const ORGAN_WORDS = ['thankinh', 'daday', 'ruotnon', 'ruotgia', 'ruotthua', 'tuysong', 'cothenguoi', 'tieunao', 'thannao', 'tuimat', 'thucquan', 'tructrang', 'haumon', 'monvi', 'tamvi', 'dichvi', 'laphoi', 'quathan'];

/** Bộ phận nào của hệ có khung chi tiết riêng (chạm lần nữa / nút "Xem chi tiết" để mở). */
export const DETAIL_OF: Record<string, Record<string, string>> = {
  [DIG]: {stomach: 'stomach', liver: 'liver', gallbladder: 'liver', small: 'small', large: 'large'},
  [RES]: {lungs: 'lungs', bronchi: 'lungs', alveoli: 'lungs', trachea: 'lungs'},
  [NEPH]: {pelvis: 'kidney', collecting: 'kidney'},
  [NERV]: {brain: 'brain', cerebellum: 'brain', brainstem: 'brain', spinal: 'spinal', nerves: 'spinal'},
  // tập bản đồ 3D (mô hình Blender, utils/presets/body.ts): chạm lại một cơ quan cũng mở khung chi tiết của nó
  BIO_HUMAN_BODY: {stomach: 'stomach', liver: 'liver', gallbladder: 'liver', smallint: 'small', largeint: 'large', lung: 'lungs', trachea: 'lungs', kidney: 'kidney', ureter: 'kidney', brain: 'brain', spinal: 'spinal'},
  BIO_BRAIN: {frontal: 'brain', parietal: 'brain', temporal: 'brain', occipital: 'brain', cerebellum: 'brain', midbrain: 'brain', pons: 'brain', medulla: 'brain', thalamus: 'brain', callosum: 'brain'},
  BIO_NERVOUS_BODY: {brain: 'brain', cerebellum: 'brain', spinal_cord: 'spinal'},
};
/** Cơ thể người: chạm một hệ → mở sơ đồ 3D của hệ đó (hoặc khung chi tiết cơ quan tiêu biểu khi hệ chưa có sơ đồ riêng). */
export const SYSTEM_OF: Record<string, {preset?: string; detail?: string}> = {
  nervous: {preset: NERV},
  circulatory: {preset: HEART},
  respiratory: {preset: RES},
  digestive: {preset: DIG},
  excretory: {preset: NEPH, detail: 'kidney'},
};
