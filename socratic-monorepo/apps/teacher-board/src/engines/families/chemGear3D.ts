import * as THREE from 'three';
import {SPECIES, SUB_BY_ID} from '../../utils/lab/chem/species';
import type {Action, Derived, LabState} from '../../utils/lab/chem/types';
import type {Ptr} from './handsKit';
import {glassMaterial, partOf} from './labParts';
import {rimLight, workLight} from './rimLight';
import type {Kit} from './Stage3D';

/**
 * Dụng cụ cầm tay của bàn hóa, thao tác như thật: cắm nút cao su vào miệng ống rồi nhúng đầu ống dẫn khí sang ống khác; nhúng điện cực, nhúng nhiệt kế;
 * để đèn cồn dưới ống (ống được kẹp gỗ nhấc lên, cốc đặt trên kiềng ba chân) rồi buông tay; vặn khóa buret; chiếu đèn.
 * Đặt vào đâu thì ở lại đó cho tới khi cầm ra; buông ngoài bàn thì dụng cụ về chỗ để.
 */
export interface GearVessel {
  g: THREE.Group;
  h: number;
  r: number;
  lh: number;
}
export interface GearLive {
  lab: LabState;
  dispatch: (a: Action) => void;
  /** bài SGK đang mở (rỗng = bàn tự do) */
  lesson?: string;
  setActive?: (i: number) => void;
  /** hệ số tua nhanh thời gian phản ứng */
  scale?: number;
}
type GearId = 'stopper' | 'tip' | 'probe' | 'thermo' | 'lamp' | 'torch' | 'cock';
/** bài nào bày thêm dụng cụ nào; bàn tự do bày đủ (trừ buret) */
const GAS = new Set(['CARBONATE_ACID', 'C2H2_PREP', 'ACETIC_ACID', 'CARBONATE_BARIUM', 'HCL_METALS']);
export const gearOf = (lesson?: string): Set<GearId> => {
  if (!lesson) return new Set(['stopper', 'tip', 'probe', 'thermo', 'lamp', 'torch']);
  const s = new Set<GearId>(['lamp', 'thermo']);
  if (GAS.has(lesson)) s.add('stopper').add('tip');
  if (lesson === 'CONDUCTIVITY') s.add('probe');
  if (lesson === 'HEXANE_BR') s.add('torch');
  if (lesson === 'KMNO4_FE2') s.add('cock');
  return s;
};
const NAME: Record<GearId, string> = {stopper: 'Nút cao su có ống dẫn khí', tip: 'Đầu ống dẫn khí', probe: 'Hai điện cực than', thermo: 'Nhiệt kế', lamp: 'Đèn cồn', torch: 'Đèn chiếu', cock: 'Khóa buret'};
const Z = 1.05; // hàng ống nghiệm
/** chỗ để của từng dụng cụ và góc nằm trên bàn */
const HOME: Record<Exclude<GearId, 'cock'>, {at: [number, number, number]; rot: [number, number, number]}> = {
  stopper: {at: [-3.95, 0.16, 1.75], rot: [Math.PI / 2, 0, 0]},
  tip: {at: [-3.75, 0.05, 2.3], rot: [0, 0, -Math.PI / 2]},
  thermo: {at: [-2.65, 0.05, 2.4], rot: [0, 0, -Math.PI / 2]},
  probe: {at: [0.55, 0.12, 1.95], rot: [0, 0, -Math.PI / 2]},
  lamp: {at: [2.75, 0, 1.5], rot: [0, 0, 0]},
  torch: {at: [2.4, 0, 0.35], rot: [0, 0, 0]},
};
const TESTER: [number, number, number] = [-0.15, 0, 2.3];
const KMNO4_M = 0.02; // mol/L, theo lọ trong species.ts
const DROP = 0.2; // mL mỗi giọt (gộp vài giọt thật để chuẩn độ không quá lâu)
/** đèn cồn cách mặt bàn, ống nghiệm được nhấc lên cao bao nhiêu khi đun */
const HEAT_Y = 0.86;

