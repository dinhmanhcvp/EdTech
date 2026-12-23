/**
 * Nam châm điện 3D: ống dây đồng quấn trên ống nhựa trong, lõi thép kéo được (chuột, bút, ngón tay; trên bảng phấn bàn tay rê
 * ngang qua đại lượng x), đường sức lấy từ cùng mô hình với bản 2D (electromagnetField) quay quanh trục ống, hạt sáng chạy dọc
 * đường sức nhanh dần theo B, hạt mang điện chạy trên dây, kim nam châm quanh ống quay theo từ trường.
 * Nhìn chính diện, sát ống dây: tay đưa ngang trên hình phấn thì lõi đi ngang đúng chiều đó trên màn chiếu.
 */
import * as THREE from 'three';
import {f1, f2} from '../../utils/presets/sceneKit';
import {COIL_L, COIL_R, CORE_L, CORE_R, electromagnet, fieldAt, fieldLevel, fieldLines, wiresOf} from '../../utils/presets/electromagnetField';
import {setLine, type Kit, type SceneDef} from './Stage3D';
import {group, mat, swarm, V} from './Scenes3DMore';
import {alongAxisPlane} from './dragKit';

const S = 0.13; // đơn vị cảnh mỗi cm
const H = 0.75; // độ cao trục ống trên mặt đế
const CLIP = {x: 17, r: 9}; // chỉ vẽ đường sức trong khoảng này (cm) cho cảnh gọn
const AZ = [0, Math.PI / 3, (2 * Math.PI) / 3]; // ba mặt phẳng chứa trục: đường sức có dấu ±r nên thành sáu hướng
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** đường xoắn ốc của ống dây dọc trục x */
class Helix extends THREE.Curve<THREE.Vector3> {
  constructor(private turns: number) {
    super();
  }
  getPoint(u: number, out = new THREE.Vector3()) {
    const a = u * this.turns * Math.PI * 2;
    return out.set((-COIL_L / 2 + COIL_L * u) * S, H + COIL_R * S * Math.cos(a), COIL_R * S * Math.sin(a));
  }
}

function needle(): {g: THREE.Group; hand: THREE.Group} {
  const g = new THREE.Group();
  const cone = new THREE.ConeGeometry(0.035, 0.2, 14);
  const n = new THREE.Mesh(cone, mat('#D9481C', {metalness: 0.2}));
  n.rotation.z = -Math.PI / 2;
  n.position.x = 0.1;
  const s = new THREE.Mesh(cone, mat('#B8B2A5', {metalness: 0.2}));
  s.rotation.z = Math.PI / 2;
  s.position.x = -0.1;
  const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.02, 32), mat('#FBF9F4', {roughness: 0.6}));
  dial.position.y = -0.03;
  const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.05, 8), mat('#2B2823'));
  const hand = new THREE.Group();
  hand.add(n, s);
  g.add(dial, pin, hand);
  g.rotation.x = Math.PI / 2; // mặt kim hướng về người xem
  return {g, hand};
}

