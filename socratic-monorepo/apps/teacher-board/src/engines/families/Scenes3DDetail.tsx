import * as THREE from 'three';
import {polyAt} from '../../utils/presets/scene3dExtra';
import {mat, swarm} from './Scenes3DMore';
import {at, blob, ellip, face, ghostMat, grp, loop, procScene, vtube, wrinkle, type V3} from './bodyGeom';
import type {SceneDef} from './Stage3D';

/**
 * Khung chi tiết từng cơ quan (atlas cơ thể người): một cơ quan to giữa khung, bổ ra để thấy bên trong, mỗi phần nhỏ là một bộ phận chạm chọn
 * (id trùng `utils/presets/organDetail.ts`). Dựng thủ tục bằng three, không cần tệp mô hình.
 */
const PI = Math.PI;
const BACK: [number, number] = [PI, 2 * PI];
const smooth = (a: number, b: number, x: number) => {
  const u = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return u * u * (3 - 2 * u);
};

// ------------------------------------------------------------------ dạ dày
/** đường tâm dạ dày từ tâm vị → thân vị → hang vị → môn vị (nhìn từ trước, bờ cong lớn bên phải khung) */
const STOMACH: V3[] = [[-0.35, 2.35, 0], [0.35, 1.95, 0], [0.95, 1.05, 0], [0.85, -0.05, 0], [0.25, -0.7, 0], [-0.6, -0.72, 0], [-1.35, -0.3, 0], [-1.8, 0.25, 0]];
const stomachR = (u: number) => 0.5 + 0.62 * smooth(0, 0.28, u) - 0.2 * smooth(0.45, 0.7, u) - 0.62 * smooth(0.72, 1, u) + 0.05;
const SEG: [string, number, number, string][] = [
  ['cardia', 0, 0.1, '#E99A88'],
  ['body', 0.1, 0.56, '#F2A796'],
  ['antrum', 0.56, 0.9, '#E58C78'],
  ['pylorus', 0.9, 1, '#C9634F'],
];

const stomach = procScene({
  dist: 9,
  target: [-0.2, 0.9, 0],
  orbit: [0, 4],
  hint: 'Dạ dày bổ dọc: chạm một phần (hoặc nút tên phần bên dưới) để xem cấu tạo · bọt là dịch vị',
  build: (k, P) => {
    // các phần nối tiếp nhau (nửa sau, thấy mặt trong niêm mạc)
    for (const [id, u0, u1, c] of SEG) P.add(id, vtube(STOMACH, (u) => stomachR(u) * (id === 'pylorus' ? 1.05 : 1), c, {u0, u1, arc: BACK}));
    // đáy vị: vòm phình trên mức tâm vị, chứa túi khí
    P.add('fundus', blob('#F4B1A0', ellip([0.45, 2.15, 0], [0.82, 0.78, 0.82]), {half: true}));
    // lớp cơ: vỏ ngoài dày hơn, lộ ra thành viền ở mép cắt và cả mặt sau khi xoay
    const muscle = grp(
      vtube(STOMACH, (u) => stomachR(u) * 1.09, '#B9473A', {u0: 0.02, u1: 0.97, arc: [PI - 0.22, 2 * PI + 0.22], radial: 36}, {roughness: 0.75}),
      blob('#B9473A', ellip([0.45, 2.15, -0.02], [0.9, 0.86, 0.9]), {half: true}, {roughness: 0.75}),
    );
    P.add('muscle', muscle, true);
    // niêm mạc: các nếp gấp dọc ở mặt trong
    const folds = grp();
    for (let a = PI + 0.35; a < 2 * PI - 0.3; a += 0.34) {
      const pts: V3[] = [];
      for (let i = 0; i <= 40; i++) {
        const u = 0.06 + (0.8 * i) / 40;
        const c = polyAt(STOMACH, u);
        const r = stomachR(u) * 0.9;
        const wob = 0.12 * Math.sin(u * 30 + a * 3);
        const aa = a + wob * 0.4;
        // hướng xấp xỉ: N ≈ pháp tuyến trong mặt xy, B = z
        const c2 = polyAt(STOMACH, Math.min(1, u + 0.01));
        const tx = c2[0] - c[0];
        const ty = c2[1] - c[1];
        const L = Math.hypot(tx, ty) || 1;
        const nx = ty / L;
        const ny = -tx / L;
        pts.push([c[0] + r * Math.cos(aa) * nx, c[1] + r * Math.cos(aa) * ny, r * Math.sin(aa)]);
      }
      folds.add(vtube(pts, 0.05, '#F9C3B8', {segs: 80, radial: 8}));
    }
    P.add('mucosa', folds);
    // dịch vị: vũng dịch ở đáy thân vị và hang vị, bọt nổi lên
    const pool = blob('#E2CF52', ellip([0.25, -0.18, -0.18], [1.0, 0.32, 0.5]), {}, {transparent: true, opacity: 0.72, roughness: 0.15, emissive: '#6B5A10', emissiveIntensity: 0.25});
    P.add('juice', pool);
    // ống nối (thực quản, tá tràng): trang trí
    k.scene.add(vtube([[-0.55, 4.0, 0], [-0.45, 3.1, 0], [-0.35, 2.4, 0]], 0.3, '#E7B3A6', {arc: BACK}));
    k.scene.add(vtube([[-1.75, 0.2, 0], [-2.3, 0.35, 0], [-2.6, -0.3, 0], [-2.4, -1.1, 0]], 0.3, '#EAB79A', {arc: BACK}));
    const bubbles = swarm(24, 0.06, '#FFF4C2', {transparent: true, opacity: 0.85, roughness: 0.1});
    k.scene.add(bubbles);
    return (s, now) => {
      let n = 0;
      if (s.flow !== '0')
        for (let i = 0; i < 24; i++) {
          const u = (now * 0.25 + i / 24) % 1;
          const x = -0.6 + ((i * 0.37) % 1) * 1.7;
          bubbles.at(n++, x, -0.35 + u * 0.55, -0.15 + Math.sin(i * 1.7) * 0.25, 1 - u * 0.6);
        }
      bubbles.flush(n);
    };
  },
});

