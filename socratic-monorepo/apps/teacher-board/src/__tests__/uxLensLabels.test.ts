import {describe, expect, it} from 'vitest';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {DIM_MIN_W, dimTagAt, objTagAt} from '../engines/families/HandsSimsOptics3D';
import {knobText} from '../engines/families/handsOps';
import {LENS_FOCAL, REFRACTION} from '../utils/lab/hands/sims/optics';

const scene = readFileSync(join(__dirname, '../engines/families/HandsSimsOptics3D.ts'), 'utf8');
const S = 0.045;
const XL = -0.3;

describe('E3 nhãn giá quang học không đè lên vật, F, tia sáng', () => {
  it('thước d, d′ nằm phía trước giá, thấp hơn trục chính; nhãn vật ở bên trái vật, không chồng lên nhãn thấu kính', () => {
    const Y = 0.85;
    const H = 0.4;
    for (const d of [5, 8, 12, 30, 60]) {
      const xo = XL - d * S;
      const [x, y, z] = dimTagAt(xo, XL, 0.13, 0.24);
      expect(x).toBeCloseTo((xo + XL) / 2);
      expect(y).toBeLessThan(Y - 0.5); // dưới hộp đèn của vật sáng (đáy ở Y − 0,4)
      expect(z).toBeGreaterThan(0.5); // trước mép giá (giá rộng 0,3)
      const [ox, oy] = objTagAt(xo, Y, H);
      expect(ox).toBeLessThan(xo - 0.4); // lệch trái khỏi vật, kể cả khi vật sát thấu kính
      expect(oy).toBeLessThan(Y + 0.85 - 0.3); // thấp hơn hẳn nhãn "Thấu kính" (Y + 0,85)
    }
    expect(scene).toContain('`d′ = ${Math.round(L)} cm`');
    expect(scene).not.toContain('màn: ${');
  });

  it('màn hẹp: ẩn chữ số đo trên thước (đã có ở chú thích), vẫn giữ vạch thước', () => {
    expect(DIM_MIN_W).toBeGreaterThanOrEqual(600);
    expect(scene).toMatch(/dTag\(roomy \? .* : null/);
    expect(scene).toContain('setLine(dims, [...ruler(xo, XL), ...ruler(XL, xs)])');
  });

  it('núm vặn có kí hiệu ngắn: "d = 12.0 cm" thay cho tên dài làm hai nhãn đè nhau', () => {
    const [, d, L] = LENS_FOCAL.params;
    expect(knobText(d, 12)).toBe('d = 12.0 cm');
    expect(knobText(L, 50)).toBe('d′ = 50.0 cm');
    expect(knobText(REFRACTION.params[2], 30)).toBe('i = 30.0 °');
    // bài khác không khai kí hiệu ngắn: giữ tên đầy đủ
    expect(knobText({id: 'x', label: 'Nhiệt độ lò', unit: '°C', min: 0, max: 100, init: 20, digits: 0}, 20)).toBe('Nhiệt độ lò: 20 °C');
    // tên đầy đủ vẫn ở bảng điều khiển / dải trạng thái
    expect(d.label).toBe('Khoảng cách vật – thấu kính d');
  });
});
