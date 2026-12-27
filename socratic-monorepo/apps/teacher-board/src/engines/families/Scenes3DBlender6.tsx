import * as THREE from 'three';
import {SOLUTES, solidOf, solve} from '../../utils/presets/hoaScene3';
import {CHEM_COLOR, mixHex} from '../../utils/presets/hoaApparatus';
import {f1, shadeHex, sig4} from '../../utils/presets/sceneKit';
import {doubleHet, linkGametes} from '../../utils/drawn/sceneLink';
import {gametes3} from '../../utils/drawn/sceneLink3';
import {CALC} from '../../utils/problem/veil';
import type {P, S} from '../../utils/presets/types';
import {glassMaterial, glassify, labelBottle, loadModel, partOf, type Skin} from './labParts';
import {setLine, type Kit, type SceneDef} from './Stage3D';
import {V, group} from './Scenes3DMore';
import {alongAxisPlane, clamp, grip} from './dragKit';
import {softDot} from './chemFx3D';

/**
 * Pha dung dịch và trao đổi chéo nhiễm sắc thể (`board_parts6.py` → `board-parts6.glb`). Công thức, mốc thời gian lấy từ bản 2D (hoaScene3, sceneLink, sceneLink3).
 * Chất lỏng: một lưới kín theo lòng dụng cụ, shader cắt ở mặt thoáng nên mực nước đổi không phải dựng lại lưới. Chromatid: một lưới thẳng, shader uốn theo đường đi.
 */
const LIB = '/models/board-parts6.glb';
const now = () => (typeof performance !== 'undefined' ? performance.now() : 0);
const c01 = (v: number) => clamp(v, 0, 1);
const stage = (t: number, a: number, b: number) => c01((t - a) / (b - a));
const soft = (t: number, a: number, b: number) => THREE.MathUtils.smoothstep(t, a, b);
const lerp = THREE.MathUtils.lerp;
/** số giả ngẫu nhiên cố định theo chỉ số */
const rnd = (i: number) => {
  const a = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return a - Math.floor(a);
};
function withLibs(k: Kit, urls: string[], fn: (get: (name: string) => Skin) => void): void {
  Promise.all(urls.map(loadModel))
    .then((libs) => fn((n) => libs.map((l) => partOf(l, n)).find(Boolean) ?? {obj: new THREE.Group(), mats: []}))
    .catch(() => (k.fail ? k.fail() : k.caption('Không tải được mô hình 3D — chuyển sang bản 2D')));
}
/** tay nắm nhỏ gọn nhưng vùng chạm rộng cho đầu bút và ngón tay */
function handle(r: number): THREE.Mesh {
  const g = grip('#FF8A4C', r);
  const touch = new THREE.Mesh(new THREE.SphereGeometry(r * 2.6, 10, 8), new THREE.MeshBasicMaterial({visible: false}));
  touch.userData.noFit = true;
  g.add(touch);
  return g;
}
const _o = new THREE.Object3D();
/** bầy vật nhỏ vẽ một lần */
function many(geo: THREE.BufferGeometry, mat: THREE.Material, n: number) {
  const m = new THREE.InstancedMesh(geo, mat, n);
  m.frustumCulled = false;
  m.userData.noFit = true;
  m.count = 0;
  return Object.assign(m, {
    put: (x: number, y: number, z: number, s: number, spin = 0) => {
      if (m.count >= n) return;
      _o.position.set(x, y, z);
      _o.rotation.set(spin, spin * 1.7, 0);
      _o.scale.setScalar(s);
      _o.updateMatrix();
      m.setMatrixAt(m.count++, _o.matrix);
    },
  });
}

// ================================================================== chất lỏng
type Prof = [number, number][];
/** lòng dụng cụ, từ biên dạng BEAKER / FLASK trong board_parts6.py lùi vào bề dày thành */
const CUP_IN: Prof = [[0, 0.034], [0.38, 0.034], [0.445, 0.034], [0.486, 0.04], [0.506, 0.058], [0.516, 0.09], [0.516, 0.79], [0.528, 0.815]];
const FLASK_IN: Prof = [[0, 0.032], [0.255, 0.024], [0.326, 0.022], [0.37, 0.036], [0.42, 0.085], [0.446, 0.165], [0.453, 0.25], [0.44, 0.345], [0.405, 0.44], [0.346, 0.527], [0.272, 0.606], [0.193, 0.682], [0.132, 0.755], [0.096, 0.835], [0.081, 0.93], [0.079, 1.05], [0.079, 1.78]];
const PIP_IN: Prof = [[0, 0.004], [0.006, 0.02], [0.023, 0.16], [0.025, 0.5], [0.034, 0.535], [0.055, 0.57], [0.083, 0.61], [0.104, 0.66], [0.112, 0.72], [0.112, 0.78], [0.104, 0.84], [0.083, 0.89], [0.055, 0.93], [0.034, 0.965], [0.025, 1.0], [0.025, 1.2]];
const MARK_Y = 1.5;
/** thể tích tích lũy theo độ cao; `at(v)` trả độ cao ứng với thể tích v */
function tank(prof: Prof) {
  const N = 240;
  const [y0, y1] = [Math.min(...prof.map((q) => q[1])), prof[prof.length - 1][1]];
  const rAt = (y: number) => {
    for (let i = 1; i < prof.length; i++) if (prof[i][1] >= y && prof[i][1] > prof[i - 1][1]) return lerp(prof[i - 1][0], prof[i][0], c01((y - prof[i - 1][1]) / (prof[i][1] - prof[i - 1][1])));
    return prof[prof.length - 1][0];
  };
  const acc = [0];
  for (let i = 1; i <= N; i++) acc.push(acc[i - 1] + Math.PI * rAt(y0 + ((i - 0.5) / N) * (y1 - y0)) ** 2 * ((y1 - y0) / N));
  const at = (v: number) => {
    let [a, b] = [0, N];
    while (b - a > 1) {
      const m = (a + b) >> 1;
      if (acc[m] <= v) a = m;
      else b = m;
    }
    return y0 + ((a + c01((v - acc[a]) / (acc[b] - acc[a] || 1))) / N) * (y1 - y0);
  };
  const upTo = (y: number) => acc[Math.round(clamp((y - y0) / (y1 - y0), 0, 1) * N)];
  return {at, rAt, upTo, full: acc[N], y0};
}
export const CUP = tank(CUP_IN);
export const FLASK = tank(FLASK_IN);
const PIP = tank(PIP_IN);
/** thể tích lòng bình tới vạch (đơn vị cảnh) */
const FLASK_V = FLASK.upTo(MARK_Y);

/** điểm rải đều trong lòng cốc: cốc nghiêng thì mặt thoáng là phân vị theo phương đứng, đúng thể tích ở mọi góc */
const CLOUD = Array.from({length: 700}, (_, i) => {
  const y = CUP.at(((i + 0.5) / 700) * CUP.full);
  const r = CUP.rAt(y) * Math.sqrt(rnd(i));
  return [r * Math.cos(rnd(i + 900) * 6.2832), y];
});
const _h = new Float32Array(CLOUD.length);
/** độ cao mặt thoáng so với gốc cốc khi nghiêng góc a về phía mỏ, chứa phần `f` thể tích */
export function tilted(f: number, a: number): number {
  const [s, c] = [Math.sin(a), Math.cos(a)];
  CLOUD.forEach(([x, y], i) => (_h[i] = y * c - x * s));
  _h.sort();
  return _h[Math.min(_h.length - 1, Math.floor(f * _h.length))];
}
export const LIP = [0.64, 0.83];
/** góc nghiêng để mặt thoáng vừa chạm mỏ rót, theo phần thể tích còn lại */
const POUR = Array.from({length: 26}, (_, i) => {
  let [a, b] = [0.2, 1.9];
  for (let j = 0; j < 14; j++) {
    const m = (a + b) / 2;
    if (tilted(i / 25, m) < LIP[1] * Math.cos(m) - LIP[0] * Math.sin(m)) a = m;
    else b = m;
  }
  return a;
});
export const pourAngle = (f: number) => {
  const x = c01(f) * 25;
  const i = Math.min(24, Math.floor(x));
  return lerp(POUR[i], POUR[i + 1], x - i);
};

