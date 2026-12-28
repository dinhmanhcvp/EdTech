/** Người B: bộ đo lệnh giọng nói chỉnh mô hình. Chỉ đo khi đặt VOICE_B=<tệp ghi>. */
import {cleanup, act, render} from '@testing-library/react';
import React from 'react';
import {describe, expect, it, vi} from 'vitest';
import {SimulationWidget} from '../components/canvas/SimulationWidget';
import {initialP, initialS, liveControls} from '../engines/families/Controls';
import {preloadEngines} from '../engines/lazyEngines';
import {ADVANCED_TEMPLATES} from '../utils/advancedStemModels';
import {LEGACY_BLUEPRINTS} from '../utils/legacyBlueprints';
import {fitControl, liveState, type LiveControl, type LiveState, type ModelAct} from '../utils/liveModel';
import {isLabTemplate, PRESETS} from '../utils/presets';
import {conds, type PresetSpec} from '../utils/presets/types';
import {trialBlueprint} from '../utils/trialModel';
import {voiceOrders} from '../utils/voice/modelVoice';

const none = () => null;
const state = (id: string, controls: LiveControl[], extra: Partial<LiveState> = {}): LiveState => ({id, title: PRESETS[id].title, controls, readouts: [], parts: [], names: [], canRun: false, canTurn: false, stories: [id], ...extra});

/** dựng trạng thái như các họ engine khai trong useLiveModel; `pick` = lựa chọn cần đặt để điều khiển có `when` hiện ra */
function stateOf(id: string, pick: Record<string, string> = {}): LiveState {
  const spec = PRESETS[id] as PresetSpec;
  switch (spec.family) {
    case 'SCENE_LAB':
    case 'TRIAL_LAB': {
      const d = spec.data;
      return state(id, liveControls(d, initialP(d), {...initialS(d), ...pick}), {canRun: spec.family === 'TRIAL_LAB' || !!spec.data.time});
    }
    case 'CURVE_LAB':
      return state(id, liveControls({sliders: spec.data.params}, initialP({sliders: spec.data.params}), {}));
    case 'FEEDBACK_SYSTEM': {
      const d = spec.data;
      return state(id, [...liveControls({sliders: d.params}, initialP({sliders: d.params}), {}), ...d.toggles.map((q): LiveControl => ({key: q.key, label: q.label, kind: 'toggle', value: q.value ? 1 : 0}))], {canRun: true});
    }
    case 'PROCESS_STEPS':
      return state(id, [{key: 'step', label: 'Bước', kind: 'choice', value: '1', options: spec.data.steps.map((x, i): [string, string] => [String(i + 1), x.title])}], {canRun: true});
    case 'ANATOMY_FLOW':
      return state(id, [], {parts: spec.data.parts.filter((x) => x.label).map((x) => ({id: x.id, label: x.label}))});
    case 'TABLE_LAB':
      return state(id, [], {parts: spec.data.cells.map((c) => ({id: c.id, label: c.title}))});
    default:
      return state(id, []);
  }
}

const IDS = Object.keys(PRESETS).filter((id) => !isLabTemplate(id));

