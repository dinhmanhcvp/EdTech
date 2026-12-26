import * as THREE from 'three';
import {SPECIES} from '../../utils/lab/chem/species';
import {SETTLE, isMetal, isPrecip, lookOf, type SolidLook} from '../../utils/lab/chem/looks';
import type {Derived} from '../../utils/lab/chem/types';
import {fillProfile, innerR, layerOrder, seatY, type VesselKind} from '../../utils/lab/chem/vessel';

/**
 * Chất bên trong một ống nghiệm / cốc của bàn Hóa 3D, vẽ như thật:
 * - mẩu hóa chất rắn đúng hình (mẩu Na nổi chạy trên mặt nước, phoi Mg, hạt Zn, đinh Fe, lá Cu, viên NaOH, đống bột, tinh thể muối…), nhỏ dần khi phản ứng;
 * - kết tủa vừa sinh làm cả dung dịch đục theo màu kết tủa, hạt / bông kết tủa lơ lửng rồi lắng thành lớp đáy (keo bông dày xốp, vón cục, hạt mịn lắng chặt),
 *   keo lơ lửng (lưu huỳnh keo) không lắng;
 * - bọt khí là bong bóng tròn trong suốt, to dần khi nổi, sủi từ bề mặt mẩu kim loại / đá vôi đang phản ứng;
 * - khí có màu (NO₂, Cl₂…) lấp khoảng trống trên dung dịch và bốc khói mờ ra miệng ống; hơi nước nóng thành làn hơi trắng;
 * - lớp gương bạc bám thành ống khi tráng bạc; vạch khum (meniscus) ở mặt thoáng.
 * Chất lỏng và lớp lắng theo đúng lòng dụng cụ (đáy tròn của ống nghiệm, `utils/lab/chem/vessel.ts`); nhiều kết tủa cùng lúc thì mỗi chất một lớp,
 * một kiểu hạt, một màu riêng. Khí trong cốc hở tản ra theo gió phòng (loãng nhanh, trôi ngang), trong ống hẹp thì đọng lại lâu hơn.
 */

const fillCache = new Map<string, THREE.BufferGeometry>();
/** khối chất lỏng / lớp lắng theo lòng dụng cụ từ y0 tới y1 (mặt trên khum `dip`); lưới dùng chung theo độ cao đã làm tròn */
export function fillGeo(k: VesselKind, y0: number, y1: number, dip = 0): THREE.BufferGeometry {
  const q = (v: number) => Math.round(v * 400) / 400;
  const key = `${k}|${q(y0)}|${q(y1)}|${q(dip)}`;
  let g = fillCache.get(key);
  if (!g) {
    g = new THREE.LatheGeometry(fillProfile(k, q(y0), q(y1), q(dip)).map(([r, y]) => new THREE.Vector2(r, y)), k === 'tube' ? 28 : 40);
    if (fillCache.size > 1500) fillCache.clear();
    fillCache.set(key, g);
  }
  return g;
}
/** một mẩu hóa chất rắn đúng hình (thìa / kẹp ở bàn Hóa cầm đúng mẩu sẽ thả vào ống) */
export function pieceMesh(sp: string, size: number): THREE.Mesh {
  const look = lookOf(sp);
  const metal = isMetal(look);
  const m = new THREE.Mesh(pieceGeo(look, 0), new THREE.MeshStandardMaterial({color: new THREE.Color(SPECIES[sp]?.color ?? '#D8D2C4').multiplyScalar(metal ? 0.7 : 1), metalness: metal ? 0.65 : 0, roughness: metal ? 0.42 : 0.8}));
  m.scale.setScalar(size);
  if (look === 'powder') m.scale.set(size, size * 0.6, size);
  return m;
}

let dotTex: THREE.Texture | null = null;
/** đốm mềm tròn (tâm đặc, mép mờ) cho khói / hơi: thay điểm vuông của PointsMaterial */
export function softDot(): THREE.Texture | null {
  if (dotTex || typeof document === 'undefined') return dotTex;
  const cv = document.createElement('canvas');
  cv.width = cv.height = 64;
  const g = cv.getContext('2d');
  if (!g) return null;
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.45, 'rgba(255,255,255,0.55)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 64, 64);
  dotTex = new THREE.CanvasTexture(cv);
  return dotTex;
}