const NOISE = `
float h3(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float n3(vec3 p){ vec3 i = floor(p); vec3 f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }`;
/** khối chất lỏng trong một dụng cụ: `level` là độ cao mặt thoáng (thế giới), `blend` 0–1 là phần chất tan đã tỏa ra */
function fluid(prof: Prof, seg = 48) {
  const top = prof[prof.length - 1];
  const geo = new THREE.LatheGeometry([...prof, [0, top[1]] as [number, number]].map(([r, y]) => new THREE.Vector2(r, y)), seg);
  const u = {uLevel: {value: -9}, uFoot: {value: 0}, uBlend: {value: 0}, uTime: {value: 0}, uSpin: {value: 0}, uAxis: {value: new THREE.Vector2()}, uWater: {value: new THREE.Color()}, uDeep: {value: new THREE.Color()}, uAlpha: {value: new THREE.Vector2(0.3, 0.8)}};
  const mat = new THREE.MeshStandardMaterial({roughness: 0.07, metalness: 0, transparent: true, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 0.9});
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <project_vertex>', '#include <project_vertex>\nvW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vW; uniform float uLevel, uFoot, uBlend, uTime, uSpin; uniform vec2 uAxis, uAlpha; uniform vec3 uWater, uDeep;${NOISE}`)
      // mặt sau nhìn từ trên xuống chính là mặt thoáng: tính lại chỗ tia nhìn cắt mặt phẳng nước
      .replace('#include <color_fragment>', `
        if (vW.y > uLevel) discard;
        bool lid = !gl_FrontFacing && cameraPosition.y > uLevel;
        vec3 q = lid ? cameraPosition + (vW - cameraPosition) * ((cameraPosition.y - uLevel) / max(1e-4, cameraPosition.y - vW.y)) : vW;
        float hh = clamp((q.y - uFoot) / max(0.05, uLevel - uFoot), 0.0, 1.0);
        vec2 r2 = q.xz - uAxis; float a = uSpin + hh * 1.6; r2 = mat2(cos(a), -sin(a), sin(a), cos(a)) * r2;
        float wisp = n3(vec3(r2.x * 7.0, q.y * 2.6 - uTime * 0.35, r2.y * 7.0)) * 0.65 + n3(vec3(r2.x * 17.0, q.y * 6.0 - uTime * 0.6, r2.y * 17.0)) * 0.35;
        float loose = 4.0 * uBlend * (1.0 - uBlend);
        float conc = clamp(uBlend + loose * ((wisp - 0.5) * 2.1 + (0.45 - hh) * 0.75), 0.0, 1.0);
        diffuseColor.rgb = mix(uWater, uDeep, conc);
        diffuseColor.a = mix(uAlpha.x, uAlpha.y, conc);
        if (lid) { diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0), 0.16); diffuseColor.a = min(1.0, diffuseColor.a + 0.12); }`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif (lid) normal = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);')
      // mép khum bám thành: một dải sáng mảnh sát mặt thoáng; giữa cốc dày nên đậm hơn hai bên
      .replace('#include <opaque_fragment>', `
        float rimD = uLevel - vW.y;
        if (!lid) { diffuseColor.a *= mix(0.74, 1.0, pow(abs(dot(normalize(vViewPosition), normal)), 0.6));
          outgoingLight = mix(outgoingLight, vec3(1.0), 0.3 * (1.0 - smoothstep(0.003, 0.016, rimD))); }
        #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => 'mix-fluid';
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 1;
  return {mesh, u};
}
/** dòng chảy từ a rơi xuống b: ống mảnh uốn bằng shader; r = 0 thì tắt (vẫn được dịch shader từ đầu, lúc rót không khựng) */
function jet() {
  const u = {uA: {value: V()}, uB: {value: V()}, uR: {value: 0}, uTime: {value: 0}};
  const mat = new THREE.MeshStandardMaterial({roughness: 0.08, transparent: true, opacity: 0.86});
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uA, uB; uniform float uR, uTime;').replace('#include <begin_vertex>', `
      float k = 0.5 - position.y;
      float rr = uR * (1.0 - 0.45 * k) * (1.0 + 0.16 * sin(k * 26.0 - uTime * 21.0));
      vec3 transformed = vec3(mix(uA.xz, uB.xz, sqrt(max(k, 0.0))), mix(uA.y, uB.y, k)).xzy + vec3(position.x, 0.0, position.z) * rr;`);
  };
  mat.customProgramCacheKey = () => 'mix-jet';
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 12, 24, true), mat);
  mesh.frustumCulled = false;
  mesh.userData.noFit = true;
  mesh.renderOrder = 2;
  return {mesh, mat, u};
}

// ================================================================== pha dung dịch
const DIS = ['tan', 'dm'];
const kCm = (c: number) => Math.sqrt(c01(c / 2));
const kPt = (c: number) => Math.sqrt(c01(c / 30));
/** cùng số mol thì cùng số hạt, như bản 2D */
const dotCount = (n: number) => Math.round(clamp(60 * (n / (n + 0.4)), n > 0 ? 0.07 : 0, 1) * 60);
/** `T` = góc mặt vát của cân trong board_parts6.py */
const FACE_T = Math.atan2(0.28, 0.3);
/** nửa bề ngang, chiều cao cảnh của từng cách làm: khung vô hình cho máy quay tự lùi vừa đủ, tâm nhìn theo chiều cao */
const ROOM: Record<string, [number, number]> = {tan: [2.35, 1.7], dm: [2.75, 2.75], loang: [2.6, 3.2], tron: [2.6, 1.95]};
const UPV = V(0, 1, 0);
const UPX = V(1, 0, 0);

const mixScene: SceneDef = {
  floor: true,
  noGrid: true,
  dist: 5.7,
  target: [0, 0.72, 0],
  orbit: () => [0, 14],
  setup: (k) => {
    const say = k.say ?? ((x: string) => x);
    const holder = () => group(k);
    const box = new THREE.Mesh(new THREE.BoxGeometry(2, 1, 0.1).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({colorWrite: false, depthWrite: false}));
    k.scene.add(box);
    const table = holder();
    const balance = holder();
    const boat = holder();
    const bottle = holder();
    const wash = holder();
    const flask = holder();
    const plug = holder();
    const pip = holder();
    const rod = holder();
    const cups = [holder(), holder(), holder()];
    const cupFluid = cups.map((g) => {
      const f = fluid(CUP_IN);
      g.add(f.mesh);
      return f;
    });
    const flaskFluid = fluid(FLASK_IN);
    flask.add(flaskFluid.mesh);
    const pipFluid = fluid(PIP_IN, 24);
    pip.add(pipFluid.mesh);
    const jets = [jet(), jet()];
    k.scene.add(jets[0].mesh, jets[1].mesh);

    // màn hình cân: chữ đi qua phần che đáp số rồi mới vẽ
    const cv = typeof document !== 'undefined' ? document.createElement('canvas') : null;
    const ctx = cv?.getContext?.('2d') ?? null;
    if (cv) [cv.width, cv.height] = [512, 136];
    const tex = cv && ctx ? new THREE.CanvasTexture(cv) : null;
    if (tex) tex.colorSpace = THREE.SRGBColorSpace;
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.74, 0.196), new THREE.MeshBasicMaterial(tex ? {map: tex, toneMapped: false} : {color: '#10281C'}));
    screen.rotation.x = FACE_T - Math.PI / 2;
    screen.position.set(-0.18, 0.2 + 0.016 * Math.cos(FACE_T), 0.51 + 0.016 * Math.sin(FACE_T));
    balance.add(screen);
    let shownRead = '';
    const read = (text: string) => {
      if (text === shownRead || !ctx || !tex) return;
      shownRead = text;
      const bg = ctx.createLinearGradient(0, 0, 0, 136);
      bg.addColorStop(0, '#0B1D14');
      bg.addColorStop(1, '#1F3F2D');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 512, 136);
      ctx.fillStyle = '#A9FFC4';
      ctx.font = '700 104px ui-monospace, Consolas, monospace';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, 488, 74);
      tex.needsUpdate = true;
    };

    let grains: ReturnType<typeof many> | null = null;
    const boatPile = new THREE.Group();
    const cupPile = new THREE.Group();
    boat.add(boatPile);
    k.scene.add(cupPile);
    const solids: THREE.MeshStandardMaterial[] = [];
    const wetSolid: THREE.MeshStandardMaterial[] = [];
    const dotMat = new THREE.MeshStandardMaterial({roughness: 0.35, transparent: true});
    const dots = many(new THREE.IcosahedronGeometry(1, 1), dotMat, 130);
    dots.renderOrder = 2;
    k.scene.add(dots);
    const smallCup = new THREE.Group();
    const smallFluid = fluid(CUP_IN, 28);
    smallCup.add(smallFluid.mesh);
    boat.add(smallCup);
    let bottleSkin: Skin | null = null;
    let bottleLabel = '';
    const boatTray = new THREE.Group();
    boat.add(boatTray);

    withLibs(k, [LIB, '/models/chem-parts.glb'], (get) => {
      const add = (name: string, to: THREE.Object3D) => {
        const sk = get(name);
        glassify(sk.obj);
        sk.obj.traverse((c) => {
          const m = (c as THREE.Mesh).material as THREE.MeshPhysicalMaterial | undefined;
          if (!m?.transparent) return;
          c.renderOrder = 3;
          // nền kem sáng: thủy tinh ngả xanh xám để mép cốc rõ nét
          if (m.isMeshPhysicalMaterial) m.color.set('#8DB1C9');
          m.opacity = Math.min(m.opacity, name === 'Wash' ? 1 : 0.035); // thành cốc nhiều lớp, đục hơn thì dung dịch bạc màu
        });
        to.add(sk.obj);
        return sk;
      };
      add('Slab', table).obj.traverse((c) => {
        c.castShadow = false;
        c.userData.noFit = true;
      });
      table.scale.set(2.4, 1, 1.35);
      table.position.y = -0.004; // mặt sàn hứng bóng nằm ở y = 0
      add('Balance', balance);
      add('Scoop', balance).obj.position.set(0.35, 0.05, 0.98);
      add('Boat', boatTray);
      cups.forEach((g) => add('Cup', g).obj.traverse((c) => (c.castShadow = false)));
      add('Cup', smallCup);
      add('Rod', rod);
      add('Flask', flask).obj.traverse((c) => (c.castShadow = false)); // thủy tinh không đổ bóng, vòng vạch mà đổ thì thành khoanh lạ trên bàn
      add('FlaskPlug', plug);
      add('Pipette', pip);
      add('Wash', wash);
      solids.push(...add('Pile', boatPile).mats);
      wetSolid.push(...add('Pile', cupPile).mats);
      wetSolid.forEach((m) => (m.transparent = true));
      cupPile.traverse((c) => (c.renderOrder = 2));
      let src: THREE.Mesh | null = null;
      get('Crystal').obj.traverse((c) => (src ??= (c as THREE.Mesh).isMesh ? (c as THREE.Mesh) : null));
      if (src) {
        grains = many((src as THREE.Mesh).geometry, (src as THREE.Mesh).material as THREE.Material, 44);
        solids.push((src as THREE.Mesh).material as THREE.MeshStandardMaterial);
        k.scene.add(grains);
      }
      bottleSkin = add('Bottle', bottle);
      bottleSkin.obj.scale.setScalar(2.5);
      bottleLabel = '';
    });

    // ---- tay nắm: kéo dọc, giá trị nhân theo quãng kéo nên số nhỏ vẫn chỉnh mịn
    const cur: {p: P; s: S} = {p: {}, s: {}};
    const knob = (key: () => string) => {
      const g = handle(0.058);
      k.scene.add(g);
      const plane = new THREE.Plane();
      const st = {y: NaN, v: 0};
      k.drag(g, {
        plane,
        onStart: () => {
          st.y = NaN;
          st.v = cur.p[key()] ?? 0;
        },
        onMove: (pt) => {
          if (Number.isNaN(st.y)) st.y = pt.y;
          k.set(key(), Math.max(st.v, 0.5) * Math.exp((pt.y - st.y) * 1.7));
        },
      });
      return Object.assign(g, {face: () => alongAxisPlane(plane, k.camera, UPV, g.position)});
    };
    const pt = () => cur.s.mode?.endsWith('Pt');
    const kA = knob(() => (DIS.includes(cur.s.mode) ? 'm' : pt() ? 'm1' : 'v1'));
    const kB = knob(() => ({tan: 'w', dm: 'V', loang: 'v2', loangPt: 'm2', tron: 'vb', tronPt: 'mb'})[cur.s.mode] ?? 'w');

    // nhãn nằm dưới dụng cụ (trên mặt bàn), riêng vạch bình có nhãn sang bên
    const tagA = k.label('', undefined, false, undefined, 0);
    const tagB = k.label('', undefined, false, undefined, 0);
    const tagV = k.label('', undefined, false, undefined, 0.5);
    const tagC = k.label('', '#C4261A', false, undefined, 0);

    // ---- trạng thái dùng lại mỗi khung
    const ps: P = {};
    let last = now();
    let mode = '';
    let spin = 0;
    const lip = [V(), V()];
    const tmp = V();
    const colW = new THREE.Color(CHEM_COLOR.water);
    const cup = (i: number, x: number, y: number, z: number, s: number, dir: 1 | -1, vol: number, tilt = 0) => {
      const g = cups[i];
      g.visible = true;
      g.position.set(x, y, z);
      g.scale.setScalar(s);
      g.rotation.set(0, dir > 0 ? 0 : Math.PI, 0);
      if (tilt) g.rotation.z = -tilt; // thứ tự XYZ: nghiêng trước rồi mới quay mặt
      const f = clamp(vol / (CUP.full * s ** 3), 0, 0.96);
      const local = tilt ? tilted(f, tilt) : CUP.at(f * CUP.full);
      const u = cupFluid[i].u;
      u.uLevel.value = f > 0.002 ? y + local * s : -9;
      u.uFoot.value = y;
      u.uAxis.value.set(x, z);
      return u.uLevel.value;
    };
    const paint = (f: ReturnType<typeof fluid>, deep: string, blend: number, strong: number, tinted: boolean, t: number) => {
      f.u.uWater.value.copy(colW);
      // ánh sáng đi qua cả khối nước nên màu nhìn thấy sẫm hơn màu bề mặt
      f.u.uDeep.value.set(deep).multiplyScalar(tinted ? 0.5 : 0.95);
      f.u.uBlend.value = blend;
      f.u.uTime.value = t;
      f.u.uSpin.value = spin;
      f.u.uAlpha.value.set(0.34, tinted ? 0.62 + 0.32 * strong : 0.42);
    };
    /** `n` hạt chất tan rải đều trong phần chất lỏng của một dụng cụ */
    const scatter = (g: THREE.Object3D, tk: ReturnType<typeof tank>, vol: number, level: number, n: number, seed: number, t: number) => {
      const s = g.scale.x;
      for (let i = 0; i < n; i++) {
        const j = seed + i * 3;
        const y = tk.at(c01(rnd(j) * 0.94 + 0.03 + 0.012 * Math.sin(t * 1.3 + i)) * Math.min(vol / s ** 3, tk.full));
        const r = Math.max(0, tk.rAt(y) - 0.045) * Math.sqrt(rnd(j + 1));
        const a = rnd(j + 2) * 6.2832 + spin * 0.6 + 0.12 * Math.sin(t * 1.1 + i * 2);
        tmp.set(r * Math.cos(a), y, r * Math.sin(a)).applyMatrix4(g.matrixWorld);
        if (tmp.y < level - 0.015) dots.put(tmp.x, tmp.y, tmp.z, 0.0145);
      }
    };
    const flow = (i: number, a: THREE.Vector3 | null, x = 0, y = 0, z = 0, r = 0, color = '', t = 0) => {
      const j = jets[i];
      j.u.uR.value = a ? r : 0;
      if (!a) return;
      j.u.uA.value.copy(a);
      j.u.uB.value.set(x, y, z);
      j.u.uTime.value = t;
      j.mat.color.set(color);
    };
    const lipOf = (i: number, out: THREE.Vector3) => {
      cups[i].updateMatrixWorld();
      return out.set(LIP[0], LIP[1], 0).applyMatrix4(cups[i].matrixWorld);
    };

    /** nút mài: mở ra đặt úp cạnh bình trong lúc rót, hút; xong thì đậy lại */
    const cork = (fx: number, kf: number, on: number) => {
      plug.scale.setScalar(kf);
      plug.position.set(fx + 0.62 * (1 - on), lerp(0.16 * kf, 1.86 * kf, on) + 0.35 * Math.sin(Math.PI * on), 0.62 * (1 - on));
      plug.rotation.z = Math.PI * (1 - on);
    };

    return ({p, t, s}) => {
      cur.p = p;
      cur.s = s;
      const tn = now();
      const dt = Math.min(0.1, (tn - last) / 1000);
      last = tn;
      const fresh = mode !== s.mode;
      mode = s.mode;
      const ez = fresh ? 1 : 1 - Math.exp(-dt * 11);
      if (fresh) {
        const [w, h] = ROOM[mode.replace('Pt', '')] ?? ROOM.tan;
        box.scale.set(w, h, 1);
        const y = h * (h > 2.5 ? 0.41 : 0.44);
        k.camera.position.y += y - k.controls.target.y;
        k.controls.target.y = y;
      }
      for (const key in p) ps[key] = ps[key] === undefined ? p[key] : ps[key] + (p[key] - ps[key]) * ez;
      const q = SOLUTES[s.chat] ?? SOLUTES.X;
      const r = solve(ps, s);
      const exact = solve(p, s);
      const deepOf = (v: number) => (q.color ? mixHex(CHEM_COLOR.water, q.color, v <= 0 ? 0 : 0.16 + 0.84 * c01(v)) : mixHex(CHEM_COLOR.water, '#BFD8EE', c01(v)));
      const tinted = !!q.color;
      dotMat.color.set(q.color ? shadeHex(q.color, -0.3) : '#3F6FB0');
      const dis = DIS.includes(mode);
      const dm = mode === 'dm';
      const mixing = mode.startsWith('tron');
      const weigh = pt();
      const unit = weigh ? 'g' : 'mL';
      const cu = weigh ? '%' : 'M';

      if (bottleSkin && bottleLabel !== q.f && typeof document !== 'undefined') {
        // labelBottle thêm một mảnh nhãn: gỡ mảnh cũ trước khi dán chữ mới
        const old = bottleSkin.obj.getObjectByName('note') as THREE.Mesh | undefined;
        if (old) {
          old.removeFromParent();
          old.geometry.dispose();
          (old.material as THREE.MeshStandardMaterial).map?.dispose();
          (old.material as THREE.Material).dispose();
        }
        bottleLabel = q.f;
        labelBottle(bottleSkin, q.f, q.M ? q.name : '', q.color ?? '#2459C9');
        bottleSkin.obj.children[bottleSkin.obj.children.length - 1].name = 'note';
      }
      bottleSkin?.mats.forEach((m) => m.name === 'liquid' && m.color.set(q.liquid ? deepOf(1) : solidOf(q, s)));
      balance.visible = boat.visible = dis;
      cupPile.visible = false;
      flask.visible = dm || mode.startsWith('loang');
      plug.visible = flask.visible;
      wash.visible = !mixing;
      pip.visible = mode.startsWith('loang');
      rod.visible = dis;
      cups[1].visible = cups[2].visible = false;
      dots.count = 0;
      if (grains) grains.count = 0;
      flow(0, null);
      flow(1, null);
      tagA(null);
      tagB(null);
      tagC(null);
      tagV(null);
      const stir = dis ? stage(t, 1.5, 1.9) * (1 - stage(t, 4.6, 5.2)) : 0;
      spin += dt * (stir * 5.5 + 0.12);

      if (dis) {
        // ================ hòa tan / định mức
        const pour = stage(t, 0.4, 2);
        const melt = stage(t, 1.2, 5);
        const move = dm ? stage(t, 5, 6.4) : 0;
        const topUp = dm ? stage(t, 6.4, 7.8) : 0;
        const strong = dm ? (r.cm !== null ? kCm(r.cm) : kPt((100 * (r.mct ?? ps.m)) / ps.V)) : kPt(r.cp ?? 0);
        const count = dotCount(r.n ?? ps.m / 100);
        const [bx, cx, fx] = dm ? [-2.2, -0.3, 1.25] : [-1.6, 0.5, 0];
        balance.position.set(bx, 0, 0.12);
        read(say(`${sig4(p.m)} g`));
        const kf = dm ? 0.8 + 0.3 * Math.cbrt(c01(ps.V / 2000)) : 1;
        // định mức: cốc chứa 55% lượng dung dịch cuối, phần còn lại là nước thêm tới vạch
        const part = 0.55 * FLASK_V * kf ** 3;
        const vol = dm ? part : 0.85 * CUP.full * 1.12 ** 3 * (ps.w / 1000);
        const cs = dm ? Math.cbrt(part / (0.5 * CUP.full)) : Math.max(0.5, 1.12 * (ps.w / 1000) ** (1 / 6));
        const lift = dm ? soft(t, 4.75, 5.15) - soft(t, 6.4, 6.9) : 0;
        const mouth = 1.86 * kf;
        const left = vol * (1 - move * 0.985);
        const ang = lift * pourAngle(left / (CUP.full * cs ** 3));
        // đặt cốc sao cho mỏ rót nằm ngay trên miệng bình
        const lx = (LIP[0] * Math.cos(ang) + LIP[1] * Math.sin(ang)) * cs;
        const ly = (LIP[1] * Math.cos(ang) - LIP[0] * Math.sin(ang)) * cs;
        const level = cup(0, lerp(cx, fx - 0.07 - lx, lift), lerp(0, mouth + 0.1 - ly, lift) + 0.25 * Math.sin(Math.PI * lift), 0, cs, 1, left, ang);
        paint(cupFluid[0], deepOf(strong), melt, strong, tinted, t);
        scatter(cups[0], CUP, left, level, Math.round(count * melt * (1 - move)), 11, t);

        // thuyền cân (chất rắn) hoặc cốc nhỏ (chất lỏng) nhấc sang miệng cốc rồi trở về
        const go = soft(t, 0.02, 0.42) - soft(t, 2.05, 2.6);
        const rim = 0.85 * cs;
        boat.position.set(lerp(bx, cx - 0.36 * cs - 0.12, go), lerp(0.464, rim + 0.3, go) + 0.35 * Math.sin(Math.PI * go), lerp(-0.02, 0, go));
        boat.rotation.z = -go * soft(t, 0.2, 0.55) * (q.liquid ? 0.7 + 0.6 * pour : 0.95);
        boatTray.visible = boatPile.visible = !q.liquid;
        smallCup.visible = !!q.liquid;
        const heap = 0.075 + 0.1 * Math.cbrt(c01(ps.m / 200));
        const gone = Math.cbrt(Math.max(0, 1 - pour));
        solids.forEach((m) => m.color.set(solidOf(q, s)));
        boatPile.visible = !q.liquid && gone > 0.05;
        boatPile.position.set(0.12 * (1 - gone), 0.012, 0);
        boatPile.scale.set(heap * gone, heap * gone * 0.95, heap * gone * 0.8);
        boat.updateMatrixWorld();
        if (q.liquid) {
          smallCup.scale.setScalar(0.42);
          const a = -boat.rotation.z;
          const f = (0.2 + 0.6 * c01(ps.m / 200)) * (1 - pour * 0.97);
          smallFluid.u.uLevel.value = f > 0.02 ? boat.position.y + tilted(f, a) * 0.42 : -9;
          smallFluid.u.uFoot.value = boat.position.y;
          paint(smallFluid, deepOf(1), 1, 1, tinted, t);
          if (pour > 0 && pour < 1) flow(0, lip[0].set(LIP[0] * 0.42, LIP[1] * 0.42, 0).applyMatrix4(boat.matrixWorld), cx - 0.02, level, 0, 0.016, deepOf(1), t);
        } else if (grains && pour > 0 && pour < 1) {
          lip[0].set(0.3, 0.1, 0).applyMatrix4(boat.matrixWorld);
          for (let i = 0; i < 40; i++) {
            const w = (t * 1.5 + rnd(i + 5)) % 1;
            const [ox, oz] = [(rnd(i) - 0.5) * 0.34 * cs, (rnd(i + 50) - 0.5) * 0.3 * cs];
            // rơi tự do tới mặt nước rồi chìm chậm hơn
            const air = Math.min(1, w / 0.5);
            const y = w < 0.5 ? lerp(lip[0].y, level, air * air) : lerp(level, 0.07 * cs, (w - 0.5) / 0.5);
            grains.put(lerp(lip[0].x, cx + ox, air), y, lip[0].z * (1 - air) + oz * air, 0.026 * (w < 0.5 ? 1 : 1.2 - 0.7 * w), t * 6 + i);
          }
        }
        // phần chưa tan (gồm phần quá độ tan) đọng đáy
        const rest = ps.m > 0 ? c01(1 - melt * (1 - r.du / ps.m)) * pour * (r.du > 0.005 ? 1 : 1 - move) : 0;
        if (!q.liquid && rest > 0.004) {
          cupPile.visible = true;
          const w = Math.min(0.43, (0.16 + 0.3 * Math.cbrt(c01(ps.m / 200))) * Math.cbrt(rest) * 1.15) * cs;
          tmp.set(0, 0.034, 0).applyMatrix4(cups[0].matrixWorld);
          cupPile.position.copy(tmp);
          cupPile.rotation.set(0, spin * 0.25, cups[0].rotation.z);
          cupPile.scale.set(w, w * 0.55, w);
          wetSolid.forEach((m) => m.color.set(mixHex(solidOf(q), deepOf(strong), 0.45 * melt)));
        }
        // đũa: dựa thành cốc, khuấy vòng, trước khi rót thì đặt xuống bàn
        const out = dm ? soft(t, 4.4, 4.85) : 0;
        const rr = 0.24 * cs * stir;
        rod.position.set(lerp(cx - 0.16 * cs + rr * Math.cos(-spin), cx - 0.5, out), lerp(0.05 * cs, 0.03, out) + 0.9 * Math.sin(Math.PI * out), lerp(0.1 * cs + rr * Math.sin(-spin), 0.85, out));
        rod.rotation.set(lerp(0.12, 0, out), 0, lerp(-0.3 - 0.06 * stir * Math.cos(-spin), -Math.PI / 2, out));
        rod.scale.setScalar(clamp(0.72 + 0.3 * cs, 0.8, 1.05));

        bottle.position.set(dm ? -1.28 : -0.45, 0, dm ? -0.9 : -0.78);
        if (dm) {
          const f = move * 0.55 + topUp * 0.45;
          flask.position.set(fx, 0, 0);
          flask.scale.setScalar(kf);
          flask.updateMatrixWorld();
          const y = f > 0.002 ? FLASK.at(f * FLASK_V) * kf : -9;
          const u = flaskFluid.u;
          u.uLevel.value = y;
          u.uFoot.value = 0;
          u.uAxis.value.set(fx, 0);
          // nước thêm sau còn vệt nhạt, lắc một lúc mới đều
          paint(flaskFluid, deepOf(strong), 1 - 0.18 * Math.sin(Math.PI * topUp), strong, tinted, t);
          scatter(flask, FLASK, f * FLASK_V * kf ** 3, y, Math.round(count * move), 211, t);
          if (move > 0.01 && move < 0.99) flow(0, lipOf(0, lip[0]), fx, Math.max(y, 0.05), 0, 0.022, deepOf(strong), t);
          const w = soft(t, 6.0, 6.45) - soft(t, 7.8, 8);
          wash.position.set(lerp(2.45, fx + 0.6, w), lerp(0, mouth - 1.05, w) + 0.2 * Math.sin(Math.PI * w), 0);
          if (topUp > 0 && topUp < 1) flow(1, lip[1].set(wash.position.x - 0.55, wash.position.y + 1.15, 0), fx, y, 0, 0.012, CHEM_COLOR.water, t);
          cork(fx, kf, soft(t, 7.8, 8));
          kB.position.set(fx - 0.1 * kf - 0.1, MARK_Y * kf, 0);
          tagV(tmp.set(fx - 0.56, MARK_Y * kf - 0.26, 0), undefined, `${sig4(p.V)} mL`);
          if (t > 7.8) tagC(tmp.set(fx, 0, 0.72), undefined, exact.cm === null ? 'cần khối lượng mol M' : `C = ${CALC}${sig4(exact.cm)} mol/L`);
        } else {
          wash.position.set(2.05, 0, -0.1);
          kB.position.set(cx + 0.56 * cs + 0.05, level, 0);
          tagB(tmp.set(cx, 0, 0.72), undefined, `${sig4(p.w)} g nước`);
          if (t > 5) tagC(tmp.set(cx, 0, 0.72), undefined, `C% = ${exact.cp === null ? '?' : `${CALC}${sig4(exact.cp)}%`}`);
        }
        kA.position.set(bx, 0.86, 0.1);
        const name = `${q.f}${Number(s.ngam) ? `·${s.ngam}H₂O` : ''}`;
        k.caption(`${t < 2 ? `Cho ${name} vào cốc nước` : t < 5 ? `Khuấy cho ${name} tan` : dm ? (t < 6.4 ? 'Chuyển hết sang bình định mức' : t < 7.8 ? 'Thêm nước cất tới vạch' : 'Mặt nước chạm vạch') : 'Chất tan đã tỏa đều'}${exact.du > 0.005 && melt > 0.9 ? '\nQuá độ tan: phần dư đọng đáy' : ''}`);
      } else if (mixing) {
        // ================ trộn hai dung dịch
        const [c1, v1, c2, v2] = weigh ? [ps.a1, ps.m1, ps.a2, ps.mb] : [ps.c1, ps.v1, ps.c2, ps.vb];
        const kk = weigh ? kPt : kCm;
        const cap = weigh ? 4000 : 2000;
        const world = (v: number) => (0.85 * CUP.full * 1.2 ** 3 * v) / cap;
        const size = (v: number) => Math.max(0.5, 1.2 * (v / cap) ** (1 / 6));
        const pour = stage(t, 1, 5);
        const lift = soft(t, 0.35, 0.98) - soft(t, 5.05, 5.7);
        const c = (c1 * v1 + c2 * v2) / (v1 + v2);
        const cnt = (ci: number, vi: number) => dotCount((ci * vi) / (weigh ? 4000 : 1000));
        const [n1, n2] = [cnt(c1, v1), cnt(c2, v2)];
        const ms = size(v1 + v2);
        const got = world(v1 + v2) * pour;
        const ml = cup(2, 0, 0, 0, ms, 1, got);
        // hai màu gặp nhau còn vệt cho tới lúc rót xong
        paint(cupFluid[2], deepOf(kk(c)), pour <= 0 ? 0 : 0.84 + 0.16 * soft(t, 3.6, 6), kk(c), tinted, t);
        cups[2].updateMatrixWorld();
        scatter(cups[2], CUP, got, ml, Math.round((n1 + n2) * pour), 401, t);
        ([[0, -1, c1, v1, n1], [1, 1, c2, v2, n2]] as const).forEach(([i, side, ci, vi, ni]) => {
          const cs = size(vi);
          const left = world(vi) * (1 - pour * 0.985);
          const ang = lift * pourAngle(left / (CUP.full * cs ** 3));
          const lx = (LIP[0] * Math.cos(ang) + LIP[1] * Math.sin(ang)) * cs;
          const ly = (LIP[1] * Math.cos(ang) - LIP[0] * Math.sin(ang)) * cs;
          const x = lerp(side * 1.95, side * (0.26 * ms + lx), lift);
          const lv = cup(i, x, Math.max(0, lerp(0, 0.85 * ms + 0.22 - ly, lift)) + 0.2 * Math.sin(Math.PI * lift), 0, cs, side < 0 ? 1 : -1, left, ang);
          paint(cupFluid[i], deepOf(kk(ci)), 1, kk(ci), tinted, t);
          cups[i].updateMatrixWorld();
          scatter(cups[i], CUP, left, lv, Math.round(ni * (1 - pour)), 31 + i * 97, t);
          if (pour > 0.005 && pour < 0.99) flow(i, lipOf(i, lip[i]), side * 0.17 * ms, Math.max(ml, 0.05), 0, 0.024, deepOf(kk(ci)), t);
          const g = i ? kB : kA;
          g.position.set(x + side * (0.56 * cs + 0.08), cups[i].position.y + CUP.at(world(vi) / cs ** 3) * cs, 0);
          const [rc, rv] = i ? (weigh ? [p.a2, p.mb] : [p.c2, p.vb]) : weigh ? [p.a1, p.m1] : [p.c1, p.v1];
          (i ? tagB : tagA)(tmp.set(side * 1.95, 0, 0.72), undefined, `${sig4(rc)} ${cu} · ${sig4(rv)} ${unit}`);
        });
        const end = weigh ? exact.cp : exact.cm;
        if (t > 5 && end !== null) tagC(tmp.set(0, 0, 0.72), undefined, `${CALC}${sig4(end)} ${cu}`);
        bottle.position.set(-1.28, 0, -0.95);
        k.caption(t < 1 ? `Hai cốc ${q.f}, nồng độ khác nhau` : t < 5 ? 'Rót cả hai vào cốc lớn' : 'Chất tan của hai cốc dồn chung một chỗ');
      } else {
        // ================ pha loãng
        const acid = !!q.liquid;
        const [c1, v1, v2] = weigh ? [ps.a1, ps.m1, Math.max(ps.m1, ps.m2)] : [ps.c1, ps.v1, Math.max(ps.v1, ps.v2)];
        const kk = weigh ? kPt : kCm;
        const frac = clamp(v1 / v2, 0.04, 1);
        // acid: nước vào bình trước, rồi mới cho acid vào từ từ (cùng mốc với bản 2D)
        const [t0, t1, t2, t3, t4] = acid ? [1.8, 2.6, 3.4, 5.2, 5.4] : [0.3, 1.6, 3, 4.4, 4.6];
        const [draw, go, drain, water] = [stage(t, t0, t1), soft(t, t1, t2), stage(t, t2, t3), stage(t, t4, 7.6)];
        const before = acid ? Math.min(0.45, Math.max(0, 1 - frac)) * stage(t, 0, t0) : 0;
        const f = before + drain * frac + water * (1 - frac - before);
        const inside = drain > 0 ? (c1 * drain * frac) / Math.max(f, 1e-6) : 0;
        const n = dotCount(r.n ?? (c1 * v1) / 10000);
        const kf = 0.8 + 0.3 * Math.cbrt(c01((weigh ? ps.m2 : ps.v2) / 2000));
        const [sx, fx] = [-1.85, 0.4];
        const src = deepOf(kk(c1));
        const srcVol = 0.62 * CUP.full * 0.78 ** 3 * (1 - 0.18 * draw * Math.sqrt(frac));
        cup(0, sx, 0, 0.1, 0.78, 1, srcVol);
        paint(cupFluid[0], src, 1, kk(c1), tinted, t);
        flask.position.set(fx, 0, 0);
        flask.scale.setScalar(kf);
        flask.updateMatrixWorld();
        const y = f > 0.002 ? FLASK.at(f * FLASK_V) * kf : -9;
        flaskFluid.u.uLevel.value = y;
        flaskFluid.u.uFoot.value = 0;
        flaskFluid.u.uAxis.value.set(fx, 0);
        paint(flaskFluid, deepOf(kk(inside)), acid && drain <= 0 ? 0 : 1 - 0.18 * Math.sin(Math.PI * water) - 0.25 * Math.sin(Math.PI * drain) * (before ? 1 : 0), kk(inside), tinted, t);
        scatter(flask, FLASK, f * FLASK_V * kf ** 3, y, Math.round(n * drain), 211, t);
        const mouth = 1.86 * kf;
        // pipette: hút ở cốc, nhấc qua, đưa vào cổ bình, xả; xong thì về cốc
        const back = soft(t, t3, t3 + 0.7);
        const way = go * (1 - back);
        const sz = 0.82 + 0.3 * Math.sqrt(c01(v1 / (weigh ? 2000 : 500)));
        pip.scale.setScalar(sz);
        pip.position.set(lerp(sx, fx, way), lerp(0.12, mouth - 0.42, way) + 0.75 * Math.sin(Math.PI * way), lerp(0.1, 0, way));
        const load = draw * (1 - drain);
        pipFluid.u.uLevel.value = load > 0.01 ? pip.position.y + PIP.at(load * PIP.upTo(1.12)) * sz : -9;
        pipFluid.u.uFoot.value = pip.position.y;
        paint(pipFluid, src, 1, kk(c1), tinted, t);
        pip.updateMatrixWorld();
        scatter(pip, PIP, load * PIP.upTo(1.12) * sz ** 3, pipFluid.u.uLevel.value, Math.round(n * load * 0.6), 71, t);
        if (drain > 0 && drain < 1) flow(0, pip.position, fx, Math.max(y, 0.05), 0, 0.013, src, t);
        const early = before > 0 || (acid && t <= 0) ? 1 - soft(t, t0, t0 + 0.5) : 0;
        const w = Math.max(early, soft(t, t4 - 0.3, t4 + 0.05) - soft(t, 7.6, 7.95));
        wash.position.set(lerp(2.15, fx + 0.6, w), lerp(0, mouth - 1.05, w) + 0.2 * Math.sin(Math.PI * w), 0);
        if ((water > 0 && water < 1) || (before > 0 && t < t0)) flow(1, lip[1].set(wash.position.x - 0.55, wash.position.y + 1.15, 0), fx, Math.max(y, 0.05), 0, 0.012, CHEM_COLOR.water, t);
        bottle.position.set(-1.05, 0, -0.9);
        cork(fx, kf, soft(t, 7.62, 7.95));
        kA.position.set(pip.position.x - 0.2 * sz, pip.position.y + 0.75 * sz, pip.position.z);
        kB.position.set(fx - 0.1 * kf - 0.1, MARK_Y * kf, 0);
        const [rc, rv, rV] = weigh ? [p.a1, p.m1, p.m2] : [p.c1, p.v1, p.v2];
        tagA(tmp.set(sx, 0, 0.72), undefined, `${sig4(rc)} ${cu} · hút ${sig4(rv)} ${unit}`);
        tagV(tmp.set(fx - 0.56, MARK_Y * kf - 0.26, 0), undefined, `${sig4(Math.max(rv, rV))} ${unit}`);
        if (t > 7.6) tagC(tmp.set(fx, 0, 0.72), undefined, `${CALC}${sig4((rc * rv) / Math.max(rv, rV))} ${cu}`);
        k.caption(rV < rv ? 'Lượng sau pha phải lớn hơn lượng hút' : `${acid && t < t0 ? 'Cho nước vào bình trước' : t < t1 ? 'Hút dung dịch gốc' : t < t4 ? (acid ? 'Thêm acid từ từ vào nước' : 'Xả vào bình định mức') : t < 7.6 ? 'Thêm nước cất tới vạch' : 'Số hạt giữ nguyên, thể tích lớn hơn'}${acid ? '\nRót acid đặc vào nước, không làm ngược lại' : ''}`);
      }
      dots.instanceMatrix.needsUpdate = true;
      if (grains) grains.instanceMatrix.needsUpdate = true;
      kA.face();
      kB.face();
    };
  },
};

// ================================================================== nhiễm sắc thể
const LEN = 4.4;
const CEN = 0.704;
const HUE = ['#D2456F', '#3B74D0', '#97A55F'];
const OFF = 99;
/** đường đi của chromatid theo x (cùng công thức trong shader và ở đây để đặt vòng locus) */
interface Path {yc: number; gap: number; dz: number; own: number; cross: number; fold: number; arc: number; time: number; cuts: THREE.Vector2}
const PATH_GLSL = `
uniform vec4 uP; uniform vec4 uQ; uniform vec2 uCuts;
vec3 pathAt(float x) {
  float w = 0.34;
  float f = (1.0 - 2.0 * smoothstep(uCuts.x - w, uCuts.x + w, x)) * (1.0 - 2.0 * smoothstep(uCuts.y - w, uCuts.y + w, x));
  float g = mix(1.0, uQ.y > 0.5 ? abs(f) : f, uQ.x);
  float y = (uP.x + uP.y * (0.55 + 0.45 * smoothstep(0.0, 0.55, abs(x - ${CEN.toFixed(3)})))) * g;
  float c = uQ.x;
  float z = uP.z + uP.w * 0.2 * (uQ.y > 0.5 ? c * (1.0 - f * f) * f : 2.0 * c * (1.0 - c) * (1.0 - f) + c * (1.0 - f * f));
  float m = x - ${(LEN / 2).toFixed(2)};
  return vec3(x, y + uQ.z * (m * m - 1.6) + 0.02 * sin(x * 2.1 + uQ.w * 1.4 + uP.x * 5.0), z + 0.03 * sin(x * 1.6 + uQ.w + uP.y * 9.0));
}`;
function pathAt(q: Path, x: number, out: THREE.Vector3): THREE.Vector3 {
  const ss = THREE.MathUtils.smoothstep;
  const f = (1 - 2 * ss(x, q.cuts.x - 0.34, q.cuts.x + 0.34)) * (1 - 2 * ss(x, q.cuts.y - 0.34, q.cuts.y + 0.34));
  const [c, fold] = [q.cross, q.fold > 0.5];
  const y = (q.yc + q.gap * (0.55 + 0.45 * ss(Math.abs(x - CEN), 0, 0.55))) * (1 + ((fold ? Math.abs(f) : f) - 1) * c);
  const z = q.dz + q.own * 0.2 * (fold ? c * (1 - f * f) * f : 2 * c * (1 - c) * (1 - f) + c * (1 - f * f));
  const m = x - LEN / 2;
  return out.set(x, y + q.arc * (m * m - 1.6) + 0.02 * Math.sin(x * 2.1 + q.time * 1.4 + q.yc * 5), z + 0.03 * Math.sin(x * 1.6 + q.time + q.gap * 9));
}
/** chữ allele trên đĩa trắng, luôn quay về người xem; mỗi (chữ, màu) một ảnh dùng chung */
function letters() {
  const store = new Map<string, THREE.Texture>();
  return (ch: string, color: string): THREE.Texture | null => {
    const key = ch + color;
    const old = store.get(key);
    if (old) return old;
    if (typeof document === 'undefined') return null;
    const cv = document.createElement('canvas');
    cv.width = cv.height = 128;
    const g = cv.getContext?.('2d');
    if (!g) return null;
    g.beginPath();
    g.arc(64, 64, 56, 0, 6.2832);
    g.fillStyle = '#FFFFFF';
    g.fill();
    g.lineWidth = 7;
    g.strokeStyle = color;
    g.stroke();
    g.fillStyle = shadeHex(color, -0.45);
    g.font = '800 84px sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(ch, 64, 70);
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    store.set(key, t);
    return t;
  };
}

/** điều cảnh nhiễm sắc thể cần biết ở một vòng giảm phân */
interface Meiosis {
  /** đổi khóa này thì chiếu lại từ đầu */
  key: string;
  /** vị trí locus dọc chromatid */
  at: number[];
  /** allele của hai nhiễm sắc thể theo thứ tự locus */
  hap: [string[], string[]];
  /** nhiễm sắc thể thứ hai là Y: ngắn, không mang gene */
  y: boolean;
  /** chỗ bắt chéo (x), tối đa hai */
  cuts: number[];
  /** nhãn bốn giao tử theo thứ tự chromatid */
  names: [string, string, string, string];
  title: string;
  /** đoạn bản đồ: [từ locus, tới locus, chữ] */
  spans: [number, number, string][];
}
const LOOP = 15;
function chromosomeScene(read: (p: P, s: S, round: number, say: (x: string) => string) => Meiosis, drags: {key: string; per: number; locus: number}[]): SceneDef {
  return {
    noGrid: true,
    dist: 7.5,
    target: [0, 0, 0],
    orbit: () => [0, 6],
    setup: (k) => {
      const say = k.say ?? ((x: string) => x);
      const root = group(k);
      const tex = letters();
      const strands = [0, 1, 2, 3].map((i) => {
        const g = new THREE.Group();
        const own = i < 2 ? 0 : 1;
        const u = {uP: {value: new THREE.Vector4()}, uQ: {value: new THREE.Vector4()}, uCuts: {value: new THREE.Vector2(OFF, OFF)}, uOwn: {value: new THREE.Color(HUE[own])}, uAlt: {value: new THREE.Color(HUE[1 - own])}, uGlow: {value: 0}};
        const q: Path = {yc: 0, gap: 0, dz: 0, own: own ? -1 : 1, cross: 0, fold: 0, arc: 0, time: 0, cuts: u.uCuts.value};
        const rings = [0, 1, 2].map(() => {
          const ring = new THREE.Group();
          const face = new THREE.Sprite(new THREE.SpriteMaterial({depthTest: false, transparent: true}));
          face.scale.setScalar(0.36);
          face.renderOrder = 12;
          const mat = new THREE.MeshStandardMaterial({color: '#FFC83D', emissive: '#FF9F0A', emissiveIntensity: 0.6, roughness: 0.3});
          ring.add(face);
          ring.visible = false;
          g.add(ring);
          return {ring, face, mat};
        });
        const kine = new THREE.Group();
        g.add(kine);
        root.add(g);
        return {g, u, q, rings, kine, own};
      });
      const cellGeo = new THREE.SphereGeometry(1, 40, 28);
      const cells = strands.map((_, i) => {
        const m = new THREE.Mesh(cellGeo, glassMaterial(i === 1 || i === 2 ? '#E59A3C' : '#8E9BAA', 0.13));
        m.renderOrder = 5;
        m.visible = false;
        m.userData.noFit = true;
        root.add(m);
        return m;
      });
      const flash = [0, 1].map(() => {
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({map: softDot(), color: '#FFB34D', transparent: true, opacity: 0, depthTest: false}));
        sp.renderOrder = 8;
        root.add(sp);
        return sp;
      });
      withLibs(k, [LIB], (get) => {
        strands.forEach(({g, u, rings, kine}) => {
          const body = get('Chromatid').obj;
          body.traverse((c) => {
            const m = c as THREE.Mesh;
            if (!m.isMesh) return;
            m.frustumCulled = false;
            m.castShadow = m.receiveShadow = false;
            const mat = m.material as THREE.MeshStandardMaterial;
            mat.roughness = 0.42;
            mat.onBeforeCompile = (s) => {
              Object.assign(s.uniforms, u);
              s.vertexShader = s.vertexShader
                .replace('#include <common>', `#include <common>\nvarying float vX, vR;${PATH_GLSL}`)
                .replace('#include <beginnormal_vertex>', `
                  vec3 pc = pathAt(position.x);
                  vec3 tn = normalize(pathAt(position.x + 0.03) - pathAt(position.x - 0.03));
                  vec3 nn = normalize(vec3(-tn.y, tn.x, 0.0)); vec3 bb = cross(tn, nn);
                  vec3 objectNormal = tn * normal.x + nn * normal.y + bb * normal.z;`)
                .replace('#include <begin_vertex>', 'vec3 transformed = pc + nn * position.y + bb * position.z;\nvX = position.x; vR = length(position.yz);');
              s.fragmentShader = s.fragmentShader
                .replace('#include <common>', '#include <common>\nvarying float vX, vR; uniform vec3 uOwn, uAlt; uniform vec2 uCuts; uniform vec4 uQ; uniform float uGlow;')
                // rãnh giữa các vòng cuộn tối hơn; sau mỗi chỗ trao đổi thì đổi màu nguồn gốc
                .replace('#include <color_fragment>', `
                  float odd = mod(step(uCuts.x, vX) + step(uCuts.y, vX), 2.0) * uQ.y;
                  diffuseColor.rgb = mix(uOwn, uAlt, odd) * mix(0.34, 0.96, smoothstep(0.1, 0.185, vR));
                  float seam = min(abs(vX - uCuts.x), abs(vX - uCuts.y));`)
                .replace('#include <opaque_fragment>', `
                  outgoingLight += diffuseColor.rgb * 0.5 * pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 2.2) + vec3(1.0, 0.72, 0.3) * uGlow * (1.0 - smoothstep(0.0, 0.3, seam));
                  #include <opaque_fragment>`);
            };
            mat.customProgramCacheKey = () => 'chromatid-bend';
          });
          g.add(body);
          rings.forEach((rg) => {
            const o = get('LocusRing').obj;
            o.traverse((c) => {
              if ((c as THREE.Mesh).isMesh) (c as THREE.Mesh).material = rg.mat;
            });
            o.scale.set(1.7, 1.2, 1.2);
            rg.ring.add(o);
          });
          kine.add(get('Kinetochore').obj);
        });
      });

      // bản đồ khoảng cách phía trên cặp nhiễm sắc thể
      const ruler = k.line('#3A352B', 2, Array.from({length: 36}, () => 0), true);
      root.add(ruler);
      const spanTag = [k.label('', undefined, true, 15, 1.1), k.label('', undefined, true, 15, 1.1)];
      const names = strands.map(() => k.label('', undefined, false, undefined, 0));
      const cur: {p: P} = {p: {}};
      let held = false;
      const grips = drags.map(({key, per}) => {
        const g = handle(0.085);
        root.add(g);
        const plane = new THREE.Plane();
        const st = {x: NaN, v: 0};
        k.drag(g, {
          plane,
          onStart: () => {
            Object.assign(st, {x: NaN, v: cur.p[key] ?? 0});
            held = true;
          },
          onMove: (pt) => {
            if (Number.isNaN(st.x)) st.x = pt.x;
            k.set(key, st.v + (pt.x - st.x) / per);
          },
          onEnd: () => (held = false),
        });
        return Object.assign(g, {face: () => alongAxisPlane(plane, k.camera, UPX, g.position)});
      });

      let last = now();
      let clock = 0;
      let round = 0;
      let key = '';
      let time = 0;
      const at = [0, 0, 0];
      const pos = V();
      const rulerPts: number[] = Array.from({length: 36}, () => 0);
      return ({p, s}) => {
        cur.p = p;
        const tn = now();
        const dt = Math.min(0.1, (tn - last) / 1000);
        last = tn;
        time += dt;
        if (!held) clock += dt;
        if (clock > LOOP) {
          clock = 0;
          round++;
        }
        let m = read(p, s, round, say);
        if (m.key !== key) {
          // đổi lựa chọn: chiếu lại từ đầu với đúng cơ thể vừa đổi
          key = m.key;
          clock = 0;
          m = read(p, s, round, say);
          m.at.forEach((x, i) => (at[i] = x));
        }
        const ez = 1 - Math.exp(-dt * 12);
        m.at.forEach((x, i) => (at[i] += (x - at[i]) * ez));
        const T = clock;
        const has = m.cuts.length > 0;
        const near = soft(T, 0.5, 1.9);
        const swapAt = 4.6;
        const cross = has ? soft(T, 2, 3.7) * (1 - soft(T, 5, 6)) : 0;
        const fold = has && T >= swapAt;
        const away = soft(T, 6.2, 8);
        const pop = soft(T, 0, 0.45) * (1 - soft(T, LOOP - 0.45, LOOP));
        // cuts theo locus đang nội suy: giữa hai locus kề
        const cx = m.cuts.map((c) => (at[c] + at[c + 1]) / 2);
        const pulse = has ? Math.exp(-(((T - swapAt) / 0.35) ** 2)) : 0;
        root.scale.setScalar(Math.max(0.001, pop));
        strands.forEach((st, i) => {
          const {q, u, g, own} = st;
          const inner = i === 1 || i === 2;
          const side = own ? -1 : 1;
          const isY = m.y && own === 1;
          q.yc = side * lerp(1.15, 0.52, near) * (1 - away);
          q.gap = (inner ? -side : side) * 0.235 * (1 - away);
          q.dz = (inner ? 1 : -1) * 0.05 * (1 - away);
          q.cross = inner ? cross : 0;
          q.fold = inner && fold ? 1 : 0;
          q.arc = 0.03 * away;
          q.time = time;
          u.uCuts.value.set(inner && has ? cx[0] : OFF, inner && cx.length > 1 ? cx[1] : OFF);
          u.uP.value.set(q.yc, q.gap, q.dz, q.own);
          u.uQ.value.set(q.cross, q.fold, q.arc, q.time);
          u.uGlow.value = inner ? pulse : 0;
          u.uOwn.value.set(isY ? HUE[2] : HUE[own]);
          // bốn giao tử xếp 2 × 2: trái liên kết, phải là chromatid trong
          const [gx, gy] = [inner ? 1.66 : -1.66, own ? -0.94 : 0.86];
          const sc = lerp(1, 0.62, away);
          g.scale.set(sc * (isY ? 0.55 : 1), sc, sc);
          g.position.set(lerp(isY ? -LEN / 2 + CEN * 0.45 : -LEN / 2, gx - (LEN / 2) * sc * (isY ? 0.55 : 1), away), gy * away, 0.6 * Math.sin(Math.PI * away) * (inner ? 1 : -1));
          st.kine.position.copy(pathAt(q, CEN, pos));
          st.rings.forEach(({ring, face, mat}, j) => {
            ring.visible = j < m.at.length && !isY;
            if (!ring.visible) return;
            const odd = q.fold ? cx.filter((c) => c < at[j]).length % 2 : 0;
            const from = odd ? 1 - own : own;
            ring.position.copy(pathAt(q, at[j], pos));
            const map = tex(m.hap[from][j], HUE[from]);
            if (face.material.map !== map) {
              // lần đầu gắn ảnh thì vật liệu phải dịch lại
              face.material.needsUpdate = !face.material.map;
              face.material.map = map;
            }
            face.scale.setScalar(0.36 * (1 + 0.2 * away));
            mat.emissiveIntensity = 0.5 + 0.25 * Math.sin(time * 2.4 + j);
          });
          const cell = cells[i];
          cell.visible = away > 0.02;
          cell.position.set(gx, gy, 0);
          cell.scale.set(1.5 * away, 0.6 * away, 0.55 * away);
          names[i](away > 0.9 && pop > 0.9 ? pos.set(gx, gy - 0.63, 0) : null, undefined, m.names[i]);
        });
        flash.forEach((sp, i) => {
          const on = i < cx.length ? Math.max(pulse, 0.32 * cross * (0.7 + 0.3 * Math.sin(time * 5))) : 0;
          sp.visible = on > 0.02;
          sp.position.set((cx[i] ?? 0) - LEN / 2, 0, 0.2);
          sp.material.opacity = 0.5 * on;
          sp.scale.setScalar(0.7 + 0.9 * pulse);
        });
        const show = away < 0.05 && pop > 0.9;
        const ry = lerp(1.62, 1.12, near);
        ruler.visible = show && m.spans.length > 0;
        m.spans.forEach(([a, b], i) => {
          const [xa, xb] = [at[a] - LEN / 2, at[b] - LEN / 2];
          const row = [xa, ry - 0.07, 0, xa, ry + 0.07, 0, xa, ry, 0, xb, ry, 0, xb, ry - 0.07, 0, xb, ry + 0.07, 0];
          row.forEach((v, j) => (rulerPts[i * 18 + j] = v));
          if (m.spans.length === 1) row.forEach((v, j) => (rulerPts[18 + j] = v));
        });
        if (ruler.visible) setLine(ruler, rulerPts);
        spanTag.forEach((tag, i) => {
          const sp = m.spans[i];
          // hai đoạn ngắn thì đẩy chữ sang hai bên cho khỏi chồng
          const push = m.spans.length > 1 ? (i ? 1 : -1) * Math.max(0, 0.42 - (at[sp?.[1] ?? 0] - at[sp?.[0] ?? 0]) / 2) : 0;
          tag(show && sp ? pos.set((at[sp[0]] + at[sp[1]]) / 2 - LEN / 2 + push, ry + 0.1, 0) : null, undefined, sp?.[2]);
        });
        grips.forEach((g, i) => {
          g.visible = show && m.spans.length > 0;
          g.position.set(at[drags[i].locus] - LEN / 2, ry, 0);
          g.face();
        });
        k.caption(`${m.title}\n${T < 2 ? 'Hai nhiễm sắc thể tương đồng tiếp hợp' : T < 6.2 && has ? (fold ? 'Hai chromatid khác nguồn đã đổi đoạn cho nhau' : 'Hai chromatid khác nguồn bắt chéo') : T < 6.2 ? 'Không có trao đổi chéo' : 'Bốn chromatid về bốn giao tử'}`);
      };
    },
  };
}