// ------------------------------------------------------------------ gan
const liver = procScene({
  dist: 10,
  target: [0.3, 0, 0],
  orbit: [-10, 10],
  hint: 'Gan nhìn từ trước: chạm thùy gan, mạch máu, đường mật; tiểu thùy gan phóng to bên phải',
  build: (k, P) => {
    // thùy phải: khối hình nêm to, mặt trên vòm theo cơ hoành, mặt dưới phẳng
    const lobe = (cx: number, sx: number, sy: number, sz: number, taper: number) => (v: THREE.Vector3) => {
      const t = 1 - taper * Math.max(0, v.x * Math.sign(taper));
      const y = v.y < 0 ? v.y * 0.55 : v.y;
      return new THREE.Vector3(cx + v.x * sx, y * sy * Math.abs(t) + wrinkle(v, 4, 0.03), v.z * sz * Math.abs(t));
    };
    P.add('right', blob('#9C4A2C', lobe(-0.6, 1.75, 1.25, 1.1, 0.35)));
    P.add('left', blob('#A9563A', lobe(1.45, 1.05, 0.8, 0.75, 0.55)));
    // túi mật dưới thùy phải
    const gall = blob('#4F8A3B', ellip([-0.35, -0.95, 0.75], [0.26, 0.5, 0.26]));
    gall.rotation.z = 0.5;
    P.add('gall', gall);
    // đường mật: ống gan → ống mật chủ → xuống tá tràng
    P.add('duct', grp(vtube([[0.1, -0.4, 0.75], [0.0, -0.9, 0.85], [-0.1, -1.6, 0.85], [-0.15, -2.5, 0.8]], 0.07, '#3F9B45'), vtube([[-0.25, -0.75, 0.8], [-0.05, -1.05, 0.85]], 0.05, '#3F9B45')));
    // tĩnh mạch cửa (tím xanh) và động mạch gan (đỏ) vào rốn gan
    P.add('portal', grp(vtube([[0.45, -2.6, 0.55], [0.35, -1.5, 0.6], [0.25, -0.65, 0.6], [-0.6, -0.35, 0.55]], 0.14, '#5B54C9'), vtube([[0.25, -0.65, 0.6], [1.1, -0.3, 0.5]], 0.1, '#5B54C9')));
    P.add('artery', grp(vtube([[0.95, -2.6, 0.75], [0.7, -1.4, 0.8], [0.35, -0.55, 0.8], [-0.3, -0.25, 0.8]], 0.06, '#D93A2E'), vtube([[0.35, -0.55, 0.8], [1.0, -0.15, 0.7]], 0.05, '#D93A2E')));
    // tĩnh mạch gan → tĩnh mạch chủ dưới (phía sau)
    P.add('vein', grp(vtube([[0.15, -2.4, -0.7], [0.15, 0.2, -0.8], [0.15, 2.4, -0.7]], 0.2, '#2F6FD0'), vtube([[-1.2, 0.6, -0.4], [0.15, 1.1, -0.75]], 0.09, '#2F6FD0'), vtube([[1.3, 0.5, -0.3], [0.15, 1.15, -0.75]], 0.09, '#2F6FD0')));
    // tiểu thùy gan phóng to: lăng trụ lục giác, tĩnh mạch trung tâm, dãy tế bào tỏa ra, bộ ba cửa ở các góc
    const lob = grp();
    const hex = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.32, 6), mat('#B9673F', {roughness: 0.7}));
    hex.rotation.x = PI / 2;
    lob.add(hex);
    const cv = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.36, 16), mat('#2F6FD0'));
    cv.rotation.x = PI / 2;
    lob.add(cv);
    for (let i = 0; i < 6; i++) {
      const a = (i * PI) / 3;
      const cord = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.05, 0.34), mat('#D9875D', {roughness: 0.6}));
      cord.position.set(Math.cos(a + PI / 6) * 0.38, Math.sin(a + PI / 6) * 0.38, 0.01);
      cord.rotation.z = a + PI / 6;
      lob.add(cord);
      [['#5B54C9', 0], ['#D93A2E', 0.08], ['#3F9B45', -0.08]].forEach(([c, d]) => {
        const t = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.36, 10), mat(c as string));
        t.rotation.x = PI / 2;
        t.position.set(Math.cos(a) * 0.75 + (d as number), Math.sin(a) * 0.75 + (d as number) * 0.6, 0);
        lob.add(t);
      });
    }
    at(lob, 3.35, -1.55, 0.6);
    lob.rotation.set(0.25, -0.35, 0);
    P.add('lobule', lob);
    // đường "kính lúp" từ mặt gan tới tiểu thùy
    const l = k.line('#8A7F70', 2, [1.9, -0.2, 0.55, 2.75, -1.05, 0.6]);
    k.scene.add(l);
  },
});

