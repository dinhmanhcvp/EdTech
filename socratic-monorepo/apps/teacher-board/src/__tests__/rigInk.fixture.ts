/** Các hệ cơ học ghép vẽ tay: mỗi hình một cách nối khác nhau, kèm điều phải đọc ra. */
import type {Ink} from './circuitInk.fixture';
import {sketchPad} from './drawnInk.fixture';

type Q = ReturnType<typeof sketchPad>;
type V = [number, number];
const ceil = (q: Q, x0: number, x1: number, y: number): Ink[] => [q.line([x0, y], [x1, y]), ...q.hatch(x0, x1, y - 2)];
const wallL = (q: Q, x: number, y0: number, y1: number): Ink[] => [q.line([x, y0], [x, y1]), ...Array.from({length: Math.round((y1 - y0) / 24)}, (_, i) => q.small(x, y0 + 8 + i * 24, -13, 9))];
/** dây vẽ liền một nét, ôm theo vành ròng rọc từ góc a0 tới a1 (độ) */
const over = (q: Q, p: V, c: V, r: number, a0: number, a1: number, e: V): Ink => q.curve(...Array.from({length: 24}, (_, i): V => [p[0] + ((c[0] + r * Math.cos((a0 * Math.PI) / 180) - p[0]) * i) / 24, p[1] + ((c[1] + r * Math.sin((a0 * Math.PI) / 180) - p[1]) * i) / 24]), ...Array.from({length: 17}, (_, i): V => { const t = ((a0 + ((a1 - a0) * i) / 16) * Math.PI) / 180; return [c[0] + r * Math.cos(t), c[1] + r * Math.sin(t)]; }), ...Array.from({length: 24}, (_, i): V => { const s = (i + 1) / 24; const x = c[0] + r * Math.cos((a1 * Math.PI) / 180); const y = c[1] + r * Math.sin((a1 * Math.PI) / 180); return [x + (e[0] - x) * s, y + (e[1] - y) * s]; }));
/** hộp đặt trên dốc: chân ở p, dọc hướng u */
const tilted = (q: Q, x: number, y: number, a: number, w: number, h: number): Ink => {
  const at = (s: number, n: number): V => [x + s * Math.cos(a) + n * Math.sin(a), y + s * Math.sin(a) - n * Math.cos(a)];
  return q.line(at(-w / 2, 2), at(-w / 2, h), at(w / 2, h), at(w / 2, 2), at(-w / 2, 2));
};

