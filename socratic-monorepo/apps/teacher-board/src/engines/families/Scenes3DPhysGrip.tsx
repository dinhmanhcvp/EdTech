/**
 * Năm cảnh Vật lí 3D, mỗi cảnh một vật cầm được (chuột, bút, ngón tay; trên bảng phấn là bàn tay đặt lên bảng) đặt đúng một đại lượng,
 * số liệu tính bằng chính công thức của bản 2D:
 * - tổng hợp lực: bàn lực tròn có ròng rọc ở mép — rê kẹp ròng rọc F₂ quanh vành → góc α; khi treo vật: trượt móc dây trái dọc xà → góc dây trái;
 * - thuyền qua sông: cầm con thuyền xoay mũi → góc lái θ;
 * - sóng cơ: cầm đầu cần rung kéo lên xuống (sóng dọc: kéo pít-tông ngang) → biên độ A;
 * - dao động kí: vặn núm TIME/DIV → thang thời gian (câu hỏi của bài xoay quanh số ô một chu kì khi đổi thang);
 * - sai số phép đo: nhấc thanh kim loại khỏi thước rồi đặt lại → thêm một lần đo n.
 */
import * as THREE from 'three';
import {deg, f1, f2, f3, rad} from '../../utils/presets/sceneKit';
import {boatDynamics, measureStats, measurements, measurementsRaw, resultant, tensions, waveOf, waveReal} from '../../utils/presets/lyScene1';
import {longitudinal, standingMode, standingU} from '../../utils/presets/physKit';
import {setLine, type FatLine, type Kit, type SceneDef} from './Stage3D';
import {V, group, mat, swarm} from './Scenes3DMore';
import {clamp, grip} from './dragKit';

const WOOD = '#B98952';
const DARK_WOOD = '#8A6A44';
const BRASS = '#C9A227';
const STEEL = '#9AA3AE';
const shadow = <T extends THREE.Object3D>(o: T): T => {
  o.traverse((c) => ((c as THREE.Mesh).isMesh && ((c.castShadow = true), (c.receiveShadow = true))));
  return o;
};
const box = (w: number, h: number, d: number, color: string, o: THREE.MeshStandardMaterialParameters = {}) => shadow(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, o)));
const cyl = (r: number, h: number, color: string, o: THREE.MeshStandardMaterialParameters = {}, seg = 32) => shadow(new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), mat(color, o)));
/** đoạn a→b cắt thành nét đứt (danh sách đoạn rời cho k.line(..., true)) */
function dashed(a: THREE.Vector3, b: THREE.Vector3, step = 0.12): number[] {
  const n = Math.max(1, Math.floor(a.distanceTo(b) / step));
  const out: number[] = [];
  for (let i = 0; i < n; i += 2) {
    const p = a.clone().lerp(b, i / n);
    const q = a.clone().lerp(b, Math.min(1, (i + 1) / n));
    out.push(p.x, p.y, p.z, q.x, q.y, q.z);
  }
  return out;
}
const fade = (l: FatLine, o: number) => {
  Object.assign(l.material, {transparent: true, opacity: o});
  return l;
};
const snap = (v: number, step: number) => Math.round(v / step) * step;

// ------------------------------------------------------------------ 1. tổng hợp lực
const TOP = 0.92; // mặt bàn lực
const R = 2.1; // bán kính bàn
const KF = 0.11; // đơn vị cảnh mỗi N
const BEAM_Y = 2.7;
const KNOT_Y = 1.35;
/** hướng góc a (độ) trên mặt bàn nhìn từ trên, ngược chiều kim đồng hồ từ trục F₁ (+x) */
const dirAt = (a: number) => V(Math.cos(rad(a)), 0, -Math.sin(rad(a)));

function pulley(): THREE.Group {
  const g = new THREE.Group();
  const clampBody = box(0.16, 0.2, 0.22, '#3E4249', {metalness: 0.5, roughness: 0.4});
  clampBody.position.set(0, -0.02, 0);
  const wheel = shadow(new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.025, 10, 28), mat(BRASS, {metalness: 0.85, roughness: 0.3})));
  wheel.position.set(0.12, 0.06, 0);
  const hub = cyl(0.03, 0.06, '#2B2823');
  hub.rotation.x = Math.PI / 2;
  hub.position.copy(wheel.position);
  g.add(clampBody, wheel, hub);
  return g;
}
/** móc treo và chồng quả nặng (số đĩa theo độ lớn lực) */
function hanger(): THREE.Group & {setLoad(F: number): void} {
  const g = new THREE.Group();
  const rod = cyl(0.012, 0.5, STEEL, {metalness: 0.8});
  rod.position.y = -0.25;
  g.add(rod);
  const discs: THREE.Mesh[] = [];
  for (let i = 0; i < 10; i++) {
    const d = cyl(0.11, 0.045, i % 2 ? '#B8902A' : BRASS, {metalness: 0.8, roughness: 0.3}, 28);
    discs.push(d);
    g.add(d);
  }
  return Object.assign(g, {
    setLoad: (F: number) => {
      const n = clamp(Math.round(F / 2), 1, 10);
      discs.forEach((d, i) => {
        d.visible = i < n;
        d.position.y = -0.5 + i * 0.05;
      });
    },
  });
}