export const ELECTROMAGNET_SCENES: Record<string, SceneDef> = {
  PHYS_ELECTROMAGNET: {
    floor: true,
    dist: 3.5,
    target: [0, 0.78, 0],
    orbit: () => [0, 7],
    autoFit: false, // lõi ở xa ống thì nằm ngoài khung, không lùi máy quay ra làm ống nhỏ lại
    setup: (k: Kit) => {
      const root = group(k);
      // đế gỗ và hai giá đỡ
      const base = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.08, 2.4), mat('#B98952', {roughness: 0.7}));
      base.position.y = 0.04;
      base.receiveShadow = true;
      root.add(base);
      for (const x of [-0.55, 0.55]) {
        const st = new THREE.Mesh(new THREE.BoxGeometry(0.08, H - 0.08, 0.3), mat('#8A6A44', {roughness: 0.6}));
        st.position.set(x, (H + 0.08) / 2 - COIL_R * S / 2, 0);
        st.castShadow = true;
        root.add(st);
      }
      // ống nhựa trong
      const former = new THREE.Mesh(
        new THREE.CylinderGeometry(COIL_R * S * 0.9, COIL_R * S * 0.9, COIL_L * S * 1.06, 40, 1, true),
        new THREE.MeshStandardMaterial({color: '#E8F0FF', transparent: true, opacity: 0.22, roughness: 0.1, side: THREE.DoubleSide, depthWrite: false}),
      );
      former.rotation.z = Math.PI / 2;
      former.position.y = H;
      root.add(former);
      // cuộn dây (dựng lại khi N đổi)
      const copper = mat('#C2751A', {metalness: 0.85, roughness: 0.28});
      const coil = new THREE.Mesh(new THREE.BufferGeometry(), copper);
      coil.castShadow = true;
      root.add(coil);
      let turnsNow = 0;
      let helix = new Helix(1);
      // lõi thép, hai đầu nhuốm màu cực khi bị từ hóa
      const core = new THREE.Group();
      const steel = new THREE.Mesh(new THREE.CylinderGeometry(CORE_R * S, CORE_R * S, CORE_L * S, 40), mat('#7C858F', {metalness: 0.75, roughness: 0.38}));
      steel.rotation.z = Math.PI / 2;
      steel.castShadow = true;
      const capGeo = new THREE.CylinderGeometry(CORE_R * S * 1.01, CORE_R * S * 1.01, 0.12, 40);
      const caps = [0, 1].map((i) => {
        const m = new THREE.Mesh(capGeo, new THREE.MeshStandardMaterial({color: '#9AA3AE', metalness: 0.6, roughness: 0.35, emissive: i ? '#D9481C' : '#2459C9', emissiveIntensity: 0}));
        m.rotation.z = Math.PI / 2;
        m.position.x = ((i ? 1 : -1) * (CORE_L * S - 0.12)) / 2;
        return m;
      });
      // giá chữ V đỡ lõi khi lõi nằm ngoài ống (trong ống thì lõi tựa lên ống nhựa)
      const stand = new THREE.Group();
      for (const dx of [-0.3, 0.3]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, H - CORE_R * S - 0.08, 0.2), mat('#8A6A44', {roughness: 0.6}));
        leg.position.set(dx, -(H - CORE_R * S - 0.08) / 2 - CORE_R * S, 0);
        leg.castShadow = true;
        stand.add(leg);
      }
      core.add(steel, ...caps, stand);
      core.position.y = H;
      root.add(core);
      const slide = new THREE.Plane();
      k.drag(core, {plane: slide, onMove: (pt) => k.set('x', clamp(pt.x / S, -18, 18))});
      // nguồn điện và dây nối
      const bat = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.28, 0.36), mat('#2B2823', {roughness: 0.5}));
      bat.position.set(0, 0.22, -0.75);
      bat.castShadow = true;
      root.add(bat);
      const term = [-0.22, 0.22].map((x) => {
        const m = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.08, 16), mat('#C9A227', {metalness: 0.9}));
        m.position.set(x, 0.4, -0.75);
        root.add(m);
        return m;
      });
      const ends = [V(-COIL_L * S / 2, H - COIL_R * S, 0), V(COIL_L * S / 2, H - COIL_R * S, 0)];
      const leads = ends.map((e, i) => {
        const tp = term[i].position.clone().setY(0.44);
        return new THREE.CatmullRomCurve3([e, V(e.x, 0.12, -0.2), V(tp.x + (i ? 0.25 : -0.25), 0.12, -0.75), tp]);
      });
      for (const c of leads) {
        const m = new THREE.Mesh(new THREE.TubeGeometry(c, 40, 0.018, 8), mat('#C2751A', {metalness: 0.6, roughness: 0.4}));
        m.castShadow = true;
        root.add(m);
      }
      // đường sức và hạt chạy dọc
      const lines = k.line('#2459C9', 2, [], true);
      root.add(lines);
      const flow = swarm(160, 0.022, '#6C8CFF', {emissive: '#6C8CFF', emissiveIntensity: 0.8});
      const charge = swarm(48, 0.02, '#FFB74D', {emissive: '#FFB74D', emissiveIntensity: 0.9});
      root.add(flow, charge);
      let key = '';
      let paths: THREE.Vector3[][] = [];
      // kim nam châm trong mặt phẳng đứng chứa trục ống (cm: dọc trục, cao hơn trục)
      const spots: [number, number][] = [[-10, 4.4], [0, 5], [10, 4.4], [-10, -3.4], [10, -3.4]];
      const needles = spots.map(([x, y]) => {
        const n = needle();
        n.g.position.set(x * S, H + y * S, 0.05);
        root.add(n.g);
        return n.hand;
      });
      const pullArrow = k.arrow('#D9481C', 0.03);
      root.add(pullArrow.obj);
      const tagN = k.label('N', '#D9481C');
      const tagS = k.label('S', '#2459C9');
      const tagCore = k.label('lõi sắt · kéo ngang', '#4B5058', true);
      const tagBat = k.label('', '#2B2823', true);

      return ({p, t}) => {
        const {B, B0, f, pull} = electromagnet(p.N, p.I, p.x);
        const lv = fieldLevel(B);
        const sg = p.I < 0 ? -1 : 1;
        const on = B0 > 0;
        alongAxisPlane(slide, k.camera, V(1, 0, 0), V(0, H, 0));
        // cuộn dây: quấn thưa để thấy lõi bên trong
        const turns = Math.round(clamp(p.N / 45, 6, 22));
        if (turns !== turnsNow) {
          turnsNow = turns;
          helix = new Helix(turns);
          coil.geometry.dispose();
          coil.geometry = new THREE.TubeGeometry(helix, turns * 24, 0.022, 8, false);
        }
        // lõi
        core.position.x = p.x * S;
        stand.visible = Math.abs(p.x) > (COIL_L + CORE_L) / 2 - 1.5;
        const mag = on ? Math.min(1, (B / 1.6) * (f > 0 ? 1 : 0.3) + (f > 0 ? 0.15 : 0)) : 0;
        caps.forEach((c, i) => {
          const north = (i === 1) === sg > 0;
          const m = c.material as THREE.MeshStandardMaterial;
          m.emissive.set(north ? '#D9481C' : '#2459C9');
          m.emissiveIntensity = 0.9 * mag;
        });
        // đường sức (tính lại khi N, I, x đổi)
        const nk = `${p.N}|${p.I}|${p.x}`;
        if (nk !== key) {
          key = nk;
          paths = [];
          const segs: number[] = [];
          for (const l of fieldLines(p.N, p.I, p.x))
            for (const a of AZ) {
              const pts = l.filter(([x, r]) => Math.abs(x) < CLIP.x && Math.abs(r) < CLIP.r).map(([x, r]) => V(x * S, H + r * S * Math.cos(a), r * S * Math.sin(a)));
              if (pts.length < 2) continue;
              paths.push(pts);
              for (let i = 1; i < pts.length; i++) if (pts[i].distanceTo(pts[i - 1]) < 0.2) segs.push(pts[i - 1].x, pts[i - 1].y, pts[i - 1].z, pts[i].x, pts[i].y, pts[i].z);
            }
          setLine(lines, segs.length ? segs : [0, 0, 0, 0, 0, 0]);
          lines.visible = segs.length > 0;
          const lm = lines.material as THREE.Material & {color: THREE.Color; opacity: number; transparent: boolean};
          lm.color.set(new THREE.Color('#A9BDEB').lerp(new THREE.Color('#1E4FD0'), lv));
          lm.transparent = true;
          lm.opacity = 0.35 + 0.6 * lv;
          // kim la bàn: chỉ theo B (tắt điện thì chỉ về một hướng cố định)
          const w = wiresOf(p.N, p.I, p.x);
          spots.forEach(([x, y], i) => {
            const [bx, br] = on ? fieldAt(w, x, Math.abs(y)) : [0, 0];
            const by = y < 0 ? -br : br;
            needles[i].rotation.y = Math.hypot(bx, by) > 1e-9 ? Math.atan2(by, bx) : Math.PI / 2;
          });
        }
        // hạt sáng chạy dọc đường sức, nhanh hơn khi B lớn
        let n = 0;
        const v = 0.04 + 0.18 * lv;
        for (let i = 0; i < paths.length && n < 160; i++) {
          const pl = paths[i];
          // điểm trên đường sức cách đều nhau (bước lần cố định) nên vị trí theo chỉ số là vị trí theo độ dài
          for (let j = 0; j < 2 && n < 160; j++) {
            const u = (((j / 2 + t * v + (i % 3) * 0.13) % 1) + 1) % 1;
            const P = pl[Math.round(u * (pl.length - 1))];
            flow.at(n++, P.x, P.y, P.z, 0.8 + lv * 0.6);
          }
        }
        flow.flush(on ? n : 0);
        // hạt mang điện chạy theo vòng dây (chiều theo dấu I)
        let m = 0;
        if (on)
          for (let j = 0; j < 48; j++) {
            const u = (((j / 48 + sg * t * (0.01 + 0.006 * Math.abs(p.I))) % 1) + 1) % 1;
            const P = helix.getPoint(u);
            charge.at(m++, P.x, P.y, P.z);
          }
        charge.flush(m);
        // lực hút lõi vào ống
        if (pull > 0 && on) {
          const dir = p.x > 0 ? -1 : 1;
          const x0 = core.position.x + (dir * CORE_L * S) / 2;
          pullArrow.set(V(x0, H - 0.32, 0), V(x0 + dir * (0.15 + 0.6 * pull * Math.min(1, B0 / 0.02)), H - 0.32, 0));
          pullArrow.obj.visible = true;
        } else pullArrow.obj.visible = false;
        // nhãn
        const nx = (sg > 0 ? 1 : -1) * (COIL_L / 2 + 2.5) * S;
        tagN(on ? V(nx, H + 0.45, 0) : null, root);
        tagS(on ? V(-nx, H + 0.45, 0) : null, root);
        tagCore(V(core.position.x, H - 0.3, 0.2), root);
        tagBat(V(0, 0.2, 0.5), root, `I = ${f1(Math.abs(p.I))} A · N = ${p.N}`);
        const Bs = B >= 1 ? `${f2(B)} T` : `${f1(B * 1000, B < 0.01 ? 2 : 1)} mT`;
        k.caption(
          on
            ? `B ở tâm ống = ${Bs}${B / B0 > 1.5 ? ` (×${f1(B / B0, 0)} nhờ lõi sắt)` : ''}`
            : 'Tắt dòng điện (I = 0): không có từ trường\nSắt non không giữ từ tính',
        );
      };
    },
  },
};
