import {stringAmp, stringF1, tubeDb} from '../../utils/lab/phys/experiments';
import * as THREE from 'three';
import type {PhysExperiment} from '../../utils/lab/phys/types';
import {BENCH_POLAR, equilibrant, fitAngles, initAngles} from '../../utils/lab/hands/forceBoard';

/**
 * Chuyển động của các bài thực hành SGK (Vật lí) trong /lab: dụng cụ CHẠY đúng như thí nghiệm thật —
 * - mỗi lần LÀM thí nghiệm chạy MỘT lượt theo thời gian thật và đúng tỉ lệ (xe 0,35 m/s, vật rơi với g = 9,79 m/s², con lắc đúng chu kì, tụ nạp đúng τ = RC),
 *   xong thì vật được đem về chỗ cũ, không tự lặp lại mãi;
 * - số trên đồng hồ hiện số, kim ampe kế / vôn kế / áp kế, mực nhiệt kế, kim đồng hồ bấm giây đều chỉ ĐÚNG số vừa ghi vào bảng (`L.row`), khi chưa đo thì
 *   chỉ theo đúng công thức của bài (hàm `measure` không nhiễu); kim về 0 khi khóa K mở;
 * - không vẽ thứ không nhìn thấy được ngoài đời (hạt electron chạy trong dây, phân tử khí, quầng sáng "nhiệt"): chỉ còn đèn LED, sóng trên mặt nước, sợi dây rung…
 * Toạ độ theo hệ của bộ dụng cụ Blender (`tools/lab-models/bench_parts.py`); thang chia của đồng hồ kim khai ở `METERS` phải khớp tệp đó.
 */
export interface FxLive {
  /** bài kéo–thả vật để làm thí nghiệm: chưa làm lần nào thì vật đứng yên ở vị trí xuất phát, chờ tay kéo và thả */
  idle?: boolean;
  p: Record<string, number>;
  s: Record<string, string>;
  rows: number;
  /** dòng số đo mới nhất, chỉ khi nó được đo ở ĐÚNG thông số và lựa chọn hiện tại (đổi thông số thì bỏ trống): dụng cụ chỉ đúng số đã ghi */
  row?: Record<string, number>;
  /** bài có khóa K: khóa đang đóng (false = mạch hở, kim về 0); bỏ trống = coi như đang đóng */
  on?: boolean;
  /** đã chuẩn bị xong (nối đủ dây, cắm đủ ống); bỏ trống = coi như xong */
  ready?: boolean;
  /** từng bước chuẩn bị đã xong chưa (theo thứ tự BENCH_SETUP); bỏ trống = coi như xong hết */
  steps?: boolean[];
  /** bài kéo–thả (BENCH_PULL): vật đang bị kéo lệch khỏi chỗ xuất phát bao nhiêu (đơn vị bộ dụng cụ, theo chiều kéo); cảnh tự dời vật, hiệu ứng chỉ cần cho phần nối với vật (dây) */
  pull?: number;
}
export interface FxCtx {
  e: PhysExperiment;
  root: THREE.Group;
  /** phần động `Mov_<MÃ>_<n>` (nếu đã tải): đã đặt theo thanh trượt trong khung hình này, mã có thể ghi đè */
  part: (n: number) => THREE.Object3D | undefined;
  /** bộ dụng cụ đứng yên `Set_<MÃ>` (null khi chưa tải xong) */
  set?: () => THREE.Object3D | null;
  /** mã phương án đang chọn */
  choice?: (key: string) => string;
  /** số đầu tiên trong nhãn của lựa chọn đang chọn (vd. "10 Ω" → 10) */
  choiceNum: (key: string, dflt?: number) => number;
}
export type FxUpdate = (dt: number, L: FxLive, T: number) => void;
export type FxBuild = (c: FxCtx) => FxUpdate;

/** các phần động chạy tự do (không gắn thanh trượt) cần tải thêm */
/** bộ dụng cụ phải đặt sát MÉP PHẢI mặt bàn: x (hệ bộ dụng cụ) trùng mép bàn (ròng rọc bài định luật II Newton kẹp ở mép bàn, quả cân rơi xuống sàn) */
export const FX_EDGE: Record<string, number> = {NEWTON2: 2.2};
export const FX_PARTS: Record<string, number[]> = {
  SPEED: [2],
  FREE_FALL_G: [2],
  NEWTON2: [2],
  FORCE_COMPOSITION: [3, 4, 5],
  FRICTION: [2, 3],
  LEVER_MOMENT: [2, 3],
  PROJECTILE_HORIZONTAL: [2],
  ERROR_MEASURE: [1],
  SOUND_FREQUENCY: [1, 2, 4],
  EMF_INTERNAL_R: [2, 3],
  OHM_LAW: [1, 2],
  EM_INDUCTION: [1, 2],
  CAPACITOR_RC: [1, 2],
  TRANSFORMER: [1, 2],
  PENDULUM_G: [3],
  SPECIFIC_HEAT: [1],
  BOYLE: [2],
};

/** góc quét của thang chia: đồng hồ kim (ampe kế, vôn kế) 90°, áp kế 270° — khớp `METER_HALF`, `GAUGE_HALF` trong bench_parts.py */
export const METER_SWEEP = Math.PI / 2;
export const GAUGE_SWEEP = 1.5 * Math.PI;
/** thang chia [nhỏ nhất, lớn nhất] của từng đồng hồ kim (theo số phần động của kim): phải khớp `scale=` của `meter()` trong bench_parts.py */
export const METERS: Record<string, Record<number, [number, number]>> = {
  EMF_INTERNAL_R: {2: [0, 1], 3: [0, 2]},
  OHM_LAW: {1: [0, 0.3], 2: [0, 12]},
  EM_INDUCTION: {2: [-15, 15]},
  CAPACITOR_RC: {1: [0, 6]},
  TRANSFORMER: {1: [0, 15], 2: [0, 50]},
  BOYLE: {2: [0, 300]},
};

// ------------------------------------------------------------------ dụng cụ vẽ nhỏ
export const mat = (color: string, o: {emissive?: number; opacity?: number; metal?: number} = {}) =>
  new THREE.MeshStandardMaterial({color, emissive: color, emissiveIntensity: o.emissive ?? 0.25, transparent: o.opacity !== undefined, opacity: o.opacity ?? 1, metalness: o.metal ?? 0.1, roughness: 0.4});

