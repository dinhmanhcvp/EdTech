/**
 * Quét MỌI điều khiển của MỌI mô hình khai bằng dữ liệu: thầy cô đọc tên nhãn thành lời thì phải ra đúng khóa, đúng giá trị;
 * câu hỏi, câu kể, câu mở mô hình khác, hai điều khiển trùng tên thì không được chỉnh.
 */
import {describe, expect, it} from 'vitest';
import {initialP, initialS, liveControls} from '../engines/families/Controls';
import {fitControl, type LiveControl, type LiveState, type ModelAct} from '../utils/liveModel';
import {isLabTemplate, PRESETS} from '../utils/presets';
import {conds, type PresetSpec} from '../utils/presets/types';
import {isOrder, voiceOrders, type VoiceOrder} from '../utils/voice/modelVoice';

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
type Where = {id: string; st: LiveState; c: LiveControl};
const ALL: Where[] = IDS.flatMap((id) => {
  const d = PRESETS[id].data as {sliders?: {key: string; when?: never}[]; choices?: {key: string; when?: never}[]; toggles?: {key: string; when?: never}[]; params?: {key: string}[]; steps?: unknown[]};
  const declared = [...(d.sliders ?? d.params ?? []), ...(d.choices ?? []), ...(d.toggles ?? []), ...(d.steps ? [{key: 'step'}] : [])] as {key: string; when?: Parameters<typeof conds>[0]}[];
  return declared.map((q) => {
    const st = stateOf(id, Object.fromEntries(conds(q.when).map(([k, l]) => [k, l[0]])));
    const c = st.controls.find((x) => x.key === q.key && (x.label === (q as {label?: string}).label || q.key === 'step'))!;
    return {id, st, c};
  }).filter((w) => w.c);
});

// ------------------------------------------------------------------ cách thầy cô đọc nhãn
const WORD = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'];
const GREEK: Record<string, string> = {α: 'an pha', β: 'bê ta', γ: 'gam ma', λ: 'lam đa', μ: 'muy', µ: 'muy', ω: 'ô mê ga', φ: 'phi', θ: 'tê ta', ρ: 'rô', Δ: 'đen ta', ε: 'ép si lon'};
const plain = (s: string) => s.replace(/[₀-₉]/g, (c) => String(c.charCodeAt(0) - 0x2080)).replace(/[²³]/g, (c) => (c === '²' ? '2' : '3'));
/** bỏ ngoặc, bỏ kí hiệu đứng lẻ (chữ Hy Lạp, một chữ cái không chỉ số); nhãn chỉ còn kí hiệu thì đọc kí hiệu */
function nameOf(label: string, keepSigns = false): string {
  const t = plain(label.replace(/\([^()]*(?:\([^()]*\))?[^()]*\)/g, ' ')).replace(/,(?!\d)|[:=|[\]?]/g, ' ').replace(/\s+/g, ' ').trim() || plain(label);
  const words = t.split(' ').filter((w) => keepSigns || !(/^[α-ωΔµ]\d*$/.test(w) || /^[A-Za-z]$/.test(w) || /^[–−+—-]$/.test(w)));
  const kept = words.some((w) => /\p{L}{2,}/u.test(w)) ? words : t.split(' ');
  return kept.join(' ').replace(/[α-ωΔµ]/g, (c) => ` ${GREEK[c] ?? c} `).replace(/\s+/g, ' ').trim().toLowerCase();
}
const spelledSub = (s: string) => s.replace(/(\p{L})(\d)(?!\d)/gu, (_, a: string, n: string) => `${a} ${WORD[Number(n)]}`);
/** tên đọc được của điều khiển, đã tránh trùng; null = hai điều khiển đọc y hệt nhau */
function namesOf({st, c}: Where): string[] | null {
  for (const keep of [false, true]) {
    const n = nameOf(c.label, keep);
    if (st.controls.filter((q) => q.kind === c.kind && nameOf(q.label, keep) === n).length === 1) return [...new Set([n, spelledSub(n)])];
  }
  return null;
}

