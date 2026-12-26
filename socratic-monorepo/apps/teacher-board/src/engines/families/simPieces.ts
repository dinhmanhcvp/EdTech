import * as THREE from 'three';
import {solid} from './handsModels';
import {glassMaterial} from './labParts';

/**
 * Vật thật cho từng lựa chọn của các bài khám phá (thay cục nhựa màu cắm vào ổ): khối bán trụ, thấu kính có khung, ống kim loại,
 * kính lọc, tấm cathode, lá kim loại căng trên khung, mũi nêm, lọ mẫu, bản gel, lọ ruồi.
 * `big`: tỉ lệ khi đã tới thiết bị (ở khay bày cỡ nhỏ cho vừa bàn, đưa lại gần thiết bị thì về đúng cỡ).
 * `seat`: thiết bị tự vẽ vật đã lắp nên vật trong tay ẩn đi khi vào chỗ.
 */
export interface Piece {
  obj: THREE.Group;
  big: number;
  seat: boolean;
  /** góc quay thêm khi đã lắp (lá kim loại quay mặt về chùm hạt) */
  turn?: number;
  /** bề ngang chiếm trên khay */
  w: number;
}
const metalMat = (color: string) => new THREE.MeshStandardMaterial({color, metalness: 0.75, roughness: 0.35, side: THREE.DoubleSide});
const disc = (r: number, h: number) => new THREE.CylinderGeometry(r, r, h, 40);
const face = (geo: THREE.BufferGeometry) => geo.rotateX(Math.PI / 2 - 0.55); // ngả mặt về phía người nhìn
const vial = (g: THREE.Group, cap: string) => {
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.34, 28), glassMaterial('#DDEBF7', 0.28));
  glass.position.y = 0.17;
  g.add(glass);
  solid(g, new THREE.CylinderGeometry(0.085, 0.075, 0.09, 24), cap, {rough: 0.8, y: 0.37});
};