interface LinkFig {letters?: string[]; sex?: string[]; fly?: boolean; onX?: boolean; never?: string; cell?: boolean; p2?: string}
let figText = '';
let figNow: LinkFig = {};
/** dữ liệu của hình đọc từ đề đi kèm lựa chọn (DrawnEngine gắn vào `s.fig`) */
const figOf = (s: S): LinkFig => {
  if ((s.fig ?? '') !== figText) {
    figText = s.fig ?? '';
    figNow = figText ? (JSON.parse(figText) as LinkFig) : {};
  }
  return figNow;
};
const pct = (v: number) => `${CALC}${f1(v * 100, 2)}%`;
/** số đang bị che thì đặt locus ở khoảng cách giữa chừng, không cho đo ra đáp số */
const seen = (say: (x: string) => string, text: string) => !say(text).includes('?');

const F_PER = 0.036;
const link2 = chromosomeScene((p, s, round, say) => {
  const fig = figOf(s);
  const L = fig.letters ?? ['A', 'B'];
  const keys = s.p2 ? ['p1', 'p2'] : ['p1'];
  const only = s.side && s.side !== 'both' ? keys.indexOf(s.side) : -1;
  const i = only >= 0 ? only : round % keys.length;
  const g = s[keys[i]];
  const [a, b] = g.split('/');
  const word = (h: string) => (h === 'Y' ? 'Y' : [...h].map((c) => (c === 'A' ? L[0] : c === 'a' ? L[0].toLowerCase() : c === 'B' ? L[1] : L[1].toLowerCase())).join(''));
  const name = (h: string) => (h === 'Y' ? 'mang Y' : `${fig.onX ? 'X mang ' : ''}${word(h)}`);
  const f = fig.cell ? (s.xo === 'yes' && keys[i] !== fig.never ? 0.3 : 0) : keys[i] === fig.never ? 0 : (p.f ?? 0) / 100;
  const y = b === 'Y';
  const cross = f > 0 && !y;
  const four = [a, cross ? a[0] + b[1] : a, cross ? b[0] + a[1] : b, b];
  const list = linkGametes(g, f);
  const label = (h: string) => (fig.cell || four.filter((x) => x === h).length > 1 ? name(h) : `${name(h)} ${pct(list.find((x) => x.h === h)?.share ?? 0)}`);
  const text = `f = ${f1(p.f ?? 0, 2)}%`;
  const wide = 0.55 + F_PER * (p.f !== undefined && seen(say, text) ? p.f : 25);
  const sex = fig.sex?.[i];
  const who = fig.fly ? `ruồi ${sex}` : sex === 'đực' ? 'cơ thể bố' : 'cơ thể mẹ';
  return {
    key: `${s.p1}${s.p2 ?? ''}${s.side ?? ''}${s.xo ?? ''}${figText.length}`,
    at: [1.35, 1.35 + wide],
    hap: [[...word(a)], y ? ['', ''] : [...word(b)]],
    y,
    cuts: cross ? [0] : [],
    names: four.map(label) as Meiosis['names'],
    title: `${fig.sex ? who[0].toUpperCase() + who.slice(1) : 'Cơ thể'} ${name(a)} / ${y ? 'Y' : name(b)}${doubleHet(g) || y ? '' : ' (không dị hợp cả hai cặp)'}`,
    spans: p.f !== undefined && !fig.cell && !y ? [[0, 1, text]] : [],
  };
}, [{key: 'f', per: F_PER, locus: 1}]);

