import {describe, expect, it} from 'vitest';
import {sketchFigure} from '../utils/sketchFigure';
import {detectSolidSketch, frameStrokes} from '../utils/sketchSolid';

/**
 * Góc vẽ tay HỞ hoặc VẼ QUÁ (thường gặp khi vẽ trên máy tính bảng): khe giữa hai đầu nét ở cùng một góc 6–10% cỡ hình.
 * Trước đây gộp đầu mút chỉ trong 6% → một góc thành hai điểm (G/K, L/M), nét vẽ quá ở góc làm đầu nét kia thành "điểm trên đoạn" (F)
 * và còn chặn luôn bộ nhận dạng khối (điểm trên đoạn bị coi là dấu hiệu hình phẳng).
 */
type Pt = {x: number; y: number};
const P = (x: number, y: number) => ({x, y});
/** nét thẳng qua các điểm (đường gấp khúc), 16 điểm mỗi cạnh */
const line = (...ps: Pt[]) => {
  const pts: Pt[] = [];
  for (let k = 1; k < ps.length; k++) for (let i = k === 1 ? 0 : 1; i <= 16; i++) pts.push(P(ps[k - 1].x + ((ps[k].x - ps[k - 1].x) * i) / 16, ps[k - 1].y + ((ps[k].y - ps[k - 1].y) * i) / 16));
  return {points: pts};
};
const figure = (ink: {points: Pt[]}[]) => sketchFigure(frameStrokes(ink))!;
const names = (f: ReturnType<typeof figure>) => Object.keys(f.scene.pts).sort();
const defKinds = (f: ReturnType<typeof figure>) => Object.values(f.scene.defs ?? {}).map((d) => d.k);

describe('góc vẽ tay hở / vẽ quá: không tách điểm, không thừa điểm', () => {
  // ảnh lỗi thật: mặt trước ABCD, ba cạnh bên sang trái và hai cạnh của mặt sau; khe ở ba góc bên trái 6,5–8% cỡ hình
  const [A, B, C, D] = [P(580, 90), P(490, 320), P(520, 497), P(622, 402)];
  const prism = [
    line(A, B, C, D, A),
    line(A, P(140, 96)), // vẽ quá góc trên-trái 45 px
    line(P(185, 96), P(100, 283)), // bắt đầu ngay trên nét ngang (giữa nét), dừng ngắn trước góc giữa
    line(B, P(115, 340)),
    line(P(115, 340), P(126, 482)), // dừng ngắn trước góc dưới
    line(C, P(170, 522)),
  ];

  it('lăng trụ vẽ không nét khuất: mỗi góc một điểm (7 điểm), không có "điểm trên đoạn" → để bộ nhận dạng khối dựng hình hộp', () => {
    const f = figure(prism);
    expect(names(f)).toHaveLength(7);
    expect(defKinds(f)).not.toContain('seg');
    expect(f.planar).toBe(false);
    expect(detectSolidSketch(frameStrokes(prism))?.kind).toBe('box');
  });

  it('tam giác vẽ ẩu: góc hở 8%, một góc vẽ quá, đường cao → đúng 4 điểm (3 đỉnh + chân đường cao, tên D theo quy ước)', () => {
    const [a, b, c] = [P(300, 100), P(120, 420), P(560, 420)];
    const h = P(300, 420);
    const f = figure([
      line(P(300, 100), P(128, 380)), // AB dừng ngắn trước B (khe ~40 px)
      line(P(95, 420), P(560, 420)), // BC vẽ quá qua B ~25 px
      line(P(565, 412), P(330, 128)), // CA dừng ngắn trước A (khe ~40 px)
      line(a, h),
      line(b, b), // chấm vô tình (bị bỏ)
      line(c, c),
    ]);
    expect(names(f)).toEqual(['A', 'B', 'C', 'D']);
    expect(f.scene.defs?.D?.k).toBe('foot');
  });

  it('chân đường cao sát đỉnh (nằm giữa cạnh) không bị kéo vào đỉnh', () => {
    const [a, b, c] = [P(480, 100), P(100, 420), P(560, 420)];
    const h = P(480, 420); // cách C 80 px (~12% cạnh BC), vẫn nằm giữa BC
    const f = figure([line(a, b), line(b, c), line(c, a), line(a, h)]);
    expect(names(f)).toEqual(['A', 'B', 'C', 'D']);
    expect(f.scene.defs?.D?.k).toBe('foot');
  });

  it('một cạnh vẽ bằng hai nét có khe ~8%: vẫn là một cạnh, không thêm điểm giữa', () => {
    const [a, b, c] = [P(320, 100), P(100, 420), P(560, 420)];
    const f = figure([line(a, b), line(b, P(300, 420)), line(P(345, 420), c), line(c, a)]);
    expect(names(f)).toEqual(['A', 'B', 'C']);
  });
});
