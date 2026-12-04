import * as THREE from 'three';
import {polyAt} from '../../utils/presets/scene3dExtra';
import {mat, swarm} from './Scenes3DMore';
import {at, blob, ellip, ghostMat, grp, procScene, vtube, wrinkle, type V3} from './bodyGeom';
import type {Kit, SceneDef} from './Stage3D';

/**
 * Atlas cơ thể người, cấp toàn thân: hệ thần kinh trong bóng người (não, tủy, dây thần kinh, chuỗi hạch) và "cơ thể người" với các hệ
 * cơ quan đặt đúng chỗ (chạm một hệ → tô nổi cả hệ; chạm lại → mở sơ đồ 3D riêng của hệ đó). Người cao ~7 đơn vị, chân ở y = 0.
 */

/** bóng người mờ làm nền định vị (không chạm chọn) */
function silhouette(k: Kit, opacity = 0.1) {
  const m = ghostMat('#E7BFA0', opacity);
  const g = grp(
    at(new THREE.Mesh(new THREE.SphereGeometry(0.56, 32, 24), m), 0, 6.25, 0, [0.9, 1.08, 1]),
    at(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.5, 20), m), 0, 5.5, 0),
    at(new THREE.Mesh(new THREE.CapsuleGeometry(0.62, 1.7, 8, 24), m), 0, 4.0, 0, [1, 1, 0.55]),
    at(new THREE.Mesh(new THREE.CapsuleGeometry(0.5, 0.5, 8, 24), m), 0, 2.85, 0, [1, 1, 0.6]),
  );
  for (const s of [-1, 1]) {
    const arm = vtube([[s * 0.75, 5.0, 0], [s * 1.0, 4.0, 0.05], [s * 1.15, 3.0, 0.15], [s * 1.25, 2.45, 0.2]], (u) => 0.17 - 0.06 * u, '#E7BFA0', {}, {transparent: true, opacity, depthWrite: false});
    const leg = vtube([[s * 0.32, 2.7, 0], [s * 0.36, 1.5, 0.05], [s * 0.36, 0.25, 0], [s * 0.38, 0.05, 0.2]], (u) => 0.24 - 0.1 * u, '#E7BFA0', {}, {transparent: true, opacity, depthWrite: false});
    g.add(arm, leg);
  }
  k.scene.add(g);
  return g;
}
const SPINE: V3[] = [[0, 5.55, -0.1], [0, 5.0, -0.18], [0, 4.3, -0.26], [0, 3.6, -0.22], [0, 3.0, -0.12]];

/** dây thần kinh tủy và dây thần kinh chính ra tay, chân, liên sườn */
function nerveLines(r = 0.028): THREE.Mesh[] {
  const out: THREE.Mesh[] = [];
  for (const s of [-1, 1]) {
    out.push(vtube([[0, 5.05, -0.18], [s * 0.45, 5.0, -0.05], [s * 0.78, 4.9, 0], [s * 1.02, 3.95, 0.05], [s * 1.17, 2.95, 0.15], [s * 1.27, 2.4, 0.22]], r, '#F2A93B'));
    out.push(vtube([[0, 3.05, -0.12], [s * 0.2, 2.75, -0.05], [s * 0.34, 1.6, 0.05], [s * 0.36, 0.3, 0.05], [s * 0.4, 0.06, 0.25]], r * 1.2, '#F2A93B'));
    for (let y = 4.6; y > 3.3; y -= 0.3) out.push(vtube([[0, y, -0.24], [s * 0.35, y - 0.05, -0.2], [s * 0.58, y - 0.15, 0.05], [s * 0.4, y - 0.25, 0.32]], r * 0.6, '#F2A93B', {segs: 16, radial: 6}));
    out.push(vtube([[0, 5.75, 0.05], [s * 0.25, 5.95, 0.32], [s * 0.3, 6.1, 0.45]], r * 0.6, '#F2A93B', {segs: 12, radial: 6}));
  }
  return out;
}

