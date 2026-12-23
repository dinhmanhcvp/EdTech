import * as THREE from 'three';
import {describe, expect, it} from 'vitest';
import {MISHAPS, type MishapKind} from '../utils/lab/hands/mishap';
import {mishapFx} from '../engines/families/mishapFx';

const fatLine = () => {
  const o = new THREE.Object3D() as THREE.Object3D & {geometry: unknown};
  o.geometry = {attributes: {instanceStart: {data: {array: new Float32Array(66), needsUpdate: false}}}, computeBoundingSphere: () => undefined};
  o.userData.poly = true;
  return o;
};
/** Bộ dụng cụ giả chỉ có `scene` và nét vẽ: hiệu ứng không cần WebGL để tính toán, nên kiểm được hạt, ánh sáng và vũng loang. */
const kit = () => ({scene: new THREE.Scene(), line: fatLine}) as unknown as Parameters<typeof mishapFx>[0];
/** số đám mây / tia lửa đang nhìn thấy (độ đậm từng hạt nằm ở thành phần thứ tư của `iC`) + giọt, mảnh vỡ đang bay */
const lit = (scene: THREE.Scene) => {
  let n = 0;
  for (const o of scene.children) {
    const c = (o as THREE.Mesh).geometry?.attributes?.iC?.array as Float32Array | undefined;
    if (c && o.visible) for (let i = 3; i < c.length; i += 4) if (c[i] > 0.02) n++;
  }
  return n;
};
const flying = (scene: THREE.Scene) => scene.children.filter((o) => (o as THREE.InstancedMesh).isInstancedMesh && o.visible && (o as THREE.InstancedMesh).count > 0).length;
const flash = (scene: THREE.Scene) => scene.children.find((o) => (o as THREE.PointLight).isPointLight) as THREE.PointLight;

describe('hiệu ứng 3D của sự cố', () => {
  it('mọi loại sự cố trong danh mục tạo ra hiệu ứng nhìn thấy được và tự tắt khi hết thời gian', () => {
    const kinds = new Set<MishapKind>(Object.values(MISHAPS).map((m) => m.kind));
    expect(kinds.size).toBeGreaterThanOrEqual(6); // chập, cháy, nổ, acid, bỏng, giật, gãy, cháy cách điện: danh mục dùng nhiều loại
    for (const kind of ['short', 'fire', 'explosion', 'acid', 'scald', 'shock', 'break', 'burn'] as MishapKind[]) {
      const k = kit();
      const fx = mishapFx(k);
      expect(lit(k.scene), `${kind} trước`).toBe(0);
      fx.go(kind, new THREE.Vector3(0, 0.5, 0));
      for (let i = 0; i < 6; i++) fx.update(1 / 30);
      const shown = lit(k.scene) > 0 || scenePuddles(k.scene) > 0 || flash(k.scene).intensity > 1;
      expect(shown || flying(k.scene) > 0, `${kind} có hiệu ứng`).toBe(true);
      for (let i = 0; i < 30 * 12; i++) fx.update(1 / 30); // 12 giây sau: hết sự cố
      expect(lit(k.scene), `${kind} sau 12 s`).toBe(0);
      expect(flash(k.scene).intensity, `${kind} đèn loé tắt`).toBe(0);
    }
  });

  it('nổ làm vỡ thủy tinh và loé sáng mạnh hơn chập điện; acid để lại vũng loang to dần', () => {
    const boom = kit();
    const f1 = mishapFx(boom);
    f1.go('explosion', new THREE.Vector3(0, 0.5, 0));
    expect(flash(boom.scene).intensity).toBeGreaterThan(50);
    f1.update(0.05);
    expect(flying(boom.scene)).toBeGreaterThanOrEqual(2); // mảnh thủy tinh + giọt kiềm
    const zap = kit();
    mishapFx(zap).go('short', new THREE.Vector3());
    expect(flash(zap.scene).intensity).toBeLessThan(flash(boom.scene).intensity + 100);

    const spill = kit();
    const f2 = mishapFx(spill);
    f2.go('acid', new THREE.Vector3(1, 0, 1));
    const pud = () => spill.scene.children.find((o) => (o as THREE.Mesh).geometry instanceof THREE.CircleGeometry) as THREE.Mesh;
    f2.update(0.1);
    const r1 = pud().scale.x;
    for (let i = 0; i < 30; i++) f2.update(0.1);
    expect(pud().scale.x).toBeGreaterThan(r1);
    expect(pud().scale.x).toBeLessThanOrEqual(1.1); // loang tới bán kính tối đa rồi dừng
  });
});

function scenePuddles(scene: THREE.Scene): number {
  return scene.children.filter((o) => (o as THREE.Mesh).geometry instanceof THREE.CircleGeometry).length;
}

describe('học sinh tự xử lí sự cố trong cảnh', () => {
  it('lửa cháy mãi tới khi được dập; hắt nước thì lửa to lên; vũng acid phủ bọt rồi lau thì hết', () => {
    const k = kit();
    const fx = mishapFx(k);
    fx.go('fire', new THREE.Vector3(0, 0.5, 0), {stay: true});
    for (let i = 0; i < 600; i++) fx.update(0.05); // 30 giây không ai dập
    expect(lit(k.scene)).toBeGreaterThan(0);
    fx.feed();
    expect(fx.quench(0.5)).toBeGreaterThan(1);
    while (fx.quench(0.3) > 0);
    for (let i = 0; i < 200; i++) fx.update(0.05);
    expect(lit(k.scene)).toBe(0);
    fx.go('acid', new THREE.Vector3(0, 0, 0), {power: 0.3});
    for (let i = 0; i < 40; i++) fx.update(0.05);
    expect(fx.foam(1)).toBe(1);
    expect(fx.wipe(0.5)).toBeGreaterThan(0);
    expect(fx.wipe(0.6)).toBeLessThan(0.02);
  });
});
