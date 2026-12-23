import * as THREE from 'three';
import type {MishapKind} from '../../utils/lab/hands/mishap';
import {setLine, type Kit} from './Stage3D';

/**
 * Hiệu ứng 3D của sự cố trong phòng thực hành (xem `utils/lab/hands/mishap.ts`), dựng theo diễn biến thật chứ không chỉ loé sáng:
 * khói / hơi / lửa là đám mây nhiễu có thể tích (tấm luôn quay về máy quay, bóng xốp), chất lỏng bắn thành giọt bay theo trọng lực rồi để lại vết ướt,
 * vũng loang méo mó có mặt bóng và ăn sạm mặt bàn, thủy tinh vỡ thành mảnh lăn trên bàn, hồ quang là tia gãy khúc.
 * Cảnh hóa còn gọi `foam`, `wipe`, `quench`, `feed` khi học sinh tự tay xử lí sự cố.
 */
const rnd = (a = 0, b = 1) => a + Math.random() * (b - a);
const NOISE = `
  float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1,0)), f.x), mix(h21(i + vec2(0,1)), h21(i + vec2(1,1)), f.x), f.y); }
  float fbm(vec2 p){ return 0.5 * vn(p) + 0.27 * vn(p * 2.1 + 3.7) + 0.15 * vn(p * 4.3 + 8.1) + 0.08 * vn(p * 8.7); }`;

/** Ngọn lửa: một tấm luôn quay về máy quay, nhiễu cuộn lên; `rich` 0 = lửa cồn (xanh nhạt, chóp hơi vàng), 1 = lửa cháy chất hữu cơ (vàng cam). Gốc ở chân ngọn lửa, cao 1. */
export function flameMesh(rich = 0): THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0),
    new THREE.ShaderMaterial({
      uniforms: {t: {value: 0}, rich: {value: rich}, a: {value: 1}},
      transparent: true,
      depthWrite: false,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      // quay quanh trục đứng về phía máy quay, giữ kích thước theo ma trận của vật
      vertexShader: `varying vec2 q; void main(){ q = vec2(position.x * 2.0, position.y); vec4 c = modelMatrix * vec4(0.0, 0.0, 0.0, 1.0); float sx = length(modelMatrix[0].xyz), sy = length(modelMatrix[1].xyz);
        vec3 d = cameraPosition - c.xyz; vec3 r = normalize(vec3(d.z, 0.0, -d.x)); gl_Position = projectionMatrix * viewMatrix * vec4(c.xyz + r * position.x * sx + vec3(0.0, position.y * sy, 0.0), 1.0); }`,
      fragmentShader: `uniform float t, rich, a; varying vec2 q; ${NOISE}
        void main(){ float y = q.y; float sway = (fbm(vec2(y * 2.2 - t * 1.7, t * 0.6)) - 0.5) * y * (0.5 + 0.7 * rich);
          float w = mix(0.3, 0.62, rich) * pow(max(1.0 - y, 0.0), 0.62) * smoothstep(-0.02, 0.16, y);
          float n = fbm(vec2(q.x * 3.0, y * 2.6 - t * 2.6)); float d = 1.0 - abs(q.x - sway) / max(w * (0.72 + 0.55 * n), 0.001);
          float body = smoothstep(0.0, 0.5, d) * (1.0 - smoothstep(0.72, 1.0, y + (n - 0.5) * 0.4 * rich));
          float core = smoothstep(0.35, 1.0, d) * (1.0 - smoothstep(0.1, 0.55, y));
          vec3 alc = mix(vec3(0.32, 0.5, 1.0), vec3(1.0, 0.72, 0.34), smoothstep(0.3, 0.85, y)); alc = mix(alc, vec3(0.12, 0.25, 0.85), core * 0.7);
          vec3 org = mix(vec3(1.0, 0.93, 0.6), vec3(1.0, 0.42, 0.06), smoothstep(0.15, 0.75, y + (1.0 - d) * 0.45)); org = mix(org, vec3(0.75, 0.12, 0.02), smoothstep(0.75, 1.05, y + (1.0 - d) * 0.3));
          float k = body * a * mix(0.55, 0.95, rich); gl_FragColor = vec4(mix(alc, org, rich) * k * 1.15, k * mix(0.42, 0.72, rich)); }`,
    }),
  );
  m.frustumCulled = false;
  m.renderOrder = 6;
  return m;
}

