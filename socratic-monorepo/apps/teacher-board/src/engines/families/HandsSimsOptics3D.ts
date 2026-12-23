import * as THREE from 'three';
import {SHARP_TOL, blurMm, criticalAngle, lensImage, lensName, mediumName, reflectance, refractAngle} from '../../utils/lab/hands/sims/optics';
import {SIM_BY_ID} from '../../utils/lab/hands/sims';
import type {Scene} from './HandsSims3D';
import {V, solid} from './handsModels';
import {glassMaterial} from './labParts';
import {Z, box, clamp, path} from './HandsSimsThpt3D';
import {fromDrag, sideOf} from './simDrag';
import {setLine, type FatLine} from './Stage3D';

/**
 * Cảnh 3D của hai bài thực hành quang học KHTN 9 (`sims/optics.ts`), dựng hoàn toàn bằng hình khối (không cần tệp GLB):
 * bảng chia độ + khối bán trụ + laser; giá quang học với vật sáng, thấu kính, màn chắn. Mặt bàn ở y = 0, vùng dựng z ∈ [−2,6; 0,4].
 */
const RAD = Math.PI / 180;
const LASER = '#FF3B30';
const dim = (l: FatLine, a: number, width?: number) => {
  l.material.transparent = true;
  l.material.opacity = clamp(a, 0, 1);
  if (width) l.material.linewidth = width;
  l.visible = a > 0.02;
};
const deg = (x: number) => `${x.toLocaleString('vi-VN', {maximumFractionDigits: 1, minimumFractionDigits: 1})}°`;