// ------------------------------------------------------------------ ruột non
const meander = (x0: number, x1: number, y0: number, rows: number, dy: number, z = 0.25): V3[] => {
  const pts: V3[] = [];
  for (let i = 0; i < rows; i++) {
    const L = i % 2 === 0;
    pts.push([L ? x0 : x1, y0 - i * dy, (i % 2 ? 1 : -1) * z], [(x0 + x1) / 2, y0 - i * dy - dy * 0.12, (i % 2 ? -1 : 1) * z * 0.6], [L ? x1 : x0, y0 - i * dy, (i % 2 ? 1 : -1) * z]);
  }
  return pts;
};
const DUO: V3[] = [[-0.3, 2.6, 0.2], [0.35, 2.55, 0.2], [0.75, 2.05, 0.2], [0.6, 1.45, 0.2], [0.0, 1.35, 0.25], [-0.6, 1.55, 0.25]];
const JEJ: V3[] = [[-0.6, 1.55, 0.25], ...meander(-1.9, 0.0, 1.05, 4, 0.48)];
const ILE: V3[] = [[0.0, -0.4, 0.2], ...meander(-0.2, 1.8, -0.75, 4, 0.42), [1.9, -2.3, 0.1], [2.2, -2.5, 0]];
const small = procScene({
  dist: 11,
  target: [0.6, 0.1, 0],
  orbit: [0, 6],
  hint: 'Ruột non cuộn trong ổ bụng: chạm tá tràng, hỗng tràng, hồi tràng; khung phóng to bên phải là lông ruột',
  build: (k, P) => {
    P.add('duodenum', vtube(DUO, 0.24, '#E99C77'));
    P.add('jejunum', vtube([...JEJ, [0.0, -0.4, 0.2]], 0.2, '#F0A88C', {segs: 220}));
    P.add('ileum', vtube(ILE, 0.18, '#E38C74', {segs: 220}));
    // mạc treo: tấm màng mờ phía sau các quai ruột
    const mes = face(loop(40, (t) => [0.0 + 2.2 * Math.cos(t), -0.3 + 2.0 * Math.sin(t)]), '#F5DDAE', -0.45, 0.02, {transparent: true, opacity: 0.55});
    P.add('mesentery', mes, true);
    // ống mật (xanh) và ống tụy (vàng) đổ vào tá tràng + giọt dịch
    const juice = grp(vtube([[0.3, 3.6, 0.3], [0.6, 3.0, 0.3], [0.78, 2.1, 0.3]], 0.06, '#3F9B45'), vtube([[2.0, 2.3, 0.1], [1.4, 2.1, 0.2], [0.8, 2.0, 0.25]], 0.07, '#E6B93A'));
    for (let i = 0; i < 7; i++) juice.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.07, 14, 10), mat(['#3F9B45', '#E6B93A', '#7CC4E8'][i % 3], {transparent: true, opacity: 0.85})), 0.55 + 0.1 * Math.cos(i), 1.85 - i * 0.07, 0.5));
    P.add('juice', juice);
    // lông ruột phóng to: tấm niêm mạc với các "ngón tay", trong mỗi ngón có mao mạch đỏ và mạch bạch huyết trắng
    const vil = grp();
    vil.add(at(new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.18, 1.2), mat('#E8907A', {roughness: 0.7})), 0, 0, 0));
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < 3; j++) {
        const x = -0.8 + i * 0.4;
        const z = -0.4 + j * 0.4;
        const f = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.55, 6, 12), mat('#F3B09A', {transparent: true, opacity: 0.8, roughness: 0.5}));
        vil.add(at(f, x, 0.42, z));
        vil.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.6, 6), mat('#F7F3E6')), x, 0.42, z));
        const cap = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.015, 6, 16, PI), mat('#D93A2E'));
        vil.add(at(cap, x, 0.68, z));
      }
    at(vil, 3.4, 1.4, 0.3);
    vil.rotation.set(0.35, -0.5, 0);
    P.add('villi', vil);
    k.scene.add(k.line('#8A7F70', 2, [1.7, 0.6, 0.3, 2.6, 1.2, 0.3]));
    // dưỡng chấp đi dọc ruột
    const dots = swarm(20, 0.07, '#FFD166', {emissive: '#FFD166', emissiveIntensity: 0.8});
    Object.assign(dots.material as THREE.Material, {depthTest: false, transparent: true, opacity: 0.85});
    dots.renderOrder = 3;
    k.scene.add(dots);
    const path: V3[] = [...DUO, ...JEJ.slice(1), [0.0, -0.4, 0.2], ...ILE.slice(1)];
    return (s, now) => {
      let n = 0;
      if (s.flow !== '0')
        for (let i = 0; i < 20; i++) {
          const [x, y, z] = polyAt(path, (now * 0.025 + i / 20) % 1);
          dots.at(n++, x, y, z);
        }
      dots.flush(n);
      (dots.material as THREE.MeshStandardMaterial).opacity = s.sel ? 0.4 : 0.85;
    };
  },
});