// ------------------------------------------------------------------ đám mây: khói (0), lửa (1), tia lửa (2)
const NP = 420;
type Puff = {on: boolean; k: number; p: THREE.Vector3; v: THREE.Vector3; life: number; max: number; s0: number; s1: number; rot: number; vr: number; c: THREE.Color; a: number; g: number; drag: number};
function clouds(k: Kit) {
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  const A = {iP: new Float32Array(NP * 3), iS: new Float32Array(NP * 3), iC: new Float32Array(NP * 4), iV: new Float32Array(NP * 3)};
  for (const [n, a] of Object.entries(A)) geo.setAttribute(n, new THREE.InstancedBufferAttribute(a, n === 'iC' ? 4 : 3).setUsage(THREE.DynamicDrawUsage));
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    // iS = (cỡ, góc, loại)
    vertexShader: `attribute vec3 iP, iS, iV; attribute vec4 iC; varying vec2 q; varying vec4 c; varying vec2 s; void main(){ q = position.xy; c = iC; s = vec2(iS.z, iS.y);
      vec4 mv = viewMatrix * vec4(iP, 1.0); vec2 o = position.xy * iS.x;
      if (iS.z > 1.5) { vec3 vv = (viewMatrix * vec4(iV, 0.0)).xyz; vec2 d = normalize(vv.xy + 1e-4); o = d * position.x * iS.x * (1.0 + 2.2 * min(length(vv.xy), 5.0)) + vec2(-d.y, d.x) * position.y * iS.x; }
      else { float r = iS.y; o = mat2(cos(r), sin(r), -sin(r), cos(r)) * o; }
      mv.xy += o; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying vec2 q; varying vec4 c; varying vec2 s; ${NOISE}
      void main(){ float r = length(q); if (r > 1.0) discard; float seed = floor(s.y * 7.0);
        if (s.x > 1.5) { float k = pow(1.0 - r, 1.6) * c.a; gl_FragColor = vec4(c.rgb * k * 1.6, k * 0.25); return; }
        float n = fbm(q * 1.7 + seed); float d = smoothstep(1.0, 0.15, r + (0.5 - n) * 0.95) * c.a;
        if (s.x > 0.5) { gl_FragColor = vec4(c.rgb * d * (0.7 + n), d * 0.4); return; }
        float lit = 0.78 + 0.34 * n + 0.14 * q.y; gl_FragColor = vec4(c.rgb * lit * d, d); }`,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 7;
  k.scene.add(mesh);
  const P: Puff[] = Array.from({length: NP}, () => ({on: false, k: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), life: 0, max: 1, s0: 0.1, s1: 0.1, rot: 0, vr: 0, c: new THREE.Color(), a: 1, g: 0, drag: 1}));
  let head = 0;
  return {
    add(o: {k: number; at: THREE.Vector3; n: number; color: string; size: [number, number]; life: [number, number]; speed: number; up: number; spread?: number; a?: number; g?: number; drag?: number; dir?: THREE.Vector3}) {
      const spread = o.spread ?? 0.1;
      for (let i = 0; i < o.n; i++) {
        const q = P[head];
        head = (head + 1) % NP;
        const th = rnd(0, Math.PI * 2);
        const e = Math.sqrt(Math.random());
        q.on = true;
        q.k = o.k;
        q.p.set(o.at.x + Math.cos(th) * spread * e, o.at.y + rnd(0, spread * 0.5), o.at.z + Math.sin(th) * spread * e);
        q.v.set(Math.cos(th) * o.speed * e, o.up * rnd(0.6, 1.2), Math.sin(th) * o.speed * e);
        if (o.dir) q.v.addScaledVector(o.dir, rnd(0.8, 1.2));
        q.max = q.life = rnd(o.life[0], o.life[1]);
        [q.s0, q.s1] = o.size;
        q.rot = rnd(0, 6.28);
        q.vr = rnd(-0.7, 0.7);
        q.c.set(o.color).offsetHSL(0, 0, rnd(-0.04, 0.04));
        q.a = o.a ?? 0.5;
        q.g = o.g ?? 0;
        q.drag = o.drag ?? 1;
      }
    },
    step(dt: number) {
      let any = false;
      for (let i = 0; i < NP; i++) {
        const q = P[i];
        if (q.on) {
          any = true;
          q.life -= dt;
          if (q.life <= 0) q.on = false;
          q.v.multiplyScalar(Math.exp(-q.drag * dt));
          q.v.y -= q.g * dt;
          q.p.addScaledVector(q.v, dt);
          if (q.k === 2 && q.p.y < 0.02) (q.p.y = 0.02), (q.v.y *= -0.35);
          q.rot += q.vr * dt;
        }
        const f = q.on ? 1 - q.life / q.max : 1;
        const fade = q.k === 2 ? 1 - f : Math.min(1, f * 7) * (1 - f) ** 1.3;
        A.iP.set([q.p.x, q.p.y, q.p.z], i * 3);
        A.iS.set([q.on ? q.s0 + (q.s1 - q.s0) * Math.sqrt(f) : 0, q.rot, q.k], i * 3);
        A.iC.set([q.c.r, q.c.g, q.c.b, q.on ? q.a * fade : 0], i * 4);
        A.iV.set([q.v.x, q.v.y, q.v.z], i * 3);
      }
      mesh.visible = any;
      if (any) for (const n of Object.keys(A)) geo.attributes[n].needsUpdate = true;
    },
  };
}

