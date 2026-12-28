'use client';

import {useLiveTurn} from '../../utils/liveModel';
import React, {useEffect, useRef, useState} from 'react';
import * as THREE from 'three';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {LineMaterial} from 'three/examples/jsm/lines/LineMaterial.js';
import {LineSegments2} from 'three/examples/jsm/lines/LineSegments2.js';
import {LineSegmentsGeometry} from 'three/examples/jsm/lines/LineSegmentsGeometry.js';
import type {P, S} from '../../utils/presets/types';
import {viNum} from '../../utils/lab/hands/sims/types';
import {useVeil, veilText} from '../../utils/problem/veil';
import {warm} from './labParts';

/** một dòng của thẻ thông tin: h = tiêu đề, kv = cặp tên–giá trị, eq = phương trình (chữ đơn cách), p = câu thường, warn = cảnh báo */
export type CardRow = {t: 'h' | 'kv' | 'eq' | 'p' | 'warn'; a: string; b?: string; c?: string};

/** nội dung thẻ chú giải nổi: tên, đoạn mô tả, bảng tên–giá trị */
export interface CalloutInfo {
  title: string;
  body?: string;
  facts?: [string, string][];
  /** nút cuối thẻ (vd. "Xem chi tiết: Dạ dày ›"): bấm thì phát sự kiện click có `data-callout-action`, khung chứa cảnh tự bắt */
  action?: string;
}
type Box2 = {left: number; top: number; right: number; bottom: number};
/** dưới bề rộng khung này (px) thẻ chú giải thành tấm dưới đáy khung (điện thoại dọc): bên cạnh không còn chỗ */
export const CALLOUT_SHEET_W = 520;
/**
 * Chỗ đặt thẻ chú giải (thuần số, kiểm thử được). `a` = điểm neo trên màn (px trong khung; `vis` = nằm trong khung và trước máy quay),
 * `w`/`h` = cỡ thẻ, `side` = phía lần trước (giữ phía khi điểm neo ở dải giữa để thẻ không lật qua lại lúc xoay),
 * `taken` = vùng giao diện cố định trong khung (chú thích, nút) mà thẻ phải né theo chiều dọc.
 * `avoid` = hộp trên màn của các vật thẻ không được che, theo thứ tự ưu tiên (cả mô hình, rồi bộ phận đang chọn): thẻ đặt sát ngoài hộp đầu tiên còn đủ chỗ.
 * Trả góc trên trái của thẻ, phía, đoạn dẫn (từ mép thẻ tới điểm neo; null khi điểm neo ra ngoài khung) và cờ `sheet`.
 */
export function placeCallout(a: {x: number; y: number; vis: boolean}, w: number, h: number, W: number, H: number, side: 'l' | 'r' = 'r', taken: Box2[] = [], avoid: Box2[] = []): {left: number; top: number; side: 'l' | 'r'; sheet: boolean; line: [number, number, number, number] | null} {
  const M = 8;
  const GAP = 44;
  // dải trên / dưới bị chú thích, nút chiếm: thẻ không chui xuống dưới chúng
  let top = M;
  let bottom = H - M;
  for (const t of taken) {
    if (t.right < 0 || t.left > W || t.bottom < 0 || t.top > H) continue;
    if (t.top < H * 0.3) top = Math.max(top, t.bottom + M);
    else if (t.bottom > H * 0.7) bottom = Math.min(bottom, t.top - M);
  }
  const ax = Math.min(W - M, Math.max(M, a.x));
  const ay = Math.min(H - M, Math.max(M, a.y));
  if (W < CALLOUT_SHEET_W) {
    const ht = Math.min(h, bottom - top);
    const t = Math.max(top, bottom - ht);
    const lx = Math.min(W - 2 * M, Math.max(2 * M, ax));
    return {left: M, top: t, side, sheet: true, line: a.vis && a.y < t - 12 ? [lx, t, a.x, a.y] : null};
  }
  // phía: neo ở 42 % bên trái khung thì thẻ sang phải, 42 % bên phải thì sang trái, dải giữa giữ phía cũ
  let sd: 'l' | 'r' = ax < W * 0.42 ? 'r' : ax > W * 0.58 ? 'l' : side;
  // mép trong của thẻ ở mỗi phía: ngoài hộp cần né đầu tiên còn đủ chỗ, không có thì cách điểm neo một khoảng
  const edge = (d: 'l' | 'r'): number | null => {
    for (const b of avoid) {
      const x = d === 'r' ? Math.max(ax + GAP * 0.5, b.right + 16) : Math.min(ax - GAP * 0.5, b.left - 16);
      if (d === 'r' ? x + w <= W - M : x - w >= M) return x;
    }
    const x = d === 'r' ? ax + GAP : ax - GAP;
    return (d === 'r' ? x + w <= W - M : x - w >= M) ? x : null;
  };
  if (edge(sd) === null && edge(sd === 'r' ? 'l' : 'r') !== null) sd = sd === 'r' ? 'l' : 'r';
  const e0 = edge(sd) ?? (sd === 'r' ? ax + GAP : ax - GAP);
  const left = Math.min(W - M - w, Math.max(M, sd === 'r' ? e0 : e0 - w));
  const tp = Math.min(bottom - h, Math.max(top, ay - h * 0.3));
  const ex = sd === 'r' ? left : left + w;
  const ey = Math.min(tp + h - 14, Math.max(tp + 14, ay));
  return {left, top: Math.max(M, tp), side: sd, sheet: false, line: a.vis ? [ex, ey, a.x, a.y] : null};
}