export function chemGear(k: Kit, live: GearLive, vessels: GearVessel[], homes: THREE.Vector3[], distAt: (nx: number, ny: number, p: THREE.Vector3) => number) {
  const have = gearOf(live.lesson);
  const rim = rimLight();
  const light = workLight(k.scene, 0.3, 0);
  const v3 = new THREE.Vector3();
  const q4 = new THREE.Quaternion();
  const e3 = new THREE.Euler();
  const objs = new Map<GearId, THREE.Group>();
  for (const id of have) {
    if (id === 'cock') continue;
    const g = new THREE.Group();
    g.position.set(...HOME[id].at);
    g.rotation.set(...HOME[id].rot);
    g.visible = false;
    k.scene.add(g);
    objs.set(id, g);
  }
  /** dụng cụ đang ở trong / dưới bình nào (−1: ở chỗ để) */
  const inV: Record<GearId, number> = {stopper: -1, tip: -1, probe: -1, thermo: -1, lamp: -1, torch: -1, cock: -1};
  const held = new Map<GearId, Ptr>();
  const tag = k.label('');
  const readT = k.label('', '#C4141C');
  let ready = false;

  // ---- phần vẽ thêm bằng mã: cột rượu, bóng sáng, dây, ống cao su, lửa, kẹp, kiềng, buret
  const column = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 1, 10).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({color: '#D2121B'}));
  column.position.y = 0.12;
  objs.get('thermo')?.add(column);
  const rubber = new THREE.MeshStandardMaterial({color: '#B5552F', roughness: 0.75});
  const hose = new THREE.Mesh(new THREE.BufferGeometry(), rubber);
  hose.castShadow = true;
  const wires = ['#C4141C', '#1B1C20'].map((c) => new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({color: c, roughness: 0.6})));
  k.scene.add(hose, ...wires);
  hose.visible = false;
  wires.forEach((w) => (w.visible = false));
  const strand = (m: THREE.Mesh, a: THREE.Vector3, b: THREE.Vector3, out: THREE.Vector3, r: number, sag: number) => {
    const key = [a, b].map((p) => p.toArray().map((x) => x.toFixed(2)).join()).join('|');
    if (m.userData.key === key) return;
    m.userData.key = key;
    const mid = a.clone().add(b).multiplyScalar(0.5);
    mid.y = Math.max(0.03, mid.y - sag);
    m.geometry.dispose();
    m.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([a, a.clone().addScaledVector(out, 0.16), mid, b.clone().add(new THREE.Vector3(0, 0.12, 0)), b]), 40, r, 8, false);
  };
  const tester = new THREE.Group();
  tester.position.set(...TESTER);
  tester.visible = false;
  k.scene.add(tester);
  const bulbGlow = new THREE.PointLight('#FFD58A', 0, 2.6);
  bulbGlow.position.set(0.28, 0.42, 0);
  const halo = new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 14), new THREE.MeshBasicMaterial({color: '#FFE2A0', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false}));
  halo.position.set(0.28, 0.38, 0);
  tester.add(bulbGlow, halo);
  let filament: THREE.MeshStandardMaterial | null = null;
  let glow = 0;
  let clampProto: THREE.Object3D | null = null;
  const clamps = new Map<number, THREE.Object3D>();
  let tripod: THREE.Object3D | null = null;

  // ---- buret nhỏ KMnO₄ xuống cốc (gốc cảnh trên cốc)
  const bur = new THREE.Group();
  bur.visible = false;
  k.scene.add(bur);
  const cock = new THREE.Group();
  const BUR_MAX = 25;
  let burLeft = BUR_MAX;
  let dropWait = 0;
  let dropY = -1;
  const burCol = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1, 18).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({color: '#7A1460', roughness: 0.2, transparent: true, opacity: 0.92}));
  const bead = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 10), new THREE.MeshStandardMaterial({color: '#7A1460', roughness: 0.15}));
  bead.visible = false;
  k.scene.add(bead);
  const burTag = k.label('', '#7A1460');
  const BK = vessels.length - 1; // cốc thủy tinh
  let seenClock = 0;
  let bkDry = true;

  // ---- đồng hồ bấm giây để bàn: chạy theo thời gian của phản ứng
  const clock = new THREE.Group();
  clock.position.set(2.05, 0.02, 2.5);
  clock.rotation.x = -0.35;
  clock.visible = false;
  k.scene.add(clock);
  const cv = typeof document === 'undefined' ? null : document.createElement('canvas');
  if (cv) [cv.width, cv.height] = [256, 112];
  const g2 = cv?.getContext('2d') ?? null;
  const tex = cv ? new THREE.CanvasTexture(cv) : null;
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.42, 0.14), new THREE.MeshStandardMaterial({color: '#E9E4D8', roughness: 0.55}));
  body.position.y = 0.21;
  body.castShadow = true;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.64, 0.28), new THREE.MeshBasicMaterial({map: tex}));
  face.position.set(0, 0.21, 0.072);
  clock.add(body, face);
  let clockText = '';

  // ---- bài nồng độ: tấm bìa có dấu X sau mỗi ống, dung dịch đục tới đâu thì dấu X mờ tới đó (cách đọc thời gian thật của thí nghiệm)
  if (live.lesson === 'RATE_CONC' && typeof document !== 'undefined') {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    if (g) {
      g.fillStyle = '#FBF9F4';
      g.fillRect(0, 0, 128, 128);
      g.strokeStyle = '#1D1B16';
      g.lineWidth = 16;
      g.beginPath();
      g.moveTo(34, 30), g.lineTo(94, 98), g.moveTo(94, 30), g.lineTo(34, 98);
      g.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    for (let i = 0; i < 3; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.5), new THREE.MeshStandardMaterial({map: t, roughness: 0.9}));
      m.position.set(homes[i].x, 0.36, Z - 0.24);
      k.scene.add(m);
    }
  }

  const mouth = (i: number, out: THREE.Vector3) => vessels[i].g.localToWorld(out.set(0, vessels[i].h, 0));
  /** bình có miệng gần con trỏ nhất trong tầm */
  const over = (p: Ptr, skip = -1) => {
    let best = -1;
    let bd = 0.16;
    vessels.forEach((_, i) => {
      if (i === skip) return;
      const d = distAt(p.ndc.x, p.ndc.y, mouth(i, v3));
      const d2 = distAt(p.ndc.x, p.ndc.y, v3.copy(vessels[i].g.position).setY(vessels[i].g.position.y + vessels[i].h * 0.5));
      if (Math.min(d, d2) < bd) {
        bd = Math.min(d, d2);
        best = i;
      }
    });
    return best;
  };
  const tubeOnly = (id: GearId, i: number) => (id === 'stopper' && i === BK ? -1 : i);
  /** tư thế khi dụng cụ nằm trong / dưới bình `i` */
  const seat = (id: GearId, i: number, pos: THREE.Vector3, rot: THREE.Euler) => {
    const v = vessels[i];
    const b = v.g.position;
    rot.set(0, 0, 0);
    if (id === 'stopper') return mouth(i, pos), rot.copy(v.g.rotation), pos;
    if (id === 'tip') return pos.set(b.x, b.y + 0.12, b.z);
    if (id === 'probe') return pos.set(b.x, b.y + 0.06, b.z);
    if (id === 'thermo') return rot.set(0, 0, -0.08), pos.set(b.x - v.r * 0.35, b.y + 0.05, b.z);
    if (id === 'lamp') return pos.set(homes[i].x, 0, i === BK ? homes[i].z : homes[i].z + 0.72);
    return pos.set(homes[i].x, 0, homes[i].z + 0.85); // đèn chiếu đứng trước ống
  };
  /** điểm nắm của dụng cụ trên màn hình */
  const gripPt = (id: GearId, out: THREE.Vector3) => {
    if (id === 'cock') return cock.getWorldPosition(out);
    const o = objs.get(id)!;
    out.set(0, id === 'stopper' ? 0.05 : id === 'tip' ? 0.85 : id === 'probe' ? 1.1 : id === 'thermo' ? 1.2 : 0.3, 0);
    if (inV[id] < 0 && (id === 'tip' || id === 'probe' || id === 'thermo')) out.y *= 0.6;
    return o.localToWorld(out);
  };
  let heatAcc = 0;
  let boil = 0;

  return {
    have,
    objs,
    /** bày dụng cụ khi mô hình đã về; `lib` rỗng (tải lỗi) thì chỉ có đèn cồn dạng khối của cảnh chính */
    load(lib: THREE.Object3D | null) {
      ready = true;
      const glassy = (o: THREE.Object3D) =>
        o.traverse((c) => {
          const m = c as THREE.Mesh;
          if (m.isMesh && (m.material as THREE.Material).name === 'glass') (m.material = glassMaterial('#DDEBF7', 0.1)), (m.castShadow = false);
        });
      const put = (name: string, to: THREE.Object3D) => {
        const sk = lib ? partOf(lib, name) : null;
        if (sk) glassy(sk.obj), to.add(sk.obj);
        return sk;
      };
      for (const [id, n] of [['stopper', 'GasStopper'], ['tip', 'GasTip'], ['thermo', 'Thermo'], ['probe', 'Electrodes'], ['torch', 'SpotLamp']] as const) {
        const o = objs.get(id);
        if (o && put(n, o)) o.visible = true;
      }
      if (objs.has('lamp')) objs.get('lamp')!.visible = true;
      if (have.has('probe')) {
        put('TesterBase', tester);
        const b = put('TesterBulb', tester);
        b?.obj.position.set(0.28, 0.2, 0);
        filament = b?.mats.find((m) => m.name === 'filament') ?? null;
        tester.visible = true;
      }
      clampProto = lib ? partOf(lib, 'TubeClamp')?.obj ?? null : null;
      tripod = lib ? partOf(lib, 'Tripod')?.obj ?? null : null;
      if (tripod) {
        tripod.position.set(homes[BK].x, 0, homes[BK].z);
        tripod.visible = false;
        k.scene.add(tripod);
      }
      if (have.has('cock')) {
        const S = 0.72;
        bur.scale.setScalar(S);
        bur.position.set(homes[BK].x, 0, homes[BK].z);
        put('RetortStand', bur)?.obj.scale.set(1.7, 1.42, 1); // cọc giá đứng ngoài thành cốc
        const b = put('Burette', bur);
        const tipY = 1.02 / S;
        b?.obj.position.set(0, tipY, 0);
        cock.position.set(0, tipY + 0.36, 0);
        put('Stopcock', cock);
        burCol.position.set(0, tipY + 0.6, 0);
        bur.add(cock, burCol);
        bur.visible = true;
      }
      clock.visible = true;
    },
    /** các điểm cầm được dưới con trỏ (cảnh chính gọi trong `pick`) */
    pick(tryAt: (p: THREE.Vector3, id: GearId) => void) {
      if (!ready) return;
      for (const id of have) if (!(id === 'tip' && inV.tip < 0 && inV.stopper < 0 && held.has('stopper'))) tryAt(gripPt(id, new THREE.Vector3()), id);
    },
    glow: rim.want,
    grip: (id: GearId) => gripPt(id, new THREE.Vector3()),
    hover: (id: GearId) => rim.want(id === 'cock' ? cock : objs.get(id)),
    grab(id: GearId, p: Ptr) {
      held.set(id, p);
      if (id !== 'cock') inV[id] = -1;
      if (id === 'stopper' && inV.tip >= 0) inV.tip = -1; // rút nút ra thì đầu kia cũng nhấc lên
    },
    release(id: GearId, p: Ptr) {
      held.delete(id);
      if (id === 'cock') return;
      inV[id] = p.active ? tubeOnly(id, over(p, id === 'tip' ? inV.stopper : id === 'stopper' ? inV.tip : -1)) : -1;
      if (inV[id] >= 0) live.setActive?.(inV[id]);
      if (inV[id] >= 0 && id === 'lamp') heatAcc = 0;
    },
    /** bình `i` đang được nhấc lên lửa: tư thế của nó, null = đứng ở chỗ */
    lift(i: number): {pos: THREE.Vector3; tilt: number} | null {
      if (inV.lamp !== i) return null;
      return i === BK ? {pos: v3.set(homes[i].x, 1.0, homes[i].z), tilt: 0} : {pos: v3.set(homes[i].x, HEAT_Y, homes[i].z + 0.74), tilt: -0.22};
    },
    lampAt: () => inV.lamp,
    lampOut: () => held.has('lamp') || inV.lamp >= 0,
    /** đun quá lâu: số giây chất lỏng đã sôi trong bình đang đun */
    boiling: () => boil,
    putOut: () => void (inV.lamp = -1),
    step(dt: number, carry: (p: Ptr, y: number, out: THREE.Vector3) => THREE.Vector3, d: Derived[]) {
      const lab = live.lab;
      if (lab.clock < seenClock) {
        // làm lại thí nghiệm: mọi dụng cụ về chỗ, buret đầy lại
        for (const id of Object.keys(inV) as GearId[]) inV[id] = -1;
        burLeft = BUR_MAX;
      }
      // bấm "Xem thao tác mẫu": cốc đang cạn bỗng có cả KMnO₄ lẫn chất khác, buret tụt theo lượng KMnO₄ đã có trong cốc (K⁺ không phản ứng nên đếm được)
      const poured = ((lab.vessels[BK].moles['K+'] ?? 0) / KMNO4_M) * 1000;
      if (bur.visible && bkDry && poured > 0 && lab.vessels[BK].liquidMl > poured + 0.1) burLeft = Math.max(0, BUR_MAX - poured);
      bkDry = lab.vessels[BK].liquidMl < 0.01;
      seenClock = lab.clock;
      let info = '';
      const ease = 1 - Math.exp(-dt * 14);
      for (const [id, o] of objs) {
        const p = held.get(id);
        const at = new THREE.Vector3();
        let target = inV[id];
        if (p) {
          rim.want(o);
          target = tubeOnly(id, over(p, id === 'tip' ? inV.stopper : id === 'stopper' ? inV.tip : -1));
        }
        if (target >= 0) {
          seat(id, target, at, e3);
          if (p && id !== 'lamp' && id !== 'torch') at.y += 0.1; // đang cầm: lơ lửng ngay trên chỗ sẽ đặt, buông tay thì xuống hẳn
        } else if (p) {
          carry(p, id === 'lamp' || id === 'torch' ? 0.15 : 0.75, at);
          e3.set(0, 0, 0);
          if (id === 'tip' || id === 'probe') at.y -= 0.55;
          if (id === 'thermo') at.y -= 0.7;
        } else {
          at.set(...HOME[id as Exclude<GearId, 'cock'>].at);
          e3.set(...HOME[id as Exclude<GearId, 'cock'>].rot);
        }
        o.position.lerp(at, ease);
        o.quaternion.slerp(q4.setFromEuler(e3), ease);
      }
      // ---- ống cao su nối nút với đầu ống dẫn
      if (objs.has('stopper') && objs.has('tip')) {
        const s = objs.get('stopper')!;
        const t = objs.get('tip')!;
        s.updateMatrixWorld();
        t.updateMatrixWorld();
        const out = new THREE.Vector3(1, 0, 0).applyQuaternion(s.quaternion);
        strand(hose, s.localToWorld(new THREE.Vector3(0.42, 0.42, 0)), t.localToWorld(new THREE.Vector3(0, 0.95, 0)), out, 0.034, 0.1);
        hose.visible = s.visible;
      }
      // khí sinh ra ở ống có nút đi theo ống dẫn sang ống kia; thời gian của phản ứng vẫn do cảnh chính chạy
      if (inV.stopper >= 0 && inV.tip >= 0) {
        const from = lab.vessels[inV.stopper];
        const holds = Object.entries(from.moles).some(([s, n]) => n > 1e-7 && SPECIES[s]?.phase === 'g');
        if (holds && Math.random() < dt * 1.4) live.dispatch({type: 'transferGas', v: inV.stopper, to: inV.tip});
        info = holds ? `Khí từ ${from.id} đang sục qua ${lab.vessels[inV.tip].id}` : '';
      }
      // ---- bộ thử dẫn điện
      if (tester.visible) {
        const e = objs.get('probe')!;
        e.updateMatrixWorld();
        const dip = inV.probe >= 0 && lab.vessels[inV.probe];
        const on = dip ? Math.min(1, (d[inV.probe]?.conducts ?? 0) * 1.6) : 0;
        glow += (on - glow) * (1 - Math.exp(-dt * 9));
        bulbGlow.intensity = 5 * glow;
        halo.material.opacity = 0.75 * glow;
        halo.scale.setScalar(0.8 + 0.5 * glow);
        if (filament) (filament.emissive.set('#FFB347'), (filament.emissiveIntensity = 6 * glow));
        [0.05, 0.48].forEach((x, i) => {
          strand(wires[i], new THREE.Vector3(TESTER[0] + x, 0.19, TESTER[2] + 0.25), e.localToWorld(new THREE.Vector3(i ? 0.07 : -0.07, 1.29, 0)), new THREE.Vector3(0, 0.4, 0.5), 0.013, 0.25);
          wires[i].visible = true;
        });
        if (dip) info = on > 0.05 ? `Bóng đèn sáng${on < 0.4 ? ' yếu' : ''}: ${dip.id} dẫn điện` : `Bóng đèn không sáng: ${dip.id} không dẫn điện`;
      }
      // ---- nhiệt kế: cột rượu theo nhiệt độ thật của bình (chậm dần tới giá trị như nhiệt kế thật)
      if (objs.has('thermo')) {
        const o = objs.get('thermo')!;
        const T = inV.thermo >= 0 ? (d[inV.thermo]?.temp ?? 25) : 25;
        const cur = column.userData.T ?? 25;
        column.userData.T = cur + (T - cur) * (1 - Math.exp(-dt * 1.6));
        column.scale.y = 0.18 + Math.max(0, Math.min(110, column.userData.T)) * 0.012;
        readT(inV.thermo >= 0 ? o.localToWorld(v3.set(0, 1.85, 0)) : null, undefined, `${column.userData.T.toFixed(1).replace('.', ',')} °C`);
      }
      // ---- đun: để đèn dưới bình thì cứ thế mà đun
      const h = inV.lamp >= 0 ? inV.lamp : held.has('lamp') ? over(held.get('lamp')!) : -1;
      if (inV.lamp >= 0) {
        heatAcc += dt;
        // mỗi lần đun là 10 giây phản ứng: nhịp theo hệ số tua nhanh, cảnh chính tạm không chạy thêm thời gian (nếu không ống khô không bao giờ đủ nóng)
        if (heatAcc >= Math.min(1.6, 10 / (live.scale || 10))) {
          heatAcc = 0;
          live.dispatch({type: 'heat', v: h});
        }
        info = boil > 3 ? `${lab.vessels[h].id} đang sôi mạnh` : `Đang đun ${lab.vessels[h].id}: ${d[h]?.temp.toFixed(0)} °C`;
        boil = lab.vessels[h].liquidMl > 0.5 && (d[h]?.temp ?? 0) >= 97 ? boil + dt : 0;
      } else boil = 0;
      for (const [i, c] of clamps) c.visible = i === inV.lamp;
      if (inV.lamp >= 0 && inV.lamp !== BK && clampProto) {
        let c = clamps.get(inV.lamp);
        if (!c) {
          c = clampProto.clone(true);
          c.position.y = vessels[inV.lamp].h * 0.86;
          vessels[inV.lamp].g.add(c);
          clamps.set(inV.lamp, c);
        }
        c.visible = true;
      }
      if (tripod) tripod.visible = inV.lamp === BK;
      // ---- đèn chiếu: sáng khi đứng trước ống
      if (objs.has('torch')) {
        vessels.forEach((v, i) => {
          const on = inV.torch === i;
          if (lab.vessels[i].light !== on) live.dispatch({type: 'light', v: i, on});
          if (on) light.aim(v3.copy(v.g.position).setY(v.g.position.y + 0.5), 0.35);
        });
        if (inV.torch < 0) light.aim(null);
        light.step(dt);
      }
      // ---- buret: giữ khóa thì chảy từng giọt
      if (bur.visible) {
        const open = held.has('cock') && burLeft > 0;
        cock.rotation.z += ((open ? Math.PI / 2 : 0) - cock.rotation.z) * ease;
        if (held.has('cock')) rim.want(cock);
        dropWait += dt;
        if (open && dropWait > 0.45 && dropY < 0) {
          dropWait = 0;
          dropY = 1.0;
        }
        const bottom = vessels[BK].g.position.y + 0.05 + vessels[BK].lh;
        if (dropY >= 0) {
          dropY -= dt * 2.6;
          bead.position.set(homes[BK].x, dropY, homes[BK].z);
          if (dropY <= bottom) {
            dropY = -1;
            burLeft = Math.max(0, burLeft - DROP);
            live.dispatch({type: 'add', v: BK, sub: 'kmno4', amount: DROP});
          }
        }
        bead.visible = dropY >= 0;
        burCol.scale.y = Math.max(0.001, 1.8 * (burLeft / BUR_MAX));
        burTag(v3.set(homes[BK].x + 0.35, 2.4, homes[BK].z), undefined, `${SUB_BY_ID.kmno4.formula}: đã nhỏ ${(BUR_MAX - burLeft).toFixed(1).replace('.', ',')} mL`);
      }
      // ---- đồng hồ
      const s = Math.floor(lab.clock);
      const txt = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
      if (g2 && txt !== clockText) {
        clockText = txt;
        g2.fillStyle = '#1B2A22';
        g2.fillRect(0, 0, 256, 112);
        g2.fillStyle = '#B8F5C8';
        g2.font = '700 78px ui-monospace, monospace';
        g2.textAlign = 'center';
        g2.textBaseline = 'middle';
        g2.fillText(txt, 128, 60);
        tex!.needsUpdate = true;
      }
      rim.step(dt);
      return info;
    },
    /** nhãn tên dụng cụ đang trỏ / đang cầm */
    name(id: GearId | null) {
      tag(id ? gripPt(id, new THREE.Vector3()).add(v3.set(0, 0.3, 0)) : null, undefined, id ? NAME[id] : '');
    },
  };
}
export type {GearId};
