/**
 * Nói điều khiển mô hình GIẢI PHẪU (họ ANATOMY_FLOW) và BẢNG TRA (họ TABLE_LAB). Thuần hàm của toàn bộ chữ, như speechSteps.
 *
 * Giải phẫu: nói tên bộ phận ("tâm nhĩ phải", "cho xem gan") → chọn; "bỏ chọn"; "đi theo (đường đi…)" → bắt đầu đi theo;
 *   "bộ phận tiếp (theo)", "tiếp theo" → bộ phận kế; tập bản đồ 3D: "ẩn/tắt <nhóm>", "hiện/bật <nhóm>", "tách rời"/"ghép lại".
 * Bảng tra: nói tên ô ("natri", "sodium", "nguyên tố Na", "bộ ba U U U", "phenylalanine", "tia X", "cặp kẽm") hoặc
 *   "số hiệu 26" / "Z bằng 26" → chọn ô; "bỏ chọn"; "tô (màu) theo độ âm điện / theo nhóm" → tô màu.
 *
 * Kết quả là trạng thái CUỐI kèm bộ đếm lệnh (`…N`): bên nhận chỉ làm theo khi bộ đếm đổi, nên nói lại cùng một tên sau khi
 * đã đi chỗ khác vẫn có tác dụng. Khóa: part/partN (số thứ tự bộ phận +1, 0 = bỏ chọn), tourN (số lần "đi theo"),
 * tourNext (số lần "tiếp" sau lần "đi theo" cuối), explode (1/0), g<i> (nhóm i: 1 hiện, 0 ẩn); cell/cellN, color/colorN
 * (0 = theo nhóm, k = thuộc tính số thứ k).
 */
import {PRESETS} from '../presets';
import type {AnatomyData, TableData} from '../presets/types';
import {fold, parseNumberAt} from './viNumber';
import {MARKED, joinLetters, nameHits, phraseAt, words} from './speechNames';

export interface PickResult {
  templateId: string;
  params: Record<string, number>;
  heard: string[];
  warnings: string[];
  complete: boolean;
}

export const anatomyOf = (id: string): AnatomyData | null => {
  const p = PRESETS[id];
  return p?.family === 'ANATOMY_FLOW' ? p.data : null;
};
export const tableOf = (id: string): TableData | null => {
  const p = PRESETS[id];
  return p?.family === 'TABLE_LAB' ? p.data : null;
};

/** tên tiếng Việt của nguyên tố (SGK) — để nói "natri", "sắt", "kẽm" thay vì tên IUPAC tiếng Anh */
const ELEMENT_VI: Record<string, string[]> = {
  H: ['hiđro', 'hydro', 'hiđrô'], He: ['heli'], Li: ['liti'], Be: ['beri'], C: ['cacbon', 'các bon'], N: ['nitơ'], O: ['oxi', 'ô xi'], F: ['flo'],
  Ne: ['neon'], Na: ['natri'], Mg: ['magie', 'ma giê'], Al: ['nhôm'], Si: ['silic'], P: ['photpho', 'phốt pho'], S: ['lưu huỳnh'], Cl: ['clo'],
  Ar: ['agon', 'argon'], K: ['kali'], Ca: ['canxi'], Sc: ['scandi'], Ti: ['titan'], V: ['vanadi'], Cr: ['crom'], Mn: ['mangan'], Fe: ['sắt'],
  Co: ['coban'], Ni: ['niken'], Cu: ['đồng'], Zn: ['kẽm'], Ga: ['gali'], Ge: ['gemani'], As: ['asen'], Se: ['selen'], Br: ['brom'],
  Rb: ['rubiđi'], Sr: ['stronti'], Y: ['ytri'], Zr: ['zirconi'], Nb: ['niobi'], Mo: ['molipđen'], Tc: ['tecneti'], Ru: ['ruteni'],
  Rh: ['rođi'], Pd: ['palađi'], Ag: ['bạc'], Cd: ['cađimi'], In: ['inđi'], Sn: ['thiếc'], Sb: ['antimon'], Te: ['telu'], I: ['iot', 'i ốt'],
  Xe: ['xenon'], Cs: ['xesi'], Ba: ['bari'], Pt: ['platin', 'bạch kim'], Au: ['vàng'], Hg: ['thủy ngân'], Pb: ['chì'], H2: ['hiđro', 'hydro'],
};
const DIGIT_WORD = ['khong', 'mot', 'hai', 'ba', 'bon', 'nam', 'sau', 'bay', 'tam', 'chin'];

