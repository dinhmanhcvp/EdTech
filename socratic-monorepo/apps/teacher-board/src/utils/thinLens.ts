/**
 * Thấu kính mỏng (logic thuần, dùng cho mô phỏng "Quang học thấu kính" trên bảng): ảnh, tính chất ảnh theo vùng đặt vật,
 * ba tia đặc biệt và tính chất các điểm đặc biệt O, F, F′, 2F, 2F′ cho cả thấu kính hội tụ và phân kì.
 * Quy ước dấu theo SGK: f > 0 hội tụ, f < 0 phân kì; vật thật d > 0; d′ > 0 ảnh thật (sau thấu kính), d′ < 0 ảnh ảo (cùng phía vật);
 * k = −d′/d (k > 0 cùng chiều, k < 0 ngược chiều).
 */
export type LensKind = 'hoi-tu' | 'phan-ki';

export interface LensImage {
  /** khoảng cách ảnh; Infinity khi vật ở tiêu điểm (chùm ló song song, ảnh ở vô cực) */
  dp: number;
  k: number;
  real: boolean;
  upright: boolean;
  /** 'lớn hơn' | 'nhỏ hơn' | 'bằng' vật */
  size: 'lớn hơn' | 'nhỏ hơn' | 'bằng';
}

const EPS = 1e-9;

/** ảnh của vật thật cách thấu kính d, tiêu cự có dấu f */
export function thinLensImage(f: number, d: number): LensImage {
  if (Math.abs(d - f) < EPS) return {dp: Infinity, k: Infinity, real: false, upright: false, size: 'lớn hơn'};
  const dp = (d * f) / (d - f);
  const k = -dp / d;
  const a = Math.abs(k);
  return {dp, k, real: dp > 0, upright: k > 0, size: Math.abs(a - 1) < 0.02 ? 'bằng' : a > 1 ? 'lớn hơn' : 'nhỏ hơn'};
}

/** vùng đặt vật và câu tính chất ảnh theo SGK (Vật lí 11 / KHTN 9) */
export function lensCase(f: number, d: number): {region: string; image: string; use: string} {
  const F = Math.abs(f);
  if (f < 0)
    return {region: 'mọi vị trí của vật', image: 'Ảnh ảo, cùng chiều, nhỏ hơn vật, nằm trong khoảng tiêu cự (giữa F′ và O, cùng phía vật)', use: 'Kính cận, mắt kính phân kì: chùm sáng loe ra'};
  const r = d / F;
  if (Math.abs(r - 1) < 0.02) return {region: 'd = f (vật ở tiêu điểm F)', image: 'Không có ảnh: chùm tia ló song song (ảnh ở vô cực)', use: 'Đèn chiếu, đèn pha: tạo chùm sáng song song'};
  if (Math.abs(r - 2) < 0.02) return {region: 'd = 2f (vật ở 2F)', image: 'Ảnh thật, ngược chiều, bằng vật, ở 2F′ (d′ = 2f)', use: 'Máy photocopy tỉ lệ 1:1'};
  if (r > 2) return {region: 'd > 2f (vật ngoài 2F)', image: 'Ảnh thật, ngược chiều, nhỏ hơn vật, nằm giữa F′ và 2F′', use: 'Máy ảnh, mắt người'};
  if (r > 1) return {region: 'f < d < 2f (vật giữa F và 2F)', image: 'Ảnh thật, ngược chiều, lớn hơn vật, nằm ngoài 2F′', use: 'Máy chiếu, kính hiển vi (vật kính)'};
  return {region: 'd < f (vật trong khoảng tiêu cự)', image: 'Ảnh ảo, cùng chiều, lớn hơn vật, cùng phía vật', use: 'Kính lúp'};
}

/** tính chất của các điểm đặc biệt và ba tia đặc biệt, theo loại thấu kính (câu ngắn để hiện trên hình) */
export function specialPoints(kind: LensKind): {id: 'O' | 'F' | "F'" | '2F' | "2F'"; text: string}[] {
  const hoiTu = kind === 'hoi-tu';
  return [
    {id: 'O', text: 'Quang tâm O: tia tới qua O truyền thẳng, không đổi hướng'},
    {id: 'F', text: hoiTu ? 'Tiêu điểm vật F: tia tới qua F → tia ló song song trục chính' : 'Tiêu điểm vật F (bên kia): tia tới hướng tới F → tia ló song song trục chính'},
    {id: "F'", text: hoiTu ? 'Tiêu điểm ảnh F′ (thật): tia tới song song trục chính → tia ló đi qua F′' : 'Tiêu điểm ảnh F′ (ảo, cùng phía vật): tia tới song song trục chính → tia ló có đường kéo dài đi qua F′'},
    {id: '2F', text: hoiTu ? '2F: vật đặt ở 2F cho ảnh thật bằng vật ở 2F′' : '2F: phân kì thì vật ở đâu ảnh cũng ảo, nhỏ hơn vật'},
    {id: "2F'", text: hoiTu ? "2F′: ảnh thật bằng vật khi d = d′ = 2f" : '2F′: ranh giới đối xứng; ảnh ảo luôn nằm giữa F′ và O'},
  ];
}

/** ba tia đặc biệt từ đỉnh vật B (x = −d, y = h) qua thấu kính ở x = 0; trả các đoạn tia ló [x1, y1, x2, y2] và đường kéo dài ảo (nét đứt) */
export function principalRays(f: number, d: number, h: number, xEnd: number): {name: string; inc: [number, number, number, number]; out: [number, number, number, number]; back: [number, number, number, number] | null}[] {
  const xo = -d;
  const rays: {name: string; inc: [number, number, number, number]; out: [number, number, number, number]; back: [number, number, number, number] | null}[] = [];
  // 1. song song trục chính → (kéo dài) qua F′ (x = f)
  {
    const slope = -h / f; // đi từ (0, h) qua (f, 0)
    const out: [number, number, number, number] = [0, h, xEnd, h + slope * xEnd];
    rays.push({name: 'song song trục chính', inc: [xo, h, 0, h], out, back: f < 0 ? [0, h, f, 0] : null});
  }
  // 2. qua quang tâm O → truyền thẳng
  {
    const slope = -h / d;
    rays.push({name: 'qua quang tâm', inc: [xo, h, 0, 0], out: [0, 0, xEnd, slope * xEnd], back: null});
  }
  // 3. hướng qua F (x = −f) → ló song song trục chính; với phân kì F ở bên kia (x = −f > 0)
  if (Math.abs(d - f) > EPS) {
    const yl = h * (f / (f - d)); // giao điểm với thấu kính của đường B → F
    rays.push({name: 'qua tiêu điểm vật', inc: [xo, h, 0, yl], out: [0, yl, xEnd, yl], back: null});
  }
  // ảnh ảo: đường kéo dài (nét đứt) của mọi tia ló về phía vật, gặp nhau ở đỉnh ảnh B′; tia song song của thấu kính phân kì kéo tới F′ (đi qua B′)
  const img = thinLensImage(f, d);
  if (!img.real && Number.isFinite(img.dp))
    for (const r of rays) if (!r.back) r.back = [r.out[0], r.out[1], img.dp, img.k * h];
  return rays;
}