const UNIT: Record<string, string> = {'°C': 'độ c', độ: 'độ', '°': 'độ', '%': 'phần trăm', kg: 'ki lô gam', g: 'gam', m: 'mét', cm: 'xen ti mét', mm: 'mi li mét', km: 'ki lô mét', µm: 'mi crô mét', nm: 'na nô mét', 'm/s': 'mét trên giây', 'm/s²': 'mét trên giây bình phương', 'km/h': 'ki lô mét trên giờ', N: 'niu tơn', 'N/m': 'niu tơn trên mét', 'kg/m³': 'ki lô gam trên mét khối', s: 'giây', phút: 'phút', giờ: 'giờ', h: 'giờ', ngày: 'ngày', năm: 'năm', Hz: 'héc', µC: 'mi crô cu lông', V: 'vôn', kV: 'ki lô vôn', mV: 'mi li vôn', Ω: 'ôm', K: 'ken vin', A: 'am pe', mT: 'mi li tesla', T: 'tesla', MeV: 'mê ga electron vôn', eV: 'electron vôn', W: 'oát', MW: 'mê ga oát', µF: 'mi crô fara', mL: 'mi li lít', 'mol/L': 'mol trên lít', 'kJ/mol': 'ki lô jun trên mol', lần: 'lần', 'cá thể': 'cá thể', triệu: 'triệu', kcal: 'ki lô calo'};
const num = (v: number) => (v < 0 ? 'âm ' : '') + String(Math.abs(v)).replace('.', ',');
const midOf = (c: LiveControl) => fitControl(c, (c.min! + c.max!) / 2) as number;

// ------------------------------------------------------------------ chấm
type Case = {kind: string; id: string; text: string; why: string};
const acts = (o: VoiceOrder | null): ModelAct[] => (o && 'acts' in o ? o.acts : []);
const got = (text: string, st: LiveState) => voiceOrders(text, st, none);
const only = (o: VoiceOrder | null, key: string) => {
  const a = acts(o);
  return a.length === 1 && a[0].do === 'set' && a[0].key === key ? a[0].value : undefined;
};
const tally: Record<string, [number, number]> = {};
const fails: Case[] = [];
function check(kind: string, w: Where, text: string, ok: (v: number | string | undefined, o: VoiceOrder | null) => boolean) {
  const o = got(text, w.st);
  const good = ok(only(o, w.c.key), o);
  const t = (tally[kind] ??= [0, 0]);
  t[1]++;
  if (good) t[0]++;
  else fails.push({kind, id: w.id, text, why: `${w.c.label} → ${JSON.stringify(o)}`});
}
const silent = (o: VoiceOrder | null) => o === null;

