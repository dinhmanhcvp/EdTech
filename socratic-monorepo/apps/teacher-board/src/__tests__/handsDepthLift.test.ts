import * as THREE from 'three';
import {describe, expect, it} from 'vitest';
import {LineMaterial} from 'three/examples/jsm/lines/LineMaterial.js';
import {LineSegments2} from 'three/examples/jsm/lines/LineSegments2.js';
import {LineSegmentsGeometry} from 'three/examples/jsm/lines/LineSegmentsGeometry.js';
import {LIFT_MAX, handPointers, liftOf, newInput} from '../engines/families/handsKit';
import {setLine, type Kit} from '../engines/families/Stage3D';
import type {Pt} from '../utils/lab/hands/handTracker';

function fakeKit(): Kit {
  const camera = new THREE.PerspectiveCamera(50, 1.6, 0.1, 100);
  camera.position.set(0, 10, 8);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld(true);
  return {
    scene: new THREE.Scene(),
    camera,
    controls: {target: new THREE.Vector3(), enabled: true} as unknown as Kit['controls'],
    line: (color: string, width: number, pts?: number[], segments = false) => {
      const o = new LineSegments2(new LineSegmentsGeometry(), new LineMaterial({color, linewidth: width})) as ReturnType<Kit['line']>;
      o.userData.poly = !segments;
      if (pts) setLine(o, pts);
      return o;
    },
  } as unknown as Kit;
}

/** bàn tay úp phẳng giữa khung; `tilt` = phía ngón út thấp hơn (z lớn hơn) */
const handPts = (tilt = 0): Pt[] =>
  Array.from({length: 21}, (_, j) => ({x: 0.4 + (j % 5) * 0.03, y: 0.4 + Math.floor(j / 5) * 0.03, z: j === 17 || j === 13 ? tilt : 0}));

/** chạy vài khung hình với đồng hồ thật để bộ làm mượt bám kịp */
const settle = (P: ReturnType<typeof handPointers>, n = 150) => {
  const t0 = performance.now();
  for (let i = 0; i < n; i++) {
    while (performance.now() - t0 < i * 2);
    P.step(1);
  }
};

describe('độ cao tay từ camera chiều sâu', () => {
  it('bỏ 15 mm rung tay, kẹp trần', () => {
    expect(liftOf(10)).toBe(0);
    expect(liftOf(115)).toBeCloseTo(0.5);
    expect(liftOf(2000)).toBe(LIFT_MAX);
    expect(liftOf(-50)).toBe(0);
  });

  it('nhón rồi nâng tay 115 mm về phía camera → vật nâng 0,5; nhả → về 0; không có số đo → luôn 0', () => {
    const input = newInput();
    const P = handPointers(fakeKit(), input, 0.3);
    const p = P.ptrs[0];
    input.hands[0] = {pts: handPts(), pinch: true, depth: true, mm: 500};
    P.step(1);
    expect(p.pressed).toBe(true);
    input.hands[0] = {pts: handPts(), pinch: true, depth: true, mm: 385};
    settle(P);
    expect(p.lift).toBeGreaterThan(0.4);
    const low = P.carry({...p, lift: 0} as typeof p, 1.5, new THREE.Vector3()).clone();
    const high = P.carry(p, 1.5, new THREE.Vector3());
    expect(high.y - low.y).toBeCloseTo(p.lift);
    input.hands[0] = {pts: handPts(), pinch: false, depth: true, mm: 385};
    P.step(1);
    expect(p.lift).toBe(0);
    // webcam thường: không có mm → không bao giờ nâng
    input.hands[0] = {pts: handPts(), pinch: true};
    settle(P, 5);
    expect(p.lift).toBe(0);
  });

  it('góc nghiêng cổ tay chỉ bật khi tay có camera chiều sâu', () => {
    const input = newInput();
    const P = handPointers(fakeKit(), input, 0.3);
    input.hands[0] = {pts: handPts(), pinch: false};
    P.step(1);
    expect(Number.isNaN(P.ptrs[0].roll)).toBe(true);
    input.hands[0] = {pts: handPts(), pinch: false, depth: true, mm: 450};
    P.step(1);
    expect(Number.isFinite(P.ptrs[0].roll)).toBe(true);
  });
});
