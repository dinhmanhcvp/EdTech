import * as THREE from 'three';
import {SIM_BY_ID} from '../../utils/lab/hands/sims';
import {PMSM} from '../../utils/lab/hands/sims/advanced';
import {fmt, fromUnit, toUnit} from '../../utils/lab/hands/sims/types';
import {grips, type Grip, type Lab} from './HandsChemOps3D';
import type {SimLive} from './HandsSims3D';
import {ADVANCED_SCENES} from './HandsSimsAdvanced3D';
import {THPT_SCENES, Z, clamp} from './HandsSimsThpt3D';
import {padRate} from '../../utils/lab/hands/handTracker';
import {DEAD_WORLD, turnDelta, type handPointers} from './handsKit';
import {rimLight} from './rimLight';
import {pieceOf, posePiece, trayFor} from './simPieces';
import {V, solid} from './handsModels';
import {dress, loadModel, partOf, place} from './labParts';
import type {Kit} from './Stage3D';

/**
 * Bảy bài Kĩ thuật còn lại (pid, foc, harmonic, fatigue, quadruped, surgery, slam) làm bằng THAO TÁC TRÊN THIẾT BỊ, không còn núm và ổ lắp ở mép bàn.
 * Cảnh vẽ thiết bị vẫn là cảnh cũ (`THPT_SCENES` / `ADVANCED_SCENES`); lớp này thêm các bộ phận điều khiển gắn ngay dưới thiết bị
 * (núm xoay trên bảng điều khiển, công tắc, cần kéo dây cao su, vật chọn thả vào chỗ lắp) và chỉ ghi vào `live.v` / `live.act`.
 * Mỗi núm có hai phím − / + ngay phía trước (vặn núm bằng tay qua webcam khó chính xác); thanh trượt ở bảng bên vẫn điều khiển cùng một trạng thái.
 * shortcut: tốc độ động cơ (foc, harmonic) là núm chứ chưa phải cần ga như bài turbine; đổi nếu cần ngay trên thân máy.
 */
type Hands = ReturnType<typeof handPointers>;
const LAB = '/models/lab-parts.glb';
const SWEEP = 1.5 * Math.PI; // núm xoay 270°
const H = 0.04; // bề dày tủ điều khiển
const LEVER = 0.7; // góc gạt công tắc (rad)
const v3 = new THREE.Vector3();

type Option = {label: string; value: number; color: string};

