// D3 — /lab có bài thực hành quang học KHTN 9: khúc xạ + phản xạ toàn phần, đo tiêu cự thấu kính hội tụ
import React from 'react';
import {afterEach, describe, expect, it} from 'vitest';
import {cleanup, fireEvent, render} from '@testing-library/react';
import {LENS_FOCAL, REFRACTION, SGK_SIMS, blurMm, criticalAngle, lensImage, reflectance, refractAngle} from '../utils/lab/hands/sims/optics';
import {LESSON_BY_ID, LESSONS} from '../engines/families/labLessons';
import {HandsLab} from '../engines/families/HandsLab';
import {MANUAL} from '../utils/lab/hands/manual';

afterEach(cleanup);

describe('khúc xạ ánh sáng (định luật Snell) và phản xạ toàn phần', () => {
  it('không khí → thủy tinh: i = 30° cho r ≈ 19,47°; sin i / sin r = n ở mọi góc tới', () => {
    expect(refractAngle(30, 1, 1.5)).toBeCloseTo(19.47, 2);
    for (const i of [10, 20, 40, 60, 80]) {
      const r = refractAngle(i, 1, 1.5)!;
      expect(r).toBeLessThan(i); // gãy lại gần pháp tuyến
      expect(Math.sin((i * Math.PI) / 180) / Math.sin((r * Math.PI) / 180)).toBeCloseTo(1.5, 9);
    }
    expect(refractAngle(0, 1, 1.5)).toBe(0); // vuông góc thì đi thẳng
  });
  it('thủy tinh → không khí: gãy xa pháp tuyến; góc giới hạn thủy tinh 41,8°, nước 48,8°, kim cương 24,4°', () => {
    expect(refractAngle(30, 1.5, 1)).toBeCloseTo(48.59, 2);
    expect(criticalAngle(1.5)).toBeCloseTo(41.81, 2);
    expect(criticalAngle(1.33)).toBeCloseTo(48.75, 2);
    expect(criticalAngle(2.42)).toBeCloseTo(24.41, 2);
    expect(refractAngle(41.5, 1.5, 1)).not.toBeNull();
    expect(refractAngle(42.2, 1.5, 1)).toBeNull();
  });
  it('phản xạ yếu ở góc nhỏ (~4 % cho thủy tinh), tăng dần và bằng 100 % khi phản xạ toàn phần', () => {
    expect(reflectance(0, 1, 1.5)).toBeCloseTo(0.04, 3);
    expect(reflectance(40, 1.5, 1)).toBeGreaterThan(reflectance(20, 1.5, 1));
    expect(reflectance(50, 1.5, 1)).toBe(1);
  });
  it('bài đạt khi tia khúc xạ vừa biến mất; quá xa góc giới hạn hoặc chưa tới thì chưa đạt', () => {
    const ic = criticalAngle(1.5);
    expect(REFRACTION.evaluate({n: 1.5, dir: 1, i: ic + 0.3}).ok).toBe(true);
    expect(REFRACTION.evaluate({n: 1.5, dir: 1, i: ic - 0.5}).ok).toBe(false);
    expect(REFRACTION.evaluate({n: 1.5, dir: 1, i: ic + 5}).head).toMatch(/Phản xạ toàn phần/);
    expect(REFRACTION.evaluate({n: 1.5, dir: 0, i: 80}).ok).toBe(false); // không khí → khối không bao giờ phản xạ toàn phần
    expect(REFRACTION.evaluate({n: 1.5, dir: 0, i: 30}).lines[0]).toMatch(/sin i \/ sin r = 1,50/);
  });
});

describe('thấu kính: 1/f = 1/d + 1/d′', () => {
  it('f = 15 cm: d = 30 → d′ = 30 (ảnh bằng vật); d = 20 → 60 (×3); d = 45 → 22,5 (×0,5); d < f thì ảnh ảo', () => {
    expect(lensImage(15, 30).dp).toBeCloseTo(30, 9);
    expect(lensImage(15, 30).k).toBeCloseTo(-1, 9);
    expect(lensImage(15, 20).dp).toBeCloseTo(60, 9);
    expect(lensImage(15, 45).dp).toBeCloseTo(22.5, 9);
    expect(lensImage(15, 10).dp).toBeLessThan(0);
    expect(lensImage(15, 10).k).toBeGreaterThan(1); // ảnh ảo cùng chiều, lớn hơn vật (kính lúp)
    const div = lensImage(-15, 30);
    expect(div.dp).toBeLessThan(0);
    expect(div.k).toBeGreaterThan(0);
    expect(div.k).toBeLessThan(1); // phân kì: ảnh ảo nhỏ hơn vật
  });
  it('màn đúng chỗ ảnh thì nét và tính ra f = d·d′/(d + d′); lệch thì vệt nhòe lớn dần', () => {
    const r = LENS_FOCAL.evaluate({f: 15, d: 20, L: 60});
    expect(r.ok).toBe(true);
    expect(r.head).toMatch(/f = d·d′\/\(d \+ d′\) = 15,0 cm/);
    expect(blurMm(15, 20, 60)).toBe(0);
    expect(blurMm(15, 20, 50)).toBeGreaterThan(blurMm(15, 20, 56));
    expect(LENS_FOCAL.evaluate({f: 15, d: 20, L: 50}).ok).toBe(false);
  });
  it('thấu kính rìa dày hoặc vật trong tiêu cự: không hứng được ảnh dù đặt màn ở đâu', () => {
    for (const L of [5, 20, 40, 80]) {
      expect(LENS_FOCAL.evaluate({f: -15, d: 30, L}).ok).toBe(false);
      expect(LENS_FOCAL.evaluate({f: 15, d: 10, L}).ok).toBe(false);
    }
    expect(LENS_FOCAL.evaluate({f: -15, d: 30, L: 30}).lines[0]).toMatch(/phân kì/);
    expect(LENS_FOCAL.evaluate({f: 15, d: 10, L: 30}).head).toMatch(/khoảng tiêu cự/);
  });
});

describe('/lab: hai bài nằm trong nhóm "Thực hành theo sách giáo khoa" của môn Vật lí', () => {
  it('danh mục và hướng dẫn', () => {
    for (const id of ['refraction', 'lens-focal']) {
      const l = LESSON_BY_ID.get(id)!;
      expect(l, id).toBeTruthy();
      expect(l.subject).toBe('ly');
      expect(l.kind).toBe('sgk');
      expect(SGK_SIMS.has(id)).toBe(true);
      expect(MANUAL[id].steps.length).toBeGreaterThanOrEqual(4);
    }
    expect(LESSONS.filter((l) => /thấu kính|khúc xạ/i.test(l.name)).length).toBeGreaterThanOrEqual(2);
  });
  it('bảng điều khiển: chưa đạt lúc đầu, "Đặt giá trị mẫu" thì đạt, có Tự tay thử / Em sẽ thấy', () => {
    for (const id of ['refraction', 'lens-focal']) {
      const r = render(<HandsLab experiment={id as never} />);
      expect(r.getByTestId('sim-status').getAttribute('data-ok')).toBe('false');
      expect(r.getByTestId('sim-guide').textContent).toMatch(/Tự tay thử/);
      fireEvent.click(r.getByTestId('sim-sample'));
      expect(r.getByTestId('sim-status').getAttribute('data-ok'), id).toBe('true');
      cleanup();
    }
  });
});
