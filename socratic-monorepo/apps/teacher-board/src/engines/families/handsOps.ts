import * as THREE from 'three';
import {OPS, knobParams, nearestOption, type ActionDef, type OpsDef} from '../../utils/lab/hands/sims/ops';
import {fmt, fromUnit, toUnit, type SimParam, type SimSpec} from '../../utils/lab/hands/sims/types';
import {padRate} from '../../utils/lab/hands/handTracker';
import {DEAD_WORLD, handPointers, turnDelta} from './handsKit';
import {dress, loadModel, partOf, type Skin} from './labParts';
import {rimLight} from './rimLight';
import {pieceOf, posePiece, trayFor} from './simPieces';
import type {SimDrag} from './HandsSims3D';
import type {Kit} from './Stage3D';

/** nhãn núm vặn: có kí hiệu ngắn thì "d = 12.0 cm", không thì "Tên đầy đủ: giá trị" */
export const knobText = (p: SimParam, x: number): string => (p.short ? `${p.short} = ${fmt(p, x)}` : `${p.label}: ${fmt(p, x)}`);

const KNOB_Z = 1.0;
const SOCKET_Z = 1.95;
const TRAY_Z = 2.55;
const DESK_Z = 1.75; // khay bày vật thật: giữa mặt bàn, không bị dòng chú thích che
const SWEEP = 1.5 * Math.PI; // núm xoay 270°
const LEVER = 0.7; // góc gạt công tắc (rad)
/** bề dày bảng điều khiển: núm và nút −/+ gắn trên mặt bảng như máy thật, không nằm rời trên bàn */
const PANEL_H = 0.04;
const mesh = (k: Kit, geo: THREE.BufferGeometry, color: string, x: number, y: number, z: number, parent?: THREE.Object3D) => {
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({color, metalness: 0.25, roughness: 0.45, emissive: '#000000'}));
  m.position.set(x, y, z);
  m.castShadow = true;
  (parent ?? k.scene).add(m);
  return m;
};

/**
 * Thao tác trực tiếp như trên bàn thí nghiệm thật (thay thanh trượt và nút bấm):
 * - bộ phận (quả cân, tấm cathode, ống, lá kim loại…) là VẬT: cầm lên, đặt vào ổ lắp trên thiết bị; thả ra ngoài ổ thì vật về khay;
 * - đại lượng liên tục là NÚM XOAY (đưa tay vòng quanh núm; miết ngón cái chỉnh tinh);
 * - khởi động / tắt là CẦN GẠT của công tắc dao: cầm cần gạt sang bên kia;
 * - cú đẩy, cú đạp là KÉO CẦN rồi buông: kéo giãn dây cao su, buông tay thì cần bật về và tác động lên thiết bị.
 */