/** bộ dựng điều khiển: mỗi hàm thêm một bộ cầm vào `list` và một hàm vẽ lại vào `ups` */
function controls(k: Kit, P: Hands, live: SimLive) {
  const spec = SIM_BY_ID[live.id];
  const list: Grip[] = [];
  const ups: (() => void)[] = [];
  const keys: THREE.Vector3[] = [];
  const rim = rimLight();
  const hold: {G: ReturnType<typeof grips> | null} = {G: null};
  const lib = loadModel(LAB).catch(() => null);
  const param = (id: string) => spec.params.find((p) => p.id === id)!;
  const plain: THREE.Object3D[] = []; // hình khối tạm: ẩn khi mô hình Blender tải xong
  const swap = (fn: (lib: THREE.Group) => boolean) => void lib.then((l) => l && fn(l) && undefined);
  /** tủ điều khiển: vỏ thép sẫm, mặt nhôm; núm và phím − / + gắn trên đó */
  const panel = (w: number, d: number, x: number, z: number, title: string) => {
    const zc = z + 0.27;
    solid(k.scene, new THREE.BoxGeometry(w, H, d + 0.35), '#2F3237', {metal: 0.4, rough: 0.5, x, y: H / 2, z: zc});
    solid(k.scene, new THREE.BoxGeometry(w - 0.08, 0.004, d + 0.27), '#B9BEC4', {metal: 0.75, rough: 0.38, x, y: H + 0.002, z: zc});
    k.label(title)(V(x, 0.05, zc + d / 2 + 0.4));
  };

  /** núm xoay trên bảng điều khiển: đưa tay vòng quanh núm (góc trên mặt bàn); chuột: kéo vòng quanh núm */
  const dial = (id: string, x: number, z: number, title: string) => {
    const p = param(id);
    const c = V(x, 0.2, z);
    const base = solid(k.scene, new THREE.CylinderGeometry(0.44, 0.47, 0.03, 32), '#2C2F33', {x, y: 0.015, z});
    const cap = solid(k.scene, new THREE.CylinderGeometry(0.2, 0.22, 0.2, 28), '#E3B341', {x, y: 0.18, z});
    solid(cap, new THREE.BoxGeometry(0.05, 0.05, 0.17), '#1D1B16', {y: 0.12, z: -0.09});
    const tag = k.label(title);
    swap((l) => {
      place(k.scene, l, 'KnobDial', [x, 0, z], [base]);
      dress(cap, partOf(l, 'KnobCap'));
      return true;
    });
    const angle = (ptr: {ndc: THREE.Vector2}) => {
      const at = P.onPlane(ptr.ndc.x, ptr.ndc.y, 0.2, v3);
      return Math.hypot(at.z - z, at.x - x) < DEAD_WORLD ? NaN : Math.atan2(at.z - z, at.x - x);
    };
    let a0 = 0;
    list.push({
      at: () => c,
      down: (ptr) => (a0 = angle(ptr)),
      hold: (ptr) => {
        const a = angle(ptr);
        const da = turnDelta(a0, a);
        a0 = a;
        live.set(id, fromUnit(p, clamp(toUnit(p, live.v[id]) + da / SWEEP, 0, 1)));
      },
    });
    const g = list[list.length - 1];
    ups.push(() => {
      cap.rotation.y = -(-SWEEP / 2 + toUnit(p, live.v[id]) * SWEEP);
      (cap.material as THREE.MeshStandardMaterial).color.set(hold.G?.by(g) ? '#D9481C' : '#E3B341');
      tag(V(x, 0.1, z - 0.6), undefined, `${title}: ${fmt(p, live.v[id])}`);
    });
    // hai phím − / +: đưa điểm nhón tới trên phím là đổi giá trị (chuột: nhấn giữ), giữ lâu đổi nhanh dần
    for (const dir of [-1, 1]) {
      const key = V(x + dir * 0.2, 0.09 + H, z + 0.62);
      const m = solid(k.scene, new THREE.CylinderGeometry(0.11, 0.125, 0.09, 24), dir > 0 ? '#2E9B57' : '#C4261A', {x: key.x, y: 0.045 + H, z: key.z});
      k.label(dir > 0 ? '+' : '−', '#FBF9F4', true)(V(key.x, 0.14 + H, key.z));
      keys.push(key);
      let t0 = 0;
      let kept = 0;
      ups.push(() => {
        const now = performance.now();
        const dt = Math.min((now - t0) / 1000, 0.05);
        t0 = now;
        const on = P.ptrs.some((ptr) => ptr.active && (ptr.hand || ptr.down) && !list.some((q) => hold.G?.by(q) === ptr) && P.distAt(ptr.ndc.x, ptr.ndc.y, key) < (ptr.hand || ptr.touch ? 0.11 : 0.06));
        kept = on ? kept + dt : 0;
        const rate = padRate(kept);
        if (rate) live.set(id, fromUnit(p, clamp(toUnit(p, live.v[id]) + dir * rate * dt, 0, 1)));
        m.position.y = H + (on ? 0.02 : 0.045);
        m.material.emissive.set(on ? (dir > 0 ? '#1E9E4D' : '#8A1A12') : '#000000');
      });
    }
  };

  /** công tắc dao: cầm cần gạt sang bên kia (sang trái = đóng) */
  const flip = (x: number, z: number, title: string, isOn: () => boolean, set: (on: boolean) => void) => {
    const SW = V(x, 0.2, z);
    const lever = new THREE.Group();
    lever.position.copy(SW);
    k.scene.add(lever);
    const parts = [
      solid(k.scene, new THREE.BoxGeometry(1.1, 0.08, 1.7), '#2C2F33', {x, y: 0.04, z: z - 0.35}),
      solid(lever, new THREE.BoxGeometry(0.07, 0.07, 0.85), '#B9BEC5', {z: -0.42}),
    ];
    const tip = solid(lever, new THREE.SphereGeometry(0.13, 16, 12), '#D9481C', {z: -0.85});
    const lamp = solid(k.scene, new THREE.SphereGeometry(0.09, 16, 12), '#55524B', {x: x + 0.5, y: 0.12, z: z + 0.4});
    k.label(title)(V(x, 0.6, z + 0.75));
    k.label('BẬT', '#35C46A')(V(x - 0.5, 0.25, z - 0.8));
    swap((l) => {
      const base = place(k.scene, l, 'SwitchBase', [x, 0, z], [parts[0]]);
      const lv = partOf(l, 'SwitchLever');
      if (lv) {
        lever.add(lv.obj);
        (parts[1].material as THREE.Material).visible = false;
        (tip.material as THREE.Material).visible = false;
      }
      return !!base;
    });
    let angle = isOn() ? LEVER : -LEVER;
    let held = false;
    const at = V();
    list.push({
      at: () => tip.getWorldPosition(at),
      down: () => (held = true),
      hold: (ptr) => {
        const p = P.onPlane(ptr.ndc.x, ptr.ndc.y, 0.2, v3);
        angle = clamp(Math.atan2(-(p.x - SW.x), -(p.z - SW.z)), -LEVER, LEVER);
      },
      up: () => {
        held = false;
        const next = angle > 0;
        if (next !== isOn()) set(next);
      },
    });
    ups.push(() => {
      if (!held) angle += ((isOn() ? LEVER : -LEVER) - angle) * 0.3;
      lever.rotation.y = angle;
      (lamp.material as THREE.MeshStandardMaterial).color.set(isOn() ? '#35C46A' : '#55524B');
      (lamp.material as THREE.MeshStandardMaterial).emissive.set(isOn() ? '#1E9E4D' : '#000000');
    });
  };

  /** cần kéo dây cao su: kéo về bên trái rồi buông; độ kéo 0…1 đưa cho `release` */
  const pull = (x0: number, z: number, color: string, title: string, release: (amount: number) => void) => {
    const rest = V(x0 - 0.15, 0.17, z);
    const rail = solid(k.scene, new THREE.BoxGeometry(1.5, 0.05, 0.12), '#A8ADB3', {x: x0 - 0.75, y: 0.05, z});
    const handle = solid(k.scene, new THREE.BoxGeometry(0.2, 0.24, 0.4), color, {x: rest.x, y: rest.y, z});
    const band = solid(k.scene, new THREE.BoxGeometry(1, 0.04, 0.04), '#C8722A', {x: x0, y: 0.2, z});
    k.label(title)(V(x0 - 0.75, 0.5, z + 0.45));
    swap((l) => {
      place(k.scene, l, 'PullRail', [x0 - 0.75, 0, z], [rail]);
      dress(handle, partOf(l, 'PullHandle'))?.mats.forEach((m) => m.color.set(color));
      return true;
    });
    let amount = 0;
    let held = false;
    list.push({
      at: () => handle.position,
      down: () => (held = true),
      hold: (ptr) => (amount = clamp((rest.x - P.onPlane(ptr.ndc.x, ptr.ndc.y, 0.2, v3).x) / 1.1, 0, 1)),
      up: () => {
        held = false;
        if (amount > 0.1) release(amount);
      },
    });
    ups.push(() => {
      if (!held) amount *= 0.55; // buông tay: cần bật về
      handle.position.x = rest.x - amount * 1.1;
      const len = Math.max(0.05, x0 - handle.position.x - 0.1);
      band.scale.x = len;
      band.position.x = x0 - len / 2;
    });
  };

  /** vật chọn bày trên khay: cầm đặt vào thiết bị (hoặc nhấp nhanh) để lắp; vật đang lắp nằm ở thiết bị, còn lại ở khay */
  const tokens = (pickId: string, title: string, options: Option[], home: [number, number], dx: number, socket: THREE.Vector3, get: () => number, set: (v: number) => void) => {
    const made = options.map((o) => pieceOf(live.id, pickId, o.value, o.color)!);
    const xc = home[0] + ((options.length - 1) * dx) / 2;
    k.label(title)(V(xc, 0.15, home[1] - 0.55));
    const tray = trayFor(options.length * dx + 0.06);
    tray.position.set(xc, 0, home[1]);
    k.scene.add(tray);
    options.forEach((o, i) => {
      const hm = V(home[0] + i * dx, 0.02, home[1]);
      const m = new THREE.Group();
      m.position.copy(hm);
      m.add(made[i].obj);
      k.scene.add(m);
      k.label(o.label, undefined, true)(V(hm.x, 0.02, hm.z + 0.4));
      const grabAt = V();
      let x = 0;
      let y = 0;
      let moved = false;
      const g: Grip = {
        at: () => (m.visible ? grabAt.copy(m.position).setY(m.position.y + 0.12) : grabAt.set(0, -99, 0)),
        down: (ptr) => {
          x = ptr.ndc.x;
          y = ptr.ndc.y;
          moved = false;
        },
        hold: (ptr) => (moved ||= Math.hypot(ptr.ndc.x - x, ptr.ndc.y - y) > 0.03),
        up: (ptr) => {
          if (!moved || P.distAt(ptr.ndc.x, ptr.ndc.y, socket) < 0.2) set(o.value);
        },
      };
      list.push(g);
      ups.push(() => {
        const cur = options.reduce((b, q, j) => (Math.abs(q.value - get()) < Math.abs(options[b].value - get()) ? j : b), 0) === i;
        const ptr = hold.G?.by(g);
        m.position.lerp(ptr ? P.carry(ptr, 0.5, v3) : cur ? socket : hm, ptr ? 0.5 : cur ? 0.7 : 0.22);
        posePiece(made[i], m, hm, socket, cur, !!ptr);
        if (ptr || (m.visible && P.ptrs.some((q) => q.active && !q.down && P.distAt(q.ndc.x, q.ndc.y, g.at()) < q.reach * 0.7))) rim.want(made[i].obj);
      });
    });
  };

  return {list, ups, hold, keys, rim, P, dial, flip, pull, tokens, panel, plain};
}
type B = ReturnType<typeof controls>;

