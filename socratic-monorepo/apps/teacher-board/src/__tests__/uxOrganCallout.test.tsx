import React from 'react';
import {describe, expect, it} from 'vitest';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import * as THREE from 'three';
import {render, screen, fireEvent} from '@testing-library/react';
import {CALLOUT_SHEET_W, placeCallout} from '../engines/families/Stage3D';
import {GHOST, fitBoxDistance, partInfo} from '../engines/families/Scenes3DOrgans';
import {AnatomyFlow} from '../engines/families/AnatomyFlow';
import {PRESETS} from '../utils/presets';

const src = (f: string) => readFileSync(join(__dirname, '../engines/families', f), 'utf8');
const inside = (r: {left: number; top: number}, w: number, h: number, W: number, H: number) => r.left >= 8 - 1e-6 && r.top >= 8 - 1e-6 && r.left + w <= W - 8 + 1e-6 && r.top + h <= H - 8 + 1e-6;

describe('F thẻ chú giải nổi trên mô hình cơ thể người', () => {
  it('thẻ đặt cạnh điểm neo, không che chỗ đó, luôn trong khung, đường dẫn từ mép thẻ tới điểm neo', () => {
    const W = 1084, H = 542, w = 320, h = 190;
    for (let x = -200; x <= W + 200; x += 37)
      for (let y = -100; y <= H + 100; y += 41) {
        const vis = x >= 0 && x <= W && y >= 0 && y <= H;
        const P = placeCallout({x, y, vis}, w, h, W, H, 'r');
        expect(P.sheet).toBe(false);
        expect(inside(P, w, h, W, H)).toBe(true);
        if (vis) {
          // thẻ không phủ lên điểm neo
          expect(x >= P.left && x <= P.left + w && y >= P.top && y <= P.top + h).toBe(false);
          const [x1, y1, x2, y2] = P.line!;
          expect([x2, y2]).toEqual([x, y]);
          expect(x1 === P.left || x1 === P.left + w).toBe(true);
          expect(y1).toBeGreaterThanOrEqual(P.top);
          expect(y1).toBeLessThanOrEqual(P.top + h);
        } else expect(P.line).toBeNull(); // điểm neo ra ngoài khung / sau máy quay: không vẽ đường dẫn chỉ ra ngoài
      }
  });

  it('xoay cảnh: điểm neo ở dải giữa khung thì thẻ giữ phía cũ (không lật qua lại)', () => {
    const W = 1000, H = 600;
    let side: 'l' | 'r' = 'r';
    let flips = 0;
    for (const x of [450, 480, 520, 560, 540, 470, 430, 500, 570]) {
      const P = placeCallout({x, y: 300, vis: true}, 300, 180, W, H, side);
      if (P.side !== side) flips++;
      side = P.side;
    }
    expect(flips).toBe(0);
    expect(placeCallout({x: 200, y: 300, vis: true}, 300, 180, W, H, 'l').side).toBe('r');
    expect(placeCallout({x: 800, y: 300, vis: true}, 300, 180, W, H, 'r').side).toBe('l');
  });

  it('né cả mô hình khi bên cạnh còn chỗ, không thì né bộ phận; né chú thích / nút ở mép trên', () => {
    const model = {left: 420, top: 40, right: 640, bottom: 520};
    const part = {left: 480, top: 200, right: 560, bottom: 280};
    const P = placeCallout({x: 520, y: 240, vis: true}, 300, 180, 1084, 542, 'r', [], [model, part]);
    expect(P.left).toBeGreaterThanOrEqual(model.right);
    const wide = {left: 40, top: 40, right: 1040, bottom: 520};
    const Q = placeCallout({x: 520, y: 240, vis: true}, 300, 180, 1084, 542, 'r', [], [wide, part]);
    expect(Q.left).toBeGreaterThanOrEqual(part.right);
    const cap = {left: 16, top: 10, right: 600, bottom: 60};
    expect(placeCallout({x: 300, y: 20, vis: true}, 300, 180, 1084, 542, 'r', [cap]).top).toBeGreaterThanOrEqual(60);
  });

  it(`khung hẹp (< ${CALLOUT_SHEET_W} px): thành tấm dưới đáy khung, cao tối đa vừa khung, đường dẫn lên điểm neo`, () => {
    const P = placeCallout({x: 200, y: 150, vis: true}, 374, 220, 390, 560, 'r');
    expect(P.sheet).toBe(true);
    expect(P.left).toBe(8);
    expect(P.top + 220).toBeLessThanOrEqual(552);
    expect(P.line?.slice(2)).toEqual([200, 150]);
    // điểm neo nằm dưới mép trên tấm (bị tấm che): không vẽ đường dẫn
    expect(placeCallout({x: 200, y: 500, vis: true}, 374, 220, 390, 560, 'r').line).toBeNull();
  });

  it('máy quay canh mô hình cao hẹp vừa khung rộng; nội dung thẻ lấy từ trạng thái', () => {
    const cam = new THREE.PerspectiveCamera(30, 2, 0.1, 100);
    const size = new THREE.Vector3(2.5, 7, 1.2);
    const d = fitBoxDistance(size, cam.fov, cam.aspect);
    cam.position.set(0, 0, d);
    cam.updateMatrixWorld();
    const top = new THREE.Vector3(0, 3.5, 0.6).project(cam);
    expect(top.y).toBeLessThan(1); // không bị cắt
    expect(top.y).toBeGreaterThan(0.8); // mà chiếm gần trọn chiều cao (trước: ~0,6)
    expect(partInfo({'T:x': 'Dạ dày', 'B:x': 'Co bóp', 'F:x': '[["Enzyme","pepsin"]]'}, 'x')).toEqual({title: 'Dạ dày', body: 'Co bóp', facts: [['Enzyme', 'pepsin']]});
    expect(partInfo({'L:x': 'Phổi', 'F:x': 'hỏng'}, 'x')).toEqual({title: 'Phổi', body: undefined, facts: []});
    expect(GHOST).toBeGreaterThanOrEqual(0.25);
  });

  it('cảnh cơ quan: vật liệu không trong như kính, hạt vẽ đè, có vệt đường đi, tên từng bộ phận, thẻ nổi thay pill tên', () => {
    const o2 = src('Scenes3DOrgans2.tsx');
    expect(o2).toContain('parts(k, {fit: true, minOpacity: 0.62, lights: true, names: true})');
    expect(o2).toMatch(/depthTest: false/);
    expect(o2).toContain('partInfo(s, id)');
    const o1 = src('Scenes3DOrgans.tsx');
    expect(o1).toContain("note(at, info(sel), [modelBox, partBox.setFromObject(r.obj)])");
    expect(o1).toContain('k.scene.fog = null');
  });

  it('AnatomyFlow 2D (không có WebGL) giữ cột thông tin; nút đổi sang 3D vẫn có', () => {
    const data = (PRESETS as any).BIO_DIGESTIVE_SYSTEM?.anatomy ?? (PRESETS as any).BIO_DIGESTIVE_SYSTEM?.data;
    if (!data?.parts) return;
    render(<AnatomyFlow id="BIO_DIGESTIVE_SYSTEM" data={data} />);
    fireEvent.click(screen.getByTestId(`anatomy-part-${data.parts[0].id}`));
    expect(screen.getByTestId('anatomy-info').textContent).toContain(data.parts[0].title);
    expect(screen.getByText('3D')).toBeTruthy();
  });
});
