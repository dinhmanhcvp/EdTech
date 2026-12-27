/**
 * Nhiệt học 3D: nhiệt lượng kế cắt bổ (PHYS_HEAT_MIX) và ấm đun nước có cửa kính (PHYS_KETTLE).
 * Dụng cụ dựng bằng Blender (`tools/lab-models/board_parts5.py` → `board-parts5.glb`); nhiệt độ, thời gian lấy từ đúng các hàm của bản 2D (lyScene5).
 * Nước, dòng rót, hơi, lửa: vị trí tính trong shader nên mỗi khung chỉ đổi vài số, không dựng lại hình.
 * Số vẽ thẳng lên vật (thang nhiệt kế, màn hình công suất) tự che khi mô hình dựng từ đề: `k.say`.
 */
import * as THREE from 'three';
import {kettleNow, kettleOf, mixOf, mixTemps} from '../../utils/presets/lyScene5';
import {f1, sig4} from '../../utils/presets/sceneKit';
import type {P} from '../../utils/presets/types';
import {CALC} from '../../utils/problem/veil';
import {glassMaterial, glassify, loadModel, partOf, type Skin} from './labParts';
import type {Kit, SceneDef} from './Stage3D';
import {group, mat, swarm, V} from './Scenes3DMore';
import {clamp} from './dragKit';

const LIB = '/models/board-parts5.glb';
// các số dưới đây khớp với board_parts5.py
const TOP = 0.12; // mặt bàn gỗ
const CUP = {r: 0.72, floor: 0.27, h: 1.63};
const POT = {floor: 0.07, h: 1.5, r: [0.95, -0.02, -0.05] as [number, number, number], top: 1.7};
const THERMO_H = 1.3;
const BULB = -1.85;
const SCREEN = {x: -0.68, y: 0.46, w: 1.36, h: 0.92, z: 0.09};
const LOGGER = new THREE.Vector3(2.28, TOP, 0.1);
// nhịp của bản 2D: vật thả xong lúc 1,5; cảnh dài 12
const DROP = 1.5;
const END = 12;

const empty = (): Skin => ({obj: new THREE.Group(), mats: []});
const _v = new THREE.Vector3();
const _w = new THREE.Vector3();
const _u = new THREE.Vector3();
const _c = new THREE.Color();
/** điểm tạm cho nhãn: nhãn chép ngay nên dùng chung một vectơ */
const at = (x: number, y: number, z: number) => _w.set(x, y, z);
/** chỗ đặt số đo: luôn ở khoảng trống bên phải khung nhìn dù xoay hướng nào, không đè lên dụng cụ */
const aside = (k: Kit, y: number) => _w.setFromMatrixColumn(k.camera.matrixWorld, 0).setY(0).normalize().multiplyScalar(2.6).add(_v.set(0.45, y, 0));
const easeTo = (cur: number, target: number, rate: number, dt: number) => cur + (target - cur) * (1 - Math.exp(-rate * dt));
const COOL = new THREE.Color('#5FB2F0');
const WARM = new THREE.Color('#93BFE2');
const waterTone = (out: THREE.Color, T: number) => out.copy(COOL).lerp(WARM, clamp((T - 15) / 85, 0, 1));

/** đồng hồ của cảnh: gợn nước, bọt, hơi vẫn động khi thanh thời gian đứng yên */
function clock() {
  let last = 0;
  /** `warm`: vài khung đầu vẽ sẵn cả hơi, lửa, dòng rót (trong suốt hẳn) để GPU dịch shader lúc mở, không khựng khi chúng hiện lần đầu */
  const c = {t: 0, dt: 0.016, first: true, warm: true, n: 0};
  return () => {
    const now = performance.now();
    c.first = !last;
    c.dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
    c.t += c.dt;
    c.warm = ++c.n < 4;
    last = now;
    return c;
  };
}

function withLib(k: Kit, fn: (get: (name: string, parent: THREE.Object3D) => Skin) => void): void {
  loadModel(LIB)
    .then((lib) =>
      fn((n, parent) => {
        const sk = partOf(lib, n) ?? empty();
        glassify(sk.obj, 0.08);
        parent.add(sk.obj);
        return sk;
      }),
    )
    .catch(() => (k.fail ? k.fail() : k.caption('Không tải được mô hình 3D — chuyển sang bản 2D')));
}

/** kéo tương đối: đại lượng đổi theo quãng tay dời, vật không nhảy về dưới đầu bút */
function slide(k: Kit, obj: THREE.Object3D, get: () => number, to: (v0: number, dx: number, dy: number) => void) {
  const p0 = new THREE.Vector3();
  let v0 = 0;
  let fresh = true;
  k.drag(obj, {
    onStart: () => void (fresh = true),
    onMove: (pt) => {
      if (fresh) p0.copy(pt), (v0 = get()), (fresh = false);
      to(v0, pt.x - p0.x, pt.y - p0.y);
    },
  });
}