export interface View3 {
  p: P;
  t: number;
  s: S;
}
/** cổng cho bàn tay trên bảng phấn cầm vật kéo được (toạ độ màn hình px), xem `GrabTarget` trong chalkFrame */
export interface Grab3 {
  hit(x: number, y: number): number | null;
  /** điểm (x, y) nằm trong khung cảnh 3D */
  inside(x: number, y: number): boolean;
  /** orbit: không trúng vật thì bàn tay xoay mô hình (chỉ dùng khi mô hình không có thanh trượt cho tay lái) */
  start(x: number, y: number, orbit?: boolean): void;
  move(x: number, y: number): void;
  end(): void;
  /** bộ phận chọn được (k.pick) dưới điểm (x, y), như chạm chuột */
  pick(x: number, y: number): string | null;
  /** tâm vật kéo được trên màn hình (px): vật đang cầm, không thì vật đầu tiên đang hiện; null = cảnh không có vật nào */
  anchor(): [number, number] | null;
  /** khung cảnh trên màn hình */
  rect(): DOMRect;
  el: Element;
}
const GRAB_R = 90;
const V3 = new THREE.Vector3();
/** hộp bao các phần đang hiện của vật (Box3.setFromObject tính cả phần ẩn: chân đỡ ẩn kéo lệch tâm) */
function shownBox(obj: THREE.Object3D): THREE.Box3 {
  const box = new THREE.Box3();
  obj.updateWorldMatrix(true, true);
  const walk = (o: THREE.Object3D) => {
    if (!o.visible) return;
    const g = (o as THREE.Mesh).geometry;
    if (g) {
      if (!g.boundingBox) g.computeBoundingBox();
      box.union(new THREE.Box3().copy(g.boundingBox!).applyMatrix4(o.matrixWorld));
    }
    o.children.forEach(walk);
  };
  walk(obj);
  return box;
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
  /**
   * Thẻ chú giải nổi ngay trên cảnh, đặt bên cạnh điểm `at` (không che chính chỗ đó) và nối tới nó bằng đường dẫn; đi theo khi xoay, không tràn khung,
   * khung hẹp thì thành tấm dưới đáy khung. Gọi với null để ẩn. Chạm vào thẻ không xoay cảnh, không bỏ chọn (cuộn được khi chữ dài).
   */
  callout(color?: string): (at: THREE.Vector3 | null, info?: CalloutInfo, avoid?: THREE.Box3[]) => void;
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
  /** chữ vẽ thẳng lên vật (màn hình số, thang đo) phải đi qua đây: mô hình dựng từ đề thì số tính ra thành "?" như nhãn */
  say?(text: string): string;
  /** không tải được mô hình: về bản 2D */
  fail?(): void;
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
    const hit = (x: Rect, part = 0.3) => taken.find((t) => overlap(t, x) > part * Math.min(area(t), area(x)));
    // đè từ 8 % đã che chữ: thử nhích xuống dưới rồi lên trên; chỉ ẩn khi đè nặng mà cả hai chỗ đều kín
    const t = hit(q) ?? hit(q, 0.08);
    if (t) {
      const q2 = [t.bottom + 2 - q.top, t.top - 2 - q.bottom].map((d) => moved(q, 0, d)).find((x) => !hit(x, 0.08) && x.bottom <= B.bottom - 4 && x.top >= B.top + 4);
      if (q2) {
        dy += q2.top - q.top;
        q = q2;
      }
    }
    if (hit(q)) {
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
  /**
   * Tự lùi máy quay khi vật thể đặc tràn khung (chuỗi polymer dài, nguyên tử nhiều lớp, vectơ dài, máy Atwood…), rồi về lại góc nhìn
   * chuẩn khi vật nhỏ lại. Chỉ chạy khi nơi dùng Stage3D bật `autoFit`; `false` ở đây để tắt riêng cho cảnh cố ý vượt khung.
   */
  autoFit?: boolean;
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
  return touch ? 'Vuốt để xoay · chụm hai ngón để phóng · kéo dụng cụ để thao tác' : 'Kéo nền để xoay · lăn chuột để phóng · kéo dụng cụ để thao tác';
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

export const Stage3D: React.FC<View3 & {def: SceneDef; onFail: () => void; onPick?: (id: string | null) => void; onHover?: (id: string | null) => void; onSet?: (key: string, value: number | string) => void; fill?: boolean; tall?: boolean; frameClass?: string; autoFit?: boolean; grab?: React.MutableRefObject<Grab3 | null>}> = ({def, p, t, s, onFail, onPick, onHover, onSet, fill, tall, frameClass, autoFit: fitProp, grab}) => {
  /** tự lùi máy quay cho vật vừa khung (mô hình trực quan của bảng bật; phòng thí nghiệm /lab không) */
  const fitOn = useRef(!!fitProp);
  fitOn.current = !!fitProp;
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
  // mô hình dựng từ đề: chữ trong cảnh 3D cũng che số tính ra như bản 2D
  const veil = useVeil();
  const veilRef = useRef(veil);
  veilRef.current = veil;
  const live = useRef({p, t, s, at: 0});
  live.current = {p, t, s, at: typeof performance !== 'undefined' ? performance.now() : 0};
  const night = !!def.night;
  const dark = night || !!def.room;
  const turnRef = useRef<(yaw: number, pitch: number) => void>(() => {});
  useLiveTurn((yaw, pitch) => turnRef.current(yaw, pitch));

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    // tab Khung: mô hình nổi thẳng trên bảng, không nền. Cảnh đêm, cảnh phòng và cảnh có hậu kì cần nền của chính nó
    const float = !night && !def.room && !def.post && !!el.closest('.holo-float');
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({antialias: true, stencil: !!def.stencil, alpha: float});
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
    if (!float) scene.background = new THREE.Color(bg);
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
      if (!float) scene.fog = def.bright ? new THREE.Fog(bg, def.dist * 1.2, def.dist * 3.0) : new THREE.Fog(bg, def.dist * 1.6, def.dist * 3.2);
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
    turnRef.current = (yaw, pitch) => {
      const off = camera.position.clone().sub(controls.target);
      const sph = new THREE.Spherical().setFromVector3(off);
      sph.theta -= yaw;
      sph.phi = Math.min(controls.maxPolarAngle, Math.PI - 0.1, Math.max(0.1, sph.phi - pitch));
      camera.position.copy(controls.target).add(off.setFromSpherical(sph));
      camera.lookAt(controls.target);
    };

    /** nhãn nổi: `ay` = phần chiều cao nhãn nằm trên điểm neo (theo lớp -translate-y cũ), `w`/`h` kích thước đệm, `dirty` = chữ vừa đổi, cần đo lại */
    const labels: {el: HTMLElement; pos: THREE.Vector3; on: boolean; card?: boolean; ay: number; w: number; h: number; dirty: boolean; op: string; tx: string}[] = [];
    let capText = '';
    const say3 = (x: string, strict = false) => (veilRef.current ? veilText(viNum(x), veilRef.current.given, strict) : viNum(x));
    const callouts: {root: HTMLDivElement; svg: SVGSVGElement; ln: SVGLineElement; dot: SVGCircleElement; on: boolean; pos: THREE.Vector3; w: number; h: number; dirty: boolean; side: 'l' | 'r'; x: number; y: number; sheet: boolean; avoid: THREE.Box3[]}[] = [];
    /** hộp bao 3D chiếu lên màn (px trong khung): 8 đỉnh, bỏ qua đỉnh sau máy quay */
    const corner = new THREE.Vector3();
    const screenBox = (b3: THREE.Box3, W: number, H: number): Rect | null => {
      if (b3.isEmpty()) return null;
      const r = {left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity};
      for (let i = 0; i < 8; i++) {
        corner.set(i & 1 ? b3.max.x : b3.min.x, i & 2 ? b3.max.y : b3.min.y, i & 4 ? b3.max.z : b3.min.z).project(camera);
        if (corner.z >= 1) continue;
        const x = ((corner.x + 1) / 2) * W;
        const y = ((1 - corner.y) / 2) * H;
        r.left = Math.min(r.left, x);
        r.right = Math.max(r.right, x);
        r.top = Math.min(r.top, y);
        r.bottom = Math.max(r.bottom, y);
      }
      return Number.isFinite(r.left) ? r : null;
    };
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
      label: (raw, color, plain = false, size, ay) => {
        const text = say3(raw);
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
          const say = next === undefined ? next : say3(next);
          if (say !== undefined && tn.data !== say) {
            tn.data = say;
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
        root.className = `pointer-events-none absolute -translate-x-1/2 -translate-y-full w-max max-w-[min(260px,calc(100%-8px))] rounded-xl border px-3 py-2 text-[11px] leading-snug shadow-lg ${dark ? 'border-white/20 bg-[#11143A]/95 text-[#E8E6F5]' : 'border-[#1D1B16]/15 bg-[#FBF9F4]/95 text-[#1D1B16]'}`;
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
                  else if (r.t === 'eq') d.className = `mt-1 font-mono text-[11px] ${dark ? 'text-[#FFD27F]' : 'text-[#7A4A00]'}`;
                  else if (r.t === 'warn') d.className = dark ? 'text-[#FF8A7A]' : 'text-[#B3261E]';
                  else d.className = r.t === 'kv' ? 'flex gap-1.5' : 'opacity-85';
                  if (r.t === 'kv') {
                    const k = Object.assign(document.createElement('span'), {className: 'shrink-0 opacity-60', textContent: r.a});
                    const v = Object.assign(document.createElement('span'), {textContent: say3(r.b ?? '', true)});
                    if (r.c) {
                      // màu thật của chất là ô mẫu cạnh chữ, không tô lên chữ (chữ màu nhạt hay tối thì không đọc được)
                      const sw = document.createElement('span');
                      sw.style.cssText = `display:inline-block;width:12px;height:12px;border-radius:4px;margin-right:5px;vertical-align:-2px;border:1px solid ${dark ? '#ffffff80' : '#1D1B1655'};background:${r.c}`;
                      v.prepend(sw);
                    }
                    d.append(k, v);
                  } else d.textContent = r.t === 'eq' ? r.a : say3(r.a);
                  return d;
                }),
              );
            }
          }
          L.on = !!at;
          if (at) L.pos.copy(at);
        };
      },
      callout: (color) => {
        const root = document.createElement('div');
        root.dataset.testid = 'stage-callout';
        root.setAttribute('role', 'note');
        root.className = `absolute left-0 top-0 z-10 overflow-y-auto overscroll-contain rounded-2xl border px-3.5 py-3 text-[13px] leading-snug shadow-xl backdrop-blur-sm ${dark ? 'border-white/20 bg-[#11143A]/95 text-[#E8E6F5]' : 'border-[#1D1B16]/15 bg-[#FBF9F4]/95 text-[#1D1B16]'}`;
        root.style.cssText += ';opacity:0;pointer-events:none;will-change:transform;transition:opacity .18s ease';
        // chạm / cuộn trong thẻ: không xoay máy quay, không chọn vật phía sau, không bỏ chọn
        for (const ev of ['pointerdown', 'pointerup', 'wheel', 'touchstart'] as const) root.addEventListener(ev, (e) => e.stopPropagation(), {passive: true});
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('class', 'pointer-events-none absolute inset-0 z-[9] h-full w-full overflow-visible');
        svg.dataset.testid = 'stage-callout-line';
        const ln = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        const c = color ?? '#A8481C';
        ln.setAttribute('stroke', c);
        ln.setAttribute('stroke-width', '2');
        ln.setAttribute('stroke-linecap', 'round');
        dot.setAttribute('r', '6');
        dot.setAttribute('fill', '#FBF9F4');
        dot.setAttribute('stroke', c);
        dot.setAttribute('stroke-width', '3');
        svg.append(ln, dot);
        svg.style.opacity = '0';
        el.append(svg, root);
        const C = {root, svg, ln, dot, on: false, pos: new THREE.Vector3(), w: 0, h: 0, dirty: true, side: 'r' as 'l' | 'r', x: NaN, y: NaN, sheet: false, avoid: [] as THREE.Box3[]};
        callouts.push(C);
        let last = '';
        return (at, info, avoid) => {
          if (avoid) C.avoid = avoid;
          if (info) {
            const key = JSON.stringify(info);
            if (key !== last) {
              last = key;
              C.dirty = true;
              const head = Object.assign(document.createElement('div'), {className: 'flex items-center gap-2 text-[15px] font-semibold leading-tight'});
              const sw = Object.assign(document.createElement('i'), {className: 'inline-block h-2.5 w-2.5 shrink-0 rounded-full'});
              sw.style.background = c;
              head.append(sw, Object.assign(document.createElement('span'), {textContent: info.title}));
              const kids: HTMLElement[] = [head];
              if (info.body) kids.push(Object.assign(document.createElement('p'), {className: 'mt-1.5 opacity-85', textContent: info.body}));
              if (info.facts?.length) {
                const dl = Object.assign(document.createElement('dl'), {className: 'mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 border-t border-current/10 pt-2 text-[12px]'});
                for (const [k2, v2] of info.facts) dl.append(Object.assign(document.createElement('dt'), {className: 'font-semibold opacity-60', textContent: k2}), Object.assign(document.createElement('dd'), {textContent: v2}));
                kids.push(dl);
              }
              if (info.action) {
                const b = Object.assign(document.createElement('button'), {type: 'button', className: 'mt-2.5 inline-flex min-h-[36px] w-full items-center justify-center rounded-full px-3 text-[13px] font-semibold text-white', textContent: info.action});
                b.style.background = c;
                b.setAttribute('data-callout-action', '1');
                b.setAttribute('data-testid', 'stage-callout-action');
                kids.push(b);
              }
              root.replaceChildren(...kids);
              root.scrollTop = 0;
            }
          }
          if (!at !== !C.on) C.x = NaN; // mở lại: đặt thẳng vào chỗ, không trượt từ chỗ cũ
          C.on = !!at;
          if (at) C.pos.copy(at);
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
      say: say3,
      fail: onFail,
      caption: (text) => {
        // so cả bản đã che: thầy kéo thanh trượt thì số vừa đặt phải hiện ra
        if (!cap.current || say3(text) === capText) return;
        capText = say3(text);
        if (!text) return void cap.current.replaceChildren(); // không có chú thích: để khung rỗng thật sự (lớp `empty:hidden` ẩn nó)
        const [head, ...rest] = say3(text).split('\n');
        cap.current.replaceChildren(Object.assign(document.createElement('b'), {className: 'block text-[13px] font-semibold', textContent: head}), ...rest.map((r) => Object.assign(document.createElement('span'), {className: 'block text-xs opacity-75', textContent: r})));
      },
    };
    Object.assign(warm, {renderer, scene, camera});
    const update = def.setup(kit);
    const post = def.post?.(renderer, scene, camera) ?? null;
    // chỉ khi phát triển: máy đo hiệu năng đọc số lệnh vẽ / tam giác (`renderer.info`) của cảnh đang mở
    if (process.env.NODE_ENV !== 'production' && typeof window !== 'undefined') (window as unknown as {__stage?: unknown}).__stage = {renderer, scene, camera, controls, post: !!post};

    /** thẻ chú giải thành tấm dưới đáy (khung hẹp): nâng ảnh cảnh lên nửa chiều cao tấm để mô hình nằm trong phần còn trống */
    let lift = 0;
    let drawn = false; // đã vẽ ít nhất một khung (cảnh đã cập nhật lần đầu)
    const resize = () => {
      const w = el.clientWidth || 560;
      const h = el.clientHeight || 340;
      renderer.setSize(w, h, false);
      post?.setSize(w, h);
      camera.aspect = w / h;
      applyView(w, h);
    };
    /** cửa sổ nhìn của máy quay (thu vào phần trống bên trái bảng điều khiển, nâng lên trên tấm chú giải); không đụng kích thước canvas */
    const applyView = (w = el.clientWidth || 560, h = el.clientHeight || 340) => {
      // thu cảnh vào phần còn trống bên trái bảng điều khiển (k < 1) và căn giữa theo chiều dọc: không bị cắt mép như khi chỉ dời ảnh
      const free = w - Math.min(shiftRef.current, w * 0.45);
      if (free < w) {
        const k = free / w;
        camera.setViewOffset(w * k, h * k, 0, -(h - h * k) / 2, w, h); // cửa sổ lớn hơn ảnh đầy đủ nên thấy cảnh nhỏ lại, nằm sát trái
      } else if (lift > 0.5) {
        // tấm chú giải chiếm đáy: thu cảnh vào phần trống phía trên (không dời lên, dời thì mất đỉnh mô hình), giữa theo chiều ngang
        const k = Math.max(0.4, (h - 2 * lift) / h);
        camera.setViewOffset(w * k, h * k, -(w - w * k) / 2, 0, w, h);
      }
      else camera.clearViewOffset();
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
    // bàn tay trên bảng phấn cầm vật kéo được (toạ độ màn hình): trúng tia, hoặc tâm vật cách điểm tay dưới GRAB_R px (bàn tay to hơn vật nhỏ)
    if (grab) {
      const at = (x: number, y: number) => ({clientX: x, clientY: y}) as PointerEvent;
      const near = (x: number, y: number): {d: (typeof draggables)[number]; dist: number; point: THREE.Vector3} | null => {
        const g = grabbed(at(x, y));
        if (g?.d) return {d: g.d, dist: 0, point: g.point};
        const r = el.getBoundingClientRect();
        let best: {d: (typeof draggables)[number]; dist: number; point: THREE.Vector3} | null = null;
        for (const d of draggables) {
          if (!d.obj.visible) continue;
          // khoảng cách tới khung chữ nhật của vật trên màn hình (vật dài như lõi sắt: tay ở đầu lõi vẫn là "trúng")
          const b = shownBox(d.obj);
          if (b.isEmpty()) continue;
          let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
          for (let i = 0; i < 8; i++) {
            const q = V3.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).project(camera);
            const sx = r.left + ((q.x + 1) / 2) * r.width;
            const sy = r.top + ((1 - q.y) / 2) * r.height;
            x0 = Math.min(x0, sx), x1 = Math.max(x1, sx), y0 = Math.min(y0, sy), y1 = Math.max(y1, sy);
          }
          const dist = Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(y0 - y, 0, y - y1));
          if (dist < GRAB_R && (!best || dist < best.dist)) best = {d, dist, point: b.getCenter(new THREE.Vector3())};
        }
        return best;
      };
      // độ lệch tâm vật − chỗ đặt tay: vật đi theo tay mà không nhảy tâm về dưới lòng bàn tay (chuột vẫn kéo tuyệt đối như cũ)
      const off = new THREE.Vector3();
      const sph = new THREE.Spherical();
      let spin: [number, number] | null = null;
      grab.current = {
        hit: (x, y) => near(x, y)?.dist ?? null,
        el,
        rect: () => el.getBoundingClientRect(),
        anchor: () => {
          const d = active ?? draggables.find((q) => q.obj.visible && !shownBox(q.obj).isEmpty());
          if (!d) return null;
          const q = shownBox(d.obj).getCenter(V3).project(camera);
          const r = el.getBoundingClientRect();
          return [r.left + ((q.x + 1) / 2) * r.width, r.top + ((1 - q.y) / 2) * r.height];
        },
        inside: (x, y) => {
          const r = el.getBoundingClientRect();
          return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
        },
        start: (x, y, orbit) => {
          const g = near(x, y);
          spin = !g && orbit ? [x, y] : null;
          if (!g) return;
          active = g.d;
          controls.enabled = false;
          if (active.spec.plane) plane.copy(active.spec.plane);
          else plane.setFromNormalAndCoplanarPoint(camera.getWorldDirection(new THREE.Vector3()).negate(), g.point);
          off.set(0, 0, 0);
          toRay(at(x, y));
          if (ray.ray.intersectPlane(plane, hitPt)) plane.projectPoint(shownBox(active.obj).getCenter(off), off).sub(hitPt);
          active.spec.onStart?.();
        },
        move: (x, y) => {
          if (spin) {
            // xoay máy quay quanh tâm cảnh theo bước tay, như kéo chuột trên nền
            off.subVectors(camera.position, controls.target);
            sph.setFromVector3(off);
            sph.theta -= (x - spin[0]) * 0.008;
            sph.phi = Math.min(Math.PI - 0.1, Math.max(0.1, sph.phi - (y - spin[1]) * 0.008));
            camera.position.copy(controls.target).add(off.setFromSpherical(sph));
            camera.lookAt(controls.target);
            spin = [x, y];
            return;
          }
          if (!active) return;
          toRay(at(x, y));
          if (ray.ray.intersectPlane(plane, hitPt)) active.spec.onMove(hitPt.add(off));
        },
        pick: (x, y) => pickAt.current?.(x, y) ?? null,
        end: () => {
          spin = null;
          if (!active) return;
          active.spec.onEnd?.(hitPt);
          active = null;
          controls.enabled = true;
        },
      };
    }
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
    /** đặt các thẻ chú giải nổi (trước nhãn); trả vùng chúng chiếm để nhãn né */
    const placeCallouts = (W: number, H: number): Rect[] => {
      const out: Rect[] = [];
      for (const C of callouts) {
        if (!C.on) {
          if (C.root.style.opacity !== '0') {
            C.root.style.opacity = C.svg.style.opacity = '0';
            C.root.style.pointerEvents = 'none';
          }
          continue;
        }
        const sheet = W < CALLOUT_SHEET_W;
        if (C.dirty || sheet !== C.sheet) {
          // bề rộng cố định theo khung rồi đo chiều cao (chỉ khi chữ hay chế độ đổi)
          C.sheet = sheet;
          C.root.style.width = `${sheet ? W - 16 : Math.round(Math.min(320, Math.max(220, W * 0.36)))}px`;
          C.root.style.maxHeight = `${Math.round(sheet ? H * 0.42 : H - 16)}px`;
          C.w = C.root.offsetWidth;
          C.h = C.root.offsetHeight;
          C.dirty = false;
        }
        v.copy(C.pos).project(camera);
        const ax = ((v.x + 1) / 2) * W;
        const ay = ((1 - v.y) / 2) * H;
        const vis = v.z < 1 && ax >= 0 && ax <= W && ay >= 0 && ay <= H;
        const P = placeCallout({x: ax, y: ay, vis}, C.w, C.h, W, H, C.side, taken, C.avoid.map((b3) => screenBox(b3, W, H)).filter((r): r is Rect => !!r));
        C.side = P.side;
        // trượt mượt tới chỗ mới (xoay cảnh không làm thẻ giật); lần đầu hiện thì đặt thẳng
        C.x = Number.isNaN(C.x) ? P.left : C.x + (P.left - C.x) * 0.3;
        C.y = Number.isNaN(C.y) ? P.top : C.y + (P.top - C.y) * 0.3;
        if (Math.abs(C.x - P.left) < 0.5) C.x = P.left;
        if (Math.abs(C.y - P.top) < 0.5) C.y = P.top;
        C.root.style.transform = `translate3d(${Math.round(C.x)}px,${Math.round(C.y)}px,0)`;
        C.root.style.opacity = '1';
        C.root.style.pointerEvents = 'auto';
        C.svg.style.opacity = '1';
        if (P.line) {
          // đầu đoạn dẫn bám theo thẻ đang trượt, đuôi bám đúng điểm neo
          const [x1, y1, x2, y2] = P.line;
          const sx = x1 + (C.x - P.left);
          const sy = P.sheet ? C.y : y1 + (C.y - P.top);
          C.ln.setAttribute('x1', String(Math.round(sx)));
          C.ln.setAttribute('y1', String(Math.round(sy)));
          C.ln.setAttribute('x2', String(Math.round(x2)));
          C.ln.setAttribute('y2', String(Math.round(y2)));
          C.dot.setAttribute('cx', String(Math.round(x2)));
          C.dot.setAttribute('cy', String(Math.round(y2)));
          C.ln.style.display = C.dot.style.display = '';
        } else C.ln.style.display = C.dot.style.display = 'none';
        out.push({left: C.x, top: C.y, right: C.x + C.w, bottom: C.y + C.h});
      }
      return out;
    };
    const placeLabels = () => {
      if (!labels.length && !callouts.length && !lift) return;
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
      const res = layoutLabels({left: 0, top: 0, right: W, bottom: H}, [...taken, ...placeCallouts(W, H)], items);
      const want = callouts.reduce((m, C) => (C.on && C.sheet ? Math.max(m, (C.h + 8) / 2) : m), 0);
      if (Math.abs(want - lift) > 0.5) {
        lift += (want - lift) * 0.2;
        if (Math.abs(want - lift) <= 0.5) lift = want;
        applyView();
      }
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
    // ---- tự lùi máy quay cho vừa khung (chỉ khi nơi dùng bật `autoFit`: các mô hình trực quan của bảng; xem SceneDef.autoFit)
    let fitKey = '';
    let fitUntil = performance.now() + 3500; // lúc mở cảnh: mô hình Blender còn đang nạp
    let userZoomed = false;
    controls.addEventListener('start', () => {
      userZoomed = true;
      fitUntil = 0;
    });
    const fitCorner = new THREE.Vector3();
    const fitA = new THREE.Vector3();
    /**
     * Mức tràn khung của VẬT THỂ ĐẶC (mesh) đang hiện: ≤ 1 là nằm trong lề, > 1 là tràn (= tỉ lệ khoảng cách cần lùi).
     * Bỏ qua nét (đường sức, quỹ đạo, tia sáng: cố ý kéo dài), sàn / lưới / bầu trời, bóng đổ, vỏ gần như trong suốt.
     */
    const overflowFactor = (): number => {
      const W = renderer.domElement.clientWidth || 560;
      const H = renderer.domElement.clientHeight || 340;
      const m = 12;
      const c = controls.target.clone().project(camera);
      const cx = ((c.x + 1) / 2) * W;
      const cy = ((1 - c.y) / 2) * H;
      let k = 0;
      const visible = (o: THREE.Object3D) => {
        for (let x: THREE.Object3D | null = o; x; x = x.parent) if (!x.visible) return false;
        return true;
      };
      scene.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (!mesh.isMesh || !mesh.geometry || o.userData.noFit || !visible(o)) return;
        const mat = mesh.material as THREE.Material & {opacity?: number};
        if (!Array.isArray(mat) && ((mat as THREE.ShadowMaterial).isShadowMaterial || (mat.transparent && (mat.opacity ?? 1) < 0.15))) return;
        const g = mesh.geometry;
        if (!g.boundingBox) g.computeBoundingBox();
        const bb = g.boundingBox!;
        if (!Number.isFinite(bb.min.x)) return;
        fitA.set(bb.min.x, bb.min.y, bb.min.z).applyMatrix4(o.matrixWorld);
        fitCorner.set(bb.max.x, bb.max.y, bb.max.z).applyMatrix4(o.matrixWorld);
        if (fitA.distanceTo(fitCorner) > 22) return; // sàn, phông, bầu trời
        for (let i = 0; i < 8; i++) {
          fitCorner.set(i & 1 ? bb.max.x : bb.min.x, i & 2 ? bb.max.y : bb.min.y, i & 4 ? bb.max.z : bb.min.z).applyMatrix4(o.matrixWorld);
          if (fitCorner.distanceTo(camera.position) < camera.near * 4) continue;
          fitCorner.project(camera);
          if (fitCorner.z >= 1 || fitCorner.z <= -1) continue;
          const x = ((fitCorner.x + 1) / 2) * W;
          const y = ((1 - fitCorner.y) / 2) * H;
          if (x < cx) k = Math.max(k, (cx - x) / Math.max(20, cx - m));
          else k = Math.max(k, (x - cx) / Math.max(20, W - m - cx));
          if (y < cy) k = Math.max(k, (cy - y) / Math.max(20, cy - m));
          else k = Math.max(k, (y - cy) / Math.max(20, H - m - cy));
        }
      });
      return k;
    };
    const autoFit = (view: {p: Record<string, number>; s: Record<string, string>}) => {
      if (!fitOn.current || def.autoFit === false) return;
      const key = JSON.stringify([view.p, view.s]);
      if (key !== fitKey) {
        fitKey = key;
        // 1,5 s sau mỗi lần đổi số (tính theo thời gian: máy yếu chỉ ~10 khung/giây)
        fitUntil = Math.max(fitUntil, performance.now() + 1500);
        userZoomed = false;
      }
      if (performance.now() > fitUntil || userZoomed) return;
      const d = camera.position.distanceTo(controls.target);
      const k = overflowFactor();
      if (!(k > 0)) return;
      // tràn thì lùi ra; nhỏ lại thì tiến về khoảng nhìn chuẩn (không gần hơn def.dist)
      const want = Math.min(controls.maxDistance, k > 1 ? d * k * 1.04 : k < 0.85 && d > def.dist * 1.01 ? Math.max(def.dist, d * k * 1.08) : d);
      if (Math.abs(want - d) / d > 0.01) camera.position.sub(controls.target).multiplyScalar(1 + ((want - d) / d) * 0.4).add(controls.target);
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
      autoFit(view);
      if (post) post.render();
      else renderer.render(scene, camera);
      drawn = true;
      placeLabels();
    };
    frame();

    return () => {
      cancelAnimationFrame(raf);
      if (grab) grab.current = null;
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
      callouts.forEach((C) => (C.root.remove(), C.svg.remove()));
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
      className={`relative w-full overflow-hidden cursor-grab active:cursor-grabbing ${fill ? 'h-full' : `${frameClass ?? (tall ? 'aspect-[4/5] max-h-[76vh]' : 'aspect-[560/340]')} rounded-2xl border`} ${dark ? 'border-[#1B1B4B] text-[#E8E6F5]' : 'border-[#1D1B16]/15 text-[#1D1B16]'}`}
    >
      {fill ? (
        // cảnh đầy khung (phòng thực hành): câu gợi ý nằm ngay dưới khung chú thích, cùng một cột, nên điện thoại hẹp không bị chồng chữ
        <div className="pointer-events-none absolute bottom-3 left-4 flex max-w-[calc(100%-2rem)] flex-col items-start gap-1 sm:max-w-[70%]" style={shiftRef.current ? {maxWidth: `max(10rem, min(70%, calc(100% - ${shiftRef.current}px - 2rem)))`} : undefined /* bảng điều khiển đang mở: chữ xuống dòng chứ không chui xuống dưới bảng */}>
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
