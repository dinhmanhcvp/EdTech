import {describe, expect, it} from 'vitest';
import {lensCase, principalRays, specialPoints, thinLensImage} from '../utils/thinLens';
import {matchLegacyTemplate} from '../utils/legacyTemplates';
import {matchInstantStemBlueprint} from '../components/canvas/SmartboardCanvas';

const loai = (t: string) => (matchInstantStemBlueprint(t) ?? matchLegacyTemplate(t))?.parameters.find((p) => p.key === 'loai')?.defaultValue;

describe('G thấu kính phân kì + tính chất điểm đặc biệt', () => {
  it('viết thấu kính phân kì / công thức phân kì → mô phỏng thấu kính, loại phân kì', () => {
    for (const t of ['thấu kính phân kì', 'thau kinh phan ki f = 20', 'thấu kính phân kỳ', 'thấu kính f = -20 d = 30', '-1/f = 1/d - 1/d\'', 'kính cận'])
      expect([t, loai(t)]).toEqual([t, -1]);
    for (const t of ['thấu kính hội tụ', '1/f = 1/d + 1/d\'', 'thau kinh hoi tu f = 100']) expect([t, loai(t)]).toEqual([t, 1]);
    expect(matchInstantStemBlueprint('thấu kính phân kì')?.templateId).toBe('PHYS_OPTICS_LENS');
  });

  it('ảnh và tính chất theo vùng đặt vật (SGK)', () => {
    expect(lensCase(10, 30).image).toMatch(/thật, ngược chiều, nhỏ hơn/);
    expect(lensCase(10, 20).image).toMatch(/bằng vật/);
    expect(lensCase(10, 15).image).toMatch(/thật, ngược chiều, lớn hơn/);
    expect(lensCase(10, 10).image).toMatch(/song song/);
    expect(lensCase(10, 5).image).toMatch(/ảo, cùng chiều, lớn hơn/);
    expect(lensCase(-10, 5).image).toMatch(/ảo, cùng chiều, nhỏ hơn/);
    // phân kì: mọi d cho ảnh ảo, nhỏ hơn, nằm giữa F′ (x = f < 0) và O
    for (const d of [3, 10, 25, 80]) {
      const im = thinLensImage(-10, d);
      expect(im.real).toBe(false);
      expect(im.upright).toBe(true);
      expect(im.size).toBe('nhỏ hơn');
      expect(im.dp).toBeLessThan(0);
      expect(im.dp).toBeGreaterThan(-10);
    }
    expect(thinLensImage(10, 30)).toMatchObject({real: true, upright: false, size: 'nhỏ hơn'});
    expect(thinLensImage(10, 30).dp).toBeCloseTo(15);
  });

  it('ba tia đặc biệt gặp nhau ở đỉnh ảnh (thật: tia ló; ảo: đường kéo dài)', () => {
    for (const [f, d] of [[100, 250], [100, 60], [-100, 150], [-80, 40]]) {
      const im = thinLensImage(f, d);
      const B = [im.dp, im.k * 50];
      for (const r of principalRays(f, d, 50, 600)) {
        const seg = im.real ? r.out : r.back!;
        const [x1, y1, x2, y2] = seg;
        // điểm B′ nằm trên đường thẳng của đoạn
        const cross = (x2 - x1) * (B[1] - y1) - (y2 - y1) * (B[0] - x1);
        expect(Math.abs(cross) / Math.hypot(x2 - x1, y2 - y1)).toBeLessThan(1e-6);
      }
    }
    // phân kì: tia song song có đường kéo dài qua F′ (cùng phía vật)
    const r1 = principalRays(-100, 150, 50, 600)[0];
    expect(r1.back?.slice(2)).toEqual([-100, 0]);
  });

  it('tính chất các điểm đặc biệt đổi theo loại thấu kính', () => {
    const hoi = specialPoints('hoi-tu').map((p) => p.text).join(' ');
    const phan = specialPoints('phan-ki').map((p) => p.text).join(' ');
    expect(hoi).toContain('tia ló đi qua F′');
    expect(phan).toContain('đường kéo dài đi qua F′');
    expect(phan).toContain('ảo');
    expect(specialPoints('hoi-tu').map((p) => p.id)).toEqual(['O', 'F', "F'", '2F', "2F'"]);
  });
});