const forceScene: SceneDef = {
  floor: true,
  dist: 6.4,
  target: [0, 1.9, 0],
  orbit: (v) => (v.s.mode === 'balance' ? [0, 10] : [18, 46]),
  setup: (k: Kit) => {
    const root = group(k);
    // ---- bàn lực tròn
    const table = new THREE.Group();
    const top = cyl(R, 0.07, '#F4F1EA', {roughness: 0.55}, 72);
    top.position.y = TOP - 0.035;
    const rim = shadow(new THREE.Mesh(new THREE.TorusGeometry(R, 0.03, 8, 96), mat('#6F7783', {metalness: 0.7, roughness: 0.35})));
    rim.rotation.x = Math.PI / 2;
    rim.position.y = TOP - 0.02;
    const col = cyl(0.09, TOP - 0.1, STEEL, {metalness: 0.75, roughness: 0.35});
    col.position.y = (TOP - 0.1) / 2 + 0.06;
    const foot = cyl(0.7, 0.06, '#3E4249', {metalness: 0.4}, 48);
    foot.position.y = 0.03;
    // vòng chia độ: vạch 5°, vạch dài mỗi 30°
    const ticks: number[] = [];
    for (let a = 0; a < 360; a += 5) {
      const d = dirAt(a);
      const r0 = R - (a % 30 ? 0.08 : 0.18);
      ticks.push(d.x * r0, TOP + 0.002, d.z * r0, d.x * (R - 0.02), TOP + 0.002, d.z * (R - 0.02));
    }
    table.add(top, rim, col, foot, k.line('#4B5058', 1.4, ticks, true));
    root.add(table);
    const degTags = [0, 90, 180, 270].map((a) => [k.label(`${a}°`, '#6B665B', true, 11), dirAt(a).multiplyScalar(R - 0.32).setY(TOP + 0.02)] as const);
    // vòng nút buộc ở tâm và hai ròng rọc ở mép
    const knot = shadow(new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.018, 10, 24), mat(STEEL, {metalness: 0.9, roughness: 0.25})));
    knot.rotation.x = Math.PI / 2;
    knot.position.y = TOP + 0.04;
    const pin = cyl(0.025, 0.1, '#2B2823');
    pin.position.y = TOP + 0.03;
    table.add(knot, pin);
    const p1 = pulley();
    const p2 = pulley();
    const h1 = hanger();
    const h2 = hanger();
    table.add(p1, p2, h1, h2);
    const g2 = grip('#D9481C', 0.2);
    p2.add(g2);
    g2.position.set(0.05, 0.3, 0);
    const cords = k.line('#7A5C3A', 2.4, [], true);
    const para = fade(k.line('#A39E93', 1.4, [], true), 0.9);
    table.add(cords, para);
    const aF1 = k.arrow('#2459C9', 0.04);
    const aF2 = k.arrow('#D9481C', 0.04);
    const aF = k.arrow('#2E7D32', 0.05);
    table.add(aF1.obj, aF2.obj, aF.obj);
    const tF1 = k.label('F₁', '#2459C9');
    const tF2 = k.label('F₂', '#D9481C');
    const tF = k.label('F', '#2E7D32');
    const tGrip = k.label('kéo kẹp ròng rọc quanh vành', '#4B5058', true);
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -TOP);
    k.drag(p2, {
      plane,
      onMove: (pt) => {
        const a = deg(Math.atan2(-pt.z, pt.x));
        // α đo từ 0° đến 180° (nửa trên của bàn nhìn từ trên); kéo quá nửa dưới thì giữ ở đầu gần nhất
        k.set('a', Math.round(a >= 0 ? a : a > -90 ? 0 : 180));
      },
    });

    // ---- vật treo bằng hai dây (chế độ cân bằng)
    const hang = new THREE.Group();
    const beam = box(6.6, 0.14, 0.3, DARK_WOOD, {roughness: 0.6});
    beam.position.y = BEAM_Y + 0.07;
    hang.add(beam);
    for (const x of [-3.2, 3.2]) {
      const post = box(0.16, BEAM_Y, 0.16, DARK_WOOD, {roughness: 0.6});
      post.position.set(x, BEAM_Y / 2, 0);
      const ft = box(0.5, 0.06, 0.9, '#6E5236');
      ft.position.set(x, 0.03, 0);
      hang.add(post, ft);
    }
    const hookL = new THREE.Group();
    const slider = box(0.22, 0.2, 0.38, '#3E4249', {metalness: 0.5, roughness: 0.4});
    slider.position.y = BEAM_Y + 0.07;
    const eyeL = shadow(new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.014, 8, 20), mat(STEEL, {metalness: 0.9})));
    eyeL.position.y = BEAM_Y - 0.08;
    const gL = grip('#2459C9', 0.2);
    gL.position.y = BEAM_Y + 0.4;
    hookL.add(slider, eyeL, gL);
    const hookR = shadow(new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.014, 8, 20), mat(STEEL, {metalness: 0.9})));
    const ringK = shadow(new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.016, 10, 24), mat(STEEL, {metalness: 0.9})));
    ringK.position.y = KNOT_Y;
    const block = box(1, 1, 1, BRASS, {metalness: 0.7, roughness: 0.32});
    hang.add(hookL, hookR, ringK, block);
    const ropes = k.line('#7A5C3A', 2.6, [], true);
    const vert = k.line('#A39E93', 1.2, [], true);
    hang.add(ropes, vert);
    const aT1 = k.arrow('#2459C9', 0.03);
    const aT2 = k.arrow('#D9481C', 0.03);
    const aP = k.arrow('#2E7D32', 0.03);
    hang.add(aT1.obj, aT2.obj, aP.obj);
    const tT1 = k.label('T₁', '#2459C9');
    const tT2 = k.label('T₂', '#D9481C');
    const tP = k.label('P', '#2E7D32');
    const tAng = k.label('', '#4B5058', true);
    root.add(hang);
    const dKnot = BEAM_Y - 0.08 - KNOT_Y;
    k.drag(hookL, {
      plane: new THREE.Plane(new THREE.Vector3(0, 0, 1), 0),
      onMove: (pt) => k.set('al', Math.round(clamp(deg(Math.atan2(-pt.x, dKnot)), 5, 85))),
    });

    /** đầu dây trên xà theo đúng góc, dây quá dài thì dừng ở mép xà (góc vẫn giữ) */
    const anchor = (ang: number, side: number) => {
      const x = clamp(dKnot * Math.tan(rad(ang)), 0, 3);
      return V(side * x, KNOT_Y + x / Math.tan(rad(ang)), 0);
    };

    return ({p, s}) => {
      const sum = s.mode !== 'balance';
      table.visible = sum;
      hang.visible = !sum;
      for (const [f] of degTags) f(null);
      tF1(null);
      tF2(null);
      tF(null);
      tGrip(null);
      tT1(null);
      tT2(null);
      tP(null);
      tAng(null);
      if (sum) {
        const d1 = dirAt(0);
        const d2 = dirAt(p.a);
        p1.position.copy(d1.clone().multiplyScalar(R + 0.02)).setY(TOP);
        p1.rotation.y = 0;
        p2.position.copy(d2.clone().multiplyScalar(R + 0.02)).setY(TOP);
        p2.rotation.y = rad(p.a);
        const drop = (d: THREE.Vector3) => d.clone().multiplyScalar(R + 0.22).setY(TOP + 0.06);
        h1.position.copy(drop(d1)).setY(TOP - 0.15);
        h2.position.copy(drop(d2)).setY(TOP - 0.15);
        h1.setLoad(p.F1);
        h2.setLoad(p.F2);
        const c = V(0, TOP + 0.04, 0);
        const cords1 = [c, drop(d1), drop(d1), drop(d1).setY(TOP - 0.15)];
        const cords2 = [c, drop(d2), drop(d2), drop(d2).setY(TOP - 0.15)];
        setLine(cords, [...cords1, ...cords2].flatMap((q) => [q.x, q.y, q.z]));
        const o = V(0, TOP + 0.09, 0);
        const e1 = o.clone().addScaledVector(d1, p.F1 * KF);
        const e2 = o.clone().addScaledVector(d2, p.F2 * KF);
        const r = e1.clone().add(e2).sub(o);
        aF1.set(o, e1);
        aF2.set(o, e2);
        aF.set(o, r);
        setLine(para, [...dashed(e1, r), ...dashed(e2, r)]);
        tF1(e1.clone().add(V(0.1, 0.12, 0.12)), table, `F₁ = ${f1(p.F1)} N`);
        tF2(e2.clone().add(V(0, 0.18, 0)), table, `F₂ = ${f1(p.F2)} N`);
        tF(r.clone().add(V(0.1, 0.2, 0)), table, `F = ${f2(resultant(p.F1, p.F2, p.a))} N`);
        tGrip(p2.position.clone().add(V(0, 0.55, 0)), table);
        for (const [f, at] of degTags) f(at, table);
        k.caption(`α = ${f1(p.a, 0)}° → F = √(F₁² + F₂² + 2F₁F₂cos α) = ${f2(resultant(p.F1, p.F2, p.a))} N\nRê kẹp ròng rọc F₂ quanh vành bàn: lớn nhất khi α = 0°, nhỏ nhất khi α = 180°`);
        return;
      }
      const aL = p.al;
      const [T1, T2] = tensions(p.F1, aL, p.b);
      const kn = V(0, KNOT_Y, 0);
      const A = anchor(aL, -1);
      const B = anchor(p.b, 1);
      hookL.position.set(A.x, 0, 0);
      hookL.children[1].position.y = A.y; // khoen dây theo đầu dây (dây dài quá xà thì khoen lơ lửng ở mép)
      hookR.position.copy(B);
      const side = 0.5 + p.F1 * 0.03;
      block.scale.set(side, side * 0.9, side);
      block.position.set(0, KNOT_Y - 0.25 - (side * 0.9) / 2, 0);
      setLine(ropes, [A.x, A.y, 0, 0, KNOT_Y, 0, B.x, B.y, 0, 0, KNOT_Y, 0, 0, KNOT_Y, 0, 0, KNOT_Y - 0.25, 0]);
      setLine(vert, dashed(kn, V(0, KNOT_Y + 1.2, 0)));
      const s2 = Math.min(0.09, 1.5 / Math.max(T1, T2, p.F1));
      const dL = A.clone().sub(kn).normalize();
      const dR = B.clone().sub(kn).normalize();
      const z = V(0, 0, 0.12); // mũi tên đặt trước dây cho khỏi lẫn
      aT1.set(kn.clone().add(z), kn.clone().add(z).addScaledVector(dL, T1 * s2));
      aT2.set(kn.clone().add(z), kn.clone().add(z).addScaledVector(dR, T2 * s2));
      const pc = V(side / 2 + 0.25, block.position.y, 0.12);
      aP.set(pc, pc.clone().add(V(0, -p.F1 * s2, 0)));
      tT1(kn.clone().addScaledVector(dL, T1 * s2 + 0.2).add(V(0, 0, 0.12)), hang, `T₁ = ${f2(T1)} N`);
      tT2(kn.clone().addScaledVector(dR, T2 * s2 + 0.2).add(V(0, 0, 0.12)), hang, `T₂ = ${f2(T2)} N`);
      tP(pc.clone().add(V(0.25, -p.F1 * s2 * 0.6, 0)), hang, `P = ${f1(p.F1)} N`);
      tAng(V(0, KNOT_Y + 1.35, 0), hang, `${f1(aL, 0)}° · ${f1(p.b, 0)}°`);
      k.caption(`Dây trái ${f1(aL, 0)}°, dây phải ${f1(p.b, 0)}° so với phương thẳng đứng → T₁ = ${f2(T1)} N, T₂ = ${f2(T2)} N\nTrượt móc dây trái ra xa: dây xòe rộng, lực căng tăng (vectơ T₁ + T₂ + P = 0)`);
    };
  },
};