const n = (key: string, label: string, value: number, min: number, max: number, step: number, unit = ''): LiveControl => ({key, label, kind: 'number', value, min, max, step, unit});
const core = (id: string, title: string, controls: LiveControl[]): LiveState => ({id, title, controls, readouts: [], parts: [], names: [], canRun: true, canTurn: false, stories: []});
const CORE: LiveState[] = [
  core('nghieng', 'Mặt phẳng nghiêng', [n('a', 'Góc nghiêng α', 30, 0, 60, 1, '°'), n('mu', 'Hệ số ma sát μ', 0.2, 0, 1, 0.05), n('m', 'Khối lượng vật m', 2, 0.5, 10, 0.5, 'kg')]),
  core('lac', 'Con lắc đơn', [n('l', 'Chiều dài dây l', 1, 0.2, 3, 0.1, 'm'), n('a', 'Góc lệch ban đầu', 10, 1, 30, 1, '°'), n('m', 'Khối lượng m', 0.5, 0.1, 2, 0.1, 'kg')]),
  core('kinh', 'Thấu kính mỏng', [n('f', 'Tiêu cự f', 10, 5, 30, 1, 'cm'), n('d', 'Khoảng cách vật d', 30, 5, 80, 1, 'cm'), n('h', 'Chiều cao vật h', 4, 1, 10, 0.5, 'cm')]),
  core('nem', 'Ném xiên', [n('v', 'Vận tốc ban đầu v₀', 20, 5, 50, 1, 'm/s'), n('g', 'Góc ném α', 45, 5, 85, 1, '°'), n('h', 'Độ cao h', 10, 0, 50, 1, 'm')]),
  core('mach', 'Mạch điện', [n('R1', 'Điện trở R₁', 4, 1, 50, 1, 'Ω'), n('R2', 'Điện trở R₂', 6, 1, 50, 1, 'Ω'), n('U', 'Hiệu điện thế U', 12, 1, 24, 1, 'V')]),
];

const slow = () => void vi.stubGlobal('requestAnimationFrame', (f: FrameRequestCallback) => setTimeout(() => f(performance.now()), 120));
/** trạng thái thật của các engine tự vẽ điều khiển */
async function engines(): Promise<LiveState[]> {
  slow();
  await preloadEngines();
  const out: LiveState[] = [];
  const ids = [...Object.keys(ADVANCED_TEMPLATES), ...Object.keys(LEGACY_BLUEPRINTS), 'MATH_GRAPH', 'PHYS_GAS_STATE_PV', 'PHYS_DOUBLE_PENDULUM', 'PHYS_OPTICS_LENS', 'CHEM_REACTION_LAB', 'BIO_HEART_CYCLE', 'BIO_PUNNETT_SQUARE', 'BIO_OSMOSIS_CELL'];
  for (const id of new Set(ids)) {
    if (PRESETS[id]) continue;
    try {
      render(<SimulationWidget blueprint={trialBlueprint(id)!} />);
      await act(async () => void (await new Promise((r) => setTimeout(r, 5))));
      const st = liveState();
      if (st?.controls.some((c) => c.kind === 'number')) out.push(st);
    } catch {
      /* bỏ qua mô hình không dựng được trong jsdom */
    }
    cleanup();
  }
  return out;
}

const WORD = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'];
const UNIT: Record<string, string> = {'°C': 'độ c', độ: 'độ', '°': 'độ', '%': 'phần trăm', kg: 'ki lô gam', g: 'gam', m: 'mét', cm: 'xen ti mét', mm: 'mi li mét', 'm/s': 'mét trên giây', 'm/s²': 'mét trên giây bình phương', N: 'niu tơn', 'N/m': 'niu tơn trên mét', s: 'giây', Hz: 'héc', V: 'vôn', Ω: 'ôm', K: 'ken vin', A: 'am pe', µF: 'mi crô fara', mL: 'mi li lít'};
const spoken = (v: number) => (v < 0 ? 'âm ' : '') + String(Math.abs(v)).replace('.', ',');
/** số đọc thành chữ cho số nguyên dưới 100 */
const words = (v: number) => {
  if (!Number.isInteger(v) || v < 0 || v > 99) return spoken(v);
  if (v < 10) return WORD[v];
  const [a, b] = [Math.floor(v / 10), v % 10];
  return `${a === 1 ? 'mười' : WORD[a] + ' mươi'}${b ? ' ' + (b === 5 ? 'lăm' : b === 1 && a > 1 ? 'mốt' : WORD[b]) : ''}`;
};
const nameOf = (label: string) => {
  const t = label.replace(/\([^()]*(?:\([^()]*\))?[^()]*\)/g, ' ').replace(/,(?!\d)|[:=|[\]?]/g, ' ').replace(/\s+/g, ' ').trim();
  const w = t.split(' ').filter((x) => !(/^[α-ωΔµ]\d*$/.test(x) || /^[A-Za-z][₀-₉]?$/.test(x) || /^[–−+—-]$/.test(x)));
  return (w.some((x) => /\p{L}{2,}/u.test(x)) ? w.join(' ') : t).toLowerCase();
};
const bare = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').toLowerCase();
/** đổi một âm mà tai hay nghe lẫn; null = nhãn không có âm nào đổi được */
function mishear(name: string): string | null {
  const w = name.split(' ');
  const rules: [RegExp, string][] = [[/^tr/, 'ch'], [/^ch/, 'tr'], [/^x/, 's'], [/^s/, 'x'], [/^gi/, 'd'], [/^d(?!\p{M})/u, 'gi'], [/^r/, 'd'], [/^l/, 'n'], [/^n(?![gh])/, 'l'], [/ng$/, 'n'], [/(?<=[^\s])n$/, 'ng']];
  for (let i = 0; i < w.length; i++)
    for (const [re, to] of rules)
      if (re.test(w[i])) return [...w.slice(0, i), w[i].replace(re, to), ...w.slice(i + 1)].join(' ');
  return null;
}
const SYN: [string, string][] = [['góc nghiêng', 'độ nghiêng'], ['khối lượng', 'cân nặng'], ['vận tốc', 'tốc độ'], ['tốc độ', 'vận tốc'], ['chiều dài', 'độ dài'], ['hiệu điện thế', 'điện áp'], ['độ cao', 'chiều cao'], ['chiều cao', 'độ cao']];

