import * as THREE from 'three';
import {loadModel, partOf} from './labParts';
import {clamp, display, dots, fix, mat, restart, type FxBuild, type FxCtx, type FxLive} from './benchMotion';

/**
 * Chuyển động của các bài thực hành SGK môn SINH trong /lab (cùng khung với `benchMotion.ts` của môn Lí): dụng cụ và mẫu vật phản ứng theo
 * đúng thanh trượt và lựa chọn của bài. Mọi con số (mức co nguyên sinh, thời gian mất màu, pH, góc uốn, năng suất, số cá thể…) lấy từ chính
 * hàm `measure` của bài với nhiễu bằng 0, nên hình và bảng số liệu luôn nói cùng một điều. Toạ độ theo bộ dụng cụ Blender (`bench_parts.py`, hàm `bio`).
 */

/** phần động chạy tự do (không gắn thanh trượt) của các bài Sinh */
export const BIO_FX_PARTS: Record<string, number[]> = {
  BIOMOLECULES: [1],
  TROPISM: [1],
  APICAL_DOMINANCE: [1, 2],
  METAMORPHOSIS: [1],
  MODIFICATION: [1, 2],
  QUADRAT: [1, 2],
  COMMUNITY: [1, 2],
};

// ------------------------------------------------------------------ dụng cụ vẽ nhỏ
type Row = Record<string, number>;
/** số đo "thật" của bài ở trạng thái hiện tại (nhiễu 0); nhớ theo trạng thái để không tính lại mỗi khung hình */
function truth(c: FxCtx) {
  let key = '';
  let row: Row = {};
  return (L: FxLive, s: Record<string, string> = L.s): Row => {
    const k = JSON.stringify([L.p, s]);
    if (s !== L.s) return c.e.measure(L.p, s, () => 0.5, 0);
    if (k !== key) {
      key = k;
      row = c.e.measure(L.p, L.s, () => 0.5, 0);
    }
    return row;
  };
}
const num = (v: number, d = 0) => (Number.isFinite(v) ? v : d);
const solid = (root: THREE.Object3D, geo: THREE.BufferGeometry, color: string, x: number, y: number, z: number, glowing = 0.15) => {
  const m = new THREE.Mesh(geo, mat(color, {emissive: glowing}));
  m.position.set(x, y, z);
  root.add(m);
  return m;
};
const tint = (m: THREE.Mesh, from: string, to: string, t: number) => {
  const c = (m.material as THREE.MeshStandardMaterial).color.set(from).lerp(new THREE.Color(to), clamp(t, 0, 1));
  (m.material as THREE.MeshStandardMaterial).emissive.copy(c);
};
/** số ngẫu nhiên lặp lại được */
const rand = (seed: number) => () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};
/**
 * Màn quan sát: thị trường kính hiển vi (tròn) hoặc màn hình (chữ nhật) vẽ bằng canvas, đặt nghiêng về phía người nhìn.
 * `draw(key, fn)` chỉ vẽ lại khi `key` đổi; `fn` vẽ trong hệ 256 × 256 (hoặc 256 × cao).
 */
function screen(root: THREE.Object3D, x: number, y: number, z: number, w: number, h: number, round: boolean, tilt = -0.5, px = 256) {
  const cv = document.createElement('canvas');
  cv.width = px;
  cv.height = Math.round((px * h) / w);
  const g = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv);
  const face = new THREE.Mesh(round ? new THREE.CircleGeometry(w / 2, 48) : new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({map: tex}));
  face.position.set(x, y, z);
  face.rotation.x = tilt;
  root.add(face);
  if (round) {
    face.userData.lens = true;
    const rim = new THREE.Mesh(new THREE.RingGeometry(w / 2, w / 2 + 0.05, 48), new THREE.MeshBasicMaterial({color: '#1D1B16'}));
    face.add(rim);
  }
  let last = '';
  const draw = (key: string, fn: (g: CanvasRenderingContext2D, W: number, H: number) => void) => {
    if (key === last || !g) return;
    last = key;
    g.save();
    g.filter = 'none';
    g.fillStyle = '#F6F3E8';
    g.fillRect(0, 0, cv.width, cv.height);
    fn(g, cv.width, cv.height);
    g.restore();
    tex.needsUpdate = true;
  };
  return Object.assign(draw, {mesh: face});
}
/** bọt / hơi / giọt: `n` hạt đi từ đáy lên (dir = 1) hoặc rơi xuống (dir = −1) trong một cột, số hạt hiện theo `rate` 0..1 */
function stream(root: THREE.Object3D, n: number, r: number, color: string, x: number, y0: number, z: number, h: number, spread: number, dir = 1) {
  const d = dots(root, n, r, color, 0.5);
  const R = rand(n * 7 + Math.round(x * 100));
  const off = Array.from({length: n}, () => [R(), (R() - 0.5) * spread, (R() - 0.5) * spread] as const);
  const run = (T: number, rate: number, speed = 0.5, X = x, Y = y0, Z = z) => {
    for (let i = 0; i < n; i++) {
      const u = (off[i][0] + T * speed) % 1;
      d.put(i, X + off[i][1], Y + (dir > 0 ? u : 1 - u) * h, Z + off[i][2], i < Math.round(clamp(rate, 0, 1) * n) ? 1 : 0);
    }
  };
  return Object.assign(run, {mesh: d.mesh});
}

/** tế bào trong thị trường kính: lưới chữ nhật (hành), mảng tròn (miệng, men, rễ) */
function cells(g: CanvasRenderingContext2D, W: number, o: {size: number; shape: 'brick' | 'blob' | 'yeast' | 'round'; wall: string; fill: string; inner?: (x: number, y: number, s: number, i: number) => void}) {
  const R = rand(11);
  let i = 0;
  if (o.shape === 'brick') {
    for (let y = -o.size; y < W + o.size; y += o.size * 0.62) {
      const shift = (Math.round(y / (o.size * 0.62)) % 2) * o.size * 0.5;
      for (let x = -o.size + shift; x < W + o.size; x += o.size) {
        g.fillStyle = o.fill;
        g.strokeStyle = o.wall;
        g.lineWidth = Math.max(2.5, o.size * 0.05);
        g.fillRect(x, y, o.size, o.size * 0.62);
        g.strokeRect(x, y, o.size, o.size * 0.62);
        o.inner?.(x + o.size / 2, y + o.size * 0.31, o.size, i++);
      }
    }
    return;
  }
  const n = Math.round(clamp((W / o.size) ** 2 * (o.shape === 'round' ? 0.75 : 0.4), 3, 90));
  for (let k = 0; k < n; k++) {
    const x = R() * W;
    const y = R() * W;
    const s = o.size * (0.8 + R() * 0.4);
    g.fillStyle = o.fill;
    g.strokeStyle = o.wall;
    g.lineWidth = Math.max(1.2, s * 0.05);
    g.beginPath();
    g.ellipse(x, y, s * 0.5, s * (o.shape === 'yeast' ? 0.36 : 0.44), R() * 3, 0, 6.3);
    g.fill();
    g.stroke();
    if (o.shape === 'yeast' && k % 3 === 0) {
      g.beginPath();
      g.ellipse(x + s * 0.5, y + s * 0.1, s * 0.22, s * 0.18, 0, 0, 6.3);
      g.fill();
      g.stroke();
    }
    o.inner?.(x, y, s, i++);
  }
}
const dot = (g: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) => {
  g.fillStyle = color;
  g.beginPath();
  g.arc(x, y, r, 0, 6.3);
  g.fill();
};

