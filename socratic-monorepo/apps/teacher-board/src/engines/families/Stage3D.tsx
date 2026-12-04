'use client';

import React, {useEffect, useRef, useState} from 'react';
import * as THREE from 'three';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {LineMaterial} from 'three/examples/jsm/lines/LineMaterial.js';
import {LineSegments2} from 'three/examples/jsm/lines/LineSegments2.js';
import {LineSegmentsGeometry} from 'three/examples/jsm/lines/LineSegmentsGeometry.js';
import type {P, S} from '../../utils/presets/types';
import {warm} from './labParts';

/** một dòng của thẻ thông tin: h = tiêu đề, kv = cặp tên–giá trị, eq = phương trình (chữ đơn cách), p = câu thường, warn = cảnh báo */
export type CardRow = {t: 'h' | 'kv' | 'eq' | 'p' | 'warn'; a: string; b?: string; c?: string};

export interface View3 {
  p: P;
  t: number;
  s: S;
}
export type FatLine = LineSegments2 & {material: LineMaterial};
export interface Arrow3 {
  obj: THREE.Group;
  /** đặt mũi tên từ a tới b (toạ độ của nhóm cha); quá ngắn thì ẩn */
  set(a: THREE.Vector3, b: THREE.Vector3): void;
}
export interface Kit {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  controls: OrbitControls;
  night: boolean;
  /** nhóm theo hệ trục toán học (z hướng lên): (x, y, z) của bài toán → (x, z, −y) của three */
  zUp(): THREE.Group;
  /** nét dày tính theo px màn hình; `segments` = các đoạn rời (cứ hai điểm một đoạn) */
  line(color: string, width: number, pts?: number[], segments?: boolean): FatLine;
  arrow(color: string, radius?: number): Arrow3;
  /** nhãn HTML bám theo một điểm 3D; gọi với null để ẩn. `parent` = nhóm chứa điểm (để đổi về toạ độ thế giới) */
  /** `ay` (tuỳ chọn): điểm neo theo chiều cao nhãn — 0,5 = tâm nhãn nằm đúng điểm (nhãn có nét dẫn); bỏ trống = nhãn nổi phía trên điểm */
  label(text: string, color?: string, plain?: boolean, size?: number, ay?: number): (at: THREE.Vector3 | null, parent?: THREE.Object3D, text?: string) => void;
  /** thẻ thông tin nhiều dòng bám theo một điểm 3D (tính chất chất, phản ứng đang xảy ra); gọi với at = null để ẩn, `rows` để đổi nội dung */
  card(color?: string): (at: THREE.Vector3 | null, rows?: CardRow[]) => void;
  /** chú thích góc trên trái: dòng đầu đậm */
  caption(text: string): void;
  /** đăng ký vật có thể chạm chọn (nhóm cha mang id); `lowPriority`: chỉ được chọn khi không trúng vật nào khác (màng tế bào bao ngoài) */
  pick(obj: THREE.Object3D, id: string, lowPriority?: boolean): void;
  /**
   * Cho kéo một vật bằng chuột, bút hay ngón tay: trong lúc kéo máy quay không xoay. `onMove` nhận điểm thế giới nằm trên mặt phẳng
   * hướng về máy quay đi qua điểm chạm; `onEnd` gọi khi nhả (kể cả thả vào đâu thì `pt` là điểm thả). Trả hàm huỷ đăng ký.
   */
  drag(obj: THREE.Object3D, spec: {plane?: THREE.Plane; onStart?: () => void; onMove: (pt: THREE.Vector3) => void; onEnd?: (pt: THREE.Vector3) => void}): () => void;
  /** đẩy giá trị về bảng điều khiển (thanh trượt hoặc lựa chọn); SceneLab chặn theo min/max/bước của thanh trượt */
  set(key: string, value: number | string): void;
}
type Rect = {left: number; top: number; right: number; bottom: number};
const area = (r: Rect) => Math.max(0, r.right - r.left) * Math.max(0, r.bottom - r.top);
const overlap = (a: Rect, b: Rect) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
const moved = (r: Rect, dx: number, dy: number): Rect => ({left: r.left + dx, right: r.right + dx, top: r.top + dy, bottom: r.bottom + dy});
/**
 * Nhãn và thẻ nổi không được đè lên nhau hay tràn ra ngoài khung: giữ trong khung nhìn (cách mép 4 px); nhãn đè lên nhãn đã đặt thì nhích xuống ngay dưới,
 * không còn chỗ thì tạm ẩn khung hình này. Thẻ (tính chất, phản ứng) được đặt trước nhãn; giữa các nhãn, nhãn tạo trước được ưu tiên.
 */
/**
 * Lõi xếp nhãn (thuần số, không chạm DOM): `B` là khung, `taken` là vùng giao diện cố định, `items` là hộp bao từng nhãn ở chỗ chiếu.
 * Trả độ dời (dx, dy) hoặc `hide` cho từng nhãn theo đúng thứ tự `items`.
 */