type Ctx = {st: LiveState; c: LiveControl; name: string; v: number; u: string; names: string[]; onlyUnit: boolean};
type Make = [string, (q: Ctx) => string | null];
/** bộ dùng khi sửa */
const DEV: Make[] = [
  ['gốc', (q) => `tăng ${q.name} lên ${spoken(q.v)} ${q.u}`],
  ['đệm: ờ … đi', (q) => `ờ cho cái ${q.name} lên ${spoken(q.v)} đi`],
  ['đệm: cho cô … giùm', (q) => `cho cô tăng ${q.name} lên ${words(q.v)} ${q.u} giùm`],
  ['đệm: xem nào', (q) => `xem nào, ${q.name} bằng ${spoken(q.v)} thử`],
  ['đệm: được không', (q) => `tăng ${q.name} lên ${spoken(q.v)} được không`],
  ['đệm: thử … xem sao', (q) => `thử để ${q.name} là ${spoken(q.v)} xem sao`],
  ['đệm: ừm bây giờ', (q) => `ừm bây giờ thì chỉnh ${q.name} về ${spoken(q.v)} cho các em xem nhé`],
  ['đảo: thì cho', (q) => `${q.name} thì cho lên ${spoken(q.v)} đi`],
  ['đảo: số trước', (q) => `${spoken(q.v)} ${q.u || 'thôi'} cho ${q.name}`],
  ['đảo: <tên> <số> thôi', (q) => `${q.name} ${words(q.v)} ${q.u} thôi`],
  ['số trần', (q) => (q.onlyUnit && q.u ? `${spoken(q.v)} ${q.u}` : null)],
  ['số trần chữ', (q) => (q.onlyUnit && q.u ? `${words(q.v)} ${q.u} thôi` : null)],
  ['gần âm', (q) => { const m = mishear(q.name); return m && `cho ${m} bằng ${spoken(q.v)}`; }],
  ['đồng nghĩa', (q) => { const s = SYN.find(([a]) => q.name.includes(a)); return s && !q.names.some((o) => o !== q.name && o.includes(s[1])) ? `cho ${q.name.replace(s[0], s[1])} bằng ${spoken(q.v)}` : null; }],
  ['gọi tắt', (q) => shorten(q, 'tail')],
  ['thiếu chữ', (q) => shorten(q, 'mid')],
  ['chữ lạ', (q) => `tăng ${q.name} lên ${spoken(q.v)} ${q.u} nhá cô ơi`],
];
function shorten(q: Ctx, how: 'tail' | 'mid'): string | null {
  const w = q.name.split(' ');
  if (w.length < 3) return null;
  const cut = how === 'tail' ? w.slice(0, -1) : w.filter((_, i) => i !== 1);
  const key = cut.map(bare);
  const fits = q.names.filter((o) => key.every((k) => bare(o).split(' ').includes(k)));
  return fits.length === 1 && cut.some((x) => x.length > 2) ? `cho ${cut.join(' ')} bằng ${spoken(q.v)}` : null;
}
/** bộ MỚI, viết sau khi sửa xong, chấm lần đầu */
const HELD: Make[] = [
  ['M muốn', (q) => `thầy muốn ${q.name} là ${spoken(q.v)} ${q.u}`],
  ['M đưa về mức', (q) => `đưa ${q.name} về mức ${spoken(q.v)} nha`],
  ['Nam: nghen', (q) => `${q.name} ${words(q.v)} ${q.u} nghen`],
  ['Trung: chừ … hỉ', (q) => `chừ cho ${q.name} lên ${spoken(q.v)} hỉ`],
  ['Bắc: cả lớp', (q) => `bây giờ cô đặt ${q.name} bằng ${spoken(q.v)} ${q.u} nhé cả lớp`],
  ['Nam: còn … coi', (q) => `cho ${q.name} còn ${spoken(q.v)} coi`],
  ['đảo: lên trước', (q) => `lên ${spoken(q.v)} ${q.u} cho ${q.name} giúp cô`],
  ['chỉnh lại', (q) => `à ${q.name} chỉnh lại ${words(q.v)} giúp thầy với`],
  ['khoảng', (q) => `để ${q.name} khoảng ${spoken(q.v)} ${q.u} là được`],
  ['gần âm chữ cuối', (q) => { const w = q.name.split(' '); for (let i = w.length - 1; i >= 0; i--) { const m = mishear(w[i]); if (m) return `đặt ${[...w.slice(0, i), m, ...w.slice(i + 1)].join(' ')} là ${spoken(q.v)}`; } return null; }],
  ['gọi tắt bỏ đầu', (q) => { const w = q.name.split(' '); const cut = w.slice(1); return w.length >= 3 && q.names.filter((o) => cut.every((x) => o.split(' ').includes(x))).length === 1 ? `cho ${cut.join(' ')} bằng ${spoken(q.v)}` : null; }],
];

