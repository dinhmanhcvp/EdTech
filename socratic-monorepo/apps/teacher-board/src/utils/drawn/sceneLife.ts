/** Cảnh Sinh học cho các hình đọc thêm: sơ đồ lai (khung Punnett), sơ đồ tuần hoàn, chuỗi thức ăn. */
import {C, arrow, f1, gripMark, ln, poly, shadeHex, sig4, txt} from '../presets/sceneKit';
import type {P, S, SceneData, Shape} from '../presets/types';
import {ball, rabbit, type XY} from './look';
import type {Fig} from './mech';
import {W, slider} from './sceneMech';

// ------------------------------------------------------------------ sơ đồ tuần hoàn
/** đường đi của máu: tâm thất trái → cơ thể → tâm nhĩ phải → tâm thất phải → phổi → tâm nhĩ trái → tâm thất trái */
const ROUTE: {p: XY; at: string; o2: number; mmHg: string}[] = [
  {p: [352, 272], at: 'tâm thất trái', o2: 98, mmHg: '120/8'}, {p: [362, 196], at: 'động mạch chủ', o2: 98, mmHg: '120/80'}, {p: [470, 172], at: 'động mạch chủ', o2: 98, mmHg: '120/80'}, {p: [544, 230], at: 'động mạch chủ', o2: 98, mmHg: '100/75'}, {p: [544, 356], at: 'động mạch', o2: 98, mmHg: '85/70'},
  {p: [470, 414], at: 'mao mạch các cơ quan', o2: 95, mmHg: '35'}, {p: [320, 420], at: 'mao mạch các cơ quan', o2: 85, mmHg: '25'}, {p: [170, 414], at: 'tĩnh mạch', o2: 75, mmHg: '15'}, {p: [96, 356], at: 'tĩnh mạch chủ', o2: 75, mmHg: '8'}, {p: [96, 236], at: 'tĩnh mạch chủ', o2: 75, mmHg: '4'}, {p: [180, 206], at: 'tĩnh mạch chủ', o2: 75, mmHg: '3'},
  {p: [280, 222], at: 'tâm nhĩ phải', o2: 75, mmHg: '3'}, {p: [290, 272], at: 'tâm thất phải', o2: 75, mmHg: '25/4'}, {p: [300, 190], at: 'động mạch phổi', o2: 75, mmHg: '25/10'}, {p: [214, 146], at: 'động mạch phổi', o2: 75, mmHg: '25/10'}, {p: [206, 88], at: 'mao mạch phổi', o2: 80, mmHg: '12'},
  {p: [320, 62], at: 'mao mạch phổi', o2: 90, mmHg: '10'}, {p: [434, 88], at: 'mao mạch phổi', o2: 98, mmHg: '9'}, {p: [424, 146], at: 'tĩnh mạch phổi', o2: 98, mmHg: '8'}, {p: [360, 220], at: 'tâm nhĩ trái', o2: 98, mmHg: '8'},
];
/** đường cong trơn khép kín qua các điểm, lấy mẫu đều theo độ dài */
const LOOP = (() => {
  const n = ROUTE.length;
  const fine: {p: XY; k: number}[] = [];
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [-1, 0, 1, 2].map((j) => ROUTE[(i + j + n) % n].p);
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
})();
export const bloodAt = (u: number) => {
  const q = LOOP[Math.floor((((u % 1) + 1) % 1) * 400)];
  const i = Math.floor(q.k) % ROUTE.length;
  const [a, b] = [ROUTE[i], ROUTE[(i + 1) % ROUTE.length]];
  const near = q.k - Math.floor(q.k) < 0.5 ? a : b;
  return {p: q.p, o2: a.o2 + (b.o2 - a.o2) * (q.k - Math.floor(q.k)), at: near.at, mmHg: near.mmHg};
};
const RED = '#C9302C';
const BLUE2 = '#3B5FA8';
const hue = (o2: number) => {
  const k = Math.max(0, Math.min(1, (o2 - 75) / 22));
  return '#' + [1, 3, 5].map((i) => Math.round(parseInt(BLUE2.slice(i, i + 2), 16) * (1 - k) + parseInt(RED.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
};
export function circulationScene(_fig: Fig): SceneData {
  const H = 480;
  const uOf = (p: P, t: number) => p.c / 100 + (t * p.hr) / 75 / 24;
  return {
    viewBox: [W, H],
    sliders: [slider('hr', 'Nhịp tim', 'lần/phút', 40, 180, 1, 75), slider('c', 'Chỗ hồng cầu bắt đầu đi', '% vòng', 0, 100, 1, 0)],
    time: {max: 24, loop: true, autoplay: true, label: 'Thời gian', unit: 's'},
    draw: (p, t) => {
      const out: Shape[] = [];
      const beat = Math.max(0, Math.sin((t * p.hr * 2 * Math.PI) / 60));
      const breath = 1 + 0.025 * Math.sin(t * 1.5);
      // phổi: hai lá, phế quản
      out.push({t: 'path', d: 'M320 14 V46 M320 46 Q300 58 272 66 M320 46 Q340 58 368 66', stroke: '#C9A08C', w: 9}, {t: 'path', d: 'M320 14 V46', stroke: '#F0D9CC', w: 3, dash: '3 5'});
      for (const d of [-1, 1]) {
        const X = (v: number) => 320 + d * v * breath;
        out.push({t: 'path', d: `M${X(26)} 44 C${X(60)} 6 ${X(140)} 26 ${X(158)} 92 C${X(166)} 132 ${X(130)} 146 ${X(94)} 132 C${X(52)} 122 ${X(30)} 104 ${X(26)} 44 Z`, fill: '#E8A29A', grad: ['#F6CFC8', '#E39A92', '#C9746C'], stroke: '#A85850', w: 1.6, o: 0.95});
        for (let i = 0; i < 4; i++) out.push({t: 'path', d: `M${X(48)} ${66 + i * 4} Q${X(82 + i * 8)} ${52 + i * 22} ${X(108 + (i % 2) * 22)} ${50 + i * 22}`, stroke: '#B8655C', w: 1.4, o: 0.6});
      }
      // các cơ quan: khối mô có lưới mao mạch
      out.push({t: 'rect', x: 150, y: 372, w: 340, h: 92, rx: 34, fill: '#EFC9A8', grad: ['#F8E0CB', '#E5B58E'], stroke: '#B98358', sw: 1.6});
      for (let i = 0; i < 9; i++) {
        const o = 95 - (i * 20) / 8;
        const x = 470 - i * 37;
        out.push({t: 'path', d: `M${x} 414 q-18 ${i % 2 ? 34 : -34} -37 0 M${x} 414 q-18 ${i % 2 ? -18 : 18} -37 0`, stroke: hue(o), w: 2.4, o: 0.8});
      }
      // mạch máu: ống có thành, màu theo lượng oxygen
      for (let i = 0; i < 400; i += 8) {
        const seg = LOOP.slice(i, i + 9).map((q) => q.p);
        out.push(poly(seg, {stroke: shadeHex(hue(bloodAt(i / 400).o2), -0.35), w: 15, close: false}));
      }
      for (let i = 0; i < 400; i += 8) out.push(poly(LOOP.slice(i, i + 9).map((q) => q.p), {stroke: shadeHex(hue(bloodAt(i / 400).o2), 0.3), w: 10.5, close: false}));
      // tim bốn ngăn
      const k = 1 - 0.045 * beat;
      const hx = (v: number) => 320 + v * k;
      const hy = (v: number) => 248 + v * k;
      out.push({t: 'path', d: `M${hx(0)} ${hy(-52)} C${hx(30)} ${hy(-82)} ${hx(84)} ${hy(-66)} ${hx(80)} ${hy(-16)} C${hx(76)} ${hy(34)} ${hx(36)} ${hy(66)} ${hx(6)} ${hy(80)} C${hx(-32)} ${hy(62)} ${hx(-76)} ${hy(30)} ${hx(-78)} ${hy(-16)} C${hx(-82)} ${hy(-66)} ${hx(-30)} ${hy(-82)} ${hx(0)} ${hy(-52)} Z`, fill: '#B8453E', grad: ['#D9766C', '#B8453E', '#7E241F'], stroke: '#5E1814', w: 2});
      const room = (d: string, c: string): Shape => ({t: 'path', d, fill: c, grad: [shadeHex(c, 0.3), shadeHex(c, -0.2)], stroke: '#5E1814', w: 1.2});
      out.push(
        room(`M${hx(-10)} ${hy(-42)} C${hx(-40)} ${hy(-62)} ${hx(-68)} ${hy(-46)} ${hx(-64)} ${hy(-12)} L${hx(-10)} ${hy(-10)} Z`, BLUE2), room(`M${hx(10)} ${hy(-42)} C${hx(40)} ${hy(-62)} ${hx(68)} ${hy(-46)} ${hx(64)} ${hy(-12)} L${hx(10)} ${hy(-10)} Z`, RED),
        room(`M${hx(-10)} ${hy(-4)} L${hx(-62)} ${hy(-4)} C${hx(-56)} ${hy(26)} ${hx(-32)} ${hy(46)} ${hx(-8)} ${hy(58)} Z`, BLUE2), room(`M${hx(14)} ${hy(-4)} L${hx(56)} ${hy(-4)} C${hx(50)} ${hy(24)} ${hx(32)} ${hy(42)} ${hx(12)} ${hy(56)} Z`, RED),
      );
      // van hai lá, ba lá: mở lúc giãn, đóng lúc co
      for (const d of [-1, 1]) out.push(ln(hx(d * 18), hy(-7), hx(d * (32 - 4 * beat)), hy(-7 + 11 * (1 - beat)), {stroke: '#F6E7C8', w: 3}), ln(hx(d * 54), hy(-7), hx(d * (40 + 4 * beat)), hy(-7 + 11 * (1 - beat)), {stroke: '#F6E7C8', w: 3}));
      for (const [x, y, s] of [[-38, -26, 'NP'], [38, -26, 'NT'], [-34, 20, 'TP'], [34, 20, 'TT']] as const) out.push(txt(hx(x), hy(y) + 5, s, {size: 14, bold: true, fill: '#FFFFFF'}));
      // hồng cầu trôi theo dòng
      for (let i = 0; i < 26; i++) {
        const q = bloodAt(uOf(p, t) + (i + 0.5) / 26);
        out.push({t: 'circle', cx: q.p[0], cy: q.p[1], r: 4.4, fill: shadeHex(hue(q.o2), -0.12), stroke: '#FFFFFF', w: 0.8, o: 0.95});
      }
      const me = bloodAt(uOf(p, t));
      out.push({t: 'circle', cx: me.p[0], cy: me.p[1], r: 17, stroke: '#F59E0B', w: 2.4}, ...ball(me.p[0], me.p[1], 12, hue(me.o2)), {t: 'circle', cx: me.p[0], cy: me.p[1], r: 4.6, fill: shadeHex(hue(me.o2), -0.35), o: 0.7});
      out.push(txt(576, 120, 'Vòng nhỏ', {size: 15, bold: true}), txt(576, 138, '(tim, phổi)', {size: 12, fill: C.grey}), txt(588, 296, 'Vòng', {size: 15, bold: true}), txt(588, 314, 'lớn', {size: 15, bold: true}), txt(320, 456, 'Các cơ quan', {size: 14, bold: true, fill: '#6E4526'}));
      out.push({t: 'rect', x: 12, y: 12, w: 146, h: 66, rx: 10, fill: '#FBF9F4', stroke: C.light, sw: 1, o: 0.96}, txt(22, 32, 'Hồng cầu đang ở', {size: 12, fill: C.grey, anchor: 'start'}), txt(22, 50, me.at, {size: 14, bold: true, anchor: 'start'}), txt(22, 69, `Oxygen ${f1(me.o2, 0)}%`, {size: 14, bold: true, anchor: 'start', fill: hue(me.o2)}), gripMark(me.p[0], me.p[1]));
      return out;
    },
    readouts: [
      {label: 'Hồng cầu đang ở', value: (p, t) => bloodAt(uOf(p, t)).at},
      {label: 'Hemoglobin gắn oxygen', value: (p, t) => `${f1(bloodAt(uOf(p, t)).o2, 0)}%`},
      {label: 'Huyết áp ở đó', value: (p, t) => `khoảng ${bloodAt(uOf(p, t)).mmHg} mmHg`},
      {label: 'Lượng máu tim bơm', value: (p) => `${f1(p.hr * 0.07)} lít/phút (70 mL mỗi nhịp)`},
    ],
    grip: {key: 'c', name: 'hồng cầu', release: 'play'},
    tryIt: 'Cầm hồng cầu dẫn đi hết hai vòng tuần hoàn, xem chỗ nào máu đổi màu.',
    see: 'Máu nhận oxygen ở mao mạch phổi, nhả oxygen ở mao mạch các cơ quan. Mỗi hồng cầu qua tim hai lần trong một vòng.',
    note: 'NP, NT: tâm nhĩ phải, trái. TP, TT: tâm thất phải, trái. Nhìn từ phía trước nên bên phải của người ở bên trái hình. Màu xanh chỉ để phân biệt, máu ít oxygen thật ra đỏ thẫm. Tốc độ vẽ chậm hơn thật ở mạch lớn.',
  };
}

// ------------------------------------------------------------------ chuỗi thức ăn
type Art = 'plant' | 'insect' | 'rabbit' | 'frog' | 'snake' | 'eagle' | 'mouse' | 'fish' | 'cat' | 'goat' | 'shrimp' | 'bird' | 'worm' | 'human';
const KNOWN: [RegExp, Art][] = [
  [/người|con người/i, 'human'], [/chim|gà|vịt|cò|ga\b/i, 'bird'], [/sâu|giun|sau\b/i, 'worm'], [/nai|hươu|dê|bò(?! sát)|cừu|trâu|ngựa/i, 'goat'], [/tôm|cua|giáp xác/i, 'shrimp'],
  [/cỏ|lúa|cây|ngô|rau|tảo|lá|thực vật|co\b|lua/i, 'plant'], [/châu chấu|cào cào|bọ|côn trùng|chau chau/i, 'insect'], [/thỏ|tho\b/i, 'rabbit'], [/ếch|nhái|cóc|ech/i, 'frog'], [/rắn|ran\b/i, 'snake'],
  [/đại bàng|diều|cú|dai bang/i, 'eagle'], [/chuột|chuot/i, 'mouse'], [/cá(?!o)|ca\b/i, 'fish'], [/mèo|cáo|hổ|sói|báo|cao\b|ho\b|meo/i, 'cat'],
];
export const artOf = (name: string): Art | null => KNOWN.find(([r]) => r.test(name))?.[1] ?? null;
export const CHAINS: Record<number, string[]> = {3: ['Cỏ', 'Thỏ', 'Cáo'], 4: ['Cỏ', 'Châu chấu', 'Ếch', 'Rắn'], 5: ['Cỏ', 'Châu chấu', 'Ếch', 'Rắn', 'Đại bàng'], 6: ['Cỏ', 'Châu chấu', 'Chuột', 'Ếch', 'Rắn', 'Đại bàng']};
/** hình con vật cao khoảng 60·k, chân ở y */
export function beast(a: Art, x: number, y: number, k: number, t: number): Shape[] {
  const path = (d: (X: (v: number) => number, Y: (v: number) => number) => string, col: string, w = 1.1): Shape => ({t: 'path', d: d((v) => Math.round((x + v * k) * 10) / 10, (v) => Math.round((y + v * k) * 10) / 10), fill: col, grad: [shadeHex(col, 0.35), col, shadeHex(col, -0.25)], stroke: shadeHex(col, -0.5), w});
  const line = (d: (X: (v: number) => number, Y: (v: number) => number) => string, col: string, w: number): Shape => ({t: 'path', d: d((v) => x + v * k, (v) => y + v * k), stroke: col, w});
  const eye = (dx: number, dy: number): Shape[] => [{t: 'circle', cx: x + dx * k, cy: y + dy * k, r: 2.6 * k, fill: '#FFFFFF', o: 1}, {t: 'circle', cx: x + (dx + 0.6) * k, cy: y + dy * k, r: 1.4 * k, fill: '#1D1B16', o: 1}];
  const s = Math.sin(t * 2);
  switch (a) {
    case 'plant': return Array.from({length: 11}, (_, i) => { const d = (i - 5) * 5.4; const h = 34 + ((i * 17) % 22); return line((X, Y) => `M${X(d * 0.5)} ${Y(0)} Q${X(d * 0.6)} ${Y(-h * 0.6)} ${X(d * 1.25 + s * 2)} ${Y(-h)}`, ['#5E9A3C', '#7FB554', '#4C8230'][i % 3], 4 * k); });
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
    case 'cat': return [line((X, Y) => `M${X(-30)} ${Y(-20)} q${-22 * k} ${-6 * k} ${-16 * k} ${(-28 + s * 3) * k}`, '#C9702E', 9 * k), line((X, Y) => `M${X(-22)} ${Y(-14)} V${Y(0)} M${X(12)} ${Y(-14)} V${Y(0)}`, '#A8551C', 6 * k), path((X, Y) => `M${X(-32)} ${Y(-8)} Q${X(-34)} ${Y(-32)} ${X(-6)} ${Y(-30)} L${X(16)} ${Y(-32)} Q${X(24)} ${Y(-10)} ${X(14)} ${Y(-7)} Z`, '#D9813A'), path((X, Y) => `M${X(8)} ${Y(-30)} L${X(9)} ${Y(-52)} L${X(18)} ${Y(-43)} L${X(28)} ${Y(-52)} L${X(31)} ${Y(-34)} L${X(44)} ${Y(-25)} Q${X(24)} ${Y(-14)} ${X(8)} ${Y(-30)} Z`, '#D9813A'), ...eye(26, -33)];
  }
}
/** mất một loài: loài ngay dưới tăng, loài dưới nữa giảm…; mọi loài phía trên mất nguồn thức ăn */
export const cascade = (n: number, cut: number, t: number) => Array.from({length: n}, (_, i) => {
  if (cut < 0) return 1;
  const k = 1 - Math.exp(-t / 2.5);
  if (i >= cut) return i === cut ? Math.max(0, 1 - t * 2) : Math.max(0, 1 - k * 1.02);
  const d = cut - i;
  return 1 + ((d % 2 ? 1.1 : -0.55) * k) / d;
});
export function chainScene(fig: Fig): SceneData {
  const names = fig.names as string[];
  const n = names.length;
  const H = 440;
  const gy = 250;
  const x = (i: number) => 74 + (i * 492) / (n - 1);
  const k = Math.min(1.15, 4.4 / n);
  const said = (p: P, t: number, cut: number) => {
    if (cut < 0) return 'Cầm lưới úp lên một loài để thử bỏ loài đó';
    const v = cascade(n, cut, Math.max(t, 6));
    const up = names.filter((_, i) => v[i] > 1.05);
    const low = names.filter((_, i) => i !== cut && v[i] < 0.95);
    return `Mất ${names[cut].toLowerCase()}: ${[up.length ? `${up.join(', ').toLowerCase()} tăng` : '', low.length ? `${low.join(', ').toLowerCase()} giảm` : ''].filter(Boolean).join('; ')}`;
  };
  return {
    viewBox: [W, H],
    choices: [{key: 'cut', label: 'Thử bỏ một loài', value: '-1', options: [['-1', 'Đủ các loài'], ...names.map((q, i): [string, string] => [String(i), `Không còn ${q.toLowerCase()}`])]}],
    sliders: [slider('e0', 'Năng lượng ở sinh vật sản xuất', 'kcal', 1000, 100000, 1000, 10000), slider('eff', 'Hiệu suất sinh thái', '%', 5, 20, 1, 10)],
    time: {max: 12, autoplay: true, label: 'Thời gian sau khi đổi'},
    draw: (p, t, s) => {
      const cut = Number(s.cut);
      const v = cascade(n, cut, t);
      const out: Shape[] = [
        {t: 'rect', x: 0, y: 0, w: W, h: gy, fill: '#DCEBF5', grad: ['#BFDDF2', '#F3F6EC'], o: 0.9}, {t: 'path', d: `M0 ${gy - 22} Q140 ${gy - 80} 300 ${gy - 34} T${W} ${gy - 46} V${gy} H0 Z`, fill: '#C3D9AC', o: 0.8},
        {t: 'rect', x: 0, y: gy - 14, w: W, h: 48, fill: '#9CC07A', grad: ['#B9D694', '#7FA85E']},
        {t: 'circle', cx: 42, cy: 46, r: 21, fill: '#FFD75E', grad: ['#FFF3B8', '#FFC93C'], gdir: 'r'}, ...Array.from({length: 10}, (_, i) => ln(42 + 27 * Math.cos((i * Math.PI) / 5 + t * 0.2), 46 + 27 * Math.sin((i * Math.PI) / 5 + t * 0.2), 42 + 35 * Math.cos((i * Math.PI) / 5 + t * 0.2), 46 + 35 * Math.sin((i * Math.PI) / 5 + t * 0.2), {stroke: '#F0B429', w: 2.6})),
      ];
      const e = (i: number) => p.e0 * (p.eff / 100) ** i;
      names.forEach((q, i) => {
        const a = artOf(q);
        const dead = v[i] < 0.06;
        // cỡ nhóm theo số lượng: 1 con chính, thêm bạn khi tăng
        const many = dead ? 0 : v[i] > 1.35 ? 3 : 1;
        for (let j = many - 1; j >= 0; j--) {
          const [bx, by, bk] = [x(i) + [0, -26, 27][j] * k, gy + [14, -4, -6][j], k * [1, 0.66, 0.66][j]];
          if (a) out.push(...beast(a, bx, by, bk, t + j * 1.7 + i));
          else out.push(...ball(bx, by - 26 * bk, 22 * bk, '#8E9E6A'));
        }
        out.push(txt(x(i), gy + 56, q, {size: n > 5 ? 13 : 16, bold: true, fill: dead ? C.red : C.ink}), txt(x(i), gy + 74, i === 0 ? 'sinh vật sản xuất' : `tiêu thụ bậc ${i}`, {size: 11, fill: C.grey}));
        // mũi tên dòng năng lượng sang bậc sau, hạt chạy dọc, nhiệt mất đi bay lên
        if (i < n - 1 && v[i] > 0.06 && v[i + 1] > 0.06) {
          const [a0, a1] = [x(i) + 40 * k, x(i + 1) - 42 * k];
          out.push(arrow(a0, gy - 74, a1, gy - 74, C.orange, Math.max(2.4, 10 - i * 2.6)), {t: 'circle', cx: a0 + (a1 - a0) * ((t * 0.7) % 1), cy: gy - 74, r: 5, fill: '#FFD75E', stroke: C.orange, w: 1.2, o: 1}, txt((a0 + a1) / 2, gy - 90, `${sig4(p.eff)}%`, {size: 13, bold: true, fill: '#8A4B0E', halo: true}));
        }
        if (!dead) for (let j = 0; j < 2; j++) {
          const u = (t * 0.5 + j / 2 + i * 0.17) % 1;
          out.push({t: 'path', d: `M${x(i) + (j ? 9 : -9)} ${gy - 82 - u * 34} q5 -7 0 -13 t0 -13`, stroke: '#D9481C', w: 2, o: 0.55 * (1 - u)});
        }
        // cột số lượng so với lúc đầu và năng lượng của bậc
        const h = 44 * Math.min(2.1, v[i]) * 0.48;
        out.push({t: 'rect', x: x(i) - 22, y: 400 - 46, w: 44, h: 46, rx: 4, fill: '#ECE7DA'}, {t: 'rect', x: x(i) - 22, y: 400 - h, w: 44, h, rx: 4, fill: v[i] > 1.05 ? '#5E9A3C' : v[i] < 0.95 ? '#D9481C' : '#8E9E6A'}, ln(x(i) - 27, 400 - 21, x(i) + 27, 400 - 21, {stroke: C.ink, w: 1, dash: '3 3'}), txt(x(i), 417, `${sig4(e(i))} kcal`, {size: 12.5, bold: true}));
      });
      const spot = cut < 0 ? [x(0), 120] : [x(cut), gy - 24];
      out.push({t: 'path', d: `M${spot[0] - 34} ${spot[1] + 34} Q${spot[0] - 34} ${spot[1] - 34} ${spot[0]} ${spot[1] - 34} Q${spot[0] + 34} ${spot[1] - 34} ${spot[0] + 34} ${spot[1] + 34} Z`, fill: '#FFFFFF', stroke: '#6E5640', w: 2.2, o: 0.42}, ...[-20, 0, 20].map((d) => ln(spot[0] + d, spot[1] - 28, spot[0] + d, spot[1] + 34, {stroke: '#6E5640', w: 1, o: 0.6})), ...[-12, 10].map((d) => ln(spot[0] - 32, spot[1] + d, spot[0] + 32, spot[1] + d, {stroke: '#6E5640', w: 1, o: 0.6})));
      out.push(txt(W / 2 + 30, 34, said(p, t, cut), {size: n > 5 ? 14 : 16, bold: true, fill: cut < 0 ? C.ink : '#A8481C', halo: true}));
      return out;
    },
    readouts: [
      {label: 'Năng lượng tới bậc cuối', value: (p) => `${sig4(p.e0 * (p.eff / 100) ** (n - 1))} kcal (${sig4(100 * (p.eff / 100) ** (n - 1))}%)`},
      {label: 'Số bậc dinh dưỡng', value: () => String(n)},
      {label: 'Khi đổi', value: (p, t, s) => said(p, t, Number(s.cut))},
    ],
    grip: {key: 'cut', name: 'lưới', release: 'play', at: (_p, s) => (Number(s.cut) < 0 ? [x(0), 120] : [x(Number(s.cut)), gy - 24])},
    tryIt: 'Úp lưới lên một loài, đoán trước loài nào tăng, loài nào giảm.',
    see: 'Bỏ một loài thì loài nó ăn tăng lên, loài ăn nó giảm đi. Mỗi bậc chỉ còn khoảng 10% năng lượng của bậc trước.',
    note: 'Cột bên dưới so số lượng với lúc đầu (vạch đứt). Mức tăng giảm chỉ minh hoạ chiều thay đổi, xét một chuỗi thức ăn đứng riêng; lưới thức ăn thật còn nguồn thay thế.',
  };
}
