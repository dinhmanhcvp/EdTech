import type {SimSpec, Values} from './types';

/**
 * Hai bài thực hành quang học theo KHTN 9 (GDPT 2018), chương Ánh sáng:
 * - Khúc xạ ánh sáng + phản xạ toàn phần (khối bán trụ trên bảng chia độ, đo i và r, tìm góc giới hạn);
 * - Thực hành đo tiêu cự của thấu kính hội tụ (vật sáng – thấu kính – màn trên giá quang học, f = d·d′/(d + d′)).
 * Logic thuần; cảnh 3D ở `engines/families/HandsSimsOptics3D.ts`.
 */
const RAD = Math.PI / 180;

/** Góc khúc xạ (độ) khi tia đi từ môi trường chiết suất n1 sang n2 với góc tới i (độ); null = phản xạ toàn phần. */
export function refractAngle(i: number, n1: number, n2: number): number | null {
  const s = (n1 * Math.sin(i * RAD)) / n2;
  return s > 1 ? null : Math.asin(s) / RAD;
}
/** Góc giới hạn phản xạ toàn phần (độ) khi tia đi từ môi trường chiết suất n ra không khí: sin i_gh = 1/n. */
export const criticalAngle = (n: number): number => Math.asin(1 / n) / RAD;
/** Phần ánh sáng bị phản xạ ở mặt phân cách (công thức Fresnel, trung bình hai phân cực); 1 khi phản xạ toàn phần. */
export function reflectance(i: number, n1: number, n2: number): number {
  const r = refractAngle(i, n1, n2);
  if (r === null) return 1;
  const ci = Math.cos(i * RAD);
  const ct = Math.cos(r * RAD);
  const rs = ((n1 * ci - n2 * ct) / (n1 * ci + n2 * ct)) ** 2;
  const rp = ((n1 * ct - n2 * ci) / (n1 * ct + n2 * ci)) ** 2;
  return (rs + rp) / 2;
}
/** Tên môi trường của khối bán trụ theo chiết suất (khay "Khối bán trụ"). */
export const MEDIA: [number, string][] = [
  [1.33, 'nước'],
  [1.5, 'thủy tinh'],
  [2.42, 'kim cương'],
];
export const mediumName = (n: number): string => MEDIA.reduce((b, m) => (Math.abs(m[0] - n) < Math.abs(b[0] - n) ? m : b))[1];
const deg = (x: number, d = 1) => `${x.toLocaleString('vi-VN', {maximumFractionDigits: d, minimumFractionDigits: d})}°`;
const num = (x: number, d = 2) => x.toLocaleString('vi-VN', {maximumFractionDigits: d, minimumFractionDigits: d});

