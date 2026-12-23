import * as THREE from 'three';
import {careOf, SPLASHES, wrongTool, type CareState, type CareTool} from '../../utils/lab/hands/mishap';
import type {Ptr} from './handsKit';
import {partOf} from './labParts';
import type {MishapFx} from './mishapFx';
import type {Kit} from './Stage3D';

/**
 * Góc an toàn của bàn hóa: bình rửa mắt, NaHCO₃, acid citric loãng, khăn ướt, bình CO₂ là vật thật trên bàn.
 * Sau sự cố, học sinh cầm đúng dụng cụ, đúng thứ tự (`careOf`) và tự xử lí ngay tại chỗ; dùng nhầm thì thấy hậu quả (`wrongTool`).
 */
export type CareGrip = Exclude<CareTool, 'goggles'>;
const ITEMS: {id: CareGrip; part: string; name: string; at: [number, number, number]; mid: number; ry: number}[] = [
  {id: 'extinguisher', part: 'Extinguisher', name: 'Bình chữa cháy CO₂', at: [0.35, 0, -1.55], mid: 0.7, ry: -0.5},
  {id: 'eyewash', part: 'EyeWash', name: 'Bình rửa mắt', at: [1.2, 0, -1.55], mid: 0.45, ry: 0},
  {id: 'soda', part: 'SodaBox', name: 'Bột NaHCO₃ (trung hòa acid)', at: [1.85, 0, -1.55], mid: 0.35, ry: 0},
  {id: 'citric', part: 'CitricBottle', name: 'Acid citric loãng (trung hòa kiềm)', at: [2.45, 0, -1.55], mid: 0.4, ry: 0},
  {id: 'cloth', part: 'DampCloth', name: 'Khăn ướt', at: [3.2, 0, -1.55], mid: 0.08, ry: 0.15},
];
/** 15 phút rửa mắt rút lại còn chừng này giây giữ tay */
export const RINSE_S = 4;