/** số giả ngẫu nhiên cố định: mẩu và bọt nằm ở chỗ ổn định giữa các khung hình */
const rnd = (i: number) => {
  const a = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return a - Math.floor(a);
};
/** xô lệch đỉnh của hình khối cho mẩu đá / hạt kim loại sần sùi, không tròn trịa */
function rough(geo: THREE.BufferGeometry, amt: number, seed: number): THREE.BufferGeometry {
  const p = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const k = 1 + (rnd(seed + Math.round(p.getX(i) * 97 + p.getY(i) * 61 + p.getZ(i) * 37)) - 0.5) * amt;
    p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k);
  }
  geo.computeVertexNormals();
  return geo;
}
const geoCache = new Map<string, THREE.BufferGeometry>();
/** hình một mẩu theo kiểu, kích thước ~1 (đặt tỉ lệ theo cỡ ống) */
function pieceGeo(look: SolidLook, i: number): THREE.BufferGeometry {
  const key = `${look}${i % 3}`;
  let g = geoCache.get(key);
  if (g) return g;
  switch (look) {
    case 'float-metal':
      g = rough(new THREE.SphereGeometry(0.5, 12, 8).scale(1.2, 0.7, 1), 0.25, i);
      break;
    case 'turnings': {
      // phoi bào: dải kim loại mỏng cuộn xoắn
      const pts = Array.from({length: 24}, (_, t) => new THREE.Vector3(Math.cos(t * 0.7) * 0.35, (t / 23 - 0.5) * 0.9, Math.sin(t * 0.7) * 0.35));
      g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, 0.05, 4, false).scale(1, 1, 1);
      break;
    }
    case 'granule':
      g = rough(new THREE.DodecahedronGeometry(0.5, 0), 0.45, i + 3);
      break;
    case 'nail': {
      const shaft = new THREE.CylinderGeometry(0.06, 0.06, 1.6, 8);
      const head = new THREE.CylinderGeometry(0.16, 0.16, 0.05, 12).translate(0, 0.82, 0);
      const tip = new THREE.ConeGeometry(0.06, 0.16, 8).rotateX(Math.PI).translate(0, -0.88, 0);
      g = mergeAll([shaft, head, tip]);
      break;
    }
    case 'foil':
      g = new THREE.BoxGeometry(0.9, 1.3, 0.02).rotateY(0.3);
      break;
    case 'pellet':
      g = new THREE.SphereGeometry(0.5, 12, 8).scale(1, 0.45, 1);
      break;
    case 'powder':
      // đống bột: nón thấp, mặt lổn nhổn
      g = rough(new THREE.ConeGeometry(1, 0.5, 18, 3), 0.18, i + 7);
      break;
    case 'crystal':
      g = new THREE.BoxGeometry(0.5, 0.5, 0.5).rotateY(i).rotateX(i * 0.7);
      break;
    case 'ice':
      g = new THREE.BoxGeometry(1, 0.8, 1);
      break;
    case 'chunk':
    default:
      g = rough(new THREE.BoxGeometry(1, 0.6, 0.8, 2, 2, 2), 0.3, i + 11);
  }
  geoCache.set(key, g);
  return g;
}
function mergeAll(gs: THREE.BufferGeometry[]): THREE.BufferGeometry {
  // ghép vài hình không chỉ số thành một (đủ cho đinh: thân + mũ + mũi)
  const parts = gs.map((x) => (x.index ? x.toNonIndexed() : x));
  const n = parts.reduce((s, x) => s + x.attributes.position.count, 0);
  const pos = new Float32Array(n * 3);
  let o = 0;
  for (const x of parts) {
    pos.set(x.attributes.position.array as Float32Array, o);
    o += x.attributes.position.count * 3;
  }
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}
/** số mẩu một lần cho vào theo kiểu (đống bột, đinh, lá: một; hạt, tinh thể: nhiều) */
const PIECES: Partial<Record<SolidLook, number>> = {'float-metal': 1, turnings: 3, granule: 4, nail: 1, foil: 1, pellet: 4, powder: 1, crystal: 9, chunk: 2, ice: 2};
/** cỡ mẩu so với bán kính ống */
const SIZE: Partial<Record<SolidLook, number>> = {'float-metal': 0.42, turnings: 0.42, granule: 0.3, nail: 0.32, foil: 0.5, pellet: 0.22, powder: 0.6, crystal: 0.12, chunk: 0.32, ice: 0.5};

