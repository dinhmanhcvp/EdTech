/**
 * Đề đang đọc dở, chưa đủ để biết là tình huống nào: nhắc tới vật, dụng cụ nào thì bày ngay hình thật của nó lên bàn, số vừa nghe ghi dưới vật ấy.
 * Đủ dữ kiện thì `live` mở mô hình đúng tình huống thay cho bàn này.
 */
import type {SimulationBlueprint} from '@socratic/types';
import {C, coil, ground, ln, poly, txt} from '../presets/sceneKit';
import type {SceneData, Shape} from '../presets/types';
import {force, laser, plank, wedge} from '../drawn/look';
import {artOf, beast} from '../drawn/sceneLife';
import {drawArt, place} from '../userModels/art';
import {SP} from './lifeText';
import {symbolOf, type Num, type Problem} from './text';

export const PROPS_ID = 'DRAWN_PROPS';
export interface Prop {
  /** khóa trong THINGS */
  k: string;
  /** tên đúng như lời đọc */
  name: string;
  nums: string[];
}
type Draw = (x: number, y: number, name: string) => Shape[];
const art = (name: string, o: Record<string, unknown> = {}, dy = 0): Draw => (x, y) => drawArt({art: name, x, y: y + dy, ...o});
/** treo: giá đứng, dây (hoặc lò xo) và vật ở dưới */
const hung = (body: Draw): Draw => (x, y, n) => [...drawArt({art: 'stand', x: x - 34, y, h: 150, arm: 34}), ...body(x, y, n)];
const charge = (sign: string, c: string, r = 16): Draw => (x, y) => [...drawArt({art: 'ball', x, y: y - 46, r, color: c}), txt(x, y - 40, sign, {size: 18, bold: true, fill: '#fff'})];
const meter = (label: string): Draw => (x, y) => drawArt({art: 'gauge', x, y: y - 42, label, value: 0.4});
const liquid = (c: string): Draw => art('beaker', {color: c, w: 84, h: 92}, -92);
/** chất rắn: viên, mẩu, lá kim loại theo màu quen thuộc */
const METAL: [RegExp, string][] = [[/dong|copper|(?<![a-z])cu(?![a-z])/, '#C77B45'], [/kem|zinc|(?<![a-z])zn(?![a-z])/, '#A9B4C0'], [/sat|iron|(?<![a-z])fe(?![a-z])/, '#7C828A'], [/vang|gold/, '#D9B02F'], [/magnesium|magie|(?<![a-z])mg(?![a-z])/, '#C9CED4'], [/da voi|caco3/, '#E6E2D6']];