// ------------------------------------------------------------------ vật rắn bay: giọt chất lỏng, mảnh thủy tinh / kim loại
type Bit = {on: boolean; p: THREE.Vector3; v: THREE.Vector3; w: THREE.Vector3; e: THREE.Euler; s: number; rest: number};
const M4 = new THREE.Matrix4();
const Q4 = new THREE.Quaternion();
const S3 = new THREE.Vector3();
/** độ đậm của vũng chất lỏng: đủ thấy màu và mặt bóng, vẫn nhìn xuyên xuống bàn */
const WET = 0.36;
const HID = new THREE.Vector3(0, -50, 0);
function flying(k: Kit, n: number, geo: THREE.BufferGeometry, mat: THREE.Material, sticky: boolean, landed?: (p: THREE.Vector3, s: number) => void) {
  const im = new THREE.InstancedMesh(geo, mat, n);
  im.frustumCulled = false;
  im.castShadow = !sticky;
  im.visible = false;
  k.scene.add(im);
  const B: Bit[] = Array.from({length: n}, () => ({on: false, p: new THREE.Vector3(), v: new THREE.Vector3(), w: new THREE.Vector3(), e: new THREE.Euler(), s: 0, rest: 0}));
  let head = 0;
  return {
    im,
    throw(at: THREE.Vector3, count: number, speed: number, up: number, size: [number, number]) {
      for (let i = 0; i < count; i++) {
        const b = B[head];
        head = (head + 1) % n;
        const th = rnd(0, Math.PI * 2);
        const e = Math.sqrt(Math.random());
        b.on = true;
        b.rest = 0;
        b.p.copy(at).add(S3.set(rnd(-0.05, 0.05), 0, rnd(-0.05, 0.05)));
        b.v.set(Math.cos(th) * speed * e, up * rnd(0.45, 1.1), Math.sin(th) * speed * e);
        b.w.set(rnd(-9, 9), rnd(-9, 9), rnd(-9, 9));
        b.e.set(rnd(0, 6), rnd(0, 6), rnd(0, 6));
        b.s = rnd(size[0], size[1]);
      }
    },
    clear: () => B.forEach((b) => (b.on = false)),
    step(dt: number) {
      let any = false;
      B.forEach((b, i) => {
        if (b.on && !b.rest) {
          b.v.y -= 7.5 * dt;
          b.p.addScaledVector(b.v, dt);
          b.e.set(b.e.x + b.w.x * dt, b.e.y + b.w.y * dt, b.e.z + b.w.z * dt);
          const onTable = Math.abs(b.p.x + 0.3) < 4.2 && Math.abs(b.p.z - 0.1) < 2.8;
          if (onTable && b.p.y < 0.015 && b.v.y < 0) {
            if (sticky) (b.on = false), landed?.(b.p, b.s);
            else if (Math.abs(b.v.y) < 0.5) (b.rest = 1), (b.p.y = 0.015), b.e.set(Math.PI / 2, 0, b.e.z);
            else (b.p.y = 0.015), (b.v.y *= -0.28), b.v.multiplyScalar(0.55), b.w.multiplyScalar(0.5);
          }
          if (b.p.y < -4) b.on = false;
        }
        any ||= b.on;
        if (sticky) M4.compose(b.on ? b.p : HID, Q4.identity(), S3.set(b.s, b.s * (1 + Math.min(1.2, b.v.length() * 0.16)), b.s));
        else M4.compose(b.on ? b.p : HID, Q4.setFromEuler(b.e), S3.setScalar(b.s));
        im.setMatrixAt(i, M4);
      });
      im.visible = any;
      if (any) im.instanceMatrix.needsUpdate = true;
    },
  };
}