const NB = 48; // bọt khí tối đa
const NF = 40; // bông / hạt kết tủa lơ lửng tối đa
const NW = 30; // làn khí / hơi

export interface VesselFx {
  /** gọi mỗi khung hình: `lh` = chiều cao cột chất lỏng, `liquidMat` = vật liệu dung dịch để làm đục theo kết tủa */
  update(moles: Record<string, number>, d: Derived, lh: number, now: number, dt: number, liquidMat: THREE.MeshStandardMaterial): void;
}

/** chất ngoài bảng `SPECIES` (Phòng phản ứng trên bảng dùng công thức bất kì): pha, màu, hình dạng mẩu rắn */
export type SpeciesInfo = (sp: string) => {phase: string; color?: string; look?: SolidLook} | undefined;

export function vesselFx(g: THREE.Group, r: number, h: number, speciesOf: SpeciesInfo = (sp) => SPECIES[sp]): VesselFx {
  const lookFor = (sp: string): SolidLook => speciesOf(sp)?.look ?? lookOf(sp);
  const tube = r < 0.3;
  const dot = softDot();
  // ---- lớp kết tủa ở đáy: thân trụ + mặt trên là vòm lổn nhổn (keo bông thì xốp, cao; hạt mịn thì phẳng, chặt)
  // nhiều kết tủa thì mỗi chất một lớp riêng (tối đa 3), xếp theo tốc độ lắng: vón cục / hạt nặng dưới, keo bông xốp trên
  const kind: VesselKind = tube ? 'tube' : 'beaker';
  const capGeo = rough(new THREE.SphereGeometry(1, 28, 6, 0, Math.PI * 2, 0, Math.PI / 2), 0.08, 5);
  const layers = Array.from({length: 3}, () => {
    const lm = new THREE.MeshStandardMaterial({color: '#E5E7EB', roughness: 1, transparent: true, opacity: 0.95});
    const mesh = new THREE.Mesh(fillGeo(kind, 0, 0.03), lm);
    const top = new THREE.Mesh(capGeo, lm);
    mesh.visible = top.visible = false;
    return {mesh, top, mat: lm};
  });
  // ---- bông / hạt kết tủa lơ lửng
  // mỗi bông / hạt một màu (setColorAt) theo kết tủa của nó: hai kết tủa khác màu cùng lơ lửng thì thấy được cả hai
  const flocMat = new THREE.MeshStandardMaterial({color: '#FFFFFF', roughness: 1, transparent: true, opacity: 0.8, depthWrite: false});
  const flocs = new THREE.InstancedMesh(rough(new THREE.IcosahedronGeometry(1, 0), 0.5, 13), flocMat, NF);
  flocs.frustumCulled = false;
  for (let i = 0; i < NF; i++) flocs.setColorAt(i, new THREE.Color('#FFFFFF'));
  // ---- bọt khí: quả cầu trong suốt có ánh phản chiếu
  const bubMat = new THREE.MeshStandardMaterial({color: '#FFFFFF', roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.5, depthWrite: false});
  const bubs = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), bubMat, NB);
  bubs.frustumCulled = false;
  const bub = Array.from({length: NB}, (_, i) => ({y: -1, x: 0, z: 0, v: 0, s: 0, t: rnd(i) * 2}));
  // ---- khí có màu trong khoảng trống trên dung dịch + làn khí / hơi ở miệng ống
  // khí nặng đọng sát mặt chất lỏng rồi loãng dần lên miệng (đậm ở đáy cột khí, trong suốt ở miệng): độ trong theo đỉnh
  const headMat = new THREE.MeshBasicMaterial({color: '#B45309', transparent: true, opacity: 0, depthWrite: false, vertexColors: true});
  const headGeo = new THREE.CylinderGeometry(r * 0.95, r * 0.95, 1, 24, 4);
  {
    const p = headGeo.attributes.position as THREE.BufferAttribute;
    const c = new Float32Array(p.count * 4);
    for (let i = 0; i < p.count; i++) c.set([1, 1, 1, Math.pow(Math.max(0, 0.5 - p.getY(i)), 2) * 1.4], i * 4);
    headGeo.setAttribute('color', new THREE.BufferAttribute(c, 4));
  }
  const head = new THREE.Mesh(headGeo, headMat);
  // độ trong của từng làn khói theo quãng đã bay (màu đỉnh RGBA): đặc ở miệng, tan dần khi bay xa
  const wispMat = new THREE.PointsMaterial({color: '#FFFFFF', size: tube ? 0.3 : 0.7, sizeAttenuation: true, map: dot, transparent: true, opacity: 0, depthWrite: false, vertexColors: true});
  const wisp = new THREE.Points(
    new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(NW * 3), 3)).setAttribute('color', new THREE.BufferAttribute(new Float32Array(NW * 4).fill(1), 4)),
    wispMat,
  );
  wisp.frustumCulled = false;
  // ---- lớp gương bạc bám thành ống (tráng bạc)
  const coatMat = new THREE.MeshStandardMaterial({color: '#E9ECEF', metalness: 1, roughness: 0.12, transparent: true, opacity: 0, side: THREE.DoubleSide});
  const coat = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.985, r * 0.985, 1, 36, 1, true), coatMat);
  // ---- vạch khum ở mặt thoáng: viền đậm hơn dung dịch chạy quanh thành ống
  const menMat = new THREE.MeshBasicMaterial({color: '#FFFFFF', transparent: true, opacity: 0.35, depthWrite: false});
  const meniscus = new THREE.Mesh(new THREE.TorusGeometry(r * 0.92, tube ? 0.008 : 0.014, 6, 36).rotateX(Math.PI / 2), menMat);
  // ---- mẩu hóa chất rắn
  const pieces = new THREE.Group();
  for (const L of layers) g.add(L.mesh, L.top);
  g.add(flocs, bubs, head, wisp, coat, meniscus, pieces);

  type Piece = {mesh: THREE.Mesh; sp: string; look: SolidLook; base: THREE.Vector3; size: number; spin: number};
  let piecesKey = '';
  let piecesList: Piece[] = [];
  const peak = new Map<string, number>();
  const mats = new Map<string, THREE.MeshStandardMaterial>();
  const matOf = (sp: string, look: SolidLook) => {
    let m = mats.get(sp);
    if (!m) {
      const metal = isMetal(look);
      // kim loại: ánh kim vừa phải (độ bóng cao trong phòng sáng làm mẩu kẽm, sắt trắng loá như bạc)
      m = new THREE.MeshStandardMaterial({color: new THREE.Color(speciesOf(sp)?.color ?? '#D8D2C4').multiplyScalar(metal ? 0.7 : 1), metalness: metal ? 0.65 : 0, roughness: metal ? 0.42 : look === 'ice' || look === 'crystal' ? 0.15 : 0.85, transparent: look === 'ice' || look === 'crystal', opacity: look === 'ice' ? 0.6 : look === 'crystal' ? 0.85 : 1});
      mats.set(sp, m);
    }
    return m;
  };
  const rebuild = (solids: string[]) => {
    pieces.clear();
    piecesList = [];
    solids.forEach((sp, si) => {
      const look = lookFor(sp);
      const n = PIECES[look] ?? 2;
      for (let i = 0; i < n; i++) {
        const size = r * (SIZE[look] ?? 0.3) * (0.8 + 0.4 * rnd(si * 17 + i));
        const mesh = new THREE.Mesh(pieceGeo(look, i), matOf(sp, look));
        mesh.userData.sp = sp; // cảnh bên ngoài đổi màu mẩu (kim loại bám)
        mesh.castShadow = false;
        // rải trên đáy, mỗi chất một góc; đống bột ở giữa
        const a = (si * 2.4 + i * (Math.PI * 2) / n) % (Math.PI * 2);
        const rr = look === 'powder' || n === 1 ? 0 : r * (tube ? 0.3 : 0.45) * (0.5 + 0.5 * rnd(i + si * 5));
        const base = new THREE.Vector3(Math.cos(a) * rr, 0, Math.sin(a) * rr);
        mesh.rotation.set(look === 'nail' ? 0.35 : rnd(i + 3) * 3, rnd(i + 5) * 6, look === 'nail' ? 0.25 : rnd(i + 9) * 3);
        pieces.add(mesh);
        piecesList.push({mesh, sp, look, base, size, spin: rnd(i + si) * 6});
      }
    });
  };
  const col = new THREE.Color();
  const tmp = new THREE.Color();
  const solCol = new THREE.Color();
  const M = new THREE.Matrix4();
  const Q = new THREE.Quaternion();
  const S = new THREE.Vector3();
  const P = new THREE.Vector3();
  const E = new THREE.Euler();
  let shown = 0; // tổng chiều cao các lớp lắng đang hiện
  /** từng kết tủa: chiều cao lớp đang hiện, độ đục do phần chưa lắng (0–1), lượng lần trước (kết tủa mới sinh thì đục lại) */
  const pst = new Map<string, {h: number; cloudy: number; last: number}>();
  const fcol = new THREE.Color();
  let gasAge = 0; // cốc hở: khí đã thoát bao lâu (khí loãng dần theo gió phòng)
  let gasSeen = 0;

  return {
    update(moles, d, lh, now, dt, liquidMat) {
      const t = now / 1000;
      // ---- kết tủa: mỗi chất một lớp lắng, một kiểu hạt (keo bông, vón cục, hạt mịn, keo lơ lửng) và màu riêng
      const all = d.precipitates.filter((p) => isPrecip(lookOf(p.species)) && p.mol > 0);
      const order = layerOrder(all);
      let pm = 0;
      let cloudW = 0;
      let dense = 0; // độ đục theo NỒNG ĐỘ: vài mM hạt mịn chỉ hơi mờ, 10 mM (keo lơ lửng: 2 mM) trở lên thì đục hẳn
      col.setRGB(0, 0, 0);
      for (const p of all) {
        const look = lookOf(p.species);
        const st = SETTLE[look as keyof typeof SETTLE] ?? SETTLE.fine;
        let ps = pst.get(p.species);
        if (!ps) pst.set(p.species, (ps = {h: 0, cloudy: 0, last: 0}));
        if (p.mol > ps.last * 1.02 + 1e-9) ps.cloudy = Math.min(1, ps.cloudy + 0.8); // vừa sinh thêm: đục lại
        ps.last = p.mol;
        if (look === 'colloid') ps.cloudy = 1;
        else ps.cloudy = Math.max(0, ps.cloudy - dt * 0.12 * st.speed);
        const want = look === 'colloid' ? 0 : Math.min(lh > 0 ? lh * 0.7 : 0.3, (0.02 + Math.log10(1 + p.mol * 4e4) * 0.05) * st.bulk * (tube ? 1 : 0.6));
        ps.h += (want * (1 - ps.cloudy * 0.8) - ps.h) * (1 - Math.exp(-dt * 0.8 * Math.max(0.2, st.speed)));
        pm += p.mol;
        // màu đục của dung dịch: theo phần CHƯA lắng của từng kết tủa
        const w = p.mol * ps.cloudy;
        col.add(tmp.set(p.color).multiplyScalar(w));
        cloudW += w;
        dense += (p.mol * 1000) / Math.max(0.1, d.volumeMl) / (look === 'colloid' ? 0.002 : 0.01);
      }
      for (const sp of [...pst.keys()]) if (!all.some((p) => p.species === sp)) pst.delete(sp);
      dense = Math.min(1, dense);
      const cloudy = pm > 0 ? Math.min(1, cloudW / pm) * dense : 0;
      if (cloudW > 0) col.multiplyScalar(1 / cloudW);
      // các lớp lắng chồng lên nhau theo lòng ống (đáy tròn): mỗi lớp là khối tròn xoay giữa hai độ cao, mặt trên lổn nhổn theo kiểu
      shown = 0;
      layers.forEach((L, li) => {
        const o = order[li];
        const h = o ? pst.get(o.species)?.h ?? 0 : 0;
        L.mesh.visible = L.top.visible = !!o && h > 0.003;
        if (!o || !L.mesh.visible) return;
        const y0 = 0.02 + shown;
        const y1 = y0 + h;
        L.mesh.geometry = fillGeo(kind, y0, y1);
        L.mat.color.set(all.find((p) => p.species === o.species)!.color);
        L.mat.opacity = o.look === 'gel' ? 0.82 : 0.97;
        const rr = innerR(kind, y1) * 0.97;
        L.top.position.y = y1 - 0.002;
        L.top.scale.set(rr, Math.max(0.002, o.look === 'gel' ? Math.min(rr * 0.5, h * 0.6) : o.look === 'curd' ? rr * 0.22 : rr * 0.05), rr);
        shown += h;
      });
      if (pm > 0 && lh > 0.01 && cloudW > 0) {
        // hạt đục nằm TRONG dung dịch có màu thì nhuốm màu dung dịch (Mg(OH)₂ trắng trong nước phenolphthalein kiềm: hồng đục, không trắng)
        if (d.color !== '#E0F2FE') col.multiply(tmp.set('#FFFFFF').lerp(solCol.set(d.color), d.colorAlpha));
        liquidMat.color.lerp(col, cloudy * 0.75);
        liquidMat.opacity = Math.max(liquidMat.opacity, Math.min(0.95, 0.35 * dense + cloudy * 0.6));
      }
      // bông / hạt lơ lửng: chia cho từng kết tủa theo lượng chưa lắng; rơi với tốc độ lắng riêng, keo lơ lửng rung tại chỗ
      let fi = 0;
      for (const p of all) {
        const look = lookOf(p.species);
        const st = SETTLE[look as keyof typeof SETTLE] ?? SETTLE.fine;
        const ps = pst.get(p.species)!;
        const share = Math.round(NF * dense * (look === 'colloid' ? 1 : ps.cloudy) * (p.mol / pm));
        const fs = r * (look === 'gel' ? 0.11 : look === 'curd' ? 0.09 : look === 'colloid' ? 0.02 : 0.03);
        fcol.set(p.color);
        for (let j = 0; j < share && fi < NF && lh > 0.02; j++, fi++) {
          const i = fi;
          const u = look === 'colloid' ? rnd(i * 3) : (t * 0.12 * Math.max(0.15, st.speed) + rnd(i)) % 1;
          const y = 0.02 + shown + (1 - u) * Math.max(0, lh - shown - 0.02);
          const rad = innerR(kind, y) * 0.75;
          const jit = look === 'colloid' ? 0.01 * Math.sin(t * 3 + i) : 0;
          P.set(Math.sin(i * 5.3 + t * 0.3) * rad + jit, y, Math.cos(i * 2.9 + t * 0.2) * rad);
          Q.setFromEuler(E.set(i, t * 0.4 + i, 0));
          S.setScalar(fs * (0.6 + 0.8 * rnd(i + 7)));
          M.compose(P, Q, S);
          flocs.setMatrixAt(i, M);
          flocs.setColorAt(i, fcol);
        }
      }
      for (let i = fi; i < NF; i++) {
        M.compose(P.set(0, -5, 0), Q.identity(), S.setScalar(0));
        flocs.setMatrixAt(i, M);
      }
      if (flocs.instanceColor) flocs.instanceColor.needsUpdate = true;
      flocs.instanceMatrix.needsUpdate = true;

      // ---- mẩu hóa chất rắn: đổi danh sách khi có chất rắn mới / tan hết; nhỏ dần theo lượng còn lại
      const solids = Object.keys(moles)
        .filter((sp) => speciesOf(sp)?.phase === 's' && moles[sp] > 1e-7 && !isPrecip(lookFor(sp)) && lookFor(sp) !== 'mirror')
        .sort();
      const key = solids.join('|');
      if (key !== piecesKey) {
        piecesKey = key;
        rebuild(solids);
      }
      // nhiều bột trong một ống nằm chung một đống: tô màu trộn theo lượng, bột sẫm phủ màu mạnh hơn (FeS đen lẫn lưu huỳnh dư vàng)
      const powders = solids.filter((sp) => lookFor(sp) === 'powder');
      let pw = 0;
      col.setRGB(0, 0, 0);
      for (const sp of powders) {
        tmp.set(speciesOf(sp)?.color ?? '#D8D2C4');
        const w = moles[sp] * (tmp.r + tmp.g + tmp.b < 0.6 ? 4 : 1);
        col.add(tmp.multiplyScalar(w));
        pw += w;
      }
      if (pw > 0) for (const sp of powders) matOf(sp, 'powder').color.copy(col).multiplyScalar(1 / pw);
      const surface = 0.02 + Math.max(lh, 0);
      const floor = 0.02 + shown;
      for (const pc of piecesList) {
        const mol = moles[pc.sp] ?? 0;
        const pk = Math.max(peak.get(pc.sp) ?? 0, mol);
        peak.set(pc.sp, pk);
        const k = pk > 0 ? Math.cbrt(mol / pk) : 0;
        pc.mesh.visible = k > 0.05;
        const sz = pc.size * Math.max(0.05, k);
        pc.mesh.scale.setScalar(pc.look === 'powder' ? sz : sz);
        if (pc.look === 'powder') pc.mesh.scale.set(sz, sz * 0.6, sz);
        if (pc.look === 'float-metal' && lh > 0.02) {
          // sodium nổi, chạy vòng trên mặt nước khi đang phản ứng, nhỏ dần thành giọt tròn
          const run = d.bubbles > 0.05 ? t * 2.6 : 0;
          pc.mesh.position.set(Math.cos(run + pc.spin) * r * 0.45, surface - sz * 0.25, Math.sin(run + pc.spin) * r * 0.45);
          pc.mesh.rotation.y = run * 2;
        } else if (pc.look === 'ice' && lh > 0.02) {
          pc.mesh.position.set(pc.base.x, surface - sz * 0.35 + 0.006 * Math.sin(t + pc.spin), pc.base.z);
        } else {
          // đáy tròn của ống nghiệm: mẩu nằm lệch tâm phải nằm cao hơn, chỗ lòng ống đủ rộng cho cả mẩu
          const rho = Math.hypot(pc.base.x, pc.base.z) + sz * (pc.look === 'powder' ? 0.6 : 0.45);
          const seat = Math.max(floor, seatY(kind, Math.min(rho, innerR(kind, 1) * 0.98)));
          pc.mesh.position.set(pc.base.x, seat + sz * (pc.look === 'nail' || pc.look === 'foil' ? 0.7 : pc.look === 'powder' ? 0.15 : 0.35), pc.base.z);
        }
      }

      // ---- bọt khí: sủi từ mặt mẩu chất rắn đang phản ứng (nếu có), không thì từ đáy; to dần và lắc lư khi nổi, vỡ ở mặt thoáng
      const nb = lh > 0.02 ? Math.round(d.bubbles * NB) : 0;
      const srcs = piecesList.filter((pc) => pc.mesh.visible);
      const bs = r * (tube ? 0.07 : 0.045);
      for (let i = 0; i < NB; i++) {
        const b = bub[i];
        if (i < nb) {
          if (b.y < 0 || b.y > lh) {
            // sinh bọt mới (lệch pha để không nổi đồng loạt)
            b.t -= dt;
            if (b.t <= 0) {
              const src = srcs.length ? srcs[i % srcs.length].mesh.position : null;
              b.x = (src ? src.x : Math.sin(i * 7.1) * r * 0.45) + (rnd(i + t) - 0.5) * r * 0.25;
              b.z = (src ? src.z : Math.cos(i * 3.3) * r * 0.45) + (rnd(i * 2 + t) - 0.5) * r * 0.25;
              b.y = src ? Math.min(lh - 0.01, src.y) : Math.max(floor, seatY(kind, Math.hypot(b.x, b.z) + 0.01)) - 0.02;
              b.v = 0.25 + rnd(i + 1) * 0.3;
              b.s = 0.5 + rnd(i + 2) * 0.7;
              b.t = rnd(i + t) * 0.6 / Math.max(0.2, d.bubbles);
            }
          } else {
            b.y += b.v * dt;
            b.v += dt * 0.25; // nổi nhanh dần
          }
        } else b.y = -1;
        const on = b.y >= 0 && b.y <= lh;
        const grow = on ? 1 + (b.y / Math.max(0.05, lh)) * 0.5 : 0;
        M.compose(P.set(b.x + Math.sin(t * 9 + i) * r * 0.03, on ? 0.02 + b.y : -5, b.z), Q.identity(), S.setScalar(on ? bs * b.s * grow : 0));
        bubs.setMatrixAt(i, M);
      }
      bubs.instanceMatrix.needsUpdate = true;

      // ---- khí có màu: lấp khoảng trống phía trên dung dịch, khói mờ màu đó thoát ra miệng ống
      let gasColor: string | null = null;
      let gasMol = 0;
      for (const [sp, mol] of Object.entries(moles)) {
        const si = speciesOf(sp);
        if (si?.phase === 'g' && si.color && mol > gasMol) {
          gasColor = si.color;
          gasMol = mol;
        }
      }
      const top = 0.02 + Math.max(0, lh);
      // cốc miệng rộng: khí thoát ra và bị gió phòng cuốn đi — chỉ còn lớp mỏng sát mặt chất lỏng, loãng dần nếu không sinh thêm;
      // ống nghiệm miệng hẹp: khí nặng đọng lại đầy khoảng trống phía trên
      if (gasMol > gasSeen * 1.05 + 1e-9) gasAge = 0;
      else gasAge += dt;
      gasSeen = gasMol;
      const thin = tube ? 1 : Math.max(0.15, Math.exp(-gasAge / 6));
      const space = h - top;
      head.visible = !!gasColor && gasMol > 1e-7 && space > 0.02;
      if (head.visible) {
        headMat.color.set(gasColor!);
        headMat.opacity = Math.min(0.32, 0.08 + gasMol * 2000) * (tube ? 1 : 0.6 * thin);
        const hh = tube ? space : Math.min(space, 0.06 + 0.14 * thin);
        head.scale.y = hh;
        head.position.y = top + hh / 2;
      }
      const hot = d.temp >= 85;
      const want = d.bubbles > 0.12 || hot || gasMol > 1e-7;
      const wp = wisp.geometry.attributes.position as THREE.BufferAttribute;
      const wc = wisp.geometry.attributes.color as THREE.BufferAttribute;
      const rise = tube ? 0.8 : 1.1;
      for (let q = 0; q < NW; q++) {
        const u = (t / (tube ? 2.4 : 1.8) + q / NW) % 1;
        // ống hẹp: làn khói lên thẳng, loe nhẹ; cốc rộng: khí tràn ra cả miệng cốc, bị gió phòng đẩy ngang và xoáy, tan nhanh
        const spread = tube ? r * (0.4 + 1.4 * u) : r * (0.5 + 0.9 * u) + u * u * 0.5;
        const drift = tube ? u * 0.15 : u * 0.9 + 0.12 * Math.sin(t * 1.3 + q);
        wp.setXYZ(q, Math.sin(q * 3.7 + t * 0.7) * spread + drift, want ? h - 0.02 + u * rise : -5, Math.cos(q * 2.1 + t * 0.5) * spread + (tube ? 0 : 0.25 * u * Math.sin(t * 0.9 + q * 1.7)));
        wc.setW(q, Math.pow(1 - u, tube ? 1.2 : 2.2));
      }
      wp.needsUpdate = true;
      wc.needsUpdate = true;
      wispMat.size = tube ? 0.3 : 0.55 + 0.25 * (1 - thin);
      wispMat.color.set(gasColor ?? '#FFFFFF');
      wispMat.opacity = gasColor ? Math.min(0.26, 0.08 + gasMol * 1500) * (tube ? 1 : 0.5 + 0.5 * thin) : hot ? 0.18 : 0.1 * d.bubbles;

      // ---- gương bạc: bám thành trong ống tới mức chất lỏng đã chạm
      const ag = moles['Ag-mirror'] ?? 0;
      coat.visible = ag > 1e-8;
      if (coat.visible) {
        coatMat.opacity = Math.min(0.95, ag / 3e-5);
        const ch = Math.max(0.12, lh);
        coat.scale.y = ch;
        coat.position.y = 0.02 + ch / 2;
      }
      // ---- vạch khum ở mặt thoáng
      meniscus.visible = lh > 0.02;
      meniscus.position.y = 0.02 + lh;
      meniscus.scale.setScalar(Math.max(0.05, innerR(kind, 0.02 + lh) / (r * 0.92)));
      menMat.color.copy(liquidMat.color).lerp(tmp.set('#FFFFFF'), 0.35);
      menMat.opacity = 0.25 + liquidMat.opacity * 0.4;
    },
  };
}