/** các tên của một ô: nhãn, chữ nhỏ, tiêu đề và từng mảnh tiêu đề, tên tiếng Việt của nguyên tố (kể cả ion "sắt 3"/"sắt ba") */
function cellNames(c: TableData['cells'][number]): string[] {
  const names = [c.label, c.title, ...c.title.split(/[():,→/=]| so với /).map((x) => x.trim())];
  if (c.sub && /\p{L}{2}/u.test(c.sub)) names.push(c.sub);
  const sym = c.id.replace(/₂/, '2');
  for (const vi of ELEMENT_VI[sym] ?? []) names.push(vi);
  // ion trong bảng phức chất: nhãn "Fe³⁺" → "sắt 3", "sắt ba"
  const ion = /^([A-Z][a-z]?)([⁰¹²³⁴-⁹]*)[⁺⁻]$/.exec(c.label);
  if (ion) {
    const n = [...ion[2]].map((ch) => '⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(ch)).join('') || '1';
    for (const vi of ELEMENT_VI[ion[1]] ?? []) names.push(`${vi} ${n}`, `${vi} ${DIGIT_WORD[Number(n)] ?? n}`);
  }
  return names.filter((x) => x && !/^[-\d\s,.]+$/.test(x));
}

/** về màu mặc định (theo nhóm): "bỏ tô màu", "tắt màu" */
const UNCOLOR = [['bo', 'to', 'mau'], ['tat', 'to', 'mau'], ['bo', 'mau'], ['tat', 'mau'], ['khong', 'to', 'mau']];
/** cách gọi khác của thuộc tính tô màu */
const PROP_ALIAS: Record<string, string[]> = {mass: ['khối lượng nguyên tử', 'khối lượng'], r: ['bán kính'], en: ['độ âm điện']};
const DESELECT = [['bo', 'chon'], ['huy', 'chon'], ['khong', 'chon', 'gi']];
const TOUR = [['di', 'theo'], ['bat', 'dau', 'di'], ['dan', 'duong']];
const NEXT = [['bo', 'phan', 'tiep', 'theo'], ['bo', 'phan', 'tiep'], ['bo', 'phan', 'ke', 'tiep'], ['tiep', 'theo'], ['ke', 'tiep']];
const EXPLODE = [['tach', 'roi'], ['tach', 'ra'], ['tach', 'cac', 'bo', 'phan']];
const JOIN = [['ghep', 'lai'], ['lap', 'lai'], ['gop', 'lai']];
/** "tách các xương ra", "ghép hết lại": động từ … tiểu từ, cách nhau tối đa 3 từ (không chứa động từ khác) */
const SPLIT_VERB: [string, string[], number][] = [['tach', ['ra', 'roi'], 1], ['ghep', ['lai'], 0], ['gop', ['lai'], 0], ['lap', ['lai'], 0]];
const splitAt = (t: string[], i: number): {n: number; v: number} | null => {
  for (const [verb, tails, v] of SPLIT_VERB) {
    if (t[i] !== verb) continue;
    for (let k = i + 2; k <= i + 4 && k < t.length; k++) if (tails.includes(t[k])) return {n: k - i + 1, v};
  }
  return null;
};
/** chữ đệm giữa "ẩn/hiện" và tên nhóm: "ẩn cái lồng ngực", "hiện hết các xương chi trên" */
const GROUP_FILL = new Set(['cai', 'cac', 'phan', 'het', 'nhom', 'toan', 'nhung', 'tat', 'ca', 'luon', 'giup', 'di', 'lai', 'ra', 'len']);
/** tên thường gọi của nhóm xương */
const GROUP_ALIAS: Record<string, string[]> = {'xuong chi tren': ['tay', 'hai tay', 'xương tay'], 'xuong chi duoi': ['chân', 'hai chân', 'xương chân'], 'xuong dau': ['hộp sọ', 'xương sọ']};
/** "ẩn cột sống với lồng ngực", "hiện xương chi trên và chi dưới": nhiều nhóm sau cùng một động từ */
const AND = new Set(['voi', 'va', 'cung', 'roi', 'ca']);
const HIDE = new Set(['an', 'tat', 'giau', 'bo']);
const SHOW = new Set(['hien', 'bat', 'mo']);

interface Cmd {
  at: number;
  end: number;
  k: 'part' | 'off' | 'tour' | 'next' | 'explode' | 'group' | 'cell' | 'color';
  v: number;
  say: string;
}

const done = (templateId: string, params: Record<string, number>, heard: string[], warnings: string[]): PickResult | null =>
  Object.keys(params).length || warnings.length ? {templateId, params, heard, warnings, complete: false} : null;

const OFF_FILL = new Set(['o', 'nguyen', 'to', 'bo', 'ba', 'cua']);
/** "bỏ chọn cái gan đi": tên ngay sau lệnh bỏ chọn là của lệnh bỏ chọn (không chọn lại gan) */
const swallowName = (t: string[], cmds: Cmd[], items: string[][]) => {
  for (const c of cmds) {
    if (c.k !== 'off') continue;
    let k = c.end;
    while ((GROUP_FILL.has(t[k] ?? '') || OFF_FILL.has(t[k] ?? '')) && k < c.end + 3) k++;
    const h = nameHits(t.slice(k, k + 8), items).find((x) => x.at === 0);
    if (h) c.end = k + h.end;
  }
};

const within = (c: {at: number; end: number}, cmds: Cmd[]) => cmds.some((x) => x.at < c.end && c.at < x.end);

export function interpretAnatomy(transcript: string, id: string): PickResult | null {
  const d = anatomyOf(id);
  if (!d) return null;
  const t = words(transcript);
  const cmds: Cmd[] = [];
  for (let i = 0; i < t.length; ) {
    let n: number;
    let sp: {n: number; v: number} | null;
    if ((n = phraseAt(t, i, DESELECT))) cmds.push({at: i, end: i + n, k: 'off', v: 0, say: 'bỏ chọn'});
    else if (d.tour?.length && (n = phraseAt(t, i, NEXT))) cmds.push({at: i, end: i + n, k: 'next', v: 1, say: 'bộ phận tiếp'});
    else if (d.tour?.length && (n = phraseAt(t, i, TOUR))) cmds.push({at: i, end: i + n, k: 'tour', v: 1, say: 'đi theo từng bộ phận'});
    else if (d.atlas && (n = phraseAt(t, i, EXPLODE))) cmds.push({at: i, end: i + n, k: 'explode', v: 1, say: 'tách rời'});
    else if (d.atlas && (n = phraseAt(t, i, JOIN))) cmds.push({at: i, end: i + n, k: 'explode', v: 0, say: 'ghép lại'});
    else if (d.atlas && (sp = splitAt(t, i))) {
      n = sp.n;
      cmds.push({at: i, end: i + n, k: 'explode', v: sp.v, say: sp.v ? 'tách rời' : 'ghép lại'});
    }
    i += n || 1;
  }
  // ẩn / hiện nhóm (tập bản đồ): động từ rồi tên nhóm ngay sau; mỗi lần nói là một lệnh ("ẩn cột sống rồi hiện cột sống")
  if (d.atlas) {
    const groups = d.atlas.groups;
    // "ẩn đầu" = "ẩn xương đầu": nhãn bỏ chữ "Xương" đầu
    const gnames = groups.map((g) => [g.label, g.label.replace(/\([^)]*\)/g, ''), g.label.replace(/^xương\s+/i, ''), ...(GROUP_ALIAS[fold(g.label)] ?? [])]);
    t.forEach((w, i) => {
      if (!HIDE.has(w) && !SHOW.has(w)) return;
      let s0 = i + 1;
      while (GROUP_FILL.has(t[s0]) && s0 < i + 4) s0++;
      // "hiện hết các xương lên", "hiện tất cả": mọi nhóm (không kèm tên nhóm)
      const lead = t.slice(i + 1, s0).join(' ');
      if (SHOW.has(w) && /\b(?:het|tat ca|toan bo)\b/.test(lead) && !nameHits(t.slice(s0, s0 + 8), gnames).some((x) => x.at === 0)) {
        if (!within({at: i, end: s0}, cmds)) groups.forEach((_, gi) => cmds.push({at: i, end: s0, k: 'group', v: 1 + 2 * gi, say: gi ? '' : 'hiện tất cả các nhóm'}));
        return;
      }
      for (let first = true; ; first = false) {
        const h = nameHits(t.slice(s0, s0 + 8), gnames).find((x) => x.at === 0);
        if (!h || within({at: first ? i : s0, end: s0 + h.end}, cmds)) return;
        cmds.push({at: first ? i : s0, end: s0 + h.end, k: 'group', v: (HIDE.has(w) ? 0 : 1) + 2 * h.idx, say: `${HIDE.has(w) ? 'ẩn' : 'hiện'} ${groups[h.idx].label}`});
        // "… với / và (cả) <nhóm khác>": cùng động từ
        let k = s0 + h.end;
        if (!AND.has(t[k] ?? '')) return;
        while ((AND.has(t[k] ?? '') || GROUP_FILL.has(t[k] ?? '')) && k < s0 + h.end + 3) k++;
        s0 = k;
      }
    });
  }
  // bộ phận theo tên (không chồng lên lệnh khác)
  const partNames = d.parts.map((p) => [p.label, p.title, ...p.label.split(',').map((x) => x.trim())]);
  swallowName(t, cmds, partNames);
  for (const h of nameHits(t, partNames)) {
    if (!within(h, cmds)) cmds.push({at: h.at, end: h.end, k: 'part', v: h.idx, say: d.parts[h.idx].label});
  }
  cmds.sort((a, b) => a.at - b.at);

  const params: Record<string, number> = {};
  const heard: string[] = [];
  let partN = 0;
  let tourN = 0;
  let next = 0;
  let lastPart: Cmd | null = null;
  let lastTour = -1;
  for (const c of cmds) {
    if (c.k === 'part' || c.k === 'off') {
      partN++;
      lastPart = c;
      params.part = c.k === 'off' ? 0 : c.v + 1;
    } else if (c.k === 'tour') {
      tourN++;
      next = 0;
      lastTour = c.at;
    } else if (c.k === 'next') next++;
    else if (c.k === 'explode') params.explode = c.v;
    else if (c.k === 'group') params[`g${c.v >> 1}`] = c.v & 1;
  }
  if (partN) params.partN = partN;
  if (tourN) params.tourN = tourN;
  if (next) params.tourNext = next;
  // vị trí (chỉ số từ) của lệnh chọn và lệnh đi theo/tiếp sau cùng: cùng đổi trong một nhịp thì lệnh nói SAU thắng
  if (lastPart) params.partAt = lastPart.at;
  if (tourN || next) params.tourAt = Math.max(lastTour, ...cmds.filter((c) => c.k === 'next').map((c) => c.at));
  const lastOf = (k: Cmd['k']) => [...cmds].reverse().find((c) => c.k === k);
  if (lastPart) heard.push(lastPart.k === 'off' ? 'bỏ chọn' : `chọn ${lastPart.say}`);
  if (tourN) heard.push('đi theo từng bộ phận');
  if (next) heard.push(`bộ phận tiếp × ${next}`);
  const ex = lastOf('explode');
  if (ex) heard.push(ex.say);
  for (const c of cmds.filter((x) => x.k === 'group' && x.say)) heard.push(c.say);
  return done(id, params, heard, []);
}