/** bước chuẩn bị thứ `i` đã xong chưa (không có thông tin bước = coi như xong) */
const done = (L: FxLive, i: number) => L.steps?.[i] !== false;
const green = new THREE.Color('#5E9E4A');
/** màn / thị trường chưa có ánh sáng: tối */
const dark = (g: CanvasRenderingContext2D, W: number, H: number) => {
  g.fillStyle = '#14151A';
  g.fillRect(0, 0, W, H);
};
/** các lưới của bộ dụng cụ đứng yên dùng vật liệu tên `name` (tìm một lần khi bộ dụng cụ đã tải) */
function byMat(c: FxCtx, name: string) {
  let found: THREE.Mesh[] | null = null;
  return () => {
    const set = found ? null : c.set?.();
    if (set) {
      found = [];
      set.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.isMesh && (m.material as THREE.Material).name === name) found!.push(m);
      });
    }
    return found ?? [];
  };
}
/** đèn bàn chiếu thật xuống mẫu (không vẽ quả cầu sáng quanh bóng đèn) */
function lampLight(root: THREE.Object3D, x: number, y: number, z: number, to: [number, number, number]) {
  const light = new THREE.SpotLight('#FFE9B8', 0, 0, 0.6, 0.6, 0);
  light.position.set(x, y, z);
  light.target.position.set(...to);
  root.add(light, light.target);
  return Object.assign((a: number) => void (light.intensity = a), {light});
}
/** cây hoa trên thảm cỏ: `n[i]` cây loài i nằm trong khung vuông cạnh `s` đặt ở `at`; ngoài khung rải thêm theo mật độ `dens[i]` (cây / ô) */
function flora(root: THREE.Object3D, colors: string[], cap: number) {
  const stem = dots(root, cap * colors.length, 0, '#6FA83A', 0.05, new THREE.CylinderGeometry(0.006, 0.008, 0.14, 5).translate(0, 0.07, 0));
  const head = colors.map((col, i) => dots(root, cap, 0, col, 0.1, new THREE.SphereGeometry(0.03 + 0.003 * (i % 3), 10, 8).scale(1, 0.6, 1).translate(0, 0.14 + 0.015 * i, 0)));
  const core = dots(root, cap, 0, '#E3B341', 0.1, new THREE.SphereGeometry(0.013, 8, 6).translate(0, 0.157, 0));
  return {
    fill(n: number[], at: [number, number], s: number, w: number, d: number, how: 'even' | 'random' | 'clump', dens: number[], R: () => number) {
      const hubs = Array.from({length: 4}, () => [-0.6 + (R() - 0.5) * (w - 0.6), (R() - 0.5) * (d - 0.5)]);
      const inside = (x: number, z: number, m: number) => Math.abs(x - at[0]) < s / 2 + m && Math.abs(z - at[1]) < s / 2 + m;
      colors.forEach((_, k) => {
        const inN = Math.min(cap, n[k]);
        const side = Math.ceil(Math.sqrt(Math.max(1, inN)));
        const out = Math.min(cap - inN, Math.round((dens[k] * (w * d - s * s)) / (s * s)));
        for (let i = 0; i < cap; i++) {
          let x = 0;
          let z = 0;
          let show = 0;
          if (i < inN) {
            // trong khung: chia ô nhỏ rồi xê dịch cho các cây không che nhau, đếm được từng cây
            const step = (s * 0.88) / side;
            const wob = how === 'even' ? 0.2 : 0.7;
            x = at[0] + ((i % side) - (side - 1) / 2) * step + (R() - 0.5) * step * wob;
            z = at[1] + (Math.floor(i / side) - (side - 1) / 2) * step + (R() - 0.5) * step * wob;
            show = 1;
          } else if (i < inN + out) {
            const hub = hubs[i % hubs.length];
            for (let t = 0; t < 8 && !show; t++) {
              x = how === 'clump' ? hub[0] + (R() - 0.5) * 0.6 : -0.6 + (R() - 0.5) * (w - 0.15);
              z = how === 'clump' ? hub[1] + (R() - 0.5) * 0.45 : (R() - 0.5) * (d - 0.15);
              show = inside(x, z, 0.05) || Math.abs(x + 0.6) > w / 2 - 0.05 || Math.abs(z) > d / 2 - 0.05 ? 0 : 1;
            }
          }
          stem.put(k * cap + i, x, 0.04, z, show);
          head[k].put(i, x, 0.04, z, show);
          if (k === 0) core.put(i, x, 0.04, z, show);
        }
      });
    },
  };
}