export function layoutLabels(B: Rect, taken0: Rect[], items: {r: Rect; card?: boolean}[]): {dx: number; dy: number; hide: boolean}[] {
  const taken = [...taken0];
  const out = items.map(() => ({dx: 0, dy: 0, hide: false}));
  const order = items.map((_, i) => i).sort((a, b) => Number(!!items[b].card) - Number(!!items[a].card));
  for (const i of order) {
    const r = items[i].r;
    if (r.right - r.left <= 0) continue;
    let dx = 0;
    let dy = 0;
    if (r.top < B.top + 4) dy = B.top + 4 - r.top;
    if (r.bottom + dy > B.bottom - 4) dy = B.bottom - 4 - r.bottom;
    if (r.left < B.left + 4) dx = B.left + 4 - r.left;
    if (r.right + dx > B.right - 4) dx = B.right - 4 - r.right;
    let q = moved(r, dx, dy);
    const hit = (x: Rect) => taken.find((t) => overlap(t, x) > 0.3 * Math.min(area(t), area(x)));
    let t = hit(q);
    if (t) {
      const q2 = moved(q, 0, t.bottom + 2 - q.top);
      if (!hit(q2) && q2.bottom <= B.bottom - 4) {
        dy += q2.top - q.top;
        q = q2;
        t = undefined;
      }
    }
    if (t) {
      out[i].hide = true;
      continue;
    }
    out[i] = {dx, dy, hide: false};
    taken.push(q);
  }
  return out;
}

/**
 * Nhãn và thẻ nổi không được đè lên nhau hay tràn ra ngoài khung: giữ trong khung nhìn (cách mép 4 px); nhãn đè lên nhãn đã đặt thì nhích xuống ngay dưới,
 * không còn chỗ thì tạm ẩn khung hình này. Thẻ (tính chất, phản ứng) được đặt trước nhãn; giữa các nhãn, nhãn tạo trước được ưu tiên.
 * Bản đọc DOM (dùng trong kiểm thử và nơi không có kích thước đệm); cảnh 3D dùng `layoutLabels` với kích thước đã đệm để không ép tính bố cục mỗi khung.
 */
export function declutter(box: HTMLElement, shown: {el: HTMLElement; card?: boolean}[]): void {
  const B = box.getBoundingClientRect();
  if (!B.width) return; // môi trường không có bố cục (kiểm thử)
  const taken: Rect[] = Array.from(document.querySelectorAll('[data-avoid-labels]')).map((e) => e.getBoundingClientRect()).filter((r) => r.width > 0);
  const res = layoutLabels(B, taken, shown.map((L) => ({r: L.el.getBoundingClientRect(), card: L.card})));
  shown.forEach((L, i) => {
    const {dx, dy, hide} = res[i];
    if (hide) {
      L.el.style.opacity = '0';
      L.el.dataset.crowd = '1'; // bị ẩn vì chật chỗ (dò lỗi bố cục đọc thuộc tính này)
      return;
    }
    delete L.el.dataset.crowd;
    if (dx) L.el.style.left = `calc(${L.el.style.left} + ${dx}px)`;
    if (dy) L.el.style.top = `calc(${L.el.style.top} + ${dy}px)`;
  });
}

export interface SceneDef {
  /** nền trời đêm, không sàn, không đèn mặc định (cảnh tự đặt đèn) */
  night?: boolean;
  /** sàn hứng bóng đổ; máy quay không chui xuống dưới sàn */
  floor?: boolean;
  /** bỏ lưới sàn (vật thể lơ lửng: cơ quan, tế bào) */
  noGrid?: boolean;
  /** phòng thực hành ảo: nền tối, góc nhìn rộng, không lưới; cảnh tự dựng phòng (`labRoom`) */
  room?: boolean;
  /** phòng sáng (phòng thí nghiệm có cửa sổ, đèn trần): nền và sương màu kem thay cho nền tối; bỏ trống = phòng tối (quang học, phòng mổ, phòng đọc phim) */
  bright?: boolean;
  dist: number;
  target?: [number, number, number];
  /** góc ngang, góc cao (độ) lấy từ thanh trượt: đổi thì đặt lại máy quay, sau đó người dùng vẫn kéo tự do */
  orbit?: (v: View3) => [number, number];
  setup: (k: Kit) => (v: View3) => void;
  /** cần bộ đệm stencil (nắp lát cắt kín khi cắt bằng mặt phẳng): mặc định tắt cho nhẹ */
  stencil?: boolean;
  /** hậu kỳ riêng của cảnh (thay cho vẽ thẳng ra màn hình); không khai báo thì giữ đường vẽ cũ */
  post?: (renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera) => {render(): void; setSize(w: number, h: number): void; dispose(): void};
}

const rad = (d: number) => (d * Math.PI) / 180;
const UP = new THREE.Vector3(0, 1, 0);

/** Ghi điểm vào nét dày (đường gấp khúc hoặc các đoạn rời tùy lúc tạo). Cùng số điểm thì ghi tại chỗ: setPositions mỗi khung hình sẽ rò bộ đệm GPU. */
export function setLine(o: FatLine, pts: number[]): void {
  let flat = pts;
  if (o.userData.poly) {
    flat = [];
    for (let i = 0; i + 5 < pts.length; i += 3) flat.push(pts[i], pts[i + 1], pts[i + 2], pts[i + 3], pts[i + 4], pts[i + 5]);
  }
  const cur = (o.geometry.attributes.instanceStart as THREE.InterleavedBufferAttribute | undefined)?.data;
  if (cur && cur.array.length === flat.length) {
    (cur.array as Float32Array).set(flat);
    cur.needsUpdate = true;
  } else {
    o.geometry.dispose();
    o.geometry = new LineSegmentsGeometry().setPositions(flat);
  }
}

/**
 * Sân khấu 3D dùng chung (three.js) cho các template có vật thể không gian: ánh sáng studio, bóng đổ mềm, sàn lưới mờ dần,
 * kéo để xoay, lăn để phóng, nhãn HTML bám điểm 3D. Mỗi cảnh chỉ khai báo vật thể và hàm cập nhật theo (tham số, thời gian).
 * Không tạo được WebGL thì gọi `onFail` để SceneLab quay về bản SVG.
 */
