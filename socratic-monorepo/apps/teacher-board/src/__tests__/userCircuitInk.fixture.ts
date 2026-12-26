// Mạch cuộn dây và nguồn thầy vẽ trên khung cảm ứng (24/12/2026), đồ lại từ ảnh chụp bảng: vạch pin có móc ở đầu nét, khe hai vạch rộng,
// dây dưới vẽ lố qua góc. Ảnh có ô lưới 44,8 px ứng với 28 đơn vị bảng.
type P = {x: number; y: number};
const K = 28 / 44.8;
/** đường cong trơn qua các điểm mốc (Catmull–Rom), cách nhau chừng 3 đơn vị như khung gửi về */
const through = (m: [number, number][]): P[] => {
  const at = (i: number) => m[Math.max(0, Math.min(m.length - 1, i))];
  const out: P[] = [];
  for (let i = 0; i < m.length - 1; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const n = Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / 5));
    for (let j = 0; j < n; j++) {
      const t = j / n;
      const f = (k: 0 | 1) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3);
      out.push({x: f(0) * K, y: f(1) * K});
    }
  }
  const e = m[m.length - 1];
  return [...out, {x: e[0] * K, y: e[1] * K}];
};
const LEFT: [number, number][] = [[80, 532], [88, 530], [76, 547], [88, 552], [88, 480], [85, 380], [86, 280], [88, 205], [140, 198], [210, 196], [297, 198]];
const COIL: [number, number][] = [[297, 198], [293, 170], [300, 135], [318, 105], [340, 94], [360, 105], [372, 135], [376, 175], [370, 212], [358, 226], [352, 215], [356, 185], [372, 145], [395, 110], [418, 91], [435, 87], [450, 98], [460, 130], [458, 170], [448, 205], [436, 220], [432, 208], [438, 175], [460, 133], [485, 108], [512, 98], [532, 108], [545, 140], [545, 180], [530, 218], [508, 236], [500, 230], [505, 200], [525, 160], [548, 132], [575, 115], [605, 99], [625, 105], [636, 130], [638, 165], [630, 200], [625, 227]];
const RIGHT: [number, number][] = [[625, 227], [680, 224], [740, 226], [763, 222], [768, 230], [770, 270], [766, 320], [766, 410], [760, 490], [757, 553], [680, 543], [590, 540], [520, 543], [470, 546]];
const BOTTOM: [number, number][] = [[45, 567], [60, 571], [90, 566], [140, 556], [200, 551], [260, 554], [320, 553], [375, 552]];
const PLATE1: [number, number][] = [[384, 446], [378, 443], [374, 480], [368, 520], [365, 560], [368, 600], [370, 628], [374, 632], [380, 604]];
const PLATE2: [number, number][] = [[455, 486], [470, 499], [479, 499], [479, 540], [479, 585], [483, 600], [486, 595]];
const ink = (...m: [number, number][][]) => m.map((q) => ({points: through(q)}));
/** chưa biết chỗ nhấc phấn: vẽ rời từng phần, vẽ một mạch từ trái sang phải, cuộn dây liền dây trái */
export const USER_COIL = {
  'từng phần': ink(LEFT, COIL, RIGHT, BOTTOM, PLATE1, PLATE2),
  'một mạch': ink([...LEFT, ...COIL.slice(1), ...RIGHT.slice(1)], BOTTOM, PLATE1, PLATE2),
  'cuộn liền dây trái': ink([...LEFT, ...COIL.slice(1)], RIGHT, PLATE2, PLATE1, BOTTOM),
  'dây phải hai nét': ink([...LEFT, ...COIL.slice(1), ...RIGHT.slice(1, 5)], RIGHT.slice(4, 10), RIGHT.slice(9), BOTTOM, PLATE1, PLATE2),
};
/**
 * Lần vẽ thứ hai: cả dây trái, cuộn, dây phải và dây dưới bên phải là một nét; dây dưới bên trái liền một nét với vạch dài
 * (đi tới giữa vạch, ngược lên rồi kéo xuống, hất móc). Ảnh gửi về chỉ còn hai nét dưới nên phần cuộn dựng theo cỡ chung:
 * `n` vòng cao `r`·2, khung cao `h`; đơn vị là px ảnh.
 */