type Run = {kind: MishapKind; at: THREE.Vector3; t: number; dur: number; power: number; flame?: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>[]; size: number};
const DUR: Record<MishapKind, number> = {short: 1.6, fire: 7, explosion: 4, acid: 6, scald: 5, shock: 1.8, break: 2.5, burn: 6};
export interface MishapOpts {
  /** màu chất lỏng (mặc định theo loại sự cố) */
  color?: string;
  /** độ dữ dội 0..1: rót nước vào acid đặc = 1, nghiêng chai đổ ra bàn = 0,25 */
  power?: number;
  /** cháy cho tới khi được dập (`quench`) thay vì tự tàn */
  stay?: boolean;
}

export function mishapFx(k: Kit) {
  const flash = new THREE.PointLight('#FFE2B0', 0, 16);
  k.scene.add(flash);
  const cl = clouds(k);
  // ---- giọt bắn, vết ướt trên bàn
  const dropMat = new THREE.MeshPhysicalMaterial({color: '#DDE9C8', transparent: true, opacity: 0.5, roughness: 0.02, clearcoat: 1, envMapIntensity: 2});
  const NS = 90;
  const splatMat = new THREE.MeshPhysicalMaterial({color: '#DDE9C8', transparent: true, opacity: 0.26, roughness: 0.02, clearcoat: 1, envMapIntensity: 2, depthWrite: false});
  const splats = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2), splatMat, NS);
  splats.frustumCulled = false;
  splats.count = 0;
  k.scene.add(splats);
  let splatN = 0;
  const wet = (p: THREE.Vector3, s: number) => {
    M4.compose(S3.set(p.x, 0.006, p.z).clone(), Q4.identity(), new THREE.Vector3(s * rnd(0.8, 2), s * 0.35, s * rnd(0.8, 2)));
    splats.setMatrixAt(splatN % NS, M4);
    splatN++;
    splats.count = Math.min(splatN, NS);
    splats.instanceMatrix.needsUpdate = true;
  };
  const drops = flying(k, 130, new THREE.SphereGeometry(1, 10, 8), dropMat, true, wet);
  const shardGeo = new THREE.BufferGeometry().setFromPoints([[0, 1, 0], [-0.7, -0.6, 0.05], [0.8, -0.4, 0], [0, 1, -0.08], [-0.7, -0.6, -0.03], [0.8, -0.4, -0.08]].map((v) => new THREE.Vector3(...(v as [number, number, number]))));
  shardGeo.setIndex([0, 1, 2, 3, 5, 4, 0, 3, 1, 1, 3, 4, 1, 4, 2, 2, 4, 5, 2, 5, 0, 0, 5, 3]);
  shardGeo.computeVertexNormals();
  const glass = flying(k, 46, shardGeo, new THREE.MeshPhysicalMaterial({color: '#E4F1FA', transparent: true, opacity: 0.5, roughness: 0.04, clearcoat: 1, envMapIntensity: 2.2, side: THREE.DoubleSide}), false);
  const metal = flying(k, 26, shardGeo, new THREE.MeshStandardMaterial({color: '#A9AFB7', metalness: 0.95, roughness: 0.35, side: THREE.DoubleSide}), false);

  // ---- vũng chất lỏng méo mó, vết ăn sạm bên dưới, bọt trắng khi trung hòa
  const lobes = Array.from({length: 5}, () => [rnd(2, 7) | 0, rnd(0, 6.28), rnd(0.04, 0.11)]);
  const edge = (a: number) => 1 + lobes.reduce((s, [n, ph, amp]) => s + amp * Math.sin(n * a + ph), 0);
  const pg = new THREE.CircleGeometry(1, 96, 0).rotateX(-Math.PI / 2);
  {
    const rings: number[] = [];
    const idx: number[] = [];
    const N = 96;
    // ba vành: tâm phẳng, sườn, mép mỏng (sức căng mặt ngoài làm mép vũng tròn lại)
    for (const [r, y] of [[0, 1], [0.8, 1], [0.94, 0.72], [1, 0]]) for (let i = 0; i <= N; i++) { const a = (i / N) * Math.PI * 2; const e = edge(a) * r; rings.push(Math.cos(a) * e, y, Math.sin(a) * e); }
    for (let r = 0; r < 3; r++) for (let i = 0; i < N; i++) { const a = r * (N + 1) + i; idx.push(a, a + 1, a + N + 1, a + 1, a + N + 2, a + N + 1); }
    pg.setIndex(idx);
    pg.setAttribute('position', new THREE.Float32BufferAttribute(rings, 3));
    pg.deleteAttribute('uv');
    pg.deleteAttribute('normal');
    pg.computeVertexNormals();
  }
  const poolMat = new THREE.MeshPhysicalMaterial({color: '#DDE9C8', transparent: true, opacity: 0.6, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.6, depthWrite: false});
  const pool = new THREE.Mesh(pg, poolMat);
  const etchMat = new THREE.MeshBasicMaterial({color: '#6E5A2A', transparent: true, opacity: 0, depthWrite: false});
  const etch = new THREE.Mesh(pg, etchMat);
  pool.visible = etch.visible = false;
  etch.renderOrder = 1;
  pool.renderOrder = 2;
  k.scene.add(etch, pool);
  const NF = 150;
  const foam = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshPhysicalMaterial({color: '#FBFBF7', roughness: 0.35, transparent: true, opacity: 0.86, clearcoat: 0.6}), NF);
  foam.frustumCulled = false;
  foam.visible = false;
  k.scene.add(foam);
  const fs = Array.from({length: NF}, () => ({a: rnd(0, 6.28), r: Math.sqrt(Math.random()) * 0.92, s: rnd(0.025, 0.075), ph: rnd(0, 6.28)}));
  const S = {pool: 0, poolR: 0, foam: 0, foamTo: 0, acid: false, t: 0};
  const bolts = [0, 1, 2].map((i) => k.line(i ? '#9FC4FF' : '#FFFFFF', i ? 3 : 5, new Array(12 * 3).fill(0)));
  bolts.forEach((b) => ((b.visible = false), k.scene.add(b)));

  const runs: Run[] = [];
  let shake = 0;
  let scale = 1;
  let slowFor = 0;
  let last: {kind: MishapKind; at: THREE.Vector3; o: MishapOpts} | null = null;
  const tint = (c: string) => [dropMat, splatMat, poolMat].forEach((m) => m.color.set(c));

  const go = (kind: MishapKind, at: THREE.Vector3, o: MishapOpts = {}) => {
    const p = at.clone();
    const power = o.power ?? 0.6;
    last = {kind, at: p, o};
    const run: Run = {kind, at: p, t: 0, dur: o.stay ? 1e9 : DUR[kind], power, size: 1};
    runs.push(run);
    flash.position.set(p.x, p.y + 0.8, p.z);
    if (kind === 'short' || kind === 'explosion' || kind === 'shock' || kind === 'break') {
      flash.intensity = kind === 'explosion' ? 110 : 40;
      flash.color.set(kind === 'shock' ? '#BFD8FF' : '#FFE2B0');
    }
    if (kind === 'short') cl.add({k: 2, at: p, n: 90, color: '#FFC46A', size: [0.018, 0.008], life: [0.4, 1.1], speed: 3.6, up: 2.8, g: 6, drag: 0.6}), cl.add({k: 0, at: p, n: 16, color: '#4A4B50', size: [0.12, 0.6], life: [2, 4], speed: 0.35, up: 0.7, a: 0.5});
    if (kind === 'explosion') {
      cl.add({k: 1, at: p, n: 34, color: '#FF9A30', size: [0.2, 0.75], life: [0.35, 0.8], speed: 2.6, up: 2.2, a: 0.95, drag: 3});
      cl.add({k: 2, at: p, n: 80, color: '#FFD27A', size: [0.022, 0.008], life: [0.6, 1.5], speed: 5, up: 4.2, g: 6, drag: 0.5});
      cl.add({k: 0, at: p, n: 42, color: '#E9E8E3', size: [0.25, 1.15], life: [2.5, 5], speed: 1.1, up: 1.1, a: 0.55, drag: 1.2});
      tint(o.color ?? '#EFF3F6');
      drops.throw(p, 70, 2.6, 4, [0.014, 0.04]);
      glass.throw(p, 40, 2.8, 3.4, [0.05, 0.14]);
      shake = 0.55;
    }
    if (kind === 'break') cl.add({k: 2, at: p, n: 50, color: '#FFC46A', size: [0.016, 0.006], life: [0.4, 0.9], speed: 3, up: 2.6, g: 6}), metal.throw(p, 22, 2.4, 3, [0.05, 0.13]), (shake = 0.35);
    if (kind === 'acid' || kind === 'scald') {
      const c = o.color ?? (kind === 'scald' ? '#CFE3EE' : '#D9DFA6');
      tint(c);
      const jet = p.y > 0.4; // sự cố ở miệng ống: phụt lên thành tia; ở mặt bàn: chỉ văng thấp
      drops.throw(p, Math.round(20 + 90 * power), jet ? 0.5 + 1.5 * power : 0.9, jet ? 1.4 + 3.4 * power : 1.1, [0.012, 0.022 + 0.024 * power]);
      cl.add({k: 0, at: p, n: Math.round(6 + 24 * power), color: kind === 'scald' ? '#F4F7F9' : '#EDEFE4', size: [0.1, 0.65], life: [1.4, 3.2], speed: 0.4, up: 0.8 + power, a: 0.45});
      S.acid = kind === 'acid';
      S.poolR = 0.55 + 0.4 * power;
      S.pool = 0.02;
      S.foam = S.foamTo = 0;
      S.t = 0;
      pool.position.set(p.x, 0.004, p.z);
      etch.position.set(p.x, 0.003, p.z);
      pool.rotation.y = etch.rotation.y = rnd(0, 6);
      poolMat.opacity = WET;
      if (jet && power > 0.8) shake = 0.25;
    }
    if (kind === 'fire') {
      run.flame = [0, 1, 2].map(() => {
        const f = flameMesh(1);
        k.scene.add(f);
        return f;
      });
    }
  };
  const drop = (r: Run) => {
    r.flame?.forEach((f) => (k.scene.remove(f), f.geometry.dispose(), f.material.dispose()));
    runs.splice(runs.indexOf(r), 1);
  };

  return {
    /** bắt đầu một sự cố ở vị trí `at` (toạ độ cảnh); sự cố cũ vẫn chạy tiếp cho tới khi hết */
    go,
    /** xem lại sự cố vừa rồi, chậm 4 lần (chỉ hình, không đổi trạng thái thí nghiệm) */
    replay() {
      if (!last) return;
      for (const r of runs.filter((q) => q.kind === last!.kind)) drop(r);
      go(last.kind, last.at, {...last.o, stay: false});
      scale = 0.25;
      slowFor = 4.5;
    },
    /** rắc bột trung hòa: bọt CO₂ trắng nổi lên trên vũng, 0..1 */
    foam(add: number) {
      S.foamTo = Math.min(1, S.foamTo + add);
      return S.foamTo;
    },
    /** lau: vũng, vết ướt, bọt nhạt dần; trả phần còn lại 0..1 */
    wipe(add: number) {
      poolMat.opacity = Math.max(0, poolMat.opacity - WET * add);
      S.foam = S.foamTo = Math.max(0, S.foamTo - add);
      const left = poolMat.opacity / WET;
      splats.count = Math.floor(Math.min(splatN, NS) * left);
      if (left <= 0.01) (S.pool = 0), (splatN = 0), (splats.count = 0), glass.clear();
      return left;
    },
    /** dập lửa bớt đi `add`; trả độ lớn còn lại của ngọn lửa */
    quench(add: number) {
      let left = 0;
      for (const r of [...runs]) {
        if (r.kind !== 'fire') continue;
        r.size = Math.max(0, r.size - add);
        left = Math.max(left, r.size);
        if (r.size <= 0.02) {
          cl.add({k: 0, at: r.at, n: 12, color: '#C9C8C4', size: [0.12, 0.6], life: [1.5, 3], speed: 0.2, up: 0.7, a: 0.5});
          drop(r);
        }
      }
      return left;
    },
    /** hắt nước vào chất lỏng đang cháy: lửa bùng to và lan */
    feed: () => runs.forEach((r) => r.kind === 'fire' && (r.size = Math.min(2.2, r.size + 0.9))),
    puff: cl.add,
    /** giọt đã văng (cảnh hóa dùng để biết có giọt tới mắt) */
    update(real: number) {
      if (slowFor > 0 && (slowFor -= real) <= 0) scale = 1;
      const dt = real * scale;
      for (const r of [...runs]) {
        r.t += dt;
        const f = Math.max(0, 1 - r.t / r.dur);
        const at = r.at;
        const n = (perSec: number) => Math.floor(perSec * dt) + (Math.random() < perSec * dt - Math.floor(perSec * dt) ? 1 : 0);
        if (r.kind === 'short' || r.kind === 'shock') {
          const live = r.t < 1.2 && Math.random() < 0.75;
          bolts.forEach((b, i) => {
            b.visible = live && (i === 0 || Math.random() < 0.6);
            if (!b.visible) return;
            const end = new THREE.Vector3(at.x + rnd(-0.45, 0.45), Math.max(0.03, at.y + rnd(-0.35, 0.3)), at.z + rnd(-0.3, 0.3));
            const pts: number[] = [];
            for (let q = 0; q < 12; q++) {
              const u = q / 11;
              const j = Math.sin(u * Math.PI) * 0.09;
              pts.push(at.x + (end.x - at.x) * u + rnd(-j, j), at.y + (end.y - at.y) * u + rnd(-j, j), at.z + (end.z - at.z) * u + rnd(-j, j));
            }
            setLine(b, pts);
          });
          flash.intensity = Math.max(flash.intensity, live ? 26 : 0);
          if (r.t < 1.2) cl.add({k: 2, at, n: n(50), color: r.kind === 'shock' ? '#CFE0FF' : '#FFC46A', size: [0.015, 0.006], life: [0.2, 0.7], speed: 2.8, up: 2.2, g: 6});
          if (r.kind === 'short') cl.add({k: 0, at, n: n(9 * f), color: '#3F4045', size: [0.1, 0.55], life: [2, 3.5], speed: 0.25, up: 0.7, a: 0.5});
        }
        if (r.kind === 'fire') {
          const grow = Math.min(1, r.t / 0.7) * (r.dur > 1e6 ? 1 : Math.min(1, f * 3)) * r.size;
          r.flame?.forEach((m, i) => {
            m.position.set(at.x + (i - 1) * 0.12 * grow, at.y - 0.06, at.z + (i % 2) * 0.05);
            m.scale.set(0.62 * grow * (i === 1 ? 1.2 : 0.85), (i === 1 ? 1.35 : 0.95) * grow * (0.92 + 0.12 * Math.sin(r.t * 9 + i * 2)), 1);
            m.material.uniforms.t.value = r.t + i * 3.7;
          });
          cl.add({k: 0, at: at.clone().setY(at.y + 1.0 * grow), n: n(13 * grow), color: '#3A3A3C', size: [0.12, 0.8], life: [2, 4], speed: 0.2, up: 0.95, a: 0.42, spread: 0.12});
          cl.add({k: 2, at, n: n(9 * grow), color: '#FFB347', size: [0.012, 0.004], life: [0.6, 1.4], speed: 0.4, up: 1.9, g: -0.4, spread: 0.15});
          flash.intensity = (7 + Math.random() * 7) * grow;
          flash.color.set('#FF9A3C');
        }
        if (r.kind === 'burn') {
          cl.add({k: 0, at, n: n(16 * f + 2), color: r.t < 2 ? '#8D8E92' : '#46474B', size: [0.08, 0.75], life: [2.5, 4.5], speed: 0.18, up: 0.8, a: 0.5});
          if (r.t < 3) cl.add({k: 2, at, n: n(9), color: '#FF8A3C', size: [0.012, 0.004], life: [0.3, 0.8], speed: 0.8, up: 1.3, g: 3});
        }
        if (r.kind === 'acid') cl.add({k: 0, at: S3.set(pool.position.x, 0.05, pool.position.z).clone(), n: n(9 * f), color: '#EEF0E2', size: [0.1, 0.5], life: [1.8, 3.4], speed: 0.12, up: 0.42, a: 0.3, spread: S.poolR * 0.7});
        if (r.kind === 'scald') cl.add({k: 0, at: at.clone().setY(0.05), n: n(16 * f), color: '#F6F9FB', size: [0.1, 0.7], life: [1.5, 3], speed: 0.15, up: 0.7, a: 0.38, spread: 0.5});
        if (r.t >= r.dur) drop(r);
      }
      if (!runs.some((r) => r.kind === 'short' || r.kind === 'shock')) bolts.forEach((b) => (b.visible = false));
      flash.intensity *= Math.exp(-dt * 7);
      if (flash.intensity < 0.05) flash.intensity = 0;
      cl.step(dt);
      drops.step(dt);
      glass.step(dt);
      metal.step(dt);
      // ---- vũng loang, ăn sạm mặt bàn khi còn acid / kiềm chưa trung hòa
      if (S.pool > 0) {
        S.t += dt;
        S.pool += (1 - S.pool) * (1 - Math.exp(-dt * 1.1));
        const R = S.poolR * S.pool;
        pool.scale.set(R, 0.022, R);
        etch.scale.set(R * 1.06, 1, R * 1.06);
        if (S.acid) etchMat.opacity = Math.min(0.42, etchMat.opacity + (S.foamTo < 0.5 ? dt * 0.035 : 0));
      }
      pool.visible = S.pool > 0;
      etch.visible = S.acid && etchMat.opacity > 0.01;
      S.foam += (S.foamTo - S.foam) * (1 - Math.exp(-dt * 3));
      foam.visible = S.foam > 0.01;
      if (foam.visible) {
        fs.forEach((b, i) => {
          const R = S.poolR * S.pool * 0.95;
          const on = i / NF < S.foam ? 1 : 0;
          const s = b.s * on * (0.75 + 0.25 * Math.sin(performance.now() / 160 + b.ph));
          M4.compose(S3.set(pool.position.x + Math.cos(b.a) * b.r * R, 0.02 + s * 0.5, pool.position.z + Math.sin(b.a) * b.r * R).clone(), Q4.identity(), new THREE.Vector3(s, s * 0.8, s));
          foam.setMatrixAt(i, M4);
        });
        foam.instanceMatrix.needsUpdate = true;
      }
      shake *= Math.exp(-dt * 5);
      if (shake > 0.004) k.scene.position.set(rnd(-1, 1) * shake * 0.12, rnd(-1, 1) * shake * 0.1, 0);
      else if (shake) (shake = 0), k.scene.position.set(0, 0, 0);
    },
  };
}
export type MishapFx = ReturnType<typeof mishapFx>;

