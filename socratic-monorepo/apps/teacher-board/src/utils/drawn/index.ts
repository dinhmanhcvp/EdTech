/** Hình Lí, Hóa, Sinh vẽ tay → mô hình chạy được theo đúng hình. Nhận hình trên máy, chữ chỉ dùng để điền số. */
import type {SimulationBlueprint} from '@socratic/types';
import type {SceneData} from '../presets/types';
import {bohr, organic, pedigree} from './chembio';
import {graphs} from './graph';
import type {Pt, StrokeLike} from './ink';
import {buoyancy, incline, lever, pendulum, pulley, springMass, type Fig, type Found} from './mech';
import {lens, mirror, refraction} from './optics';
import {bohrScene, organicScene, pedigreeScene} from './sceneChemBio';
import {buoyScene, inclineScene, leverScene, pendulumScene, pulleyScene, springScene} from './sceneMech';
import {energyScene, growthScene, lensScene, mirrorScene, motionScene, refractionScene} from './sceneOptics';
import {solenoid, solenoidScene} from './solenoid';
import {fillSlots, leftover, look, notesFromText, notesOf, type Note} from './shapes';

export type Subject = 'PHYSICS' | 'CHEMISTRY' | 'BIOLOGY' | 'MATH' | undefined;
interface Kind {
  engine: 'PHYSICS' | 'CHEMISTRY' | 'BIOLOGY';
  title: string;
  scene: (f: Fig) => SceneData;
  /** câu hỏi mở đầu: đoán trước, thử, rồi phản biện */
  ask: string;
  /** dùng lại một bài có sẵn (cảnh 3D, lý thuyết, lời đọc theo mã này) */
  as?: string;
}
export const KINDS: Record<string, Kind> = {
  solenoid: {engine: 'PHYSICS', title: 'Lõi sắt và ống dây vừa vẽ', scene: solenoidScene, as: 'PHYS_ELECTROMAGNET', ask: 'Trước khi đưa lõi qua ống dây: em đoán cảm ứng từ trong ống lớn nhất khi lõi ở đâu? Sau khi thử: ghi B khi lõi ở ngoài, vào một nửa và vào hết. Bạn em nói "lõi sắt tự sinh ra từ trường nên tắt dòng điện vẫn hút" — số liệu của em nói gì?'},
  lever: {engine: 'PHYSICS', title: 'Đòn bẩy vừa vẽ', scene: leverScene, ask: 'Trước khi dời vật: em đoán phải đặt vật nhẹ gần hay xa điểm tựa để thanh cân bằng? Sau khi thử: ghi khối lượng, cánh tay đòn hai bên em đọc được. Bạn em nói "vật nặng hơn luôn kéo thanh xuống", hãy dùng số của em để đồng ý hoặc phản bác.'},
  incline: {engine: 'PHYSICS', title: 'Mặt phẳng nghiêng vừa vẽ', scene: inclineScene, ask: 'Trước khi tăng góc nghiêng: em đoán vật nặng hay vật nhẹ trượt trước? Sau khi thử: ghi góc bắt đầu trượt của hai khối lượng khác nhau. Bạn em nói "vật nặng dễ trượt hơn", số của em nói gì?'},
  pendulum: {engine: 'PHYSICS', title: 'Con lắc đơn vừa vẽ', scene: pendulumScene, ask: 'Trước khi thử: em đoán đổi khối lượng hay đổi chiều dài dây sẽ làm chu kì thay đổi? Sau khi thử: ghi chu kì của hai chiều dài. Bạn em nói "quả nặng dao động nhanh hơn", hãy phản biện bằng số đọc được.'},
  spring: {engine: 'PHYSICS', title: 'Con lắc lò xo vừa vẽ', scene: springScene, ask: 'Trước khi tăng biên độ: em đoán chu kì tăng, giảm hay giữ nguyên? Sau khi thử: ghi chu kì ở hai biên độ. Bạn em nói "kéo xa hơn thì dao động lâu hơn", số của em nói gì?'},
  buoy: {engine: 'PHYSICS', title: 'Vật trong chất lỏng vừa vẽ', scene: buoyScene, ask: 'Trước khi đổi chất lỏng: em đoán lực đẩy tăng hay giảm khi chất lỏng nặng hơn? Sau khi thử: ghi trọng lượng và lực đẩy. Bạn em nói "vật chìm thì không có lực đẩy", hãy dùng số để phản bác.'},
  pulley: {engine: 'PHYSICS', title: 'Ròng rọc vừa vẽ', scene: pulleyScene, ask: 'Trước khi chạy: em đoán hệ sẽ chuyển động thế nào, lực kéo dây so với trọng lượng ra sao? Sau khi thử: ghi các số đọc được. Bạn em nói "ròng rọc nào cũng làm nhẹ đi một nửa", hãy phản biện.'},
  lens: {engine: 'PHYSICS', title: 'Thấu kính vừa vẽ', scene: lensScene, ask: 'Trước khi dời vật: em đoán ảnh đổi thế nào khi vật tới gần kính? Sau khi thử: ghi d, d′ và tính chất ảnh ở hai vị trí. Bạn em nói "ảnh ảo thì luôn nhỏ hơn vật", số của em nói gì?'},
  mirror: {engine: 'PHYSICS', title: 'Tia sáng trên gương vừa vẽ', scene: mirrorScene, ask: 'Trước khi quay tia tới: em đoán góc giữa hai tia đổi bao nhiêu khi góc tới tăng 10°? Sau khi thử: ghi số đọc được. Bạn em đo góc tới từ mặt gương, bạn sai ở đâu?'},
  refraction: {engine: 'PHYSICS', title: 'Tia khúc xạ vừa vẽ', scene: refractionScene, ask: 'Trước khi tăng góc tới: em đoán góc khúc xạ có tăng theo đúng tỉ lệ không? Sau khi thử: ghi hai cặp góc. Bạn em nói "góc tới gấp đôi thì góc khúc xạ gấp đôi", hãy kiểm tra.'},
  motion: {engine: 'PHYSICS', title: 'Đồ thị chuyển động vừa vẽ', scene: motionScene, ask: 'Trước khi chạy: em đoán đoạn nào vật chuyển động nhanh dần, đều, chậm dần? Sau khi chạy: ghi độ dốc và diện tích ở một đoạn. Bạn em nói "đồ thị đi xuống là vật đi lùi", đúng hay sai?'},
  energy: {engine: 'CHEMISTRY', title: 'Giản đồ năng lượng vừa vẽ', scene: energyScene, ask: 'Trước khi thêm xúc tác: em đoán đại lượng nào đổi, đại lượng nào giữ nguyên? Sau khi thử: ghi Eₐ và ΔH trước, sau. Bạn em nói "xúc tác làm phản ứng toả nhiều nhiệt hơn", số của em nói gì?'},
  organic: {engine: 'CHEMISTRY', title: 'Phân tử hữu cơ vừa vẽ', scene: organicScene, ask: 'Trước khi đổi nhóm: em đoán công thức phân tử thay đổi thế nào? Sau khi thử: ghi công thức và loại hợp chất của hai nhóm khác nhau. Bạn em đếm thiếu H vì "không thấy vẽ", hãy giải thích.'},
  bohr: {engine: 'CHEMISTRY', title: 'Vỏ nguyên tử vừa vẽ', scene: bohrScene, ask: 'Trước khi bớt electron: em đoán nguyên tố có đổi không? Sau khi thử: ghi điện tích và số electron lớp ngoài cùng. Bạn em nói "mất electron thì thành nguyên tố khác", hãy phản biện.'},
  growth: {engine: 'BIOLOGY', title: 'Đường tăng trưởng vừa vẽ', scene: growthScene, ask: 'Trước khi giảm sức chứa: em đoán lúc nào quần thể tăng nhanh nhất? Sau khi thử: ghi số cá thể ở lúc ấy. Bạn em nói "càng đông thì càng tăng nhanh", số của em nói gì?'},
  pedigree: {engine: 'BIOLOGY', title: 'Phả hệ vừa vẽ', scene: pedigreeScene, ask: 'Trước khi chọn giả thuyết: em đoán gene bệnh trội hay lặn, nằm trên NST nào? Sau khi thử: ghi người làm em loại một giả thuyết. Bạn em nói "bố mẹ khoẻ thì con chắc chắn khoẻ", hãy phản biện bằng sơ đồ.'},
};
export const drawnId = (kind: string) => `DRAWN_${kind.toUpperCase()}`;
export const DRAWN_IDS = Object.keys(KINDS).map(drawnId);

