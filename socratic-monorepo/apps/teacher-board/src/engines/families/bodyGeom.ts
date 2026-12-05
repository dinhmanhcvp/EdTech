import * as THREE from 'three';
import {mat} from './Scenes3DMore';
import {parts, partInfo} from './Scenes3DOrgans';
import type {Kit, SceneDef} from './Stage3D';

/**
 * Hình khối thủ tục cho atlas cơ thể người (không thêm mô hình .glb): ống có bán kính thay đổi (cắt dọc được), khối cầu biến dạng,
 * mặt phẳng theo đường viền. Mọi hàm trả lưới thường của three, cảnh tự đăng ký chạm chọn qua `parts()`.
 */
export type V3 = [number, number, number];

export interface TubeOpts {
  /** đoạn của đường tâm [0..1] cần dựng (chia một cơ quan thành các phần liên tiếp: tâm vị, thân vị, hang vị…) */
  u0?: number;
  u1?: number;
  /** cung góc giữ lại quanh đường tâm (radian); [π, 2π] = nửa phía sau (z < 0): bổ dọc, nhìn thấy mặt trong */
  arc?: [number, number];
  segs?: number;
  radial?: number;
  /** bịt hai đầu (ống kín) */
  caps?: boolean;
}

/** khung trực chuẩn dọc đường cong: B luôn gần trục z (mặt trước/sau cố định), N = B × T; tránh xoắn của khung Frenet */
function frameAt(curve: THREE.Curve<THREE.Vector3>, u: number) {
  const P = curve.getPointAt(u);
  const T = curve.getTangentAt(u).normalize();
  const ref = Math.abs(T.z) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 0, 1);
  const B = ref.clone().addScaledVector(T, -T.dot(ref)).normalize();
  const N = new THREE.Vector3().crossVectors(B, T).normalize();
  return {P, N, B};
}

/** Ống theo đường tâm `pts`, bán kính `r(u)` (u = vị trí dọc toàn ống 0..1). */
export function vtubeGeo(pts: V3[], r: (u: number) => number, o: TubeOpts = {}): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)), false, 'centripetal');
  const u0 = o.u0 ?? 0;
  const u1 = o.u1 ?? 1;
  const segs = o.segs ?? Math.max(8, Math.round(96 * (u1 - u0)));
  const radial = o.radial ?? 28;
  const [a0, a1] = o.arc ?? [0, Math.PI * 2];
  const full = !o.arc;
  const pos: number[] = [];
  const idx: number[] = [];
  const cols = radial + 1;
  for (let i = 0; i <= segs; i++) {
    const u = u0 + ((u1 - u0) * i) / segs;
    const {P, N, B} = frameAt(curve, Math.min(1, Math.max(0, u)));
    const rr = r(u);
    for (let j = 0; j <= radial; j++) {
      const a = a0 + ((a1 - a0) * j) / radial;
      pos.push(P.x + rr * (Math.cos(a) * N.x + Math.sin(a) * B.x), P.y + rr * (Math.cos(a) * N.y + Math.sin(a) * B.y), P.z + rr * (Math.cos(a) * N.z + Math.sin(a) * B.z));
    }
  }
  for (let i = 0; i < segs; i++)
    for (let j = 0; j < radial; j++) {
      const a = i * cols + j;
      const b = a + cols;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  if (o.caps && full)
    for (const [i, u] of [[0, u0], [segs, u1]] as const) {
      const {P} = frameAt(curve, u);
      const c = pos.length / 3;
      pos.push(P.x, P.y, P.z);
      for (let j = 0; j < radial; j++) idx.push(...(i === 0 ? [c, i * cols + j + 1, i * cols + j] : [c, i * cols + j, i * cols + j + 1]));
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
/** lưới ống; ống bổ dọc dùng vật liệu hai mặt (thấy được mặt trong) */
export function vtube(pts: V3[], r: number | ((u: number) => number), color: string, o: TubeOpts = {}, m: THREE.MeshStandardMaterialParameters = {}): THREE.Mesh {
  const rf = typeof r === 'number' ? () => r : r;
  return Object.assign(new THREE.Mesh(vtubeGeo(pts, rf, {caps: !o.arc, ...o}), mat(color, {roughness: 0.55, side: o.arc ? THREE.DoubleSide : THREE.FrontSide, ...m})), {castShadow: true});
}

/** Khối cầu biến dạng: `f` nhận toạ độ trên mặt cầu đơn vị và trả điểm mới (đã co giãn, lồi lõm). `half` = chỉ nửa sau (z ≤ 0, bổ đôi). */
export function blobGeo(f: (v: THREE.Vector3) => THREE.Vector3, seg = 64, half = false): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(1, seg, Math.round(seg * 0.66), half ? Math.PI : 0, half ? Math.PI : Math.PI * 2);
  const p = g.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const w = f(v.clone());
    p.setXYZ(i, w.x, w.y, w.z);
  }
  g.computeVertexNormals();
  return g;
}
export function blob(color: string, f: (v: THREE.Vector3) => THREE.Vector3, o: {seg?: number; half?: boolean} = {}, m: THREE.MeshStandardMaterialParameters = {}): THREE.Mesh {
  return Object.assign(new THREE.Mesh(blobGeo(f, o.seg, o.half), mat(color, {roughness: 0.6, side: o.half ? THREE.DoubleSide : THREE.FrontSide, ...m})), {castShadow: true});
}
/** ellipsoid tâm c, bán trục s (có thể kèm lồi lõm nhỏ `bump(v)` theo pháp tuyến) */
export const ellip = (c: V3, s: V3, bump?: (v: THREE.Vector3) => number) => (v: THREE.Vector3) => {
  const b = bump ? 1 + bump(v) : 1;
  return new THREE.Vector3(c[0] + v.x * s[0] * b, c[1] + v.y * s[1] * b, c[2] + v.z * s[2] * b);
};

