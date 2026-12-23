'use client';

import React, {useMemo} from 'react';
import * as THREE from 'three';
import {armIK, blockersToRemove, type AssemblyKind, type AssemblySpec} from '../../utils/lab/hands/assembly';
import {holdingMessage} from '../../utils/lab/hands/fasteners';
import {toolKit} from './HandsAssemblyTools';
import {dressMachine} from './HandsMachines';
import {benchTop, handPointers, labRoom, type HandsInput} from './handsKit';
import {V, about, buildDrone, buildEngine, buildPC, part, solid, xCyl, xRing, type Built, type Model} from './handsModels';
import {rimLight} from './rimLight';
import {Stage3D, type SceneDef} from './Stage3D';

/** Trạng thái bài tháo lắp dùng chung giữa bảng điều khiển React và cảnh 3D. */
export interface AssemblyLive {
  kind: AssemblyKind;
  spec: AssemblySpec;
  /** các chi tiết đang nằm trên khay (đã tháo / chưa lắp) */
  off: ReadonlySet<string>;
  /** hiện tên mọi chi tiết */
  names: boolean;
  /** đã đạt yêu cầu bài: động cơ chạy thử */
  run: boolean;
  /** tháo hoặc lắp một chi tiết theo luật thứ tự; false = bị cản (bảng điều khiển đã báo lí do) */
  attempt: (id: string) => boolean;
  /** chi tiết đang cầm hoặc đang trỏ vào, để bảng điều khiển hiện vai trò của nó */
  focus: (id: string | null) => void;
  /** vít / bu-lông / phe đang giữ từng chi tiết (true = đang siết chặt); cảnh đọc mỗi khung hình */
  screws: Record<string, boolean[]>;
  setScrew: (id: string, idx: number, tight: boolean) => void;
  /** nhắc người làm; `mistake` = tính thêm một lần sai thao tác */
  warn: (text: string, mistake?: boolean) => void;
  /** dụng cụ đang cầm và gợi ý đang hiện, để bảng điều khiển hiện thẻ dụng cụ; null = đã đặt xuống */
  tool: (info: {name: string; use: string; hint: string} | null) => void;
}

const HOLD = 0.6;
const deg = (r: number) => `${Math.round((r * 180) / Math.PI)}°`;