// ------------------------------------------------------------------ ruột già
const COLON: V3[] = [[-1.7, -1.75, 0], [-1.75, -0.6, 0], [-1.75, 0.9, 0], [-1.5, 1.6, 0.1], [-0.6, 1.4, 0.2], [0.3, 1.25, 0.2], [1.3, 1.6, 0.1], [1.75, 1.2, 0], [1.8, 0.0, 0], [1.75, -1.2, 0], [1.3, -1.85, 0.15], [0.6, -1.6, 0.2], [0.35, -2.1, 0.1], [0.3, -2.7, 0], [0.3, -3.15, 0]];
/** ranh giới các đoạn trên đường tâm ruột già (theo độ dài cung) */
const CU = [0, 0.1, 0.3, 0.55, 0.82, 0.95, 1];
const colonR = (u: number) => (u < 0.08 ? 0.5 : u > 0.82 ? 0.34 - 0.12 * smooth(0.95, 1, u) : 0.36) * (u < 0.82 ? 1 + 0.12 * Math.max(0, Math.sin(u * 90)) : 1);
const large = procScene({
  dist: 11,
  target: [0, -0.5, 0],
  orbit: [0, 6],
  hint: 'Ruột già như khung bao quanh ruột non: chạm từng đoạn từ manh tràng tới hậu môn',
  build: (k, P) => {
    const ids = ['cecum', 'ascending', 'transverse', 'descending', 'rectum', 'anus'];
    const cols = ['#C88A57', '#C99161', '#D09A69', '#C4865A', '#B77450', '#9A5B3D'];
    ids.forEach((id, i) => {
      const m = vtube(COLON, colonR, cols[i], {u0: CU[i], u1: CU[i + 1], radial: 30});
      if (id === 'cecum') {
        // ruột thừa treo dưới manh tràng
        P.add(id, grp(m, vtube([[-1.6, -2.1, 0.1], [-1.35, -2.5, 0.25], [-1.0, -2.6, 0.3]], 0.08, '#C17F50')));
      } else P.add(id, m);
    });
    // hồi tràng đổ vào manh tràng (trang trí)
    k.scene.add(vtube([[0.2, -1.0, 0.4], [-0.6, -1.3, 0.4], [-1.3, -1.45, 0.2]], 0.17, '#E9A08A'));
    // bóng ruột non phía trong khung (rất mờ)
    k.scene.add(at(new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), ghostMat('#F0A88C', 0.14)), 0, -0.2, -0.2, [1.25, 1.2, 0.5]));
    const dots = swarm(16, 0.08, '#8B5A2B', {emissive: '#5A3A1A', emissiveIntensity: 0.4});
    Object.assign(dots.material as THREE.Material, {depthTest: false, transparent: true, opacity: 0.85});
    dots.renderOrder = 3;
    k.scene.add(dots);
    return (s, now) => {
      let n = 0;
      if (s.flow !== '0')
        for (let i = 0; i < 16; i++) {
          const [x, y, z] = polyAt(COLON, (now * 0.03 + i / 16) % 1);
          dots.at(n++, x, y, z);
        }
      dots.flush(n);
      (dots.material as THREE.MeshStandardMaterial).opacity = s.sel ? 0.35 : 0.85;
    };
  },
});