// ------------------------------------------------------------------ khúc xạ ánh sáng + phản xạ toàn phần
const refraction: Scene = ({k, live}) => {
  const CX = 0;
  const CZ = Z;
  const Y = 0.2; // mặt phẳng chứa tia (giữa bề dày khối)
  const R = 1.0; // bán kính khối bán trụ
  const RP = 1.45; // bán kính bảng chia độ
  // bảng chia độ tròn nằm trên bàn, vạch 10° (vạch dài mỗi 30°), pháp tuyến nét đứt theo trục z
  solid(k.scene, new THREE.CylinderGeometry(RP, RP, 0.03, 72), '#F5F3EE', {rough: 0.8, x: CX, y: 0.015, z: CZ});
  const ticks: number[] = [];
  for (let a = 0; a < 360; a += 10) {
    const long = a % 30 === 0;
    const s = Math.sin(a * RAD);
    const c = Math.cos(a * RAD);
    ticks.push(CX + s * (RP - (long ? 0.16 : 0.08)), 0.035, CZ + c * (RP - (long ? 0.16 : 0.08)), CX + s * RP, 0.035, CZ + c * RP);
  }
  k.scene.add(k.line('#57534E', 1.5, ticks, true));
  for (const a of [0, 30, 60, 90]) for (const sx of a === 0 || a === 90 ? [1] : [-1, 1]) for (const sz of a === 90 ? [1] : [-1, 1]) k.label(`${a}°`, '#57534E', true, 10)(V(CX + sx * Math.sin(a * RAD) * (RP + 0.12), 0.04, CZ + sz * Math.cos(a * RAD) * (RP + 0.12)));
  const normal: number[] = [];
  for (let z = -RP; z < RP; z += 0.12) normal.push(CX, 0.04, CZ + z, CX, 0.04, CZ + Math.min(RP, z + 0.07));
  k.scene.add(k.line('#2459C9', 1.5, normal, true));
  k.label('Pháp tuyến', '#2459C9')(V(CX, 0.05, CZ - RP - 0.25));
  k.scene.add(k.line('#57534E', 1.5, [CX - RP, 0.04, CZ, CX + RP, 0.04, CZ], true));
  // khối bán trụ: nửa phía gần người nhìn (z > tâm), mặt phẳng nằm dọc trục x qua tâm
  const blockMat = glassMaterial('#BFD8E8', 0.35);
  const block = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 0.3, 64, 1, false, -Math.PI / 2, Math.PI), blockMat);
  block.position.set(CX, 0.2, CZ);
  k.scene.add(block);
  const blockTag = k.label('Khối bán trụ');
  blockTag(V(CX + 0.7, 0.45, CZ + 0.85));
  // laser: hộp dài hướng thẳng vào tâm
  const laser = new THREE.Group();
  solid(laser, box(0.16, 0.16, 0.55), '#2A2D33', {metal: 0.5, rough: 0.4});
  const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.02, 16).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({color: LASER}));
  lens.position.z = 0.28;
  laser.add(lens);
  k.scene.add(laser);
  live.anchors = {n: V(CX, 0, CZ + 0.42)};
  const span = SIM_BY_ID.refraction.params.find((p) => p.id === 'i')!;
  live.drags = [
    {
      obj: laser,
      y: Y,
      param: 'i',
      move: (p) => {
        const s = sideOf(p.x - CX, p.z - CZ);
        live.set('dir', s.out ? 1 : 0);
        live.set('i', clamp(s.i, span.min, span.max));
      },
    },
  ];
  const laserTag = k.label('Laser');
  const inc = path(k, LASER, 4, 2);
  const refr = path(k, LASER, 4, 2);
  const refl = path(k, LASER, 3, 2);
  const arcI = path(k, '#E3B341', 2, 16);
  const arcR = path(k, '#2E9B57', 2, 16);
  const tagI = k.label('i', '#B7791F', true);
  const tagR = k.label('r', '#1F7A4D', true);
  let moved = false;
  const i0 = live.v.i;
  const RAY = 1.4;
  const LASER_AT = 1.75;
  /** điểm trên tia làm góc a (độ, dương = sang phải) với pháp tuyến, ở phía `side` (−1 xa người nhìn, +1 phía khối) */
  const at = (a: number, rho: number, side: number) => [CX + rho * Math.sin(a * RAD), Y, CZ + side * rho * Math.cos(a * RAD)];
  const arc = (l: FatLine, a0: number, a1: number, side: number) => {
    const pts: number[] = [];
    for (let j = 0; j < 16; j++) pts.push(...at(a0 + ((a1 - a0) * j) / 15, 0.45, side));
    setLine(l, pts);
  };
  return () => {
    const {n, i} = live.v;
    const out = live.v.dir >= 0.5;
    const n1 = out ? n : 1;
    const n2 = out ? 1 : n;
    const sIn = out ? 1 : -1; // phía của tia tới
    const r = refractAngle(i, n1, n2);
    const Rf = reflectance(i, n1, n2);
    const src = at(-i, LASER_AT, sIn);
    laser.position.set(src[0], Y, src[2]);
    laser.rotation.y = Math.atan2(CX - src[0], CZ - src[2]);
    laserTag(V(src[0], Y + 0.3, src[2]));
    setLine(inc, [...at(-i, LASER_AT - 0.28, sIn), CX, Y, CZ]);
    setLine(refl, [CX, Y, CZ, ...at(i, RAY, sIn)]);
    dim(refl, 0.25 + 0.75 * Math.sqrt(Rf), 2 + 3 * Rf);
    arc(arcI, -i, 0, sIn);
    tagI(V(...(at(-i / 2, 0.62, sIn) as [number, number, number])), undefined, `i = ${deg(i)}`);
    if (r === null) {
      dim(refr, 0);
      dim(arcR, 0);
      tagR(null);
    } else {
      setLine(refr, [CX, Y, CZ, ...at(r, RAY, -sIn)]);
      dim(refr, 0.35 + 0.65 * (1 - Rf), 4);
      dim(arcR, 1);
      arc(arcR, 0, r, -sIn);
      tagR(V(...(at(r / 2, 0.62, -sIn) as [number, number, number])), undefined, `r = ${deg(r)}`);
    }
    blockMat.color.set(n > 2 ? '#E8F4FF' : n < 1.4 ? '#7FB8E8' : '#BFD8E8');
    const name = mediumName(n);
    blockTag(V(CX + 0.7, 0.45, CZ + 0.85), undefined, `Khối bán trụ ${name}`);
    if (!moved) laserTag(V(src[0], Y + 0.3, src[2]), undefined, 'Laser: cầm và dời quanh bảng chia độ');
    moved ||= i !== i0 || out;
    const head = out ? `Từ ${name} ra không khí · i = ${deg(i)} · ${r === null ? 'PHẢN XẠ TOÀN PHẦN' : `r = ${deg(r)}`}` : `Từ không khí vào ${name} · i = ${deg(i)} · r = ${deg(r ?? 0)}`;
    const tail = out
      ? r === null
        ? `Không còn tia ló: mọi ánh sáng phản xạ lại trong khối (i_gh của ${name} ≈ ${deg(criticalAngle(n))})`
        : 'Tia đi theo bán kính qua mặt cong nên chỉ gãy ở mặt phẳng; tăng i thì r tiến tới 90° và tia ló mờ dần'
      : 'Tia đi vào khối gãy lại gần pháp tuyến; tia ra khỏi khối đi theo bán kính nên không gãy lần nữa';
    return `${head}\n${tail}`;
  };
};