export function pieceOf(sim: string, pick: string, value: number, color: string): Piece | null {
  const obj = new THREE.Group();
  const out = (big = 1, seat = true, w = 0.5): Piece => ({obj, big, seat, w});
  switch (`${sim}.${pick}`) {
    case 'refraction.n': {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.1, 48, 1, false, -Math.PI / 2, Math.PI), glassMaterial(color, 0.6));
      m.position.set(0, 0.05, -0.1);
      m.castShadow = true;
      obj.add(m);
      return out(1 / 0.24, true, 0.62);
    }
    case 'lens-focal.f': {
      // thấu kính càng cong thì tiêu cự càng ngắn; D rìa dày: hai mặt lõm
      const pts: THREE.Vector2[] = [];
      const mid = value > 0 ? 0.55 / value + 0.012 : 0.012;
      const edge = value > 0 ? 0.008 : 0.055;
      for (let i = 0; i <= 12; i++) pts.push(new THREE.Vector2((i / 12) * 0.2, mid + (edge - mid) * (i / 12) ** 2));
      for (let i = 12; i >= 0; i--) pts.push(new THREE.Vector2((i / 12) * 0.2, -(mid + (edge - mid) * (i / 12) ** 2)));
      const lens = new THREE.Group();
      lens.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 48), glassMaterial(color, 0.5)));
      solid(lens, new THREE.TorusGeometry(0.205, 0.016, 10, 48).rotateX(Math.PI / 2), '#2B2F36', {metal: 0.6, rough: 0.4});
      lens.rotation.set(Math.PI / 2, 0, 0.6); // đứng trên đế, quay chéo để thấy cả độ dày rìa
      lens.position.y = 0.3;
      obj.add(lens);
      solid(obj, new THREE.CylinderGeometry(0.014, 0.014, 0.1, 12), '#4A5666', {metal: 0.6, y: 0.05});
      solid(obj, disc(0.09, 0.025), '#2B2F36', {rough: 0.6, y: 0.0125});
      return out(2.7, true, 0.82);
    }
    case 'eddy.sigma': {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.42, 36, 1, true), metalMat(color));
      m.position.y = 0.21;
      m.castShadow = true;
      obj.add(m);
      return out(2.6, true, 0.5);
    }
    case 'eddy.w': {
      // khoanh ống cắt ngang: nhìn từ trên thấy ngay bề dày thành
      const t = 0.012 + value * 0.018;
      const ring = [[0.15, 0], [0.15, 0.12], [0.15 - t, 0.12], [0.15 - t, 0], [0.15, 0]].map(([r, y]) => new THREE.Vector2(r, y));
      const m = new THREE.Mesh(new THREE.LatheGeometry(ring, 40), metalMat('#C08A5E'));
      m.castShadow = true;
      obj.add(m);
      return out(2.6, true, 0.5);
    }
    case 'eddy.slit': {
      const mat = metalMat('#C08A5E');
      const cut = 0.42 * (value / 100);
      const gap = 0.55;
      for (const [h, y, open] of [[0.42 - cut, (0.42 - cut) / 2, 0], [cut, 0.42 - cut / 2, gap]]) {
        if (h < 0.01) continue;
        const m = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, h, 40, 1, true, open / 2, Math.PI * 2 - open), mat);
        m.position.y = y;
        m.castShadow = true;
        obj.add(m);
      }
      return out(2.6, true, 0.66);
    }
    case 'photo.f': {
      const g = new THREE.Mesh(face(disc(0.15, 0.02)), new THREE.MeshPhysicalMaterial({color, transparent: true, opacity: 0.72, roughness: 0.05, clearcoat: 1}));
      g.position.y = 0.16;
      obj.add(g);
      const rim = solid(obj, face(new THREE.TorusGeometry(0.155, 0.02, 10, 44).rotateX(Math.PI / 2)), '#1B1E23', {metal: 0.5, rough: 0.45, y: 0.16});
      rim.castShadow = true;
      return out(1.6, true, 0.42);
    }
    case 'photo.A': {
      solid(obj, face(new THREE.BoxGeometry(0.28, 0.02, 0.28)), color, {metal: 0.85, rough: 0.3, y: 0.15});
      solid(obj, new THREE.CylinderGeometry(0.012, 0.012, 0.12, 8), '#2B2F36', {y: 0.03, z: 0.04});
      return out(3, true, 0.42);
    }
    case 'rutherford.Z': {
      const frame = new THREE.Group();
      frame.position.y = 0.17;
      frame.rotation.x = -0.55;
      for (const s of [-1, 1]) {
        solid(frame, new THREE.BoxGeometry(0.32, 0.035, 0.03), '#2B2F36', {rough: 0.5, y: s * 0.14});
        solid(frame, new THREE.BoxGeometry(0.035, 0.32, 0.03), '#2B2F36', {rough: 0.5, x: s * 0.14});
      }
      solid(frame, new THREE.PlaneGeometry(0.26, 0.26, 1, 1), color, {metal: 0.3, rough: 0.35}).material.side = THREE.DoubleSide;
      obj.add(frame);
      return {...out(1.8, false, 0.46), turn: Math.PI / 2};
    }
    case 'shock.deg': {
      const L = 0.3;
      const half = Math.min(0.24, L * Math.tan((value * Math.PI) / 180));
      const s = new THREE.Shape([new THREE.Vector2(-L / 2, 0), new THREE.Vector2(L / 2, half), new THREE.Vector2(L / 2, -half)]);
      const m = solid(obj, new THREE.ExtrudeGeometry(s, {depth: 0.09, bevelEnabled: false}).rotateX(-Math.PI / 2), '#C3C9D0', {metal: 0.85, rough: 0.28});
      m.castShadow = true;
      return out(7, true, 0.48);
    }
    case 'matterwave.m': {
      vial(obj, color);
      solid(obj, new THREE.CylinderGeometry(0.088, 0.088, 0.11, 24), '#17141F', {rough: 0.95, y: 0.06}); // bột fullerene đen
      return out(1, true, 0.42);
    }
    case 'gel.agar': {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.06, 0.34), new THREE.MeshPhysicalMaterial({color: '#CFE3F2', transparent: true, opacity: 0.32 + value * 0.26, roughness: 0.25, clearcoat: 0.6}));
      m.position.y = 0.05;
      obj.add(m);
      for (let i = 0; i < 4; i++) solid(obj, new THREE.BoxGeometry(0.06, 0.008, 0.02), '#4A6A86', {x: -0.15 + i * 0.1, y: 0.083, z: -0.12});
      solid(obj, new THREE.BoxGeometry(0.5, 0.02, 0.4), '#E9EEF2', {rough: 0.4, y: 0.01});
      return out(6, true, 0.6);
    }
    case 'morgan.n':
    case 'morgan.d': {
      const flies = pick === 'n' ? Math.min(60, Math.round(4 + 8 * Math.log10(value / 5) ** 2)) : 8;
      const at = new THREE.Object3D();
      const inst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.011, 8, 6), new THREE.MeshStandardMaterial({color: '#3A2A1C', roughness: 0.6}), flies);
      for (let i = 0; i < flies; i++) {
        const a = i * 2.4;
        const r = Math.sqrt((i + 0.5) / flies);
        if (pick === 'n') at.position.set(Math.cos(a) * r * 0.14, 0.028, Math.sin(a) * r * 0.14);
        else at.position.set(Math.cos(a) * 0.08, 0.1 + ((i * 0.37) % 1) * 0.2, Math.sin(a) * 0.08);
        at.scale.set(1.6, 1, 1);
        at.rotation.y = a;
        at.updateMatrix();
        inst.setMatrixAt(i, at.matrix);
      }
      obj.add(inst);
      if (pick === 'n') {
        solid(obj, disc(0.17, 0.015), '#F7F7F2', {rough: 0.7, y: 0.008});
        const wall = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.175, 0.05, 40, 1, true), glassMaterial('#DDEBF7', 0.35));
        wall.position.y = 0.025;
        obj.add(wall);
      } else {
        vial(obj, '#F3EFE6');
        solid(obj, new THREE.CylinderGeometry(0.088, 0.088, 0.06, 24), '#D9A441', {rough: 0.9, y: 0.035}); // lớp thức ăn nuôi ruồi
      }
      return out(1, false, pick === 'n' ? 0.44 : 0.36);
    }
    case 'harmonic.zf': {
      // cốc thép thành mỏng, răng ở miệng: nhiều răng hơn thì răng mịn hơn
      const n = Math.round(value / 4);
      const s = new THREE.Shape();
      for (let i = 0; i < n * 2; i++) {
        const a = (i / (n * 2)) * Math.PI * 2;
        const r = i % 2 ? 0.19 : 0.19 - 1.6 / value;
        if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        else s.moveTo(r, 0);
      }
      s.closePath();
      s.holes.push(new THREE.Path().absarc(0, 0, 0.15, 0, Math.PI * 2, true));
      solid(obj, new THREE.ExtrudeGeometry(s, {depth: 0.05, bevelEnabled: false}).rotateX(-Math.PI / 2), '#C9CED6', {metal: 0.85, rough: 0.3, y: 0.09});
      const cup = new THREE.Mesh(new THREE.LatheGeometry([[0.05, 0], [0.155, 0], [0.165, 0.1]].map(([r, y]) => new THREE.Vector2(r, y)), 40), metalMat('#AEB4BC'));
      obj.add(cup);
      return out(5.6, true, 0.48);
    }
    case 'fatigue.alloy':
    case 'fatigue.a0': {
      // mẫu kéo: tấm kim loại hai lỗ chốt; mẫu "vết cắt" có rãnh cưa sẵn ở mép với đúng độ dài tương đối
      const plate = pick === 'alloy';
      const s = new THREE.Shape([[-0.17, -0.19], [0.17, -0.19], [0.17, 0.19], [-0.17, 0.19]].map(([x, y]) => new THREE.Vector2(x, y)));
      const cut = plate ? 0 : 0.02 + value * 0.034;
      for (const y of [-0.13, 0.13]) s.holes.push(new THREE.Path().absarc(0, y, 0.028, 0, Math.PI * 2, true));
      solid(obj, new THREE.ExtrudeGeometry(s, {depth: 0.035, bevelEnabled: false}).rotateX(-Math.PI / 2), plate ? color : '#B9C2CC', {metal: 0.8, rough: 0.32});
      if (cut) solid(obj, new THREE.BoxGeometry(cut, 0.004, 0.014), '#14161A', {x: -0.17 + cut / 2, y: 0.037});
      return out(plate ? 5 : 5, true, 0.42);
    }
    case 'quadruped.mu': {
      const wood = value > 0.4 && value < 0.7;
      const m = solid(obj, new THREE.BoxGeometry(0.42, 0.05, 0.36), color, {rough: value < 0.4 ? 0.08 : 0.95, metal: 0, y: 0.025});
      m.castShadow = true;
      if (value < 0.1) Object.assign(m.material, {transparent: true, opacity: 0.75});
      if (wood) for (let i = 1; i < 4; i++) solid(obj, new THREE.BoxGeometry(0.42, 0.002, 0.006), '#3E2C1B', {y: 0.051, z: -0.18 + i * 0.09});
      if (value > 0.7) for (let i = 0; i < 40; i++) solid(obj, new THREE.BoxGeometry(0.022, 0.012, 0.022), '#2B2F36', {rough: 1, x: -0.18 + (i % 8) * 0.052, y: 0.053, z: -0.14 + Math.floor(i / 8) * 0.07});
      if (!wood && value > 0.1 && value < 0.4) for (const [x, z, r] of [[-0.1, 0.05, 0.07], [0.09, -0.08, 0.09], [0.12, 0.1, 0.05]]) solid(obj, disc(r, 0.004), '#9CC4E8', {rough: 0.02, metal: 0.2, x, y: 0.052, z});
      return out(8, true, 0.55);
    }
    case 'surgery.delay': {
      if (value <= 30) {
        for (let i = 0; i < 3; i++) solid(obj, new THREE.TorusGeometry(0.13, 0.014, 10, 40).rotateX(Math.PI / 2), '#E3B341', {rough: 0.4, y: 0.02 + i * 0.026});
        solid(obj, new THREE.BoxGeometry(0.1, 0.05, 0.05), '#2459C9', {x: 0.17, y: 0.03});
      } else if (value <= 90) {
        solid(obj, new THREE.BoxGeometry(0.34, 0.05, 0.2), '#22262C', {rough: 0.4, y: 0.03});
        for (const x of [-0.13, 0.13]) solid(obj, new THREE.CylinderGeometry(0.012, 0.014, 0.26, 12), '#22262C', {x, y: 0.17, z: -0.08});
        for (let i = 0; i < 4; i++) solid(obj, new THREE.SphereGeometry(0.01, 8, 6), '#35C46A', {x: -0.06 + i * 0.04, y: 0.058, z: 0.07});
      } else if (value <= 150) {
        solid(obj, new THREE.BoxGeometry(0.17, 0.025, 0.32), '#1B1E23', {rough: 0.35, y: 0.0125});
        solid(obj, new THREE.BoxGeometry(0.15, 0.004, 0.28), '#2F6FD0', {rough: 0.1, y: 0.027});
      } else {
        const dish = new THREE.Mesh(new THREE.SphereGeometry(0.2, 32, 12, 0, Math.PI * 2, 0, 0.9), new THREE.MeshStandardMaterial({color: '#E9EEF2', roughness: 0.5, side: THREE.DoubleSide}));
        dish.position.set(0, 0.32, 0.02);
        dish.rotation.x = Math.PI - 0.7;
        obj.add(dish);
        solid(obj, new THREE.CylinderGeometry(0.014, 0.014, 0.2, 10), '#4A5666', {metal: 0.6, y: 0.08});
        solid(obj, disc(0.09, 0.02), '#4A5666', {metal: 0.6, y: 0.01});
      }
      return out(1.2, false, 0.55);
    }
    case 'slam.drift': {
      // đĩa mã hóa: nhiều khe hơn thì đo góc quay mịn hơn
      const n = value < 1 ? 36 : value < 2 ? 20 : value < 4 ? 10 : 5;
      const s = new THREE.Shape().absarc(0, 0, 0.17, 0, Math.PI * 2, false);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const w = Math.PI / n / 2;
        s.holes.push(new THREE.Path([[0.1, a - w], [0.15, a - w], [0.15, a + w], [0.1, a + w]].map(([r, q]) => new THREE.Vector2(Math.cos(q) * r, Math.sin(q) * r))));
      }
      solid(obj, face(new THREE.ExtrudeGeometry(s as THREE.Shape, {depth: 0.012, bevelEnabled: false}).rotateX(-Math.PI / 2)), '#2B2F36', {metal: 0.6, rough: 0.35, y: 0.15});
      solid(obj, face(disc(0.035, 0.04)), '#E3B341', {metal: 0.7, y: 0.15});
      return out(1, false, 0.44);
    }
    default:
      return null;
  }
}

