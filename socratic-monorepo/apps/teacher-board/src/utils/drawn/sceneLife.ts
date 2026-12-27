/** Cảnh Sinh học cho các hình đọc thêm: sơ đồ lai (khung Punnett), sơ đồ tuần hoàn, chuỗi thức ăn. */
import {C, arrow, f1, gripMark, ln, poly, shadeHex, sig4, txt} from '../presets/sceneKit';
import type {P, S, SceneData, Shape} from '../presets/types';
import {DAYS, GONE, changes, crowd, isDecay, phase, ripple, type Link} from './foodWeb';
import {ball, rabbit, type XY} from './look';
import type {Fig} from './mech';
import {W, slider} from './sceneMech';

// ------------------------------------------------------------------ sơ đồ tuần hoàn
type Stop = {p: XY; at: string; o2: number; mmHg: string};
/** đường đi của máu: tâm thất trái → cơ thể → tâm nhĩ phải → tâm thất phải → một trong hai lá phổi → tâm nhĩ trái */
const BODY: Stop[] = [
  {p: [360, 290], at: 'tâm thất trái', o2: 98, mmHg: '120/8'}, {p: [334, 236], at: 'động mạch chủ', o2: 98, mmHg: '120/80'}, {p: [334, 190], at: 'động mạch chủ', o2: 98, mmHg: '120/80'}, {p: [382, 152], at: 'động mạch chủ', o2: 98, mmHg: '120/80'}, {p: [486, 166], at: 'động mạch chủ', o2: 98, mmHg: '110/78'}, {p: [556, 236], at: 'động mạch chủ', o2: 98, mmHg: '100/75'}, {p: [556, 356], at: 'động mạch', o2: 98, mmHg: '85/70'},
  {p: [474, 414], at: 'mao mạch các cơ quan', o2: 96, mmHg: '35'}, {p: [320, 420], at: 'mao mạch các cơ quan', o2: 85, mmHg: '25'}, {p: [166, 414], at: 'tĩnh mạch', o2: 75, mmHg: '15'}, {p: [84, 356], at: 'tĩnh mạch', o2: 75, mmHg: '8'}, {p: [84, 262], at: 'tĩnh mạch chủ', o2: 75, mmHg: '4'}, {p: [160, 216], at: 'tĩnh mạch chủ', o2: 75, mmHg: '3'},
  {p: [274, 218], at: 'tâm nhĩ phải', o2: 75, mmHg: '3'}, {p: [276, 276], at: 'tâm thất phải', o2: 75, mmHg: '25/4'}, {p: [310, 236], at: 'động mạch phổi', o2: 75, mmHg: '25/10'}, {p: [310, 186], at: 'động mạch phổi', o2: 75, mmHg: '25/10'},
];
const LUNG = (d: 1 | -1): Stop[] => [
  {p: [320 + d * 34, 118], at: 'động mạch phổi', o2: 75, mmHg: '20/10'}, {p: [320 + d * 74, 70], at: 'mao mạch phổi', o2: 77, mmHg: '12'}, {p: [320 + d * 124, 62], at: 'mao mạch phổi', o2: 88, mmHg: '10'}, {p: [320 + d * 128, 104], at: 'mao mạch phổi', o2: 98, mmHg: '9'}, {p: [320 + d * 80, 136], at: 'tĩnh mạch phổi', o2: 98, mmHg: '8'},
  ...(d < 0 ? [{p: [292, 182] as XY, at: 'tĩnh mạch phổi', o2: 98, mmHg: '8'}] : []), {p: [366, 216], at: 'tâm nhĩ trái', o2: 98, mmHg: '8'},
];
const ROUTES = [[...BODY, ...LUNG(-1)], [...BODY, ...LUNG(1)]];
/** đường cong trơn khép kín qua các điểm, lấy mẫu đều theo độ dài */
const LOOPS = ROUTES.map((route) => {
  const n = route.length;
  const fine: {p: XY; k: number}[] = [];
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [-1, 0, 1, 2].map((j) => route[(i + j + n) % n].p);
    for (let j = 0; j < 14; j++) {
      const u = j / 14;
      const q = (k: 0 | 1) => 0.5 * (2 * b[k] + (c[k] - a[k]) * u + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u * u + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * u ** 3);
      fine.push({p: [q(0), q(1)], k: i + u});
    }
  }
  const s = [0];
  fine.forEach((q, i) => s.push(s[i] + Math.hypot(fine[(i + 1) % fine.length].p[0] - q.p[0], fine[(i + 1) % fine.length].p[1] - q.p[1])));
  return Array.from({length: 401}, (_, i) => {
    const d = ((i % 400) / 400) * s[fine.length];
    let j = 0;
    while (s[j + 1] < d) j++;
    return fine[j];
  });
});
/** máu ở phần u của một vòng; mỗi vòng chỉ qua một lá phổi: vòng chẵn qua lá phải, vòng lẻ qua lá trái (`side` đổi ngược lại) */
export const bloodAt = (u: number, side = 0) => {
  const w = (((Math.floor(u) + side) % 2) + 2) % 2;
  const route = ROUTES[w];
  const q = LOOPS[w][Math.floor((((u % 1) + 1) % 1) * 400)];
  const i = Math.floor(q.k) % route.length;
  const [a, b] = [route[i], route[(i + 1) % route.length]];
  const near = q.k - Math.floor(q.k) < 0.5 ? a : b;
  return {p: q.p, o2: a.o2 + (b.o2 - a.o2) * (q.k - Math.floor(q.k)), at: near.at, mmHg: near.mmHg};
};
/** phần của vòng (0 đến 1) ứng với giữa chặng `at`; trung bình theo vòng tròn vì chặng đầu vắt qua mốc 0 */
export const uOfPlace = (at: string): number => {
  const ws = Array.from({length: 400}, (_, i) => i / 400).filter((u) => bloodAt(u).at === at).map((u) => u * 2 * Math.PI);
  return (Math.atan2(ws.reduce((s, w) => s + Math.sin(w), 0), ws.reduce((s, w) => s + Math.cos(w), 0)) / (2 * Math.PI) + 1) % 1;
};
/** mức co của tâm nhĩ rồi tâm thất trong một nhịp: nhĩ co 0,1 s, thất co 0,3 s, giãn chung 0,4 s khi tim đập 75 lần/phút */
export const heartAt = (t: number, hr: number) => {
  const f = ((t * hr) / 60) % 1;
  const push = (a: number, b: number) => (f > a && f < b ? Math.sin((Math.PI * (f - a)) / (b - a)) : 0);
  return {atria: push(0, 0.125), ventr: push(0.125, 0.5)};
};
const RED = '#C9302C';
const BLUE2 = '#3B5FA8';
const hue = (o2: number) => {
  const k = Math.max(0, Math.min(1, (o2 - 75) / 22));
  return '#' + [1, 3, 5].map((i) => Math.round(parseInt(BLUE2.slice(i, i + 2), 16) * (1 - k) + parseInt(RED.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
};
const LAP = 40; // giây cho một vòng khi tim đập 75 lần/phút: đủ chậm để nghe kịp lời kể từng chặng
/** lời kể theo chặng máu đang đi */
const STAGE: [RegExp, string][] = [
  [/tâm thất trái|động mạch chủ|^động mạch$/, 'Tâm thất trái co mạnh, đẩy máu giàu oxygen qua động mạch chủ tới các cơ quan. Thành cơ bên này dày nhất vì phải đẩy máu đi xa.'],
  [/cơ quan/, 'Trong mao mạch rất hẹp của các cơ quan, oxygen từ hồng cầu sang tế bào. Carbon dioxide đi ngược từ tế bào vào máu.'],
  [/^tĩnh mạch$|tĩnh mạch chủ|tâm nhĩ phải/, 'Máu nghèo oxygen theo tĩnh mạch trở về tâm nhĩ phải, áp lực rất thấp. Khi tâm thất giãn, van ba lá mở cho máu xuống tâm thất phải.'],
  [/tâm thất phải|động mạch phổi/, 'Tâm thất phải co, đẩy máu nghèo oxygen qua động mạch phổi lên phổi. Van ba lá đóng lại để máu không chảy ngược.'],
  [/mao mạch phổi/, 'Hồng cầu đi sát các phế nang trong phổi, nhận oxygen từ không khí. Carbon dioxide rời máu để được thở ra.'],
  [/./, 'Máu vừa nhận đủ oxygen theo tĩnh mạch phổi về tâm nhĩ trái. Van hai lá mở, máu xuống tâm thất trái để đi vòng mới.'],
];
/** đường vẽ quanh tâm tim (320, 256), co giãn k lần quanh (ox, oy) */
const heartPath = (d: string, k = 1, ox = 0, oy = 0) => d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => `${(320 + ox + (Number(x) - ox) * k).toFixed(1)} ${(256 + oy + (Number(y) - oy) * k).toFixed(1)}`);
export function circulationScene(_fig: Fig): SceneData {
  const H = 480;
  const uOf = (p: P, t: number) => p.c / 100 + (t * p.hr) / 75 / LAP;
  /** ống mạch theo từng đoạn đường, màu theo lượng oxygen; mao mạch thì nhỏ hơn */
  const tubes = (artery: boolean): Shape[] => [-0.35, 0.3].flatMap((shade) => LOOPS.flatMap((loop, w) => Array.from({length: 50}, (_, j): Shape[] => {
    const q = ROUTES[w][Math.floor(loop[j * 8].k)];
    if (q.at.startsWith('tâm') || q.at.startsWith('động mạch') !== artery) return [];
    const thin = q.at.startsWith('mao') ? 5 : 0;
    return [poly(loop.slice(j * 8, j * 8 + 9).map((v) => v.p), {stroke: shadeHex(hue(bloodAt(w + j / 50).o2), shade), w: (shade < 0 ? 15 : 10.5) - thin, close: false})];
  }).flat()));
  const [veins, arteries] = [tubes(false), tubes(true)];
  return {
    viewBox: [W, H],
    sliders: [slider('hr', 'Nhịp tim', 'lần/phút', 40, 180, 1, 75), slider('c', 'Chỗ hồng cầu bắt đầu đi', '% vòng', 0, 100, 1, 0)],
    time: {max: LAP, loop: true, autoplay: true, label: 'Thời gian', unit: 's'},
    draw: (p, t) => {
      const out: Shape[] = [];
      const {atria, ventr} = heartAt(t, p.hr);
      const breath = 1 + 0.025 * Math.sin(t * 1.5);
      // phổi: hai lá, khí quản, phế quản, các chùm phế nang
      out.push({t: 'path', d: 'M320 10 V46 M320 46 Q300 54 270 60 M320 46 Q340 54 370 60', stroke: '#C9A08C', w: 9}, {t: 'path', d: 'M320 10 V46', stroke: '#F0D9CC', w: 3, dash: '3 5'});
      for (const d of [-1, 1]) {
        const X = (v: number) => 320 + d * v * breath;
        out.push({t: 'path', d: `M${X(26)} 44 C${X(60)} 6 ${X(140)} 26 ${X(158)} 92 C${X(166)} 132 ${X(130)} 150 ${X(94)} 142 C${X(52)} 130 ${X(30)} 104 ${X(26)} 44 Z`, fill: '#E8A29A', grad: ['#F6CFC8', '#E39A92', '#C9746C'], stroke: '#A85850', w: 1.6, o: 0.95});
        for (let i = 0; i < 4; i++) out.push({t: 'path', d: `M${X(50)} ${60 + i * 5} Q${X(82 + i * 8)} ${50 + i * 22} ${X(104 + (i % 2) * 22)} ${48 + i * 22}`, stroke: '#C98A7E', w: 2, o: 0.7});
        for (const [x, y] of [[92, 38], [118, 40], [140, 72], [146, 96], [140, 122], [100, 88], [106, 118]]) out.push(...[[0, -5], [-5, 3], [5, 3]].map(([a, b]): Shape => ({t: 'circle', cx: X(x + a), cy: y + b, r: 5.4 * breath, fill: '#FBE3DD', stroke: '#C98A7E', w: 0.9, o: 0.95})));
      }
      // các cơ quan: khối mô có lưới mao mạch
      out.push({t: 'rect', x: 150, y: 372, w: 340, h: 92, rx: 34, fill: '#EFC9A8', grad: ['#F8E0CB', '#E5B58E'], stroke: '#B98358', sw: 1.6});
      for (let i = 0; i < 9; i++) {
        const x = 474 - i * 37;
        out.push({t: 'path', d: `M${x} 414 q-18 ${i % 2 ? 34 : -34} -37 0 M${x} 414 q-18 ${i % 2 ? -18 : 18} -37 0`, stroke: hue(95 - (i * 20) / 8), w: 2.4, o: 0.8});
      }
      out.push(...veins);
      // tim cắt dọc: khối cơ, bốn ngăn; thất trái thành dày nhất, mỏm tim lệch sang trái người
      const squeeze = 1 - 0.035 * ventr;
      out.push({t: 'path', d: heartPath('M-80 -34 C-98 10 -72 52 -30 72 C-4 86 20 98 42 92 C78 76 102 30 96 -14 C92 -46 70 -64 46 -62 C30 -62 16 -54 8 -48 C-4 -64 -32 -74 -54 -66 C-74 -60 -82 -48 -80 -34 Z', squeeze), fill: '#B8453E', grad: ['#D9766C', '#B8453E', '#7E241F'], stroke: '#5E1814', w: 2});
      const room = (d: string, c: string, k: number, ox: number, oy: number): Shape => ({t: 'path', d: heartPath(d, k * squeeze, ox, oy), fill: c, grad: [shadeHex(c, 0.3), shadeHex(c, -0.2)], stroke: '#5E1814', w: 1.2});
      const [ka, kv] = [1 - 0.14 * atria, 1 - 0.2 * ventr];
      out.push(
        room('M-70 -40 C-74 -58 -50 -64 -34 -58 C-20 -52 -18 -38 -20 -18 L-68 -14 C-74 -22 -74 -32 -70 -40 Z', BLUE2, ka, -46, -16), room('M28 -46 C38 -56 62 -56 76 -42 C86 -30 84 -18 78 -12 L30 -14 C24 -24 24 -36 28 -46 Z', RED, ka, 54, -14),
        room('M-74 -5 L-14 -8 C-4 14 0 44 12 74 C-20 70 -68 48 -74 -5 Z', BLUE2, kv, -30, 10), room('M10 -8 L68 -6 C72 22 60 52 40 66 C28 46 16 20 10 -8 Z', RED, kv, 40, 10),
      );
      // van hai lá, ba lá: đóng khi tâm thất co, mở khi giãn; dây chằng nối xuống cơ nhú
      const shut = ventr > 0.02;
      for (const [a, b, py] of [[-70, -20, 34], [30, 76, 30]]) {
        const m = (a + b) / 2;
        for (const [e, s] of [[a, 1], [b, -1]]) {
          const tip: XY = shut ? [m - s, -2] : [e + s * 9, 13];
          out.push({t: 'path', d: heartPath(`M${e} -11 Q${e + s * 12} ${shut ? -1 : -4} ${tip[0]} ${tip[1]}`), stroke: '#F8EBCB', w: 3.4}, {t: 'path', d: heartPath(`M${tip[0]} ${tip[1]} L${m + (e - m) * 0.45} ${py}`), stroke: '#F8EBCB', w: 0.9, o: 0.8});
        }
      }
      out.push(...arteries);
      // van động mạch: mở khi tâm thất co, khép thành hai túi khi giãn
      for (const [x, y] of [[-10, -28], [14, -28]]) for (const s of [-1, 1]) out.push({t: 'path', d: heartPath(shut ? `M${x + s * 6} ${y + 5} L${x + s * 5} ${y - 6}` : `M${x + s * 6} ${y - 5} Q${x + s * 4} ${y + 6} ${x} ${y - 1}`), stroke: '#F8EBCB', w: 2.6});
      // hồng cầu trôi theo dòng, chia đều hai lá phổi
      for (let i = 0; i < 30; i++) {
        const q = bloodAt(uOf(p, t) + (i + 0.5) / 30, i % 2);
        out.push({t: 'circle', cx: q.p[0], cy: q.p[1], r: 4.4, fill: shadeHex(hue(q.o2), -0.12), stroke: '#FFFFFF', w: 0.8, o: 0.95});
      }
      const me = bloodAt(uOf(p, t));
      out.push({t: 'circle', cx: me.p[0], cy: me.p[1], r: 17, stroke: '#F59E0B', w: 2.4}, ...ball(me.p[0], me.p[1], 12, hue(me.o2)), {t: 'circle', cx: me.p[0], cy: me.p[1], r: 4.6, fill: shadeHex(hue(me.o2), -0.35), o: 0.7});
      for (const [w, x, y, anchor, tx, ty] of [['tâm nhĩ phải', 226, 254, 'end', 256, 232], ['tâm thất phải', 226, 300, 'end', 268, 290], ['tâm nhĩ trái', 432, 226, 'start', 394, 226], ['tâm thất trái', 432, 296, 'start', 376, 290]] as const) out.push(ln(anchor === 'end' ? x + 4 : x - 4, y - 4, tx, ty, {stroke: C.ink, w: 1, o: 0.55}), txt(x, y, w, {size: 13, bold: true, anchor}));
      out.push(txt(588, 84, 'Vòng nhỏ', {size: 15, bold: true}), txt(588, 102, 'qua phổi', {size: 12, fill: C.grey}), txt(602, 296, 'Vòng', {size: 15, bold: true}), txt(602, 314, 'lớn', {size: 15, bold: true}), txt(320, 456, 'Các cơ quan', {size: 14, bold: true, fill: '#6E4526'}), txt(500, 148, 'động mạch chủ', {size: 12, bold: true, fill: '#8C1C1C', anchor: 'start'}), txt(128, 198, 'tĩnh mạch chủ', {size: 12, bold: true, fill: BLUE2}));
      out.push({t: 'rect', x: 8, y: 12, w: 146, h: 66, rx: 10, fill: '#FBF9F4', stroke: C.light, sw: 1, o: 0.96}, txt(18, 32, 'Hồng cầu đang ở', {size: 12, fill: C.grey, anchor: 'start'}), txt(18, 50, me.at, {size: Math.min(14, 236 / me.at.length), bold: true, anchor: 'start'}), txt(18, 69, `Oxygen ${f1(me.o2, 0)}%`, {size: 14, bold: true, anchor: 'start', fill: hue(me.o2)}), gripMark(me.p[0], me.p[1]));
      return out;
    },
    readouts: [
      {label: 'Hồng cầu đang ở', value: (p, t) => bloodAt(uOf(p, t)).at},
      {label: 'Hemoglobin gắn oxygen', value: (p, t) => `${f1(bloodAt(uOf(p, t)).o2, 0)}%`},
      {label: 'Huyết áp ở đó', value: (p, t) => `khoảng ${bloodAt(uOf(p, t)).mmHg} mmHg`},
      {label: 'Lượng máu tim bơm', value: (p) => `${f1(p.hr * 0.07)} lít/phút (70 mL mỗi nhịp)`},
    ],
    tell: (p, t) => {
      const {at} = bloodAt(uOf(p, t));
      const say = STAGE.find(([r]) => r.test(at))![1];
      return p.hr < 110 ? say : say.replace(/\. .*/, '. Tim đang đập nhanh nên máu đi nhanh hơn lúc nghỉ.');
    },
    grip: {key: 'c', name: 'hồng cầu', release: 'play'},
    tryIt: 'Cầm hồng cầu dẫn đi hết hai vòng tuần hoàn, xem chỗ nào máu đổi màu.',
    see: 'Máu nhận oxygen ở mao mạch phổi, nhả oxygen ở mao mạch các cơ quan. Mỗi hồng cầu qua tim hai lần trong một vòng.',
    note: 'Nhìn từ phía trước nên bên phải của người ở bên trái hình. Màu xanh chỉ để phân biệt, máu ít oxygen thật ra đỏ thẫm. Mỗi vòng hồng cầu chỉ đi qua một lá phổi. Máu vẽ chậm hơn thật ở mạch lớn.',
  };
}

// ------------------------------------------------------------------ chuỗi thức ăn
type Art = 'plant' | 'insect' | 'rabbit' | 'frog' | 'snake' | 'eagle' | 'mouse' | 'fish' | 'cat' | 'fox' | 'tiger' | 'wolf' | 'spider' | 'algae' | 'goat' | 'shrimp' | 'bird' | 'worm' | 'human';
const KNOWN: [RegExp, Art][] = [
  [/người|con người/i, 'human'], [/chim|gà|vịt|cò|ga\b/i, 'bird'], [/sâu|giun|sau\b/i, 'worm'], [/nai|hươu|dê|bò(?! sát)|cừu|trâu|(?<!bọ )ngựa/i, 'goat'], [/tôm|cua|giáp xác/i, 'shrimp'],
  [/tảo|rong/i, 'algae'], [/nhện/i, 'spider'], [/cỏ|lúa|cây|ngô|rau|lá|thực vật|co\b|lua/i, 'plant'], [/châu chấu|cào cào|bọ|côn trùng|chau chau/i, 'insect'], [/thỏ|tho\b/i, 'rabbit'], [/ếch|nhái|cóc|ech/i, 'frog'], [/rắn|ran\b/i, 'snake'],
  [/đại bàng|diều|cú|dai bang/i, 'eagle'], [/chuột|chuot/i, 'mouse'], [/cá(?!o)|ca\b/i, 'fish'], [/mèo|meo/i, 'cat'], [/hổ|báo|ho\b/i, 'tiger'], [/sói|chó/i, 'wolf'], [/cáo|cao\b/i, 'fox'],
];
export const artOf = (name: string): Art | null => KNOWN.find(([r]) => r.test(name))?.[1] ?? null;
export const CHAINS: Record<number, string[]> = {3: ['Cỏ', 'Thỏ', 'Cáo'], 4: ['Cỏ', 'Châu chấu', 'Ếch', 'Rắn'], 5: ['Cỏ', 'Châu chấu', 'Ếch', 'Rắn', 'Đại bàng'], 6: ['Cỏ', 'Châu chấu', 'Nhện', 'Ếch', 'Rắn', 'Đại bàng']};
/** hình con vật cao khoảng 60·k, chân ở y */
export function beast(a: Art, x: number, y: number, k: number, t: number): Shape[] {
  const path = (d: (X: (v: number) => number, Y: (v: number) => number) => string, col: string, w = 1.1): Shape => ({t: 'path', d: d((v) => Math.round((x + v * k) * 10) / 10, (v) => Math.round((y + v * k) * 10) / 10), fill: col, grad: [shadeHex(col, 0.35), col, shadeHex(col, -0.25)], stroke: shadeHex(col, -0.5), w});
  const line = (d: (X: (v: number) => number, Y: (v: number) => number) => string, col: string, w: number): Shape => ({t: 'path', d: d((v) => x + v * k, (v) => y + v * k), stroke: col, w});
  const eye = (dx: number, dy: number): Shape[] => [{t: 'circle', cx: x + dx * k, cy: y + dy * k, r: 2.6 * k, fill: '#FFFFFF', o: 1}, {t: 'circle', cx: x + (dx + 0.6) * k, cy: y + dy * k, r: 1.4 * k, fill: '#1D1B16', o: 1}];
  const s = Math.sin(t * 2);
  switch (a) {
    case 'plant': return Array.from({length: 11}, (_, i) => { const d = (i - 5) * 5.4; const h = 34 + ((i * 17) % 22); return line((X, Y) => `M${X(d * 0.5)} ${Y(0)} Q${X(d * 0.6)} ${Y(-h * 0.6)} ${X(d * 1.25 + s * 2)} ${Y(-h)}`, ['#5E9A3C', '#7FB554', '#4C8230'][i % 3], 4 * k); });
    case 'algae': return [...[-22, -11, 0, 11, 22].map((d, i) => line((X, Y) => `M${X(d * 0.6)} ${Y(0)} q${(-9 + s * 2) * k} ${-12 * k} 0 ${-22 * k} q${(9 + s * 2) * k} ${-10 * k} ${d * 0.3 * k} ${(-18 - (i % 2) * 8) * k}`, ['#2F7F5E', '#4FA37A', '#256B4E'][i % 3], 6 * k)), ...[-16, 6, 19].map((d, i): Shape => ({t: 'circle', cx: x + d * k, cy: y - (18 + ((t * 9 + i * 13) % 34)) * k, r: 2.4 * k, fill: '#FFFFFF', stroke: '#7FB8C9', w: 0.8, o: 0.8}))];
    case 'spider': return [
      ...[-1, 1].flatMap((d) => [0, 1, 2, 3].map((i) => line((X, Y) => `M${X(d * 4)} ${Y(-18)} L${X(d * (16 + i * 3))} ${Y(-34 + i * 7 + s * (i % 2 ? 1 : -1))} L${X(d * (24 + i * 2.5))} ${Y(-14 + i * 5)}`, '#4A3A2E', 2.2 * k))),
      ...ball(x - 7 * k, y - 19 * k, 12 * k, '#7A5C45'), ...ball(x + 9 * k, y - 18 * k, 7.5 * k, '#5E4636'), ...eye(12, -20)];
    case 'insect': return [line((X, Y) => `M${X(8)} ${Y(-14)} L${X(-14)} ${Y(-38)} L${X(-26)} ${Y(0)} M${X(12)} ${Y(-12)} L${X(8)} ${Y(0)} M${X(20)} ${Y(-14)} L${X(24)} ${Y(0)}`, '#5E7A2C', 3 * k), path((X, Y) => `M${X(-34)} ${Y(-14)} Q${X(-4)} ${Y(-30)} ${X(22)} ${Y(-26)} Q${X(36)} ${Y(-24)} ${X(34)} ${Y(-14)} Q${X(10)} ${Y(-6)} ${X(-34)} ${Y(-14)} Z`, '#8DAF3C'), line((X, Y) => `M${X(30)} ${Y(-26)} q${6 * k} ${-14 * k} ${18 * k} ${(-16 + s * 2) * k}`, '#5E7A2C', 1.6 * k), ...eye(28, -20)];
    case 'rabbit': return rabbit(x, y, 1, 2.7 * k, '#B08A63');
    case 'frog': return [path((X, Y) => `M${X(-32)} ${Y(0)} Q${X(-38)} ${Y(-22)} ${X(-16)} ${Y(-22)} Q${X(-4)} ${Y(-44)} ${X(16)} ${Y(-40)} Q${X(38)} ${Y(-34)} ${X(30)} ${Y(-20)} Q${X(22)} ${Y(-10)} ${X(10)} ${Y(-6)} L${X(18)} ${Y(0)} Z`, '#6FAE3F'), line((X, Y) => `M${X(10)} ${Y(-18)} Q${X(26)} ${Y(-18)} ${X(32)} ${Y(-26)}`, '#3C6A26', 1.5 * k), ...eye(18, -38)];
    case 'snake': return [line((X, Y) => `M${X(-40)} ${Y(-4)} q${10 * k} ${-16 * k} ${20 * k} 0 t${20 * k} 0 t${18 * k} ${(-6 + s) * k} q${6 * k} ${-16 * k} ${2 * k} ${-28 * k}`, '#6E5A1E', 11 * k), line((X, Y) => `M${X(-40)} ${Y(-4)} q${10 * k} ${-16 * k} ${20 * k} 0 t${20 * k} 0 t${18 * k} ${(-6 + s) * k} q${6 * k} ${-16 * k} ${2 * k} ${-28 * k}`, '#C9A84A', 6.5 * k), path((X, Y) => `M${X(14)} ${Y(-38)} q${10 * k} ${-12 * k} ${24 * k} ${2 * k} q${-6 * k} ${9 * k} ${-24 * k} ${-2 * k} Z`, '#B8942F'), line((X, Y) => `M${X(38)} ${Y(-36)} l${8 * k} ${1 * k}`, '#C9302C', 1.6 * k), ...eye(26, -40)];
    case 'eagle': return [path((X, Y) => `M${X(0)} ${Y(-26)} Q${X(-20)} ${Y(-60 - s * 5)} ${X(-52)} ${Y(-52 - s * 8)} Q${X(-34)} ${Y(-26)} ${X(-4)} ${Y(-14)} Z`, '#7A5636'), path((X, Y) => `M${X(4)} ${Y(-26)} Q${X(22)} ${Y(-60 - s * 5)} ${X(52)} ${Y(-52 - s * 8)} Q${X(36)} ${Y(-26)} ${X(8)} ${Y(-14)} Z`, '#7A5636'), path((X, Y) => `M${X(-12)} ${Y(0)} Q${X(-10)} ${Y(-30)} ${X(4)} ${Y(-34)} Q${X(16)} ${Y(-28)} ${X(12)} ${Y(0)} Z`, '#5E3F26'), path((X, Y) => `M${X(-6)} ${Y(-32)} Q${X(4)} ${Y(-50)} ${X(15)} ${Y(-38)} L${X(26)} ${Y(-33)} L${X(14)} ${Y(-30)} Q${X(4)} ${Y(-24)} ${X(-6)} ${Y(-32)} Z`, '#F1EADB'), ...eye(8, -38)];
    case 'mouse': return [line((X, Y) => `M${X(-26)} ${Y(-6)} q${-16 * k} ${-2 * k} ${-20 * k} ${(-14 + s * 2) * k}`, '#C98F86', 2.4 * k), path((X, Y) => `M${X(-30)} ${Y(0)} Q${X(-34)} ${Y(-28)} ${X(-4)} ${Y(-28)} Q${X(20)} ${Y(-28)} ${X(36)} ${Y(-6)} Q${X(30)} ${Y(0)} ${X(-30)} ${Y(0)} Z`, '#8E8780'), path((X, Y) => `M${X(6)} ${Y(-26)} a${8 * k} ${9 * k} 0 1 1 ${15 * k} ${5 * k} Z`, '#C9A79E'), ...eye(23, -14)];
    case 'fish': return [path((X, Y) => `M${X(-22)} ${Y(-20)} L${X(-44)} ${Y(-36 - s * 2)} L${X(-42)} ${Y(-4 + s * 2)} Z`, '#D98B2A'), path((X, Y) => `M${X(-26)} ${Y(-20)} Q${X(2)} ${Y(-46)} ${X(38)} ${Y(-20)} Q${X(2)} ${Y(4)} ${X(-26)} ${Y(-20)} Z`, '#E2A63D'), ...eye(24, -23)];
    case 'goat': return [
      line((X, Y) => `M${X(-22)} ${Y(-20)} V${Y(0)} M${X(-14)} ${Y(-18)} V${Y(0)} M${X(8)} ${Y(-18)} V${Y(0)} M${X(15)} ${Y(-20)} V${Y(0)}`, '#6E5640', 4.6 * k),
      line((X, Y) => `M${X(26)} ${Y(-50)} q${-4 * k} ${-14 * k} ${-16 * k} ${-13 * k} M${X(30)} ${Y(-50)} q${-1 * k} ${-15 * k} ${-12 * k} ${-18 * k}`, '#4A3A2A', 3 * k),
      path((X, Y) => `M${X(-28)} ${Y(-14)} Q${X(-34)} ${Y(-38)} ${X(-8)} ${Y(-37)} L${X(10)} ${Y(-38)} L${X(22)} ${Y(-52)} L${X(34)} ${Y(-50)} L${X(44)} ${Y(-38)} L${X(38)} ${Y(-34)} L${X(28)} ${Y(-36)} Q${X(24)} ${Y(-12)} ${X(10)} ${Y(-14)} Z`, '#C9B08A'),
      line((X, Y) => `M${X(-30)} ${Y(-32)} q${-6 * k} ${(-8 + s) * k} ${-3 * k} ${-12 * k} M${X(38)} ${Y(-34)} q${2 * k} ${6 * k} ${-2 * k} ${10 * k}`, '#6E5640', 2.6 * k), ...eye(31, -45)];
    case 'shrimp': return [
      line((X, Y) => `M${X(-6)} ${Y(-14)} l${-4 * k} ${12 * k} M${X(2)} ${Y(-14)} l${-1 * k} ${13 * k} M${X(10)} ${Y(-15)} l${2 * k} ${13 * k} M${X(18)} ${Y(-18)} l${5 * k} ${12 * k}`, '#B5482A', 1.8 * k),
      path((X, Y) => `M${X(36)} ${Y(-26)} Q${X(14)} ${Y(-44)} ${X(-12)} ${Y(-34)} Q${X(-32)} ${Y(-24)} ${X(-28)} ${Y(-4)} L${X(-38)} ${Y(-2 + s)} L${X(-30)} ${Y(5)} L${X(-20)} ${Y(-2)} Q${X(-20)} ${Y(-14)} ${X(-4)} ${Y(-14)} Q${X(20)} ${Y(-14)} ${X(36)} ${Y(-26)} Z`, '#E58A5E'),
      line((X, Y) => `M${X(-14)} ${Y(-33)} q${4 * k} ${8 * k} ${2 * k} ${17 * k} M${X(-3)} ${Y(-37)} q${5 * k} ${10 * k} ${3 * k} ${22 * k} M${X(9)} ${Y(-38)} q${4 * k} ${11 * k} ${1 * k} ${22 * k} M${X(34)} ${Y(-27)} q${14 * k} ${(-14 + s * 2) * k} ${-6 * k} ${-24 * k} M${X(34)} ${Y(-26)} q${18 * k} ${(-6 + s * 2) * k} ${12 * k} ${-24 * k}`, '#A8401F', 1.5 * k), ...eye(25, -29)];
    case 'bird': return [
      line((X, Y) => `M${X(-2)} ${Y(-10)} V${Y(0)} M${X(7)} ${Y(-10)} V${Y(0)} M${X(-2)} ${Y(0)} h${6 * k} M${X(7)} ${Y(0)} h${6 * k}`, '#C2751A', 2.2 * k),
      path((X, Y) => `M${X(-20)} ${Y(-20)} L${X(-44)} ${Y(-34 + s)} L${X(-34)} ${Y(-16)} Z`, '#4F7FA8'),
      path((X, Y) => `M${X(-26)} ${Y(-22)} Q${X(-10)} ${Y(-2)} ${X(12)} ${Y(-9)} Q${X(28)} ${Y(-18)} ${X(28)} ${Y(-36)} Q${X(26)} ${Y(-50)} ${X(13)} ${Y(-47)} Q${X(3)} ${Y(-44)} ${X(0)} ${Y(-33)} Q${X(-10)} ${Y(-28)} ${X(-26)} ${Y(-22)} Z`, '#6E9FC8'),
      path((X, Y) => `M${X(-18)} ${Y(-20)} Q${X(-4)} ${Y(-34 - s * 3)} ${X(12)} ${Y(-26)} Q${X(4)} ${Y(-10)} ${X(-18)} ${Y(-20)} Z`, '#3F6F98'), path((X, Y) => `M${X(27)} ${Y(-41)} L${X(40)} ${Y(-36)} L${X(27)} ${Y(-33)} Z`, '#E2A63D'), ...eye(19, -40)];
    case 'worm': return [0, 1, 2, 3, 4, 5].flatMap((i) => [line((X, Y) => `M${X(-28 + i * 11)} ${Y(-6)} v${6 * k}`, '#4C6E22', 2 * k), ...ball(x + (-28 + i * 11) * k, y + (-11 - 7 * Math.abs(Math.sin(i * 0.9 + t * 1.6))) * k, 8.6 * k, i === 5 ? '#C9862A' : '#9CC04A')]).concat(eye(30, -16 - 3 * Math.abs(Math.sin(4.5 + t * 1.6))));
    case 'human': return [
      line((X, Y) => `M${X(-5)} ${Y(-22)} L${X(-8)} ${Y(0)} M${X(5)} ${Y(-22)} L${X(8)} ${Y(0)}`, '#3B4A66', 7 * k), line((X, Y) => `M${X(-9)} ${Y(-42)} L${X(-19)} ${Y(-24 + s * 2)} M${X(9)} ${Y(-42)} L${X(19)} ${Y(-24 - s * 2)}`, '#E8B98C', 4.6 * k),
      path((X, Y) => `M${X(-11)} ${Y(-20)} L${X(-12)} ${Y(-42)} Q${X(0)} ${Y(-50)} ${X(12)} ${Y(-42)} L${X(11)} ${Y(-20)} Z`, '#5B84B5'), ...ball(x, y - 57 * k, 9.5 * k, '#E8B98C'), path((X, Y) => `M${X(-10)} ${Y(-57)} Q${X(-9)} ${Y(-70)} ${X(1)} ${Y(-69)} Q${X(11)} ${Y(-68)} ${X(10)} ${Y(-57)} Q${X(4)} ${Y(-63)} ${X(-10)} ${Y(-57)} Z`, '#3A2A1E')];
    case 'cat': case 'fox': case 'tiger': case 'wolf': {
      const [coat, leg, tail] = {cat: ['#A79C8F', '#7E746A', 4.4], fox: ['#D9813A', '#8A4A1E', 9], tiger: ['#E39A3C', '#B8702A', 5], wolf: ['#8A9099', '#5F656E', 8]}[a] as [string, string, number];
      return [line((X, Y) => `M${X(-30)} ${Y(-20)} q${-22 * k} ${-6 * k} ${-16 * k} ${(-28 + s * 3) * k}`, shadeHex(coat, -0.1), tail * k), ...(a === 'fox' ? [line((X, Y) => `M${X(-46.5)} ${Y(-41 + s * 2.4)} L${X(-46)} ${Y(-48 + s * 3)}`, '#F6EFE4', tail * k)] : []), line((X, Y) => `M${X(-22)} ${Y(-14)} V${Y(0)} M${X(-14)} ${Y(-13)} V${Y(0)} M${X(5)} ${Y(-13)} V${Y(0)} M${X(12)} ${Y(-14)} V${Y(0)}`, leg, 5 * k), path((X, Y) => `M${X(-32)} ${Y(-8)} Q${X(-34)} ${Y(-32)} ${X(-6)} ${Y(-30)} L${X(16)} ${Y(-32)} Q${X(24)} ${Y(-10)} ${X(14)} ${Y(-7)} Z`, coat), ...(a === 'tiger' ? [line((X, Y) => `M${X(-24)} ${Y(-29)} l${3 * k} ${13 * k} M${X(-15)} ${Y(-30)} l${3 * k} ${14 * k} M${X(-6)} ${Y(-30)} l${3 * k} ${14 * k} M${X(3)} ${Y(-30)} l${2 * k} ${12 * k}`, '#3A2A1E', 2.6 * k)] : []), path((X, Y) => `M${X(8)} ${Y(-30)} L${X(9)} ${Y(-52)} L${X(18)} ${Y(-43)} L${X(28)} ${Y(-52)} L${X(31)} ${Y(-34)} L${X(44)} ${Y(-25)} Q${X(24)} ${Y(-14)} ${X(8)} ${Y(-30)} Z`, coat), ...(a === 'tiger' ? [line((X, Y) => `M${X(15)} ${Y(-43)} l${4 * k} ${6 * k} M${X(21)} ${Y(-44)} l${1 * k} ${6 * k}`, '#3A2A1E', 2 * k)] : []), ...eye(26, -33)];
    }
  }
}
export function chainScene(fig: Fig): SceneData {
  const names = fig.names as string[];
  const n = names.length;
  const links = names.slice(1).map((_, i): Link => [i, i + 1]);
  const H = 476;
  const gy = 250;
  const x = (i: number) => 74 + (i * 492) / (n - 1);
  const k = Math.min(1.15, 4.4 / n);
  const said = (t: number, cut: number) => (cut < 0 ? 'Cầm lưới úp lên một loài để thử bỏ loài đó' : changes(names, cut, crowd(names, links, cut, t)));
  const energy = (p: P, i: number) => p.e0 * (p.eff / 100) ** i;
  return {
    viewBox: [W, H],
    choices: [{key: 'cut', label: 'Thử bỏ một loài', value: '-1', options: [['-1', 'Đủ các loài'], ...names.map((q, i): [string, string] => [String(i), `Không còn ${q.toLowerCase()}`])]}],
    sliders: [slider('e0', 'Năng lượng ở sinh vật sản xuất', 'kcal', 1000, 100000, 1000, 10000), slider('eff', 'Hiệu suất sinh thái', '%', 5, 20, 1, 10)],
    time: {max: DAYS, autoplay: true, label: 'Thời gian sau khi đổi'},
    draw: (p, t, s) => {
      const cut = Number(s.cut);
      const v = crowd(names, links, cut, t);
      const out: Shape[] = [
        {t: 'rect', x: 0, y: 0, w: W, h: gy, fill: '#DCEBF5', grad: ['#BFDDF2', '#F3F6EC'], o: 0.9}, {t: 'path', d: `M0 ${gy - 22} Q140 ${gy - 80} 300 ${gy - 34} T${W} ${gy - 46} V${gy} H0 Z`, fill: '#C3D9AC', o: 0.8},
        {t: 'rect', x: 0, y: gy - 14, w: W, h: 48, fill: '#9CC07A', grad: ['#B9D694', '#7FA85E']},
        {t: 'circle', cx: 42, cy: 46, r: 21, fill: '#FFD75E', grad: ['#FFF3B8', '#FFC93C'], gdir: 'r'}, ...Array.from({length: 10}, (_, i) => ln(42 + 27 * Math.cos((i * Math.PI) / 5 + t * 0.2), 46 + 27 * Math.sin((i * Math.PI) / 5 + t * 0.2), 42 + 35 * Math.cos((i * Math.PI) / 5 + t * 0.2), 46 + 35 * Math.sin((i * Math.PI) / 5 + t * 0.2), {stroke: '#F0B429', w: 2.6})),
      ];
      names.forEach((q, i) => {
        const a = artOf(q);
        const dead = v[i] < GONE;
        // cỡ nhóm theo số lượng: 1 con chính, thêm bạn khi tăng
        const many = dead ? 0 : v[i] > 1.2 ? 3 : 1;
        for (let j = many - 1; j >= 0; j--) {
          const [bx, by, bk] = [x(i) + [0, -26, 27][j] * k, gy + [14, -4, -6][j], k * [1, 0.66, 0.66][j]];
          if (a) out.push(...beast(a, bx, by, bk, t + j * 1.7 + i));
          else out.push(...ball(bx, by - 26 * bk, 22 * bk, '#8E9E6A'));
        }
        out.push(txt(x(i), gy + 56, q, {size: n > 5 ? 13 : 16, bold: true, fill: dead ? C.red : C.ink}), txt(x(i), gy + 74, fig.roles === 'asked' ? 'giữ vai trò gì?' : isDecay(q) ? 'sinh vật phân giải' : i === 0 ? 'sinh vật sản xuất' : `tiêu thụ bậc ${i}`, {size: 11, fill: C.grey}));
        // mũi tên dòng năng lượng sang bậc sau, hạt chạy dọc, nhiệt mất đi bay lên
        if (i < n - 1 && v[i] > GONE && v[i + 1] > GONE) {
          const [a0, a1] = [x(i) + 40 * k, x(i + 1) - 42 * k];
          out.push(arrow(a0, gy - 74, a1, gy - 74, C.orange, Math.max(2.4, 10 - i * 2.6)), {t: 'circle', cx: a0 + (a1 - a0) * ((t * 0.7) % 1), cy: gy - 74, r: 5, fill: '#FFD75E', stroke: C.orange, w: 1.2, o: 1}, txt((a0 + a1) / 2, gy - 90, `${sig4(p.eff)}%`, {size: 13, bold: true, fill: '#8A4B0E', halo: true}));
        }
        if (!dead) for (let j = 0; j < 2; j++) {
          const u = (t * 0.5 + j / 2 + i * 0.17) % 1;
          out.push({t: 'path', d: `M${x(i) + (j ? 9 : -9)} ${gy - 82 - u * 34} q5 -7 0 -13 t0 -13`, stroke: '#D9481C', w: 2, o: 0.55 * (1 - u)});
        }
        // cột số lượng so với lúc đầu và năng lượng của bậc
        const h = 44 * Math.min(2.1, v[i]) * 0.48;
        out.push({t: 'rect', x: x(i) - 22, y: 400 - 46, w: 44, h: 46, rx: 4, fill: '#ECE7DA'}, {t: 'rect', x: x(i) - 22, y: 400 - h, w: 44, h, rx: 4, fill: v[i] > 1.05 ? '#5E9A3C' : v[i] < 0.95 ? '#D9481C' : '#8E9E6A'}, ln(x(i) - 27, 400 - 21, x(i) + 27, 400 - 21, {stroke: C.ink, w: 1, dash: '3 3'}), txt(x(i), 417, `${dead ? 0 : sig4(energy(p, i))} kcal`, {size: 12.5, bold: true}));
      });
      // sinh vật phân giải sống trong đất, khép kín vòng vật chất
      out.push({t: 'rect', x: 12, y: 430, w: W - 24, h: 38, rx: 9, fill: '#8A6A48', grad: ['#A98A62', '#6E5236']}, ...[[34, 1], [52, 0.72], [606, 0.85]].flatMap(([mx, mk]): Shape[] => [{t: 'path', d: `M${mx - 3 * mk} 462 q${1.5 * mk} ${-9 * mk} 0 ${-16 * mk} h${6 * mk} q${-1.5 * mk} ${8 * mk} 0 ${16 * mk} Z`, fill: '#F3E7D0'}, {t: 'path', d: `M${mx - 12 * mk} ${462 - 15 * mk} q${12 * mk} ${-21 * mk} ${24 * mk} 0 Z`, fill: '#C9702E', grad: ['#E39A5C', '#B0561C'], stroke: '#7E3A12', w: 0.9}]));
      out.push(txt(W / 2 + 8, 453, 'Nấm, vi khuẩn phân giải xác và chất thải của mọi loài, trả chất khoáng cho đất', {size: 12.5, bold: true, fill: '#FFF8E8', halo: false}));
      const spot = cut < 0 ? [x(0), 120] : [x(cut), gy - 24];
      out.push({t: 'path', d: `M${spot[0] - 34} ${spot[1] + 34} Q${spot[0] - 34} ${spot[1] - 34} ${spot[0]} ${spot[1] - 34} Q${spot[0] + 34} ${spot[1] - 34} ${spot[0] + 34} ${spot[1] + 34} Z`, fill: '#FFFFFF', stroke: '#6E5640', w: 2.2, o: 0.42}, ...[-20, 0, 20].map((d) => ln(spot[0] + d, spot[1] - 28, spot[0] + d, spot[1] + 34, {stroke: '#6E5640', w: 1, o: 0.6})), ...[-12, 10].map((d) => ln(spot[0] - 32, spot[1] + d, spot[0] + 32, spot[1] + d, {stroke: '#6E5640', w: 1, o: 0.6})));
      out.push(txt(W / 2 + 30, 34, said(t, cut), {size: n > 5 ? 14 : 16, bold: true, fill: cut < 0 ? C.ink : '#A8481C', halo: true}));
      if (fig.guess) out.push(txt(W / 2 + 30, 54, 'Chưa đọc rõ tên loài, đang dùng tên ví dụ', {size: 12, bold: true, fill: '#B45309', halo: true}));
      return out;
    },
    readouts: [
      {label: 'Năng lượng tới bậc cuối', value: (p, t, s) => crowd(names, links, Number(s.cut), t)[n - 1] < GONE ? '0 kcal' : `${sig4(energy(p, n - 1))} kcal (${sig4(100 * (p.eff / 100) ** (n - 1))}%)`},
      {label: 'Số bậc dinh dưỡng', value: () => String(n)},
      {label: 'Khi đổi', value: (_p, t, s) => said(t, Number(s.cut))},
    ],
    tell: (p, t, s) => {
      const cut = Number(s.cut);
      if (cut >= 0) return ripple(names, links, cut, crowd(names, links, cut, phase(t)));
      const last = names[n - 1].toLowerCase();
      return `Năng lượng đi từ ${names[0].toLowerCase()} tới ${last} qua ${n} bậc, mỗi bậc chỉ giữ lại ${sig4(p.eff)}%, phần còn lại mất thành nhiệt và chất thải. Tới ${last} chỉ còn ${sig4(energy(p, n - 1))} kcal.`;
    },
    grip: {key: 'cut', name: 'lưới', release: 'play', at: (_p, s) => (Number(s.cut) < 0 ? [x(0), 120] : [x(Number(s.cut)), gy - 24])},
    tryIt: 'Úp lưới lên một loài, đoán trước loài nào tăng, loài nào giảm.',
    see: 'Bỏ một loài thì loài nó ăn tăng lên, loài ăn nó giảm đi. Mỗi bậc chỉ còn khoảng 10% năng lượng của bậc trước.',
    note: 'Cột bên dưới so số lượng với lúc đầu (vạch đứt). Mức tăng giảm chỉ minh họa chiều thay đổi, xét một chuỗi thức ăn đứng riêng; lưới thức ăn thật còn nguồn thay thế.',
  };
}