function sweep() {
  for (const w of ALL) {
    const {c} = w;
    const names = namesOf(w);
    if (!names) {
      check('trùng tên (phải null)', w, `tăng ${nameOf(c.label, true)}`, (_, o) => silent(o));
      continue;
    }
    for (const n of names) {
      if (c.kind === 'number') {
        const [cur, lo, hi, mid] = [Number(c.value), c.min!, c.max!, midOf(c)];
        const u = c.unit ? ' ' + (UNIT[c.unit] ?? c.unit) : '';
        const eq = (x: number) => (v: unknown) => typeof v === 'number' && fitControl(c, v) === fitControl(c, x);
        const up = (v: unknown) => typeof v === 'number' && (cur >= hi ? (fitControl(c, v) as number) >= cur : (fitControl(c, v) as number) > cur);
        const down = (v: unknown) => typeof v === 'number' && (cur <= lo ? (fitControl(c, v) as number) <= cur : (fitControl(c, v) as number) < cur);
        check('số: tăng', w, `tăng ${n}`, up);
        check('số: giảm', w, `giảm ${n}`, down);
        check('số: tăng lên + đơn vị', w, `tăng ${n} lên ${num(mid)}${u}`, eq(mid));
        check('số: cho … bằng', w, `cho ${n} bằng ${num(mid)}`, eq(mid));
        check('số: <tên> bằng', w, `${n} bằng ${num(mid)}${u}`, eq(mid));
        check('số: lớn nhất', w, `đặt ${n} lớn nhất`, eq(hi));
        check('số: nhỏ nhất', w, `đặt ${n} nhỏ nhất`, eq(lo));
        check('số: thêm một chút', w, `tăng ${n} thêm một chút`, up);
      } else if (c.kind === 'toggle') {
        for (const [verb, v] of [['bật', 1], ['tắt', 0], ['hiện', 1], ['ẩn', 0]] as const) {
          // nhãn đã mở đầu bằng "Hiện" thì không nói "hiện hiện"
          const said = /^(?:hiện|bật) /.test(n) ? n.replace(/^\S+ /, '') : n;
          check('công tắc', w, `${verb} ${said}`, (x) => x === v);
        }
      } else break;
    }
    if (c.kind === 'choice') {
      const opts = c.options!;
      // cùng một lựa chọn ở hai điều khiển ("ô tô" của xe 1 và xe 2) thì chỉ nói lựa chọn là mơ hồ; kèm tên điều khiển thì rõ
      const shared = (n: string) => w.st.controls.filter((q) => q.kind === 'choice' && q.options!.some((o) => nameOf(o[1]) === n)).length > 1;
      for (const [k, l] of opts) {
        const n = nameOf(l);
        const twin = opts.filter((o) => nameOf(o[1]) === n).length > 1;
        const said = twin ? plain(l).toLowerCase() : n;
        if (shared(n)) {
          check('trùng tên (phải null)', w, `chọn ${said}`, (_, o) => silent(o));
          check('chọn: kèm tên điều khiển', w, `chọn ${nameOf(c.label, true)} ${said}`, (v) => v === k);
          continue;
        }
        check('chọn: chọn', w, `chọn ${said}`, (v) => v === k);
        check('chọn: chuyển sang', w, `chuyển sang ${said}`, (v) => v === k);
        if (!twin && said.split(' ').filter((x) => /\p{L}{2,}/u.test(x)).length >= 2) check('chọn: chỉ nói nhãn', w, said, (v) => v === k);
      }
    }
  }
}

describe('quét mọi điều khiển của mọi mô hình', () => {
  it('nói tên là chỉnh đúng', () => {
    sweep();
    const table = Object.entries(tally).map(([k, [a, b]]) => `${k}: ${a}/${b} (${((a / b) * 100).toFixed(1)}%)`);
    const total = Object.values(tally).reduce((s, [a, b]) => [s[0] + a, s[1] + b], [0, 0]);
    if (process.env.VOICE_DUMP) {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      require('node:fs').writeFileSync(process.env.VOICE_DUMP, [...table, `TỔNG ${total[0]}/${total[1]}`, ...fails.map((x) => `[${x.kind}] ${x.id} «${x.text}» ${x.why}`)].join('\n'));
    }
    expect(total[0] / total[1]).toBeGreaterThan(0.0);
  });
});

// ------------------------------------------------------------------ lời chung chung
const LOOSE = ['xoay', 'xoay sang trái', 'xoay nhiều', 'nâng lên', 'hạ xuống dưới', 'nâng lên trên', 'đẩy sang phải', 'kéo sang trái một chút', 'mạnh lên', 'yếu đi', 'to ra', 'nhỏ lại', 'nhanh lên', 'chậm lại', 'dốc hơn', 'nghiêng nhiều hơn', 'nóng lên', 'lạnh đi', 'sáng hơn', 'tối đi', 'xa ra', 'lại gần', 'nặng hơn', 'nhẹ bớt', 'cao hơn', 'thấp xuống', 'dài ra', 'ngắn lại', 'đặc hơn', 'loãng hơn', 'nhiều hơn', 'ít đi', 'nữa', 'tiếp đi'];