// ------------------------------------------------------------------ 2. thuyền qua sông
const RW = 3.2; // bề rộng sông trong cảnh
const RL = 11; // chiều dài đoạn sông
const XA = -3.2; // bến A

function boatMesh(): THREE.Group {
  const g = new THREE.Group();
  const sh = new THREE.Shape();
  // vỏ thuyền nhìn từ trên: mũi nhọn ở +x
  sh.moveTo(-0.42, -0.15);
  sh.quadraticCurveTo(0.1, -0.2, 0.46, 0);
  sh.quadraticCurveTo(0.1, 0.2, -0.42, 0.15);
  sh.lineTo(-0.42, -0.15);
  const hull = shadow(new THREE.Mesh(new THREE.ExtrudeGeometry(sh, {depth: 0.14, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.025, bevelSegments: 3}), mat('#C2532B', {roughness: 0.5})));
  hull.rotation.x = -Math.PI / 2;
  const inner = new THREE.Shape();
  inner.moveTo(-0.36, -0.1);
  inner.quadraticCurveTo(0.08, -0.14, 0.34, 0);
  inner.quadraticCurveTo(0.08, 0.14, -0.36, 0.1);
  inner.lineTo(-0.36, -0.1);
  const deck = shadow(new THREE.Mesh(new THREE.ShapeGeometry(inner), mat('#D8B07A', {roughness: 0.7})));
  deck.rotation.x = -Math.PI / 2;
  deck.position.y = 0.15;
  const seat = box(0.06, 0.03, 0.26, DARK_WOOD);
  seat.position.set(-0.05, 0.18, 0);
  const motor = box(0.1, 0.16, 0.08, '#2B2823', {metalness: 0.3});
  motor.position.set(-0.47, 0.2, 0);
  g.add(hull, deck, seat, motor);
  return g;
}