/** [lời gọi (bỏ dấu), hình]. Xếp từ cụ thể tới chung: phần chữ đã khớp không khớp lần nữa. */
const THINGS: [string, RegExp, Draw][] = [
  ['ramp', /mat phang nghieng|mat nghieng|doc nghieng|mat doc|con doc|(?<![a-z])doc(?= (?:dai|cao|nghieng))/, (x, y) => wedge([x - 58, y], [x + 58, y], [x + 58, y - 66])],
  ['hspring', /con lac lo xo/, hung((x, y) => [...coil(x, y - 136, x, y - 66, 8, 8), ...drawArt({art: 'mass', x, y: y - 66, w: 30, h: 28})])],
  ['pendulum', /con lac(?: don)?/, hung((x, y) => [ln(x, y - 136, x - 26, y - 46, {stroke: '#6B5B45', w: 2.2}), ...drawArt({art: 'ball', x: x - 28, y: y - 38, r: 13})])],
  ['spring', /lo xo/, (x, y) => coil(x - 48, y - 16, x + 48, y - 16, 10, 12)],
  ['pulley', /rong roc/, art('pulley', {hang: 44, r: 28}, -70)],
  ['lever', /don bay|bap benh|(?:thanh|xa)(?: cung)? (?:ab|can bang|dong chat)/, (x, y) => [poly([[x, y - 34], [x - 18, y], [x + 18, y]], {fill: '#8E99A8', stroke: '#5B6572', w: 1.4}), ...plank([x - 62, y - 38], [x + 62, y - 38], 9)]],
  ['car', /o to|xe tai|xe hoi/, art('car')],
  ['bike', /xe dap|xe may/, (x, y) => [...drawArt({art: 'wheel', x: x - 30, y: y - 22}), ...drawArt({art: 'wheel', x: x + 30, y: y - 22}), poly([[x - 30, y - 22], [x - 10, y - 52], [x + 22, y - 52], [x, y - 22]], {stroke: '#C4694A', w: 4}), ln(x + 30, y - 22, x + 20, y - 62, {stroke: '#C4694A', w: 4})]],
  ['cart', /xe lan|xe goong|toa (?:tau|xe)|(?<![a-z])xe(?![a-z])/, art('cart')],
  ['boat', /thuyen|ca no|(?<![a-z])tau(?: thuy)?(?![a-z])/, (x, y) => [...drawArt({art: 'sea', x: x - 60, y: y - 26, w: 120, h: 26}), ...drawArt({art: 'boat', x, y: y - 22, scale: 0.7})]],
  ['ball', /vien (?:bi|dan|da)|hon (?:bi|da|soi)|qua (?:cau|bong|dan)|(?<![a-z])bi (?:thep|sat)/, art('ball', {r: 18}, -18)],
  ['weight', /qua (?:nang|can|tao)|vat nang|gia trong/, art('mass', {w: 40, h: 38}, -46)],
  ['force', /luc ke/, art('forceMeter', {h: 120}, -132)],
  ['rope', /soi day|day (?:noi|treo|khong dan|cao su|dan hoi)|(?<![a-z])soi (?=day)/, (x, y) => drawArt({art: 'rope', x: x - 52, y: y - 30, dx: 104, dy: 0})],
  ['lens', /thau kinh(?: hoi tu| phan ki)?|kinh lup/, (x, y, n) => drawArt({art: 'lens', x, y: y - 62, h: 112, bulge: /phân/.test(n) ? -0.5 : 0.5})],
  ['mirror', /guong(?: phang| cau(?: loi| lom)?)?/, art('mirror', {len: 104, angle: 180}, -60)],
  ['prism', /lang kinh/, (x, y) => [poly([[x, y - 92], [x - 52, y], [x + 52, y]], {fill: '#CFE6F2', o: 0.85, stroke: '#7FA6BF', w: 2, grad: ['#F2FAFE', '#CFE6F2', '#A9CDE0']})]],
  ['candle', /cay nen|ngon nen|vat sang|vat ab|(?<![a-z])nen(?= (?:cao|dat))/, art('candle', {h: 88})],
  ['screen', /man (?:anh|chan|quan sat|hung)/, (x, y) => [poly([[x - 6, y - 112], [x + 10, y - 122], [x + 10, y - 8], [x - 6, y]], {fill: '#F7F5EE', stroke: '#8E99A8', w: 1.8})]],
  ['slits', /hai khe|khe (?:hep|young|i ?-?ang)/, (x, y) => [poly([[x - 7, y - 118], [x + 7, y - 118], [x + 7, y], [x - 7, y]], {fill: '#4A525E', stroke: '#2E343C', w: 1.2}), ln(x - 8, y - 70, x + 8, y - 70, {stroke: '#FDF6D8', w: 5}), ln(x - 8, y - 48, x + 8, y - 48, {stroke: '#FDF6D8', w: 5})]],
  ['laser', /tia (?:sang|toi|laser|laze)|chum sang|den laser|but laser/, (x, y) => [ln(x - 6, y - 46, x + 60, y - 28, {stroke: '#E0462E', w: 3.2, arrow: true}), ...laser([x - 6, y - 46], [x + 60, y - 28], 48)]],
  ['bulb', /bong den|(?<![a-z])den(?= (?:ghi|co|loai|d\d|\d))/, art('bulb', {glow: 0.5}, -58)],
  ['photocell', /te bao quang dien/, (x, y) => [{t: 'rect', x: x - 54, y: y - 88, w: 108, h: 62, rx: 30, fill: '#DCEBF8', o: 0.7, stroke: '#6E8FB0', sw: 2}, {t: 'rect', x: x - 40, y: y - 76, w: 9, h: 38, rx: 3, fill: '#9AA3AE', stroke: C.ink, sw: 1}, {t: 'rect', x: x + 32, y: y - 76, w: 6, h: 38, rx: 3, fill: '#B8963E', stroke: C.ink, sw: 1}, ...[[-14, -66], [4, -50], [16, -68]].flatMap(([dx, dy]): Shape[] => [{t: 'circle', cx: x + dx, cy: y + dy, r: 4, fill: '#3D6FB4'}]), ln(x - 36, y - 26, x - 36, y, {stroke: C.ink, w: 2}), ln(x + 35, y - 26, x + 35, y, {stroke: C.ink, w: 2})]],
  ['galvano', /dien ke/, meter('G')],
  ['resistor', /dien tro(?! suat| trong)|bien tro|(?<![a-z\d])r ?[1-9](?= ?(?:=|bang|la|co) ?\d)/, art('resistor', {w: 92}, -34)],
  ['cap', /tu dien|(?<![a-z])tu (?=c\d?(?![a-z])|co dien dung)/, (x, y) => [ln(x - 52, y - 44, x - 9, y - 44, {stroke: C.ink, w: 3}), ln(x + 9, y - 44, x + 52, y - 44, {stroke: C.ink, w: 3}), ...[-9, 9].map((d) => ({t: 'rect', x: x + d - 4, y: y - 78, w: 8, h: 68, rx: 2, fill: '#8FA3B8', grad: ['#5F7488', '#DDE6EE', '#7D92A6'], gdir: 'h', stroke: '#4E6072'}) as Shape)]],
  ['coil', /cuon (?:cam|day)|ong day/, (x, y) => coil(x - 52, y - 34, x + 52, y - 34, 11, 18, '#C77B45')],
  ['loop', /khung day|vong day/, (x, y) => [0, 5, 10].map((d) => poly([[x - 44 + d, y - 92 + d], [x + 40 + d, y - 92 + d], [x + 40 + d, y - 14 + d], [x - 44 + d, y - 14 + d]], {stroke: '#C77B45', w: 3.4, close: true}))],
  ['magnet', /nam cham/, art('magnet', {}, -26)],
  ['ammeter', /ampe ?ke/, meter('A')],
  ['voltmeter', /von ?ke/, meter('V')],
  ['battery', /ac ?quy|nguon(?: dien)?(?! goc| song| sang| am)|(?<![a-z])pin(?![a-z])|hieu dien the|suat dien dong/, art('battery', {}, -30)],
  ['charge', /dien tich(?: diem| q\d?)?/, charge('q', '#C8452C')],
  ['electron', /electron/, charge('−', '#3D6FB4', 12)],
  ['proton', /proton/, charge('+', '#C8452C', 14)],
  ['tube', /ong nghiem/, art('testTube', {h: 116, bubbles: 0}, -116)],
  ['burner', /den con|den khi|ngon lua|dun nong/, art('burner', {flame: 60})],
  ['thermo', /nhiet ke/, art('thermometer', {}, -14)],
  ['cylinder', /xi ?lanh|pit ?-?tong|(?:khoi|luong|binh) khi(?! ?quyen)/, (x, y) => [...drawArt({art: 'cylinder', x, y, w: 74, h: 116, level: 0}), ...drawArt({art: 'piston', x, y: y - 56, w: 58, rod: 74})]],
  ['bath', /(?<![a-z])(?:be|chau|thung|ho) (?:nuoc|kinh)|bon tam/, art('tank', {w: 118, h: 78})],
  ['acid', /dung dich [a-z0-9]+|(?:axit|acid) [a-z0-9]+|nuoc voi trong|giay quy/, (x, y, n) => liquid(/cuso4|copper|đồng/i.test(n) ? '#4FA8D8' : /hcl|acid|axit|h2so4|hno3/i.test(n) ? '#E9C9B0' : /naoh|base|bazo/i.test(n) ? '#C9B7E3' : '#A9D3E8')(x, y, n)],
  ['beaker', /(?<![a-z])coc(?: thuy tinh| nuoc)?(?![a-z])|binh (?:nuoc|dung)|nhiet luong ke|(?:vao|trong|cho|nhung|tha) nuoc|(?<=\d (?:l|lit|kg|g|ml|gam) )nuoc/, liquid('#6FB6E8')],
  ['metal', /(?:dien )?cuc (?:kem|dong|than|am|duong|tro|graphite|bach kim)|(?:thanh|la|mieng|mau|vien|dinh|cuc|thoi|bot|hat) (?:kim loai|sat|dong|kem|nhom|vang|chi|bac|natri|sodium|iron|copper|zinc|magie|magnesium|nuoc da|da voi)|(?<=\d (?:g|gam) )(?:bot )?(?:sat|dong|kem|nhom|natri|kali|magie|canxi|bac|chi|sodium|potassium|iron|copper|zinc|magnesium|aluminium|calcium|fe|cu|zn|al|mg|na|ca)(?![a-z])/, (x, y, n) => {
    const color = /than/.test(flatten(n)) ? '#3E434A' : METAL.find(([re]) => re.test(flatten(n)))?.[1] ?? '#9AA3AE';
    // điện cực, lá, thanh kim loại: tấm mỏng dựng đứng; còn lại là một mẩu
    if (!/^(?:điện )?(?:cực|lá|thanh)/i.test(n)) return drawArt({art: 'block', x, y, w: 62, h: 34, color});
    return [poly([[x - 11, y - 98], [x + 11, y - 98], [x + 11, y], [x - 11, y]], {fill: color, stroke: '#4B5158', w: 1.2}), poly([[x + 11, y - 98], [x + 17, y - 103], [x + 17, y - 5], [x + 11, y]], {fill: color, stroke: '#4B5158', w: 1.2}), ln(x - 5, y - 92, x - 5, y - 8, {stroke: 'rgba(255,255,255,0.45)', w: 3})];
  }],
  ['rod', /(?<![a-z])thanh (?=thep|dai|nhua|cung|go|mn|cd)|thanh dan(?! dien| den)|(?:hai )?(?:thanh )?(?<![a-z])ray(?![a-z])|(?<![a-z])thuoc (?=dai|met)/, (x, y) => drawArt({art: 'rod', x: x - 54, y: y - 18, dx: 108, dy: 0, w: 9})],
  ['dna', /(?<![a-z])(?:adn|dna|gene|gen)(?![a-z])/, (x, y) => drawArt({art: 'dna', x: x - 56, y: y - 46, w: 112})],
  ['chrom', /nhiem sac the|(?<![a-z])nst(?![a-z])/, art('chromosome', {}, -42)],
  ['bacteria', /vi khuan/, art('bacterium', {}, -40)],
  ['virus', /virus|vi rut|thuc khuan the/, art('virus', {}, -8)],
  ['enzyme', /enzyme|enzim/, art('enzyme', {r: 30}, -40)],
  ['cell', /te bao/, art('cell', {rx: 56, ry: 40}, -46)],
  ['rabbit', /(?<![a-z])tho(?![a-z])/, art('rabbit', {k: 2.6})],
  ['fish', /ca (?:chep|ro|tram|me|loc)|(?:con|loai|dan) ca(?![a-z])/, art('fish', {}, -40)],
  ['grass', /(?<![a-z])co(?= (?:->|→|,|la sinh vat|bi an))|bui co|dong co/, art('grass')],
  ['leaf', /la cay|chiec la/, (x, y) => drawArt({art: 'leaf', x: x - 40, y: y - 40})],
  ['pea', /dau ha lan|cay (?:dau|ca chua|ngo|hoa|than|lua)|hoa do|hoa trang|than cao/, art('plant', {roots: 0})],
  ['tree', /cay (?:xanh|co thu|go)|(?<![a-z])cay(?= )/, art('tree', {scale: 0.75})],
  ['person', /nguoi (?!ta )(?=nang|co khoi|keo|day|dung|ngoi|di|dan|chay|quan sat)|(?:me|bo|vo|chong|nguoi) (?=binh thuong|bi benh|mang gen|nhom mau|mau)/, art('person', {scale: 0.85})],
  ['pull', /(?<![a-z])luc(?= (?:keo|day|\d|f))/, (x, y) => force([x - 40, y - 40], [1, 0], 74, 'F', C.red)],
  ['atom', /nguyen tu(?! khoi)/, (x, y) => [...[34, 50].map((r): Shape => ({t: 'circle', cx: x, cy: y - 56, r, stroke: '#8E99A8', w: 1.6})), ...drawArt({art: 'ball', x, y: y - 56, r: 13}), ...[[34, 0], [-34, 0], [0, 50], [35, -35], [-35, 35]].flatMap(([a, b]) => drawArt({art: 'ball', x: x + a, y: y - 56 + b, r: 5, color: '#3D6FB4'}))]],
  ['trafo', /may bien ap/, (x, y) => [poly([[x - 50, y - 96], [x + 50, y - 96], [x + 50, y - 4], [x - 50, y - 4]], {fill: '#7C828A', stroke: '#4B5158', w: 1.4}), poly([[x - 26, y - 74], [x + 26, y - 74], [x + 26, y - 26], [x - 26, y - 26]], {fill: '#F4F1EA', stroke: '#4B5158', w: 1.4}), ...coil(x - 38, y - 76, x - 38, y - 24, 9, 17, '#C77B45'), ...coil(x + 38, y - 66, x + 38, y - 34, 5, 17, '#C77B45')]],
  ['ac', /dien ap(?: xoay chieu)?|nguon xoay chieu/, meter('~')],
  ['disc', /(?<![a-z])dia(?= (?:tron|quay|cd|co))|banh xe/, art('wheel', {r: 44}, -44)],
  ['gas', /khi (?:clo|oxi|hidro|nito|cacbonic|amoniac|metan|chlorine|oxygen|hydrogen|nitrogen|ammonia|methane|co2|so2|h2|o2|cl2)/, (x, y) => drawArt({art: 'cylinder', x, y, w: 66, h: 104, level: 0})],
  ['ice', /cuc da|nuoc da/, art('block', {w: 50, h: 42, color: '#D6ECF7'})],
  ['box', /(?:khuc|mau) go|khoi (?:go|hop|da|lap phuong)|(?:thung|kien|hom)(?: hang)?|(?<![a-z])vat(?! li| ly| chat| lieu| kinh)(?![a-z])/, art('block', {w: 62, h: 44})],
];
const flatten = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();
/** bỏ dấu thì trùng tên một vật, có dấu thì là chữ khác */
const FALSE = /^(?:diện tích|đến|đen|chạy|chảy|chuyển|tàu hỏa|tâu|thế|có|cổ|tới|bể|bê|bị|sợi(?! dây)|cực (?!kẽm|đồng|than|âm|dương|trơ)|gương mẫu|cầy)/iu;
const COUNT: Record<string, number> = {hai: 2, ba: 3, bon: 4};
/** các vật đã nhắc tới, theo thứ tự nghe được, kèm số của từng vật */
export function propsOf(p: Problem): Prop[] {
  let left = p.t;
  const cut = (a: string, i: number) => /[a-z]/.test(a[i - 1] ?? '') && /[a-z]/.test(a[i] ?? '');
  const hits: {k: string; at: number; end: number; n: number}[] = [];
  for (const [k, re] of THINGS) {
    for (const m of [...left.matchAll(new RegExp(re.source, 'g'))]) {
      // nằm giữa một chữ khác ("có tổng", "nhóm") thì không phải tên vật
      if (!m[0] || cut(p.t, m.index) || cut(p.t, m.index + m[0].length) || FALSE.test(p.raw.slice(m.index, m.index + m[0].length).trim())) continue;
      left = left.slice(0, m.index) + '\u0001'.repeat(m[0].length) + left.slice(m.index + m[0].length);
      hits.push({k, at: m.index, end: m.index + m[0].length, n: COUNT[/(?<![a-z])(hai|ba|bon) (?:[a-z]+ )?$/.exec(p.t.slice(0, m.index))?.[1] ?? ''] ?? 1});
    }
  }
  // con vật, cây cỏ trong chuỗi, lưới thức ăn: hình trong cảnh sinh thái
  for (const m of p.s.matchAll(SP)) if (artOf(m[0]) && left[m.index] !== '\u0001') hits.push({k: `beast:${m[0].toLowerCase()}`, at: m.index, end: m.index + m[0].length, n: 1});
  hits.sort((a, b) => a.at - b.at);
  if (!hits.length) return [];
  const out: (Prop & {fams: string[]; k: string})[] = [];
  hits.forEach((h, i) => {
    const name = p.raw.slice(h.at, h.end).trim().replace(/^(?:vào|trong|cho|nhúng|thả) (?=nước)/iu, '');
    // "ô tô… hai xe dính vào nhau", "viên bi… vật dừng lại": gọi chung thứ đã bày, không phải vật mới
    const kin = /^xe$/i.test(name) ? ['car', 'bike', 'cart'] : /^vật(?: nặng)?$/i.test(name) ? ['box', 'ball', 'weight', 'car', 'cart', 'metal', 'candle'] : [h.k];
    const same = out.filter((q) => kin.includes(q.k));
    // nhắc lại vật cũ thì không bày thêm; "hai vật" thì bày hai
    const nth = /^ (?:thu )?(?:hai|2)(?![a-z0-9])/.test(p.t.slice(h.end)) || /^ ?(?:B|₂)(?![\p{L}\d])/u.test(p.raw.slice(h.end)) ? 2 : 1;
    const need = same.length && kin.length > 1 && nth < 2 ? 0 : Math.max(h.n, nth);
    for (let j = same.length; j < need; j++) same.push(out[out.push({k: h.k, name, nums: [], fams: []}) - 1]);
    const next = hits[i + 1]?.at ?? Infinity;
    const own = p.nums.filter((n) => n.fam && n.fam !== 'clock' && n.at >= h.at && n.at < next);
    // số đứng trước vật đầu tiên ("kéo bằng lực 10 N một vật…") cũng thuộc về nó
    if (!i) own.unshift(...p.nums.filter((n) => n.fam && n.fam !== 'clock' && n.at < h.at));
    own.forEach((n: Num) => {
      const to = (nth > 1 ? same[1] : undefined) ?? same.find((q) => !q.fams.includes(n.fam)) ?? same[same.length - 1];
      to.fams.push(n.fam);
      to.nums.push([symbolOf(p.raw, n), n.text].filter(Boolean).join(' = '));
    });
  });
  return out.slice(0, 6).map(({k, name, nums}) => ({k, name, nums}));
}