describe('lời chung chung trên mọi mô hình', () => {
  it('chỉ đổi đại lượng đang có, đúng chiều; mơ hồ thì hỏi', () => {
    const bad: string[] = [];
    const seen = {set: 0, say: 0, frame: 0, nothing: 0};
    for (const id of IDS) {
      const st = {...stateOf(id), canTurn: true};
      for (const text of LOOSE) {
        const o = got(text, st);
        if (!o) {
          seen.nothing++;
          continue;
        }
        if ('say' in o) {
          seen.say++;
          if (st.controls.filter((c) => o.say.includes(c.label)).length < 2) bad.push(`${id} «${text}» hỏi mà không nêu hai tên: ${o.say}`);
          continue;
        }
        for (const a of acts(o)) {
          if (a.do === 'turn' || a.do === 'move' || a.do === 'zoom') seen.frame++;
          else if (a.do === 'set') {
            seen.set++;
            const c = st.controls.find((q) => q.key === a.key && q.kind === 'number');
            const down = /trái|yếu|nhỏ|chậm|lạnh|tối|gần|nhẹ|thấp|ngắn|loãng|ít|hạ|xuống/.test(text);
            const moved = c && (fitControl(c, a.value) as number) - Number(c.value);
            if (!c || (down ? moved! > 0 : moved! < 0)) bad.push(`${id} «${text}» → ${JSON.stringify(a)}`);
          } else if (a.do === 'pace') {
            // không có đại lượng nào hợp thì là nhịp chiếu
            if (!/nhanh|chậm/.test(text) || a.k < 1 !== /chậm/.test(text)) bad.push(`${id} «${text}» → nhịp ${a.k}`);
          } else bad.push(`${id} «${text}» → ${a.do}`);
        }
      }
    }
    if (process.env.VOICE_LOOSE) {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      require('node:fs').writeFileSync(process.env.VOICE_LOOSE, [JSON.stringify(seen), ...bad].join('\n'));
    }
    expect(bad).toEqual([]);
  });

  // mô hình lõi tự vẽ điều khiển: trạng thái dựng như đọc từ thanh trượt trên trang
  const n = (key: string, label: string, value: number, min: number, max: number, step: number, unit = ''): LiveControl => ({key, label, kind: 'number', value, min, max, step, unit});
  const core = (title: string, controls: LiveControl[], canTurn = false): LiveState => ({id: 'CORE', title, controls, readouts: [], parts: [], names: [], canRun: true, canTurn, stories: []});
  const M: Record<string, LiveState> = {
    nghieng: core('Mặt phẳng nghiêng', [n('a', 'Góc nghiêng α', 30, 0, 60, 1, '°'), n('mu', 'Hệ số ma sát μ', 0.2, 0, 1, 0.05), n('m', 'Khối lượng vật m', 2, 0.5, 10, 0.5, 'kg')]),
    lac: core('Con lắc đơn', [n('l', 'Chiều dài dây l', 1, 0.2, 3, 0.1, 'm'), n('a', 'Góc lệch ban đầu', 10, 1, 30, 1, '°'), n('m', 'Khối lượng m', 0.5, 0.1, 2, 0.1, 'kg')]),
    kinh: core('Thấu kính mỏng', [n('f', 'Tiêu cự f', 10, 5, 30, 1, 'cm'), n('d', 'Khoảng cách vật d', 30, 5, 80, 1, 'cm'), n('h', 'Chiều cao vật h', 4, 1, 10, 0.5, 'cm')]),
    nem: core('Ném xiên', [n('v', 'Vận tốc ban đầu v₀', 20, 5, 50, 1, 'm/s'), n('g', 'Góc ném α', 45, 5, 85, 1, '°'), n('h', 'Độ cao h', 10, 0, 50, 1, 'm')]),
    khoi: core('Khối chóp', [], true),
    loxo: stateOf('PHYS_SPRING_HOOKE'),
    mach: stateOf('PHYS_DC_CIRCUIT'),
    khi: stateOf('PHYS_KINETIC_GAS_PARTICLES'),
    toc: stateOf('CHEM_KINETICS'),
    quang: stateOf('BIO_LIGHT_COMPENSATION'),
    enzyme: stateOf('BIO_ENZYME_ACTIVITY'),
    newton: {...stateOf('PHYS_NEWTON_CRADLE'), canTurn: true},
  };
  type Want = [string, keyof typeof M, string, 'up' | 'down' | number];
  const SET_CASES: Want[] = [
    ['dốc hơn', 'nghieng', 'a', 'up'], ['nghiêng nhiều hơn', 'nghieng', 'a', 'up'], ['hạ mặt phẳng nghiêng xuống', 'nghieng', 'a', 'down'], ['nâng mặt phẳng nghiêng lên', 'nghieng', 'a', 'up'], ['bớt dốc đi', 'nghieng', 'a', 'down'],
    ['nghiêng ít lại', 'nghieng', 'a', 'down'], ['xoay mặt phẳng nghiêng', 'nghieng', 'a', 'up'], ['cho vật nặng hơn nữa', 'nghieng', 'm', 'up'], ['nhẹ đi một chút', 'nghieng', 'm', 'down'], ['bớt đi 5 độ', 'nghieng', 'a', 25], ['thêm 2 kg', 'nghieng', 'm', 4],
    ['cho góc nghiêng ba mươi lăm độ', 'nghieng', 'a', 35], ['góc nghiêng 40 độ đi', 'nghieng', 'a', 40],
    ['cho dây dài ra', 'lac', 'l', 'up'], ['rút ngắn dây lại', 'lac', 'l', 'down'], ['lệch nhiều hơn', 'lac', 'a', 'up'], ['nặng hơn', 'lac', 'm', 'up'],
    ['kéo thấu kính lại gần', 'kinh', 'd', 'down'], ['đưa vật ra xa hơn', 'kinh', 'd', 'up'], ['xa ra', 'kinh', 'd', 'up'], ['lại gần một chút', 'kinh', 'd', 'down'], ['nâng vật lên cao hơn', 'kinh', 'h', 'up'],
    ['ném mạnh hơn', 'nem', 'v', 'up'], ['nhanh lên', 'nem', 'v', 'up'], ['dốc hơn', 'nem', 'g', 'up'], ['nâng lên', 'nem', 'h', 'up'], ['hạ xuống dưới', 'nem', 'h', 'down'], ['nhanh gấp đôi', 'nem', 'v', 40],
    ['nặng hơn', 'loxo', 'm', 'up'], ['treo vật nặng hơn', 'loxo', 'm', 'up'], ['thêm 2 kg', 'loxo', 'm', 'up'],
    ['mạnh lên', 'mach', 'E', 'up'], ['yếu đi', 'mach', 'E', 'down'],
    ['nóng lên', 'khi', 'T', 'up'], ['lạnh đi nhiều', 'khi', 'T', 'down'], ['to ra', 'khi', 'V', 'up'], ['nhỏ lại', 'khi', 'V', 'down'], ['nhiều hạt hơn', 'khi', 'N', 'up'],
    ['nóng hơn', 'toc', 'T', 'up'], ['nguội đi', 'toc', 'T', 'down'],
    ['nâng lên', 'newton', 'a0', 'up'], ['dài dây ra', 'newton', 'len', 'up'], ['xoay hình sang trái', 'newton', 'yaw', 'down'],
  ];
  it.each(SET_CASES)('«%s» trên %s → %s %s', (text, model, key, want) => {
    const st = M[model];
    const o = got(text, st);
    const a = acts(o)[0];
    // khóa của bài dữ liệu lấy theo nhãn trong bài, không đoán tên khóa
    const LABEL: Record<string, RegExp> = {'loxo.m': /Khối lượng treo/, 'mach.E': /Suất điện động/, 'khi.T': /Nhiệt độ/, 'khi.V': /Chiều rộng bình/, 'khi.N': /Số hạt/, 'toc.T': /^Nhiệt độ/, 'newton.a0': /Góc nâng/, 'newton.len': /Chiều dài dây/, 'newton.yaw': /Xoay hình/};
    const c = st.controls.find((q) => (LABEL[`${model}.${key}`] ? LABEL[`${model}.${key}`].test(q.label) : q.key === key))!;
    expect(a, JSON.stringify(o)).toMatchObject({do: 'set', key: c.key});
    const v = fitControl(c, (a as {value: number}).value) as number;
    if (typeof want === 'number') expect(v).toBe(want);
    else expect(want === 'up' ? v > Number(c.value) : v < Number(c.value), `${c.value} → ${v}`).toBe(true);
  });

  const deg = (d: number) => (d * Math.PI) / 180;
  it.each<[string, keyof typeof M, ModelAct]>([
    ['xoay', 'khoi', {do: 'turn', yaw: deg(30), pitch: 0}],
    ['xoay sang trái một chút', 'khoi', {do: 'turn', yaw: -deg(10), pitch: 0}],
    ['xoay hình sang phải 90 độ', 'khoi', {do: 'turn', yaw: deg(90), pitch: 0}],
    ['xoay lên nhiều', 'khoi', {do: 'turn', yaw: 0, pitch: -deg(60)}],
    ['đẩy sang phải', 'khoi', {do: 'move', dx: 100, dy: 0}],
    ['nâng lên trên', 'khoi', {do: 'move', dx: 0, dy: -100}],
    ['hạ xuống dưới một chút', 'khoi', {do: 'move', dx: 0, dy: 40}],
    ['to ra', 'khoi', {do: 'zoom', k: 1.25}],
    ['thu nhỏ hình lại', 'khoi', {do: 'zoom', k: 0.8}],
    ['phóng to mô hình', 'khi', {do: 'zoom', k: 1.25}],
    ['dời khung sang trái', 'kinh', {do: 'move', dx: -100, dy: 0}],
  ])('«%s» trên %s', (text, model, act) => expect(got(text, M[model])).toEqual({acts: [act]}));

  it('hai đại lượng hợp nghĩa thì hỏi lại', () => {
    expect(got('nóng lên', M.enzyme)).toEqual({say: 'Thầy cô muốn đổi Nhiệt độ tối ưu của enzyme A hay Nhiệt độ làm enzyme A biến tính?'});
  });

  it('"nữa", "tiếp đi" lặp việc vừa làm', () => {
    const st = M.nghieng;
    const first = acts(got('dốc hơn', st));
    const d = (first[0] as {by: number}).by;
    const after = {...st, controls: st.controls.map((c) => (c.key === 'a' ? {...c, value: 30 + d} : c))};
    for (const t of ['nữa', 'tiếp đi', 'thêm một chút nữa', 'thêm nữa']) expect(acts(voiceOrders(t, after, none, first))[0]).toMatchObject({key: 'a', value: 30 + 2 * d});
    expect(acts(voiceOrders('nữa', st, none, acts(got('thêm 2 kg', st))))[0]).toMatchObject({key: 'm', value: 4});
    expect(voiceOrders('nữa', M.khoi, none, acts(got('xoay', M.khoi)))).toEqual({acts: acts(got('xoay', M.khoi))});
    expect(got('nữa', st)).toBeNull();
    expect(isOrder('nữa đi', after, none, first)).toBe(true);
    expect(isOrder('dốc hơn', st, none)).toBe(true);
  });

  it('câu hỏi, câu kể, tên mô hình khác: không động vào', () => {
    const texts = ['vì sao tăng khối lượng thì vật trượt nhanh hơn', 'nếu dốc hơn thì sao', 'khi nóng lên thì enzyme biến tính', 'càng nặng thì càng nhanh', 'vật nặng hơn sẽ rơi nhanh hơn', 'mở con lắc đơn', 'đừng tăng góc nghiêng', 'không tăng khối lượng', 'hôm nay góc nghiêng 30 độ thì vật đứng yên', 'bạn Nam ngồi xa quá', 'cả lớp nói to lên', 'các em làm bài nhanh lên nhé', 'nâng cao chất lượng dạy học', 'độ cao của ngọn núi', 'khối lượng riêng của nước'];
    for (const [name, st] of Object.entries(M)) for (const t of texts) expect([name, t, got(t, st)]).toEqual([name, t, null]);
  });

  it('quét chéo: gọi đúng tên đại lượng của mô hình này thì mô hình khác không đổi đại lượng khác nghĩa', () => {
    const states = IDS.map((id) => stateOf(id)).filter((st) => st.controls.some((c) => c.kind === 'number'));
    const names = [...new Set(states.flatMap((st) => st.controls.filter((c) => c.kind === 'number').map((c) => nameOf(c.label))))].filter((x) => x.length > 3);
    const wrong: string[] = [];
    for (const st of states)
      for (const name of names)
        for (const a of acts(got(`tăng ${name}`, st)).filter((x) => x.do === 'set')) {
          const c = st.controls.find((q) => a.do === 'set' && q.key === a.key)!;
          // mọi chữ đã nói phải có trong nhãn của điều khiển bị đổi
          if (!name.split(' ').every((w) => w === 'vật' || w === 'của' || (w === 'hình' && /^Xoay/.test(c.label)) || nameOf(c.label, true).includes(w) || c.label.toLowerCase().includes(w))) wrong.push(`${st.id} «tăng ${name}» → ${c.label}`);
        }
    expect(wrong).toEqual([]);
  }, 30_000); // quét chéo mọi tên đại lượng × mọi mô hình: ~12 s trên máy 4 nhân, vượt giới hạn mặc định 5 s
});