const riverScene: SceneDef = {
  floor: true,
  dist: 7.2,
  target: [0, 0, 0],
  orbit: () => [0, 58],
  setup: (k: Kit) => {
    const root = group(k);
    const water = new THREE.Mesh(new THREE.BoxGeometry(RL, 0.12, RW), new THREE.MeshStandardMaterial({color: '#5FA4D8', roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.88}));
    water.position.y = -0.06;
    water.receiveShadow = true;
    const bed = box(RL, 0.04, RW, '#3C6E8F');
    bed.position.y = -0.2;
    root.add(water, bed);
    for (const z of [-1, 1]) {
      const bank = box(RL, 0.22, 1.1, '#7FB069', {roughness: 0.85});
      bank.position.set(0, -0.02, z * (RW / 2 + 0.55));
      const edge = box(RL, 0.12, 0.12, '#A08A62', {roughness: 0.9});
      edge.position.set(0, 0, z * (RW / 2 + 0.03));
      root.add(bank, edge);
    }
    // bến A và bến đối diện (cầu gỗ nhô ra nước)
    for (const z of [1, -1]) {
      const dock = box(0.5, 0.06, 0.5, WOOD, {roughness: 0.7});
      dock.position.set(XA, 0.08, z * (RW / 2 - 0.05));
      root.add(dock);
      for (const dx of [-0.2, 0.2]) {
        const post = cyl(0.03, 0.3, DARK_WOOD);
        post.position.set(XA + dx, 0, z * (RW / 2 - 0.28));
        root.add(post);
      }
    }
    // cây ven bờ
    for (let i = 0; i < 10; i++) {
      const z = (i % 2 ? 1 : -1) * (RW / 2 + 0.55 + ((i * 7) % 3) * 0.15);
      const x = -RL / 2 + 0.6 + ((i * 53) % 10) * 1.0;
      const trunk = cyl(0.05, 0.35, '#7A5C3A');
      trunk.position.set(x, 0.27, z);
      const crown = shadow(new THREE.Mesh(new THREE.IcosahedronGeometry(0.26 + (i % 3) * 0.05, 1), mat(i % 3 ? '#4E8A3E' : '#5F9E4A', {roughness: 0.8, flatShading: true})));
      crown.position.set(x, 0.6, z);
      root.add(trunk, crown);
    }
    // bọt nước trôi theo dòng
    const foam = swarm(60, 0.03, '#FFFFFF', {roughness: 0.9});
    foam.scale.set(1, 0.25, 1);
    root.add(foam);
    const boat = boatMesh();
    boat.scale.setScalar(1.6);
    const bg = grip('#FF8A4C', 0.2);
    bg.position.set(0.5, 0.25, 0);
    boat.add(bg);
    root.add(boat);
    const path = k.line('#4B5058', 1.6, [], true);
    const guide = k.line('#A39E93', 1.2, [], true);
    root.add(path, guide);
    const a12 = k.arrow('#2459C9', 0.03);
    const a23 = k.arrow('#6B4BC8', 0.03);
    const a13 = k.arrow('#D9481C', 0.036);
    root.add(a12.obj, a23.obj, a13.obj);
    const t12 = k.label('v₁₂ thuyền–nước', '#2459C9');
    const t23 = k.label('v₂₃ nước–bờ', '#6B4BC8');
    const t13 = k.label('v₁₃', '#D9481C');
    const tA = k.label('bến A', '#4B5058', true);
    const tB = k.label('bến đối diện', '#4B5058', true);
    const tHint = k.label('cầm thuyền, xoay mũi', '#4B5058', true);
    let pos = V(XA, 0.05, RW / 2);
    k.drag(boat, {
      plane: new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.05),
      onMove: (pt) => {
        const dx = pt.x - pos.x;
        const dz = pt.z - pos.z;
        if (Math.hypot(dx, dz) < 0.15) return;
        k.set('th', Math.round(clamp(deg(Math.atan2(dx, -dz)), -70, 70)));
      },
    });

    return ({p, t}) => {
      const d = boatDynamics(p.vb, p.vr, p.th, p.W);
      const kk = RW / p.W;
      const f = Math.min(1, t / 10);
      const xEnd = clamp(XA + d.drift * kk, -RL / 2 + 0.3, RL / 2 - 0.3);
      pos = V(clamp(XA + d.drift * kk * f, -RL / 2 + 0.3, RL / 2 - 0.3), 0.05, RW / 2 - RW * f);
      boat.position.copy(pos);
      const hx = Math.sin(rad(p.th));
      const hz = -Math.cos(rad(p.th));
      boat.rotation.y = Math.atan2(-hz, hx);
      boat.position.y = 0.02 + 0.015 * Math.sin(t * 3);
      setLine(path, dashed(V(XA, 0.03, RW / 2), V(xEnd, 0.03, -RW / 2), 0.14));
      setLine(guide, dashed(V(XA, 0.03, RW / 2), V(XA, 0.03, -RW / 2), 0.08));
      for (let i = 0; i < 60; i++) {
        const z = -RW / 2 + 0.1 + ((i * 37) % 60) / 60 * (RW - 0.2);
        const x = ((((i * 71) % 100) / 100) * RL + t * p.vr * 0.25) % RL - RL / 2;
        foam.at(i, x, 0.01 / 0.25, z, 0.8 + ((i * 13) % 5) * 0.15);
      }
      foam.flush(p.vr > 0 ? 60 : 0);
      const sv = Math.min(0.24, 1.7 / Math.max(p.vb, p.vr, 1));
      const o = pos.clone().setY(0.3);
      const v12 = V(hx, 0, hz).multiplyScalar(p.vb * sv);
      const v23 = V(p.vr * sv, 0, 0);
      a12.set(o, o.clone().add(v12));
      a23.set(o, o.clone().add(v23));
      a13.set(o, o.clone().add(v12).add(v23));
      t12(o.clone().add(v12).add(V(-0.15, 0.15, 0)), root);
      t23(o.clone().add(v23).add(V(0.1, 0.15, 0.15)), root);
      t13(o.clone().add(v12).add(v23).add(V(0.15, 0.15, 0)), root, `v₁₃ = ${f2(d.speed)} m/s`);
      tA(V(XA - 0.5, 0.15, RW / 2 + 0.35), root);
      tB(V(XA - 0.7, 0.15, -RW / 2 - 0.35), root);
      tHint(pos.clone().add(V(0.9, 0.2, 0.6)), root);
      const target = p.vr <= p.vb ? `${f1(-deg(Math.asin(p.vr / p.vb)))}° (ngược dòng)` : 'không thể (nước nhanh hơn thuyền)';
      k.caption(`Góc lái θ = ${f1(p.th, 0)}° → qua sông ${f1(d.T)} s, trôi ${f1(d.drift)} m · sang đúng bến đối diện cần θ = ${target}\nCầm con thuyền xoay mũi · vectơ v₁₃ = v₁₂ + v₂₃`);
    };
  },
};

// ------------------------------------------------------------------ 3. sóng cơ
const X0 = -3;
const KX = 0.6; // đơn vị cảnh mỗi m dọc dây (dây 10 m)
const KY = 0.6; // đơn vị cảnh mỗi m li độ
const CY = 1.3;
const NR = 70; // số vòng lò xo dài