/** đàn hạt nhỏ (InstancedMesh): `put(i, x, y, z)` đặt từng hạt */
export function dots(root: THREE.Object3D, n: number, r: number, color: string, glow = 0.5, geo: THREE.BufferGeometry = new THREE.SphereGeometry(r, 10, 8)) {
  const mesh = new THREE.InstancedMesh(geo, mat(color, {emissive: glow}), n);
  mesh.frustumCulled = false;
  root.add(mesh);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const sc = new THREE.Vector3(1, 1, 1);
  const pos = new THREE.Vector3();
  return {
    mesh,
    put(i: number, x: number, y: number, z: number, s = 1) {
      m.compose(pos.set(x, y, z), q, sc.set(s, s, s));
      mesh.setMatrixAt(i, m);
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
export const glow = (root: THREE.Object3D, x: number, y: number, z: number, r: number, color: string) => {
  const g = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), mat(color, {emissive: 1, opacity: 0.0}));
  g.position.set(x, y, z);
  root.add(g);
  const set = (a: number) => {
    (g.material as THREE.MeshStandardMaterial).opacity = Math.max(0, Math.min(1, a));
    g.visible = a > 0.01;
  };
  set.mesh = g;
  return set;
};
/** đèn LED báo nhỏ gắn trên dụng cụ (cổng quang, nam châm điện): tắt thì sẫm, bật thì sáng — không có quầng sáng lơ lửng */
function led(root: THREE.Object3D, x: number, y: number, z: number, color: string, r = 0.022) {
  const m = new THREE.MeshStandardMaterial({color: '#1B1D20', emissive: color, emissiveIntensity: 0, roughness: 0.3});
  const g = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), m);
  g.position.set(x, y, z);
  root.add(g);
  const set = (on: boolean) => {
    m.emissiveIntensity = on ? 2.2 : 0;
    m.color.set(on ? color : '#1B1D20');
  };
  set.mesh = g;
  return set;
}
/** mặt hiển thị số: bản vẽ chữ lên canvas rồi dán lên mặt đồng hồ/cân/nguồn của dụng cụ */
export function display(root: THREE.Object3D, x: number, y: number, z: number, w: number, h: number, color = '#7CFFB2') {
  const cv = document.createElement('canvas');
  cv.width = 256;
  cv.height = Math.max(32, Math.round((256 * h) / w));
  const ctx = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv);
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({map: tex, transparent: true}));
  plane.position.set(x, y, z);
  root.add(plane);
  let last = '';
  return (text: string) => {
    if (text === last || !ctx) return;
    last = text;
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.fillStyle = color;
    // chữ dài thì thu nhỏ cho vừa mặt hiển thị (chữ đơn cách rộng ≈ 0,56 cỡ chữ)
    ctx.font = `700 ${Math.round(Math.min(cv.height * 0.72, (cv.width * 0.94) / (0.56 * Math.max(1, text.length))))}px ui-monospace, Consolas, monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, cv.width / 2, cv.height / 2 + 2);
    tex.needsUpdate = true;
  };
}
/**
 * Số thời gian hiện trên dụng cụ ĐANG CHỌN: cổng quang thì đồng hồ hiện số của giá; bấm tay thì ô LCD của đồng hồ bấm giây (vật `pick-watch`
 * của khay, tải sau) còn đồng hồ hiện số để trống. `text(digits)` trả chuỗi với số chữ số thập phân của dụng cụ.
 */
function timerShow(c: FxCtx, gate: (text: string) => void, digits: number) {
  let lcd: ((text: string) => void) | null = null;
  return (text: (digits: number) => string) => {
    const hand = c.choice?.('timer') === 'watch';
    if (!lcd) {
      const w = c.root.getObjectByName('pick-watch');
      if (w) {
        const face = new THREE.Group();
        face.position.set(0, 0.075, -0.01);
        face.rotation.x = -Math.PI / 2;
        w.add(face);
        lcd = display(face, 0, 0, 0, 0.23, 0.095, '#16211A');
      }
    }
    gate(hand ? '' : text(digits));
    lcd?.(hand ? text(2) : '0,00');
  };
}
/** vòng sóng phẳng nằm trên mặt nước, lớn dần rồi mờ đi */
export function rippleRing(root: THREE.Object3D, color: string) {
  const m = new THREE.Mesh(new THREE.RingGeometry(0.955, 1, 72).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({color, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false}));
  root.add(m);
  return (x: number, y: number, z: number, r: number, a: number) => {
    m.position.set(x, y, z);
    m.scale.setScalar(Math.max(r, 1e-3));
    (m.material as THREE.MeshBasicMaterial).opacity = Math.max(0, a);
    m.visible = a > 0.005;
  };
}
/**
 * Sợi dây / vệt sáng liền nét qua `n` điểm: ống mảnh `sides` cạnh, mỗi khung chỉ ghi lại toạ độ đỉnh (không dựng lại hình).
 * Trục dây chạy gần dọc x nên vòng đỉnh nằm trong mặt phẳng yz. `flat`: dải phẳng quay mặt về +z (vệt trên màn dao động kí).
 */
export function strand(root: THREE.Object3D, n: number, r: number, material: THREE.Material, flat = false) {
  const sides = flat ? 2 : 6;
  const pos = new Float32Array(n * sides * 3);
  const idx: number[] = [];
  for (let i = 0; i < n - 1; i++)
    for (let j = 0; j < (flat ? 1 : sides); j++) {
      const a = i * sides + j;
      const b = i * sides + ((j + 1) % sides);
      idx.push(a, a + sides, b, b, a + sides, b + sides);
    }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setIndex(idx);
  const mesh = new THREE.Mesh(geo, material);
  mesh.frustumCulled = false;
  root.add(mesh);
  const ring = Array.from({length: sides}, (_, j) => (flat ? [j ? -1 : 1, 0] : [Math.cos((j * 2 * Math.PI) / sides), Math.sin((j * 2 * Math.PI) / sides)]));
  return {
    mesh,
    put(i: number, x: number, y: number, z: number) {
      for (let j = 0; j < sides; j++) pos.set([x, y + r * ring[j][0], z + r * ring[j][1]], (i * sides + j) * 3);
    },
    done() {
      geo.attributes.position.needsUpdate = true;
      if (!flat) geo.computeVertexNormals();
    },
  };
}
export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const smooth = (u: number) => u * u * (3 - 2 * u);
/**
 * Kim đồng hồ đo chỉ giá trị `v` trên thang [lo, hi] (thang quét `sweep`, kim dựng thẳng = giữa thang): lệch dần tới số đo (có quán tính) và run rất nhẹ.
 * Lần đầu kim đứng ngay ở giá trị đầu tiên nhận được (không vung từ 0 lên khi mở bài).
 */
const needle = (o: THREE.Object3D | undefined, v: number, [lo, hi]: [number, number], sweep = METER_SWEEP, dt = 1 / 60) => {
  if (!o) return;
  const u = o.userData as {v?: number; k?: number};
  const frac = clamp((v - lo) / (hi - lo), -0.03, 1.03);
  u.v = u.v === undefined ? frac : u.v + (frac - u.v) * (1 - Math.exp(-dt * 7));
  u.k = (u.k ?? 0) + dt;
  o.rotation.z = sweep / 2 - (u.v + 0.0015 * Math.sin(u.k * 23)) * sweep;
};
export const fix = (v: number, d: number) => v.toFixed(d).replace('.', ',');
/** chu kì lặp: trả về pha 0..1 trong chu kì dài `T` giây */
export const cyc = (t: number, T: number) => (t % T) / T;
/** khi bấm ĐO (thêm dòng vào bảng số liệu) thì chạy lại từ đầu */
export const restart = () => {
  let rows = -1;
  let t0 = 0;
  let wasIdle = false;
  return (L: FxLive, T: number) => {
    if (L.rows !== rows) {
      if (rows >= 0) t0 = T;
      rows = L.rows;
    }
    if (L.idle) {
      wasIdle = true;
      return 0;
    }
    if (wasIdle) {
      wasIdle = false;
      t0 = T;
    }
    return T - t0;
  };
};
/**
 * Thời gian (s) từ lần LÀM thí nghiệm gần nhất (một dòng mới vào bảng): −1 = chưa làm lần nào (dụng cụ đứng yên ở trạng thái đầu);
 * vô cùng = đã có số đo từ trước nhưng không có lượt nào đang chạy (dụng cụ ở trạng thái cuối).
 */
export const since = () => {
  let rows = -1;
  let t0 = -Infinity;
  return (L: FxLive, T: number): number => {
    if (L.rows !== rows) {
      if (rows >= 0 && L.rows > rows) t0 = T;
      rows = L.rows;
    }
    return L.rows > 0 ? T - t0 : -1;
  };
};
/** số đo "thật" của bài ở thông số hiện tại (công thức của `measure`, nhiễu bằng 0); nhớ theo trạng thái để không tính lại mỗi khung hình */
function model(c: FxCtx) {
  let key = '';
  let row: Record<string, number> = {};
  return (L: FxLive): Record<string, number> => {
    const k = JSON.stringify([L.p, L.s]);
    if (k !== key) {
      key = k;
      // hai số liên tiếp (0,5; 0,25) cho nhiễu Gauss đúng bằng 0 (cos(π/2) = 0)
      let i = 0;
      row = c.e.measure(L.p, L.s, () => (i++ % 2 ? 0.25 : 0.5), 0);
    }
    return row;
  };
}
/** giá trị dụng cụ đang chỉ: số đã ghi vào bảng nếu có (cùng thông số), không thì theo công thức */
const val = (L: FxLive, m: Record<string, number>, key: string) => L.row?.[key] ?? m[key];
/** vật được nhấc về chỗ cũ sau khi chạy xong: u 0..1 → [phần quãng về, độ nhấc cao] (đường vòng cung như tay cầm đem về) */
const carry = (u: number): [number, number] => [smooth(clamp(u, 0, 1)), Math.sin(Math.PI * clamp(u, 0, 1))];
/** cột chất lỏng màu của nhiệt kế vẽ theo số đo: đáy ở `y0` (chỗ khuất), đỉnh do `set(y)` đặt */
function column(parent: THREE.Object3D, x: number, y0: number, z: number) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0085, 1, 8).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({color: '#C4261A', roughness: 0.4}));
  m.position.set(x, y0, z);
  parent.add(m);
  return (y: number) => {
    m.scale.y = Math.max(0.01, y - y0);
  };
}
/** gia tốc rơi tự do dùng trong mọi bài (cùng giá trị với `experiments.ts`) */
const G = 9.79;

// ------------------------------------------------------------------ từng bài
/** dây mảnh qua các điểm (ống tròn thật, dựng lại hình khi điểm đổi): sợi dây vắt qua ròng rọc */
function rope(root: THREE.Object3D, r: number, color: string) {
  const mesh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({color, roughness: 0.8}));
  mesh.visible = false;
  mesh.castShadow = true;
  root.add(mesh);
  let key = '';
  return {
    show: (on: boolean) => void (mesh.visible = on),
    set(pts: [number, number, number][]) {
      const k = pts.map((p) => `${p[0].toFixed(3)},${p[1].toFixed(3)}`).join(';');
      if (k === key) return;
      key = k;
      mesh.geometry.dispose();
      mesh.geometry = new THREE.TubeGeometry(polyCurve(pts), pts.length * 2, r, 6, false);
    },
  };
}
/** đường gấp khúc qua các điểm, tham số theo chiều dài (không làm tròn góc như Catmull–Rom: dây căng thẳng giữa xe và ròng rọc) */
class PolyCurve extends THREE.Curve<THREE.Vector3> {
  private acc: number[] = [0];
  constructor(private pts: THREE.Vector3[]) {
    super();
    for (let i = 1; i < pts.length; i++) this.acc.push(this.acc[i - 1] + pts[i].distanceTo(pts[i - 1]));
  }
  getPoint(t: number, target = new THREE.Vector3()): THREE.Vector3 {
    const total = this.acc[this.acc.length - 1] || 1;
    const s = clamp(t, 0, 1) * total;
    let i = 1;
    while (i < this.acc.length - 1 && this.acc[i] < s) i++;
    const seg = this.acc[i] - this.acc[i - 1] || 1;
    return target.copy(this.pts[i - 1]).lerp(this.pts[i], clamp((s - this.acc[i - 1]) / seg, 0, 1));
  }
}
const polyCurve = (pts: [number, number, number][]) => new PolyCurve(pts.map((p) => new THREE.Vector3(...p)));
/** sàn phòng thí nghiệm (mặt bàn y = 0): phải khớp `FLOOR` của `handsKit.labRoom` */
const ROOM_FLOOR = -2.6;
/** ròng rọc bài định luật II Newton (hệ bộ dụng cụ, bench_parts.py): tâm, bán kính; móc dây ở đầu xe cao 1,1; móc quả cân lúc treo ở y 0,75 */
export const NEWTON_PULLEY = {x: 2.3, y: 1.1, r: 0.14};
/** quả cân hạ bao nhiêu khi xe đã dời D khỏi vạch xuất phát (dây không giãn): hạ đúng D tới khi chạm sàn (`drop`), kéo xe lùi thì quả cân lên — không lên quá ròng rọc */
export const newtonFall = (D: number, drop: number) => clamp(D, -(NEWTON_PULLEY.y - 0.75 - 0.06), drop);
/**
 * Một lượt chạy: thời gian t (s) từ lúc thả → quãng xe đi d (đơn vị), độ nhấc khi đem xe về, thời điểm qua cổng quang (đi 2 đơn vị = 0,5 m).
 * Nhanh dần đều gia tốc `a` (đơn vị/s²) tới khi quả cân chạm sàn (d = drop), sau đó dây chùng, xe chạy đều tới đệm cuối ray (d = end), đứng 1 s rồi được đem về.
 */
export function newtonRun(a: number, t: number, drop: number, end: number): {d: number; lift: number; tGate: number} {
  const tl = Math.sqrt((2 * Math.min(drop, end)) / a);
  const v = a * tl;
  const at = (s: number) => (s <= tl ? 0.5 * a * s * s : Math.min(end, Math.min(drop, end) + v * (s - tl)));
  const tAt = (x: number) => (x <= drop ? Math.sqrt((2 * x) / a) : tl + (x - drop) / v);
  const tEnd = tAt(end);
  const tGate = tAt(2.0);
  if (t < 0) return {d: 0, lift: 0, tGate};
  if (t <= tEnd) return {d: at(t), lift: 0, tGate};
  if (t < tEnd + 1) return {d: end, lift: 0, tGate};
  if (t < tEnd + 1.9) {
    const [u, h] = carry((t - tEnd - 1) / 0.9);
    return {d: end * (1 - u), lift: 0.3 * h, tGate};
  }
  return {d: 0, lift: 0, tGate};
}
/**
 * Các điểm của sợi dây (hệ bộ dụng cụ, mặt phẳng z = 0): từ móc đầu xe `hookX` (cao 1,1) căng tới đỉnh ròng rọc, ôm 1/4 vòng, thẳng xuống móc quả cân ở `wy`.
 * `slack` > 0 (quả cân đã nằm trên sàn, xe vẫn chạy): đoạn ngang chùng võng xuống (độ võng parabol ứng với phần dây thừa), không chui qua mặt ray.
 */
export function newtonString(hookX: number, wy: number, slack = 0, hookY = 1.1): [number, number, number][] {
  const {x: px, y: py, r} = NEWTON_PULLEY;
  const pts: [number, number, number][] = [];
  const top = py + r;
  const c = Math.max(0.01, px - hookX);
  const sag = slack > 0 ? Math.sqrt((3 * c * slack) / 8) : 0;
  const N = 12;
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    pts.push([hookX + c * u, Math.max(1.0, hookY + (top - hookY) * u - 4 * sag * u * (1 - u)), 0]);
  }
  for (let i = 1; i <= 6; i++) {
    const th = Math.PI / 2 - (i / 6) * (Math.PI / 2);
    pts.push([px + r * Math.cos(th), py + r * Math.sin(th), 0]);
  }
  pts.push([px + r, Math.min(py - 0.001, wy), 0]);
  return pts;
}

export const BENCH_FX: Record<string, FxBuild> = {
  // xe chạy đều 0,35 m/s qua hai cổng quang (ray: 4 đơn vị = 1 m, vạch 5 cm); đồng hồ hiện số đếm từ cổng 1 tới cổng 2 rồi giữ đúng số ghi vào bảng
  SPEED: (c) => {
    const lamp1 = led(c.root, -1.2, 0.64, 0.225, '#39FF6A');
    const lamp2 = led(c.root, 0, 0.64, 0.225, '#39FF6A');
    const show = timerShow(c, display(c.root, 1.8, 0.12, 1.0075, 0.56, 0.13), 3);
    const K = 4;
    const v = 0.35 * K;
    const END = 2.3;
    const run = since();
    const M = model(c);
    return (_dt, L, T) => {
      const cart = c.part(2);
      const gate = c.part(1);
      const x2 = gate ? gate.position.x : 0;
      // gọi `run` cả khi đang chờ kéo: nó phải thấy số dòng 0 trước, lần thả đầu tiên mới chạy từ đầu (không nhảy thẳng tới trạng thái cuối)
      const tr = run(L, T);
      const t = L.idle ? -1 : tr;
      const tEnd = (END + 2) / v;
      let x = -2;
      let lift = 0;
      if (t >= 0 && t <= tEnd) x = -2 + v * t;
      else if (t > tEnd && t < tEnd + 1) x = END;
      else if (t >= tEnd + 1 && t < tEnd + 1.9) {
        const [u, h] = carry((t - tEnd - 1) / 0.9);
        x = END + (-2 - END) * u;
        lift = 0.3 * h;
      }
      if (cart) {
        cart.position.x = x;
        cart.position.y += lift;
      }
      lamp1(Math.abs(x + 1.2) < 0.08 && lift === 0);
      lamp2.mesh.position.x = x2;
      lamp2(Math.abs(x - x2) < 0.08 && lift === 0);
      const passed = t > (x2 + 2) / v;
      show((d) => fix(t < 0 ? 0 : passed ? val(L, M(L), 't') : x > -1.2 ? (x + 1.2) / v : 0, d));
    };
  },

  // trụ thép rơi tự do khỏi nam châm điện (2 đơn vị = 1 m, g = 9,79 m/s², thời gian thật), qua cổng quang rồi xuống đệm xốp; đồng hồ dừng ở cổng quang
  FREE_FALL_G: (c) => {
    const mag = led(c.root, 0.11, 2.2, -0.2, '#FF4A3A', 0.02);
    const lamp = led(c.root, 0.19, 0, 0.05, '#39FF6A');
    const show = timerShow(c, display(c.root, 1.6, 0.12, 0.6575, 0.56, 0.13), 4);
    const run = since();
    const M = model(c);
    const g = G * 2;
    const Y0 = 1.95;
    const FLOOR = 0.15;
    return (_dt, L, T) => {
      const ball = c.part(2);
      const gate = c.part(1);
      const t = run(L, T);
      const tLand = Math.sqrt((2 * (Y0 - FLOOR)) / g);
      const gy = gate ? gate.position.y : 1.15;
      const tg = Math.sqrt((2 * Math.max(0.01, Y0 - gy)) / g);
      let y = Y0;
      let dx = 0;
      if (t >= 0 && t <= tLand) y = Y0 - 0.5 * g * t * t;
      else if (t > tLand && t < tLand + 1.2) y = FLOOR;
      else if (t >= tLand + 1.2 && t < tLand + 2.1) {
        const [u, h] = carry((t - tLand - 1.2) / 0.9);
        y = FLOOR + (Y0 - FLOOR) * u;
        dx = 0.22 * h;
      }
      if (ball) {
        ball.position.y = y;
        ball.position.x += dx;
      }
      mag(t < 0 || t > tLand + 2.1);
      lamp.mesh.position.y = gy;
      lamp(Math.abs(y - gy) < 0.06 && dx === 0);
      show((d) => fix(t < 0 ? 0 : t >= tg ? val(L, M(L), 't') : t, d));
    };
  },

  // ba lực đồng quy trên bảng từ: hai lực kế học sinh kéo (đỏ F₁, xanh F₂) theo đúng phương đã kéo, lực kế lục cân bằng chúng (phương ngược hợp lực,
  // chỉ đúng độ lớn hợp lực). Mỗi lực kế: vỏ trượt ra theo độ dãn lò xo, kim ở móc đứng yên chỉ số trên thang; dây mảnh từ vòng nhẫn tới móc.
  // F₁, F₂ và hợp lực vẽ bằng bút lên bảng theo quy tắc hình bình hành (nét phẳng, không phát sáng). Hướng hai lực: `root.userData.fcT` (forceBoard).
  FORCE_COMPOSITION: (c) => {
    const B = BENCH_POLAR.FORCE_COMPOSITION;
    const [cx, cy, cz] = B.centre;
    const grp = new THREE.Group();
    grp.position.set(cx, cy, -0.366);
    c.root.add(grp);
    const ink = (color: string) => new THREE.MeshBasicMaterial({color});
    const S = 0.09; // thang vẽ: 1 N = 0,09 đơn vị trên bảng
    const mk = (color: string) => {
      const sh = new THREE.Mesh(new THREE.PlaneGeometry(0.018, 1).translate(0, 0.5, 0), ink(color));
      const hd = new THREE.Mesh(new THREE.CircleGeometry(0.045, 3).rotateZ(Math.PI / 2), ink(color));
      const g = new THREE.Group();
      g.add(sh, hd);
      grp.add(g);
      return (vx: number, vy: number) => {
        const len = Math.hypot(vx, vy) * S;
        g.rotation.z = Math.atan2(vy, vx) - Math.PI / 2;
        sh.scale.y = Math.max(0.01, len - 0.04);
        hd.position.y = len - 0.035;
      };
    };
    const a1 = mk('#B3261E');
    const a2 = mk('#1F4FA8');
    const aR = mk('#1F7A4D');
    const par = new THREE.InstancedMesh(new THREE.CircleGeometry(0.007, 8), ink('#55524B'), 24);
    par.frustumCulled = false;
    grp.add(par);
    const m4 = new THREE.Matrix4();
    // dây (vòng nhẫn → móc), đoạn thanh thép của móc lộ ra ngoài vỏ, kim đỏ của lực kế: quay theo phương lực quanh tâm vòng nhẫn
    const steel = new THREE.MeshStandardMaterial({color: '#C9CCD2', metalness: 0.8, roughness: 0.3});
    const cord = new THREE.MeshStandardMaterial({color: '#2A2724', roughness: 0.8});
    const tip = new THREE.MeshBasicMaterial({color: '#D01F1F'});
    const arms = [0, 1, 2].map(() => {
      const g = new THREE.Group();
      g.position.set(cx, cy, cz);
      const str = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 1, 6).rotateZ(Math.PI / 2).translate(0.5, 0, 0), cord);
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 1, 8).rotateZ(Math.PI / 2).translate(0.5, 0, 0), steel);
      const needle = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.04, 0.003), tip);
      needle.position.set(0.58, 0.006, 0.027);
      g.add(str, rod, needle);
      g.visible = false;
      c.root.add(g);
      return {g, str, rod};
    });
    return (_dt, L) => {
      const ring = c.part(1);
      const ud = c.root.userData as {fcT?: [number, number]};
      ud.fcT = fitAngles(ud.fcT ?? initAngles(L.p.a), L.p.a);
      const [t1, t2] = ud.fcT;
      const eq = equilibrant(L.p.F1, t1, L.p.F2, t2);
      const set: [number, number][] = [[t1, L.p.F1], [t2, L.p.F2], [eq.theta, eq.F]];
      // vòng nhẫn chưa móc lên bảng: ba lực kế còn trong hộp (chưa hiện), chưa có hình vẽ
      [B.arms[0].n, B.arms[1].n, B.third].forEach((n, i) => {
        const o = c.part(n);
        const [th, F] = set[i];
        const ext = B.k * F;
        arms[i].g.visible = !!ring;
        if (o) {
          o.visible = !!ring;
          o.rotation.z = th;
          o.position.x += Math.cos(th) * ext;
          o.position.y += Math.sin(th) * ext;
        }
        arms[i].g.rotation.z = th;
        arms[i].str.position.x = 0.07;
        arms[i].str.scale.x = 0.15;
        arms[i].rod.position.x = 0.22;
        arms[i].rod.scale.x = Math.max(0.01, 0.03 + ext + 0.02);
      });
      grp.visible = !!ring;
      const f1: [number, number] = [L.p.F1 * Math.cos(t1), L.p.F1 * Math.sin(t1)];
      const f2: [number, number] = [L.p.F2 * Math.cos(t2), L.p.F2 * Math.sin(t2)];
      a1(...f1);
      a2(...f2);
      aR(f1[0] + f2[0], f1[1] + f2[1]);
      // hai cạnh còn lại của hình bình hành (nét đứt)
      for (let i = 0; i < 24; i++) {
        const u = (i % 12) / 11;
        const [p, q] = i < 12 ? [f1, f2] : [f2, f1];
        par.setMatrixAt(i, m4.makeTranslation((p[0] + q[0] * u) * S, (p[1] + q[1] * u) * S, 0.001));
      }
      par.instanceMatrix.needsUpdate = true;
    };
  },

  // búa cao su gõ vào âm thoa: hai nhánh rung tắt dần, micro đưa tín hiệu lên dao động kí — vệt hình sin liền nét trên lưới 10 ô, biên độ giảm dần
  SOUND_FREQUENCY: (c) => {
    const N = 96;
    const trace = strand(c.root, N, 0.007, new THREE.MeshBasicMaterial({color: '#7CFFB2', side: THREE.DoubleSide}), true);
    const run = since();
    const REST = new THREE.Vector3(-1.55, 0.055, 0.5);
    const HIT = new THREE.Vector3(-1.62, 1.02, 0.02);
    return (_dt, L, T) => {
      const t = run(L, T);
      const ready = L.ready !== false;
      // âm thoa rung từ lúc búa chạm (0,12 s sau khi thả búa), tắt dần sau vài giây
      const ring = t >= 0.12 ? Math.exp(-(t - 0.12) / 3.2) : 0;
      const l = c.part(1);
      const rr = c.part(2);
      const sw = 0.02 * ring * Math.sin(T * 150);
      if (l) l.rotation.z = -sw;
      if (rr) rr.rotation.z = sw;
      const mallet = c.part(4);
      if (mallet && t >= 0 && t < 0.9) {
        // búa vung tới nhánh âm thoa, chạm rồi bật lại, đặt về chỗ cũ
        const u = t < 0.12 ? smooth(t / 0.12) : t < 0.3 ? 1 - 0.35 * smooth((t - 0.12) / 0.18) : 0.65 * (1 - smooth((t - 0.3) / 0.6));
        mallet.position.lerpVectors(REST, HIT, u);
      }
      const ft = L.s.fork === 'f512' ? 511.2 : 439.6;
      const cycles = (ft * L.p.td * 10) / 1000;
      const amp = ready ? 0.24 * ring : 0;
      for (let i = 0; i < N; i++) {
        const u = i / (N - 1);
        trace.put(i, 0.75 + 0.8 * u, 0.5 + amp * Math.sin(2 * Math.PI * (cycles * u - T * 0.7)), 0.159);
      }
      trace.done();
    };
  },

  // ống cộng hưởng: học sinh kéo pit-tông; máy đo mức âm đặt cạnh miệng ống chỉ to nhất khi cột khí cộng hưởng. Bật loa rồi mới có âm.
  SOUND_SPEED: (c) => {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.5, 0.1), new THREE.MeshStandardMaterial({color: '#2A2D33', roughness: 0.5}));
    body.position.set(-1.1, 0.25, 0.72);
    c.root.add(body);
    const db = display(c.root, -1.1, 0.33, 0.7725, 0.36, 0.1);
    const hz = display(c.root, -1.9, 0.12, 0.2525, 0.42, 0.11);
    return (_dt, L, T) => {
      const f = Number(L.s.f ?? 1000);
      const on = L.ready !== false;
      hz(on ? `${f} Hz` : '— Hz');
      db(on ? `${fix(tubeDb(L.p.l, f) + 0.2 * Math.sin(T * 5), 1)} dB` : '— dB');
    };
  },

  // pin – biến trở – ampe kế – vôn kế: khóa K mở thì I = 0 và vôn kế chỉ suất điện động; đóng khóa thì kim chỉ đúng U và I ghi vào bảng
  EMF_INTERNAL_R: (c) => {
    const M = model(c);
    return (dt, L) => {
      const on = L.on !== false && L.ready !== false;
      const m = M(L);
      needle(c.part(2), on ? val(L, m, 'I') : 0, METERS.EMF_INTERNAL_R[2], METER_SWEEP, dt);
      needle(c.part(3), on ? val(L, m, 'U') : L.ready === false ? 0 : 1.52, METERS.EMF_INTERNAL_R[3], METER_SWEEP, dt);
    };
  },

  // xe được quả cân kéo bằng MỘT SỢI DÂY vắt qua ròng rọc ở mép bàn: chiều dài dây không đổi nên quả cân hạ đúng bằng quãng xe đi (kéo xe lùi thì quả cân được kéo lên);
  // nhanh dần đều a = F/m (ray 4 đơn vị = 1 m, thời gian thật) tới khi quả cân chạm sàn, sau đó dây chùng, xe chạy đều tới đệm cuối ray.
  // Đồng hồ đo thời gian đi 0,5 m từ vạch xuất phát tới cổng quang.
  NEWTON2: (c) => {
    const show = display(c.root, 0.4, 0.12, 1.0575, 0.56, 0.13);
    const lamp = led(c.root, 0.4, 1.24, 0.225, '#39FF6A');
    const run = since();
    const M = model(c);
    const K = 4;
    const END = 1.5;
    const string = rope(c.root, 0.006, '#E9E2CF');
    const wb = new THREE.Box3();
    const fw = new THREE.Vector3();
    return (_dt, L, T) => {
      const cart = c.part(2);
      const wt = c.part(1);
      const a = Math.max(0.02, val(L, M(L), 'a')) * K;
      // gọi `run` cả khi đang chờ kéo: nó phải thấy số dòng 0 trước, lần thả đầu tiên mới chạy từ đầu (không nhảy thẳng tới trạng thái cuối)
      const tr = run(L, T);
      const t = L.idle ? -1 : tr;
      const pull = L.pull ?? 0;
      // quãng rơi tới sàn: từ đáy quả cân (đã co giãn theo F) tới sàn phòng, trong hệ bộ dụng cụ
      let drop = 3;
      if (wt) {
        c.root.updateMatrixWorld();
        wb.setFromObject(wt);
      }
      if (wt && !wb.isEmpty()) {
        const bottom = c.root.worldToLocal(fw.set(0, wb.min.y, 0)).y;
        drop = Math.max(0.3, bottom - c.root.worldToLocal(fw.set(0, ROOM_FLOOR, 0)).y - 0.01);
      }
      const run1 = newtonRun(a, t, drop, END + 1.6);
      const d = run1.d;
      if (cart) {
        cart.position.x = -1.6 + d;
        cart.position.y += run1.lift;
      }
      const D = d - pull;
      const fall = newtonFall(D, drop);
      if (wt) wt.position.y -= fall;
      // dây: móc đầu xe → đỉnh ròng rọc → vòng 1/4 ròng rọc → thẳng đứng xuống móc quả cân; chưa đặt xe / chưa treo quả cân thì chưa có dây
      string.show(!!cart && !!wt);
      if (cart && wt) string.set(newtonString(-1.6 + D + 0.25, 0.75 - fall, Math.max(0, D - drop), 1.1 + run1.lift));
      lamp(Math.abs(-1.6 + d - 0.4) < 0.08 && run1.lift === 0);
      show(t < 0 ? '0,000' : fix(Math.min(t, run1.tGate) / Math.sqrt(K / 4), 3));
    };
  },

  // khối gỗ được lực kế kéo trượt đều một quãng rồi dừng; kính trơn hơn gỗ, cao su ráp hơn (giật nhẹ khi bắt đầu trượt)
  FRICTION: (c) => {
    const run = since();
    // mặt phẳng dùng chung một tấm trong bộ dụng cụ: đổi chất liệu theo tấm học sinh đặt (gỗ có vân, kính bóng, cao su mờ)
    let slab: THREE.MeshStandardMaterial | undefined;
    let wood: {color: THREE.Color; map: THREE.Texture | null; rough: number} | undefined;
    let shown = '';
    const surface = (s: string) => {
      if (!slab)
        c.root.getObjectByName('Set_FRICTION')?.traverse((o) => {
          const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
          if (m?.name === 'wood') slab = m;
        });
      if (!slab || s === shown) return;
      wood ??= {color: slab.color.clone(), map: slab.map, rough: slab.roughness};
      shown = s;
      slab.map = s === 'wood' ? wood.map : null;
      if (s === 'wood') slab.color.copy(wood.color);
      else slab.color.set(s === 'glass' ? '#BFE3F2' : '#26282C');
      slab.roughness = s === 'wood' ? wood.rough : s === 'glass' ? 0.04 : 0.95;
      slab.needsUpdate = true;
    };
    return (_dt, L, T) => {
      surface(L.s.surf);
      const blk = c.part(2);
      const str = c.part(3);
      const w = c.part(1);
      const mu = L.s.surf === 'glass' ? 0.12 : L.s.surf === 'rubber' ? 0.7 : 0.25;
      // gọi `run` cả khi đang chờ kéo: nó phải thấy số dòng 0 trước, lần thả đầu tiên mới chạy từ đầu (không nhảy thẳng tới trạng thái cuối)
      const tr = run(L, T);
      const t = L.idle ? -1 : tr;
      let dx = 0;
      if (t >= 0 && t < 2.1) dx = Math.min(0.7, Math.max(0, t - 0.25) * 0.4) + (t > 0.25 && t < 0.6 ? 0.012 * mu * Math.sin(T * 40) : 0);
      else if (t >= 2.1 && t < 3.1) dx = 0.7;
      else if (t >= 3.1 && t < 4) dx = 0.7 * (1 - smooth((t - 3.1) / 0.9));
      if (blk) blk.position.x = -0.8 + dx;
      if (w) w.position.x += dx;
      if (str) {
        str.scale.x = Math.max(0.05, (0.72 - dx) / 0.72);
        str.visible = L.ready !== false; // chưa móc lực kế thì chưa có dây kéo
      }
    };
  },

  // lò xo dãn đúng Δl = mg/k theo lò xo đang chọn (thước: 0,1 đơn vị = 1 cm); đổi quả cân thì nảy tắt dần với tần số √(k/m)
  HOOKE: (c) => {
    let last = '';
    let t0 = -10;
    const M = model(c);
    const K = 10;
    return (_dt, L, T) => {
      const key = `${L.p.m}|${L.s.spring}`;
      if (key !== last) {
        if (last) t0 = T;
        last = key;
      }
      const t = T - t0;
      const k = L.s.spring === 'stiff' ? 80 : 30;
      const dl = val(L, M(L), 'dl') * K;
      const w = Math.sqrt(k / Math.max(0.02, L.p.m));
      const b = 0.25 * dl * Math.exp(-1.6 * t) * Math.cos(w * t);
      const sp = c.part(1);
      const wt = c.part(2);
      // lò xo chưa treo lên giá thì chưa có gì để móc quả cân
      if (wt) wt.visible = !!sp;
      // phần động đã được đặt theo thanh trượt (tuyến tính theo m): ghi đè bằng độ dãn thật của lò xo đang chọn
      if (sp) sp.scale.set(k > 50 ? 1.35 : 1, (0.72 + dl + b) / 0.72, k > 50 ? 1.35 : 1);
      if (wt) wt.position.y += 0.648 * ((L.p.m - 0.05) / 0.25) - dl - b;
    };
  },

  // con lắc đơn: thả từ biên độ góc nhỏ (≈ 9°), dao động đúng chu kì T = 2π√(l/g) theo thời gian thật; kim đồng hồ bấm giây chạy 20 dao động rồi dừng
  PENDULUM_G: (c) => {
    const hinge = new THREE.Vector3(0, 2.37, -0.2);
    const run = since();
    const M = model(c);
    return (_dt, L, T) => {
      const t = run(L, T);
      const Tp = 2 * Math.PI * Math.sqrt(L.p.l / G);
      const th = t < 0 ? 0 : 0.16 * Math.cos((2 * Math.PI * Math.min(t, 600)) / Tp) * Math.exp(-0.012 * Math.min(t, 600));
      for (const n of [1, 2]) {
        const o = c.part(n);
        if (!o) continue;
        const rel = o.position.clone().sub(hinge);
        o.position.copy(hinge).add(rel.applyAxisAngle(new THREE.Vector3(0, 0, 1), th));
        o.rotation.z = th;
      }
      const h = c.part(3);
      const t20 = val(L, M(L), 't20');
      if (h) h.rotation.y = t < 0 ? 0 : (-Math.min(t, t20) / 60) * 2 * Math.PI;
    };
  },

  // áp kế (tuyệt đối, 0–300 kPa): chưa nối ống thì chỉ áp suất khí quyển, nối rồi thì chỉ đúng p = 5000/V
  BOYLE: (c) => {
    const M = model(c);
    return (dt, L) => needle(c.part(2), L.ready === false ? 100 : val(L, M(L), 'p'), METERS.BOYLE[2], GAUGE_SWEEP, dt);
  },

  // khí trong bình nóng lên nở đẩy pit-tông (theo thanh trượt); mực nhiệt kế trong cốc nước chỉ đúng nhiệt độ
  CHARLES: (c) => {
    let col: ((y: number) => void) | null = null;
    let host: THREE.Object3D | null = null;
    return (_dt, L) => {
      const th = c.part(2);
      if (th && th !== host) {
        host = th;
        // nhiệt kế (gốc ở y = 0,37): 0 °C ở y = 0,62; 100 °C ở y = 1,25
        col = column(th, 0, 0.58 - 0.37, 0);
      }
      col?.(0.62 - 0.37 + L.p.T * 0.0063);
    };
  },

  // nam châm được đưa vào lòng cuộn dây rồi rút ra (10 đơn vị = 1 m, đúng tốc độ v): kim milivôn kế lệch một phía khi đưa vào, phía kia khi rút ra, đứng yên thì về 0
  EM_INDUCTION: (c) => {
    const run = since();
    const M = model(c);
    const OUT = 0.5;
    const IN = -0.6;
    return (dt, L, T) => {
      // gọi `run` cả khi đang chờ kéo: nó phải thấy số dòng 0 trước, lần thả đầu tiên mới chạy từ đầu (không nhảy thẳng tới trạng thái cuối)
      const tr = run(L, T);
      const t = L.idle ? -1 : tr;
      const v = Math.max(0.5, L.p.v) * 0.1;
      const D = OUT - IN;
      const tIn = D / v;
      const e = val(L, M(L), 'e');
      let x = OUT;
      let emf = 0;
      if (t >= 0 && t < tIn) {
        const u = t / tIn;
        x = OUT - D * u;
        emf = e * Math.sin(Math.PI * u);
      } else if (t >= tIn && t < tIn + 1) x = IN;
      else if (t >= tIn + 1 && t < 2 * tIn + 1) {
        const u = (t - tIn - 1) / tIn;
        x = IN + D * u;
        emf = -e * Math.sin(Math.PI * u);
      }
      const m = c.part(1);
      if (m) m.position.x = x;
      needle(c.part(2), L.ready === false ? 0 : emf, METERS.EM_INDUCTION[2], METER_SWEEP, dt);
    };
  },

  // đòn bẩy nghiêng về bên có mômen lớn hơn, nằm ngang khi m₁d₁ = m₂d₂. Chưa treo hai móc cân thì thanh trống. Thước: 0,04 đơn vị = 1 cm
  LEVER_MOMENT: (c) => {
    let th = 0;
    let om = 0;
    return (dt, L) => {
      const left = c.part(1);
      const right = c.part(3);
      if (left) left.visible = !!right;
      const M1 = L.p.m1 * L.p.d1;
      const M2 = (L.p.m2 ?? 0.2) * (L.p.d2 ?? 30);
      // bên trái nặng hơn thì đầu trái chúc xuống (quay ngược chiều kim đồng hồ: góc dương); lệch dưới 3 % thì ma sát ở trục giữ thanh nằm ngang
      const q = (M1 - M2) / (M1 + M2);
      const target = !right || Math.abs(q) < 0.016 ? 0 : clamp(q * 0.9, -0.22, 0.22);
      for (let k = 0; k < 4; k++) {
        const a = -14 * (th - target) - 2.4 * om;
        om += (a * dt) / 4;
        th += (om * dt) / 4;
      }
      const beam = c.part(2);
      if (beam) beam.rotation.z = th;
      if (left) left.position.y += left.position.x * Math.sin(th);
      if (left) left.position.x *= Math.cos(th);
      if (right) right.position.set(L.p.d2 * 0.04 * Math.cos(th), 1.5 + L.p.d2 * 0.04 * Math.sin(th), 0);
    };
  },

  // bi lăn khỏi máng rồi bay theo parabol (1,5 đơn vị = 1 m, g = 9,79 m/s², thời gian thật), rơi xuống giấy than để lại vết ở đúng tầm xa L ghi vào bảng
  PROJECTILE_HORIZONTAL: (c) => {
    const K = 1.5;
    const marks = new THREE.InstancedMesh(new THREE.CircleGeometry(0.035, 16).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({color: '#0F1114'}), 8);
    marks.frustumCulled = false;
    marks.count = 0;
    c.root.add(marks);
    const m4 = new THREE.Matrix4();
    const run = since();
    const M = model(c);
    let marked = -1;
    let rows = 0;
    return (_dt, L, T) => {
      const ball = c.part(2);
      const ramp = c.part(1);
      if (!ball) return;
      if (L.rows < rows) marks.count = 0; // xóa bảng số liệu: thay tờ giấy mới
      rows = L.rows;
      const yOff = ramp ? ramp.position.y : 0.7;
      // gọi `run` cả khi đang chờ kéo: nó phải thấy số dòng 0 trước, lần thả đầu tiên mới chạy từ đầu (không nhảy thẳng tới trạng thái cuối)
      const tr = run(L, T);
      const t = L.idle ? -1 : tr;
      const y0 = 0.07 + yOff;
      const g = G * K;
      const tf = Math.sqrt((2 * (y0 - 0.06)) / g);
      const v = L.p.v0 * K;
      const xl = -0.2 + val(L, M(L), 'L') * K;
      const tRoll = 0.25 / v;
      if (t < 0) ball.position.set(-0.45, y0, 0);
      else if (t < tRoll) ball.position.set(-0.45 + v * t, y0, 0);
      else if (t < tRoll + tf) {
        const f = t - tRoll;
        ball.position.set(-0.2 + ((xl + 0.2) * f) / tf, y0 - 0.5 * g * f * f, 0);
      } else if (t < tRoll + tf + 1.2) ball.position.set(xl, 0.06, 0);
      else if (t < tRoll + tf + 2.1) {
        const [u, h] = carry((t - tRoll - tf - 1.2) / 0.9);
        ball.position.set(xl + (-0.45 - xl) * u, 0.06 + (y0 - 0.06) * u + 0.25 * h, 0);
      } else ball.position.set(-0.45, y0, 0);
      // vết bi trên giấy than: mỗi lần rơi thêm một chấm (giữ 8 chấm gần nhất)
      if (t >= tRoll + tf && Number.isFinite(t) && marked !== L.rows) {
        marked = L.rows;
        const i = marks.count < 8 ? marks.count++ : L.rows % 8;
        marks.setMatrixAt(i, m4.makeTranslation(xl, 0.019, (((L.rows * 37) % 9) - 4) * 0.012));
        marks.instanceMatrix.needsUpdate = true;
      }
    };
  },

  // nguồn – điện trở – ampe kế – vôn kế: khóa mở thì hai kim về 0; đóng khóa thì kim chỉ đúng I ghi vào bảng và U đặt ở nguồn
  OHM_LAW: (c) => {
    const show = display(c.root, -2.3, 0.34, 0.1065, 0.46, 0.14);
    const M = model(c);
    return (dt, L) => {
      const on = L.on !== false && L.ready !== false;
      needle(c.part(1), on ? val(L, M(L), 'I') : 0, METERS.OHM_LAW[1], METER_SWEEP, dt);
      needle(c.part(2), on ? L.p.U : 0, METERS.OHM_LAW[2], METER_SWEEP, dt);
      show(`${fix(L.p.U, 1)} V`);
    };
  },

  // đun nước bằng điện trở 40 W: kim bấm giây chạy hết thời gian đun (tua nhanh), mực nhiệt kế dâng từ 25 °C lên đúng ΔT ghi vào bảng; cân chỉ 200 g nước
  SPECIFIC_HEAT: (c) => {
    const show = display(c.root, -2.2, 0.34, 0.1065, 0.46, 0.14, '#FFB36B');
    const bal = display(c.root, 2.1, 0.12, 0.1575, 0.6, 0.13);
    // nhiệt kế của nhiệt lượng kế: 0 °C ở y = 0,62; 100 °C ở y = 1,12
    const col = column(c.root, -0.3, 0.58, 0);
    const run = since();
    const M = model(c);
    return (_dt, L, T) => {
      const t = run(L, T);
      const frac = t < 0 ? 0 : clamp(t / 5, 0, 1);
      const sim = frac * L.p.t;
      show(t >= 0 && t < 5 ? '40 W' : '0 W');
      bal('200,0 g');
      col(0.62 + (25 + frac * val(L, M(L), 'dT')) * 0.005);
      const h = c.part(1);
      if (h) h.rotation.y = -(sim / 60) * 2 * Math.PI;
    };
  },

  // viên đá đã lau khô được thả vào nhiệt lượng kế rồi tan dần; mực nhiệt kế hạ từ T₁ xuống đúng nhiệt độ cân bằng ghi vào bảng; cân chỉ khối lượng nước đá
  LATENT_HEAT_FUSION: (c) => {
    const ice = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.12), new THREE.MeshStandardMaterial({color: '#DCEFFA', transparent: true, opacity: 0.7, roughness: 0.08}));
    ice.visible = false;
    c.root.add(ice);
    const bal = display(c.root, 2.0, 0.12, 0.2575, 0.6, 0.13);
    const col = column(c.root, -0.9, 0.58, 0);
    const run = since();
    const M = model(c);
    return (_dt, L, T) => {
      const t = run(L, T);
      const Tf = val(L, M(L), 'Tf');
      ice.visible = t >= 0 && t < 6;
      if (t >= 0 && t < 1.2) {
        const u = t / 1.2;
        ice.position.set(0.4 + (-1.0 - 0.4) * u, 0.1 + 0.8 * Math.sin(u * Math.PI) + 0.55 * u, 0.5 * (1 - u));
        ice.rotation.set(u * 6, u * 4, 0);
        ice.scale.setScalar(1);
      } else if (t >= 1.2) {
        const k = clamp((t - 1.2) / 4.8, 0, 1);
        ice.position.set(-1.0, 0.5 - 0.06 * k, 0);
        ice.scale.setScalar(Math.max(0.05, 1 - k));
      }
      const k = t < 0 ? 0 : clamp((t - 1.2) / 4.8, 0, 1);
      col(0.62 + (L.p.T1 + (Tf - L.p.T1) * smooth(k)) * 0.005);
      bal(`${fix(L.p.mi, 1)} g`);
    };
  },

  // cần rung bật thì hai mũi nhọn tạo vòng sóng trên mặt nước: bước sóng λ = v/f (v = 30 cm/s; 0,1 đơn vị = 1 cm); đèn hoạt nghiệm làm vòng sóng trôi chậm
  WAVE_INTERFERENCE: (c) => {
    const NR = 9;
    const rs = [0, 1].map(() => Array.from({length: NR}, () => rippleRing(c.root, '#EAF6FF')));
    const run = since();
    return (_dt, L, T) => {
      const on = run(L, T) >= 0 && c.part(1) !== undefined;
      const lam = (30 / L.p.f) * 0.1;
      const count = Math.min(NR, Math.floor(0.46 / lam));
      [-0.3, 0.3].forEach((sx, s) =>
        rs[s].forEach((ring, i) => {
          const r = ((T * 0.45) % 1 + i) * lam;
          ring(sx, 0.622, -0.3, r, on && i < count ? 0.75 * (1 - r / (count * lam + lam)) : 0);
        }),
      );
    };
  },

  // sợi dây giữa cần rung và cầu chặn: máy phát chạy ở tần số học sinh vặn; gần f₁ thì dây nhòe thành MỘT bụng, gần 2f₁ thành hai bụng, xa cộng hưởng chỉ rung nhẹ
  STANDING_WAVE: (c) => {
    const N = 64;
    const cord = new THREE.MeshStandardMaterial({color: '#EDE7D6', roughness: 0.6});
    const wire = strand(c.root, N, 0.007, cord);
    const blurMat = new THREE.MeshBasicMaterial({color: '#EDE7D6', transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false});
    const hi = strand(c.root, N, 1, blurMat, true);
    const hz = display(c.root, -2.2, 0.35, 0.2625, 0.3, 0.1);
    let amp = 0;
    return (dt, L, T) => {
      const on = L.ready !== false;
      const n = Math.max(1, Math.round(L.p.f / stringF1(L.p.L)));
      hz(`${fix(L.p.f, 1)} Hz`);
      amp += ((on ? (0.13 * stringAmp(L.p.f, L.p.L)) / Math.sqrt(n) : 0) - amp) * (1 - Math.exp(-dt * 3));
      const len = 3.8 * clamp(L.p.L, 0.4, 1);
      wire.mesh.visible = hi.mesh.visible = L.ready !== false;
      for (let i = 0; i < N; i++) {
        const x = -1.9 + (3.9 * i) / (N - 1);
        // chỉ đoạn dây giữa cần rung và cầu chặn dao động; phần sau cầu căng thẳng tới ròng rọc
        const s = x + 1.9 <= len ? Math.sin((n * Math.PI * (x + 1.9)) / len) : 0;
        wire.put(i, x, 0.78 + amp * s * Math.cos(T * 21), 0);
        // dải nhòe: đỉnh trên và dưới của đường bao (ghi trực tiếp hai mép dải)
        hi.put(i, x, 0.78, 0);
        const p = hi.mesh.geometry.attributes.position as THREE.BufferAttribute;
        p.setY(i * 2, 0.78 + amp * Math.abs(s));
        p.setY(i * 2 + 1, 0.78 - amp * Math.abs(s));
      }
      wire.done();
      hi.done();
      hi.mesh.visible = hi.mesh.visible && amp > 0.004;
    };
  },

  // nạp tụ qua điện trở theo thời gian thật: đóng khóa thì kim vôn kế lên theo U = E(1 − e^(−t/RC)), tới thời gian nạp đã chọn thì đọc — kim giữ đúng số ghi vào bảng
  CAPACITOR_RC: (c) => {
    const show = display(c.root, -2.4, 0.34, 0.1065, 0.46, 0.14);
    const run = since();
    const M = model(c);
    return (dt, L, T) => {
      const t = run(L, T);
      const tau = Number(L.s.R ?? 22) * 0.1;
      const sim = t < 0 ? 0 : Math.min(L.p.t, t);
      const V = L.ready === false || t < 0 ? 0 : sim >= L.p.t ? val(L, M(L), 'U') : 6 * (1 - Math.exp(-sim / tau));
      needle(c.part(1), V, METERS.CAPACITOR_RC[1], METER_SWEEP, dt);
      const h = c.part(2);
      if (h) h.rotation.y = -(sim / 60) * 2 * Math.PI;
      show('6,0 V');
    };
  },

  // máy biến áp: đóng nguồn xoay chiều thì vôn kế sơ cấp chỉ U₁, vôn kế thứ cấp chỉ đúng U₂ ghi vào bảng (≈ U₁·N₂/N₁); ngắt nguồn thì hai kim về 0
  TRANSFORMER: (c) => {
    const show = display(c.root, -2.4, 0.34, 0.2065, 0.46, 0.14);
    const M = model(c);
    return (dt, L) => {
      const on = L.on !== false && L.ready !== false;
      show(`${fix(L.p.U1, 1)} V~`);
      needle(c.part(1), on ? L.p.U1 : 0, METERS.TRANSFORMER[1], METER_SWEEP, dt);
      needle(c.part(2), on ? val(L, M(L), 'U2') : 0, METERS.TRANSFORMER[2], METER_SWEEP, dt);
    };
  },

  // biển báo, bình chữa cháy, tủ sơ cứu đứng yên như trong phòng thật (không có đèn nhấp nháy hay quầng sáng)
  SAFETY: () => () => undefined,

  // thước kẹp: hàm động khép sát đầu thanh (thanh từ x = −0,8 dài 12,35 cm); mỗi lần đo lại thì nới hàm ra rồi khép vào như làm thật
  ERROR_MEASURE: (c) => {
    const run = since();
    return (_dt, L, T) => {
      const t = run(L, T);
      const j = c.part(1);
      if (j) j.position.x = 0.465 + (t >= 0 && t < 1.2 ? 0.18 * Math.sin((t / 1.2) * Math.PI) : 0);
    };
  },
};