// ------------------------------------------------------------------ đo tiêu cự thấu kính hội tụ trên giá quang học
/** chỗ đặt nhãn "Vật sáng AB" (toạ độ trong nhóm giá): bên trái vật, ngang thân mũi tên, không nằm phía trên như nhãn thấu kính */
export const objTagAt = (xo: number, Y: number, H: number): [number, number, number] => [xo - 0.55, Y + H * 0.6, 0];
/** chỗ đặt nhãn thước đo giữa hai điểm a, b trên giá: giữa đoạn, phía trước thước (z lớn hơn) */
/** dưới bề rộng này (px) không hiện chữ số đo trên thước, chỉ giữ vạch thước */
export const DIM_MIN_W = 640;
export const dimTagAt = (a: number, b: number, y: number, z: number): [number, number, number] => [(a + b) / 2, y, z + 0.4];

const lensFocal: Scene = ({k, live}) => {
  const S = 0.045; // 1 cm = 0,045 đơn vị cảnh
  const XL = -0.3; // thấu kính cố định giữa giá
  // giá quang học đặt chéo trên bàn (vật ở trước bên trái, màn ở sau bên phải): mặt màn quay về phía người nhìn nên thấy được ảnh.
  // Mọi vật dựng trong nhóm G theo toạ độ riêng: trục chính là trục x, z = 0.
  const G = new THREE.Group();
  G.position.set(0.3, 0, Z - 0.3);
  G.rotation.y = 25 * RAD;
  k.scene.add(G);
  G.updateMatrixWorld(true);
  const gpath = (color: string, width: number, n: number) => {
    const l = k.line(color, width, new Array(n * 3).fill(0));
    G.add(l);
    return l;
  };
  const Y = 0.85; // trục chính
  const H = 0.4; // chiều cao vật AB
  // giá quang học có thước chia cm
  solid(G, box(6.8, 0.08, 0.3), '#8A93A0', {metal: 0.7, rough: 0.35, x: 0.15, y: 0.04, z: 0});
  const ticks: number[] = [];
  for (let cm = -60; cm <= 80; cm += 5) ticks.push(XL + cm * S, 0.085, 0.15, XL + cm * S, 0.085, (cm % 10 === 0 ? 0.04 : 0.09));
  G.add(k.line('#1D1B16', 1.2, ticks, true));
  G.add(k.line('#9CA3AF', 1.2, [XL - 3.0, Y, 0, XL + 3.8, Y, 0], true)); // trục chính
  const post = (x: number) => solid(G, new THREE.CylinderGeometry(0.035, 0.035, Y - 0.08, 12), '#4A5666', {metal: 0.6, x, y: (Y - 0.08) / 2 + 0.08, z: 0});
  // vật sáng AB: đèn hộp + mũi tên phát sáng đứng trên trục chính
  const obj = new THREE.Group();
  solid(obj, box(0.22, 0.3, 0.3), '#2A2D33', {metal: 0.4, y: -0.25});
  const stem = new THREE.Mesh(box(0.03, H, 0.03), new THREE.MeshBasicMaterial({color: '#FFB020'}));
  stem.position.y = H / 2;
  obj.add(stem);
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.12, 16), new THREE.MeshBasicMaterial({color: '#FFB020'}));
  head.position.y = H;
  obj.add(head);
  obj.position.set(0, Y, 0);
  G.add(obj);
  const objPost = post(0);
  const objTag = k.label('Vật sáng AB');
  // thấu kính: hội tụ = thấu kính lồi (rìa mỏng), phân kì = vành dày bao một đĩa mỏng (rìa dày)
  const lensMat = glassMaterial('#BFD8E8', 0.45);
  const convex = new THREE.Mesh(new THREE.SphereGeometry(0.55, 40, 20), lensMat);
  convex.scale.set(0.12, 1, 1);
  const concave = new THREE.Group();
  concave.add(new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.03, 40).rotateZ(Math.PI / 2), lensMat));
  concave.add(new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.06, 12, 40).rotateY(Math.PI / 2), lensMat));
  for (const m of [convex, concave]) {
    m.position.set(XL, Y, 0);
    G.add(m);
  }
  solid(G, new THREE.TorusGeometry(0.58, 0.025, 8, 40).rotateY(Math.PI / 2), '#4A5666', {metal: 0.6, x: XL, y: Y, z: 0});
  post(XL);
  const lensTag = k.label('Thấu kính');
  const fTag = k.label('F', '#C2184A', true);
  const fpTag = k.label('F′', '#C2184A', true);
  const fMarks = k.line('#C2184A', 3, [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], true);
  G.add(fMarks);
  // màn chắn trắng; ảnh là mũi tên ngược chiều, nhòe thì thành vệt sáng tròn
  const screen = solid(G, box(0.04, 1.4, 1.1), '#F7F7F2', {rough: 0.9, y: Y, z: 0});
  const scrPost = post(0);
  const scrTag = k.label('Màn chắn');
  const img = new THREE.Group();
  const imgMat = new THREE.MeshBasicMaterial({color: '#FF8A00', transparent: true});
  const shaft = new THREE.Mesh(box(0.012, 1, 0.045), imgMat);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.13, 12), imgMat);
  tip.rotation.z = Math.PI; // ảnh ngược chiều
  img.add(shaft, tip);
  G.add(img);
  const blur = new THREE.Mesh(new THREE.CircleGeometry(1, 32).rotateY(-Math.PI / 2), new THREE.MeshBasicMaterial({color: '#FFB020', transparent: true, depthWrite: false}));
  G.add(blur);
  live.anchors = {f: G.localToWorld(V(XL, 0.04, 0))};
  const cm = new THREE.Vector3();
  const along = (id: 'd' | 'L', sign: number) => (p: THREE.Vector3) => live.set(id, fromDrag(SIM_BY_ID['lens-focal'].params.find((q) => q.id === id)!, (sign * (G.worldToLocal(cm.copy(p)).x - XL)) / S));
  live.drags = [
    {obj, y: Y, param: 'd', move: along('d', -1)},
    {obj: screen, y: Y, param: 'L', move: along('L', 1)},
  ];
  const rays = [gpath('#FFB020', 2.5, 3), gpath('#FFB020', 2.5, 3), gpath('#FFB020', 2.5, 3)];
  const back = k.line('#FFB020', 1.2, new Array(12).fill(0), true); // đường kéo dài của tia ló (ảnh ảo)
  G.add(back);
  // thước đo d và d′ vẽ ở mép trước giá (dưới trục chính): nhãn không đè lên vật, F hay tia sáng khi vật đặt sát thấu kính
  const DIM_Y = 0.13;
  const DIM_Z = 0.24;
  const dims = k.line('#1D1B16', 1.6, new Array(36).fill(0), true);
  G.add(dims);
  const dTag = k.label('d', '#1D1B16', true);
  const dpTag = k.label('d′', '#1D1B16', true);
  /** tia từ đầu vật (xo, Y + H) qua điểm thấu kính (XL, yl), sau thấu kính đi theo hệ số góc m tới x = xEnd; cắt ở mép khung */
  const ray = (l: FatLine, xo: number, yl: number, m: number, xEnd: number) => {
    let x2 = xEnd;
    let y2 = yl + m * (xEnd - XL);
    const lim = 0.68;
    if (Math.abs(y2 - Y) > lim) {
      x2 = XL + (Y + Math.sign(y2 - Y) * lim - yl) / m;
      y2 = Y + Math.sign(y2 - Y) * lim;
    }
    setLine(l, [xo, Y + H, 0, XL, yl, 0, x2, y2, 0]);
  };
  return () => {
    const {f, d, L} = live.v;
    const xo = XL - d * S;
    const xs = XL + L * S;
    const fs = f * S;
    obj.position.x = xo;
    objPost.position.x = xo;
    screen.position.x = xs + 0.03;
    scrPost.position.x = xs + 0.03;
    convex.visible = f > 0;
    concave.visible = f < 0;
    objTag(V(...objTagAt(xo, Y, H)), G); // bên trái vật, tránh nhãn thấu kính phía trên khi vật sát thấu kính
    lensTag(V(XL, Y + 0.85, 0), G, `Thấu kính ${lensName(f)}`);
    scrTag(V(xs, Y + 0.95, 0), G);
    // tiêu điểm F (phía vật) và F′ (phía ảnh); thấu kính phân kì thì F′ ảo nằm phía vật
    const xF = XL - fs;
    const xFp = XL + fs;
    setLine(fMarks, [xF, Y - 0.06, 0, xF, Y + 0.06, 0, xFp, Y - 0.06, 0, xFp, Y + 0.06, 0]);
    fTag(V(xF, Y - 0.2, 0), G);
    fpTag(V(xFp, Y - 0.2, 0), G);
    // ba tia đặc biệt: song song trục → qua F′; qua quang tâm → đi thẳng; qua F → ló song song trục
    const end = xs;
    ray(rays[0], xo, Y + H, -H / fs, end);
    ray(rays[1], xo, Y, (Y + H - Y) / (xo - XL), end);
    const through = Math.abs(d - f) > 0.5 ? Y + H * (f / (f - d)) : NaN; // điểm tia qua F chạm thấu kính
    if (Number.isFinite(through) && Math.abs(through - Y) < 0.6) {
      ray(rays[2], xo, through, 0, end);
      rays[2].visible = true;
    } else rays[2].visible = false;
    const {dp, k: mag} = lensImage(f, d);
    const real = f > 0 && d > f && Number.isFinite(dp);
    // ảnh ảo: kéo dài tia ló về phía vật (nét mảnh) tới chỗ ảnh ảo
    if (!real && Number.isFinite(dp)) {
      const xi = XL + dp * S;
      const yi = Y + H * mag;
      setLine(back, [XL, Y + H, 0, xi, yi, 0, XL, Y, 0, xi, yi, 0]);
      dim(back, 0.6);
    } else dim(back, 0);
    const bl = blurMm(f, d, L);
    if (real) {
      const sharp = clamp(1 - bl / 12, 0, 1);
      // ảnh trên màn: cỡ theo tia qua quang tâm (H·d′màn/d), ngược chiều; nhòe thì thành mảng sáng bao quanh, nét dần thì co lại thành mũi tên rõ
      const h = clamp((H * L) / d, 0.05, 0.66);
      shaft.scale.y = h;
      shaft.position.y = -h / 2;
      tip.position.y = -h;
      img.position.set(xs - 0.012, Y, 0);
      imgMat.opacity = 0.15 + 0.85 * sharp;
      img.visible = true;
      const rad = clamp(h / 2 + (bl / 10) * S, 0.05, 0.62);
      blur.position.set(xs - 0.008, Y - h / 2, 0);
      blur.scale.setScalar(rad);
      (blur.material as THREE.MeshBasicMaterial).opacity = (1 - sharp) * 0.6;
      blur.visible = sharp < 0.97;
    } else {
      img.visible = false;
      blur.position.set(xs - 0.005, Y, 0);
      blur.scale.setScalar(0.55);
      (blur.material as THREE.MeshBasicMaterial).opacity = 0.18;
      blur.visible = true;
    }
    const ruler = (a: number, b: number) => [a, DIM_Y, DIM_Z, b, DIM_Y, DIM_Z, a, DIM_Y - 0.05, DIM_Z, a, DIM_Y + 0.05, DIM_Z, b, DIM_Y - 0.05, DIM_Z, b, DIM_Y + 0.05, DIM_Z];
    setLine(dims, [...ruler(xo, XL), ...ruler(XL, xs)]);
    // màn hẹp (điện thoại dọc): cả giá chỉ rộng ~100 px, chữ số đo sẽ chen lên F, F′; số đo đã có ở dòng chú thích dưới cảnh và trên núm vặn
    const roomy = typeof window === 'undefined' || window.innerWidth >= DIM_MIN_W;
    dTag(roomy ? V(...dimTagAt(xo, XL, DIM_Y, DIM_Z)) : null, G, `d = ${Math.round(d)} cm`);
    dpTag(roomy ? V(...dimTagAt(XL, xs, DIM_Y, DIM_Z)) : null, G, `d′ = ${Math.round(L)} cm`);
    const state = f < 0 ? 'Thấu kính rìa dày (phân kì): chỉ có ảnh ảo, màn không hứng được' : !real ? 'Vật trong khoảng tiêu cự: chùm ló loe ra, chỉ có ảnh ảo' : Math.abs(L - dp) <= SHARP_TOL ? 'Ảnh thật, ngược chiều, rõ nét trên màn' : `Ảnh nhòe: vệt sáng rộng ${Math.round(bl)} mm, dịch màn để thu nhỏ vệt`;
    return `Thấu kính ${lensName(f)} · vật cách ${Math.round(d)} cm · màn cách ${Math.round(L)} cm\n${state}`;
  };
};

export const OPTICS_SCENES: Record<string, Scene> = {refraction, 'lens-focal': lensFocal};