const waveScene: SceneDef = {
  floor: true,
  dist: 6.6,
  target: [0, 1.2, 0],
  orbit: () => [8, 14],
  setup: (k: Kit) => {
    const root = group(k);
    const bench = box(7.4, 0.08, 1.1, WOOD, {roughness: 0.7});
    bench.position.y = 0.04;
    root.add(bench);
    // máy rung: đế + thân + cần rung (đầu cần là vật cầm)
    const driver = new THREE.Group();
    const body = box(0.5, 0.5, 0.5, '#3E4249', {metalness: 0.4, roughness: 0.45});
    body.position.set(X0 - 0.45, 0.33, 0);
    const dial = cyl(0.08, 0.04, '#C8A23A', {metalness: 0.6});
    dial.rotation.x = Math.PI / 2;
    dial.position.set(X0 - 0.45, 0.4, 0.27);
    const rod = cyl(0.025, 1, STEEL, {metalness: 0.85});
    const head = box(0.18, 0.14, 0.18, '#6F7783', {metalness: 0.6, roughness: 0.35});
    const hg = grip('#FF8A4C', 0.18);
    hg.position.set(-0.05, 0.28, 0);
    head.add(hg);
    driver.add(body, dial, rod, head);
    root.add(driver);
    // giá kẹp đầu dây bên phải (và bên trái khi sóng dừng)
    const clampR = box(0.16, CY + 0.2, 0.3, '#6F7783', {metalness: 0.5});
    clampR.position.set(X0 + 10 * KX + 0.08, (CY + 0.2) / 2, 0);
    const clampL = box(0.16, CY + 0.2, 0.3, '#6F7783', {metalness: 0.5});
    clampL.position.set(X0 - 0.08, (CY + 0.2) / 2, 0);
    root.add(clampR, clampL);
    // dây, hạt trên dây, nút sóng dừng, đường bao
    const rope = k.line('#B08D57', 5, []);
    const beads = swarm(39, 0.035, '#2459C9');
    const nodes = swarm(24, 0.06, '#D9481C');
    const env = k.line('#A39E93', 1.2, [], true);
    const track = swarm(1, 0.07, '#D9481C', {emissive: '#D9481C', emissiveIntensity: 0.4});
    const lamBar = k.line('#C2751A', 2.2, [], true);
    root.add(rope, beads, nodes, env, track, lamBar);
    const travelArrow = k.arrow('#2E7D32', 0.025);
    root.add(travelArrow.obj);
    // lò xo dài: các vòng dao động dọc theo dây
    const rings = new THREE.InstancedMesh(new THREE.TorusGeometry(0.26, 0.018, 8, 28).rotateY(Math.PI / 2), mat('#FFFFFF', {metalness: 0.6, roughness: 0.3}), NR + 1);
    rings.castShadow = true;
    rings.frustumCulled = false;
    root.add(rings);
    const piston = cyl(0.3, 0.06, '#6F7783', {metalness: 0.6});
    piston.rotation.z = Math.PI / 2;
    const pg = grip('#FF8A4C', 0.18);
    pg.position.set(0, 0, -0.45);
    piston.add(pg);
    root.add(piston);
    const tmp = new THREE.Object3D();
    const col = new THREE.Color();
    const tLam = k.label('λ', '#C2751A');
    const tHint = k.label('', '#4B5058', true);
    const tNote = k.label('', '#4B5058', true);
    let mode = 'travel';
    let amp = 0.6;
    // kéo tương đối (đầu cần rung đang chạy lên xuống nên không lấy vị trí tuyệt đối): kéo lên / sang phải tăng biên độ, 0,6 đơn vị cảnh ứng với 1 m
    const st = {a0: 0, at: null as THREE.Vector3 | null};
    const spec = {
      plane: new THREE.Plane(new THREE.Vector3(0, 0, 1), 0),
      onStart: () => Object.assign(st, {a0: amp, at: null}),
      onMove: (pt: THREE.Vector3) => {
        if (!st.at) return void (st.at = pt.clone());
        const d = mode === 'long' ? pt.x - st.at.x : pt.y - st.at.y;
        k.set('A', snap(clamp(st.a0 + d / 0.6, 0.2, 1), 0.1));
      },
    };
    k.drag(driver, spec);
    k.drag(piston, spec);

    return ({p, t, s}) => {
      mode = s.mode === 'standing' || s.mode === 'long' ? s.mode : 'travel';
      amp = p.A;
      const {lam, f} = waveOf(p, mode);
      const kk = (2 * Math.PI) / lam;
      const w = 2 * Math.PI * f;
      const long = mode === 'long';
      rope.visible = beads.visible = !long;
      rings.visible = piston.visible = long;
      driver.visible = mode !== 'long';
      body.visible = dial.visible = rod.visible = mode === 'travel';
      clampL.visible = mode === 'standing';
      nodes.visible = env.visible = mode === 'standing';
      track.visible = lamBar.visible = travelArrow.obj.visible = mode === 'travel';
      tLam(null);
      if (long) {
        const am = Math.min(p.A * 0.5, 0.9 / kk);
        for (let i = 0; i <= NR; i++) {
          const x = (i / NR) * 10;
          const q = longitudinal(am, kk, w, x, t);
          tmp.position.set(X0 + (x + q.s) * KX, CY, 0);
          tmp.updateMatrix();
          rings.setMatrixAt(i, tmp.matrix);
          rings.setColorAt(i, col.set(q.squeeze > 0.5 ? '#D9481C' : q.squeeze < -0.5 ? '#9DB4E8' : '#2459C9'));
        }
        rings.instanceMatrix.needsUpdate = true;
        if (rings.instanceColor) rings.instanceColor.needsUpdate = true;
        piston.position.set(X0 + longitudinal(am, kk, w, 0, t).s * KX - 0.06, CY, 0);
        tHint(piston.position.clone().add(V(0, 0.55, 0)), root, 'kéo pít-tông sang phải → biên độ lớn hơn');
        tNote(V(0, CY - 0.8, 0.3), root, 'đỏ: chỗ nén · xanh nhạt: chỗ dãn · mỗi vòng chỉ dao động quanh chỗ của nó');
        k.caption(`Sóng dọc: phần tử dao động theo phương truyền · λ = v/f = ${f2(lam)} m\nKéo pít-tông sang phải / trái: biên độ A = ${f1(p.A)} m, chỗ nén chỗ dãn rõ hơn`);
        return;
      }
      const sm = standingMode(10, lam);
      const yAt = (x: number) => (mode === 'travel' ? p.A * Math.sin(kk * x - w * t) : standingU(p.A, 10, sm.n, w, x, t));
      const pts: number[] = [];
      for (let i = 0; i <= 160; i++) {
        const x = (i / 160) * 10;
        pts.push(X0 + x * KX, CY + yAt(x) * KY, 0);
      }
      setLine(rope, pts);
      for (let i = 1; i < 40; i++) beads.at(i - 1, X0 + i * 0.25 * KX, CY + yAt(i * 0.25) * KY, 0.03);
      beads.flush(39);
      if (mode === 'travel') {
        const y0 = CY + yAt(0) * KY;
        head.position.set(X0 - 0.1, y0, 0);
        rod.scale.y = Math.max(0.05, y0 - 0.58);
        rod.position.set(X0 - 0.1, 0.58 + rod.scale.y / 2, 0);
        track.at(0, X0 + 2.5 * KX, CY + yAt(2.5) * KY, 0.05);
        track.flush(1);
        const ph = (w * t) / (2 * Math.PI) + 0.25;
        const c0 = (ph - Math.floor(ph) + 1) * lam;
        const c1 = c0 + lam <= 10 ? c0 : c0 - lam;
        lamBar.visible = c1 + lam <= 10;
        const ya = CY + p.A * KY + 0.25;
        const xa = X0 + c1 * KX;
        const xb = X0 + (c1 + lam) * KX;
        setLine(lamBar, [xa, ya, 0, xb, ya, 0, xa, ya - 0.08, 0, xa, ya + 0.08, 0, xb, ya - 0.08, 0, xb, ya + 0.08, 0]);
        tLam(lamBar.visible ? V((xa + xb) / 2, ya + 0.18, 0) : null, root, `λ = ${f2(waveReal(p, mode).lam)} m`);
        travelArrow.set(V(1.6, 0.35, 0.4), V(2.6, 0.35, 0.4));
        tHint(head.position.clone().add(V(0, 0.5, 0)), root, 'cầm máy rung, kéo lên → biên độ lớn hơn');
        tNote(V(2.1, 0.2, 0.6), root, 'chiều truyền · chấm đỏ chỉ lên xuống');
        k.caption(`Sóng ngang: λ = v/f = ${f2(p.v)} / ${f2(f)} = ${f2(lam)} m · T = ${f2(1 / f)} s\nCầm máy rung kéo lên / xuống: biên độ A = ${f1(p.A)} m, bước sóng không đổi`);
        return;
      }
      // sóng dừng: cần rung ở đầu trái gần như là nút, vẫn cầm được để đặt biên độ
      let n = 0;
      for (let i = 0; i <= sm.n; i++) nodes.at(n++, X0 + i * (sm.lam / 2) * KX, CY, 0.04);
      nodes.flush(n);
      const e: number[][] = [];
      for (const sg of [1, -1]) for (let i = 0; i <= 100; i++) e.push([X0 + (i / 10) * KX, CY + sg * standingU(p.A, 10, sm.n, 0, i / 10, 0) * KY, 0]);
      const segs: number[] = [];
      for (let i = 0; i < e.length - 1; i += 2) if (i !== 100) segs.push(...e[i], ...e[i + 1]);
      setLine(env, segs);
      head.position.set(X0 - 0.1, CY + 0.3, 0);
      tHint(head.position.clone().add(V(0, 0.45, 0)), root, 'kéo lên → biên độ bụng lớn hơn');
      tNote(V(0, CY - p.A * KY - 0.35, 0), root, `chấm đỏ: nút · ${sm.n} bụng · L = ${sm.n}·λ/2`);
      k.caption(`Sóng dừng: dây 10 m hai đầu cố định, λ = ${f2(sm.lam)} m, khoảng cách hai nút ${f2(sm.lam / 2)} m\nBiên độ bụng 2A = ${f1(2 * p.A)} m (cầm núm cam trên giá trái kéo lên / xuống)`);
    };
  },
};