/** bề dài 1 cM khi kéo; bản đồ ngắn được phóng to đều cả hai đoạn để thấy rõ khúc trao đổi, tỉ lệ giữa hai đoạn giữ đúng */
const CM = 0.045;
const link3 = chromosomeScene((p, s, _round, say) => {
  const L = figOf(s).letters ?? ['A', 'B', 'D'];
  const [mid, hap] = [Number(s.mid), Number(s.hap)];
  const ends = [0, 1, 2].filter((x) => x !== mid);
  const ord = [ends[0], mid, ends[1]];
  const al = (code: number, x: number) => ((code >> x) & 1 ? L[x] : L[x].toLowerCase());
  const word = (code: number) => ord.map((x) => al(code, x)).join('');
  const tags = [p.d1, p.d2].map((d) => `${f1(d, 2)} cM`);
  const far = [p.d1, p.d2].map((d, i) => (seen(say, tags[i]) ? d : 20));
  const per = Math.min(0.075, 2.7 / (far[0] + far[1]));
  const [l1, l2] = far.map((d) => Math.max(0.5, per * d));
  const x0 = 1.12 + Math.max(0, 3 - l1 - l2) / 2;
  const cuts = [...(s.xo.includes('1') ? [0] : []), ...(s.xo.includes('2') ? [1] : [])];
  const flip = {'0': 0, '1': 1 << ends[0], '2': 1 << ends[1], '12': 1 << mid}[s.xo] ?? 0;
  const all = gametes3(hap, mid, p.d1 / 100, p.d2 / 100, p.c);
  const label = (code: number) => (cuts.length ? `${word(code)} ${pct(all.find((g) => g.code === code)?.share ?? 0)}` : word(code));
  // chromatid trong mang gene đầu của nhiễm sắc thể mình, đổi phần sau chỗ bắt chéo
  const swapped = [hap ^ (s.xo === '1' ? flip ^ 7 : flip), hap ^ 7 ^ (s.xo === '1' ? flip ^ 7 : flip)];
  return {
    key: `${s.mid}${s.hap}${s.xo}`,
    at: [x0, x0 + l1, x0 + l1 + l2],
    hap: [ord.map((x) => al(hap, x)), ord.map((x) => al(hap ^ 7, x))],
    y: false,
    cuts,
    names: [hap, ...swapped, hap ^ 7].map(label) as Meiosis['names'],
    title: `Cơ thể ${word(hap)} / ${word(hap ^ 7)}`,
    spans: [[0, 1, tags[0]], [1, 2, tags[1]]],
  };
}, [{key: 'd1', per: CM, locus: 1}, {key: 'd2', per: CM, locus: 2}]);

export const BLENDER6_SCENES: Record<string, SceneDef> = {CHEM_SOLUTION_MIX: mixScene, DRAWN_LINKAGE: link2, DRAWN_LINKAGE3: link3};