const make =
  (scene: (c: {k: Kit; live: SimLive}) => (now: number, dt: number) => string, build: (b: B, c: {k: Kit; P: Hands; live: SimLive}) => void): Lab =>
  ({k, P, live}) => {
    const b = controls(k, P, live);
    const run = scene({k, live});
    build(b, {k, P, live});
    const G = grips(P, b.list);
    b.hold.G = G;
    return {
      grab: (nx, ny) => G.grab(nx, ny) || b.keys.some((q) => P.distAt(nx, ny, q) < 0.1),
      step(now, dt) {
        G.step(dt);
        b.ups.forEach((u) => u());
        b.rim.step(dt);
        return run(now, dt);
      },
    };
  };

const mk = (labels: string[], values: number[], colors: string[]): Option[] => labels.map((label, i) => ({label, value: values[i], color: colors[i]}));

// ------------------------------------------------------------------ xe tự cân bằng PID: ba núm trên bộ điều khiển, kéo cần để đẩy xe
const pidLab = make(THPT_SCENES.pid, (b, {live}) => {
  b.panel(4.2, 1.3, -1.9, 1.0, 'Bộ điều khiển PID');
  b.dial('kp', -3.2, 1.0, 'Tỉ lệ P');
  b.dial('ki', -1.9, 1.0, 'Tích phân I');
  b.dial('kd', -0.6, 1.0, 'Vi phân D');
  b.pull(3.75, 0.9, '#D9481C', 'Đẩy xe: kéo cần rồi buông', () => live.act('push'));
});