// ------------------------------------------------------------------ 4. dao động kí
const D = 0.19; // cạnh một ô trên màn hình
const SW = 10 * D;
const SH = 8 * D;
const ZF = 0.8; // mặt trước máy
const SC = V(-0.55, 1.3, ZF + 0.012); // tâm màn hình
const KNOB_V = V(0.85, 1.75, ZF);
const KNOB_T = V(1.55, 1.75, ZF);
const TD_MIN = 0.1;
const TD_MAX = 5;
const VD_MIN = 0.5;
const VD_MAX = 5;

function knob(color: string, r = 0.17): THREE.Group & {pointer: THREE.Object3D} {
  const g = new THREE.Group();
  const skirt = cyl(r, 0.08, '#2B2D31', {roughness: 0.5}, 36);
  skirt.rotation.x = Math.PI / 2;
  skirt.position.z = 0.04;
  const capM = cyl(r * 0.62, 0.05, color, {metalness: 0.5, roughness: 0.35}, 32);
  capM.rotation.x = Math.PI / 2;
  capM.position.z = 0.1;
  const rot = new THREE.Group();
  const line = box(0.025, r * 0.85, 0.012, '#F4F1EA');
  line.position.set(0, r * 0.48, 0.13);
  rot.add(skirt, capM, line);
  g.add(rot);
  return Object.assign(g, {pointer: rot});
}
/** vạch quanh núm, −135° … +135° */
function dialTicks(c: THREE.Vector3, r: number): number[] {
  const out: number[] = [];
  for (let i = 0; i <= 10; i++) {
    const b = rad(-135 + 27 * i);
    const r1 = r + (i % 5 ? 0.04 : 0.06);
    out.push(c.x + Math.sin(b) * (r + 0.015), c.y + Math.cos(b) * (r + 0.015), c.z + 0.002, c.x + Math.sin(b) * r1, c.y + Math.cos(b) * r1, c.z + 0.002);
  }
  return out;
}