export function handOps(k: Kit, P: ReturnType<typeof handPointers>, spec: SimSpec, ops: OpsDef, write: (id: string, x: number) => void, act: (id: string) => void = () => undefined, anchors: Record<string, THREE.Vector3> = {}, drags: SimDrag[] = []) {
  const rim = rimLight();
  /** hình khối tĩnh sẽ ẩn đi khi mô hình Blender tải xong */
  const plain: THREE.Object3D[] = [];
  const kps = knobParams(spec, ops);
  if (kps.length) {
    // bảng điều khiển: vỏ thép sơn sẫm, mặt nhôm xước, chân cao su, đèn nguồn — mọi núm và nút −/+ của bài gắn trên đó
    const w = (kps.length - 1) * 1.3 + 1.15;
    const cx = -3.7 + ((kps.length - 1) * 1.3) / 2;
    const cz = KNOB_Z + 0.3;
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, PANEL_H, 1.5), new THREE.MeshStandardMaterial({color: '#2F3237', metalness: 0.4, roughness: 0.5}));
    body.position.set(cx, PANEL_H / 2, cz);
    const face = new THREE.Mesh(new THREE.BoxGeometry(w - 0.08, 0.004, 1.42), new THREE.MeshStandardMaterial({color: '#B9BEC4', metalness: 0.75, roughness: 0.38}));
    face.position.set(cx, PANEL_H + 0.002, cz);
    body.receiveShadow = face.receiveShadow = true;
    body.castShadow = true;
    k.scene.add(body, face);
    const led = mesh(k, new THREE.SphereGeometry(0.035, 12, 8), '#35C46A', cx + w / 2 - 0.15, PANEL_H + 0.01, cz - 0.6);
    (led.material as THREE.MeshStandardMaterial).emissive.set('#1E9E4D');
  }
  const knobs = kps.map((p, i) => {
    const x = -3.7 + i * 1.3;
    plain.push(mesh(k, new THREE.CylinderGeometry(0.27, 0.3, 0.08, 28), '#A8ADB3', x, 0.04 + PANEL_H, KNOB_Z));
    const cap = mesh(k, new THREE.CylinderGeometry(0.2, 0.22, 0.2, 28), '#E3B341', x, 0.18 + PANEL_H, KNOB_Z);
    mesh(k, new THREE.BoxGeometry(0.05, 0.05, 0.17), '#1D1B16', 0, 0.12, -0.09, cap);
    for (let j = 0; j <= 10; j++) {
      const a = -SWEEP / 2 + (j / 10) * SWEEP;
      const tick = mesh(k, new THREE.BoxGeometry(0.025, 0.02, 0.07), '#1D1B16', x + Math.sin(a) * 0.38, 0.09 + PANEL_H, KNOB_Z - Math.cos(a) * 0.38);
      tick.rotation.y = a;
      plain.push(tick);
    }
    return {p, x, cap, tag: k.label(p.label), skin: null as Skin | null};
  });

  // ---- nút bấm "−" / "+" trước mỗi núm: giữ ngón tay trên nút (không cần chụm) để đổi giá trị mượt theo thời gian giữ
  const pads = knobs.flatMap((kn, i) =>
    [-1, 1].map((dir) => {
      const at = new THREE.Vector3(kn.x + dir * 0.2, 0.09 + PANEL_H, KNOB_Z + 0.62);
      const m = mesh(k, new THREE.CylinderGeometry(0.11, 0.125, 0.09, 24), dir > 0 ? '#2E9B57' : '#C4261A', at.x, 0.045 + PANEL_H, at.z);
      k.label(dir > 0 ? '+' : '−', '#FBF9F4', true)(new THREE.Vector3(at.x, 0.14 + PANEL_H, at.z));
      return {i, dir, m, at, held: 0};
    }),
  );
  let padClock = performance.now();

  // ---- vật cần lắp và ổ lắp tương ứng
  type Token = {m: THREE.Mesh; home: THREE.Vector3; i: number; color: string; skin: Skin | null; piece: ReturnType<typeof pieceOf>};
  // nhóm có chỗ lắp trên thiết bị (`anchors`) dùng chính vectơ đó làm ổ lắp: thiết bị dời đi thì vật đã lắp đi theo
  const picks = ops.picks.filter((d) => !d.inScene).map((def) => ({def, tokens: [] as Token[], socket: anchors[def.id] ?? new THREE.Vector3(), onDevice: def.id in anchors}));
  // khay và ổ lắp bắt đầu bên phải núm cuối cùng: ổ lắp và nhãn của nó không còn đè lên núm xoay / nút − + của núm
  let cursor = knobs.length ? knobs[knobs.length - 1].x + 1.05 : -3.9;
  if (!knobs.length) {
    // không có bảng núm: xếp các khay ra giữa bàn
    const all = picks.reduce((s, g) => s + g.def.options.length * (pieceOf(spec.id, g.def.id, g.def.options[0].value, '#FFFFFF')?.w ?? 0.42) + 0.32, 0);
    cursor = -0.2 - all / 2 + 0.4;
  }
  for (const g of picks) {
    const made = g.def.options.map((o) => pieceOf(spec.id, g.def.id, o.value, o.color));
    const gap = made[0]?.w ?? 0.42;
    const width = (g.def.options.length - 1) * gap;
    if (made[0]) {
      const tray = trayFor(width + gap + 0.06);
      tray.position.set(cursor + width / 2, 0, DESK_Z);
      k.scene.add(tray);
    }
    const xc = cursor + width / 2;
    if (g.onDevice) k.label(g.def.title)(new THREE.Vector3(xc, 0.05, DESK_Z - 0.5));
    else {
      g.socket.set(xc, 0.14, SOCKET_Z);
      plain.push(mesh(k, new THREE.TorusGeometry(0.27, 0.025, 10, 32).rotateX(Math.PI / 2), '#E3B341', xc, 0.05, SOCKET_Z));
      plain.push(mesh(k, new THREE.CylinderGeometry(0.26, 0.26, 0.03, 32), '#2C2F33', xc, 0.02, SOCKET_Z));
      k.label(`Ổ lắp: ${g.def.title}`)(new THREE.Vector3(xc, 0.12, SOCKET_Z - 0.5));
    }
    g.def.options.forEach((o, i) => {
      const home = new THREE.Vector3(cursor + i * gap, made[i] ? 0.02 : 0.1, made[i] ? DESK_Z : TRAY_Z);
      const m = mesh(k, new THREE.CylinderGeometry(0.15, 0.15, 0.2, 20), o.color, home.x, home.y, home.z);
      m.userData.fresh = true;
      const piece = made[i];
      if (piece) {
        (m.material as THREE.Material).visible = false;
        m.castShadow = false;
        m.add(piece.obj);
        k.label(o.label, undefined, true)(new THREE.Vector3(home.x, 0.02, home.z + 0.42));
      } else k.label(o.label)(new THREE.Vector3(home.x, 0.5, home.z + 0.3));
      g.tokens.push({m, home, i, color: o.color, skin: null, piece});
    });
    cursor += g.def.options.length * gap + (made[0] ? 0.32 : 0.5);
  }

  // ---- công tắc dao (cặp start/stop) và cần kéo (hành động đơn)
  const acts = ops.direct ? [] : ops.actions ?? [];
  const startAct = acts.find((a) => a.id === 'start');
  const stopAct = acts.find((a) => a.id === 'stop');
  const hasSwitch = !!(startAct && stopAct);
  const singles: ActionDef[] = hasSwitch ? acts.filter((a) => a !== startAct && a !== stopAct) : acts;
  const SW = new THREE.Vector3(3.2, 0.2, 1.05);
  const lever = new THREE.Group();
  lever.position.copy(SW);
  let on = false;
  let leverAngle = -LEVER;
  const lamp = mesh(k, new THREE.SphereGeometry(0.09, 16, 12), '#55524B', SW.x + 0.5, 0.12, SW.z + 0.4);
  lamp.visible = hasSwitch; // không có công tắc thì không để bóng đèn lẻ trên bàn
  const tip = mesh(k, new THREE.SphereGeometry(0.13, 16, 12), '#D9481C', 0, 0, -0.85, lever);
  let blade: THREE.Mesh | null = null;
  if (hasSwitch) {
    plain.push(mesh(k, new THREE.BoxGeometry(1.1, 0.08, 1.7), '#2C2F33', SW.x, 0.04, SW.z - 0.35));
    plain.push(mesh(k, new THREE.CylinderGeometry(0.1, 0.1, 0.16, 16), '#B9BEC5', SW.x, 0.14, SW.z));
    blade = mesh(k, new THREE.BoxGeometry(0.07, 0.07, 0.85), '#B9BEC5', 0, 0, -0.42, lever);
    k.scene.add(lever);
    for (const s of [-1, 1]) plain.push(mesh(k, new THREE.BoxGeometry(0.18, 0.1, 0.18), s > 0 ? '#2E9B57' : '#C4261A', SW.x + s * 0.5, 0.13, SW.z - 0.78));
    k.label('Công tắc dao: gạt sang phải = đóng')(new THREE.Vector3(SW.x, 0.6, SW.z + 0.75));
  }
  const pulls = singles.map((a, i) => {
    const z = 0.2 + i * 0.9;
    const rest = new THREE.Vector3(3.6, 0.17, z);
    plain.push(mesh(k, new THREE.BoxGeometry(1.5, 0.05, 0.12), '#A8ADB3', 3.0, 0.05, z));
    const handle = mesh(k, new THREE.BoxGeometry(0.2, 0.24, 0.4), a.color, rest.x, rest.y, rest.z);
    const band = mesh(k, new THREE.BoxGeometry(1, 0.04, 0.04), '#C8722A', 3.75, 0.2, z);
    k.label(`${a.label}: kéo cần về bên trái rồi buông`)(new THREE.Vector3(3.0, 0.5, z + 0.45));
    return {a, rest, handle, band, pull: 0, z};
  });

  // ---- mặc mô hình dựng bằng Blender (tools/lab-models/ops_parts.py) lên các vật thay thế; tải lỗi thì giữ hình khối
  loadModel('/models/lab-parts.glb')
    .then((lib) => {
      const put = (name: string, x: number, y: number, z: number) => {
        const sk = partOf(lib, name);
        if (sk) k.scene.add(sk.obj.translateX(x).translateY(y).translateZ(z));
        return !!sk;
      };
      let ok = true;
      knobs.forEach((kn) => {
        kn.skin = dress(kn.cap, partOf(lib, 'KnobCap'));
        ok = put('KnobDial', kn.x, PANEL_H, KNOB_Z) && ok;
      });
      picks.forEach((g) => {
        if (!g.onDevice) ok = put('Socket', g.socket.x, 0, SOCKET_Z) && ok;
        g.tokens.forEach((tk) => {
          if (tk.piece) return;
          tk.skin = dress(tk.m, partOf(lib, 'Token'));
          tk.skin?.mats.forEach((m) => m.color.set(tk.color));
        });
      });
      if (hasSwitch && blade) {
        ok = put('SwitchBase', SW.x, 0, SW.z) && ok;
        (tip.material as THREE.Material).visible = false;
        (blade.material as THREE.Material).visible = false;
        const lv = partOf(lib, 'SwitchLever');
        if (lv) lever.add(lv.obj);
      }
      pulls.forEach((pl) => {
        ok = put('PullRail', 3.0, 0, pl.z) && ok;
        dress(pl.handle, partOf(lib, 'PullHandle'))?.mats.forEach((m) => m.color.set(pl.a.color));
      });
      if (ok) plain.forEach((o) => (o.visible = false));
    })
    .catch(() => undefined);

  const pos = new THREE.Vector3();
  const v3 = new THREE.Vector3();
  const ray = new THREE.Raycaster();
  /** điểm con trỏ trên mặt phẳng đứng z = const (nâng vật lên cao) */
  const upright = (nx: number, ny: number, z: number, out: THREE.Vector3) => {
    ray.setFromCamera(new THREE.Vector2(nx, ny), k.camera);
    const {origin: o, direction: dir} = ray.ray;
    return ray.ray.at((z - o.z) / dir.z, out);
  };
  /** góc của con trỏ quanh tâm núm; NaN khi con trỏ nằm trong vùng chết quanh tâm (rung tay làm góc không xác định) */
  const knobAngle = (at: THREE.Vector3, kx: number): number => (Math.hypot(at.z - KNOB_Z, at.x - kx) < DEAD_WORLD ? NaN : Math.atan2(at.z - KNOB_Z, at.x - kx));
  type Hit = {kind: 'knob'; i: number} | {kind: 'tok'; g: number; i: number} | {kind: 'lever'} | {kind: 'pull'; i: number} | {kind: 'drag'; i: number};
  const hit = (nx: number, ny: number, reach: number): Hit | null => {
    let best: Hit | null = null;
    let bd = reach;
    const tryAt = (p: THREE.Vector3, h: Hit) => {
      const d = P.distAt(nx, ny, p);
      if (d < bd) {
        bd = d;
        best = h;
      }
    };
    knobs.forEach((kn, i) => tryAt(pos.set(kn.x, 0.2, KNOB_Z), {kind: 'knob', i}));
    if (hasSwitch) tryAt(tip.getWorldPosition(pos), {kind: 'lever'});
    pulls.forEach((pl, i) => tryAt(pos.copy(pl.handle.position), {kind: 'pull', i}));
    drags.forEach((dg, i) => dg.obj.visible && tryAt(dg.obj.localToWorld(pos.set(...(dg.at ?? [0, 0, 0]))), {kind: 'drag', i}));
    picks.forEach((g, gi) => g.tokens.forEach((tk) => tk.m.visible && tryAt(pos.copy(tk.m.position).setY(tk.m.position.y + (tk.piece ? 0.12 : 0)), {kind: 'tok', g: gi, i: tk.i})));
    return best;
  };

  type Held = {kind: 'knob'; i: number; a: number} | {kind: 'tok'; g: number; i: number; x: number; y: number; moved: boolean} | {kind: 'lever'} | {kind: 'pull'; i: number} | {kind: 'drag'; i: number};
  const held: (Held | null)[] = P.ptrs.map(() => null);
  const slid = P.ptrs.map((p) => p.slide);
  let sel = 0;
  let fine: string | null = drags[0]?.param ?? null; // tham số của dụng cụ vừa dời: miết ngón cái chỉnh tinh
  const holding = (f: (h: Held) => boolean) => held.some((h) => h && f(h));
  return {
    grab: (nx: number, ny: number) => hit(nx, ny, 0.07) !== null || pads.some((pd) => P.distAt(nx, ny, pd.at) < 0.1),
    step(v: Record<string, number>) {
      const padNow = performance.now();
      const padDt = Math.min((padNow - padClock) / 1000, 0.05);
      padClock = padNow;
      for (const pd of pads) {
        // tay: chỉ cần đưa điểm chụm tới trên nút; chuột: nhấn giữ
        const on = P.ptrs.some((ptr, n) => ptr.active && !held[n] && (ptr.hand || ptr.down) && P.distAt(ptr.ndc.x, ptr.ndc.y, pd.at) < (ptr.hand || ptr.touch ? 0.11 : 0.06));
        pd.held = on ? pd.held + padDt : 0;
        const rate = padRate(pd.held);
        if (rate) {
          const p = knobs[pd.i].p;
          write(p.id, fromUnit(p, Math.min(1, Math.max(0, toUnit(p, v[p.id]) + pd.dir * rate * padDt))));
          sel = pd.i;
        }
        pd.m.position.y = PANEL_H + (on ? 0.02 : 0.045);
        (pd.m.material as THREE.MeshStandardMaterial).emissive.set(on ? (pd.dir > 0 ? '#1E9E4D' : '#8A1A12') : '#000000');
      }
      P.ptrs.forEach((ptr, n) => {
        const h = ptr.active && !held[n] ? hit(ptr.ndc.x, ptr.ndc.y, ptr.reach) : null;
        if (ptr.pressed && h) {
          if (h.kind === 'knob') {
            const at = P.onPlane(ptr.ndc.x, ptr.ndc.y, 0.2, v3);
            held[n] = {kind: 'knob', i: h.i, a: knobAngle(at, knobs[h.i].x)};
            sel = h.i;
          } else if (h.kind === 'tok') held[n] = {kind: 'tok', g: h.g, i: h.i, x: ptr.ndc.x, y: ptr.ndc.y, moved: false};
          else held[n] = h.kind === 'lever' ? {kind: 'lever'} : {kind: h.kind, i: h.i};
          if (h.kind === 'drag') fine = drags[h.i].param ?? null;
        }
        const cur = held[n];
        if (cur && (ptr.released || !ptr.active)) {
          if (cur.kind === 'tok') {
            const g = picks[cur.g];
            // đặt vào ổ lắp thì chọn bộ phận này; nhấp nhanh (không kéo) cũng chọn, để dùng được bằng chuột
            if (!cur.moved || P.distAt(ptr.ndc.x, ptr.ndc.y, g.socket) < 0.2) write(g.def.id, g.def.options[cur.i].value);
          } else if (cur.kind === 'lever') {
            const next = leverAngle > 0;
            if (next !== on) {
              on = next;
              act(on ? 'start' : 'stop');
            }
          } else if (cur.kind === 'pull') {
            const pl = pulls[cur.i];
            if (pl.pull > 0.35) act(pl.a.id);
          }
          if (cur.kind === 'drag') drags[cur.i].drop?.();
          held[n] = null;
        }
        const now = held[n];
        const d = ptr.slide - slid[n];
        slid[n] = ptr.slide;
        const adjust = (i: number, dt: number) => {
          const p = knobs[i]?.p ?? spec.params.find((q) => q.id === fine)!;
          write(p.id, fromUnit(p, Math.min(1, Math.max(0, toUnit(p, v[p.id]) + dt))));
        };
        if (now?.kind === 'knob') {
          const at = P.onPlane(ptr.ndc.x, ptr.ndc.y, 0.2, v3);
          const a = knobAngle(at, knobs[now.i].x);
          // sát tâm núm góc nhảy loạn theo rung nhẹ của tay: chỉ vặn khi con trỏ đã ra khỏi vùng chết, góc đầu tiên sau đó là mốc
          adjust(now.i, turnDelta(now.a, a) / SWEEP);
          now.a = a;
        } else if (now?.kind === 'tok') {
          if (Math.hypot(ptr.ndc.x - now.x, ptr.ndc.y - now.y) > 0.03) now.moved = true;
        } else if (now?.kind === 'lever') {
          const at = P.onPlane(ptr.ndc.x, ptr.ndc.y, 0.2, v3);
          leverAngle = Math.max(-LEVER, Math.min(LEVER, Math.atan2(-(at.x - SW.x), -(at.z - SW.z))));
        } else if (now?.kind === 'pull') {
          const pl = pulls[now.i];
          const at = P.onPlane(ptr.ndc.x, ptr.ndc.y, 0.2, v3);
          pl.pull = Math.max(0, Math.min(1, (pl.rest.x - at.x) / 1.1));
        } else if (now?.kind === 'drag') {
          const dg = drags[now.i];
          dg.move(dg.up ? upright(ptr.ndc.x, ptr.ndc.y, dg.obj.getWorldPosition(pos).z, v3) : P.onPlane(ptr.ndc.x, ptr.ndc.y, dg.y, v3));
        } else if (d && (knobs[sel] || fine)) adjust(sel, d);
        const see = now ?? h;
        if (see?.kind === 'drag') rim.want(drags[see.i].obj);
        if (see?.kind === 'tok') rim.want(picks[see.g].tokens[see.i].piece?.obj);
        ptr.hot = !!(now ?? h) || d !== 0 || pads.some((pd) => pd.held > 0 && P.distAt(ptr.ndc.x, ptr.ndc.y, pd.at) < 0.11);
      });

      rim.step(padDt);
      // ---- vẽ
      if (hasSwitch) {
        if (!holding((h) => h.kind === 'lever')) leverAngle += ((on ? LEVER : -LEVER) - leverAngle) * 0.3;
        lever.rotation.y = leverAngle;
        (lamp.material as THREE.MeshStandardMaterial).color.set(on ? '#35C46A' : '#55524B');
        (lamp.material as THREE.MeshStandardMaterial).emissive.set(on ? '#1E9E4D' : '#000000');
      }
      pulls.forEach((pl, i) => {
        if (!holding((h) => h.kind === 'pull' && h.i === i)) pl.pull *= 0.55; // buông tay: cần bật về
        pl.handle.position.x = pl.rest.x - pl.pull * 1.1;
        const len = Math.max(0.05, 3.75 - pl.handle.position.x - 0.1);
        pl.band.scale.x = len;
        pl.band.position.x = 3.75 - len / 2;
      });
      knobs.forEach((kn, i) => {
        const t = toUnit(kn.p, v[kn.p.id]);
        kn.cap.rotation.y = -(-SWEEP / 2 + t * SWEEP);
        (kn.cap.material as THREE.MeshStandardMaterial).color.set(i === sel ? '#D9481C' : '#E3B341');
        kn.skin?.mats.forEach((m) => m.emissive.set(i === sel ? '#7A2A0C' : '#000000'));
        kn.tag(pos.set(kn.x, 0.1, KNOB_Z - 0.62), undefined, knobText(kn.p, v[kn.p.id]));
      });
      picks.forEach((g, gi) => {
        const on2 = nearestOption(g.def, v[g.def.id]);
        g.tokens.forEach((tk) => {
          const m = tk.m;
          if (m.userData.fresh) {
            m.userData.fresh = false;
            m.position.copy(tk.i === on2 ? g.socket : tk.home);
          }
          const grabbed = held.find((h) => h?.kind === 'tok' && h.g === gi && h.i === tk.i);
          const ptr = grabbed ? P.ptrs[held.indexOf(grabbed)] : null;
          const goal = ptr ? P.carry(ptr, 0.5, v3).clone() : tk.i === on2 ? g.socket : tk.home;
          if (tk.piece) {
            posePiece(tk.piece, m, tk.home, g.socket, tk.i === on2, !!ptr);
          }
          m.position.lerp(goal, ptr ? 0.5 : g.onDevice && tk.i === on2 ? 0.7 : 0.22); // vật đã lắp trên thiết bị phải bám kịp khi thiết bị chạy
          (m.material as THREE.MeshStandardMaterial).emissive.set(tk.i === on2 ? '#5A2408' : '#000000');
          tk.skin?.mats.forEach((sm) => sm.emissive.set(tk.i === on2 ? '#5A2408' : '#000000'));
        });
      });
    },
  };
}

export const hasOps = (id: string): boolean => id in OPS;