/** chất lượng đồ họa dùng chung trong phiên: 0 = theo màn hình (tối đa 2×); hạ dần khi máy không theo kịp 30 khung/giây */
const QUALITY = {ratio: 0, shadows: true};
/** Bề rộng (px) bên phải bị bảng điều khiển che: cảnh được thu nhỏ vào phần còn trống bên trái để không dụng cụ nào nằm dưới bảng. */
export const StageShift = React.createContext(0);

/** Câu gợi ý thao tác theo loại con trỏ: bảng tương tác / điện thoại không có bánh xe chuột, phóng to bằng chụm hai ngón (OrbitControls hỗ trợ sẵn). */
export function stageHint(touch: boolean): string {
  return touch ? 'Vuốt để xoay · chụm hai ngón để phóng · kéo vật có chấm cam để thao tác' : 'Kéo nền để xoay · lăn chuột để phóng · kéo vật có chấm cam để thao tác';
}

/** Phần tử nhãn tối thiểu để dò chạm (DOM thật, hoặc đối tượng giả trong test). */
export interface LabelLike {
  textContent: string | null;
  scrollWidth: number;
  clientWidth: number;
  style: {opacity: string};
  getBoundingClientRect(): {left: number; top: number; right: number; bottom: number};
}
/**
 * Nhãn 3D dài hơn khung bị cắt bằng "…" (C3). Chạm đúng nhãn đó (không kéo) thì trả về toàn văn để hiện ở dải trên cảnh.
 * Nhãn không bắt chuột (pointer-events-none, để kéo xoay cảnh không bị chặn) nên dò bằng khung chữ nhật; nhãn đang ẩn hoặc không bị cắt thì bỏ qua.
 */
export function truncatedLabelAt(els: ArrayLike<LabelLike>, x: number, y: number, pad = 6): string | null {
  for (let i = els.length - 1; i >= 0; i--) {
    const e = els[i];
    if (e.style.opacity === '0' || e.scrollWidth <= e.clientWidth + 1) continue;
    const r = e.getBoundingClientRect();
    if (x >= r.left - pad && x <= r.right + pad && y >= r.top - pad && y <= r.bottom + pad) return (e.textContent ?? '').trim() || null;
  }
  return null;
}

/**
 * Nhãn bị ẩn vì chật chỗ (khung hẹp như điện thoại: `layoutLabels` ẩn nhãn đè nhau): chạm gần điểm neo của nó (trong `r` px) thì trả tên nhãn gần nhất.
 * `items` là các nhãn đang bị ẩn kèm toạ độ màn hình của điểm neo (cùng hệ toạ độ với điểm chạm).
 */
export function nearestHiddenLabel(items: {text: string; x: number; y: number}[], px: number, py: number, r = 32): string | null {
  let best: string | null = null;
  let bd = r;
  for (const it of items) {
    const d = Math.hypot(it.x - px, it.y - py);
    if (d <= bd && it.text.trim()) {
      bd = d;
      best = it.text.trim();
    }
  }
  return best;
}