const scopeScene: SceneDef = {
  floor: true,
  dist: 4.4,
  target: [0.1, 1.25, 0],
  orbit: () => [10, 8],
  setup: (k: Kit) => {
    const root = group(k);
    const shell = box(3.6, 2.2, 1.6, '#D9D6CF', {roughness: 0.55});
    shell.position.set(0.1, 1.3, 0);
    const front = box(3.5, 2.1, 0.02, '#E6E3DC', {roughness: 0.6});
    front.position.set(0.1, 1.3, ZF + 0.005);
    root.add(shell, front);
    for (const x of [-1.5, 1.7]) for (const z of [-0.6, 0.6]) {
      const ft = cyl(0.08, 0.2, '#2B2823');
      ft.position.set(x, 0.1, z);
      root.add(ft);
    }
    const handle = shadow(new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.04, 10, 32, Math.PI), mat('#4B5058', {roughness: 0.5})));
    handle.position.set(0.1, 2.4, 0);
    root.add(handle);
    const bezel = box(SW + 0.3, SH + 0.3, 0.05, '#2B2D31', {roughness: 0.4});
    bezel.position.set(SC.x, SC.y, ZF + 0.02);
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(SW + 0.06, SH + 0.06), new THREE.MeshStandardMaterial({color: '#06140D', emissive: '#0B2418', emissiveIntensity: 0.6, roughness: 0.15, metalness: 0.2}));
    screen.position.set(SC.x, SC.y, ZF + 0.046);
    root.add(bezel, screen);
    const z = ZF + 0.05;
    // lưới 10 × 8 ô, vạch chia phụ 0,2 ô trên hai trục giữa
    const grid: number[] = [];
    const L = SC.x - SW / 2;
    const B = SC.y - SH / 2;
    for (let i = 0; i <= 10; i++) grid.push(L + i * D, B, z, L + i * D, B + SH, z);
    for (let j = 0; j <= 8; j++) grid.push(L, B + j * D, z, L + SW, B + j * D, z);
    for (let i = 0; i <= 50; i++) grid.push(L + (i * D) / 5, SC.y - (i % 5 ? 0.012 : 0.022), z, L + (i * D) / 5, SC.y + (i % 5 ? 0.012 : 0.022), z);
    for (let j = 0; j <= 40; j++) grid.push(SC.x - (j % 5 ? 0.012 : 0.022), B + (j * D) / 5, z, SC.x + (j % 5 ? 0.012 : 0.022), B + (j * D) / 5, z);
    root.add(fade(k.line('#2E6B4C', 1, grid, true), 0.9));
    const glow = fade(k.line('#3BFF8A', 7, []), 0.22);
    const trace = k.line('#D8FFE6', 2, []);
    root.add(glow, trace);
    // núm thang đo, núm vị trí, nút nguồn, ổ BNC và dây đo
    const kV = knob('#C8A23A');
    kV.position.copy(KNOB_V);
    const kT = knob('#5D8FD8');
    kT.position.copy(KNOB_T);
    const tg = grip('#FF8A4C', 0.07);
    tg.position.set(0, 0, 0.16);
    kT.add(tg);
    root.add(kV, kT, k.line('#3E3B35', 1.2, [...dialTicks(KNOB_V, 0.17), ...dialTicks(KNOB_T, 0.17)], true));
    for (const x of [KNOB_V.x, KNOB_T.x]) {
      const kp = knob('#2B2D31', 0.09);
      kp.position.set(x, 1.15, ZF);
      root.add(kp);
    }
    const power = box(0.26, 0.14, 0.06, '#2B2D31');
    power.position.set(0.95, 0.62, ZF + 0.03);
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 8), new THREE.MeshStandardMaterial({color: '#3BFF8A', emissive: '#3BFF8A', emissiveIntensity: 1.2}));
    led.position.set(1.15, 0.62, ZF + 0.04);
    const bnc = cyl(0.08, 0.1, '#C9CED6', {metalness: 0.9, roughness: 0.25});
    bnc.rotation.x = Math.PI / 2;
    bnc.position.set(1.5, 0.66, ZF + 0.05);
    const plug = cyl(0.06, 0.22, '#2B2823');
    plug.rotation.x = Math.PI / 2;
    plug.position.set(1.5, 0.66, ZF + 0.2);
    const cable = shadow(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(1.5, 0.66, ZF + 0.3), V(1.55, 0.4, ZF + 0.6), V(1.9, 0.06, ZF + 0.9), V(2.6, 0.04, ZF + 0.8)]), 40, 0.025, 8), mat('#1D1B16', {roughness: 0.6})));
    root.add(power, led, bnc, plug, cable);
    const tVd = k.label('VOLTS/DIV', '#3E3B35', true, 10);
    const tTd = k.label('TIME/DIV', '#3E3B35', true, 10);
    const tV = k.label('', '#1D1B16', true, 11);
    const tT = k.label('', '#1D1B16', true, 11);
    const sCh = k.label('', '#8CF5B6', true, 10);
    const sTd = k.label('', '#8CF5B6', true, 10);
    const tCh = k.label('CH1', '#3E3B35', true, 10);
    const tPow = k.label('POWER', '#3E3B35', true, 9);
    const tHint = k.label('vặn núm TIME/DIV', '#4B5058', true);
    k.drag(kT, {
      plane: new THREE.Plane(new THREE.Vector3(0, 0, 1), -(ZF + 0.12)),
      onMove: (pt) => {
        const dx = pt.x - KNOB_T.x;
        const dy = pt.y - KNOB_T.y;
        if (Math.hypot(dx, dy) < 0.04) return;
        const a = deg(Math.atan2(dx, dy)); // 0° = thẳng lên, dương theo chiều kim đồng hồ
        const frac = clamp((a + 135) / 270, 0, 1);
        k.set('td', Math.round((TD_MIN + frac * (TD_MAX - TD_MIN)) * 10) / 10);
      },
    });

    return ({p}) => {
      const pts: number[] = [];
      for (let i = 0; i <= 500; i++) {
        const x = (i / 500) * SW;
        const tMs = (x / D) * p.td;
        const v = p.A * Math.sin(2 * Math.PI * p.f * (tMs / 1000));
        pts.push(L + x, clamp(SC.y + (v / p.vd) * D, B + 0.005, B + SH - 0.005), z + 0.004);
      }
      setLine(glow, pts);
      setLine(trace, pts);
      const ang = (v: number, a: number, b: number) => rad(-135 + 270 * clamp((v - a) / (b - a), 0, 1));
      kV.pointer.rotation.z = -ang(p.vd, VD_MIN, VD_MAX);
      kT.pointer.rotation.z = -ang(p.td, TD_MIN, TD_MAX);
      tVd(KNOB_V.clone().add(V(0, 0.33, 0.02)), root);
      tTd(KNOB_T.clone().add(V(0, 0.33, 0.02)), root);
      tV(KNOB_V.clone().add(V(-0.3, -0.22, 0.02)), root, `${f1(p.vd)} V`);
      tT(KNOB_T.clone().add(V(0.32, -0.22, 0.02)), root, `${f1(p.td)} ms`);
      sCh(V(L + 0.35, B + 0.08, z), root, `CH1 ${f1(p.vd)} V/div`);
      sTd(V(L + SW - 0.3, B + 0.08, z), root, `${f1(p.td)} ms/div`);
      tCh(V(1.5, 0.86, ZF + 0.02), root);
      tPow(V(0.95, 0.45, ZF + 0.02), root);
      tHint(KNOB_T.clone().add(V(0, -0.55, 0.1)), root);
      const T = 1000 / p.f;
      const div = T / p.td;
      const over = p.A / p.vd > 4 ? ' · vượt màn hình!' : '';
      k.caption(`Một chu kì chiếm ${f2(div)} ô × ${f1(p.td)} ms/ô = ${f2(T)} ms (f = ${f1(p.f, 0)} Hz) · U đỉnh–đỉnh ${f2((2 * p.A) / p.vd)} ô × ${f1(p.vd)} V/ô = ${f2(2 * p.A)} V${over}\nVặn núm TIME/DIV: thang nhỏ thì một chu kì trải nhiều ô hơn`);
    };
  },
};

// ------------------------------------------------------------------ 5. sai số phép đo
const KC = 0.4; // đơn vị cảnh mỗi cm trên thước
const R0 = -2.4; // vạch 0
const XV = (v: number) => (v - 10) * 3.4; // trục số phóng to quanh 10 cm trên bảng ghi
const PZ = -1.15; // bảng ghi kết quả
const PY = 0.35;