const nervous = procScene({
  dist: 16,
  target: [0, 3.5, 0],
  orbit: [18, 6],
  hint: 'Chạm một bộ phận để tô nổi; chạm lần nữa để xem chi tiết (não, lát cắt tủy sống) · hạt cam: xung thần kinh từ tay về não',
  build: (k, P) => {
    silhouette(k);
    P.add('brain', blob('#F2A9A0', ellip([0, 6.32, 0.02], [0.47, 0.38, 0.5], (v) => wrinkle(v, 13, 0.05)), {seg: 80}));
    P.add('cerebellum', blob('#D98AA0', ellip([0, 5.97, -0.3], [0.28, 0.16, 0.24], (v) => 0.04 * Math.sin(v.y * 40))));
    P.add('brainstem', vtube([[0, 6.05, -0.12], [0, 5.8, -0.12], [0, 5.56, -0.1]], 0.085, '#D9A07A'));
    P.add('spinal', vtube(SPINE, (u) => 0.07 - 0.02 * u, '#F2D07A'));
    P.add('nerves', grp(...nerveLines()));
    const gang = grp();
    for (let y = 4.85; y > 3.2; y -= 0.22) for (const s of [-1, 1]) gang.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 8), mat('#9B7BEA')), s * 0.14, y, -0.16));
    gang.add(vtube([[-0.14, 4.95, -0.16], [-0.14, 3.15, -0.12]], 0.012, '#9B7BEA', {segs: 10, radial: 5}), vtube([[0.14, 4.95, -0.16], [0.14, 3.15, -0.12]], 0.012, '#9B7BEA', {segs: 10, radial: 5}));
    P.add('ganglia', gang);
    // xung cảm giác từ tay phải (của người trong hình) theo dây thần kinh vào tủy sống rồi lên não
    const path: V3[] = [[-1.27, 2.4, 0.22], [-1.17, 2.95, 0.15], [-1.02, 3.95, 0.05], [-0.78, 4.9, 0], [-0.45, 5.0, -0.05], [0, 5.05, -0.18], [0, 5.55, -0.1], [0, 5.9, -0.1], [0, 6.3, 0.05]];
    const dots = swarm(12, 0.06, '#FF8A1F', {emissive: '#FF8A1F', emissiveIntensity: 1});
    Object.assign(dots.material as THREE.Material, {depthTest: false, transparent: true, opacity: 0.9});
    dots.renderOrder = 3;
    k.scene.add(dots);
    return (s, now) => {
      let n = 0;
      if (s.flow !== '0')
        for (let i = 0; i < 12; i++) {
          const [x, y, z] = polyAt(path, (now * 0.09 + i / 12) % 1);
          dots.at(n++, x, y, z);
        }
      dots.flush(n);
      (dots.material as THREE.MeshStandardMaterial).opacity = s.sel ? 0.4 : 0.9;
    };
  },
});

/** xương: hộp sọ, cột sống, lồng ngực, chậu, xương tay chân */
function skeleton(): THREE.Group {
  const bone = '#EDE5D2';
  // hộp sọ chỉ nửa sau (bổ đôi): không che não của hệ thần kinh khi nhìn từ trước
  const g = grp(blob(bone, ellip([0, 6.28, 0], [0.52, 0.58, 0.56]), {half: true}), blob(bone, ellip([0, 5.85, 0.22], [0.3, 0.12, 0.2]), {half: true}));
  for (let y = 5.5; y > 2.9; y -= 0.17) g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.11, 12), mat(bone)), 0, y, -0.2 + 0.05 * Math.sin((y - 3) * 1.2)));
  for (let i = 0; i < 7; i++) {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(0.55 - i * 0.015, 0.025, 6, 40, Math.PI * 1.7), mat(bone));
    rib.rotation.set(Math.PI / 2 + 0.25, 0, Math.PI * 0.65);
    g.add(at(rib, 0, 4.85 - i * 0.2, 0.0, [1, 0.62, 1]));
  }
  g.add(at(new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.09, 10, 32), mat(bone)), 0, 2.8, 0, [1, 0.6, 0.55]));
  g.add(vtube([[-0.7, 5.05, 0.1], [0, 5.18, 0.22], [0.7, 5.05, 0.1]], 0.04, bone));
  for (const s of [-1, 1]) {
    g.add(vtube([[s * 0.78, 4.95, 0], [s * 1.0, 3.95, 0.05]], 0.05, bone), vtube([[s * 1.02, 3.9, 0.06], [s * 1.18, 2.95, 0.15]], 0.04, bone));
    g.add(vtube([[s * 0.32, 2.65, 0], [s * 0.36, 1.45, 0.05]], 0.07, bone), vtube([[s * 0.36, 1.4, 0.05], [s * 0.36, 0.2, 0.02]], 0.055, bone));
  }
  return g;
}