export const Stage3D: React.FC<View3 & {def: SceneDef; onFail: () => void; onPick?: (id: string | null) => void; onHover?: (id: string | null) => void; onSet?: (key: string, value: number | string) => void; fill?: boolean; tall?: boolean}> = ({def, p, t, s, onFail, onPick, onHover, onSet, fill, tall}) => {
  /** bộ phận đang nằm dưới con trỏ (chỉ báo khi đổi): cho tập bản đồ giải phẫu tô sáng và hiện tên khi rê qua */
  const hovRef = useRef<string | null>(null);
  const hovAt = useRef(0);
  const shiftRef = useRef(0);
  const redoRef = useRef<(() => void) | null>(null);
  shiftRef.current = React.useContext(StageShift);
  useEffect(() => redoRef.current?.(), [shiftRef.current]);
  const box = useRef<HTMLDivElement>(null);
  const cap = useRef<HTMLDivElement>(null);
  const pickAt = useRef<((x: number, y: number) => string | null) | null>(null);
  const hiddenAt = useRef<((x: number, y: number) => string | null) | null>(null);
  const down = useRef<[number, number]>([0, 0]);
  // con trỏ chính là ngón tay (bảng tương tác, điện thoại): đổi câu gợi ý; chạm thật lần đầu cũng chuyển sang lời cho cảm ứng
  const [touch, setTouch] = useState(false);
  // toàn văn của nhãn bị cắt "…" vừa được chạm; tự ẩn sau vài giây
  const [full, setFull] = useState<{text: string; x: number; y: number; w: number} | null>(null);
  const fullTimer = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => () => clearTimeout(fullTimer.current), []);
  useEffect(() => {
    if (typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches) setTouch(true);
  }, []);
  const setRef = useRef(onSet);
  setRef.current = onSet;
  const live = useRef({p, t, s, at: 0});
  live.current = {p, t, s, at: typeof performance !== 'undefined' ? performance.now() : 0};
  const night = !!def.night;
  const dark = night || !!def.room;

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({antialias: true, stencil: !!def.stencil});
      // vật liệu có `clippingPlanes` riêng (cắt lớp cơ quan) chỉ có tác dụng khi bật cắt cục bộ
      renderer.localClippingEnabled = true;
      // bản chạy thật không đọc lại trạng thái biên dịch shader: lệnh đọc đó chặn luồng chính tới khi GPU dịch xong (giật 100–200 ms khi vật mới hiện)
      renderer.debug.checkShaderErrors = process.env.NODE_ENV !== 'production';
    } catch {
      onFail();
      return;
    }
    // màn hình mật độ cao (DPR 2–3): vẽ ở ×1,5 là đủ nét cho cảnh 3D có khử răng cưa, mà ít điểm ảnh hơn ×2 tới 44 %
    renderer.setPixelRatio(QUALITY.ratio || Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.shadowMap.enabled = QUALITY.shadows;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.domElement.style.cssText = 'display:block;width:100%;height:100%;touch-action:none';
    el.prepend(renderer.domElement);

    const scene = new THREE.Scene();
    const bg = night ? '#0B0E2A' : def.room ? (def.bright ? '#DCD8CE' : '#0E1030') : '#EEEAE0';
    scene.background = new THREE.Color(bg);
    const pmrem = new THREE.PMREMGenerator(renderer);
    if (night) {
      // sao nền: vị trí cố định theo hạt giống để không nhấp nháy giữa các lần mở
      const pos = Array.from({length: 240}, (_, i) => {
        const a = Math.sin(i * 12.9898) * 43758.5453;
        const b = Math.sin(i * 78.233) * 12345.6789;
        const th = (a - Math.floor(a)) * 2 * Math.PI;
        const y = (b - Math.floor(b)) * 2 - 1;
        const r = Math.sqrt(1 - y * y) * 40;
        return [r * Math.cos(th), y * 40, r * Math.sin(th)];
      }).flat();
      scene.add(new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)), new THREE.PointsMaterial({color: '#E8E6F5', size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0.7})));
    } else {
      scene.fog = def.bright ? new THREE.Fog(bg, def.dist * 1.2, def.dist * 3.0) : new THREE.Fog(bg, def.dist * 1.6, def.dist * 3.2);
      scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      // phòng thí nghiệm sáng (chỉ các cảnh /lab): đèn chính mạnh, ánh sáng tản và phản xạ môi trường yếu hơn, phơi sáng 0,9 —
      // bóng đổ rõ, vật có khối, tường và tủ không cháy trắng (trước: đèn tản 0,7 làm cả cảnh bạc màu, bóng gần như mất)
      const lab = !!def.room && !!def.bright;
      const sun = new THREE.DirectionalLight('#FFF6E8', lab ? 2.8 : def.room ? 1.5 : 2.2);
      sun.position.set(2.5, 4.5, 3.5);
      sun.castShadow = true;
      sun.shadow.mapSize.set(1024, 1024);
      sun.shadow.radius = lab ? 3 : 5;
      const sh = def.room ? 5 : 3;
      Object.assign(sun.shadow.camera, {left: -sh, right: sh, top: sh, bottom: -sh, near: 0.5, far: 14});
      scene.add(sun, new THREE.HemisphereLight('#FFFFFF', '#D8D2C4', def.room ? (def.bright ? 0.3 : 0.25) : 0.5));
      if (lab) {
        scene.environmentIntensity = 0.5;
        renderer.toneMappingExposure = 0.9;
      }
      if (!def.noGrid && !def.room) scene.add(new THREE.GridHelper(24, 48, '#CFC8B8', '#DDD7C9'));
      if (def.floor && !def.room) {
        const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({opacity: 0.22}));
        floor.rotation.x = -Math.PI / 2;
        floor.receiveShadow = true;
        scene.add(floor);
      }
    }

    const camera = new THREE.PerspectiveCamera(def.room ? 45 : 30, 560 / 340, 0.1, 120);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false;
    controls.minDistance = def.dist * 0.45;
    controls.maxDistance = def.dist * 2.4;
    if (def.floor) controls.maxPolarAngle = Math.PI / 2 - 0.05;
    controls.target.set(...(def.target ?? [0, 0, 0]));
    const place = (az: number, e: number) => {
      const d = camera.position.distanceTo(controls.target);
      const dd = d > 0.01 && d < 100 ? d : def.dist;
      const c = controls.target;
      camera.position.set(c.x + dd * Math.sin(rad(az)) * Math.cos(rad(e)), c.y + dd * Math.sin(rad(e)), c.z + dd * Math.cos(rad(az)) * Math.cos(rad(e)));
    };
    camera.position.set(0, 0, 1e4); // chưa đặt: place() sẽ dùng def.dist

    /** nhãn nổi: `ay` = phần chiều cao nhãn nằm trên điểm neo (theo lớp -translate-y cũ), `w`/`h` kích thước đệm, `dirty` = chữ vừa đổi, cần đo lại */
    const labels: {el: HTMLElement; pos: THREE.Vector3; on: boolean; card?: boolean; ay: number; w: number; h: number; dirty: boolean; op: string; tx: string}[] = [];
    let capText = '';
    const pickers: THREE.Object3D[] = [];
    const ray = new THREE.Raycaster();
    const draggables: {obj: THREE.Object3D; spec: Parameters<Kit['drag']>[1]}[] = [];
    const kit: Kit = {
      scene,
      camera,
      controls,
      night,
      zUp: () => {
        const g = new THREE.Group();
        g.rotation.x = -Math.PI / 2;
        scene.add(g);
        return g;
      },
      line: (color, width, pts, segments = false) => {
        const o = new LineSegments2(new LineSegmentsGeometry(), new LineMaterial({color, linewidth: width})) as FatLine;
        o.userData.poly = !segments;
        o.frustumCulled = false;
        if (pts) setLine(o, pts);
        return o;
      },
      arrow: (color, radius = 0.03) => {
        const mat = new THREE.MeshStandardMaterial({color, roughness: 0.4, metalness: 0.1, emissive: night ? color : '#000000', emissiveIntensity: night ? 0.8 : 0});
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 1, 16).translate(0, 0.5, 0), mat);
        const hl = radius * 7;
        const head = new THREE.Mesh(new THREE.ConeGeometry(radius * 2.6, hl, 20).translate(0, hl / 2, 0), mat);
        shaft.castShadow = head.castShadow = true;
        const obj = new THREE.Group().add(shaft, head);
        const d = new THREE.Vector3();
        return {
          obj,
          set: (a, b) => {
            const len = d.subVectors(b, a).length();
            obj.visible = len > 1e-3;
            if (!obj.visible) return;
            obj.position.copy(a);
            obj.quaternion.setFromUnitVectors(UP, d.divideScalar(len));
            const h = Math.min(hl, len * 0.5);
            head.scale.setScalar(h / hl);
            head.position.y = len - h;
            shaft.scale.y = len - h;
          },
        };
      },
      // max-w theo khung cảnh: nhãn dài hơn cả khung (điện thoại hẹp) thì cắt bằng "…" thay vì bị layoutLabels đẩy lọt ra mép trái
      label: (text, color, plain = false, size, ay) => {
        const sp = document.createElement('span');
        sp.dataset.label3d = '';
        sp.className = plain
          ? 'pointer-events-none absolute -translate-x-1/2 -translate-y-[130%] max-w-[calc(100%-8px)] overflow-hidden text-ellipsis whitespace-nowrap text-[13px] font-semibold'
          : `pointer-events-none absolute -translate-x-1/2 -translate-y-[200%] max-w-[calc(100%-8px)] overflow-hidden text-ellipsis whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-medium tabular-nums shadow-sm ${dark ? 'border-white/20 bg-[#11143A]/85 text-[#E8E6F5]' : 'border-[#1D1B16]/15 bg-[#FBF9F4]/90 text-[#1D1B16]'}`;
        if (plain) {
          if (size) sp.style.fontSize = `${size}px`;
          sp.style.color = color ?? (dark ? '#E8E6F5' : '#1D1B16');
          sp.style.textShadow = dark ? '0 0 4px #0B0E2A' : '0 0 3px #FBF9F4, 0 0 3px #FBF9F4';
        } else if (color) {
          const dot = document.createElement('i');
          dot.className = 'mr-1.5 inline-block h-1.5 w-1.5 rounded-full align-middle';
          dot.style.background = color;
          sp.append(dot);
        }
        const tn = document.createTextNode(text);
        sp.append(tn);
        sp.style.opacity = '0';
        el.append(sp);
        const L = {el: sp, pos: new THREE.Vector3(), on: false, ay: ay ?? (plain ? 1.3 : 2), w: 0, h: 0, dirty: true, op: '0', tx: ''};
        labels.push(L);
        return (at, parent, next) => {
          if (next !== undefined && tn.data !== next) {
            tn.data = next;
            L.dirty = true;
          }
          L.on = !!at;
          if (at) {
            L.pos.copy(at);
            parent?.localToWorld(L.pos);
          }
        };
      },
      card: (color) => {
        const root = document.createElement('div');
        root.className = `pointer-events-none absolute -translate-x-1/2 -translate-y-full w-max max-w-[min(260px,calc(100%-8px))] rounded-xl border px-3 py-2 text-[11px] leading-snug shadow-lg ${dark ? 'border-white/20 bg-[#11143A]/92 text-[#E8E6F5]' : 'border-[#1D1B16]/15 bg-[#FBF9F4]/95 text-[#1D1B16]'}`;
        if (color) root.style.borderTop = `3px solid ${color}`;
        root.style.opacity = '0';
        el.append(root);
        const L = {el: root, pos: new THREE.Vector3(), on: false, card: true, ay: 1, w: 0, h: 0, dirty: true, op: '0', tx: ''};
        labels.push(L);
        let last = '';
        return (at, rows) => {
          if (rows) {
            const key = JSON.stringify(rows);
            if (key !== last) {
              last = key;
              L.dirty = true;
              root.replaceChildren(
                ...rows.map((r) => {
                  const d = document.createElement('div');
                  if (r.t === 'h') d.className = 'text-[12px] font-semibold';
                  else if (r.t === 'eq') d.className = 'mt-1 font-mono text-[11px] text-[#FFD27F]';
                  else if (r.t === 'warn') d.className = 'text-[#FF8A7A]';
                  else d.className = r.t === 'kv' ? 'flex gap-1.5' : 'opacity-85';
                  if (r.t === 'kv') {
                    const k = Object.assign(document.createElement('span'), {className: 'shrink-0 opacity-60', textContent: r.a});
                    const v = Object.assign(document.createElement('span'), {textContent: r.b ?? ''});
                    if (r.c) v.style.color = r.c;
                    d.append(k, v);
                  } else d.textContent = r.a;
                  return d;
                }),
              );
            }
          }
          L.on = !!at;
          if (at) L.pos.copy(at);
        };
      },
      pick: (obj, id, lowPriority = false) => {
        obj.userData.part = id;
        obj.userData.low = lowPriority;
        pickers.push(obj);
      },
      drag: (obj, spec) => {
        const d = {obj, spec};
        draggables.push(d);
        return () => void draggables.splice(draggables.indexOf(d), 1);
      },
      set: (key, value) => setRef.current?.(key, value),
      caption: (text) => {
        if (text === capText || !cap.current) return;
        capText = text;
        if (!text) return void cap.current.replaceChildren(); // không có chú thích: để khung rỗng thật sự (lớp `empty:hidden` ẩn nó)
        const [head, ...rest] = text.split('\n');
        cap.current.replaceChildren(Object.assign(document.createElement('b'), {className: 'block text-[13px] font-semibold', textContent: head}), ...rest.map((r) => Object.assign(document.createElement('span'), {className: 'block text-xs opacity-75', textContent: r})));
      },
    };
    Object.assign(warm, {renderer, scene, camera});
    const update = def.setup(kit);
    const post = def.post?.(renderer, scene, camera) ?? null;
    // chỉ khi phát triển: máy đo hiệu năng đọc số lệnh vẽ / tam giác (`renderer.info`) của cảnh đang mở
    if (process.env.NODE_ENV !== 'production' && typeof window !== 'undefined') (window as unknown as {__stage?: unknown}).__stage = {renderer, scene, camera, controls, post: !!post};

    let drawn = false; // đã vẽ ít nhất một khung (cảnh đã cập nhật lần đầu)
    const resize = () => {
      const w = el.clientWidth || 560;
      const h = el.clientHeight || 340;
      renderer.setSize(w, h, false);
      post?.setSize(w, h);
      camera.aspect = w / h;
      // thu cảnh vào phần còn trống bên trái bảng điều khiển (k < 1) và căn giữa theo chiều dọc: không bị cắt mép như khi chỉ dời ảnh
      const free = w - Math.min(shiftRef.current, w * 0.45);
      if (free < w) {
        const k = free / w;
        camera.setViewOffset(w * k, h * k, 0, -(h - h * k) / 2, w, h); // cửa sổ lớn hơn ảnh đầy đủ nên thấy cảnh nhỏ lại, nằm sát trái
      } else camera.clearViewOffset();
      // phòng thực hành phủ kín màn hình: màn hình hẹp hơn tỉ lệ thiết kế thì mở rộng góc nhìn để vẫn thấy trọn bề ngang bàn
      if (def.room) camera.fov = (360 / Math.PI) * Math.atan(Math.tan(Math.PI / 8) * Math.max(1, 1.647 / camera.aspect));
      camera.updateProjectionMatrix();
      // setSize xoá trắng bộ đệm vẽ; ResizeObserver chạy SAU khung rAF và TRƯỚC khi trình duyệt vẽ màn hình → vẽ lại ngay, không để lọt một khung trắng
      if (drawn) {
        if (post) post.render();
        else renderer.render(scene, camera);
      }
    };
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(el);
    redoRef.current = resize;
    resize();

    hiddenAt.current = (cx, cy) => {
      const r = el.getBoundingClientRect();
      const p = new THREE.Vector3();
      const items = labels
        .filter((L) => L.on && L.el.dataset.crowd)
        .map((L) => {
          p.copy(L.pos).project(camera);
          return {text: L.el.textContent ?? '', x: r.left + ((p.x + 1) / 2) * r.width, y: r.top + ((1 - p.y) / 2) * r.height};
        });
      return nearestHiddenLabel(items, cx, cy);
    };
    pickAt.current = (cx, cy) => {
      const r = el.getBoundingClientRect();
      ray.setFromCamera(new THREE.Vector2(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1), camera);
      const hits = ray.intersectObjects(pickers, true).filter((h) => h.object.visible);
      const root = (o: THREE.Object3D | null): THREE.Object3D | null => (o ? (o.userData.part ? o : root(o.parent)) : null);
      const owners = hits.map((h) => root(h.object)).filter((o): o is THREE.Object3D => !!o && o.visible);
      return (owners.find((o) => !o.userData.low) ?? owners[0])?.userData.part ?? null;
    };
    // kéo vật: nghe ở pha bắt (capture) để chạy trước OrbitControls rồi tắt xoay máy quay trong lúc kéo; pointer events dùng chung cho chuột, bút, ngón tay
    const dom = renderer.domElement;
    const plane = new THREE.Plane();
    const hitPt = new THREE.Vector3();
    let active: (typeof draggables)[number] | null = null;
    const toRay = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
    };
    const grabbed = (e: PointerEvent) => {
      toRay(e);
      const live = draggables.filter((d) => d.obj.visible);
      const hits = ray.intersectObjects(live.map((d) => d.obj), true).filter((h) => h.object.visible);
      const own = (o: THREE.Object3D | null): (typeof draggables)[number] | undefined => (o ? live.find((d) => d.obj === o) ?? own(o.parent) : undefined);
      const h = hits[0];
      return h ? {d: own(h.object), point: h.point} : null;
    };
    const onDown = (e: PointerEvent) => {
      const g = grabbed(e);
      if (!g?.d) return;
      active = g.d;
      controls.enabled = false;
      dom.setPointerCapture?.(e.pointerId);
      if (active.spec.plane) plane.copy(active.spec.plane);
      else plane.setFromNormalAndCoplanarPoint(camera.getWorldDirection(new THREE.Vector3()).negate(), g.point);
      dom.style.cursor = 'grabbing';
      active.spec.onStart?.();
      e.stopPropagation();
    };
    const onMove = (e: PointerEvent) => {
      if (!active) {
        dom.style.cursor = e.pointerType === 'mouse' && grabbed(e)?.d ? 'grab' : '';
        return;
      }
      toRay(e);
      if (ray.ray.intersectPlane(plane, hitPt)) active.spec.onMove(hitPt);
    };
    const onUp = (e: PointerEvent) => {
      if (!active) return;
      toRay(e);
      ray.ray.intersectPlane(plane, hitPt);
      active.spec.onEnd?.(hitPt);
      active = null;
      controls.enabled = true;
      dom.style.cursor = '';
      dom.releasePointerCapture?.(e.pointerId);
    };
    dom.addEventListener('pointerdown', onDown, true);
    dom.addEventListener('pointermove', onMove);
    dom.addEventListener('pointerup', onUp);
    dom.addEventListener('pointercancel', onUp);
    let lastAz = NaN;
    let lastEl = NaN;
    const v = new THREE.Vector3();
    let raf = 0;
    // chất lượng thích nghi: máy yếu (màn hình lớp học, laptop cũ) chạy dưới ~30 khung/giây thì hạ độ phân giải từng bậc rồi tắt bóng đổ;
    // lựa chọn nhớ cho các cảnh sau trong phiên. Khung hình quá dài (tab ẩn / bị trình duyệt hãm) không tính.
    let lastFrameAt = performance.now();
    let avgMs = 16;
    let sampled = 0;
    const degrade = () => {
      const cur = renderer.getPixelRatio();
      // thứ tự hạ: độ phân giải về ×1 → tắt bóng đổ (đỡ một lượt vẽ cả cảnh, ít thấy khác) → ×0,75 (mờ hơn, để cuối)
      if (cur > 1.01) QUALITY.ratio = 1;
      else if (QUALITY.shadows) {
        QUALITY.ratio = cur;
        QUALITY.shadows = false;
        renderer.shadowMap.enabled = false;
        scene.traverse((o) => ((o as THREE.Mesh).material && (((o as THREE.Mesh).material as THREE.Material).needsUpdate = true)));
      } else if (cur > 0.8) QUALITY.ratio = 0.75;
      else return;
      renderer.setPixelRatio(QUALITY.ratio);
      resize();
    };
    // NHÃN NỔI không ép trình duyệt tính lại bố cục mỗi khung: kích thước nhãn chỉ đo khi chữ đổi (đọc trước mọi lần ghi), vùng giao diện cố định
    // đo lại 4 lần/giây, chỗ đặt tính bằng số rồi ghi một lần bằng `transform` (chỉ ghép lớp, không bố cục lại); độ mờ chỉ ghi khi đổi.
    let takenAt = -1e9;
    let taken: Rect[] = [];
    const setOp = (L: (typeof labels)[number], op: string) => {
      if (L.op !== op) L.el.style.opacity = L.op = op;
    };
    const placeLabels = () => {
      if (!labels.length) return;
      const W = el.clientWidth;
      const H = el.clientHeight;
      if (!W) return;
      const nowT = performance.now();
      if (nowT - takenAt > 250) {
        takenAt = nowT;
        const B = el.getBoundingClientRect();
        taken = Array.from(document.querySelectorAll('[data-avoid-labels]'))
          .map((e) => e.getBoundingClientRect())
          .filter((r) => r.width > 0)
          .map((r) => ({left: r.left - B.left, right: r.right - B.left, top: r.top - B.top, bottom: r.bottom - B.top}));
      }
      for (const L of labels)
        if (L.dirty && L.on) {
          if (!L.tx) {
            // bỏ neo kiểu cũ (left/top % + lớp -translate): từ nay chỉ dùng transform tính sẵn
            L.el.style.left = L.el.style.top = '0';
            L.el.style.translate = 'none';
            L.el.style.willChange = 'transform';
          }
          L.w = L.el.offsetWidth;
          L.h = L.el.offsetHeight;
          L.dirty = false;
        }
      const shown: (typeof labels)[number][] = [];
      const items: {r: Rect; card?: boolean}[] = [];
      for (const L of labels) {
        if (L.on) v.copy(L.pos).project(camera);
        if (!(L.on && v.z < 1) || !L.w) {
          setOp(L, '0');
          if (L.el.dataset.crowd) delete L.el.dataset.crowd;
          continue;
        }
        const x = ((v.x + 1) / 2) * W - L.w / 2;
        const y = ((1 - v.y) / 2) * H - L.ay * L.h;
        shown.push(L);
        items.push({r: {left: x, top: y, right: x + L.w, bottom: y + L.h}, card: L.card});
      }
      const res = layoutLabels({left: 0, top: 0, right: W, bottom: H}, taken, items);
      shown.forEach((L, i) => {
        const {dx, dy, hide} = res[i];
        if (hide) {
          setOp(L, '0');
          L.el.dataset.crowd = '1'; // bị ẩn vì chật chỗ (dò lỗi bố cục đọc thuộc tính này)
          return;
        }
        if (L.el.dataset.crowd) delete L.el.dataset.crowd;
        const tx = `translate3d(${Math.round(items[i].r.left + dx)}px,${Math.round(items[i].r.top + dy)}px,0)`;
        if (tx !== L.tx) L.el.style.transform = L.tx = tx;
        setOp(L, '1');
      });
    };
    const frame = () => {
      raf = requestAnimationFrame(frame);
      const tnow = performance.now();
      const ft = tnow - lastFrameAt;
      lastFrameAt = tnow;
      if (ft < 250) {
        avgMs += (ft - avgMs) * 0.05;
        // đo 90 khung (~1,5 s) rồi xét; dưới ~40 khung/giây là hạ một bậc (trước: 150 khung, dưới 30 khung/giây, nên lag kéo dài vài giây mỗi bậc)
        if (++sampled >= 90) {
          sampled = 0;
          if (avgMs > 25) degrade();
        }
      }
      const {p: q, t: t0, s: s0, at} = live.current;
      // SceneLab đổi t mỗi 50 ms: nội suy tiếp giữa hai nhịp để chuyển động mượt 60 khung/giây
      const dt = (performance.now() - at) / 1000;
      const view = {p: q, t: t0 + (dt < 0.12 ? Math.min(dt, 0.05) : 0), s: s0};
      update(view);
      const [az, e] = def.orbit?.(view) ?? [25, 16];
      if (az !== lastAz || e !== lastEl) {
        lastAz = az;
        lastEl = e;
        place(az, e);
      }
      controls.update();
      scene.updateMatrixWorld();
      if (post) post.render();
      else renderer.render(scene, camera);
      drawn = true;
      placeLabels();
    };
    frame();

    return () => {
      cancelAnimationFrame(raf);
      dom.removeEventListener('pointerdown', onDown, true);
      dom.removeEventListener('pointermove', onMove);
      dom.removeEventListener('pointerup', onUp);
      dom.removeEventListener('pointercancel', onUp);
      ro?.disconnect();
      controls.dispose();
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
        for (const mat of ([] as THREE.Material[]).concat(m.material ?? [])) mat.dispose();
      });
      pmrem.dispose();
      post?.dispose();
      if (warm.renderer === renderer) warm.renderer = warm.scene = warm.camera = undefined;
      renderer.dispose();
      renderer.forceContextLoss(); // giải phóng ngữ cảnh WebGL ngay (không chờ GC): đổi bài nhiều lần không làm cạn ngữ cảnh của trình duyệt
      renderer.domElement.remove();
      labels.forEach((L) => L.el.remove());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      ref={box}
      data-testid="scene-3d"
      onPointerDown={(e) => {
        e.stopPropagation(); // kéo trong cảnh là xoay máy quay, không phải dời cả khung mô phỏng
        down.current = [e.clientX, e.clientY];
        if ((e.pointerType === 'touch') !== touch && e.pointerType !== 'pen') setTouch(e.pointerType === 'touch');
      }}
      onPointerUp={(e) => {
        if (Math.hypot(e.clientX - down.current[0], e.clientY - down.current[1]) >= 6) return;
        // chạm (không kéo) vào nhãn bị cắt thì hiện đủ chữ
        // … hoặc chạm vào chỗ có nhãn đang bị ẩn vì chật (điện thoại) thì hiện tên chỗ đó
        const t = (box.current ? truncatedLabelAt(box.current.querySelectorAll<HTMLElement>('[data-label3d]'), e.clientX, e.clientY) : null) ?? hiddenAt.current?.(e.clientX, e.clientY) ?? null;
        if (t && box.current) {
          // hiện ngay trên chỗ ngón tay (dải trên cùng của cảnh hay bị thẻ tên bài / thanh trạng thái che)
          const B = box.current.getBoundingClientRect();
          setFull({text: t, x: e.clientX - B.left, y: e.clientY - B.top, w: B.width});
          clearTimeout(fullTimer.current);
          fullTimer.current = setTimeout(() => setFull(null), 4000);
        }
        // chạm (không kéo) thì chọn vật dưới ngón tay
        onPick?.(pickAt.current?.(e.clientX, e.clientY) ?? null);
      }}
      onPointerMove={
        onHover
          ? (e) => {
              // rê chuột / bút (không nhấn): bắn tia thưa (mỗi 70 ms) để không tốn khung hình
              if (e.buttons || e.timeStamp - hovAt.current < 70) return;
              hovAt.current = e.timeStamp;
              const id = pickAt.current?.(e.clientX, e.clientY) ?? null;
              if (id !== hovRef.current) onHover((hovRef.current = id));
            }
          : undefined
      }
      onPointerLeave={onHover ? () => hovRef.current !== null && onHover((hovRef.current = null)) : undefined}
      onWheel={(e) => e.stopPropagation()}
      className={`relative w-full overflow-hidden cursor-grab active:cursor-grabbing ${fill ? 'h-full' : `${tall ? 'aspect-[4/5] max-h-[76vh]' : 'aspect-[560/340]'} rounded-2xl border`} ${dark ? 'border-[#1B1B4B] text-[#E8E6F5]' : 'border-[#1D1B16]/15 text-[#1D1B16]'}`}
    >
      {fill ? (
        // cảnh đầy khung (phòng thực hành): câu gợi ý nằm ngay dưới khung chú thích, cùng một cột, nên điện thoại hẹp không bị chồng chữ
        <div className="pointer-events-none absolute bottom-3 left-4 flex max-w-[calc(100%-2rem)] flex-col items-start gap-1 sm:max-w-[70%]">
          <div ref={cap} data-avoid-labels className="origin-bottom-left rounded-xl bg-[#11143A]/85 px-3 py-2 font-mono tabular-nums empty:hidden" />
          <span data-testid="stage-hint" className="rounded-lg bg-[#11143A]/70 px-2 py-0.5 text-[10px] leading-tight text-[#E8E6F5]">{stageHint(touch)}</span>
        </div>
      ) : (
        <div ref={cap} data-avoid-labels className="pointer-events-none absolute left-4 top-3 max-w-[70%]" />
      )}
      {full && (
        <div
          data-testid="stage-label-full"
          role="status"
          // gần mép trái thì canh trái, gần mép phải thì canh phải, giữa thì canh giữa: thẻ không tràn ra ngoài khung
          style={full.x < full.w / 3 ? {left: 8, top: Math.max(8, full.y - 44)} : full.x > (2 * full.w) / 3 ? {right: 8, top: Math.max(8, full.y - 44)} : {left: full.x, top: Math.max(8, full.y - 44), transform: 'translateX(-50%)'}}
          className={`pointer-events-none absolute z-20 w-max max-w-[min(280px,calc(100%-16px))] rounded-xl border px-3 py-1.5 text-[12px] font-medium leading-snug shadow-lg ${dark ? 'border-white/20 bg-[#11143A]/95 text-[#E8E6F5]' : 'border-[#1D1B16]/15 bg-[#FBF9F4]/95 text-[#1D1B16]'}`}>
          {full.text}
        </div>
      )}
      {!fill && <span data-testid="stage-hint" className="pointer-events-none absolute bottom-2 right-3 text-[10px] opacity-70">{stageHint(touch)}</span>}
    </div>
  );
};