/** bài thực hành tìm góc giới hạn: đạt khi tia khúc xạ vừa biến mất (i ∈ [i_gh; i_gh + TIR_TOL]) */
export const TIR_TOL = 1.5;
export const REFRACTION: SimSpec = {
  id: 'refraction',
  name: 'Khúc xạ ánh sáng và phản xạ toàn phần',
  task: 'KHTN 9 · Khúc xạ ánh sáng, Phản xạ toàn phần. Chiếu tia laser từ không khí vào mặt phẳng của khối bán trụ, đổi góc tới i, đọc góc khúc xạ r trên bảng chia độ: tỉ số sin i / sin r có đổi không? Sau đó quay laser sang phía khối (tia đi từ khối ra không khí), tăng dần góc tới tới khi tia khúc xạ vừa biến mất (lệch không quá 1,5°): đó là góc giới hạn i_gh.',
  params: [
    {id: 'n', label: 'Khối bán trụ', unit: '', min: 1.3, max: 2.5, init: 1.5, digits: 2},
    {id: 'dir', label: 'Chiều tia laser', unit: '', min: 0, max: 1, init: 0, digits: 0},
    {id: 'i', label: 'Góc tới i', unit: '°', min: 0, max: 85, init: 30, digits: 1, short: 'i'},
  ],
  solution: {n: 1.5, dir: 1, i: criticalAngle(1.5) + 0.5},
  evaluate: (v: Values) => {
    const name = mediumName(v.n);
    const out = v.dir >= 0.5;
    const n1 = out ? v.n : 1;
    const n2 = out ? 1 : v.n;
    const r = refractAngle(v.i, n1, n2);
    const R = reflectance(v.i, n1, n2);
    const reflLine = `Tia phản xạ mang ${Math.round(R * 100)} % ánh sáng; góc phản xạ = góc tới = ${deg(v.i)}`;
    if (!out) {
      const ratio = v.i > 0.5 && r ? Math.sin(v.i * RAD) / Math.sin(r * RAD) : NaN;
      return {
        ok: false,
        head: `Không khí → ${name}: i = ${deg(v.i)}, r = ${deg(r ?? 0)}`,
        lines: [Number.isFinite(ratio) ? `sin i / sin r = ${num(ratio)}: không đổi khi đổi góc tới, chính là chiết suất n của ${name}` : 'Tia tới vuông góc mặt phân cách (i = 0) thì đi thẳng, không gãy', 'Tia khúc xạ gãy lại gần pháp tuyến (r < i). Bước tiếp: chọn chiều tia "khối → không khí"', reflLine],
      };
    }
    const ic = criticalAngle(v.n);
    if (r !== null)
      return {
        ok: false,
        head: `${name[0].toUpperCase()}${name.slice(1)} → không khí: i = ${deg(v.i)}, r = ${deg(r)}`,
        lines: ['Tia ló gãy xa pháp tuyến (r > i). Tăng góc tới: r tiến dần tới 90°, tia ló mờ dần', reflLine],
      };
    if (v.i - ic <= TIR_TOL)
      return {
        ok: true,
        head: `Đạt: tia khúc xạ vừa biến mất ở i ≈ ${deg(v.i)}: góc giới hạn của ${name}`,
        lines: [`sin i_gh = 1/n → i_gh = ${deg(ic)} với n = ${num(v.n)}`, 'Mọi góc tới lớn hơn i_gh: toàn bộ ánh sáng phản xạ lại trong khối (phản xạ toàn phần), như trong sợi quang'],
      };
    return {
      ok: false,
      head: 'Phản xạ toàn phần: không còn tia ló ra không khí',
      lines: ['Giảm góc tới từ từ để tìm đúng góc tia khúc xạ vừa biến mất', 'Điều kiện: ánh sáng đi từ môi trường chiết quang hơn sang kém chiết quang hơn, và i ≥ i_gh'],
    };
  },
};

/** Ảnh qua thấu kính mỏng (cm): d′ > 0 ảnh thật sau thấu kính, d′ < 0 ảnh ảo; k = −d′/d (âm = ngược chiều). */
export function lensImage(f: number, d: number): {dp: number; k: number} {
  if (Math.abs(d - f) < 1e-9) return {dp: Infinity, k: -Infinity};
  const dp = (d * f) / (d - f);
  return {dp, k: -dp / d};
}
/** đường kính thấu kính (cm): vệt sáng trên màn khi màn lệch khỏi chỗ ảnh có đường kính D·|L − d′|/d′ */
export const LENS_D = 4;
/** màn được coi là hứng ảnh rõ nét khi lệch chỗ ảnh không quá chừng này (cm): độ sâu ảnh rõ của mắt khi nhìn màn */
export const SHARP_TOL = 1;
export const blurMm = (f: number, d: number, L: number): number => {
  const {dp} = lensImage(f, d);
  return dp > 0 && Number.isFinite(dp) ? (10 * LENS_D * Math.abs(L - dp)) / dp : Infinity;
};
/** Thấu kính trên khay (cm): ba thấu kính rìa mỏng (hội tụ) chưa biết tiêu cự, một thấu kính rìa dày (phân kì). */
export const LENSES: [number, string][] = [
  [10, 'A'],
  [15, 'B'],
  [20, 'C'],
  [-15, 'D'],
];
export const lensName = (f: number): string => LENSES.reduce((b, m) => (Math.abs(m[0] - f) < Math.abs(b[0] - f) ? m : b))[1];