// ---------------------------------------------------------------- âm thanh tổng hợp (Web Audio), nhỏ và ngắn
let ctx: AudioContext | null = null;
export function mishapSound(kind: MishapKind): void {
  try {
    ctx ??= new AudioContext();
    const t0 = ctx.currentTime;
    const noise = (dur: number, type: BiquadFilterType, freq: number, gain: number, delay = 0) => {
      const buf = ctx!.createBuffer(1, Math.ceil(ctx!.sampleRate * dur), ctx!.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2;
      const src = ctx!.createBufferSource();
      src.buffer = buf;
      const f = ctx!.createBiquadFilter();
      f.type = type;
      f.frequency.value = freq;
      const g = ctx!.createGain();
      g.gain.value = gain;
      src.connect(f).connect(g).connect(ctx!.destination);
      src.start(t0 + delay);
    };
    const tone = (from: number, to: number, dur: number, gain: number, wave: OscillatorType = 'sine') => {
      const o = ctx!.createOscillator();
      o.type = wave;
      o.frequency.setValueAtTime(from, t0);
      o.frequency.exponentialRampToValueAtTime(to, t0 + dur);
      const g = ctx!.createGain();
      g.gain.setValueAtTime(gain, t0);
      g.gain.exponentialRampToValueAtTime(1e-4, t0 + dur);
      o.connect(g).connect(ctx!.destination);
      o.start(t0);
      o.stop(t0 + dur + 0.05);
    };
    if (kind === 'explosion') (noise(1.1, 'lowpass', 500, 0.5), tone(110, 30, 0.9, 0.35));
    else if (kind === 'short') [0, 0.07, 0.19, 0.3].forEach((d) => noise(0.12, 'highpass', 2500, 0.22, d));
    else if (kind === 'fire') noise(1.6, 'lowpass', 900, 0.18);
    else if (kind === 'acid' || kind === 'scald') noise(2, 'highpass', 4200, 0.07);
    else if (kind === 'shock') tone(100, 95, 0.7, 0.12, 'sawtooth');
    else if (kind === 'break') (noise(0.25, 'bandpass', 1800, 0.3), tone(900, 120, 0.2, 0.15, 'square'));
    else noise(1.2, 'bandpass', 1200, 0.1); // burn: lách tách
  } catch {
    /* không có âm thanh: bỏ qua */
  }
}
