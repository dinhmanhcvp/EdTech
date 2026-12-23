import {polyAt, type V3} from '../../utils/presets/scene3dExtra';
import {loadModel, partOf} from './labParts';
import {ORGAN_SCENES, partInfo, parts} from './Scenes3DOrgans';
import type {Kit, SceneDef} from './Stage3D';
import * as THREE from 'three';
import {swarm} from './Scenes3DMore';
import {BODY_SCENES} from './Scenes3DBody';
import {DETAIL_SCENES} from './Scenes3DDetail';
import {ORGAN_SYS_SCENES} from './Scenes3DOrganSys';

/**
 * Bốn sơ đồ cơ quan dựng bằng Blender (`board_parts4.py` → `board-parts4.glb`): mỗi bộ phận là một lưới tên `<tiền tố>_<id bộ phận>`.
 * Chạm để chọn (tô sáng, các phần khác mờ đi), hạt chuyển động dọc đường đi. Các đường `FLOW_*` đi theo lòng ống của lưới trong GLB (đổi mô hình thì đo lại).
 */
const LIB = '/models/board-parts4.glb';
/** bán kính hạt chuyển động (đơn vị cảnh; mô hình cao ~7): đủ to để thấy từ cuối lớp */
export const FLOW_DOT = 0.11;

const SMALL: V3[] = [[0.6, 3.0, 0.1], [0.65, 2.7, 0.1], [-0.6, 2.5, 0.1], [0.6, 2.2, 0.1], [-0.6, 1.9, 0.1], [0.6, 1.6, 0.1], [-0.5, 1.3, 0.1]];
const LARGE: V3[] = [[-1.12, 1.35, 0], [-1.12, 3.0, 0], [-0.85, 3.2, 0], [0.45, 3.15, 0], [0.68, 2.9, 0], [0.7, 1.6, 0], [0.3, 1.35, 0], [-0.22, 1.3, 0], [-0.25, 0.9, 0]];
export const FLOW_DIG: V3[] = [[0, 6.6, 0.3], [-0.2, 6.15, 0.2], [-0.24, 5.4, 0], [-0.22, 4.7, 0.05], [0.4, 3.75, 0.1], ...SMALL, ...LARGE, [0, 0.2, 0]];
const BRL: V3[] = [[0, 4.3, 0], [-0.7, 3.7, 0], [-1.3, 3.1, 0], [-1.55, 2.4, 0], [-1.65, 1.9, 0]];
const BRR: V3[] = BRL.map(([x, y, z]) => [-x, y, z] as V3);
export const FLOW_RES: V3[][] = [[[0, 6.5, 0.4], [0, 6, 0.2], ...BRL], [[0, 6.5, 0.4], [0, 6, 0.2], ...BRR]];
export const FLOW_EAR: V3[] = [[-4.7, 0, 0], [-3.9, 0, 0], [-1.6, 0, 0], [-1.1, 0.15, 0], [-0.7, 0.4, 0], [-0.4, 0, 0], [1.6, -0.5, 0]];
const TUB: V3[] = [[-0.9, 4.1, 0], [-0.2, 3.9, 0], [0.4, 3.5, 0], [-0.2, 3.1, 0], [0.5, 2.7, 0], [-0.1, 2.3, 0], [0.3, 1.5, 0], [0, 0.9, 0], [0.7, 0.9, 0], [1.0, 2.0, 0], [1.4, 3.2, 0], [1.8, 3.8, 0], [2.3, 4.2, 0]];
/** tia sáng vào mắt (mắt bổ đôi, nửa còn lại ở z < 0): ba tia song song khúc xạ qua giác mạc và thể thủy tinh, hội tụ ở điểm vàng */
export const FLOW_EYE: V3[][] = [0.55, 0, -0.55].map((h) => [[-3.8, h, 0.1], [-1.62, h * 0.95, 0.1], [-0.95, h * 0.6, 0.1], [1.42, 0, 0.1]] as V3[]);
export const FLOW_NEPH: V3[] = [[-1.5, 4.6, 0], ...TUB, [2.3, 3.0, 0], [2.3, 1.2, 0], [1.9, 0.5, 0], [1.4, 0.15, 0], [0.6, -0.7, 0], [0.2, -1.4, 0]];