export const LENS_FOCAL: SimSpec = {
  id: 'lens-focal',
  name: 'Đo tiêu cự của thấu kính hội tụ',
  task: 'KHTN 9 · Thấu kính, Thực hành đo tiêu cự của thấu kính hội tụ. Đặt vật sáng AB, thấu kính và màn chắn trên giá quang học. Chọn thấu kính, đặt vật cách thấu kính một khoảng d, rồi dịch màn tới khi hứng được ảnh rõ nét (lệch không quá 1 cm). Đo d và khoảng cách màn d′ để tính f = d·d′/(d + d′). Thử thêm: thấu kính rìa dày, và vật đặt trong khoảng tiêu cự.',
  params: [
    {id: 'f', label: 'Thấu kính', unit: 'cm', min: -15, max: 20, init: 15, digits: 0},
    {id: 'd', label: 'Khoảng cách vật – thấu kính d', unit: 'cm', min: 5, max: 60, init: 12, digits: 1, short: 'd'},
    {id: 'L', label: 'Khoảng cách thấu kính – màn d′', unit: 'cm', min: 5, max: 80, init: 50, digits: 1, short: 'd′'},
  ],
  solution: {f: 15, d: 30, L: 30},
  evaluate: (v: Values) => {
    const name = `thấu kính ${lensName(v.f)}`;
    const {dp, k} = lensImage(v.f, v.d);
    if (v.f < 0)
      return {
        ok: false,
        head: 'Dịch màn đến đâu cũng không hứng được ảnh, chỉ có vệt sáng loe rộng',
        lines: [`${name[0].toUpperCase()}${name.slice(1)} có rìa dày hơn phần giữa: thấu kính phân kì`, `Nhìn qua thấu kính thấy ảnh ảo, cùng chiều, nhỏ hơn vật (cao ${num(Math.abs(k))} lần vật), nằm cùng phía với vật`],
      };
    if (v.d <= v.f + 1e-9)
      return {
        ok: false,
        head: 'Vật nằm trong khoảng tiêu cự: không hứng được ảnh trên màn',
        lines: ['Chùm tia ló loe ra. Nhìn qua thấu kính thấy ảnh ảo, cùng chiều, lớn hơn vật (như kính lúp)', 'Dịch vật ra xa thấu kính hơn rồi tìm lại ảnh'],
      };
    if (Math.abs(v.L - dp) <= SHARP_TOL) {
      const fm = (v.d * v.L) / (v.d + v.L);
      return {
        ok: true,
        head: `Đạt: ảnh thật, ngược chiều, rõ nét → f = d·d′/(d + d′) = ${num(fm, 1)} cm`,
        lines: [`d = ${num(v.d, 1)} cm, d′ = ${num(v.L, 1)} cm; ảnh ${Math.abs(k) > 1.05 ? 'lớn hơn' : Math.abs(k) < 0.95 ? 'nhỏ hơn' : 'cao bằng'} vật (${num(Math.abs(k))} lần)`, 'Khi d = d′ thì ảnh cao bằng vật và f = d/2. Đo ở vài vị trí khác rồi lấy trung bình f'],
      };
    }
    return {
      ok: false,
      head: `Ảnh trên màn còn nhòe: vệt sáng rộng khoảng ${Math.round(blurMm(v.f, v.d, v.L))} mm`,
      lines: [`${name[0].toUpperCase()}${name.slice(1)}, vật cách thấu kính ${num(v.d, 1)} cm`, 'Dịch màn ra xa hoặc lại gần thấu kính: vệt sáng thu nhỏ dần, ảnh nét nhất khi vệt nhỏ nhất'],
    };
  },
};

export const OPTICS: SimSpec[] = [REFRACTION, LENS_FOCAL];
/** hai bài này là bài thực hành trong SGK (nhóm "Thực hành theo sách giáo khoa" của phòng), dù dựng bằng khung mô phỏng tay */
export const SGK_SIMS = new Set(OPTICS.map((s) => s.id));