export function chemCare(k: Kit, fx: MishapFx, distAt: (nx: number, ny: number, p: THREE.Vector3) => number, tell: (s: CareState | null) => void, free = false) {
  const v3 = new THREE.Vector3();
  const v4 = new THREE.Vector3();
  const e3 = new THREE.Euler();
  const q4 = new THREE.Quaternion();
  const tag = k.label('');
  const items = ITEMS.map((it0, i) => {
    // bàn tự do: kệ hóa chất chiếm phía sau, góc an toàn đứng trước kệ, bên phải dãy nhóm chất
    const it = free ? {...it0, at: [0.75 + i * 0.64, 0, -0.85] as [number, number, number]} : it0;
    const g = new THREE.Group();
    g.position.set(...it.at);
    g.rotation.y = it.ry;
    g.visible = false;
    k.scene.add(g);
    return {...it, g};
  });
  const by = (id: CareGrip) => items.find((q) => q.id === id)!;
  const held = new Map<CareGrip, Ptr>();
  let S: CareState | null = null;
  let part = 0;
  let sent = -1;
  let wrongFor = 0;
  let wasWrong = false;
  const at = new THREE.Vector3();
  const prev = new THREE.Vector3();
  const push = (note = S?.note ?? '') => {
    if (!S) return;
    S = {...S, part, note};
    sent = part;
    tell(S);
  };
  const next = () => {
    if (!S) return;
    const was = S.steps[S.done];
    part = 0;
    wrongFor = 0;
    S = {...S, done: S.done + 1, eye: was.tools[0] === 'eyewash' || S.done + 1 >= S.steps.length ? 'ok' : S.eye};
    push(S.done >= S.steps.length ? 'Đã xử lí xong. Báo giáo viên về sự cố.' : '');
  };
  return {
    load(lib: THREE.Object3D | null) {
      for (const it of items) {
        const sk = lib ? partOf(lib, it.part) : null;
        if (sk) it.g.add(sk.obj), (it.g.visible = true);
      }
    },
    active: () => !!S && S.done < S.steps.length,
    /** sự cố vừa xảy ra ở `p`: lập danh sách việc phải làm */
    start(id: string, p: THREE.Vector3, goggles: boolean) {
      const steps = careOf(id, goggles);
      at.copy(p);
      part = 0;
      S = {id, steps, done: 0, eye: SPLASHES.has(id) ? (goggles ? 'visor' : 'hit') : 'ok', part: 0, note: ''};
      push('');
    },
    clear() {
      S = null;
      tell(null);
    },
    gogglesOn() {
      if (S?.steps[S.done]?.tools[0] === 'goggles') next();
    },
    pick(tryAt: (p: THREE.Vector3, id: CareGrip) => void) {
      for (const it of items) if (it.g.visible) tryAt(it.g.localToWorld(new THREE.Vector3(0, it.mid, 0)), it.id);
    },
    obj: (id: CareGrip) => by(id).g,
    grab(id: CareGrip, p: Ptr) {
      held.set(id, p);
      prev.set(0, -9, 0);
    },
    release: (id: CareGrip) => void held.delete(id),
    name(id: CareGrip | null) {
      tag(id ? by(id).g.localToWorld(v3.set(0, by(id).mid + 0.55, 0)) : null, undefined, id ? by(id).name : '');
    },
    step(dt: number, carry: (p: Ptr, y: number, out: THREE.Vector3) => THREE.Vector3) {
      const ease = 1 - Math.exp(-dt * 14);
      for (const it of items) {
        const p = held.get(it.id);
        const goal = v3.set(...it.at);
        e3.set(0, it.ry, 0);
        if (p) {
          carry(p, it.id === 'cloth' ? 0.04 : 0.6, goal);
          const near = !!S && distAt(p.ndc.x, p.ndc.y, at) < 0.24;
          const cur = S?.steps[S.done];
          const using = near || (it.id === 'eyewash' && cur?.tools[0] === 'eyewash');
          // tư thế dùng: hộp bột và chai nghiêng miệng xuống vũng, loa bình CO₂ chĩa vào chỗ cháy
          if (using && (it.id === 'soda' || it.id === 'citric')) e3.set(0, 0, 2.1), (goal.y += 0.5), (goal.x += 0.32);
          if (using && it.id === 'extinguisher') goal.set(at.x - 0.95, 0.15, at.z + 0.25), e3.set(0, 0.25, 0);
          if (cur && using && S) {
            const bad = wrongTool(S.id, cur, it.id);
            if (bad) {
              wrongFor += dt;
              if (wrongFor > 0.35 && !wasWrong) {
                wasWrong = true;
                if (S.id === 'flammable-heat' && (it.id === 'eyewash' || it.id === 'citric')) fx.feed(), fx.puff({k: 0, at, n: 10, color: '#F4F7F9', size: [0.1, 0.6], life: [1, 2], speed: 0.6, up: 1.2, a: 0.5});
                push(bad);
              }
            } else if (cur.tools.includes(it.id)) {
              wasWrong = false;
              const fire = S.id === 'flammable-heat';
              if (it.id === 'eyewash') part += dt / RINSE_S;
              if (it.id === 'soda' || it.id === 'citric') {
                part += dt / 2.2;
                v4.copy(at).setY(0.55);
                const powder = it.id === 'soda';
                fx.puff({k: 0, at: v4, n: Math.random() < dt * 45 ? 1 : 0, color: powder ? '#FFFFFF' : '#CFE6F0', size: powder ? [0.03, 0.09] : [0.02, 0.03], life: [0.35, 0.6], speed: 0.25, up: -0.4, a: 0.9, g: 2.4, spread: 0.12});
                if (powder) fx.foam(dt / 2.2);
              }
              if (it.id === 'extinguisher') {
                v4.set(at.x - 0.42, 0.62, at.z + 0.15);
                fx.puff({k: 0, at: v4, n: Math.random() < dt * 70 ? 2 : 0, color: '#FFFFFF', size: [0.06, 0.5], life: [0.5, 1.1], speed: 0.25, up: 0.05, a: 0.6, dir: new THREE.Vector3(2.4, 0.25, -0.3), spread: 0.04});
                part = 1 - fx.quench(dt / 1.5);
              }
              if (it.id === 'cloth') {
                if (fire) goal.copy(at).setY(at.y + 0.05), (part = 1 - fx.quench(dt / 0.9));
                else {
                  // phải CHÀ khăn mới sạch: tính theo quãng đường khăn đi trên vũng
                  const moved = prev.y < -1 ? 0 : Math.min(0.25, prev.distanceTo(goal));
                  prev.copy(goal);
                  part = 1 - fx.wipe(moved * 0.28);
                }
              }
              if (part >= 0.99) next();
              else if (Math.abs(part - sent) > 0.08) push('');
            }
          }
        }
        it.g.position.lerp(goal, ease);
        it.g.quaternion.slerp(q4.setFromEuler(e3), ease);
      }
      if (!held.size) wasWrong = false;
    },
  };
}