interface OrganDef {
  prefix: string;
  ids: string[];
  flows: V3[][];
  color: string;
  dots: number;
  /** biên độ dao động ngang của hạt (sóng âm) */
  wave?: number;
  dist: number;
  target: [number, number, number];
  hint: string;
  /** bộ phận chỉ để nhìn (không chạm chọn), vd. củng mạc làm nền cho mắt bổ đôi */
  deco?: string[];
}
function organ(def: OrganDef): SceneDef {
  return {
    noGrid: true,
    dist: def.dist,
    target: def.target,
    orbit: () => [0, 6],
    setup: (k: Kit) => {
      // mô hình to vừa khung, vật liệu không trong như kính, có đèn bám máy quay, tên trên từng bộ phận
      const P = parts(k, {fit: true, minOpacity: 0.62, lights: true, names: true});
      loadModel(LIB)
        .then((lib) =>
          {
            def.ids.forEach((id) => {
              const sk = partOf(lib, def.prefix + id);
              if (sk) P.add(id, sk.obj);
            });
            def.deco?.forEach((id) => {
              const sk = partOf(lib, def.prefix + id);
              if (sk) k.scene.add(sk.obj);
            });
          },
        )
        .catch(() => k.caption('Không tải được mô hình 3D — chuyển sang bản 2D'));
      // hạt to, tự phát sáng và vẽ đè (như soi xuyên thành ống): luôn thấy thức ăn / khí / sóng âm đang đi tới đâu
      const sw = swarm(def.dots * def.flows.length, FLOW_DOT * Math.max(0.65, def.dist / 13), def.color, {roughness: 0.2, emissive: def.color, emissiveIntensity: 1});
      Object.assign(sw.material as THREE.Material, {depthTest: false, transparent: true, opacity: 0.88});
      sw.renderOrder = 3;
      k.scene.add(sw);
      // vệt đường đi mờ dưới các hạt: thấy trọn lộ trình, cả đoạn khuất sau cơ quan
      const trail = def.flows.map((fl) => {
        const pts: number[] = [];
        for (let i = 0; i <= 80; i++) pts.push(...polyAt(fl, Math.min(i / 80, 0.9999)) // f = 1 quay về điểm đầu
          .map((c, j) => (j === 2 ? c + 0.12 : c)));
        const l = k.line(def.color, 3, pts);
        Object.assign(l.material, {transparent: true, opacity: 0.4, depthTest: false});
        l.renderOrder = 2;
        k.scene.add(l);
        return l;
      });
      return ({s}) => {
        const now = typeof performance !== 'undefined' ? performance.now() / 1000 : 0;
        let n = 0;
        if (s.flow === '1')
          def.flows.forEach((fl) => {
            for (let i = 0; i < def.dots; i++) {
              const u = (now * 0.06 + i / def.dots) % 1;
              const [x, y, z] = polyAt(fl, u);
              sw.at(n++, x, y + (def.wave ? Math.sin(u * 40 - now * 6) * def.wave * (1 - u * 0.6) : 0), z + 0.12);
            }
          });
        sw.flush(n);
        trail.forEach((l) => (l.visible = s.flow === '1'));
        // đang xem một bộ phận: hạt và vệt nhạt đi, không che bộ phận đó
        (sw.material as THREE.MeshStandardMaterial).opacity = s.sel ? 0.45 : 0.88;
        trail.forEach((l) => (l.material.opacity = s.sel ? 0.18 : 0.4));
        P.paint(s.sel, (id) => s[`L:${id}`] ?? id, def.hint, (id) => partInfo(s, id));
      };
    },
  };
}

export const BLENDER_ORGANS: Record<string, SceneDef> = {
  BIO_DIGESTIVE_SYSTEM: organ({prefix: 'dig_', ids: ['mouth', 'esophagus', 'liver', 'gallbladder', 'stomach', 'pancreas', 'small', 'large', 'anus'], flows: [FLOW_DIG], color: '#FFD166', dots: 16, dist: 15, target: [0, 3.4, 0], hint: 'Chạm một cơ quan để xem chi tiết; hạt vàng là thức ăn đi qua ống tiêu hóa'}),
  BIO_RESPIRATORY_SYSTEM: organ({prefix: 'res_', ids: ['nose', 'trachea', 'bronchi', 'lungs', 'alveoli', 'diaphragm'], flows: FLOW_RES, color: '#60A5FA', dots: 10, dist: 15, target: [0, 3.4, 0], hint: 'Chạm một bộ phận để xem chi tiết; hạt xanh là không khí khi hít vào'}),
  BIO_SENSE_ORGANS: organ({prefix: 'eye_', ids: ['cornea', 'iris', 'lens', 'vitreous', 'retina', 'fovea', 'nerve'], deco: ['sclera'], flows: FLOW_EYE, color: '#FFD166', dots: 8, dist: 7, target: [0.2, 0, 0], hint: 'Mắt bổ đôi: chạm một bộ phận để xem chi tiết; hạt vàng là tia sáng hội tụ về điểm vàng'}),
  BIO_EAR_HEARING: organ({prefix: 'ear_', ids: ['pinna', 'canal', 'drum', 'ossicles', 'cochlea', 'nerve', 'canals'], flows: [FLOW_EAR], color: '#60A5FA', dots: 14, wave: 0.18, dist: 13, target: [0, 0, 0], hint: 'Chạm một bộ phận để xem chi tiết; hạt xanh là sóng âm truyền vào tai'}),
  BIO_NEPHRON: organ({prefix: 'neph_', ids: ['capsule', 'glomerulus', 'arteriole', 'capillary', 'tubule', 'collecting', 'pelvis'], flows: [FLOW_NEPH], color: '#F59E0B', dots: 18, dist: 13, target: [0, 2.6, 0], hint: 'Chạm một bộ phận của nephron để xem chi tiết; hạt cam là dịch lọc'}),
};

/** Tất cả sơ đồ 3D của ANATOMY_FLOW và PROCESS_STEPS (dựng bằng three thuần và bằng Blender). */
export const ALL_ORGAN_SCENES: Record<string, SceneDef> = {...ORGAN_SCENES, ...BLENDER_ORGANS, ...BODY_SCENES, ...ORGAN_SYS_SCENES, ...DETAIL_SCENES};