// ------------------------------------------------------------------ FOC: kéo mũi tên dòng trên đồ thị d–q, núm tốc độ, công tắc contactor
const CX = 1.3;
const R = 1.15;
const focLab = make(ADVANCED_SCENES.foc, (b, {k, P, live}) => {
  const tip = V();
  const at = () => tip.set(CX + clamp(live.v.id / PMSM.Imax, -1, 0) * R, 0.09, Z - clamp(live.v.iq / PMSM.Imax, 0, 1) * R);
  // đầu mũi tên là một núm tròn đặc cầm được
  const ring = solid(k.scene, new THREE.SphereGeometry(0.085, 20, 14), '#FF9A4D', {rough: 0.35});
  k.label('Kéo mũi tên dòng')(V(CX - 0.7, 0.1, Z + 1.75));
  b.list.push({
    at,
    hold: (ptr) => {
      const p = P.onPlane(ptr.ndc.x, ptr.ndc.y, 0.09, v3);
      live.set('id', Math.round(clamp((p.x - CX) / R, -1, 0) * PMSM.Imax));
      live.set('iq', Math.round(clamp((Z - p.z) / R, 0, 1) * PMSM.Imax));
    },
  });
  b.ups.push(() => ring.position.copy(at()));
  b.dial('rpm', -2.4, 1.0, 'Tốc độ');
  let on = false;
  b.flip(3.0, 1.0, 'Contactor', () => on, (next) => {
    on = next;
    live.act(on ? 'start' : 'stop');
  });
});

// ------------------------------------------------------------------ Harmonic Drive: thả bánh mềm vào tâm vành, núm tốc độ và tải
const harmonicLab = make(ADVANCED_SCENES.harmonic, (b, {live}) => {
  const zf = [120, 160, 200, 240, 300, 320];
  b.tokens('zf', 'Bánh mềm (số răng)', mk(zf.map(String), zf, zf.map(() => '#8A93A6')), [-3.3, 1.7], 0.55, V(0, 0.45, Z), () => live.v.zf, (v) => live.set('zf', v));
  b.panel(3.4, 1.3, 2.0, 1.0, 'Động cơ dẫn động');
  b.dial('rpm', 1.4, 1.0, 'Tốc độ');
  b.dial('load', 2.7, 1.0, 'Tải');
});