export function propsScene(items: Prop[]): SceneData {
  const base = 218;
  const gap = Math.min(150, 540 / items.length);
  const at = (i: number) => 290 + (i - (items.length - 1) / 2) * gap;
  const k = Math.min(1, gap / 128);
  const said = items.map((q) => [q.name, ...q.nums].join(' '));
  return {
    viewBox: [580, 310],
    draw: () => [
      ...ground(16, 564, base, true),
      ...items.flatMap((q, i): Shape[] => {
        const x = at(i);
        const draw: Draw = q.k.startsWith('beast:') ? (a, b) => beast(artOf(q.k.slice(6))!, a, b, 1.25, 0) : THINGS.find(([name]) => name === q.k)![2];
        return [
          ...draw(x, base, q.name).map((s) => (k < 1 ? place(s, x - k * x, base - k * base, k, 1) : s)),
          // vật vừa nghe thấy: gạch chân cam để cả lớp biết lời đang nói tới đâu
          ...(i === items.length - 1 ? [ln(x - 24, base + 30, x + 24, base + 30, {stroke: C.red, w: 3})] : []),
          txt(x, base + 48, q.name, {size: 14, bold: true, halo: true}),
          ...q.nums.slice(-2).map((n, j) => txt(x, base + 66 + j * 17, n, {size: 14, fill: C.blue, bold: true, halo: true})),
        ];
      }),
    ],
    tell: () => `Đề đang nói tới: ${said.join('; ')}.`,
    tryIt: 'Hình dung các vật này sẽ được đặt với nhau thế nào, trước khi nghe hết đề.',
  };
}

export const propsBlueprint = (items: Prop[]): SimulationBlueprint => ({
  engine: 'PHYSICS', templateId: PROPS_ID, recognizedLatex: '\\text{Các vật trong đề}', ocrAlternatives: [], parameters: [],
  meta: {preset: 'SCENE_LAB', props: items, mo_ta: `Đề đang đọc, đã nhắc tới: ${items.map((q) => [q.name, ...q.nums].join(' ')).join(', ')}`},
  socraticQuestion: 'Đề đã nhắc tới những vật nào? Em đoán các vật ấy sẽ tác động lên nhau ra sao?', curriculumLevel: 'THPT_STANDARD',
}) as unknown as SimulationBlueprint;