// ------------------------------------------------------------------ từng bài
export const BIO_FX: Record<string, FxBuild> = {
  // giá năm ống: ống nào đã cho mẫu / đã nhỏ thuốc thử thì giữ màu của ống đó; ống Benedict phải nhúng vào cốc nước nóng rồi mới đổi màu
  BIOMOLECULES: (c) => {
    const tr = truth(c);
    const r = restart();
    const SAMPLES = ['starch', 'glucose', 'protein', 'lipid', 'water'];
    const REAGENTS = ['iodine', 'benedict', 'biuret', 'sudan'];
    const PLAIN = ['#EDE6CF', '#D8C48A', '#F3EFD8', '#E8C84A', '#CFE3F0'];
    const BASE = ['#C9963A', '#4A9BE0', '#6BB4E8', '#E07A5A'];
    const POS = ['#2A1B5E', '#C4502A', '#7A3FB0', '#D4261A'];
    const tubes = SAMPLES.map((_, i) => {
      const m = solid(c.root, new THREE.CylinderGeometry(0.047, 0.047, 0.2, 14), PLAIN[i], -1.94 + 0.22 * i, 0.2, 0, 0.1);
      m.visible = false;
      return m;
    });
    const res: ({j: number; pos: boolean} | null)[] = SAMPLES.map(() => null);
    const drop = stream(c.root, 3, 0.018, '#C9963A', 0, 0.3, 0, 0.3, 0, -1);
    const bath = solid(c.root, new THREE.CylinderGeometry(0.047, 0.047, 0.2, 14), '#4A9BE0', 1.85, 0.36, -0.1, 0.1);
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.5, 16, 1, true), new THREE.MeshStandardMaterial({color: '#EAF4F8', transparent: true, opacity: 0.3, roughness: 0.1, side: THREE.DoubleSide}));
    glass.position.set(1.85, 0.5, -0.1);
    c.root.add(glass);
    const boil = stream(c.root, 12, 0.014, '#FFFFFF', 1.95, 0.18, -0.1, 0.26, 0.4);
    let rows = 0;
    return (_dt, L, T) => {
      const i = Math.max(0, SAMPLES.indexOf(L.s.sample));
      const j = Math.max(0, REAGENTS.indexOf(L.s.reagent));
      const t = L.rows > 0 ? Math.min(r(L, T), 12) : r(L, T) * 0;
      if (L.rows > rows) res[i] = {j, pos: ((L.row ?? tr(L)).pos ?? 0) > 0.5};
      rows = L.rows;
      if (done(L, 0)) tubes[i].visible = true;
      // đổi thuốc thử là lấy ống mới với mẫu sạch
      if (res[i] && res[i]!.j !== j) res[i] = null;
      const ben = res[i]?.j === 1;
      const heating = ben && t > 3.6 && t < 7.4;
      tubes.forEach((m, k) => {
        const q = res[k];
        const run = k === i ? (t - 3.3) / (q?.j === 1 ? 4 : 1) : 1;
        if (!q || (k === i && t < 3.1)) tint(m, PLAIN[k], PLAIN[k], 0);
        else tint(m, BASE[q.j], q.pos ? POS[q.j] : BASE[q.j], run);
      });
      if (heating) tint(bath, BASE[1], res[i]!.pos ? POS[1] : BASE[1], (t - 3.3) / 4);
      bath.visible = glass.visible = heating;
      if (done(L, 0)) tubes[i].visible = !heating;
      const tubeX = -1.94 + 0.22 * i;
      const go = clamp((t - 1.2) / 1.3, 0, 1) - clamp((t - 4.2) / 1.2, 0, 1);
      const e = go * go * (3 - 2 * go);
      const pip = c.part(1);
      if (pip) pip.position.set(0.3 + (tubeX - 0.3) * e, 0.62 + Math.sin(e * Math.PI) * 0.35 + (t < 1.2 ? -0.18 * Math.sin((t / 1.2) * Math.PI) : 0), 0.4 * (1 - e));
      (drop.mesh.material as THREE.MeshStandardMaterial).color.set(BASE[j]);
      drop(T, t > 2.6 && t < 3.8 ? 1 : 0, 1.6, tubeX, 0.3, 0);
      boil(T, done(L, 1) ? 1 : 0, 0.7);
    };
  },

  // thị trường kính hiển vi: chỉ có ảnh khi đã đặt tiêu bản và bật đèn; tế bào to nhỏ theo vật kính, mờ theo ốc chỉnh nét
  CELL_OBSERVE: (c) => {
    const view = screen(c.root, 1.15, 0.78, -0.55, 1.15, 1.15, true);
    return (_dt, L) => {
      const obj = Number(L.s.obj) || 4;
      const blur = Math.abs(L.p.focus ?? 0) * 0.9;
      const lit = done(L, 1);
      const has = done(L, 0);
      view(`${lit}|${has}|${L.s.sample}|${obj}|${blur}`, (g, W, H) => {
        if (!lit) return dark(g, W, H);
        if (!has) return;
        g.filter = blur > 0.2 ? `blur(${blur.toFixed(1)}px)` : 'none';
        const size = {4: 22, 10: 52, 40: 150}[obj] ?? 40;
        if (L.s.sample === 'onion') cells(g, W, {size: size * 1.5, shape: 'brick', wall: '#5B2E7A', fill: '#E6D3EC', inner: (x, y, s) => dot(g, x + s * 0.2, y, s * 0.07, '#5B2E7A')});
        else if (L.s.sample === 'cheek') cells(g, W, {size: size * 1.2, shape: 'blob', wall: '#6FA3C9', fill: '#DCEBF5', inner: (x, y, s) => dot(g, x, y, s * 0.1, '#2459C9')});
        else cells(g, W, {size: size * 0.45, shape: 'yeast', wall: '#9A8A4A', fill: '#F3EBC2'});
      });
    };
  },

  // nhỏ dung dịch lên lam kính (một lần mỗi lần đo); trong thị trường, khối nguyên sinh chất co lại (NaCl) rồi căng trở lại (nước cất)
  PLASMOLYSIS: (c) => {
    const tr = truth(c);
    const view = screen(c.root, 0.35, 0.8, -0.7, 1.15, 1.15, true);
    const drip = stream(c.root, 3, 0.018, '#9FD3F0', -0.8, 0.58, 0.08, 0.35, 0.02, -1);
    const r = restart();
    let shown = 100;
    return (dt, L, T) => {
      const R = clamp(num((L.row ?? tr(L)).R, 100), 20, 100);
      shown += (R - shown) * Math.min(1, dt * 2.5);
      drip(T, L.rows > 0 && r(L, T) < 1 ? 1 : 0, 1.4);
      const has = done(L, 0);
      view(`${has}|${Math.round(shown)}`, (g, W) => {
        if (!has) return;
        cells(g, W, {
          size: 74,
          shape: 'brick',
          wall: '#5B2E5A',
          fill: '#FBF7F0',
          inner: (x, y, s) => {
            const k = shown / 100;
            g.fillStyle = '#A0429A';
            // căng nước: áp sát thành tế bào; mất nước: co lại, tròn dần
            const w = s * 0.96 * k;
            const h = s * 0.57 * k;
            g.beginPath();
            g.roundRect(x - w / 2, y - h / 2, w, h, (h / 2) * clamp((1 - k) * 2.5, 0.05, 1));
            g.fill();
          },
        });
      });
    };
  },

  // ba ống hồ tinh bột + iodine trên giá trong bể: bấm giờ thì màu xanh đen nhạt dần nhanh hay chậm theo hoạt tính enzyme; nước chỉ sủi khi gần sôi
  ENZYME: (c) => {
    const tr = truth(c);
    const tubes = [0, 1, 2].map((i) => solid(c.root, new THREE.CylinderGeometry(0.0505, 0.0505, 0.22, 14), '#1B1D4A', -1.15 + 0.25 * i, 0.37, 0, 0.1));
    const show = display(c.root, -1.4, 0.06, 0.459, 0.28, 0.09, '#FFB36B');
    const boil = stream(c.root, 18, 0.016, '#FFFFFF', -0.9, 0.16, 0, 0.36, 1.2);
    const r = restart();
    return (_dt, L, T) => {
      const row = L.row ?? tr(L);
      const minutes = clamp(num(row.t, 60), 1.5, 14);
      const active = num(row.v, 0) > 1;
      // 1 giây trên màn ≈ 1 phút thí nghiệm; enzyme biến tính thì không bao giờ mất màu
      const t = L.rows > 0 ? r(L, T) : r(L, T) * 0;
      tubes.forEach((m) => {
        m.visible = done(L, 1);
        tint(m, '#1B1D4A', '#E8DDA0', active ? t / minutes : 0);
      });
      show(`${fix(L.p.T, 0)} °C`);
      boil(T, (L.p.T - 85) / 15, 0.9);
    };
  },

  // thị trường kính: tế bào chóp rễ / bao phấn, phần đang phân chia có nhiễm sắc thể xếp hàng hoặc tách hai cực; chưa nhuộm thì gần như không thấy gì
  MITOSIS_SLIDE: (c) => {
    const tr = truth(c);
    const view = screen(c.root, -0.45, 0.85, -0.8, 1.1, 1.1, true);
    return (_dt, L) => {
      const row = L.row ?? tr(L);
      const has = done(L, 1);
      const stained = L.s.stain === 'yes';
      const share = stained ? clamp(num(row.D, 0) / Math.max(1, num(row.n, 40)), 0, 1) : 0;
      view(`${has}|${L.s.sample}|${stained}|${share.toFixed(2)}`, (g, W) => {
        if (!has) return;
        cells(g, W, {
          size: L.s.sample === 'anther' ? 46 : 38,
          shape: 'round',
          wall: stained ? '#8A4A5A' : '#D9D2C2',
          fill: stained ? '#F7E3E6' : '#F3EFE6',
          inner: (x, y, s, i) => {
            if (!stained) return;
            const dividing = (i * 0.618) % 1 < share;
            g.strokeStyle = '#8E1B3A';
            g.lineWidth = 2.4;
            if (!dividing) return dot(g, x, y, s * 0.17, '#B03A5A');
            const phase = i % 3;
            for (const side of phase === 0 ? [0] : [-1, 1]) {
              g.beginPath();
              g.moveTo(x + side * s * (phase === 1 ? 0.14 : 0.25), y - s * 0.22);
              g.lineTo(x + side * s * (phase === 1 ? 0.14 : 0.25), y + s * 0.22);
              g.stroke();
            }
          },
        });
      });
    };
  },

  // mặt sữa trong bốn hũ đông lại và ngả màu khi pH hạ; hộp điều nhiệt hiện nhiệt độ ủ, pH chỉ hiện sau khi đã đo
  YOGURT: (c) => {
    const tr = truth(c);
    const curd = [[-0.28, -0.28], [0.28, -0.28], [-0.28, 0.28], [0.28, 0.28]].map(([dx, dz]) => solid(c.root, new THREE.CylinderGeometry(0.172, 0.172, 0.02, 24), '#FFFFFF', -1 + dx, 0.385, dz, 0.1));
    const show = display(c.root, 0.1, 0.1, 0.932, 0.62, 0.11, '#FFB36B');
    return (_dt, L) => {
      const full = done(L, 1);
      const set = clamp((6.6 - num(tr(L).pH, 6.6)) / 2, 0, 1);
      curd.forEach((m) => {
        m.visible = full;
        tint(m, '#FFFFFF', '#F1E2B0', set);
      });
      show(`${fix(L.p.T, 0)}°C${L.row ? ` pH ${fix(num(L.row.pH), 1)}` : ''}`);
    };
  },

  // máy tính bảng trên bàn tổng hợp: biểu đồ cột phẳng của đúng lượt khảo sát vừa nhập, chưa có phiếu thì trống
  VIRUS_SURVEY: (c) => {
    const view = screen(c.root, 0.7, 0.034, 0.2, 1.3, 0.9, false, -Math.PI / 2);
    return (_dt, L) => {
      const row = L.row;
      const v = row ? [num(row.kp), num(row.yp)] : [];
      view(v.join() || 'trống', (g, W, H) => {
        g.fillStyle = '#1D1B16';
        g.textAlign = 'center';
        g.font = '700 15px sans-serif';
        g.fillText(row ? `Kết quả ${L.p.n} phiếu` : 'Chưa nhập phiếu', W / 2, 20);
        v.forEach((q, i) => {
          const x = W * (0.3 + 0.4 * i);
          const h2 = ((H - 66) * clamp(q, 0, 100)) / 100;
          g.fillStyle = ['#C4261A', '#1F7A4D'][i];
          g.fillRect(x - 24, H - 24 - h2, 48, h2);
          g.fillStyle = '#1D1B16';
          g.fillText(`${fix(q, 0)}%`, x, H - 29 - h2);
          g.font = '600 12px sans-serif';
          g.fillText(['đã mắc', 'biết cách phòng'][i], x, H - 8);
          g.font = '700 15px sans-serif';
        });
      });
    };
  },

  // số trên cân giảm đúng bằng lượng nước mất trong 1 giờ; ngắt lá thì cây trụi, bôi vaseline mặt trên thì lá bóng; đèn sáng theo cường độ
  TRANSPIRATION: (c) => {
    const lamp = lampLight(c.root, -0.5, 1.5, -0.2, [-0.6, 0.6, 0]);
    const show = display(c.root, -0.6, 0.12, 0.2575, 0.66, 0.13);
    const leaves = byMat(c, 'leaf');
    const r = restart();
    return (_dt, L, T) => {
      const m = L.row ? num(L.row.m, 0) : 0;
      const p1 = c.part(1);
      if (p1) lamp.light.position.x = p1.position.x - 0.5;
      lamp(done(L, 1) ? L.p.L / 12 : 0);
      for (const q of leaves()) {
        q.visible = L.s.c !== 'none';
        (q.material as THREE.MeshStandardMaterial).roughness = L.s.c === 'upper' ? 0.12 : 0.6;
      }
      show(`${fix(352.18 - m * clamp(r(L, T) / 2, 0, 1), 2)} g`);
    };
  },

  // nhúng giấy: dung môi dâng một lần tới vạch đích, kéo bốn vạch sắc tố lên các độ cao khác nhau (Rf riêng của từng chất)
  PIGMENT: (c) => {
    const tr = truth(c);
    const BANDS = ['car', 'xan', 'chla', 'chlb'];
    const COLORS = ['#E8922A', '#E3C341', '#2E7D5B', '#9DB341'];
    const band = COLORS.map((col) => solid(c.root, new THREE.BoxGeometry(0.15, 0.03, 0.01), col, 0.8, 0.25, 0.006, 0.1));
    const spot = solid(c.root, new THREE.BoxGeometry(0.15, 0.03, 0.01), '#3F8F3A', 0.8, 0.25, 0.006, 0.1);
    const front = solid(c.root, new THREE.BoxGeometry(0.2, 0.006, 0.01), '#7FB8E8', 0.8, 0.25, 0.006, 0.1);
    const r = restart();
    return (_dt, L, T) => {
      const rise = L.rows > 0 ? clamp(r(L, T) / 5, 0, 1) : r(L, T) * 0;
      const top = 0.25 + (L.p.ds / 10) * 0.85 * rise;
      front.position.y = top;
      front.visible = rise > 0;
      spot.visible = done(L, 0) && rise < 0.05;
      BANDS.forEach((b, i) => {
        const rf = L.row && b === L.s.b ? L.row.Rf : tr(L, {...L.s, b}).Rf;
        band[i].visible = rise >= 0.05;
        band[i].position.y = 0.25 + (top - 0.25) * clamp(num(rf, 0.5), 0, 1);
      });
    };
  },

  // lá đun trong cồn (cách thủy) mất màu xanh, cồn xanh dần; mảnh lá trắng trong đĩa nhỏ iodine rồi mới đổi sang xanh tím theo lượng tinh bột
  LEAF_STARCH: (c) => {
    const leaf = solid(c.root, new THREE.BoxGeometry(0.26, 0.014, 0.14), '#E8E3C2', 1.7, 0.036, 0.4, 0.05);
    const inPot = solid(c.root, new THREE.BoxGeometry(0.2, 0.014, 0.13), '#2E8B3A', 0.5, 0.32, 0, 0.05);
    inPot.rotation.z = 0.5;
    const lamp = lampLight(c.root, -1.4, 1.5, -0.5, [-1.9, 0.7, 0]);
    const boil = stream(c.root, 14, 0.014, '#FFFFFF', 0.5, 0.2, 0, 0.3, 0.5);
    const alcohol = byMat(c, 'ethanol');
    const r = restart();
    let bleach = 0;
    return (dt, L, T) => {
      const cooking = done(L, 2);
      bleach = cooking ? Math.min(1, bleach + dt / 5) : 0;
      lamp(done(L, 1) && L.p.h > 0 ? 2.5 : 0);
      tint(inPot, '#2E8B3A', '#E8E3C2', bleach);
      inPot.visible = cooking && bleach < 1;
      for (const m of alcohol()) (m.material as THREE.MeshStandardMaterial).color.set('#E4EEE0').lerp(green, bleach * 0.8);
      leaf.visible = bleach >= 1;
      tint(leaf, '#E8E3C2', '#1B1D3A', L.row ? (num(L.row.S) / 100) * clamp(r(L, T) / 1.5, 0, 1) : 0);
      boil(T, cooking ? 1 : 0, 0.8);
    };
  },

  // khí từ bình hạt đang chọn sục qua nước vôi trong: hạt sống thải CO₂ làm nước vôi đục, hạt luộc thì không; cảm biến hiện số vừa đo
  SEED_RESPIRATION: (c) => {
    const tr = truth(c);
    const bubble = stream(c.root, 8, 0.014, '#FFFFFF', 1, 0.12, 0.3, 0.26, 0.05);
    const cloud = [0, 1].map((i) => solid(c.root, new THREE.CylinderGeometry(0.047, 0.047, 0.26, 12), '#CFE3F0', 1 + i * 0.5, 0.23, 0.3, 0.1));
    cloud.forEach((m) => ((m.material as THREE.MeshStandardMaterial).transparent = true));
    const show = display(c.root, 2.3, 0.24, -0.148, 0.38, 0.12);
    const turbid = [0, 0];
    return (dt, L, T) => {
      const on = L.ready !== false;
      const co2 = on ? num((L.row ?? tr(L)).co2, 0) : 0;
      const i = L.s.g === 'boiled' ? 1 : 0;
      bubble(T, co2 / 15, 0.6 + co2 * 0.05, 1 + i * 0.5, 0.12, 0.3);
      turbid[i] = clamp(turbid[i] + dt * co2 * 0.01, 0, 1);
      cloud.forEach((m, k) => {
        tint(m, '#CFE3F0', '#FFFFFF', turbid[k]);
        (m.material as THREE.MeshStandardMaterial).opacity = 0.25 + 0.7 * turbid[k];
      });
      show(L.row ? `CO2 ${fix(co2, 1)}` : on ? 'CO2 --' : '');
    };
  },

  // máy đo chỉ hiện huyết áp tâm thu và mạch của đúng lần vừa đo
  CIRCULATION: (c) => {
    const show = display(c.root, 1.7, 0.3, 0.3075, 0.56, 0.2, '#7CFFB2');
    return (_dt, L) => show(L.row ? `${Math.round(num(L.row.sbp))} ♥${Math.round(num(L.row.hr))}` : done(L, 2) ? '--- ♥--' : '');
  },

  // hướng sáng: cây mầm trong hộp đen uốn về lỗ đèn; hướng trọng lực: khay đặt nằm nghiêng, ngọn uốn ngược lên (đối chứng gắn lên clinostat quay đều);
  // hướng nước: rễ hạt nảy mầm trên giấy ẩm uốn về phía cuộn bông ướt. Góc uốn đúng bằng góc sẽ đo được
  TROPISM: (c) => {
    const tr = truth(c);
    const seedling = (parent: THREE.Object3D, x: number, y: number, z: number, root: boolean) => {
      const col = root ? '#F0EBD8' : '#7DB341';
      const g = new THREE.Group();
      g.position.set(x, y, z);
      parent.add(g);
      // sáu đốt nối nhau: góc uốn chia đều nên thân cong trơn như thật
      const joints: THREE.Group[] = [];
      let at: THREE.Object3D = g;
      for (let i = 0; i < 6; i++) {
        const q = new THREE.Group();
        q.position.y = i ? 0.062 : 0;
        at.add(q);
        solid(q, new THREE.CapsuleGeometry(root ? 0.011 - i * 0.0012 : 0.013, 0.062, 4, 8), col, 0, 0.031, 0, 0.05);
        joints.push(q);
        at = q;
      }
      if (root) solid(g, new THREE.SphereGeometry(0.035, 14, 10), '#C9A15A', 0, 0, 0, 0).scale.set(0.8, 1.2, 0.7);
      else
        for (const s of [-1, 1]) {
          const lf = solid(at, new THREE.SphereGeometry(0.05, 12, 8), '#2E8B3A', s * 0.045, 0.07, 0, 0.05);
          lf.scale.set(1, 0.18, 0.6);
          lf.rotation.z = s * 0.35;
        }
      return {g, joints};
    };
    const box = new THREE.Group();
    c.root.add(box);
    const stems = [0, 1, 2].map((i) => seedling(box, -0.26 + i * 0.22, 0.08, 0, false));
    const roots = [0, 1, 2, 3].map((i) => {
      const q = seedling(c.root, 1.88 + i * 0.17, 0.125, 0.14, true);
      q.g.rotation.x = Math.PI / 2; // nằm trên mặt giấy ẩm, chóp rễ hướng về người nhìn
      return q;
    });
    const lamp = lampLight(c.root, -1.0, 0.75, -0.4, [-1.9, 0.35, 0]);
    let shown = 0;
    return (dt, L, T) => {
      const a = num((L.row ?? tr(L)).a, 0);
      shown += (a - shown) * Math.min(1, dt * 2);
      const ty = L.s.ty;
      const each = ((shown * Math.PI) / 180) / 5;
      const tray = c.part(2);
      const lay = ty === 'gravity' && done(L, 0);
      if (tray && lay) {
        tray.rotation.x = Math.PI / 2;
        tray.position.y += 0.17;
      }
      box.position.copy(tray?.position ?? box.position);
      box.rotation.copy(tray?.rotation ?? box.rotation);
      stems.forEach(({g, joints}, i) => {
        g.visible = done(L, 0) && ty !== 'water';
        const k = each * (0.94 + i * 0.06);
        joints.forEach((q, n) => q.rotation.set(n && lay ? -k : 0, 0, n && !lay ? -k : 0));
      });
      roots.forEach(({g, joints}, i) => {
        g.visible = done(L, 0) && ty === 'water';
        joints.forEach((q, n) => (q.rotation.z = n ? -each * (0.91 + i * 0.06) : 0));
      });
      lamp(done(L, 1) && ty === 'light' ? 2.5 : 0);
      const disc = c.part(1);
      if (disc && done(L, 1) && ty === 'gravity' && L.s.grp === 'ctrl') disc.rotation.z = T * 1.2;
    };
  },

  // hai cây cùng tuổi: bên trái để nguyên, ngọn vươn cao dần; bên phải bị cắt ngọn (đoạn ngọn rơi xuống cạnh chậu), rồi cành bên mọc ra theo ngày
  APICAL_DOMINANCE: (c) => {
    let tip: THREE.Object3D | null = null;
    let fall = 0;
    let day = 0;
    return (dt, L) => {
      const cut = done(L, 1);
      day += (L.p.d - day) * Math.min(1, dt * 2);
      c.part(1)?.scale.setScalar(cut ? clamp(0.02 + day / 26, 0.02, 1.1) : 0.001);
      const top = c.part(2);
      if (!top) return;
      top.position.y = 1.7;
      top.scale.set(1, 0.12 + day / 28, 1);
      if (!tip) {
        tip = top.clone();
        c.root.add(tip);
      }
      fall = cut ? Math.min(1, fall + dt * 1.6) : 0;
      const u = fall * fall;
      tip.position.set(0.7 + 0.42 * u, 1.1 - 1.06 * u, 0.42 * u);
      tip.rotation.z = -1.5 * u;
      tip.scale.set(1, 1.2, 1);
    };
  },

  // mặt lát cắt vẽ đúng số vòng gỗ của thân đang đặt; ô kính lúp phóng to dải từ tâm ra vỏ (cứ 10 vòng có một chấm ghim) để học sinh tự đếm
  TREE_AGE: (c) => {
    const tr = truth(c);
    const face = screen(c.root, 0, 0.1, 0, 1, 1, true, -Math.PI / 2, 512);
    face.mesh.children[0].visible = false;
    const lens = screen(c.root, 1.35, 0.72, -0.6, 1.0, 1.0, true, -0.5, 512);
    const widths = (n: number, D: number) => {
      // vòng rộng hẹp khác nhau theo năm mưa nhiều / ít; tổng đúng bằng bán kính
      const R = rand(D * 7 + n);
      const w = Array.from({length: n}, () => 0.7 + 0.6 * R());
      const sum = w.reduce((a, b) => a + b, 0);
      let at = 0;
      return w.map((q) => (at += q / sum));
    };
    return (_dt, L) => {
      const D = L.p.D;
      const n = Math.max(1, Math.round(num((L.row ?? tr(L)).n, 10)));
      const s = (D * 0.0065) / 0.31;
      face.mesh.scale.setScalar(0.57 * s);
      face.mesh.position.y = 0.034 + 0.0665 * s;
      face(`${D}|${n}`, (g, W) => {
        g.fillStyle = '#E3C28F';
        g.fillRect(0, 0, W, W);
        g.strokeStyle = '#8A5A2E';
        g.lineWidth = Math.min(3.5, 80 / n);
        for (const u of widths(n, D)) {
          g.beginPath();
          g.arc(W / 2, W / 2, (W / 2) * u * 0.98, 0, 6.3);
          g.stroke();
        }
      });
      lens.mesh.visible = done(L, 0);
      lens(`${D}|${n}`, (g, W) => {
        g.fillStyle = '#E3C28F';
        g.fillRect(0, 0, W, W);
        // tâm thân ở mép trái, vỏ ở mép phải
        widths(n, D).forEach((u, i) => {
          g.strokeStyle = '#7A4A22';
          g.lineWidth = Math.min(5, 110 / n);
          g.beginPath();
          g.arc(W * 0.03, W / 2, W * 0.92 * u, -1.5, 1.5);
          g.stroke();
          if ((i + 1) % 10 === 0) dot(g, W * 0.03 + W * 0.92 * u, W / 2, 7, '#C4261A');
        });
        dot(g, W * 0.03, W / 2, 5, '#4A3220');
        g.fillStyle = '#4A3220';
        g.fillRect(W * 0.957, 0, W * 0.05, W);
      });
    };
  },

  // vật nuôi đúng loài và đúng giai đoạn của ngày đang xem: trứng → ấu trùng → (nhộng) → trưởng thành; cỡ con vật theo chiều dài
  METAMORPHOSIS: (c) => {
    const tr = truth(c);
    const g = Object.fromEntries(['frogEgg', 'legs', 'moltEgg', 'worm', 'pupa', 'pod'].map((k) => [k, new THREE.Group()])) as Record<'frogEgg' | 'legs' | 'moltEgg' | 'worm' | 'pupa' | 'pod', THREE.Group>;
    for (const q of Object.values(g)) c.root.add(q);
    const R = rand(3);
    for (let i = 0; i < 22; i++) {
      const p = [-1.55 + 0.22 * (R() - 0.5), 0.12 + 0.09 * R(), 0.12 + 0.2 * (R() - 0.5)] as const;
      const jelly = solid(g.frogEgg, new THREE.SphereGeometry(0.028, 12, 10), '#DDE8EA', ...p, 0.02);
      Object.assign(jelly.material, {transparent: true, opacity: 0.4});
      solid(g.frogEgg, new THREE.SphereGeometry(0.011, 8, 8), '#1D1B16', ...p, 0);
    }
    for (const [dx, dz] of [[-0.5, 0.1], [-0.1, -0.2], [0.3, 0.15]]) for (const s of [-1, 1]) solid(g.legs, new THREE.CapsuleGeometry(0.008, 0.07, 4, 8), '#3A4A2A', -1.4 + dx - 0.05 + 1.5, -0.03, dz + s * 0.05, 0).rotation.set(s * 0.9, 0, 0.5);
    for (let i = 0; i < 9; i++) solid(g.moltEgg, new THREE.SphereGeometry(0.012, 8, 8), '#F1E7B5', 0.63 + (i % 3) * 0.03, 0.565, -0.03 + Math.floor(i / 3) * 0.03, 0.05);
    for (let i = 0; i < 9; i++) solid(g.worm, new THREE.SphereGeometry(i === 8 ? 0.028 : 0.026, 12, 10), i === 8 ? '#4A5A1E' : i % 2 ? '#8CC04A' : '#7DB341', 0.58 + i * 0.03, 0.585 + 0.018 * Math.sin(i * 0.8), 0, 0.05);
    const cocoon = solid(g.pupa, new THREE.SphereGeometry(0.045, 14, 12), '#8A9A3A', 0.5, 0.36, 0.05, 0.05);
    cocoon.scale.set(0.8, 2, 0.8);
    for (let i = 0; i < 12; i++) solid(g.pod, new THREE.CapsuleGeometry(0.009, 0.035, 4, 8), '#D9B36A', 0.75 + 0.1 * R(), 0.05 + 0.02 * R(), 0.12 + 0.08 * R(), 0.05).rotation.z = 1.2;
    // con trưởng thành: cùng mẫu vật như trên khay chọn
    const adult: Partial<Record<'frog' | 'butterfly' | 'grasshopper', THREE.Object3D>> = {};
    void loadModel('/models/bench-props.glb')
      .then((lib) => {
        for (const k of ['frog', 'butterfly', 'grasshopper'] as const) {
          const q = partOf(lib, `Prop_${k}`);
          if (!q) continue;
          for (const m of q.mats) if (m.name === 'tint') m.color.set('#E8922A');
          q.obj.visible = false;
          c.root.add(q.obj);
          adult[k] = q.obj;
        }
      })
      .catch(() => undefined);
    return (_dt, L, T) => {
      const row = L.row ?? tr(L);
      const k = Math.max(1, Math.round(num(row.k, 1)));
      const len = num(row.L, 10);
      const wet = done(L, 0);
      const sp = L.s.sp;
      g.frogEgg.visible = wet && sp === 'frog' && k === 1;
      const tad = c.part(1);
      if (tad) {
        tad.visible = wet && sp === 'frog' && (k === 2 || k === 3);
        tad.scale.setScalar(clamp(0.45 + len / 45, 0.5, 1.2));
        tad.position.x += 0.12 * Math.sin(T * 0.8);
        tad.position.z += 0.05 * Math.sin(T * 1.3);
        if (g.legs.parent !== tad) tad.add(g.legs);
      }
      g.legs.visible = k === 3;
      g.moltEgg.visible = sp === 'butterfly' && k === 1;
      g.worm.visible = sp === 'butterfly' && k === 2;
      g.pupa.visible = sp === 'butterfly' && k === 3;
      g.pod.visible = sp === 'grasshopper' && k === 1;
      if (adult.frog) {
        adult.frog.visible = wet && sp === 'frog' && k >= 4;
        adult.frog.position.set(-0.85, 0.355, 0.2);
        adult.frog.rotation.y = 2.6;
        adult.frog.scale.setScalar(0.6);
      }
      if (adult.butterfly) {
        adult.butterfly.visible = sp === 'butterfly' && k >= 4;
        adult.butterfly.position.set(0.7, 0.5, 0);
        adult.butterfly.rotation.x = 0.12 * Math.sin(T * 2);
      }
      if (adult.grasshopper) {
        adult.grasshopper.visible = sp === 'grasshopper' && k >= 2;
        adult.grasshopper.position.set(0.72, 0.03, 0.12);
        adult.grasshopper.scale.setScalar(clamp(len / 40, 0.3, 1.1));
      }
    };
  },

  // khay 20 cành / hoa theo dõi: cây sống đứng thẳng, lá xanh; cây chết héo nâu — học sinh đếm số sống
  PROPAGATION: (c) => {
    const tr = truth(c);
    const leafGeo = new THREE.SphereGeometry(0.06, 10, 8).scale(1, 0.25, 0.7).translate(0.05, 0, 0);
    const make = (stem: string, leaf: string, h: number) => [dots(c.root, 20, 0, stem, 0.05, new THREE.CylinderGeometry(0.01, 0.012, h, 6).translate(0, h / 2, 0)), dots(c.root, 20, 0, leaf, 0.05, leafGeo.clone().translate(0, h * 0.95, 0)), dots(c.root, 20, 0, leaf, 0.05, leafGeo.clone().rotateY(2.6).translate(0, h * 0.7, 0))];
    const live = make('#7DB341', '#2E8B3A', 0.24);
    const dead = make('#6B4A2A', '#8A6A3A', 0.1);
    return (_dt, L) => {
      const planted = done(L, 0);
      const k = L.ready === false ? 20 : Math.round(num((L.row ?? tr(L)).k, 0));
      for (let i = 0; i < 20; i++) {
        // cây chết xen kẽ ngẫu nhiên, không dồn về một phía
        const ok = (i * 7) % 20 < k;
        const x = -1.85 + i * 0.195;
        for (const q of live) q.put(i, x, 0.08, -0.95, planted && ok ? 1 : 0);
        for (const q of dead) q.put(i, x, 0.08, -0.95, planted && !ok ? 1 : 0);
      }
    };
  },

  // bọt nước rửa chén trong dịch nghiền; dịch lọc nhỏ giọt qua phễu; rót cồn thì sợi DNA trắng nổi dần trong ống
  DNA_EXTRACT: (c) => {
    const foam = dots(c.root, 16, 0.02, '#FFFFFF', 0.05);
    const drip = stream(c.root, 3, 0.014, '#C9A07A', -0.45, 0.22, -0.3, 0.4, 0, -1);
    const dna = dots(c.root, 14, 0.012, '#FFFFFF', 0.4);
    const R = rand(9);
    const spots = Array.from({length: 16}, () => [0.15 * Math.sqrt(R()), 6.28 * R()] as const);
    let shown = 0;
    return (dt, L, T) => {
      spots.forEach(([q, a], i) => foam.put(i, -1.4 + q * Math.cos(a), 0.2, -0.3 + q * Math.sin(a), L.s.lysis === 'yes' ? 1 : 0));
      drip(T, L.s.filter === 'yes' ? 1 : 0, 1.2);
      // sợi DNA chỉ hiện sau khi đã rót cồn (đã đo), nhiều hay ít theo đúng lượng vừa thu
      const want = L.row ? clamp(num(L.row.y, 0) / 2, 0, 1) : 0;
      shown += (want - shown) * Math.min(1, dt * 1.5);
      for (let i = 0; i < 14; i++) dna.put(i, 1.79 + 0.022 * Math.sin(i * 1.3 + T * 0.4), 0.3 + i * 0.022, 0.022 * Math.cos(i * 1.3 + T * 0.4), i < Math.round(shown * 14) ? 1 : 0);
    };
  },

  // màn hình nối kính hiển vi: các nhóm nhiễm sắc thể tương đồng của tiêu bản đang đặt; không ghi sẵn số, học sinh tự đếm
  CHROMOSOME_MUTATION: (c) => {
    const view = screen(c.root, 1.6, 0.75, -0.26, 1.36, 0.86, false, 0);
    return (_dt, L) => {
      const on = done(L, 0) && done(L, 1);
      view(`${on}|${L.s.sl}`, (g, W, H) => {
        if (!on) return dark(g, W, H);
        const sets = {normal: 2, trisomy: 2, triploid: 3, tetraploid: 4}[L.s.sl as 'normal'] ?? 2;
        const kinds = 8;
        const R = rand(5);
        g.lineCap = 'round';
        g.strokeStyle = '#5B2E7A';
        for (let k = 0; k < kinds; k++) {
          const copies = sets + (L.s.sl === 'trisomy' && k === 2 ? 1 : 0);
          for (let j = 0; j < copies; j++) {
            const x = 20 + k * ((W - 40) / (kinds - 1)) + (j - (copies - 1) / 2) * 6.5;
            const y = H * 0.5 + (R() - 0.5) * 12;
            const len = 16 + (kinds - k) * 4.5;
            g.lineWidth = 4;
            // hai nhánh thắt lại ở tâm động
            for (const [a, b] of [[y - len, y - len * 0.2], [y - len * 0.05, y + len]]) {
              g.beginPath();
              g.moveTo(x, a);
              g.lineTo(x, b);
              g.stroke();
            }
          }
        }
      });
    };
  },

  // hai hàng cây (giống A, giống B) cao thấp theo năng suất ở lượng đạm đang chọn; cân hiện năng suất của lần thu hoạch vừa ghi
  MODIFICATION: (c) => {
    const tr = truth(c);
    const show = display(c.root, 2.2, 0.12, 0.3575, 0.6, 0.13);
    const h = [0.4, 0.4];
    return (dt, L) => {
      ['A', 'B'].forEach((g, i) => {
        const y = num(tr(L, {...L.s, g}).y, 3);
        h[i] += (clamp(0.35 + y / 7, 0.3, 1.7) - h[i]) * Math.min(1, dt * 2);
        c.part(i + 1)?.scale.set(1, h[i], 1);
      });
      show(L.row ? `${fix(num(L.row.y), 1)} tấn/ha` : '0,0');
    };
  },

  // thảm cỏ quanh ô: mỗi lần đặt khung là một chỗ mới của khu; trong khung có ĐÚNG số cây sẽ ghi vào phiếu, ngoài khung rải theo kiểu phân bố của khu
  QUADRAT: (c) => {
    const tr = truth(c);
    const field = flora(c.root, ['#F4F1E2'], 90);
    let key = '';
    let at: [number, number] = [-0.6, 0];
    return (_dt, L) => {
      const k = `${L.s.site}|${L.rows}`;
      if (k !== key) {
        key = k;
        const R = rand((L.s.site ?? 'A').charCodeAt(0) * 91 + L.rows * 17);
        for (let i = 0; i < 3; i++) R();
        if (L.rows > 0) at = [-0.6 + 2.2 * (R() - 0.5), 0.7 * (R() - 0.5)];
        field.fill([Math.round(num((L.row ?? tr(L)).n, 0))], at, 0.9, 3.4, 1.9, L.s.site === 'A' ? 'even' : L.s.site === 'B' ? 'random' : 'clump', [8], R);
      }
      c.part(1)?.position.set(at[0], 0.02, at[1]);
    };
  },

  // như bài ô tiêu chuẩn nhưng năm loài, mỗi loài một màu hoa; rừng có cây gỗ, đồng cỏ và ruộng lúa thì không
  COMMUNITY: (c) => {
    const tr = truth(c);
    const field = flora(c.root, ['#F4F1E2', '#E8B93A', '#E07A9A', '#7A4FB0', '#C4402A'], 120);
    const trees = ['trunk', 'crown'].map((m) => byMat(c, m));
    let key = '';
    let at: [number, number] = [-0.6, 0];
    return (_dt, L) => {
      const k = `${L.s.site}|${L.rows}`;
      if (k !== key) {
        key = k;
        const R = rand((L.s.site ?? 'f').charCodeAt(0) * 53 + L.rows * 17);
        for (let i = 0; i < 3; i++) R();
        if (L.rows > 0) at = [-0.6 + 2.0 * (R() - 0.5), 0.6 * (R() - 0.5)];
        const row = L.row ?? tr(L);
        const n = ['a', 'b', 'c', 'd', 'e'].map((q) => Math.round(num(row[q], 0)));
        field.fill(n, at, 1, 3.6, 1.9, 'random', n.map((q) => q * 0.8), R);
      }
      for (const m of trees) for (const q of m()) q.visible = L.s.site === 'forest';
      c.part(1)?.position.set(at[0], 0.02, at[1]);
    };
  },

  // cây thủy sinh nhả bọt khí theo số cây và giờ chiếu sáng; đèn bể sáng khi bật; máy đo hiện O₂ hòa tan của lần vừa đo
  MINI_ECOSYSTEM: (c) => {
    const o2 = stream(c.root, 18, 0.01, '#FFFFFF', -0.5, 0.35, -0.12, 0.4, 1.4);
    const lamp = lampLight(c.root, -0.5, 1.09, -0.2, [-0.5, 0, -0.1]);
    lamp.light.angle = 0.42; // chỉ rọi trong bể
    const show = display(c.root, 1.7, 0.15, 0.506, 0.28, 0.1);
    return (_dt, L, T) => {
      o2(T, done(L, 1) && done(L, 2) ? (L.p.pl / 10) * (L.p.L / 16) : 0, 0.5);
      lamp(done(L, 2) ? L.p.L / 8 : 0);
      show(L.row ? fix(num(L.row.O2), 1) : '--');
    };
  },
};
