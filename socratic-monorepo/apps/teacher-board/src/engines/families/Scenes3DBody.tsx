import * as THREE from 'three';
import type {AtlasSpec} from '../../utils/presets/types';
import {BODY_PRESETS} from '../../utils/presets/body';
import {loadModel} from './labParts';
import type {Kit, SceneDef} from './Stage3D';

/**
 * Cảnh dùng chung của TẬP BẢN ĐỒ GIẢI PHẪU 3D (bộ xương, não, hệ cơ, cơ thể người…): mô hình Blender `tools/lab-models/body_*.py`,
 * mỗi bộ phận là nút `<prefix>_<id>` (biến thể `<prefix>_<id>__<hậu tố>` gộp chung một bộ phận, vd. nửa não phải `__R`).
 * Điều khiển qua `s`: sel (đang chọn), hov (đang rê), hide (các nhóm ẩn, cách nhau dấu phẩy), mode (chế độ xem), view (hướng nhìn);
 * `p.explode` 0–1 tách các bộ phận ra xa tâm.
 */
interface Reg {
  id: string;
  group: string;
  objs: THREE.Object3D[];
  mats: THREE.MeshStandardMaterial[];
  home: THREE.Vector3[];
  center: THREE.Vector3;
  ghost: boolean;
}

export function bodyScene(spec: AtlasSpec): SceneDef {
  const views = spec.views ?? [['Trước', 0, 6]];
  return {
    noGrid: true,
    dist: spec.dist,
    target: spec.target,
    orbit: ({s}) => {
      const v = views.find((x) => x[0] === s.view) ?? views[0];
      return [v[1], v[2]];
    },
    setup: (k: Kit) => {
      const reg = new Map<string, Reg>();
      const tagSel = k.label('', '#A8481C');
      const tagHov = k.label('', '#1D1B16', true, 12);
      const mid = new THREE.Vector3(...spec.target);
      const goal = new THREE.Vector3(...spec.target);
      const box = new THREE.Box3();
      let lastSel = '';
      const groupOf = new Map<string, string>();
      spec.groups.forEach((g) => g.ids.forEach((id) => groupOf.set(id, g.id)));
      loadModel(spec.model)
        .then((lib) => {
          const all: THREE.Object3D[] = [];
          lib.traverse((o) => {
            if (o.name.startsWith(spec.prefix + '_')) all.push(o);
          });
          for (const src of all) {
            const rest = src.name.slice(spec.prefix.length + 1);
            const id = rest.split('__')[0];
            const group = groupOf.get(id);
            if (!group) continue;
            const obj = src.clone(true);
            obj.userData.suffix = rest.includes('__') ? rest.split('__')[1] : '';
            const ghost = !!spec.ghost?.includes(group);
            let r = reg.get(id);
            if (!r) reg.set(id, (r = {id, group, objs: [], mats: [], home: [], center: new THREE.Vector3(), ghost}));
            obj.traverse((c) => {
              const m = c as THREE.Mesh;
              if (!m.isMesh || !m.material) return;
              const mat = (m.material as THREE.MeshStandardMaterial).clone();
              if (ghost) {
                mat.transparent = true;
                mat.opacity = 0.16;
                mat.depthWrite = false;
                mat.roughness = 0.35;
                m.renderOrder = 5;
              } else {
                m.castShadow = true;
                if (spec.tone) mat.color.multiplyScalar(spec.tone);
              }
              mat.userData.o = mat.opacity;
              mat.userData.t = mat.transparent;
              mat.userData.c = mat.color.clone();
              m.material = mat;
              r!.mats.push(mat);
            });
            k.scene.add(obj);
            r.objs.push(obj);
            r.home.push(obj.position.clone());
            if (!ghost) k.pick(obj, id);
          }
          reg.forEach((r) => {
            box.makeEmpty();
            r.objs.forEach((o) => box.expandByObject(o));
            box.getCenter(r.center);
          });
        })
        .catch(() => k.caption('Không tải được mô hình 3D — chuyển sang bản 2D'));
      const v = new THREE.Vector3();
      return ({p, s}) => {
        const hide = new Set((s.hide ?? '').split(',').filter(Boolean));
        const mode = spec.modes?.find((m) => m.id === s.mode);
        const ex = (p.explode ?? 0) * 0.55;
        const sel = s.sel ?? '';
        const hov = s.hov ?? '';
        reg.forEach((r) => {
          const off = v.copy(r.center).sub(mid).multiplyScalar(ex);
          const gone = hide.has(r.group) || !!mode?.hideIds?.includes(r.id);
          r.objs.forEach((o, i) => {
            o.visible = !gone && !(mode?.hideSuffix && o.userData.suffix === mode.hideSuffix);
            o.position.copy(r.home[i]).add(off);
          });
          if (r.ghost) return;
          const on = r.id === sel;
          const hot = !on && r.id === hov;
          r.mats.forEach((m) => {
            // tô bằng MÀU (nhân với màu đỉnh) chứ không chỉ phát sáng: phát sáng trên nền sáng làm bộ phận bạc trắng
            m.emissive.set(on ? '#8A2E0A' : hot ? '#6B4A08' : '#000000');
            m.emissiveIntensity = on ? 0.55 : hot ? 0.35 : 0;
            if (on) m.color.set('#F2864A');
            else if (hot) m.color.set('#F0C46A');
            else m.color.copy(m.userData.c as THREE.Color).multiplyScalar(sel ? 0.72 : 1);
            // nội tạng nằm lồng trong nhau: khi đã chọn một cơ quan thì các cơ quan khác trong mờ để nhìn xuyên tới nó
            if (spec.xray) {
              const dim = !!sel && !on;
              m.opacity = m.userData.o * (dim ? 0.28 : 1);
              m.transparent = m.userData.t || dim;
              m.depthWrite = !dim;
            }
          });
        });
        const label = (id: string) => s[`L:${id}`] ?? id;
        const rs = reg.get(sel);
        const rh = hov && hov !== sel ? reg.get(hov) : undefined;
        if (rs) tagSel(v.copy(rs.center).sub(mid).multiplyScalar(ex).add(rs.center), undefined, label(sel));
        else tagSel(null);
        if (rh) tagHov(v.copy(rh.center).sub(mid).multiplyScalar(ex).add(rh.center), undefined, label(hov));
        else tagHov(null);
        // chọn bộ phận nhỏ thì máy quay ngắm dần về nó; bỏ chọn thì về tâm mô hình
        if (sel !== lastSel) {
          lastSel = sel;
          if (rs) goal.copy(rs.center).lerp(mid, 0.45);
          else goal.copy(mid);
        }
        if (k.controls.target.distanceToSquared(goal) > 1e-5) {
          const d = v.copy(goal).sub(k.controls.target).multiplyScalar(0.12);
          k.controls.target.add(d);
          k.camera.position.add(d);
        }
        k.caption(rs ? label(sel) : rh ? label(hov) : spec.hint);
      };
    },
  };
}

export const BODY_SCENES: Record<string, SceneDef> = Object.fromEntries(
  Object.entries(BODY_PRESETS).flatMap(([id, spec]) => (spec.family === 'ANATOMY_FLOW' && spec.data.atlas ? [[id, bodyScene(spec.data.atlas)]] : [])),
);