const measureScene: SceneDef = {
  floor: true,
  dist: 6.2,
  target: [0, 1.0, -0.2],
  orbit: () => [0, 38],
  setup: (k: Kit) => {
    const root = group(k);
    const ruler = box(12 * KC + 0.4, 0.05, 0.7, '#F3E7C6', {roughness: 0.5});
    ruler.position.set(R0 + 6 * KC, 0.025, 0.2);
    const ridge = box(12 * KC + 0.4, 0.08, 0.06, '#E2D2A8');
    ridge.position.set(R0 + 6 * KC, 0.04, -0.12);
    root.add(ruler, ridge);
    const ticks = k.line('#2B2823', 1.2, [], true);
    root.add(ticks);
    const nums = Array.from({length: 13}, (_, i) => k.label(String(i), '#2B2823', true, 10));
    // thanh kim loại cần đo (dài thật 10 cm) và chặn đầu ở vạch 0
    const stop = box(0.06, 0.16, 0.5, '#6F7783', {metalness: 0.5});
    stop.position.set(R0 - 0.03, 0.1, 0.3);
    const bar = new THREE.Group();
    const rod = cyl(0.1, 1, BRASS, {metalness: 0.8, roughness: 0.3}, 28);
    rod.rotation.z = Math.PI / 2;
    const bg = grip('#FF8A4C', 0.18);
    bg.position.y = 0.3;
    bar.add(rod, bg);
    root.add(stop, bar);
    // kính lúp trên đầu đọc
    const lens = new THREE.Group();
    const lensRim = shadow(new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.025, 10, 40), mat('#2B2823', {roughness: 0.4})));
    const glass = new THREE.Mesh(new THREE.CircleGeometry(0.21, 40), new THREE.MeshStandardMaterial({color: '#DDEFFF', transparent: true, opacity: 0.25, roughness: 0.05, metalness: 0.1, depthWrite: false}));
    const lensH = cyl(0.025, 0.35, '#2B2823');
    lensH.rotation.z = Math.PI / 2;
    lensH.position.x = 0.38;
    lens.add(lensRim, glass, lensH);
    lens.rotation.x = -Math.PI / 2.6;
    root.add(lens);
    // bảng ghi các lần đo
    const board = box(7.6, 1.45, 0.06, '#FBF9F4', {roughness: 0.7});
    board.position.set(0, PY + 0.72, PZ - 0.04);
    const boardFoot = box(7.6, 0.08, 0.4, DARK_WOOD);
    boardFoot.position.set(0, 0.04, PZ - 0.04);
    root.add(board, boardFoot);
    const axis: number[] = [XV(9.4), PY + 0.25, PZ, XV(10.6), PY + 0.25, PZ];
    for (let i = 0; i <= 6; i++) axis.push(XV(9.4 + i * 0.2), PY + 0.21, PZ, XV(9.4 + i * 0.2), PY + 0.29, PZ);
    root.add(k.line('#2B2823', 1.6, axis, true));
    const axTags = Array.from({length: 7}, (_, i) => [k.label(f1(9.4 + i * 0.2), '#78716C', true, 10), V(XV(9.4 + i * 0.2), PY + 0.08, PZ)] as const);
    const dots = swarm(30, 0.055, '#2459C9');
    root.add(dots);
    const trueLine = k.line('#2E7D32', 2.6, [XV(10), PY + 0.18, PZ + 0.01, XV(10), PY + 1.3, PZ + 0.01], true);
    const meanLine = k.line('#D9481C', 2.2, [], true);
    const band = new THREE.Mesh(new THREE.BoxGeometry(1, 0.1, 0.01), new THREE.MeshStandardMaterial({color: '#EA580C', transparent: true, opacity: 0.35}));
    root.add(trueLine, meanLine, band);
    const tTrue = k.label('giá trị đúng 10 cm', '#2E7D32', true, 10);
    const tMean = k.label('Ā', '#D9481C');
    const tBand = k.label('', '#C2751A', true, 10);
    const tRead = k.label('', '#1D1B16', true, 11);
    const tHint = k.label('nhấc thanh lên, đặt lại = đo thêm một lần', '#4B5058', true);
    let lifted = false;
    let n = 8;
    k.drag(bar, {
      plane: new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.3),
      onStart: () => void (lifted = true),
      onMove: (pt) => bar.position.set(pt.x, 0.3, pt.z),
      onEnd: () => {
        lifted = false;
        k.set('n', n >= 30 ? 3 : n + 1);
      },
    });

    return ({p}) => {
      n = Math.round(p.n);
      const vals = measurements(10, p.res, n, p.sd);
      const raw = measurementsRaw(10, n, p.sd)[n - 1];
      const st = measureStats(vals, p.res);
      // vạch thước theo độ chia nhỏ nhất (dưới 1 mm vẽ vạch mm, nhãn ghi rõ độ chia)
      const step = Math.max(p.res, 0.1);
      const tk: number[] = [];
      for (let i = 0; i * step <= 12 + 1e-9; i++) {
        const v = i * step;
        const whole = Math.abs(v - Math.round(v)) < 1e-6;
        const half = Math.abs(v * 2 - Math.round(v * 2)) < 1e-6;
        const h = whole ? 0.24 : half ? 0.16 : 0.1;
        tk.push(R0 + v * KC, 0.052, 0.55, R0 + v * KC, 0.052, 0.55 - h);
      }
      setLine(ticks, tk);
      nums.forEach((f, i) => f(V(R0 + i * KC, 0.06, 0.2), root));
      if (!lifted) {
        bar.position.set(R0 + (raw * KC) / 2, 0.12, 0.35);
        rod.scale.y = raw * KC;
      }
      const end = R0 + raw * KC;
      lens.position.set(end, 0.55, 0.45);
      lens.visible = !lifted;
      // các lần đo xếp chồng trên trục số
      const counts = new Map<number, number>();
      vals.forEach((v, i) => {
        const key = Math.round(v * 1000);
        const c = counts.get(key) ?? 0;
        counts.set(key, c + 1);
        dots.at(i, clamp(XV(v), XV(9.4), XV(10.6)), PY + 0.36 + Math.min(c, 9) * 0.12, PZ + 0.02);
      });
      dots.flush(vals.length);
      const xm = XV(st.mean);
      setLine(meanLine, [xm, PY + 0.18, PZ + 0.015, xm, PY + 1.3, PZ + 0.015]);
      const b0 = Math.max(XV(9.4), XV(st.mean - st.total));
      const b1 = Math.min(XV(10.6), XV(st.mean + st.total));
      band.scale.x = Math.max(0.01, b1 - b0);
      band.position.set((b0 + b1) / 2, PY + 0.12, PZ + 0.02);
      tTrue(V(XV(10) + 1.1, PY + 1.25, PZ), root);
      tMean(V(xm - 1.0, PY + 1.25, PZ), root, `Ā = ${f3(st.mean)} cm`);
      tBand(V(b1 + 0.6, PY + 0.12, PZ), root, 'Ā ± ΔA');
      for (const [f, at] of axTags) f(at, root);
      tRead(V(end + 0.9, 0.55, 0.6), root, `lần ${n}: ${f2(vals[n - 1])} cm`);
      tHint(V(R0 + 5 * KC, 0.05, 1.05), root);
      k.caption(`Lần đo thứ ${n}: đọc ${f2(vals[n - 1])} cm · Ā = ${f3(st.mean)} cm, ΔA = ${f3(st.dA)} + ${f3(p.res / 2)} (dụng cụ) = ${f3(st.total)} cm, δ = ${f2(100 * st.rel)} %\nNhấc thanh khỏi thước rồi đặt lại: thêm một lần đo (quá 30 lần thì bắt đầu lại từ 3)`);
    };
  },
};

export const PHYS_GRIP_SCENES: Record<string, SceneDef> = {
  PHYS_FORCE_COMPOSITION: forceScene,
  PHYS_RELATIVE_VELOCITY: riverScene,
  PHYS_WAVE_MECH: waveScene,
  PHYS_OSCILLOSCOPE: scopeScene,
  PHYS_MEASUREMENT_ERROR: measureScene,
};