export const joinedPlate = (n = 5, r = 85, h = 300, wire = true) => {
  const [x0, x1, y] = [145, 620, 550];
  const top = y - h;
  const [a, b] = [x0 + 60, x1 - 60];
  const coil = Array.from({length: 16 * n + 1}, (_, i): [number, number] => {
    const w = (2 * Math.PI * i) / 16;
    return [a + ((b - a) * i) / (16 * n) + 0.42 * r * Math.sin(w), top - r * (1 - Math.cos(w)) + 4 * Math.sin(i * 1.7)];
  });
  const plate: [number, number][] = [[367, y - 5], [380, y - 28], [390, y - 55], [387, y - 40], [381, y], [380, y + 50], [385, y + 60], [392, y + 45], [405, y + 20]];
  const low: [number, number][] = [[143, y], [148, y + 6], [200, y + 2], [280, y], [355, y + 3]];
  return ink([[x0 + 4, y - 4], [x0, y - h / 2], [x0 + 3, top + 8], [x0 + 12, top], ...coil, [x1 - 8, top + 3], [x1, top + 12], [x1 + 4, y - h / 2], [x1 - 2, y - 6], [x1 - 14, y + 2], [540, y - 3], [434, y + 4]], ...(wire ? [[...low, ...plate]] : [[...low, [378, y + 2] as [number, number]], plate.slice(2)]), [[420, y - 25], [424, y - 27], [428, y], [435, y + 47]]);
};

/** Lần vẽ thứ ba, thầy ghi "đây là cuộn dây": năm vòng xoắn cao thấp khác nhau và pin, không có lõi. Đồ lại từ ảnh, mọi điểm nằm trên nét gốc; chưa biết chỗ nhấc phấn. */
const LOOPS: [number, number][] = [[102, 278], [150, 275], [215, 273], [218, 245], [231, 208], [243, 196], [254, 214], [270, 248], [288, 301], [296, 335], [284, 370], [270, 350], [265, 310], [270, 255], [283, 212], [295, 202], [310, 216], [324, 257], [332, 310], [337, 360], [333, 370], [321, 351], [315, 315], [323, 260], [338, 215], [354, 200], [366, 215], [375, 245], [389, 302], [392, 354], [378, 342], [368, 295], [375, 245], [400, 195], [430, 173], [439, 207], [449, 270], [444, 325], [433, 347], [415, 330], [408, 295], [414, 255], [440, 200], [478, 177], [494, 189], [499, 215], [495, 278], [484, 344], [475, 325], [472, 290], [482, 255], [515, 231], [531, 245], [539, 268], [562, 269]];
const DOWN_L: [number, number][] = [[102, 278], [102, 300], [95, 400], [93, 553]];
const LOW_L: [number, number][] = [[76, 559], [83, 560], [82, 554], [120, 552], [185, 551], [250, 544], [262, 545]];
const DOWN_R: [number, number][] = [[562, 269], [560, 300], [559, 400], [557, 500], [559, 547], [510, 549], [400, 562], [343, 554], [297, 550], [293, 545]];
const LONG: [number, number][] = [[257, 511], [261, 513], [266, 542], [271, 600], [273, 579]];
const SHORT: [number, number][] = [[298, 535], [294, 545], [298, 585], [300, 590]];
const LOOPS_ONLY = LOOPS.slice(2, -2);
const [IN, OUT]: [number, number][][] = [LOOPS.slice(0, 3), LOOPS.slice(-3)];
const flip = (q: [number, number][]) => [...q].reverse();
export const USER_LOOPS = {
  'dây trên liền cuộn': ink(LOOPS, DOWN_L, LOW_L, DOWN_R, LONG, SHORT),
  'một nét từ trái qua phải': ink([...flip(DOWN_L), ...LOOPS.slice(1), ...DOWN_R.slice(1)], LOW_L, LONG, SHORT),
  'cuộn vẽ riêng': ink(LOOPS_ONLY, [...flip(IN), ...DOWN_L.slice(1)], [...OUT, ...DOWN_R.slice(1)], LOW_L, LONG, SHORT),
  'dây trái liền cuộn': ink([...flip(DOWN_L), ...LOOPS.slice(1, -2)], [...OUT, ...DOWN_R.slice(1)], LONG, SHORT, LOW_L),
  'dây phải liền vạch ngắn': ink([...flip(DOWN_L), ...LOOPS.slice(1)], LOW_L, LONG, [...DOWN_R, ...SHORT]),
};