export interface Drawn extends Found {
  /** cụm chữ cạnh hình và chữ đã đọc được */
  notes: Note[];
  /** chỉ số nét là chữ: giữ lại trên bảng */
  labels: number[];
  /** hình trước khi điền số, để điền lại khi AI đọc xong */
  raw: Fig;
}

/** điền số ghi trên hình; số chưa ghi thì suy theo tỉ lệ hình vẽ */
function fill(hit: Found, notes: Note[], reach: number): Fig {
  const got = fillSlots(hit.slots, notes, reach);
  const num = {...hit.fig.num, ...got};
  if (hit.fig.kind === 'lever') {
    const own = Object.keys(got).filter((k) => k[0] === 'd');
    if (own.length) {
      // độ dài ghi trên bảng cho biết tỉ lệ thật của cả thanh
      const k = own.reduce((s, d) => s + got[d] / hit.fig.num[d], 0) / own.length;
      Object.keys(num).filter((d) => d[0] === 'd' && !(d in got)).forEach((d) => (num[d] = Number((hit.fig.num[d] * k).toPrecision(2))));
      const [l, r] = hit.fig.bar as [number, number];
      const loads = hit.fig.loads as {side: number}[];
      const need = (side: number) => Math.max(0, ...loads.map((q, i) => (q.side === side ? num[`d${i}`] : 0)));
      return {...hit.fig, num, bar: [Math.max(l * k, need(-1)), Math.max(r * k, need(1))]};
    }
  }
  if (hit.fig.kind === 'incline' && 'h' in num) {
    // cho chiều cao h: suy góc từ chiều dài, hoặc suy chiều dài từ góc
    const h = num.h;
    if ('len' in got && h < num.len) num.al = 'al' in got ? num.al : Math.round((Math.asin(h / num.len) * 1800) / Math.PI) / 10;
    else num.len = Number((h / Math.sin((num.al * Math.PI) / 180)).toPrecision(3));
    delete num.h;
  }
  if (hit.fig.kind === 'buoy' && 'm' in num) {
    if (!('rho' in got)) num.rho = Number(((num.m / num.V) * 1e6).toPrecision(4));
    else if (!('V' in got)) num.V = Number(((num.m / num.rho) * 1e6).toPrecision(4));
    delete num.m;
  }
  const fig = {...hit.fig, num};
  return hit.refine ? hit.refine(fig, notes) : fig;
}

