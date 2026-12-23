import * as THREE from 'three';

/** Viền sáng quanh vật đang trỏ / đang cầm (vỏ lưới phồng theo pháp tuyến, vẽ mặt sau): thay cho vòng tròn treo trên dụng cụ. Gọi `want` mỗi khung, `step` cuối khung. */
export function rimLight() {
  const all = new Map<THREE.Object3D, {mat: THREE.MeshBasicMaterial; glass: THREE.ShaderMaterial; a: number}>();
  const now = new Set<THREE.Object3D>();
  const make = (o: THREE.Object3D) => {
    const mat = new THREE.MeshBasicMaterial({color: '#FFE2A8', side: THREE.BackSide, transparent: true, opacity: 0, depthWrite: false});
    mat.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normalize(normal) * 0.014;');
    };
    // thủy tinh, chất lỏng: chỉ sáng ở mép (góc nhìn sượt), để bên trong vẫn nhìn xuyên được
    const glass = new THREE.ShaderMaterial({
      uniforms: {a: {value: 0}},
      transparent: true,
      depthWrite: false,
      vertexShader: 'varying vec3 n; varying vec3 v; void main() { vec4 p = modelViewMatrix * vec4(position, 1.0); n = normalize(normalMatrix * normal); v = normalize(-p.xyz); gl_Position = projectionMatrix * p; }',
      fragmentShader: 'uniform float a; varying vec3 n; varying vec3 v; void main() { gl_FragColor = vec4(1.0, 0.89, 0.66, a * pow(1.0 - abs(dot(normalize(n), normalize(v))), 2.5)); }',
    });
    const src: THREE.Mesh[] = [];
    o.traverse((q) => (q as THREE.Mesh).isMesh && !q.userData.rim && src.push(q as THREE.Mesh));
    for (const m of src) {
      if (!m.geometry.attributes.normal) continue;
      const own = Array.isArray(m.material) ? m.material[0] : m.material;
      const shell = new THREE.Mesh(m.geometry, own.transparent ? glass : mat);
      shell.userData.rim = true;
      shell.raycast = () => undefined;
      shell.castShadow = false;
      m.add(shell);
    }
    const e = {mat, glass, a: 0};
    all.set(o, e);
    return e;
  };
  return {
    want: (o: THREE.Object3D | null | undefined) => void (o && now.add(o)),
    step(dt: number) {
      for (const o of now) if (!all.has(o)) make(o);
      for (const [o, e] of all) {
        e.a += ((now.has(o) ? 1 : 0) - e.a) * (1 - Math.exp(-dt * 14));
        e.mat.opacity = 0.9 * e.a;
        e.glass.uniforms.a.value = 0.9 * e.a;
        e.mat.visible = e.glass.visible = e.a > 0.02;
      }
      now.clear();
    },
  };
}

/** Đèn rọi chỗ làm (như đèn mổ, đèn bàn chĩa vào mẫu): quầng sáng mềm trên chính bề mặt mẫu, trượt êm từ chỗ này sang chỗ kia. Thay cho vòng tròn chỉ chỗ. */
export function workLight(scene: THREE.Object3D, radius = 0.2, power = 38) {
  const L = new THREE.SpotLight('#FFF1D0', 0, 9, 0.1, 1, 2);
  scene.add(L, L.target);
  let lit = 0;
  let r = radius;
  const to = new THREE.Vector3();
  let on = false;
  return {
    aim(p: THREE.Vector3 | null, rad = radius) {
      on = !!p;
      if (!p) return;
      to.copy(p);
      r = rad;
      if (lit < 0.05) L.target.position.copy(to);
    },
    step(dt: number) {
      lit += ((on ? 1 : 0) - lit) * (1 - Math.exp(-dt * 6));
      L.target.position.lerp(to, 1 - Math.exp(-dt * 9));
      L.position.copy(L.target.position).add(UP);
      L.angle = Math.atan((r * 1.7) / UP.length());
      L.intensity = power * lit;
    },
  };
}
const UP = new THREE.Vector3(0.25, 3, 0.5);