// ------------------------------------------------------------------ phổi
type Branch = {pts: V3[]; r: number};
/** cây phế quản: mỗi nhánh tách đôi, ngắn và mảnh dần */
function bronchTree(start: V3, dir: V3, len: number, r: number, depth: number, out: Branch[], spread = 0.55) {
  const end: V3 = [start[0] + dir[0] * len, start[1] + dir[1] * len, start[2] + dir[2] * len];
  out.push({pts: [start, [(start[0] + end[0]) / 2, (start[1] + end[1]) / 2, (start[2] + end[2]) / 2], end], r});
  if (depth <= 0) return;
  const a = Math.atan2(dir[1], dir[0]);
  for (const s of [-1, 1]) {
    const b = a + s * spread;
    bronchTree(end, [Math.cos(b), Math.sin(b), s * 0.25 * (depth % 2 ? 1 : -1)], len * 0.72, r * 0.7, depth - 1, out, spread * 0.92);
  }
}
const lungShape = (cx: number, side: number, s: number) => (v: THREE.Vector3) => {
  // đỉnh phổi thon, đáy lõm theo vòm hoành, mặt trong (phía tim) phẳng
  const apex = v.y > 0 ? 1 - 0.45 * v.y * v.y : 1;
  let x = v.x * 1.0 * apex;
  if (x * side < -0.3) x = side * (-0.3 + (x * side + 0.3) * 0.35);
  const y = v.y < -0.6 ? -0.6 + (v.y + 0.6) * 0.35 + 0.25 * (1 - Math.abs(v.x)) * 0 : v.y;
  return new THREE.Vector3(cx + x * s, (y * 1.9 + 0.2) * s, v.z * 0.85 * apex * s);
};
const lungs = procScene({
  dist: 11,
  target: [0, 1.2, 0],
  orbit: [0, 6],
  hint: 'Phổi bổ đôi (nửa trước bỏ đi) để thấy cây phế quản; chùm phế nang phóng to bên phải',
  build: (k, P) => {
    P.add('rightLung', blob('#EE9AAE', lungShape(-1.5, -1, 1.22), {half: true}));
    P.add('leftLung', blob('#EBA3B6', lungShape(1.45, 1, 1.12), {half: true}));
    // rãnh liên thùy: phải 2 rãnh (3 thùy), trái 1 rãnh (2 thùy)
    const fiss = (pts: number[]) => {
      const l = k.line('#9E4A5E', 2.5, pts);
      k.scene.add(l);
    };
    fiss([-2.3, 1.9, -0.2, -1.4, 1.2, -0.75, -0.5, 0.4, -0.3]);
    fiss([-2.35, 0.7, -0.2, -1.4, 0.55, -0.8, -0.55, 0.6, -0.3]);
    fiss([2.15, 2.1, -0.2, 1.3, 1.0, -0.75, 0.55, 0.0, -0.3]);
    // khí quản với vòng sụn chữ C
    const tr = grp(vtube([[0, 4.2, 0.3], [0, 3.2, 0.25], [0, 2.4, 0.2]], 0.24, '#9EC7EE'));
    for (let y = 2.55; y < 4.15; y += 0.2) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.255, 0.035, 8, 24, PI * 1.6), mat('#E6EEF6', {roughness: 0.4}));
      ring.rotation.set(PI / 2, 0, PI * 0.7);
      tr.add(at(ring, 0, y, 0.25));
    }
    P.add('trachea', tr);
    const br: Branch[] = [];
    bronchTree([0, 2.45, 0.2], [-0.75, -0.66, 0], 0.9, 0.17, 4, br);
    bronchTree([0, 2.45, 0.2], [0.8, -0.6, 0], 0.85, 0.16, 4, br);
    P.add('bronchi', grp(...br.map((b) => vtube(b.pts, b.r, '#7FB2E8', {segs: 10, radial: 10}))));
    // màng phổi: vỏ mờ bao ngoài (chỉ chọn khi không trúng bộ phận nào khác)
    P.add('pleura', grp(blob('#FBD9E2', lungShape(-1.5, -1, 1.3), {seg: 40, half: true}, {transparent: true, opacity: 0.1, depthWrite: false}), blob('#FBD9E2', lungShape(1.45, 1, 1.2), {seg: 40, half: true}, {transparent: true, opacity: 0.1, depthWrite: false})), true);
    // động mạch phổi (xanh: máu nghèo O₂) và tĩnh mạch phổi (đỏ: máu giàu O₂) vào rốn phổi
    P.add('vessels', grp(
      vtube([[0.25, 0.6, 0.6], [0.2, 1.6, 0.55], [-0.6, 1.9, 0.45], [-1.3, 1.5, 0.3]], 0.12, '#3D7BE0'),
      vtube([[0.2, 1.6, 0.55], [0.9, 1.8, 0.45], [1.4, 1.4, 0.3]], 0.11, '#3D7BE0'),
      vtube([[-1.2, 0.9, 0.35], [-0.5, 1.0, 0.5], [0.0, 0.8, 0.6]], 0.1, '#E0453A'),
      vtube([[1.2, 0.8, 0.35], [0.5, 0.95, 0.5], [0.1, 0.75, 0.6]], 0.1, '#E0453A'),
    ));
    // cơ hoành: vòm cơ dưới hai phổi
    const dia = new THREE.Mesh(new THREE.SphereGeometry(3, 48, 16, 0, PI * 2, 0, 0.5), mat('#C2512A', {roughness: 0.7, side: THREE.DoubleSide}));
    at(dia, 0, -2.75, 0, [1, 0.45, 0.55]);
    P.add('diaphragm', dia);
    // chùm phế nang phóng to: tiểu phế quản tận, các túi khí, lưới mao mạch xanh → đỏ
    const alv = grp(vtube([[0, 1.0, 0], [0, 0.35, 0]], 0.08, '#7FB2E8'));
    const pos: V3[] = [[0, 0, 0], [0.32, 0.08, 0.1], [-0.3, 0.05, 0.12], [0.18, -0.28, 0.05], [-0.16, -0.3, -0.05], [0.05, 0.15, -0.3], [0.3, -0.1, -0.25], [-0.28, -0.08, -0.25], [0, -0.45, 0.2]];
    pos.forEach(([x, y, z]) => alv.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 14), mat('#F6C1CC', {roughness: 0.5, transparent: true, opacity: 0.92})), x, y, z)));
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * PI * 2;
      const pts: V3[] = Array.from({length: 9}, (_, j) => {
        const t = j / 8;
        return [Math.cos(a + t * 2.5) * 0.42, 0.35 - t * 0.9, Math.sin(a + t * 2.5) * 0.42] as V3;
      });
      alv.add(vtube(pts, 0.022, i % 2 ? '#3D7BE0' : '#E0453A', {segs: 30, radial: 6}));
    }
    at(alv, 3.5, -0.6, 0.6, 1.25);
    P.add('alveoli', alv);
    k.scene.add(k.line('#8A7F70', 2, [2.0, 0.1, 0.0, 2.95, -0.2, 0.5]));
    // không khí vào theo khí quản
    const air = swarm(14, 0.07, '#60A5FA', {emissive: '#60A5FA', emissiveIntensity: 0.9});
    Object.assign(air.material as THREE.Material, {depthTest: false, transparent: true, opacity: 0.85});
    air.renderOrder = 3;
    k.scene.add(air);
    const paths: V3[][] = [[[0, 4.3, 0.35], [0, 2.45, 0.2], ...br.filter((_, i) => i % 2 === 0).slice(0, 3).map((b) => b.pts[2])], [[0, 4.3, 0.35], [0, 2.45, 0.2], ...br.slice(31).filter((_, i) => i % 2 === 0).slice(0, 3).map((b) => b.pts[2])]];
    return (s, now) => {
      let n = 0;
      if (s.flow !== '0')
        paths.forEach((pth) => {
          for (let i = 0; i < 7; i++) {
            const [x, y, z] = polyAt(pth, (now * 0.08 + i / 7) % 1);
            air.at(n++, x, y, z);
          }
        });
      air.flush(n);
      (air.material as THREE.MeshStandardMaterial).opacity = s.sel ? 0.35 : 0.85;
    };
  },
});