/**
 * Các cách hiểu hình vừa vẽ, khả dĩ nhất đứng đầu; rỗng = không phải hình Lí, Hóa, Sinh đã biết.
 * `read`: đọc một cụm nét chữ trên máy; `typed`: chữ gõ sẵn nằm cạnh hình.
 */
export function recognizeDrawn(ink: StrokeLike[], o: {read?: (idx: number[]) => string; typed?: Note[]; subject?: Subject} = {}): Drawn[] {
  const L = look(ink);
  if (!L || ink.length < 2) return [];
  const {subject} = o;
  // ống dây đứng trước lò xo: lõi chạm miệng ống trông như vật gắn đầu lò xo
  // lò xo đứng trước con lắc đơn: lò xo treo cũng là một nét thẳng đứng nối trần với vật
  const one = [lever, incline, solenoid, springMass, pendulum, buoyancy, pulley, lens, mirror, refraction, bohr, pedigree].flatMap((f) => f(L) ?? []);
  let hits: Found[] = one.slice(0, 1);
  if (!hits.length && subject !== 'MATH') hits = [organic(L, subject === 'CHEMISTRY')].filter((h): h is Found => !!h);
  if (!hits.length && subject !== 'MATH') hits = graphs(L);
  const out = hits.map((h): Drawn => {
    const {labels} = leftover(L, h.used);
    const notes = [...(o.typed ?? []), ...notesOf(L, labels, o.read)];
    return {...h, fig: fill(h, notes, 0.55 * L.span), notes, labels, raw: h.fig};
  });
  if (out.length < 2) return out;
  // cùng một đồ thị: chữ trên trục, rồi môn đang dạy quyết định
  const own = out.filter((h) => h.fig.q).concat(out.filter((h) => !h.fig.q && KINDS[h.fig.kind].engine === subject));
  return own.length ? own.slice(0, 1) : out.map((h) => ({...h, sure: false}));
}

/** AI đọc xong chữ trong vùng khoanh (không kèm vị trí): điền lại; null khi không có gì mới */
export function relabelDrawn(d: Drawn, text: string): Drawn | null {
  const spots = d.notes.map((n) => n.c);
  if (!spots.length) return null;
  const read = d.notes.filter((n) => n.text);
  const lines = text.split(/\n|\\\\/).map((s) => s.trim()).filter(Boolean);
  // nhóm nguyên tử, chữ trên trục: ghép theo thứ tự đọc khi số cụm khớp nhau
  const notes = d.fig.mol || d.refine ? (lines.length === spots.length ? notesByOrder(lines, spots) : null) : notesFromText(text, spots, d.slots);
  if (!notes?.length) return null;
  const merged = [...notes, ...read.filter((n) => !notes.some((m) => m.c === n.c))];
  const span = Math.max(...d.tidy.flat().map((p) => p.x)) - Math.min(...d.tidy.flat().map((p) => p.x));
  const fig = fill({...d, fig: d.raw}, merged, Math.max(span, 200));
  return JSON.stringify(fig) === JSON.stringify(d.fig) ? null : {...d, fig, notes: merged};
}
const notesByOrder = (lines: string[], spots: Pt[]): Note[] => {
  const order = [...spots].sort((a, b) => (Math.abs(a.y - b.y) > 24 ? a.y - b.y : a.x - b.x));
  return lines.map((text, i) => ({c: order[i], text}));
};

/** mô tả ngắn cho trợ giảng AI */
const describe = (f: Fig) => {
  const nums = Object.entries(f.num).map(([k, v]) => `${k} = ${v}`).join(', ');
  return `${KINDS[f.kind].title}${nums ? ` (${nums})` : ''}`;
};
export function makeDrawnBlueprint(fig: Fig): SimulationBlueprint {
  const k = KINDS[fig.kind];
  return {
    engine: k.engine, templateId: drawnId(fig.kind), recognizedLatex: `\\text{${k.title}}`, ocrAlternatives: [], parameters: [],
    meta: {preset: 'SCENE_LAB', drawn: fig, mo_ta: describe(fig)}, socraticQuestion: k.ask, curriculumLevel: 'THPT_STANDARD',
  } as unknown as SimulationBlueprint;
}
export const drawnScene = (fig: Fig): SceneData => KINDS[fig.kind].scene(fig);