function sweep(states: LiveState[], makes: Make[]) {
  const tally: Record<string, [number, number]> = {};
  const fails: string[] = [];
  for (const st of states) {
    const nums = st.controls.filter((c) => c.kind === 'number' && !c.hidden);
    const names = nums.map((c) => nameOf(c.label));
    nums.forEach((c, i) => {
      if (names.filter((x) => x === names[i]).length > 1) return;
      const [lo, hi] = [c.min ?? 0, c.max ?? 100];
      let v = fitControl(c, lo + (hi - lo) * 0.7) as number;
      if (v === Number(c.value)) v = fitControl(c, lo + (hi - lo) * 0.3) as number;
      if (v === Number(c.value)) return;
      const u = c.unit ? UNIT[c.unit] ?? '' : '';
      const q: Ctx = {st, c, name: names[i], v, u, names, onlyUnit: !!c.unit && nums.filter((o) => o.unit === c.unit).length === 1};
      for (const [kind, make] of makes) {
        const text = make(q)?.replace(/\s+/g, ' ').trim();
        if (!text) continue;
        const o = voiceOrders(text, st, none);
        const a = o && 'acts' in o ? o.acts : [];
        const good = a.length === 1 && a[0].do === 'set' && a[0].key === c.key && fitControl(c, a[0].value) === v;
        const t = (tally[kind] ??= [0, 0]);
        t[1]++;
        if (good) t[0]++;
        else fails.push(`[${kind}] ${st.id} «${text}» ${c.label}=${v} → ${JSON.stringify(o)}`);
      }
    });
  }
  const total = Object.values(tally).reduce((s, [a, b]) => [s[0] + a, s[1] + b], [0, 0]);
  return {table: [...Object.entries(tally).map(([k, [a, b]]) => `${k}: ${a}/${b} (${((a / b) * 100).toFixed(1)}%)`), `TỔNG ${total[0]}/${total[1]} (${((total[0] / total[1]) * 100).toFixed(1)}%)`], fails, total};
}