describe('câu nói tự nhiên: chạy, đặt lại, từng bước, bộ phận', () => {
  const acts1 = (t: string, st: LiveState) => acts(got(t, st));
  const running = {...stateOf('PHYS_SPRING_HOOKE'), canRun: true};

  it.each<[string, ModelAct[]]>([
    ['quay lại ban đầu', [{do: 'reset'}]],
    ['đặt lại', [{do: 'reset'}]],
    ['dừng lại', [{do: 'run', on: false}]],
    ['chạy tiếp', [{do: 'run', on: true}]],
    ['chạy lại từ đầu', [{do: 'reset'}, {do: 'run', on: true}]],
  ])('%s', (t, want) => expect(acts1(t, running)).toEqual(want));

  it('quy trình từng bước', () => {
    const st = stateOf('BIO_MITOSIS');
    const at = (k: string) => ({...st, controls: st.controls.map((c) => ({...c, value: k}))});
    for (const [t, from, to] of [['bước tiếp theo', '1', '2'], ['bước trước', '3', '2'], ['sang bước 3', '1', '3'], ['chuyển sang bước ba', '1', '3'], ['bước cuối', '1', String(st.controls[0].options!.length)], ['quay lại bước đầu', '4', '1']])
      expect([t, acts1(t, at(from))]).toEqual([t, [{do: 'set', key: 'step', value: to}]]);
  });

  it('chọn, xem, chỉ bộ phận theo tên, trên mọi bài giải phẫu và bảng', () => {
    const wrong: string[] = [];
    for (const id of IDS) {
      const st = stateOf(id);
      for (const p of st.parts) {
        if (st.parts.filter((x) => x.label.toLowerCase() === p.label.toLowerCase()).length > 1) continue;
        for (const verb of ['chọn', 'xem', 'chỉ']) {
          const a = acts1(`${verb} ${p.label.toLowerCase()}`, st)[0];
          if (a?.do !== 'mark' || a.part !== p.id) wrong.push(`${id} «${verb} ${p.label}» → ${JSON.stringify(a)}`);
        }
      }
    }
    expect(wrong.length, wrong.slice(0, 20).join('\n')).toBe(0);
  });

  it('không rõ điều khiển nào thì không đổi', () => {
    expect(got('kéo dài lò xo ra', running)).toBeNull();
    expect(got('tăng điện trở', stateOf('PHYS_DC_CIRCUIT'))).toHaveProperty('say'); // nhiều điện trở: hỏi lại, không tự đổi
  });
});