// ------------------------------------------------------------------ động cơ không đồng bộ 3 pha (mô hình cắt bổ)
function buildMotor(scene: THREE.Scene): Record<string, Built> {
  const C = V(-0.3, 0.58, -1.0);
  const at = (dx: number, dy = 0) => V(C.x + dx, C.y + dy, C.z);
  const paint = {metal: 0.35, rough: 0.42};
  const steel = {metal: 0.9, rough: 0.28};
  const body = new THREE.Group();
  body.position.copy(C);
  scene.add(body);
  // vỏ và stato cắt một phần tư phía trước-trên để nhìn thấy bên trong từ góc camera
  const cut = (r: number, len: number, open: boolean) => new THREE.CylinderGeometry(r, r, len, 48, 1, open, 0.4 * Math.PI, 1.55 * Math.PI).rotateZ(Math.PI / 2);
  solid(body, new THREE.BoxGeometry(2.0, 0.08, 1.25), '#4A515A', {...paint, y: -0.54});
  for (const sx of [-1, 1]) solid(body, new THREE.BoxGeometry(0.22, 0.2, 1.05), '#27527A', {...paint, x: sx * 0.42, y: -0.42});
  solid(body, cut(0.42, 1.3, true), '#2C5E8C', {...paint, side: THREE.DoubleSide});
  for (let i = 0; i < 13; i++) solid(body, cut(0.465, 0.035, false), '#2C5E8C', {...paint, x: -0.54 + i * 0.09});
  solid(body, cut(0.37, 1.0, true), '#7E848C', {metal: 0.6, rough: 0.5, side: THREE.DoubleSide});
  for (const sx of [-1, 1]) solid(body, xRing(0.33, 0.05), '#C8722A', {metal: 0.5, rough: 0.45, x: sx * 0.55});
  solid(body, new THREE.BoxGeometry(0.42, 0.16, 0.38), '#27527A', {...paint, y: 0.49});

  const P: Record<string, Built> = {
    cowl: part(scene, at(-0.95), V(-3.0, 0.45, 0.55)),
    fan: part(scene, at(-0.9), V(-2.25, 0.36, 0.55), {spin: true}),
    rear_shield: part(scene, at(-0.72), V(-1.55, 0.43, 0.55)),
    rear_bearing: part(scene, at(-0.58), V(-0.95, 0.14, 0.55)),
    front_bearing: part(scene, at(0.58), V(-0.45, 0.14, 0.55)),
    front_shield: part(scene, at(0.72), V(0.15, 0.43, 0.55)),
    pulley: part(scene, at(1.22), V(0.9, 0.27, 0.55), {spin: true}),
    box_cover: part(scene, at(0, 0.6), V(1.6, 0.03, 0.55)),
    rotor: part(scene, at(0), V(-0.6, 0.3, 1.55), {spin: true}),
  };
  solid(P.cowl.obj, new THREE.CylinderGeometry(0.45, 0.45, 0.22, 40, 1, true).rotateZ(Math.PI / 2), '#1F2A36', {...paint, side: THREE.DoubleSide});
  solid(P.cowl.obj, xCyl(0.45, 0.45, 0.02), '#1F2A36', {...paint, x: -0.11});
  solid(P.fan.obj, xCyl(0.09, 0.09, 0.1, 20), '#E9E4D8', {rough: 0.5});
  for (let i = 0; i < 7; i++) {
    const a = (i * 2 * Math.PI) / 7;
    solid(P.fan.obj, new THREE.BoxGeometry(0.02, 0.26, 0.11), '#E9E4D8', {rough: 0.5, y: 0.21 * Math.cos(a), z: 0.21 * Math.sin(a)}).rotation.x = a;
  }
  solid(P.rear_shield.obj, xCyl(0.36, 0.43, 0.14), '#27527A', paint);
  solid(P.front_shield.obj, xCyl(0.43, 0.36, 0.14), '#27527A', paint);
  for (const b of [P.rear_bearing, P.front_bearing]) {
    solid(b.obj, xRing(0.105, 0.035), '#D5D9DE', steel);
    solid(b.obj, xRing(0.07, 0.012), '#3A3F47', {rough: 0.6});
  }
  solid(P.pulley.obj, xCyl(0.27, 0.27, 0.12), '#B9BEC5', steel);
  // vấu màu trên vành puli: nhìn từ trên xuống vẫn thấy rõ đang quay
  for (let i = 0; i < 3; i++) {
    const a = (i * 2 * Math.PI) / 3;
    solid(P.pulley.obj, new THREE.BoxGeometry(0.13, 0.05, 0.12), '#D9481C', {y: 0.27 * Math.cos(a), z: 0.27 * Math.sin(a)}).rotation.x = a;
  }
  solid(P.box_cover.obj, new THREE.BoxGeometry(0.44, 0.05, 0.4), '#1F2A36', paint);
  solid(P.rotor.obj, xCyl(0.07, 0.07, 2.3, 20), '#B9BEC5', {...steel, x: 0.17});
  solid(P.rotor.obj, xCyl(0.29, 0.29, 0.9), '#A9AEB6', {metal: 0.75, rough: 0.4});
  for (const sx of [-1, 1]) solid(P.rotor.obj, xCyl(0.3, 0.3, 0.06), '#DADDE2', {...steel, x: sx * 0.48});
  // thanh dẫn của lồng sóc
  for (let i = 0; i < 18; i++) {
    const a = (i * 2 * Math.PI) / 18;
    solid(P.rotor.obj, new THREE.BoxGeometry(0.9, 0.012, 0.03), '#5F6770', {metal: 0.6, y: 0.292 * Math.cos(a), z: 0.292 * Math.sin(a)}).rotation.x = a;
  }
  return P;
}

// ------------------------------------------------------------------ cánh tay robot 3 bậc tự do
/** cánh tay robot phóng 1,3 lần (servo chỉ ~35 px khó chụm): mọi hằng số động học nhân theo, nên động học ngược vẫn khớp hình */
export const ROBOT_SCALE = 1.3;
const RS = ROBOT_SCALE;
const ARM = {base: V(-0.3, 0, -1.0), shoulderY: 0.62 * RS, elbowY: 1.22 * RS, l1: 0.6 * RS, l2: 1.0 * RS};