// ------------------------------------------------------------------ thận bổ dọc
/** đường viền hạt đậu (rốn thận lõm vào ở phía trong, x < 0) */
const bean = (t: number, sx = 1.1, sy = 1.7): [number, number] => {
  const dent = 0.55 * Math.exp(-((t - PI) ** 2) / 0.22);
  return [Math.cos(t) * sx + dent, Math.sin(t) * sy];
};
const kidney = procScene({
  dist: 9,
  target: [-0.3, -0.3, 0],
  orbit: [0, 4],
  hint: 'Thận bổ dọc: chạm vỏ thận, tháp thận, bể thận, mạch thận; vệt vàng là một nephron',
  build: (k, P) => {
    // mặt cắt: vỏ thận (đỏ nâu) phủ cả hạt đậu, tháp thận sẫm hơn tỏa về rốn thận, bể thận vàng nhạt
    P.add('cortex', face(loop(80, (t) => bean(t)), '#B45A44', 0, 0.06));
    const pyr = grp();
    for (let i = 0; i < 7; i++) {
      const a = -1.25 + (i * 2.5) / 6;
      const [ox, oy] = [Math.cos(a) * 0.82, Math.sin(a) * 1.3];
      const [ix, iy] = [Math.cos(a) * 0.05 - 0.05, Math.sin(a) * 0.12];
      const w = 0.22;
      const nx = -Math.sin(a);
      const ny = Math.cos(a);
      pyr.add(face([[ox + nx * w, oy + ny * w * 1.2], [ox - nx * w, oy - ny * w * 1.2], [ix, iy]], '#7E2C24', 0.04, 0.03));
    }
    P.add('medulla', pyr);
    const pel = face([[-0.15, 0.55], [0.35, 0.75], [0.25, 0.25], [0.55, 0], [0.25, -0.25], [0.35, -0.75], [-0.15, -0.55], [-0.75, -0.18], [-1.1, -0.2], [-1.1, 0.2], [-0.75, 0.18]], '#EAD9A6', 0.07, 0.03);
    P.add('pelvis', pel);
    P.add('ureter', vtube([[-1.0, 0.0, 0.08], [-1.5, -0.5, 0.1], [-1.55, -1.6, 0.1], [-1.4, -3.2, 0.1]], 0.11, '#E6CF8E'));
    P.add('artery', grp(vtube([[-2.6, 0.55, 0.15], [-1.6, 0.45, 0.15], [-0.9, 0.35, 0.12]], 0.1, '#D93A2E'), ...[-1.0, -0.3, 0.4, 1.0].map((a) => vtube([[-0.75, 0.3, 0.1], [Math.cos(a) * 0.5, Math.sin(a) * 0.8 + 0.1, 0.1], [Math.cos(a) * 0.82, Math.sin(a) * 1.25, 0.1]], 0.035, '#D93A2E', {segs: 20, radial: 8}))));
    P.add('vein', vtube([[-2.6, -0.45, 0.15], [-1.6, -0.4, 0.15], [-0.9, -0.3, 0.12]], 0.12, '#2F6FD0'));
    // một nephron: cầu thận ở vỏ, quai Henle chui vào tháp, ống góp xuống nhú thận
    const neph = grp(at(new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 12), mat('#F2B544', {emissive: '#F2B544', emissiveIntensity: 0.3})), 0.95, 0.6, 0.12));
    neph.add(vtube([[0.95, 0.6, 0.12], [0.85, 0.45, 0.12], [0.9, 0.3, 0.12], [0.55, 0.25, 0.12], [0.3, 0.2, 0.12], [0.55, 0.12, 0.12], [0.85, 0.15, 0.12], [0.95, 0.0, 0.12], [0.6, -0.05, 0.12], [0.25, 0.0, 0.12]], 0.03, '#F2B544', {segs: 60, radial: 6}));
    P.add('nephron', neph);
    // bao thận: mặt sau của hạt đậu (thấy khi xoay)
    const back = new THREE.Mesh(
      (() => {
        const sh = new THREE.Shape(loop(80, (t) => bean(t, 1.16, 1.76)).map(([x, y]) => new THREE.Vector2(x, y)));
        const g = new THREE.ExtrudeGeometry(sh, {depth: 0.7, bevelEnabled: true, bevelThickness: 0.25, bevelSize: 0.08, bevelSegments: 6, curveSegments: 40});
        // khối đùn + vát cạnh chiếm z ∈ [−0.25, 0.95] trước khi dời: dời hẳn ra sau mặt cắt (mặt cắt ở z ≈ 0)
        g.translate(0, 0, -1.02);
        return g;
      })(),
      mat('#8E3B2C', {roughness: 0.55}),
    );
    P.add('capsule', back, true);
    // lớp mỡ quanh thận (rất mờ)
    k.scene.add(at(new THREE.Mesh(new THREE.SphereGeometry(1, 28, 18), ghostMat('#F3E2A8', 0.1)), 0, 0, -0.35, [1.6, 2.15, 1.0]));
  },
});