/** [vẽ, dấu hiệu phải đọc ra: vật (d = trên dốc, b = trên mặt ngang, t = treo, c = chồng), ròng rọc cố định/động, hệ số dây, số lò xo, số lực] */
export const RIGS: Record<string, [(q: Q) => Ink[], string]> = {
  'dốc, ròng rọc ở đỉnh, vật treo': [(q) => {
    const a = Math.atan2(230, 400);
    const s = (x: number): V => [x, 420 - ((x - 80) * 230) / 400];
    const [bx, by] = s(260);
    return [...q.tri([80, 420], [480, 190], [480, 420]), tilted(q, bx, by, -a, 70, 46), q.ring(500, 166, 24), q.line([bx + 35 * Math.cos(a) - 23 * Math.sin(a), by - 35 * Math.sin(a) - 23 * Math.cos(a)], [488, 145]), q.line([524, 168], [524, 300]), ...q.box(524, 326, 50, 52)];
  }, 'd t | cố định | 1,1 | 0 lò xo'],
  'bàn, hai vật nối dây, ròng rọc mép bàn, vật treo': [(q) => [q.line([80, 260], [440, 260]), q.line([440, 260], [440, 440]), ...q.box(150, 236, 56, 46), ...q.box(300, 234, 60, 50), q.line([178, 236], [270, 236]), q.ring(464, 256, 22), q.line([330, 234], [462, 234]), q.line([486, 256], [486, 350]), ...q.box(486, 376, 52, 50)], 'b b t | cố định | 1,1 1,1 | 0 lò xo'],
  'bàn hai bên, hai ròng rọc, ba vật': [(q) => [...q.box(320, 340, 280, 160), ...q.box(320, 234, 70, 50), q.ring(170, 256, 21), q.ring(470, 256, 21), q.line([285, 235], [172, 235]), q.line([149, 256], [149, 360]), ...q.box(149, 384, 48, 46), q.line([355, 235], [468, 235]), q.line([491, 256], [491, 330]), ...q.box(491, 358, 54, 54)], 'b t t | cố định cố định | 1,1 1,1 | 0 lò xo'],
  'pa lăng: ròng rọc cố định và ròng rọc động': [(q) => [...ceil(q, 150, 420, 70), q.line([330, 70], [330, 130]), q.ring(330, 130, 30), q.ring(270, 300, 30), q.line([240, 70], [240, 300]), q.line([300, 300], [300, 130]), ...q.arrow(360, 130, 360, 330), q.line([270, 300], [270, 370]), ...q.box(270, 400, 74, 60)], 't | cố định động | 2 | 0 lò xo'],
  'vật treo qua ròng rọc động nối vật khác': [(q) => [...ceil(q, 140, 440, 60), q.line([360, 60], [360, 130]), q.ring(360, 130, 30), q.ring(270, 310, 30), q.line([240, 60], [240, 310]), q.line([300, 310], [330, 130].map((v, i) => (i ? v : 300 + 30)) as V), q.line([390, 130], [390, 300]), ...q.box(390, 326, 52, 50), q.line([270, 310], [270, 380]), ...q.box(270, 410, 76, 60)], 't t | cố định động | 1,2 | 0 lò xo'],
  'hai lò xo song song treo một vật': [(q) => [...ceil(q, 180, 440, 80), q.zig(250, 80, 250, 270), q.zig(370, 80, 370, 270), ...q.box(310, 300, 190, 60)], 't | – | – | 2 lò xo'],
  'hai lò xo nối tiếp treo một vật': [(q) => [...ceil(q, 220, 400, 70), q.zig(310, 70, 310, 210), q.zig(310, 212, 310, 350), ...q.box(310, 384, 76, 66)], 't | – | – | 2 lò xo'],
  'vật giữa hai lò xo trên sàn': [(q) => [...wallL(q, 80, 200, 330), ...wallL(q, 560, 200, 330).map((s) => s), q.line([80, 330], [560, 330]), q.zig(80, 290, 270, 290), ...q.box(312, 290, 84, 78), q.zig(354, 290, 560, 290)], 'b | – | – | 2 lò xo'],
  'lò xo, vật trên bàn, ròng rọc, vật treo': [(q) => [...wallL(q, 70, 180, 290), q.line([70, 290], [450, 290]), q.line([450, 290], [450, 450]), q.zig(70, 260, 220, 260), ...q.box(255, 260, 70, 58), q.ring(474, 284, 24), q.line([290, 260], [472, 260]), q.line([498, 284], [498, 370]), ...q.box(498, 396, 52, 50)], 'b t | cố định | 1,1 | 1 lò xo'],
  'vật chồng lên vật, lực kéo vật dưới': [(q) => [q.line([60, 360], [600, 360]), ...q.hatch(60, 600, 374), ...q.box(250, 322, 180, 74), ...q.box(240, 256, 90, 56), ...q.arrow(340, 322, 470, 322)], 'b c | – | – | 0 lò xo 1 lực'],
  'hai vật nối dây, lực kéo xiên': [(q) => [q.line([60, 340], [600, 340]), ...q.hatch(60, 600, 354), ...q.box(150, 310, 80, 58), ...q.box(330, 308, 86, 62), q.line([190, 310], [287, 310]), ...q.arrow(373, 300, 480, 240)], 'b b | – | 1,1 | 0 lò xo 1 lực'],
  'hai dốc chung đỉnh, hai vật': [(q) => {
    const [al, ar] = [Math.atan2(220, 300), Math.atan2(220, 220)];
    const L = (x: number): V => [x, 420 - ((x - 60) * 220) / 300];
    const R = (x: number): V => [x, 200 + ((x - 360) * 220) / 220];
    const [l, r] = [L(190), R(480)];
    return [...q.tri([60, 420], [360, 200], [580, 420]), q.ring(360, 176, 24), tilted(q, l[0], l[1], -al, 64, 44), tilted(q, r[0], r[1], ar, 60, 44), q.line([l[0] + 32 * Math.cos(al) - 22 * Math.sin(al), l[1] - 32 * Math.sin(al) - 22 * Math.cos(al)], [346, 156]), q.line([378, 160], [r[0] - 30 * Math.cos(ar) + 22 * Math.sin(ar), r[1] - 30 * Math.sin(ar) - 22 * Math.cos(ar)])];
  }, 'd d | cố định | 1,1 | 0 lò xo'],
  'ba vật treo nối tiếp dưới trần': [(q) => [...ceil(q, 220, 400, 60), q.line([310, 60], [310, 130]), ...q.box(310, 156, 60, 52), q.line([310, 182], [310, 250]), ...q.box(310, 276, 60, 52), q.line([310, 302], [310, 370]), ...q.box(310, 396, 60, 52)], 't t t | – | 1 1,1 1,1 | 0 lò xo'],
  'dây vẽ liền một nét qua ròng rọc, hai vật': [(q) => [...ceil(q, 200, 400, 60), q.line([300, 60], [300, 140]), q.ring(300, 140, 44), over(q, [256, 300], [300, 140], 44, 180, 360, [344, 230]), ...q.box(256, 328, 60, 56), ...q.box(344, 262, 72, 64), q.line([344, 294], [344, 360]), ...q.box(344, 384, 50, 46)], 't t t | cố định | 1,1 1,1 | 0 lò xo'],
  'ròng rọc treo dưới ròng rọc, ba vật': [(q) => [...ceil(q, 180, 420, 50), q.line([280, 50], [280, 110]), q.ring(280, 110, 40), q.line([240, 110], [240, 300]), ...q.box(240, 328, 60, 56), q.line([320, 110], [320, 230]), q.ring(320, 230, 30), q.line([290, 230], [290, 400]), ...q.box(290, 424, 40, 46), q.line([350, 230], [350, 360]), ...q.box(350, 388, 48, 54)], 't t t | cố định động | 1,1 1,1,2 | 0 lò xo'],
  'lò xo trên dốc giữ vật': [(q) => {
    const a = Math.atan2(240, 420);
    const s = (x: number): V => [x, 420 - ((x - 70) * 240) / 420];
    const [bx, by] = s(250);
    const n: V = [-Math.sin(a) * 24, -Math.cos(a) * 24];
    const [tx, ty] = s(490);
    return [...q.tri([70, 420], [490, 180], [490, 420]), q.line([tx, ty], [tx - 52 * Math.sin(a), ty - 52 * Math.cos(a)]), tilted(q, bx, by, -a, 72, 48), q.zig(bx + 36 * Math.cos(a) + n[0], by - 36 * Math.sin(a) + n[1], tx + n[0], ty + n[1])];
  }, 'd | – | – | 1 lò xo'],
};