// ------------------------------------------------------------------ thử mỏi: chọn vật liệu và vết cắt trên mẫu, núm tải
const fatigueLab = make(ADVANCED_SCENES.fatigue, (b, {live}) => {
  b.tokens('alloy', 'Vật liệu mẫu', mk(['Nhôm', 'Thép', 'Titan'], [1, 2, 3], ['#C9CED6', '#8A93A6', '#6B7380']), [-3.4, 1.0], 0.5, V(1.0, 0.45, Z), () => live.v.alloy, (v) => live.set('alloy', v));
  const a0 = [0.5, 1, 2, 3, 5];
  b.tokens('a0', 'Vết cưa sẵn (mm)', mk(a0.map(String), a0, a0.map(() => '#C4261A')), [-1.4, 1.0], 0.5, V(-1.4, 0.45, Z), () => live.v.a0, (v) => live.set('a0', v));
  b.panel(1.6, 1.3, 2.7, 1.0, 'Tải lặp');
  b.dial('ds', 2.7, 1.0, 'Biên độ ứng suất');
});

// ------------------------------------------------------------------ robot bốn chân: đặt tấm sàn dưới chân, vặn chiều cao thân, kéo búa đạp
const SPOT = V(0.7, 0.07, Z + 0.2);
const quadrupedLab = make(ADVANCED_SCENES.quadruped, (b, {live}) => {
  b.tokens('mu', 'Tấm sàn', mk(['Băng', 'Ướt', 'Gỗ', 'Nhám'], [0.05, 0.3, 0.5, 0.9], ['#7FD4FF', '#2459C9', '#7A5C3A', '#4A4F5C']), [-3.4, 1.0], 0.55, SPOT, () => live.v.mu, (v) => live.set('mu', v));
  b.dial('h', 0.2, 1.0, 'Chiều cao thân');
  b.pull(3.75, 0.9, '#D9481C', 'Búa đạp: kéo càng xa, lực càng lớn', (amount) => {
    live.set('F', Math.round(amount * 200));
    live.act('kick');
  });
});

// ------------------------------------------------------------------ robot phẫu thuật: hai núm trên bảng điều khiển cần, cắm cáp vào bộ đẩy ống thông
const surgeryLab = make(ADVANCED_SCENES.surgery, (b, {live}) => {
  b.panel(3.4, 1.3, -2.3, 1.0, 'Bảng điều khiển cần của bác sĩ');
  b.dial('K', -3.0, 1.0, 'Tỉ lệ thu nhỏ');
  b.dial('filt', -1.7, 1.0, 'Bộ lọc run');
  b.tokens('delay', 'Đường truyền', mk(['Cáp quang', 'Wi-Fi', '4G', 'Vệ tinh'], [20, 60, 120, 200], ['#2E9B57', '#2459C9', '#E3B341', '#C4261A']), [0.15, 1.7], 0.6, V(-3.38, 0.12, Z + 0.75), () => live.v.delay, (v) => live.set('delay', v));
});

// ------------------------------------------------------------------ SLAM: công tắc đóng vòng lặp, mô-đun encoder, núm chiều dài vòng và điểm đặc trưng
const slamLab = make(ADVANCED_SCENES.slam, (b, {live}) => {
  b.flip(3.0, 1.0, 'Đóng vòng lặp', () => live.v.closure >= 0.5, (on) => live.set('closure', on ? 1 : 0));
  b.panel(3.0, 1.3, 0.65, 1.0, 'Bộ xử lí bản đồ');
  b.dial('L', 0.0, 1.0, 'Chiều dài vòng');
  b.dial('feats', 1.3, 1.0, 'Điểm đặc trưng');
  b.tokens('drift', 'Đĩa đo góc bánh xe', mk(['Tốt', 'Khá', 'Kém', 'Rất kém'], [0.5, 1.5, 3, 5], ['#2E9B57', '#E3B341', '#D9481C', '#C4261A']), [-3.3, 1.8], 0.5, V(-3.0, 0.2, Z + 1.0), () => live.v.drift, (v) => live.set('drift', v));
});

export const ENG2_LABS: Record<string, Lab> = {pid: pidLab, foc: focLab, harmonic: harmonicLab, fatigue: fatigueLab, quadruped: quadrupedLab, surgery: surgeryLab, slam: slamLab};