// ------------------------------------------------------------------ não (nhìn nghiêng trái)
/** thùy theo vị trí trên mặt cầu đơn vị (trước = −x) */
function lobeOf(v: THREE.Vector3): string {
  const fwd = -v.x;
  if (v.y < -0.12 && fwd > -0.55 && fwd < 0.75) return 'temporal';
  if (fwd > 0.28) return 'frontal';
  if (fwd < -0.55) return 'occipital';
  return 'parietal';
}
const brainPt = (v: THREE.Vector3) => {
  const w = wrinkle(v, 11, 0.045);
  let y = v.y;
  if (y < -0.25) y = -0.25 + (y + 0.25) * 0.55;
  // thùy thái dương lồi xuống ở phía trước
  const temp = -v.x > -0.3 && -v.x < 0.7 && v.y < 0 ? 0.18 * Math.exp(-((v.y + 0.45) ** 2) / 0.08) : 0;
  return new THREE.Vector3(v.x * 2.0 * (1 + w), (y * 1.45 - temp) * (1 + w), v.z * 1.25 * (1 + w));
};
/** bốn thùy đại não (xuất ra để kiểm thử hình học) */
export function brainLobes(): Record<string, THREE.BufferGeometry> {
  // biến dạng trên lưới có chỉ số rồi mới tính pháp tuyến (mặt mượt, thấy rõ khúc cuộn), sau đó chia tam giác theo thùy, giữ pháp tuyến đã tính
  const src = new THREE.SphereGeometry(1, 140, 96);
  const p = src.attributes.position as THREE.BufferAttribute;
  const orig = p.clone();
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(orig, i);
    const w = brainPt(v);
    p.setXYZ(i, w.x, w.y, w.z);
  }
  src.computeVertexNormals();
  const nrm = src.attributes.normal as THREE.BufferAttribute;
  const idx = src.index!;
  const buckets: Record<string, {pos: number[]; nor: number[]}> = {frontal: {pos: [], nor: []}, parietal: {pos: [], nor: []}, temporal: {pos: [], nor: []}, occipital: {pos: [], nor: []}};
  const m = new THREE.Vector3();
  for (let t = 0; t < idx.count; t += 3) {
    const ids = [idx.getX(t), idx.getX(t + 1), idx.getX(t + 2)];
    m.set(0, 0, 0);
    for (const i of ids) m.add(v.fromBufferAttribute(orig, i));
    const b = buckets[lobeOf(m.multiplyScalar(1 / 3))];
    for (const i of ids) {
      b.pos.push(p.getX(i), p.getY(i), p.getZ(i));
      b.nor.push(nrm.getX(i), nrm.getY(i), nrm.getZ(i));
    }
  }
  return Object.fromEntries(
    Object.entries(buckets).map(([k2, {pos, nor}]) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      return [k2, g];
    }),
  );
}
const brain = procScene({
  dist: 10,
  target: [0, -0.4, 0],
  orbit: [0, 6],
  hint: 'Não nhìn nghiêng trái (mặt hướng sang trái): chạm từng thùy, tiểu não, thân não',
  build: (k, P) => {
    const geos = brainLobes();
    const col: Record<string, string> = {frontal: '#E47E64', parietal: '#E8AE4F', temporal: '#6FB27A', occipital: '#6A93D6'};
    for (const id of ['frontal', 'parietal', 'temporal', 'occipital']) P.add(id, Object.assign(new THREE.Mesh(geos[id], mat(col[id], {roughness: 0.65})), {castShadow: true}));
    // rãnh trung tâm (trán | đỉnh) và rãnh bên (thái dương) vẽ nổi trên mặt
    const surf = (pts: [number, number][]) => pts.map(([fx, y]) => {
      const v = new THREE.Vector3(-fx, y, 0);
      v.z = Math.sqrt(Math.max(0.02, 1 - v.x * v.x - v.y * v.y));
      const w = brainPt(v.normalize());
      return [w.x, w.y, w.z + 0.06] as V3;
    });
    P.add('sulcus', grp(vtube(surf([[0.42, 0.88], [0.36, 0.6], [0.3, 0.35], [0.24, 0.1]]), 0.045, '#5C3B2E', {segs: 30, radial: 8}), vtube(surf([[0.75, -0.1], [0.4, -0.08], [0.0, -0.06], [-0.45, 0.0]]), 0.045, '#5C3B2E', {segs: 30, radial: 8})));
    // tiểu não: nhiều nếp ngang mảnh
    P.add('cerebellum', blob('#D98AA0', ellip([1.35, -1.2, 0], [0.85, 0.5, 0.95], (v) => 0.035 * Math.sin(v.y * 40)), {seg: 72}));
    // thân não → tủy sống
    P.add('brainstem', vtube([[0.35, -0.55, 0], [0.5, -1.2, 0], [0.62, -1.9, 0], [0.7, -2.5, 0]], (u) => 0.32 - 0.12 * u, '#D9A07A'));
    k.scene.add(vtube([[0.7, -2.5, 0], [0.75, -3.4, 0]], 0.19, '#F2D49A'));
    // não trung gian (đồi thị, vùng dưới đồi) nằm sâu bên trong, tuyến yên treo dưới
    P.add('diencephalon', grp(blob('#C7A3E0', ellip([0.15, -0.3, 0], [0.42, 0.3, 0.35])), at(new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 10), mat('#34D399')), -0.25, -0.78, 0)));
  },
});