const body = procScene({
  dist: 16,
  target: [0, 3.5, 0],
  orbit: [22, 6],
  hint: 'Cơ thể người: chạm một hệ để tô nổi cả hệ; chạm lần nữa (hoặc nút trong thẻ) để mở sơ đồ 3D riêng của hệ đó',
  build: (k, P) => {
    silhouette(k, 0.09);
    // vận động: chọn được khi chạm vào chỗ không có cơ quan nào (tay, chân, sọ)
    P.add('skeletal', skeleton(), true);
    P.add('nervous', grp(blob('#F2A9A0', ellip([0, 6.32, 0.02], [0.44, 0.35, 0.46], (v) => wrinkle(v, 13, 0.05))), vtube(SPINE, 0.05, '#F2C24A'), ...nerveLines(0.022)));
    // tuần hoàn: tim, động mạch chủ và các động mạch (đỏ), tĩnh mạch chủ (xanh)
    const red = '#D8342A';
    const blue = '#2F6FD0';
    const circ = grp(blob('#C9302A', ellip([0.1, 4.3, 0.2], [0.2, 0.25, 0.2])));
    circ.add(vtube([[0.12, 4.5, 0.2], [0.12, 4.75, 0.15], [-0.05, 4.8, 0.0], [-0.05, 4.4, -0.12], [-0.03, 3.0, -0.08], [0, 2.75, -0.05]], 0.05, red));
    for (const s of [-1, 1]) {
      circ.add(vtube([[0, 2.75, -0.05], [s * 0.3, 2.55, 0.0], [s * 0.36, 1.3, 0.1], [s * 0.36, 0.25, 0.1]], 0.03, red));
      circ.add(vtube([[0.0, 4.78, 0.05], [s * 0.6, 4.95, 0.05], [s * 1.0, 3.95, 0.12], [s * 1.2, 2.5, 0.25]], 0.025, red));
      circ.add(vtube([[s * 0.08, 4.8, 0.08], [s * 0.1, 5.5, 0.1], [s * 0.12, 6.0, 0.12]], 0.025, red));
      circ.add(vtube([[s * 0.45, 0.3, 0.0], [s * 0.42, 1.4, 0.0], [s * 0.15, 2.6, -0.1]], 0.025, blue));
    }
    circ.add(vtube([[0.12, 2.65, -0.12], [0.1, 3.5, -0.15], [0.05, 4.2, 0.1]], 0.05, blue));
    P.add('circulatory', circ);
    // hô hấp: khí quản và hai lá phổi
    P.add('respiratory', grp(vtube([[0, 5.45, 0.12], [0, 4.85, 0.08]], 0.05, '#8FBCE6'), blob('#F2A9B9', ellip([-0.33, 4.35, 0.0], [0.27, 0.5, 0.22])), blob('#EFB2C1', ellip([0.35, 4.32, 0.0], [0.24, 0.47, 0.21]))));
    // tiêu hóa: thực quản, gan, dạ dày, ruột non (cuộn), ruột già (khung)
    const coil: V3[] = [];
    for (let i = 0; i <= 26; i++) coil.push([0.35 * Math.cos(i * 1.4), 3.25 - i * 0.018, 0.15 + 0.08 * Math.sin(i * 1.4)]);
    P.add('digestive', grp(
      vtube([[0, 5.4, 0.05], [0.02, 4.4, -0.05], [0.12, 3.85, 0.05]], 0.03, '#E7A99A'),
      blob('#9C4A2C', ellip([-0.25, 3.78, 0.15], [0.4, 0.2, 0.25])),
      blob('#F2A796', ellip([0.25, 3.68, 0.18], [0.26, 0.17, 0.16])),
      vtube(coil, 0.06, '#EFA48A', {segs: 160, radial: 10}),
      vtube([[-0.42, 2.85, 0.15], [-0.45, 3.4, 0.15], [0.45, 3.4, 0.15], [0.45, 2.75, 0.15], [0.05, 2.6, 0.1]], 0.07, '#C88A57'),
    ));
    // bài tiết: hai thận, niệu quản, bàng quang
    P.add('excretory', grp(
      blob('#8E3B5C', ellip([-0.28, 3.35, -0.2], [0.11, 0.2, 0.09])),
      blob('#8E3B5C', ellip([0.28, 3.32, -0.2], [0.11, 0.2, 0.09])),
      vtube([[-0.26, 3.15, -0.18], [-0.18, 2.8, -0.05], [-0.05, 2.62, 0.1]], 0.015, '#B48ADB'),
      vtube([[0.26, 3.12, -0.18], [0.18, 2.8, -0.05], [0.05, 2.62, 0.1]], 0.015, '#B48ADB'),
      blob('#C4B5FD', ellip([0, 2.58, 0.12], [0.14, 0.11, 0.12])),
    ));
    // nội tiết: tuyến yên, tuyến giáp, tuyến trên thận, tụy, tuyến sinh dục
    const gl = (x: number, y: number, z: number, s: V3) => blob('#2BB98A', ellip([x, y, z], s));
    P.add('endocrine', grp(gl(0, 6.12, 0.05, [0.05, 0.05, 0.05]), gl(-0.07, 5.2, 0.14, [0.06, 0.08, 0.04]), gl(0.07, 5.2, 0.14, [0.06, 0.08, 0.04]), gl(-0.27, 3.57, -0.2, [0.07, 0.04, 0.05]), gl(0.27, 3.54, -0.2, [0.07, 0.04, 0.05]), gl(0.08, 3.48, 0.02, [0.22, 0.05, 0.05]), gl(-0.12, 2.42, 0.12, [0.05, 0.06, 0.05]), gl(0.12, 2.42, 0.12, [0.05, 0.06, 0.05])));
  },
});

export const ORGAN_SYS_SCENES: Record<string, SceneDef> = {
  BIO_NERVOUS_SYSTEM: nervous,
  BIO_BODY_SYSTEMS: body,
};