/** Khay gỗ thấp để bày một nhóm vật */
export function trayFor(w: number): THREE.Group {
  const g = new THREE.Group();
  solid(g, new THREE.BoxGeometry(w, 0.02, 0.56), '#8A6A48', {rough: 0.7, y: 0.01});
  for (const s of [-1, 1]) {
    solid(g, new THREE.BoxGeometry(w + 0.03, 0.05, 0.025), '#6E5236', {rough: 0.65, y: 0.025, z: s * 0.28});
    solid(g, new THREE.BoxGeometry(0.025, 0.05, 0.56), '#6E5236', {rough: 0.65, x: s * (w / 2), y: 0.025});
  }
  return g;
}

const near = new THREE.Vector3();
/** Vật đang ở đâu giữa khay và thiết bị: lại gần thiết bị thì về đúng cỡ, vào chỗ rồi thì nhường cho hình của chính thiết bị. */
export function posePiece(p: Piece, m: THREE.Object3D, home: THREE.Vector3, socket: THREE.Vector3, installed: boolean, held: boolean): void {
  const d = near.copy(m.position).distanceTo(socket);
  const u = Math.min(1, d / Math.max(0.3, home.distanceTo(socket)));
  p.obj.scale.setScalar(1 + (p.big - 1) * (1 - u) ** 1.5);
  p.obj.rotation.y = (p.turn ?? 0) * (1 - u);
  m.visible = !(p.seat && installed && !held && d < 0.12);
}