// ------------------------------------------------------------------ tủy sống (đoạn + lát cắt ngang)
/** chất xám hình cánh bướm (chữ H), nhìn từ trên: sừng sau (z < 0) hẹp dài, sừng trước (z > 0) rộng */
const BUTTERFLY: [number, number][] = [[0, 0.12], [0.12, 0.08], [0.2, 0.22], [0.3, 0.36], [0.4, 0.3], [0.32, 0.12], [0.24, -0.02], [0.3, -0.2], [0.36, -0.4], [0.28, -0.44], [0.16, -0.22], [0.05, -0.1], [0, -0.1], [-0.05, -0.1], [-0.16, -0.22], [-0.28, -0.44], [-0.36, -0.4], [-0.3, -0.2], [-0.24, -0.02], [-0.32, 0.12], [-0.4, 0.3], [-0.3, 0.36], [-0.2, 0.22], [-0.12, 0.08]];
const spinal = procScene({
  dist: 9,
  target: [0, 0, 0],
  orbit: [-20, 38],
  hint: 'Một đoạn tủy sống, lát cắt ngang ở trên: chạm chất xám, chất trắng, rễ trước, rễ sau · hạt cam là xung phản xạ',
  build: (k, P) => {
    /** mặt cắt ngang trên cùng của thân tủy (trụ cao 3,2 đặt giữa gốc) */
    const TOP = 1.6;
    // chất trắng: thân tủy hình trụ
    P.add('white', new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 3.2, 48), mat('#EADFC4', {roughness: 0.55})));
    // chất xám: lát cánh bướm trên mặt cắt (mặt phẳng ngang y = TOP)
    const gray = face(BUTTERFLY.map(([x, z]) => [x * 1.45, z * 1.45] as [number, number]), '#6F625A', 0, 0.05);
    gray.rotation.x = PI / 2;
    gray.position.y = TOP + 0.03;
    P.add('gray', gray);
    const canal = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.08, 16), mat('#3A3530'));
    canal.position.y = TOP + 0.06;
    P.add('canal', canal);
    // màng tủy: ống mờ bao ngoài
    P.add('meninges', new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 3.0, 48, 1, true), mat('#C7D7F0', {transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide})), true);
    // đốt sống: thân đốt phía trước (z > 0), cung đốt ôm sau tủy, mỏm gai
    const vert = grp(
      at(new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 0.9, 40), mat('#D6C6A0', {roughness: 0.7})), 0, -0.9, 1.75),
      at(new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.2, 14, 40, PI * 1.25), mat('#D6C6A0', {roughness: 0.7})), 0, -0.9, 0),
      at(new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.45, 1.2), mat('#D6C6A0', {roughness: 0.7})), 0, -1.05, -1.6),
    );
    (vert.children[0] as THREE.Mesh).scale.set(1, 1, 0.8);
    (vert.children[1] as THREE.Mesh).rotation.set(PI / 2, 0, -PI * 0.125 + PI);
    P.add('vertebra', vert);
    // rễ sau (có hạch) và rễ trước hai bên, nhập thành dây thần kinh tủy
    const y = 0.75;
    const dors = grp();
    const vent = grp();
    const nerve = grp();
    for (const s of [-1, 1]) {
      dors.add(vtube([[s * 0.35, y + 0.1, -0.4], [s * 0.9, y + 0.05, -0.55], [s * 1.5, y, -0.35]], 0.06, '#F2B544'));
      dors.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.16, 18, 12), mat('#F2B544')), s * 1.2, y + 0.03, -0.5, [1.4, 1, 1]));
      vent.add(vtube([[s * 0.35, y - 0.05, 0.35], [s * 0.9, y - 0.05, 0.35], [s * 1.5, y, 0.1]], 0.06, '#E07B39'));
      nerve.add(vtube([[s * 1.5, y, -0.12], [s * 2.2, y - 0.15, 0], [s * 3.0, y - 0.45, 0.2]], 0.1, '#F59E0B'));
    }
    P.add('dorsal', dors);
    P.add('ventral', vent);
    P.add('nerve', nerve);
    // cung phản xạ: xung vào theo rễ sau → chất xám → ra theo rễ trước
    const arc: V3[] = [[3.0, y - 0.45, 0.2], [2.2, y - 0.15, 0], [1.5, y, -0.35], [0.9, y + 0.05, -0.55], [0.35, y + 0.1, -0.4], [0.15, y + 0.05, 0], [0.35, y - 0.05, 0.35], [0.9, y - 0.05, 0.35], [1.5, y, 0.1], [2.2, y - 0.15, 0.05], [3.0, y - 0.45, 0.25]];
    const dots = swarm(10, 0.07, '#FF8A1F', {emissive: '#FF8A1F', emissiveIntensity: 1});
    Object.assign(dots.material as THREE.Material, {depthTest: false, transparent: true, opacity: 0.9});
    dots.renderOrder = 3;
    k.scene.add(dots);
    return (s, now) => {
      let n = 0;
      if (s.flow !== '0')
        for (let i = 0; i < 10; i++) {
          const [x, yy, z] = polyAt(arc, (now * 0.12 + i / 10) % 1);
          dots.at(n++, x, yy, z);
        }
      dots.flush(n);
      (dots.material as THREE.MeshStandardMaterial).opacity = s.sel ? 0.4 : 0.9;
    };
  },
});

export const DETAIL_SCENES: Record<string, SceneDef> = {
  DETAIL_stomach: stomach,
  DETAIL_liver: liver,
  DETAIL_small: small,
  DETAIL_large: large,
  DETAIL_lungs: lungs,
  DETAIL_kidney: kidney,
  DETAIL_brain: brain,
  DETAIL_spinal: spinal,
};