// ------------------------------------------------------------------ nước trong bình
const WAVE = `
uniform float uT; uniform float uLevel; uniform float uFloor; uniform vec3 uR; uniform float uAge; uniform float uBoil;
float poolR(float y) { return uR.x + uR.y * y + uR.z * y * y; }
float wave(vec2 q) {
  float d = length(q);
  float ring = uAge < 0.0 ? 0.0 : 0.05 * exp(-uAge * 1.15) * smoothstep(0.0, 0.2, uAge * 1.3 - d + 0.12) * sin(17.0 * d - 13.0 * uAge);
  float calm = 0.004 * sin(q.x * 9.0 + uT * 2.1) * cos(q.y * 8.0 - uT * 1.7);
  float boil = uBoil * (0.022 * sin(q.x * 13.0 + uT * 9.0) * cos(q.y * 11.0 - uT * 8.0) + 0.014 * sin(d * 19.0 - uT * 12.0));
  return ring + calm + boil;
}`;
/** khối nước: mặt bên và mặt thoáng cùng một hàm sóng; lòng bình có bán kính r₀ + r₁y + r₂y² */
function pool(floor: number, r: [number, number, number], opacity: number) {
  const u = {uT: {value: 0}, uLevel: {value: 1}, uFloor: {value: floor}, uR: {value: new THREE.Vector3(...r)}, uAge: {value: -1}, uBoil: {value: 0}};
  const make = (top: boolean) => {
    const m = new THREE.MeshPhysicalMaterial({transparent: true, opacity: top ? 0.74 : opacity, roughness: top ? 0.06 : 0.12, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: top ? 1.3 : 0.7, depthWrite: false, side: top ? THREE.DoubleSide : THREE.FrontSide, forceSinglePass: true});
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${WAVE}`);
      if (top) {
        // mép nước sát thành sáng lên: từ xa vẫn thấy mực nước
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vRim;');
        s.fragmentShader = s.fragmentShader
          .replace('#include <common>', '#include <common>\nvarying float vRim;')
          .replace('#include <opaque_fragment>', 'float rim = smoothstep(0.93, 0.985, vRim); outgoingLight = mix(outgoingLight, vec3(0.93, 0.98, 1.0), rim * 0.7); diffuseColor.a = mix(diffuseColor.a, 0.95, rim);\n#include <opaque_fragment>');
        s.vertexShader = s.vertexShader
          .replace('#include <beginnormal_vertex>', 'float R0 = poolR(uLevel); vec2 q0 = position.xz * R0; float h0 = wave(q0);\nvec3 objectNormal = normalize(vec3(h0 - wave(q0 + vec2(0.02, 0.0)), 0.02 + 0.03 * uBoil, h0 - wave(q0 + vec2(0.0, 0.02))));')
          .replace('#include <begin_vertex>', 'vec3 transformed = vec3(q0.x, uLevel + h0, q0.y); vRim = length(position.xz);');
      } else {
        s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'float v0 = position.y + 0.5; float y0 = mix(uFloor, uLevel, v0); vec2 q0 = position.xz * poolR(y0);\nvec3 transformed = vec3(q0.x, y0 + v0 * wave(q0), q0.y);');
        // nhìn sượt qua thành thì nước đậm dần: khối nước có chiều sâu
        s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'diffuseColor.a = mix(diffuseColor.a, 0.8, pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 2.0));\n#include <opaque_fragment>');
      }
    };
    m.customProgramCacheKey = () => (top ? 'heat-pool-top' : 'heat-pool-side');
    return m;
  };
  const g = new THREE.Group();
  const side = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 56, 4, true), make(false));
  const top = new THREE.Mesh(new THREE.RingGeometry(0.001, 1, 56, 18).rotateX(-Math.PI / 2), make(true));
  side.renderOrder = 3;
  top.renderOrder = 2;
  side.frustumCulled = top.frustumCulled = false;
  g.add(side, top);
  return {g, u, color: (c: THREE.Color) => [side, top].forEach(({material: m}) => (m.color.copy(c), m.emissive.copy(c).multiplyScalar(0.16)))};
}

// ------------------------------------------------------------------ hơi nước, hạt nhiệt: đám đốm mềm, vị trí tính trong shader
type Uni<T> = {value: T};
interface Puffs extends THREE.Points {
  u: {uT: Uni<number>; uAmt: Uni<number>; uPx: Uni<number>; uSize: Uni<number>; uR: Uni<THREE.Vector2>; uSpread: Uni<THREE.Vector3>; uUp: Uni<number>; uTall: Uni<number>; uDir: Uni<number>; uColor: Uni<THREE.Color>; uAlpha: Uni<number>};
}
const PX = new THREE.Vector2();
function puffs(n: number, color: string, size: number, o: {r: [number, number]; spread?: [number, number, number]; up?: number; tall?: number; alpha?: number; grow?: boolean}): Puffs {
  const seed = new Float32Array(n * 4).map((_, i) => (Math.sin(i * 127.1 + 3.7) * 43758.5453) % 1).map(Math.abs);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('seed', new THREE.BufferAttribute(seed, 4));
  const u: Puffs['u'] = {uT: {value: 0}, uAmt: {value: 0}, uPx: {value: 900}, uSize: {value: size}, uR: {value: new THREE.Vector2(...o.r)}, uSpread: {value: new THREE.Vector3(...(o.spread ?? [1, 1, 1]))}, uUp: {value: o.up ?? 0}, uTall: {value: o.tall ?? 0}, uDir: {value: 1}, uColor: {value: new THREE.Color(color)}, uAlpha: {value: o.alpha ?? 0.5}};
  const m = new THREE.ShaderMaterial({
    uniforms: u,
    transparent: true,
    depthWrite: false,
    vertexShader: `attribute vec4 seed; uniform float uT, uAmt, uPx, uSize, uUp, uTall, uDir, uAlpha; uniform vec2 uR; uniform vec3 uSpread; varying float vA;
void main() {
  float life = fract(seed.x + uT * (0.28 + 0.24 * seed.y));
  float go = uDir > 0.0 ? life : 1.0 - life;
  float th = 6.2832 * fract(seed.z * 7.31 + seed.y); float cz = 2.0 * seed.w - 1.0; float sz = sqrt(1.0 - cz * cz);
  vec3 p = vec3(cos(th) * sz, cz, sin(th) * sz) * uSpread * mix(uR.x, uR.y, go);
  p.y += uUp * life + uTall * (seed.y - 0.5);
  p.xz += 0.05 * life * vec2(sin(uT * 1.7 + seed.z * 20.0), cos(uT * 1.3 + seed.w * 20.0));
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = uSize * ${o.grow ? '(0.35 + 1.3 * life)' : '(1.0 - 0.45 * life)'} * uPx / -mv.z;
  vA = uAlpha * smoothstep(0.0, 0.18, life) * (1.0 - smoothstep(0.55, 1.0, life)) * smoothstep(seed.z - 0.12, seed.z + 0.12, uAmt * 1.25 - 0.12);
}`,
    fragmentShader: `uniform vec3 uColor; varying float vA;
void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  float a = vA * exp(-3.2 * d * d) * (1.0 - smoothstep(0.75, 1.0, d));
  if (a < 0.004) discard;
  gl_FragColor = vec4(uColor, a);
  #include <colorspace_fragment>
}`,
  });
  const pts = Object.assign(new THREE.Points(g, m), {u});
  pts.frustumCulled = false;
  pts.renderOrder = 6;
  pts.raycast = () => undefined;
  pts.onBeforeRender = (r, _s, cam) => void (u.uPx.value = r.getDrawingBufferSize(PX).y / (2 * Math.tan(((cam as THREE.PerspectiveCamera).fov * Math.PI) / 360)));
  return pts;
}

// ------------------------------------------------------------------ đồ thị trên bộ thu số liệu
const PTS = 96;
/** dải phẳng theo đường gấp khúc; chỉ ghi lại toạ độ khi số của bài đổi, vẽ tới đâu bằng drawRange */
function ribbon(color: string, w: number, opacity = 1) {
  const pos = new THREE.BufferAttribute(new Float32Array(PTS * 6), 3);
  const g = new THREE.BufferGeometry().setAttribute('position', pos);
  g.setIndex(Array.from({length: PTS - 1}, (_, i) => [2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2]).flat());
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({color, toneMapped: false, transparent: opacity < 1, opacity, side: THREE.DoubleSide}));
  m.frustumCulled = false;
  return Object.assign(m, {
    path: (y: (u: number) => number) => {
      for (let i = 0; i < PTS; i++) {
        const u0 = Math.max(0, i - 1) / (PTS - 1);
        const u1 = Math.min(PTS - 1, i + 1) / (PTS - 1);
        const tx = (u1 - u0) * SCREEN.w;
        const ty = (y(u1) - y(u0)) * SCREEN.h;
        const l = Math.hypot(tx, ty) || 1;
        const x = SCREEN.x + (i / (PTS - 1)) * SCREEN.w;
        const yy = SCREEN.y + y(i / (PTS - 1)) * SCREEN.h;
        pos.setXYZ(2 * i, x - (ty / l) * w, yy + (tx / l) * w, 0);
        pos.setXYZ(2 * i + 1, x + (ty / l) * w, yy - (tx / l) * w, 0);
      }
      pos.needsUpdate = true;
    },
    upTo: (u: number) => g.setDrawRange(0, 6 * Math.round(clamp(u, 0, 1) * (PTS - 1))),
  });
}
/** các đường nhiệt độ – thời gian: đường mờ là cả tiến trình, đường đậm chạy theo thời gian */
function plot(parent: THREE.Object3D, colors: string[]) {
  const curves = colors.map((c, i) => {
    const ghost = ribbon(c, 0.006, 0.35);
    const live = ribbon(c, 0.017);
    const dot = new THREE.Mesh(new THREE.CircleGeometry(0.042, 24), new THREE.MeshBasicMaterial({color: c, toneMapped: false}));
    ghost.position.z = SCREEN.z + i * 0.001;
    live.position.z = SCREEN.z + 0.004 + i * 0.001;
    parent.add(ghost, live, dot);
    return {ghost, live, dot, y: (() => 0) as (u: number) => number};
  });
  let key = '';
  return (k2: string, ys: ((u: number) => number)[], u: number, show: boolean) => {
    if (k2 !== key) {
      key = k2;
      curves.forEach((c, i) => {
        c.y = ys[i];
        c.ghost.path(c.y);
        c.live.path(c.y);
      });
    }
    for (const c of curves) {
      c.ghost.visible = c.live.visible = c.dot.visible = show;
      c.live.upTo(u);
      c.dot.position.set(SCREEN.x + u * SCREEN.w, SCREEN.y + c.y(u) * SCREEN.h, SCREEN.z + 0.01);
    }
  };
}

/** nhiệt kế: cột chất lỏng theo nhiệt độ; khi che đáp số thì bỏ số trên thang */
function thermometer(k: Kit) {
  const g = group(k);
  const col = new THREE.Group();
  const nums = new THREE.Group();
  const bulb = new THREE.Group();
  col.position.y = bulb.position.y = BULB;
  g.add(col, bulb, nums);
  let T = NaN;
  return {
    g,
    dress: (get: (n: string, p: THREE.Object3D) => Skin) => {
      get('ThermoPlate', g);
      get('ThermoUnit', g);
      get('ThermoNums', nums);
      get('ThermoCol', col);
      get('ThermoBulb', bulb);
      const tube = get('Thermo', g);
      tube.obj.renderOrder = 4;
      tube.obj.traverse((o) => void (o.renderOrder = 4));
    },
    set: (now: number, dt: number) => {
      T = Number.isNaN(T) ? now : easeTo(T, now, 14, dt);
      col.scale.y = (THERMO_H * clamp(T, -8, 106)) / 100 - BULB;
      nums.visible = !veiled(k);
    },
  };
}
/** mô hình dựng từ đề: số tính ra phải che */
const veiled = (k: Kit) => (k.say?.(`${CALC}7 °C`) ?? '').includes('?');

const INKS = {water: '#5FB4FF', body: '#FF9A5C'};
const TAG = {water: '#1D5FB8', body: '#B8461A', ink: '#33302A'};
const BIG = 18;
const MID = 15;

// ------------------------------------------------------------------ cân bằng nhiệt
const NAME: Record<string, string> = {cu: 'đồng', al: 'nhôm', fe: 'sắt', pb: 'chì', glass: 'thủy tinh', water: 'nước rót thêm', other: 'kim loại'};
const LOOK: Record<string, string> = {cu: '#D88152', al: '#DDE1E6', fe: '#8A9099', other: '#C9AE66'};
const RHO: Record<string, number> = {cu: 8900, al: 2700, fe: 7800, pb: 11300, glass: 2500, other: 7000};
const CUP_LOOK: Record<string, [string, number]> = {none: ['#DDE3EA', 0.22], al: ['#D5DADF', 0.34], cu: ['#D9895C', 0.26], fe: ['#8F969E', 0.4]};
/** cỡ miếng vật theo thể tích thật (khối lượng chia khối lượng riêng), chặn hai đầu để còn thấy và còn lọt lỗ nắp */
const blockR = (vat: string, m2: number) => clamp(0.24 * Math.cbrt(m2 / RHO[vat] / (0.3 / 8900)), 0.12, 0.36);
const bathLevel = (m: number) => CUP.floor + (CUP.h * (46 + 104 * Math.sqrt(clamp(m, 0, 3) / 3))) / 178;
const bathMass = (y: number) => 3 * clamp((((y - CUP.floor) / CUP.h) * 178 - 46) / 104, 0, 1) ** 2;
const HOLD = 2.62;
const REST = CUP.floor + 0.02;
const LID = 2.17;
const HANG = 3.78; // ròng rọc, tính từ mặt bàn
const BEAKER = {x: -0.75, y: 3.1};

const mixScene: SceneDef = {
  floor: true,
  dist: 9.7,
  target: [0.45, 2.04, 0],
  orbit: () => [5, 8],
  autoFit: false, // dụng cụ đứng yên, luôn vừa khung
  setup: (k) => {
    const live: {p: P} = {p: {}};
    const root = group(k);
    const cal = new THREE.Group();
    cal.position.y = TOP;
    root.add(cal);
    const cup = new THREE.Group();
    const stir = new THREE.Group();
    stir.position.y = CUP.floor;
    const plug = new THREE.Group();
    const stand = new THREE.Group();
    stand.position.set(-1.75, TOP, -0.55);
    const pulley = new THREE.Group();
    pulley.position.set(-0.1, HANG, 0);
    const collar = new THREE.Group();
    collar.position.set(-1.75, 1.9, -0.55);
    const clampArm = new THREE.Group();
    const beaker = new THREE.Group();
    clampArm.position.set(BEAKER.x, BEAKER.y, 0);
    beaker.position.copy(clampArm.position);
    const block = new THREE.Group();
    const logger = new THREE.Group();
    const grid = new THREE.Group();
    logger.position.copy(LOGGER);
    logger.rotation.y = -0.16;
    logger.add(grid);
    const tag = new THREE.Group();
    tag.rotation.y = -0.35;
    cal.add(cup, stir, plug, pulley);
    root.add(stand, collar, clampArm, beaker, block, logger);
    cal.add(tag);
    const thermo = thermometer(k);
    thermo.g.position.set(0.61, 2.42, 0);

    // miếng vật theo từng chất
    const kinds: Record<string, THREE.Group> = {metal: new THREE.Group(), pb: new THREE.Group(), glass: new THREE.Group()};
    const stamps: Record<string, THREE.Group> = {cu: new THREE.Group(), al: new THREE.Group(), fe: new THREE.Group(), pb: new THREE.Group()};
    block.add(...Object.values(kinds), ...Object.values(stamps));
    let bodyMats: THREE.MeshStandardMaterial[] = [];
    let cupMats: THREE.MeshStandardMaterial[] = [];
    withLib(k, (get) => {
      get('Bench', root);
      get('Calorimeter', cal);
      get('CalLid', cal);
      get('CalPane', cal).obj.traverse((o) => void (o.renderOrder = 5));
      cupMats = get('CalCup', cup).mats;
      get('Stirrer', stir);
      get('Plug', plug);
      get('Stand', stand);
      const scale = get('RodScale', root);
      scale.obj.position.set(-1.75, 0, -0.55);
      get('Pulley', pulley);
      get('Collar', collar);
      get('Clamp', beaker);
      get('ClampArm', clampArm);
      get('BeakerMarks', beaker);
      get('Beaker', beaker).obj.traverse((o) => void (o.renderOrder = 4));
      const metal = get('BlockMetal', kinds.metal);
      const lead = get('BlockLead', kinds.pb);
      get('BlockGlass', kinds.glass);
      bodyMats = [...metal.mats.filter((m) => m.name === 'block'), ...lead.mats.filter((m) => m.name === 'lead')];
      for (const s of Object.keys(stamps)) get(`Stamp_${s}`, stamps[s]);
      get('Logger', logger);
      get('LoggerGrid', grid);
      get('CableMix', root);
      get('LevelTag', tag);
      thermo.dress(get);
    });

    // dây treo, vệt nước rót, nước trong cốc rót
    const string = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 1, 8).translate(0, 0.5, 0), mat('#5A4632', {roughness: 0.9}));
    root.add(string);
    const water = pool(CUP.floor, [CUP.r - 0.004, 0, 0], 0.62);
    cal.add(water.g);
    const clipTop = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);
    const clipBase = new THREE.Plane();
    const pourMat = new THREE.MeshPhysicalMaterial({transparent: true, opacity: 0.55, roughness: 0.08, clearcoat: 1, depthWrite: false, clippingPlanes: [clipTop, clipBase]});
    const capMat = pourMat.clone();
    capMat.clippingPlanes = [clipBase];
    capMat.side = THREE.DoubleSide;
    capMat.opacity = 0.7;
    const inBeaker = new THREE.Mesh(new THREE.CylinderGeometry(0.345, 0.325, 0.88, 36), pourMat);
    inBeaker.renderOrder = 3;
    beaker.add(inBeaker);
    const cap = new THREE.Mesh(new THREE.CircleGeometry(0.343, 36).rotateX(-Math.PI / 2), capMat);
    cap.renderOrder = 2;
    root.add(cap);
    const su = {uS: {value: new THREE.Vector3()}, uV: {value: 0}, uHead: {value: 0}, uTail: {value: 0}, uFall: {value: 1}, uW: {value: 0.05}, uT: water.u.uT, uBottom: {value: 0}};
    const streamMat = new THREE.MeshPhysicalMaterial({transparent: true, opacity: 0.72, roughness: 0.05, clearcoat: 1, envMapIntensity: 1.6, depthWrite: false});
    streamMat.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, su);
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nuniform vec3 uS; uniform float uV, uFall, uW, uT; varying float vA2; varying float vY2;')
        .replace(
          '#include <begin_vertex>',
          'float a2 = 0.5 - position.y; float tau = a2 * uFall; float w2 = uW * (1.0 - 0.35 * a2) * (1.0 + 0.14 * sin(a2 * 26.0 - uT * 22.0));\nvec3 transformed = vec3(uS.x + uV * tau + position.x * w2, uS.y - 4.5 * tau * tau + position.x * w2 * 0.4, uS.z + position.z * w2 * 1.5);\nvA2 = a2; vY2 = transformed.y;',
        );
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uHead, uTail, uBottom; varying float vA2; varying float vY2;')
        .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (vA2 > uHead || vA2 < uTail || vY2 < uBottom) discard;');
    };
    streamMat.customProgramCacheKey = () => 'heat-stream';
    const stream = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 12, 40, true), streamMat);
    stream.frustumCulled = false;
    stream.renderOrder = 3;
    root.add(stream);
    const drops = swarm(20, 0.026, '#BFE2FA', {transparent: true, opacity: 0.85, roughness: 0.05});
    root.add(drops);

    // hơi ở miệng bình, hạt nhiệt từ vật sang nước (hoặc ngược lại), và từ nước sang bình
    const steam = puffs(110, '#FFFFFF', 0.24, {r: [0.04, 0.3], up: 1.1, alpha: 0.4, grow: true});
    const heat = puffs(110, '#FF7A2E', 0.085, {r: [0.2, 0.66], spread: [1, 0.75, 1], alpha: 0.95});
    heat.renderOrder = 2;
    root.add(steam, heat);

    // kéo: miếng vật (khối lượng), con chạy trên cột (nhiệt độ đầu), kẹp mực nước
    slide(k, block, () => live.p.m2, (v, dx, dy) => k.set('m2', v * Math.exp((dx + dy) * 1.6)));
    slide(k, beaker, () => live.p.m2, (v, dx, dy) => k.set('m2', v * Math.exp((dx + dy) * 1.6)));
    slide(k, collar, () => live.p.t2, (v, _dx, dy) => k.set('t2', v + (dy * 200) / 2.7));
    slide(k, tag, () => bathLevel(live.p.m), (v, _dx, dy) => k.set('m', bathMass(v + dy)));

    const tWater = k.label('', TAG.water, true, BIG);
    const tBody = k.label('', TAG.body, true, BIG);
    const tHot = k.label('', TAG.body, true, MID);
    const tCup = k.label('', TAG.ink, true, MID);
    const draw = plot(logger, [INKS.water, INKS.body]);
    const tick = clock();
    const cur = {r: 0.2, level: 1, hot: 1.9, glow: 0, tilt: 0, k: 1, stir: 0, flow: 0};
    let cupKey = '';
    let bodyKey = '';

    return ({p, t, s}) => {
      live.p = p;
      const c = tick();
      const go = (key: keyof typeof cur, target: number, rate: number) => (cur[key] = c.first ? target : easeTo(cur[key], target, rate, c.dt));
      const m = mixOf(p, s);
      const now = mixTemps(p, s, t);
      const pour = m.vat === 'water';
      const hot = p.t2 > p.t1;
      const hide = veiled(k);
      const u = clamp((t - 0.3) / (DROP - 0.3), 0, 1);

      // màu cốc trong theo chất của bình, màu miếng vật theo chất
      const ck = m.vo || 'none';
      if (cupMats.length && ck !== cupKey) {
        cupKey = ck;
        const gl = ck === 'glass';
        const [color, rough] = CUP_LOOK[gl ? 'none' : ck];
        for (const q of cupMats) {
          Object.assign(q, {metalness: gl ? 0 : 1, roughness: gl ? 0.05 : rough, transparent: gl, opacity: gl ? 0.32 : 1, needsUpdate: true});
          q.color.set(gl ? '#BFE3DD' : color);
        }
      }
      if (bodyMats.length && m.vat !== bodyKey) {
        bodyKey = m.vat;
        bodyMats[0].color.set(LOOK[m.vat] ?? LOOK.other);
        for (const [kind, g] of Object.entries(kinds)) g.visible = kind === (m.vat === 'pb' || m.vat === 'glass' ? m.vat : 'metal');
        for (const [kind, g] of Object.entries(stamps)) g.visible = kind === m.vat;
        stamps.pb.position.y = -0.1;
      }

      // vật rơi xuống nước, dây chạy qua ròng rọc
      block.visible = string.visible = pulley.visible = !pour;
      beaker.visible = clampArm.visible = pour;
      const r = go('r', pour ? 0.36 : blockR(m.vat, p.m2), 12);
      const by = TOP + HOLD + (REST - HOLD) * u * u;
      block.position.set(0, by, 0);
      block.scale.setScalar(r);
      const hook = by + 1.88 * r;
      string.position.set(0, hook, 0);
      string.scale.y = Math.max(0.01, TOP + HANG - hook);
      pulley.rotation.z = string.scale.y / 0.11;
      // nút: tựa trên móc, xuống tới lỗ nắp thì đậy lại; khi rót thì nằm trên bàn, rót xong mới đậy
      const lid = clamp((t - DROP) / 0.8, 0, 1);
      const e = lid * lid * (3 - 2 * lid);
      if (pour) plug.position.set(1.42 * (1 - e), LID * e + 0.14 * (1 - e) + 1.5 * Math.sin(Math.PI * e), 0.62 * (1 - e));
      else plug.position.set(0, Math.max(LID, hook - TOP + 0.13), 0);

      // mực nước: thêm phần nước rót vào, và dâng lên khi vật chìm
      const base = bathLevel(p.m + (pour ? p.m2 * u : 0));
      const sunk = pour ? 0 : clamp((TOP + base - by) / (1.5 * r), 0, 1);
      const level = go('level', base + (1.5 * r * r * r * sunk) / (CUP.r * CUP.r), 16);
      water.u.uLevel.value = level;
      water.u.uT.value = c.t;
      // lúc chạm nước: đáy vật tới mặt nước (rót: tia nước tới nơi)
      const hit = pour ? 0.75 : 0.3 + (DROP - 0.3) * Math.sqrt(clamp((HOLD - base) / (HOLD - REST), 0, 1));
      const age = pour && t > hit && t < DROP + 0.2 ? 0.25 + ((c.t * 0.9) % 0.5) : t - (pour && t >= DROP ? DROP : hit);
      water.u.uAge.value = age > 6 ? -1 : age;
      waterTone(_c, now.water);
      water.color(_c);
      let n = 0;
      if (!pour && age > 0 && age < 0.6)
        for (let i = 0; i < 20; i++) {
          const a = i * 2.4;
          const v = 0.35 + 0.5 * ((i * 0.37) % 1);
          const y = TOP + level + (1.1 + 0.9 * ((i * 0.61) % 1)) * age - 4.5 * age * age;
          const d = Math.min(CUP.r - 0.05, r * 0.9 + v * age);
          if (y > TOP + level) drops.at(n++, d * Math.cos(a), y, d * Math.sin(a), 0.6 + ((i * 0.29) % 0.7));
        }
      if (!n) drops.at(n++, 0, 0, 0, 0);
      drops.flush(n);

      // miếng vật nóng thì ửng, nguội dần
      const glow = go('glow', clamp((now.body - 45) / 190, 0, 0.75), 10);
      for (const q of bodyMats) q.emissive.set('#FF6A1A'), (q.emissiveIntensity = glow * 0.5);

      // cốc rót: nghiêng tới khi nước chạm mỏ, nghiêng tiếp theo lượng đã rót, rồi dựng lại
      if (pour) {
        const size = go('k', 0.82 + 0.23 * Math.cbrt(clamp(p.m2, 0, 3) / 3), 10);
        const lean = 0.54;
        const want = t < 0.3 ? lean * clamp(t / 0.3, 0, 1) : t < DROP ? lean + 1.1 * u ** 0.8 : 1.64 * (1 - clamp((t - DROP - 0.1) / 0.8, 0, 1));
        const th = go('tilt', want, 22);
        beaker.scale.setScalar(size);
        beaker.rotation.z = -th;
        const cos = Math.cos(th);
        const sin = Math.sin(th);
        const lx = BEAKER.x + 0.45 * size * (cos + sin);
        const ly = BEAKER.y + 0.45 * size * (cos - sin);
        const surf = Math.min(BEAKER.y + cos * 0.18 * size, ly);
        const full = t < DROP && th < 1.42;
        inBeaker.visible = cap.visible = full;
        clipTop.constant = surf;
        _v.set(sin, cos, 0);
        clipBase.setFromNormalAndCoplanarPoint(_v, _u.set(BEAKER.x - sin * 0.43 * size, BEAKER.y - cos * 0.43 * size, 0));
        const h = (surf - BEAKER.y) / Math.max(0.12, cos);
        cap.position.set(BEAKER.x + sin * h, surf, 0);
        cap.scale.set(size / Math.max(0.12, cos), 1, size);
        waterTone(_c, p.t2);
        pourMat.color.copy(_c);
        capMat.color.copy(_c);
        streamMat.color.copy(_c);
        const drop = Math.max(0.1, ly - TOP - LID);
        su.uS.value.set(lx, ly - 0.02, 0);
        su.uV.value = (0.02 - lx) / Math.sqrt(drop / 4.5);
        su.uFall.value = Math.sqrt((ly - TOP - CUP.floor) / 4.5);
        su.uBottom.value = TOP + level;
        su.uHead.value = clamp((t - 0.3) / 0.45, 0, 1);
        su.uTail.value = clamp((t - DROP + 0.12) / 0.4, 0, 1);
        su.uW.value = 0.05 * size;
      }
      stream.visible = c.warm || (pour && t > 0.3 && t < DROP + 0.4);

      // que khuấy đưa lên xuống trong lúc trao đổi nhiệt
      cur.stir = easeTo(cur.stir, t > DROP + 0.3 && t < END - 0.3 && !m.bad ? 1 : 0, 3, c.dt);
      stir.position.y = CUP.floor + cur.stir * 0.15 * (1 - Math.cos(c.t * 3.4));

      // hạt nhiệt: nhiều khi còn chênh lệch lớn, tắt khi cân bằng
      const flow = m.bad || pour || t < hit ? 0 : clamp(Math.abs(now.body - now.water) / 70, 0, 1);
      cur.flow = easeTo(cur.flow, flow > 0.01 ? 0.15 + 0.85 * flow : 0, 5, c.dt);
      heat.u.uAmt.value = cur.flow;
      heat.u.uDir.value = hot ? 1 : -1;
      heat.u.uT.value = c.t;
      heat.u.uR.value.set(r * 1.05, 0.64);
      heat.position.set(0, Math.min(by + 0.8 * r, TOP + level - 0.3), 0);
      heat.visible = c.warm || cur.flow > 0.01;
      const wet = t > hit - 0.1 && t < hit + 1.3;
      steam.u.uAmt.value = easeTo(steam.u.uAmt.value, (wet && Math.max(p.t2, 0) > 70 ? 0.85 : 0) || (pour && t < DROP && p.t2 > 55 ? 0.5 : 0), 5, c.dt);
      steam.u.uT.value = c.t;
      steam.visible = c.warm || steam.u.uAmt.value > 0.01;
      steam.position.set(pour && t < 0.7 ? BEAKER.x + 0.2 : 0, TOP + (pour && t < 0.7 ? 3.3 : LID + 0.1), 0);

      thermo.set(now.water, c.dt);
      collar.position.y = go('hot', 0.55 + (2.7 * clamp(p.t2, 0, 200)) / 200, 18);
      tag.position.set(0.75, level, 0.42);

      // bộ thu số liệu: hai đường tiến lại gặp nhau
      grid.visible = !hide;
      const lo = Math.floor(Math.min(p.t1, p.t2, 20) / 10) * 10;
      const hi = Math.ceil(Math.max(p.t1, p.t2) / 10) * 10 + 10;
      const f = (key: 'water' | 'body') => (x: number) => (mixTemps(p, s, x * END)[key] - lo) / (hi - lo);
      draw(`${m.Teq}|${p.t1}|${p.t2}`, [f('water'), f('body')], clamp(t / END, 0, 1), !m.bad);

      // nhãn: số đang chạy là số tính ra
      const run = t > DROP && t < END - 0.05 ? CALC : '';
      const name = NAME[m.vat];
      const Name = name[0].toUpperCase() + name.slice(1);
      tWater(aside(k, 3.1), undefined, `Nước ${f1(p.m, 3)} kg: ${run}${f1(now.water)} °C`);
      tBody(aside(k, 2.68), undefined, `${pour ? 'Rót thêm' : Name} ${f1(p.m2, 3)} kg: ${run}${f1(now.body)} °C`);
      tHot(at(-2.5, collar.position.y - 0.1, -0.4), undefined, `${f1(p.t2)} °C`);
      tCup(m.vo ? aside(k, 2.32) : null, undefined, m.vo ? `Bình ${NAME[m.vo]} ${f1(p.mk, 3)} kg` : '');
      const [a, b] = hot ? [name, 'nước trong bình'] : ['nước trong bình', name];
      k.caption(
        m.bad
          ? `Nước sẽ ${m.bad === 'boil' ? 'sôi và hóa hơi' : 'đông thành đá'}\nMô hình này chưa xét`
          : p.t1 === p.t2
            ? 'Hai bên cùng nhiệt độ: không truyền nhiệt'
            : t < (pour ? 0.3 : hit)
              ? `${Name} ${hot ? 'nóng' : 'lạnh'} hơn nước trong bình`
              : pour && t < DROP
                ? 'Đang rót vào bình'
                : t < END - 0.5
                ? `Nhiệt truyền từ ${a} sang ${b}`
                : `Cân bằng nhiệt ở ${f1(m.Teq)} °C`,
      );
    };
  },
};

// ------------------------------------------------------------------ đun nước
const POT_LOOK: Record<string, string> = {al: '#DCE1E7', cu: '#DB8E64', fe: '#9AA1AA'};
const potR = (y: number) => POT.r[0] + POT.r[1] * y + POT.r[2] * y * y;
const potLevel = (m: number) => POT.floor + ((POT.h * (24 + 116 * Math.sqrt(clamp(m, 0, 5) / 5))) / 152) * Math.min(1, m / 0.1);
const potMass = (y: number) => 5 * clamp((((y - POT.floor) / POT.h) * 152 - 24) / 116, 0, 1) ** 2;
const mins = (x: number) => (x < 60 ? `${f1(x)} s` : `${f1(x / 60, 2)} phút`);
const BUB = 130;

/** màn hình số trên đế: chỉ vẽ lại khi chữ đổi */
function display(w: number, h: number) {
  const c = typeof document === 'undefined' ? null : document.createElement('canvas');
  const g = c?.getContext?.('2d') ?? null;
  if (c) c.width = 384, (c.height = 96);
  const tex = c ? new THREE.CanvasTexture(c) : null;
  if (tex) tex.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({map: tex, transparent: true, toneMapped: false}));
  let old = '';
  return {
    mesh,
    write: (x: string) => {
      if (x === old || !g || !tex) return;
      old = x;
      g.clearRect(0, 0, 384, 96);
      g.font = '700 74px ui-monospace, Consolas, monospace';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = '#7DF9C1';
      g.fillText(x, 192, 52);
      tex.needsUpdate = true;
    },
  };
}

const kettleScene: SceneDef = {
  floor: true,
  dist: 9.7,
  target: [0.4, 2.04, 0],
  orbit: () => [5, 8],
  autoFit: false,
  setup: (k) => {
    const live: {p: P} = {p: {}};
    const root = group(k);
    const base = new THREE.Group();
    base.position.set(-0.75, TOP, 0);
    const [elec, stove] = [new THREE.Group(), new THREE.Group()];
    const knob = new THREE.Group();
    knob.position.set(-0.62, 0.26, 1.064);
    const lcd = display(0.88, 0.22);
    lcd.mesh.position.set(0.32, 0.26, 1.073);
    base.add(elec, stove, knob, lcd.mesh);
    const pot = new THREE.Group();
    const lidG = new THREE.Group();
    lidG.position.y = POT.top + 0.02;
    const coil = new THREE.Group();
    const clip = new THREE.Group();
    const tag = new THREE.Group();
    tag.rotation.y = Math.PI + 0.35;
    pot.add(lidG, coil, tag);
    const logger = new THREE.Group();
    const grid = new THREE.Group();
    logger.position.copy(LOGGER);
    logger.rotation.y = -0.16;
    logger.add(grid);
    root.add(base, pot, logger);
    const thermo = thermometer(k);
    thermo.g.add(clip);
    let elem: THREE.MeshStandardMaterial | undefined;
    let lamp: THREE.MeshStandardMaterial | undefined;
    let shell: THREE.MeshStandardMaterial[] = [];
    withLib(k, (get) => {
      get('Bench', root);
      get('HeatBase', base);
      lamp = get('PowerLamp', base).mats.find((m) => m.name === 'lampOn');
      get('PowerKnob', knob);
      get('ElecTop', elec);
      get('StoveTop', stove);
      const body = get('Pot', pot);
      const lid = get('PotLid', lidG);
      shell = [...body.mats, ...lid.mats].filter((m) => m.name === 'potmetal');
      get('PotPane', pot).obj.traverse((o) => void (o.renderOrder = 5));
      elem = get('Element', coil).mats[0];
      get('ElementFeet', coil);
      get('Clip', clip);
      get('LevelTag', tag);
      get('Logger', logger);
      get('LoggerGrid', grid);
      thermo.dress(get);
    });
    // dây đầu đo từ bộ thu tới nắp ấm: dựng lại khi đổi ấm điện ↔ bếp (nắp cao thấp khác nhau)
    const cable = new THREE.Mesh(new THREE.BufferGeometry(), mat('#17181A', {roughness: 0.85}));
    cable.castShadow = true;
    root.add(cable);

    const water = pool(POT.floor + 0.005, [POT.r[0] - 0.006, POT.r[1], POT.r[2]], 0.7);
    pot.add(water.g);
    const bubMat = glassMaterial('#FFFFFF', 0.3);
    bubMat.side = THREE.FrontSide;
    const bub = Object.assign(new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), bubMat, BUB), {frustumCulled: false, renderOrder: 1});
    pot.add(bub);
    const phase = Float32Array.from({length: BUB}, (_, i) => (i * 0.618) % 1);
    const O = new THREE.Object3D();
    // lửa bếp: 22 ngọn vẽ một lần
    const flameU = {uT: water.u.uT, uP: {value: 0}};
    const flames = new THREE.InstancedMesh(
      new THREE.ConeGeometry(0.055, 1, 10, 6, true).translate(0, 0.5, 0),
      new THREE.ShaderMaterial({
        uniforms: flameU,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        vertexShader: `uniform float uT, uP; varying float vH;
void main() {
  float id = float(gl_InstanceID); vH = position.y;
  float len = uP * (0.86 + 0.14 * sin(uT * 19.0 + id * 2.7) + 0.08 * sin(uT * 31.0 + id));
  vec3 p = vec3(position.x * (1.15 - 0.3 * uP), position.y * len * 0.34, position.z);
  p.z += 0.34 * vH * vH * uP; p.x += 0.02 * vH * sin(uT * 13.0 + id * 1.9);
  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(p, 1.0);
}`,
        fragmentShader: `varying float vH;
void main() {
  vec3 c = mix(vec3(0.05, 0.22, 0.95), vec3(0.35, 0.72, 1.0), smoothstep(0.0, 0.5, vH));
  c = mix(c, vec3(1.0, 0.62, 0.28), smoothstep(0.72, 1.0, vH));
  gl_FragColor = vec4(c, 0.88 * (1.0 - smoothstep(0.55, 1.0, vH)));
  #include <colorspace_fragment>
}`,
      }),
      22,
    );
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2;
      O.position.set(0.44 * Math.sin(a), 0.585, 0.44 * Math.cos(a));
      O.rotation.set(0, a, 0);
      O.updateMatrix();
      flames.setMatrixAt(i, O.matrix);
    }
    O.rotation.set(0, 0, 0);
    flames.frustumCulled = false;
    flames.renderOrder = 1;
    stove.add(flames);
    const steam = puffs(220, '#FFFFFF', 0.27, {r: [0.02, 0.36], up: 1.35, alpha: 0.45, grow: true});
    root.add(steam);
    const loss = puffs(70, '#FF8A3C', 0.08, {r: [1.02, 1.5], spread: [1, 0.05, 1], tall: 1.3, up: 0.35, alpha: 0.8});
    root.add(loss);

    slide(k, knob, () => live.p.P, (v, dx, dy) => k.set('P', v + (dx + dy) * 1700));
    slide(k, tag, () => potLevel(live.p.m), (v, _dx, dy) => k.set('m', potMass(v + dy)));
    slide(k, clip, () => live.p.t0, (v, _dx, dy) => k.set('t0', v + (dy * 100) / THERMO_H));

    const tWater = k.label('', TAG.water, true, BIG);
    const tTime = k.label('', TAG.ink, true, BIG);
    const tGone = k.label('', TAG.ink, true, MID);
    const tStart = k.label('', TAG.body, true, MID);
    const draw = plot(logger, [INKS.water]);
    const tick = clock();
    const cur = {level: 1, power: 0.5, clip: 0.3, heat: 0, act: 0, boil: 0};
    let look = '';

    return ({p, t, s}) => {
      live.p = p;
      const c = tick();
      const go = (key: keyof typeof cur, target: number, rate: number) => (cur[key] = c.first ? target : easeTo(cur[key], target, rate, c.dt));
      const q = kettleOf(p, s);
      const now = kettleNow(p, t, s);
      const electric = s.loai !== 'bep';
      const on = t > 0 && now.tau < q.total;
      const boiling = now.T >= 99.9;
      const mass = p.m - now.gone;
      const wet = mass > 1e-6;
      const hide = veiled(k);
      const potY = electric ? 0.575 : 0.775;
      if (look !== `${s.loai}|${s.vo}|${shell.length}`) {
        look = `${s.loai}|${s.vo}|${shell.length}`;
        for (const m of shell) m.color.set(POT_LOOK[s.vo] ?? POT_LOOK.al);
        pot.position.set(-0.75, TOP + potY, 0);
        thermo.g.position.set(-0.35, TOP + potY + 2.065, 0);
        const y = TOP + potY + POT.top;
        cable.geometry.dispose();
        cable.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(1.55, 1.2, 0), V(1.15, 1.9, -0.5), V(0.5, y + 0.5, -0.55), V(-0.45, y + 0.6, -0.5), V(-0.62, y + 0.3, -0.45), V(-0.62, y + 0.05, -0.45)]), 48, 0.022, 8);
      }

      elec.visible = coil.visible = electric || c.warm;
      stove.visible = !electric || c.warm;

      // núm, màn hình, đèn báo, dây đốt
      const pw = go('power', clamp(p.P, 0, 3000) / 3000, 16);
      knob.rotation.z = (Math.PI * (135 - 270 * pw)) / 180;
      const watt = `${sig4(p.P)} W`;
      lcd.write(k.say?.(watt) ?? watt);
      if (lamp) lamp.emissive.set('#FF2A10'), (lamp.emissiveIntensity = on ? 1.6 : 0), lamp.color.set(on ? '#FF4A2B' : '#5B3A34');
      const heat = go('heat', on ? 0.25 + 0.75 * pw : 0, 3);
      if (elem) {
        elem.emissive.setRGB(1, 0.05 + 0.2 * heat * heat, 0.01);
        elem.emissiveIntensity = 2.6 * heat * heat;
      }
      flameU.uP.value = heat;
      flames.visible = c.warm || heat > 0.02;

      // nước, bọt khí
      const level = go('level', potLevel(mass), 14);
      water.g.visible = wet;
      water.u.uLevel.value = level;
      water.u.uT.value = c.t;
      const boil = go('boil', boiling && on ? 0.55 + 0.45 * pw : 0, 2.5);
      water.u.uBoil.value = boil;
      waterTone(_c, now.T);
      water.color(_c);
      const act = go('act', !on || !wet || now.T < 45 ? 0 : boiling ? 1 : (now.T - 40) / 90, 3);
      const n = Math.round(act * BUB);
      const y0 = electric ? 0.215 : POT.floor + 0.03;
      const reach = Math.max(0.05, level - y0);
      const high = boil > 0.05 ? 1 : clamp((now.T - 55) / 50, 0, 0.85); // chưa sôi: bọt lên nửa chừng gặp nước nguội thì tan
      const big = 0.45 + 0.55 * clamp(boil * 1.6, 0, 1);
      for (let i = 0; i < n; i++) {
        const stuck = i % 3 === 0 && boil < 0.3; // bọt nhỏ bám đáy, chỉ lớn dần
        phase[i] = (phase[i] + c.dt * (0.3 + 0.75 * boil + 0.25 * ((i * 0.37) % 1))) % 1;
        const f = phase[i];
        const a = i * 2.39996;
        const y = stuck ? y0 : y0 + reach * high * f;
        const rr = Math.min(potR(y) - 0.09, 0.2 + 0.58 * Math.sqrt((i * 0.754) % 1));
        O.position.set(rr * Math.cos(a) + 0.03 * Math.sin(c.t * 5 + i), y, rr * Math.sin(a) + 0.03 * Math.cos(c.t * 4 + i * 2));
        const size = (0.034 + 0.042 * ((i * 0.53) % 1)) * big * (stuck ? 0.5 + 0.5 * f : 0.55 + f) * Math.min(1, 9 * f + 0.1) * (boil > 0.05 ? 1 : 1 - f ** 4);
        O.scale.set(size, size * 0.86, size);
        O.updateMatrix();
        bub.setMatrixAt(i, O.matrix);
      }
      if (!n) bub.setMatrixAt(0, O.matrix.makeScale(0, 0, 0));
      bub.count = Math.max(1, n);
      bub.instanceMatrix.needsUpdate = true;

      // hơi ở vòi, nhiệt thoát ra quanh ấm khi hiệu suất dưới 100 %
      steam.u.uAmt.value = easeTo(steam.u.uAmt.value, !wet ? 0 : boiling && on ? 1 : now.T > 70 ? 0.18 + (now.T - 70) / 120 : 0, 2.5, c.dt);
      steam.u.uT.value = c.t * (1 + 0.6 * boil);
      steam.position.set(-0.75 - 1.46, TOP + potY + 1.78, 0);
      steam.visible = c.warm || steam.u.uAmt.value > 0.01;
      loss.u.uAmt.value = easeTo(loss.u.uAmt.value, on ? (100 - p.H) / 75 : 0, 3, c.dt);
      loss.u.uT.value = c.t;
      loss.position.set(-0.75, TOP + potY + 0.8, 0);
      loss.visible = c.warm || loss.u.uAmt.value > 0.01;

      thermo.set(now.T, c.dt);
      clip.position.y = THERMO_H * go('clip', clamp(p.t0, 0, 100) / 100, 18);
      const tr = potR(level) * 0.99;
      tag.position.set(-tr * Math.sin(0.95), level, tr * Math.cos(0.95) + 0.06);

      grid.visible = !hide;
      const lo = Math.floor(Math.min(p.t0, q.td) / 10) * 10;
      const hi = Math.ceil(Math.max(p.t0, q.td) / 10) * 10 + 10;
      draw(`${q.total}|${q.heat}|${p.t0}|${q.td}`, [(x) => (kettleNow(p, x * END, s).T - lo) / (hi - lo)], clamp(t / END, 0, 1), true);

      const run = t > 0 && t < END - 0.05 && !boiling ? CALC : '';
      tWater(aside(k, 3.1), undefined, `Nước ${f1(p.m, 3)} kg: ${run}${f1(now.T)} °C`);
      tTime(aside(k, 2.68), undefined, `Đã đun ${now.tau > 0 && now.tau < q.heat ? CALC : ''}${mins(now.tau)}`);
      tGone(now.gone > 0 ? aside(k, 2.32) : null, undefined, `Hóa hơi ${CALC}${f1(now.gone * 1000)} g`);
      tStart(at(-1.3, thermo.g.position.y + clip.position.y - 0.1, 0), undefined, `Đầu: ${f1(p.t0)} °C`);
      k.caption(
        p.t0 >= q.td
          ? 'Nước đã ở nhiệt độ cần đạt'
          : !wet
            ? 'Ấm đã cạn'
            : t <= 0
              ? 'Chưa bật'
              : now.gone > 0
                ? 'Nước sôi, đang hóa hơi\nNhiệt độ đứng yên'
                : now.T >= q.td
                  ? boiling ? 'Nước đã sôi' : 'Nước đã tới nhiệt độ cần đạt'
                  : `Đang đun: nước nóng dần${p.H < 100 ? `\nHiệu suất ${f1(p.H)} %: có nhiệt thất thoát` : ''}`,
      );
    };
  },
};

export const BLENDER5_SCENES: Record<string, SceneDef> = {PHYS_HEAT_MIX: mixScene, PHYS_KETTLE: kettleScene};