/** lời giảng, quản lớp, câu hỏi: không được làm gì */
export const QUIET = [
  'các em thấy góc nghiêng tăng thì gia tốc tăng', 'khi góc nghiêng tăng lên 40 độ thì vật trượt nhanh hơn', 'nếu khối lượng tăng gấp đôi thì gia tốc không đổi', 'càng tăng tiêu cự thì ảnh càng xa', 'ở đây vận tốc ban đầu là 20 mét trên giây nên vật bay xa',
  'góc nghiêng ở đây là 30 độ các em nhé', 'khối lượng của vật không ảnh hưởng đến chu kì', 'chiều dài dây quyết định chu kì dao động', 'các em chú ý hệ số ma sát', 'bây giờ ta xét khối lượng của vật', 'hôm trước mình đã học về tiêu cự rồi', 'điện trở là đại lượng đặc trưng cho sự cản trở dòng điện',
  'hiệu điện thế đo bằng vôn', 'đơn vị của điện trở là ôm', 'vận tốc bằng quãng đường chia thời gian', 'góc lệch nhỏ hơn 10 độ thì coi là dao động điều hòa', 'độ cao càng lớn thì thời gian rơi càng lâu', 'chiều cao ảnh bằng hai lần chiều cao vật',
  'khối lượng tăng thì lực ma sát cũng tăng', 'đã tăng góc nghiêng lên 30 độ rồi mà vật chưa trượt', 'đừng tăng khối lượng', 'không giảm được tiêu cự', 'chưa đến lúc đổi vận tốc', 'cô sẽ tăng góc nghiêng sau', 'lát nữa chúng ta giảm khối lượng', 'thầy đang tăng dần góc nghiêng cho các em quan sát đây',
  'vì sao tăng khối lượng mà gia tốc không đổi', 'nếu giảm chiều dài thì chu kì thế nào', 'góc nghiêng bằng bao nhiêu thì vật bắt đầu trượt', 'tại sao ảnh lại nhỏ đi', 'khối lượng là gì', 'em nào cho cô biết vận tốc lúc chạm đất', 'thế còn gia tốc thì sao', 'bạn nào tính được điện trở tương đương',
  'có phải tăng tiêu cự thì ảnh to hơn không', 'góc ném bao nhiêu độ thì bay xa nhất', 'em hãy giải thích vì sao', 'các em dự đoán xem chu kì tăng hay giảm', 'hãy quan sát khi vật trượt xuống', 'các em ghi công thức vào vở',
  'cả lớp trật tự', 'cả lớp nói to lên', 'các em làm bài nhanh lên nhé', 'bạn Nam ngồi xa quá', 'ngồi gần lại một chút đi em', 'mở sách trang 40', 'mở vở ra ghi bài', 'các em giở sách giáo khoa bài 12', 'còn 5 phút nữa thu bài', 'tổ 2 lên bảng', 'mời em Lan đứng dậy', 'em ngồi xuống đi', 'lớp trưởng cho cô biết sĩ số', 'hôm nay vắng 2 bạn',
  'ồn quá', 'ít nói chuyện thôi', 'nhiều bạn chưa làm bài', 'chưa đủ người', 'sai rồi em ơi', 'nhầm rồi nhé', 'không phải thế', 'đúng rồi, giỏi lắm', 'à không, ý cô là các em đọc đề trước', 'quay lại bài cũ một chút nào', 'trả lại sách cho bạn', 'thử suy nghĩ xem', 'được không các em', 'nâng cao chất lượng dạy học', 'độ cao của ngọn núi', 'khối lượng riêng của nước', 'thể tích của khối chóp', 'tăng cường luyện tập', 'giảm bớt nói chuyện riêng', 'đặt câu hỏi cho bạn',
  'bốn mươi học sinh', 'có 30 em đi học', 'điểm 9 cho em', 'câu 3 chọn đáp án B', 'bài 4 trang 25', 'năm 1905 Einstein công bố thuyết tương đối', 'lớp 10A1 có 40 bạn', 'tiết sau kiểm tra 15 phút',
  'mỗi nhóm 4 bạn', 'hai phút nữa hết giờ', 'các em xem hình 2', 'nhìn lên bảng nào', 'chúng ta chuyển sang phần tiếp theo của bài', 'phần này rất hay thi', 'nhớ học thuộc định luật', 'định luật ôm phát biểu như sau', 'cường độ dòng điện tỉ lệ thuận với hiệu điện thế', 'và tỉ lệ nghịch với điện trở',
  'lực kéo về luôn hướng về vị trí cân bằng', 'biên độ là độ lệch lớn nhất', 'tần số là số dao động trong một giây', 'nhiệt độ tăng làm tốc độ phản ứng tăng', 'nồng độ càng cao phản ứng càng nhanh', 'enzyme bị biến tính ở nhiệt độ cao', 'cường độ ánh sáng ảnh hưởng đến quang hợp', 'số lượng cá thể tăng theo thời gian',
  'thầy nhắc lại một lần nữa', 'cô nói lại lần nữa nhé', 'thêm một ví dụ nữa', 'tiếp tục ghi bài', 'nữa là hết giờ rồi', 'như thế là xong phần một', 'cái này các em phải nhớ', 'cái đầu tiên cần chú ý là đơn vị', 'bỏ qua lực cản của không khí', 'lấy g bằng 10 mét trên giây bình phương', 'một vật khối lượng 2 kg trượt trên mặt phẳng nghiêng 30 độ', 'à không, các em nhìn đây', 'nhiều quá không chép kịp đâu', 'hơi quá đáng rồi đấy', 'quay lại chỗ ngồi', 'như trước, các em làm theo nhóm', 'cái đó để sau', 'nó là một đại lượng vô hướng', 'xem nào, ai xung phong', 'thử lại mật khẩu xem được không', 'ờ thì hôm nay ta học bài mới', 'góc nghiêng 30 độ thì vật đứng yên', 'khối lượng 2 kg thì trọng lượng gần 20 niu tơn', 'đặt vấn đề như sau', 'cho ví dụ về chuyển động nhanh dần', 'để cô xem bạn nào chưa làm', 'thôi được rồi',
];
const LECTURE = [(x: string) => `các em thấy ${x} tăng thì sao`, (x: string) => `khi ${x} tăng lên thì kết quả thay đổi`, (x: string) => `bây giờ ta xét ${x}`, (x: string) => `${x} là đại lượng rất quan trọng`, (x: string) => `${x} bằng bao nhiêu`, (x: string) => `chú ý đơn vị của ${x} nhé các em`, (x: string) => `nếu giảm ${x} thì hiện tượng ra sao`, (x: string) => `${x} càng lớn thì càng dễ thấy`];