/** Mặt phẳng (hơi dày) theo đường viền 2D trong mặt z = `z`: mặt cắt (thận bổ dọc, chất xám tủy sống). */
export function face(outline: [number, number][], color: string, z = 0, depth = 0.04, m: THREE.MeshStandardMaterialParameters = {}): THREE.Mesh {
  const sh = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(sh, {depth, bevelEnabled: false, curveSegments: 24});
  g.translate(0, 0, z - depth / 2);
  return new THREE.Mesh(g, mat(color, {roughness: 0.7, ...m}));
}
/** đa giác đều nhiều điểm của đường cong kín tham số (t ∈ [0, 2π)) */
export const loop = (n: number, f: (t: number) => [number, number]): [number, number][] => Array.from({length: n}, (_, i) => f((i / n) * Math.PI * 2));

export const grp = (...kids: THREE.Object3D[]) => {
  const g = new THREE.Group();
  if (kids.length) g.add(...kids);
  return g;
};
export const at = <T extends THREE.Object3D>(o: T, x: number, y: number, z: number, s?: number | V3): T => {
  o.position.set(x, y, z);
  if (s !== undefined) (typeof s === 'number' ? o.scale.setScalar(s) : o.scale.set(...s));
  return o;
};
/** vật trang trí (bóng người, đoạn ống nối): không chạm chọn, không bị tô xám, rất nhạt và không che vật phía sau */
export function ghostMat(color: string, opacity = 0.12): THREE.MeshStandardMaterial {
  return mat(color, {transparent: true, opacity, depthWrite: false, roughness: 0.8});
}

/** nhiễu mượt rẻ (tổng sin) cho khúc cuộn não, mặt gan… — xác định, không cần thư viện */
export const wrinkle = (v: THREE.Vector3, f = 9, a = 0.04) => a * (Math.sin(f * v.x + 2.1 * Math.sin(f * 0.7 * v.y)) * Math.cos(f * 0.9 * v.y + 1.7 * Math.sin(f * 0.6 * v.z)) + 0.5 * Math.sin(f * 1.9 * v.z + v.x * 3));

/** Phần thân của một cảnh: dựng các bộ phận (P.add) và trả hàm cập nhật mỗi khung (hạt, nhịp…) nếu cần. */
export type Build = (k: Kit, P: ReturnType<typeof parts>) => ((s: Record<string, string>, now: number) => void) | void;

/** Cảnh giải phẫu dựng thủ tục: chạm chọn, tô nổi, thẻ chú giải nổi bám bộ phận (giống các cơ quan dựng từ Blender). */
export function procScene(o: {dist: number; target: V3; orbit?: [number, number]; hint: string; build: Build}): SceneDef {
  return {
    noGrid: true,
    dist: o.dist,
    target: o.target,
    orbit: () => o.orbit ?? [0, 6],
    setup: (k: Kit) => {
      const P = parts(k, {fit: true, lights: true, names: true});
      const tick = o.build(k, P);
      return ({s}) => {
        const now = typeof performance !== 'undefined' ? performance.now() / 1000 : 0;
        if (tick) tick(s, now);
        P.paint(s.sel, (id) => s[`L:${id}`] ?? id, o.hint, (id) => partInfo(s, id));
      };
    },
  };
}