export function interpretTable(transcript: string, id: string): PickResult | null {
  const d = tableOf(id);
  if (!d) return null;
  const names = d.cells.map(cellNames);
  // mã viết liền 2–4 chữ ("UGG", "He") mà máy nghe có thể tách rời từng chữ cái
  const known = new Set(names.flatMap((ns) => ns.map((x) => words(x)).filter((w) => w.length === 1 && w[0].length >= 2 && w[0].length <= 4 && /^[a-z]+$/.test(w[0])).map((w) => w[0])));
  const t = joinLetters(words(transcript), known);
  const cmds: Cmd[] = [];
  const warnings: string[] = [];
  for (let i = 0; i < t.length; ) {
    let n = phraseAt(t, i, UNCOLOR);
    if (n) cmds.push({at: i, end: i + n, k: 'color', v: 0, say: 'tô theo nhóm'});
    else if ((n = phraseAt(t, i, DESELECT))) cmds.push({at: i, end: i + n, k: 'off', v: 0, say: 'bỏ chọn'});
    // tô màu: "tô (màu) theo …" / "xếp theo …" / "màu theo …"
    else if ((t[i] === 'to' || t[i] === 'mau' || t[i] === 'xep') && t.slice(i + 1, i + 3).includes('theo')) {
      const from = t.indexOf('theo', i + 1) + 1;
      const rest = t.slice(from, from + 8);
      if (rest[0] === 'nhom' || rest[0] === 'loai') cmds.push({at: i, end: from + 1, k: 'color', v: 0, say: 'tô theo nhóm'});
      else {
        const numeric = d.propDefs.filter((p) => p.numeric);
        const h = nameHits(rest, numeric.map((p) => [p.label, p.label.replace(/\([^)]*\)/g, ''), ...(PROP_ALIAS[p.key] ?? [])]))[0];
        if (h && h.at <= 1) {
          cmds.push({at: i, end: from + h.end, k: 'color', v: h.idx + 1, say: `tô theo ${numeric[h.idx].label}`});
          n = from + h.end - i;
        } else if (rest.length) warnings.push(`Bảng này chưa tô màu theo “${rest.slice(0, 4).join(' ')}”.`);
      }
      n = n || from - i;
    }
    // "số hiệu (nguyên tử) 26", "Z bằng 26", "nguyên tố số 26"
    else if (d.propDefs.some((p) => p.key === 'z')) {
      const lead = phraseAt(t, i, [['so', 'hieu', 'nguyen', 'tu'], ['so', 'hieu'], ['z', 'bang'], ['nguyen', 'to', 'so'], ['z']]);
      let k = i + lead;
      while (lead && (t[k] === 'la' || t[k] === 'bang') && k < i + lead + 2) k++; // "số hiệu (nguyên tử) là / bằng 8"
      const num = lead ? parseNumberAt(t, k) : null;
      if (num && Number.isInteger(num.value)) {
        const k = d.cells.findIndex((c) => c.props?.z === num.value);
        if (k >= 0) cmds.push({at: i, end: num.end, k: 'cell', v: k, say: d.cells[k].title});
        else warnings.push(`Bảng chưa có nguyên tố số hiệu ${num.value}.`);
        n = num.end - i;
      }
    }
    i += n || 1;
  }
  // tên 1–2 chữ trùng chữ Việt khác dấu: máy nghe trả "có" (≠ Co), "bỏ" (≠ Bo) — câu có dấu mà tên ô không xuất hiện
  // đúng nguyên dạng (kể cả dấu) thì đó là chữ thường, không phải tên ô
  const raw = transcript.normalize('NFC').toLowerCase();
  const plain = MARKED.test(raw) ? new Set(raw.split(/[^\p{L}\p{N}]+/u)) : null;
  const homograph = (h: {at: number; end: number; name: string}) =>
    !!plain && h.end - h.at === 1 && t[h.at].length <= 2 && !h.name.normalize('NFC').toLowerCase().split(/[^\p{L}]+/u).filter(Boolean).every((w) => plain.has(w)); // "Gà", "Đỏ" có dấu sẵn: vẫn khớp
  swallowName(t, cmds, names);
  const upper = new Set((transcript.match(/(?<![\p{L}])[A-Z]{3,4}(?![\p{L}])/gu) ?? []).map((w) => w.toLowerCase()));
  for (const h of nameHits(t, names, upper)) if (!within(h, cmds) && !homograph(h)) cmds.push({at: h.at, end: h.end, k: 'cell', v: h.idx, say: d.cells[h.idx].title});
  cmds.sort((a, b) => a.at - b.at);

  const params: Record<string, number> = {};
  const heard: string[] = [];
  let cellN = 0;
  let colorN = 0;
  let lastCell: Cmd | null = null;
  let lastColor: Cmd | null = null;
  for (const c of cmds) {
    if (c.k === 'cell' || c.k === 'off') {
      cellN++;
      lastCell = c;
    } else if (c.k === 'color') {
      colorN++;
      lastColor = c;
    }
  }
  if (lastCell) {
    params.cell = lastCell.k === 'off' ? 0 : lastCell.v + 1;
    params.cellN = cellN;
    heard.push(lastCell.k === 'off' ? 'bỏ chọn' : `chọn ${lastCell.say}`);
    // amino acid có nhiều bộ ba: nói rõ đang chỉ bộ ba đầu
    if (lastCell.k === 'cell' && d.cells[lastCell.v].sub) {
      const same = d.cells.filter((c) => c.sub === d.cells[lastCell!.v].sub && fold(c.title).includes(fold(c.sub!)));
      if (same.length > 1 && !fold(transcript).replace(/\s+/g, '').includes(fold(d.cells[lastCell.v].label))) heard.push(`(${same.length} bộ ba cùng mã hóa ${d.cells[lastCell.v].sub})`);
    }
  }
  if (lastColor) {
    params.color = lastColor.v;
    params.colorN = colorN;
    heard.push(lastColor.say);
  }
  return done(id, params, heard, warnings);
}

/** chữ khớp tên mô hình khác nhưng là tên một mục của mô hình đang mở (bộ phận, ô, nhóm) */
export function ownsPhrase(id: string, match: string): boolean {
  const m = fold(match).trim();
  if (m.length < 3) return false;
  const a = anatomyOf(id);
  const tb = tableOf(id);
  const all = a ? [...a.parts.flatMap((p) => [p.label, p.title]), ...(a.atlas?.groups.map((g) => g.label) ?? [])] : tb ? tb.cells.flatMap(cellNames) : [];
  return all.some((x) => fold(x).includes(m));
}