function quiet(states: LiveState[]) {
  const hits: string[] = [];
  let all = 0;
  const last = (st: LiveState): ModelAct[] | undefined => {
    const c = st.controls.find((q) => q.kind === 'number');
    return c && [{do: 'set', key: c.key, value: Number(c.value)}];
  };
  states.forEach((st, i) => {
    const nums = st.controls.filter((c) => c.kind === 'number');
    const list = [...(i % 4 === 0 || st.stories.length === 0 ? QUIET : []), ...nums.flatMap((c, k) => LECTURE.map((f) => f(nameOf(c.label))).filter((_, j) => (j + k) % 2 === 0))];
    for (const text of list)
      for (const prev of [undefined, last(st)]) {
        all++;
        const o = voiceOrders(text, st, none, prev);
        if (o && 'acts' in o) hits.push(`${st.id} «${text}»${prev ? ' (có việc trước)' : ''} → ${JSON.stringify(o)}`);
      }
  });
  return {all, hits};
}


/** nói thêm một câu sau khi máy đã chỉnh chưa đúng */
function followups(states: LiveState[]) {
  const tally: Record<string, [number, number]> = {};
  const fails: string[] = [];
  const say: [string, (v: number) => string, (got: number, was: number, now: number, v: number) => boolean][] = [
    ['à không, N', (v) => `à không, ${spoken(v)}`, (g, _w, _n, v) => g === v],
    ['nhầm, N cơ', (v) => `nhầm rồi, ${words(v)} cơ`, (g, _w, _n, v) => g === v],
    ['ý là N', (v) => `ý cô là ${spoken(v)} ấy`, (g, _w, _n, v) => g === v],
    ['N thôi', (v) => `${spoken(v)} thôi`, (g, _w, _n, v) => g === v],
    ['cho nó N', (v) => `cho nó bằng ${spoken(v)} đi`, (g, _w, _n, v) => g === v],
    ['nhiều quá', () => 'nhiều quá', (g, w, n) => g >= w && g < n],
    ['hơi quá rồi', () => 'ôi hơi quá rồi', (g, w, n) => g >= w && g < n],
    ['chưa đủ', () => 'vẫn chưa đủ đâu', (g, _w, n) => g > n],
    ['tăng nó lên', () => 'tăng nó lên', (g, _w, n) => g > n],
    ['cái đó thêm nữa', () => 'cái đó thêm chút nữa', (g, _w, n) => g > n],
  ];
  for (const st of states)
    for (const c of st.controls.filter((q) => q.kind === 'number' && !q.hidden)) {
      const [lo, hi] = [c.min ?? 0, c.max ?? 100];
      const was = fitControl(c, lo + (hi - lo) * 0.3) as number;
      const now = fitControl(c, lo + (hi - lo) * 0.6) as number;
      const v = fitControl(c, lo + (hi - lo) * 0.45) as number;
      if (new Set([was, now, v]).size < 3) continue;
      const after = {...st, controls: st.controls.map((q) => (q.key === c.key ? {...q, value: now} : q))};
      const act = {do: 'set', key: c.key, value: now} as ModelAct;
      Object.defineProperty(act, 'prev', {value: was});
      for (const [kind, text, ok] of say) {
        const o = voiceOrders(text(v), after, none, [act]);
        const a = o && 'acts' in o ? o.acts : [];
        const good = a.length === 1 && a[0].do === 'set' && a[0].key === c.key && ok(fitControl(c, a[0].value) as number, was, now, v);
        const t = (tally[kind] ??= [0, 0]);
        t[1]++;
        if (good) t[0]++;
        else fails.push(`[${kind}] ${st.id} «${text(v)}» ${c.label} ${was}->${now} → ${JSON.stringify(o)}`);
      }
    }
  const total = Object.values(tally).reduce((s, [a, b]) => [s[0] + a, s[1] + b], [0, 0]);
  return {table: [...Object.entries(tally).map(([k, [a, b]]) => `${k}: ${a}/${b}`), `TỔNG ${total[0]}/${total[1]} (${((total[0] / total[1]) * 100).toFixed(1)}%)`], fails};
}