function buildRobot(scene: THREE.Scene): Record<string, Built> {
  const B = ARM.base;
  const at = (dx: number, dy: number, dz = 0) => V(B.x + dx * RS, B.y + dy * RS, B.z + dz * RS);
  const atY = (dx: number, y: number, dz = 0) => V(B.x + dx * RS, y, B.z + dz * RS); // y đã tính theo tỉ lệ (ARM.elbowY)
  const servo = '#1E2A4A';
  const alu = {metal: 0.7, rough: 0.35};
  solid(scene, new THREE.BoxGeometry(1.7 * RS, 0.08 * RS, 1.2 * RS), '#2B2F36', {rough: 0.5, x: B.x, y: 0.04 * RS, z: B.z});
  const P: Record<string, Built> = {
    base_servo: part(scene, at(0, 0.22), V(-3.3, 0.14 * RS, 0.7), {stage: 0, scale: RS}),
    turntable: part(scene, at(0, 0.4), V(-2.6, 0.03 * RS, 0.7), {stage: 1, scale: RS}),
    shoulder_servo: part(scene, at(0, 0.57), V(-1.9, 0.14 * RS, 0.7), {stage: 1, scale: RS}),
    lower_arm: part(scene, at(0, 0.92), V(-1.2, 0.37 * RS, 0.7), {stage: 2, scale: RS}),
    elbow_servo: part(scene, atY(0, ARM.elbowY), V(-0.5, 0.12 * RS, 0.7), {stage: 2, scale: RS}),
    forearm: part(scene, atY(0.36, ARM.elbowY), V(0.2, 0.05 * RS, 0.7), {stage: 3, scale: RS}),
    gripper: part(scene, atY(0.74, ARM.elbowY), V(0.95, 0.07 * RS, 0.7), {stage: 3, scale: RS}),
    board: part(scene, at(0.52, 0.1, 0.33), V(1.65, 0.02 * RS, 0.7), {stage: 0, scale: RS}),
    battery: part(scene, at(-0.52, 0.15, 0.33), V(2.35, 0.07 * RS, 0.7), {stage: 0, scale: RS}),
  };
  solid(P.base_servo.obj, new THREE.BoxGeometry(0.3, 0.28, 0.3), servo, {rough: 0.4});
  solid(P.base_servo.obj, new THREE.CylinderGeometry(0.05, 0.05, 0.06, 16), '#E9E4D8', {y: 0.16});
  solid(P.turntable.obj, new THREE.CylinderGeometry(0.32, 0.32, 0.06, 40), '#C9CED6', alu);
  solid(P.shoulder_servo.obj, new THREE.BoxGeometry(0.3, 0.28, 0.24), servo, {rough: 0.4});
  for (const sz of [-1, 1]) {
    solid(P.lower_arm.obj, new THREE.BoxGeometry(0.1, 0.74, 0.03), '#E08A2B', {...alu, z: sz * 0.15});
    solid(P.forearm.obj, new THREE.BoxGeometry(0.62, 0.09, 0.03), '#E08A2B', {...alu, z: sz * 0.14});
    solid(P.gripper.obj, new THREE.BoxGeometry(0.2, 0.03, 0.03), '#C9CED6', {...alu, x: 0.16, z: sz * 0.07});
  }
  solid(P.lower_arm.obj, new THREE.BoxGeometry(0.08, 0.06, 0.3), '#E08A2B', alu);
  solid(P.elbow_servo.obj, new THREE.BoxGeometry(0.26, 0.24, 0.22), servo, {rough: 0.4});
  solid(P.gripper.obj, new THREE.BoxGeometry(0.16, 0.14, 0.2), servo, {rough: 0.4});
  solid(P.board.obj, new THREE.BoxGeometry(0.5, 0.03, 0.36), '#1F7A4D', {rough: 0.5});
  solid(P.board.obj, new THREE.BoxGeometry(0.14, 0.04, 0.14), '#1D1B16', {y: 0.03, x: -0.05});
  solid(P.board.obj, new THREE.BoxGeometry(0.06, 0.07, 0.24), '#1D1B16', {y: 0.04, x: 0.19});
  solid(P.battery.obj, new THREE.BoxGeometry(0.42, 0.14, 0.24), '#3A3F47', {rough: 0.5});
  solid(P.battery.obj, new THREE.BoxGeometry(0.14, 0.145, 0.245), '#E3B341', {rough: 0.5, x: -0.08});
  return P;
}

export const BUILD: Record<AssemblyKind, (s: THREE.Scene) => Model> = {motor: (s) => ({parts: buildMotor(s), wideTray: true}), robot: (s) => ({parts: buildRobot(s)}), engine: buildEngine, drone: buildDrone, pc: buildPC};