describe('bộ đo người B', () => {
  it.skipIf(!process.env.VOICE_B)('đo', async () => {
    const data = [...CORE, ...IDS.map((id) => stateOf(id)).filter((st) => st.controls.some((c) => c.kind === 'number'))];
    const eng = await engines();
    const states = [...data, ...eng];
    const out = process.env.VOICE_B;
    const dev = sweep(states, DEV);
    const held = HELD.length ? sweep(states, HELD) : null;
    const q = quiet(states);
    const fu = followups(states);
    if (out) {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      require('node:fs').writeFileSync(out, [`mô hình ${states.length} (engine ${eng.length}), điều khiển số ${states.reduce((s, x) => s + x.controls.filter((c) => c.kind === 'number').length, 0)}`, '== DEV', ...dev.table, '== HELD', ...(held?.table ?? []), '== FOLLOW', ...fu.table, ...fu.fails.slice(0, 60), `== QUIET ${QUIET.length} câu chung; hiểu nhầm ${q.hits.length}/${q.all}`, ...q.hits, '== FAIL HELD', ...(held?.fails ?? []), '== FAIL DEV', ...dev.fails].join('\n'));
    }
    expect(QUIET.length).toBeGreaterThan(119);
    expect(dev.total[0]).toBeGreaterThan(0);
  }, 300000);
});