function makeDef(input: HandsInput, live: AssemblyLive): SceneDef {
  return {
    floor: true,
    room: true,
    bright: true,
    dist: 8.6, // thấy trọn hộp dụng cụ ở mép trước bàn (trước đây bị cắt ở đáy màn hình nên khó cầm tua vít)
    target: [-0.3, 0.2, 0.7],
    orbit: () => [0, 48],
    setup: (k) => {
      labRoom(k, [8.4, 5.6, -0.4, 0.1]);
      const sceneKids = new Set(k.scene.children);
      const model = BUILD[live.kind](k.scene);
      // vật đứng yên của máy (đế, khung, thùng) dựng bằng hình khối: lấy ngay sau khi dựng (trước sàn và khay) để thay bằng mô hình Blender khi nó về
      const partObjs = new Set<THREE.Object3D>(Object.values(model.parts).map((q) => q.obj));
      const scenery = k.scene.children.filter((c) => !sceneKids.has(c) && !partObjs.has(c) && ((c as THREE.Mesh).isMesh || (c as THREE.Group).isGroup));
      const robot = live.kind === 'robot';
      benchTop(k, [8.4, 5.6, -0.4, 0.1], 'wood');
      // khay đặt chi tiết
      const trayD = model.tray?.depth ?? (model.wideTray ? 2.2 : 0.9);
      solid(k.scene, new THREE.BoxGeometry(6.6, 0.02, trayD), '#CDB892', {rough: 0.9, x: -0.4, y: 0.012, z: model.tray?.z ?? (model.wideTray ? 1.05 : 0.7)});
      const built = model.parts;
      const parts = live.spec.parts.map((s) => {
        const b = built[s.id];
        const mats: THREE.MeshStandardMaterial[] = [];
        b.obj.traverse((o) => {
          const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
          if (m) mats.push(m);
        });
        b.obj.position.copy(live.off.has(s.id) ? b.tray : b.home);
        b.obj.scale.setScalar(b.scale ?? 1);
        return {...b, id: s.id, mats, label: k.label(s.name)};
      });
      type PartRt = (typeof parts)[number];
      const rim = rimLight();
      // bóng mờ đúng hình chi tiết ở chỗ lắp: thấy ngay chi tiết nằm đâu, quay hướng nào (thay cho vòng tròn chỉ chỗ)
      const ghostMat = new THREE.MeshBasicMaterial({color: '#FFE2A8', transparent: true, opacity: 0.22, depthWrite: false});
      const ghosts = new Map<PartRt, THREE.Object3D>();
      const ghostOf = (h: PartRt) => {
        let g = ghosts.get(h);
        if (!g) {
          g = h.obj.clone(true);
          const extra: THREE.Object3D[] = [];
          g.traverse((o) => {
            if (o.userData.rim) extra.push(o);
            if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).material = ghostMat;
            o.castShadow = o.receiveShadow = false;
            o.raycast = () => undefined;
          });
          extra.forEach((o) => o.removeFromParent());
          g.position.copy(h.home);
          k.scene.add(g);
          ghosts.set(h, g);
        }
        return g;
      };

      const P = handPointers(k, input, HOLD);
      const held: (PartRt | null)[] = P.ptrs.map(() => null);
      const built0 = () => live.off.size === 0;
      const looseScrews = () => Object.values(live.screws).flat().filter((tight) => !tight).length;
      const ikMode = () => (robot || !!model.tip) && built0();
      const tip = model.tip ?? V();
      const pickRay = new THREE.Raycaster();
      const pickV = new THREE.Vector2();
      const pickBox = new THREE.Box3();
      const pickAt = V();
      const roots = parts.map((q) => q.obj);
      const shown = (o: THREE.Object3D | null) => {
        for (let n = o; n; n = n.parent) if (!n.visible) return false;
        return true;
      };
      const ownerOf = (o: THREE.Object3D): PartRt | undefined => {
        for (let n: THREE.Object3D | null = o; n; n = n.parent) {
          const q = parts.find((r) => r.obj === n);
          if (q) return q;
        }
        return undefined;
      };
      const covered = (p: PartRt) => !live.off.has(p.id) && blockersToRemove(live.spec, live.off, p.id).length > 0;
      /**
       * Chi tiết dưới con trỏ. Trước hết là chi tiết có LƯỚI nằm ngay dưới con trỏ (chạm vào đâu trên chi tiết cũng cầm được: nhóm hai động cơ,
       * hai cánh có gốc toạ độ ở khoảng trống giữa chúng, nên đo theo gốc thì chạm thẳng vào động cơ vẫn trượt); không có thì chi tiết có tâm hộp bao gần nhất
       * trong tầm với. Ưu tiên chi tiết tháo được ngay vì các chi tiết lắp chồng nhau nằm sát nhau trên màn hình.
       */
      const pick = (nx: number, ny: number, reach: number): PartRt | null => {
        pickRay.setFromCamera(pickV.set(nx, ny), k.camera);
        let covers: PartRt | null = null;
        const seen = new Set<PartRt>();
        for (const h of pickRay.intersectObjects(roots, true)) {
          if (!shown(h.object)) continue;
          const q = ownerOf(h.object);
          if (!q || seen.has(q)) continue;
          seen.add(q);
          if (!covered(q)) return q;
          covers ??= q;
        }
        let best: PartRt | null = null;
        let bd = Infinity;
        for (const p of parts) {
          p.obj.updateWorldMatrix(true, false);
          pickAt.copy(pickBox.setFromObject(p.obj).getCenter(V()));
          const d = P.distAt(nx, ny, pickAt);
          if (d > reach) continue;
          const score = d + (covered(p) ? 1 : 0);
          if (score < bd) {
            bd = score;
            best = p;
          }
        }
        return best && !covered(best) ? best : covers ?? best;
      };
      /** khoảng cách trên màn hình tới chi tiết gần nhất: 0 nếu có lưới của chi tiết ngay dưới con trỏ; dùng để chi tiết thắng dụng cụ khi chi tiết gần hơn */
      const partAt = (nx: number, ny: number): number => {
        pickRay.setFromCamera(pickV.set(nx, ny), k.camera);
        if (pickRay.intersectObjects(roots, true).some((h) => shown(h.object))) return 0;
        let best = Infinity;
        for (const p of parts) {
          p.obj.updateWorldMatrix(true, false);
          best = Math.min(best, P.distAt(nx, ny, pickBox.setFromObject(p.obj).getCenter(pickAt)));
        }
        return best;
      };

      const tools = toolKit({k, P, live, parts, ik: ikMode, partAt});
      void dressMachine(live.kind, k.scene, parts, scenery, tools.reanchor);
      P.grabWhen((nx, ny) => tools.grab(nx, ny) || (ikMode() ? P.distAt(nx, ny, tip) < 0.12 : !!pick(nx, ny, 0.07)));

      let last = performance.now();
      let omega = 0;
      let angle = 0;
      let focus: string | null = null;
      const ang = {yaw: 0, a1: Math.PI / 2, a2: 0};
      const m1 = new THREE.Matrix4();
      const m2 = new THREE.Matrix4();
      const m3 = new THREE.Matrix4();
      const tmp = new THREE.Matrix4();
      const v3 = V();
      const sv = V();
      const shoulder = V(ARM.base.x, ARM.shoulderY, ARM.base.z);
      const elbow = V(ARM.base.x, ARM.elbowY, ARM.base.z);

      return () => {
        const now = performance.now();
        const dt = Math.min((now - last) / 1000, 0.05);
        last = now;
        const ease = 1 - Math.exp(-dt * 28);
        P.step(ease);
        const ik = ikMode();
        let nowFocus: string | null = null;
        let reach: THREE.Vector3 | null = null;
        for (const g of ghosts.values()) g.visible = false;

        const toolCaption = tools.step(now, dt);
        P.ptrs.forEach((p, i) => {
          if (!ik && tools.owns(i)) return; // con trỏ đang cầm dụng cụ
          if (ik) {
            held[i] = null;
            if (p.down) reach = P.onPlane(p.ndc.x, p.ndc.y, model.driveY ?? 0.25, V());
            p.hot = p.down || P.distAt(p.ndc.x, p.ndc.y, tip) < p.reach;
            return;
          }
          const hover = p.active && !held[i] ? pick(p.ndc.x, p.ndc.y, p.reach) : null;
          if (p.pressed && hover) {
            // chi tiết còn bị che: báo lí do ngay, không cho nhấc
            if (!live.off.has(hover.id) && (blockersToRemove(live.spec, live.off, hover.id).length || holdingMessage(live.kind, hover.id, live.screws[hover.id]))) live.attempt(hover.id);
            else held[i] = hover;
          }
          const h = held[i];
          if (h) {
            const near = P.distAt(p.ndc.x, p.ndc.y, h.home) < 0.16;
            if (p.released || !p.active) {
              if (p.active && near === live.off.has(h.id)) live.attempt(h.id);
              held[i] = null;
            } else {
              // gần đúng chỗ thì chi tiết tự hút vào khớp (như mặt định vị của chi tiết thật): tay run nhẹ vẫn lắp trúng
              const seat = near && live.off.has(h.id);
              h.obj.position.lerp(seat ? h.home : P.carry(p, HOLD, v3), seat ? 1 - Math.exp(-dt * 16) : ease);
              if (live.off.has(h.id)) ghostOf(h).visible = true;
            }
          }
          p.hot = !!(hover ?? h);
          nowFocus ??= (h ?? hover)?.id ?? null;
        });
        if (nowFocus !== focus) live.focus((focus = nowFocus));

        // ---- chạy thử động cơ khi đã lắp đủ
        omega += ((live.kind === 'motor' && live.run ? 12 : 0) - omega) * Math.min(1, dt * 1.2);
        angle += omega * dt;

        // ---- tay máy: tay kẹp đi theo điểm chụm; không ai điều khiển thì tự quét một cung
        const text = model.run?.({dt, now, on: live.run, target: reach});
        if (ik && robot) {
          const t = now / 1000;
          const tg: THREE.Vector3 = reach ?? V(ARM.base.x + (1.05 * RS + 0.25 * RS * Math.sin(t * 0.9)) * Math.cos(Math.sin(t * 0.5)), 0.35 * RS, ARM.base.z + (1.05 * RS + 0.25 * RS * Math.sin(t * 0.9)) * Math.sin(Math.sin(t * 0.5)) + 0.2 * RS);
          const dx = tg.x - ARM.base.x;
          const dz = tg.z - ARM.base.z;
          const sol = armIK(Math.hypot(dx, dz), tg.y - ARM.shoulderY, ARM.l1, ARM.l2);
          const f = 1 - Math.exp(-dt * 10);
          ang.yaw += (Math.atan2(-dz, dx) - ang.yaw) * f;
          ang.a1 += (sol.a1 - ang.a1) * f;
          ang.a2 += (sol.a2 - ang.a2) * f;
          about(m1.identity(), ARM.base, new THREE.Matrix4().makeRotationY(ang.yaw));
          about(m2.copy(m1), shoulder, new THREE.Matrix4().makeRotationZ(ang.a1 - Math.PI / 2));
          about(m3.copy(m2), elbow, new THREE.Matrix4().makeRotationZ(ang.a2 - ang.a1 + Math.PI / 2));
          tip.set(ARM.base.x + ARM.l2, ARM.elbowY, ARM.base.z).applyMatrix4(m3);
          k.caption(`Xoay đế θ₀ = ${deg(ang.yaw)} · vai θ₁ = ${deg(ang.a1)} · khuỷu θ₂ = ${deg(ang.a1 - ang.a2)}\nChụm tay rồi kéo trên mặt bàn (hoặc kéo tay kẹp bằng chuột)`);
        } else k.caption(text || toolCaption || (built0() ? `${live.spec.title}\n${looseScrews() ? `Đủ chi tiết, còn ${looseScrews()} vít chưa siết` : 'Đã lắp hoàn chỉnh'}` : live.spec.title));

        for (const p of parts) {
          const isHeld = held.includes(p);
          const stage = ik && robot ? [null, m1, m2, m3][p.stage ?? 0] : (built0() && p.pose) || null;
          p.obj.matrixAutoUpdate = !stage;
          if (stage) {
            p.obj.matrix.copy(stage).multiply(tmp.makeTranslation(p.home.x, p.home.y, p.home.z)).scale(sv.setScalar(p.scale ?? 1));
            p.obj.matrixWorldNeedsUpdate = true;
          } else if (!isHeld) p.obj.position.lerp(live.off.has(p.id) ? p.tray : p.home, 1 - Math.exp(-dt * 10));
          if (p.spin) p.obj.rotation.x = angle;
          const lit = isHeld || p.id === focus;
          if (lit) rim.want(p.obj);
          if (stage) v3.setFromMatrixPosition(p.obj.matrix);
          else v3.copy(p.obj.position);
          p.label(live.names || lit ? v3.setY(v3.y + 0.3) : null);
        }
        rim.step(dt);
      };
    },
  };
}

const HandsAssembly3D: React.FC<{input: HandsInput; live: AssemblyLive; onFail: () => void}> = ({input, live, onFail}) => {
  const def = useMemo(() => makeDef(input, live), [input, live]);
  return <Stage3D fill def={def} p={{}} t={0} s={{}} onFail={onFail} />;
};
export default HandsAssembly3D;
