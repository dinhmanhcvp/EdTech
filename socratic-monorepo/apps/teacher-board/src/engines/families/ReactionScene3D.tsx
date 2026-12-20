'use client';
/**
 * Thí nghiệm mô phỏng 3D của Phòng phản ứng (cùng mô tả `Visual` với bản 2D): ống nghiệm / cốc / đốt trong bình khí /
 * nung trên đèn cồn / điện phân / bình khí / mạch polime. Xoay, phóng bằng chuột hay ngón tay (khung Stage3D chung của bảng).
 * Đồng hồ riêng: dựng lại cảnh (đổi `key`) là chạy lại thí nghiệm từ đầu.
 */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Stage3D, type Kit, type SceneDef} from './Stage3D';
import {progressAt} from '../reactionExperimentDraw';
import type {Visual} from '../../utils/chemReact/visual';
import {pretty} from '../../utils/chemReact/visual';

const WATER = new THREE.Color('#BADCF0');
const rnd = (i: number, k = 1) => {
  const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const col = (h: string | null | undefined) => (h ? new THREE.Color(h) : WATER.clone());
const glass = () => new THREE.MeshStandardMaterial({color: '#DCEFFA', transparent: true, opacity: 0.26, roughness: 0.05, metalness: 0.1, depthWrite: false, side: THREE.DoubleSide});
const std = (c: string, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({color: c, roughness: 0.6, ...extra});
/** vật phát sáng: hòa màu thường (nền sáng của bảng làm hòa màu cộng thành trắng bệch); `add` cho tia lửa trên nền tối */
const glow = (c: string, opacity = 0.8, add = false) => new THREE.MeshBasicMaterial({color: c, transparent: true, opacity, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending});

function mesh(g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0): THREE.Mesh {
  const o = new THREE.Mesh(g, m);
  o.position.set(x, y, z);
  return o;
}

/** ống nghiệm đứng: thân + đáy tròn; trả nhóm và các thông số hình học */
function tube(R: number, H: number, base: number) {
  const g = new THREE.Group();
  const m = glass();
  g.add(mesh(new THREE.CylinderGeometry(R, R, H, 40, 1, true), m, 0, base + R + H / 2, 0));
  g.add(mesh(new THREE.SphereGeometry(R, 40, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), m, 0, base + R, 0));
  const rim = mesh(new THREE.TorusGeometry(R * 1.04, 0.015, 8, 40), std('#D6D3D1', {transparent: true, opacity: 0.6}), 0, base + R + H, 0);
  rim.rotation.x = Math.PI / 2;
  g.add(rim);
  return g;
}

/** chất lỏng trong ống (thân + đáy), đổi màu bằng vật liệu dùng chung */
function liquid(R: number, h: number, base: number, mat: THREE.Material, round: boolean) {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(R, R, h, 40), mat, 0, base + (round ? R : 0) + h / 2, 0));
  if (round) g.add(mesh(new THREE.SphereGeometry(R, 40, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mat, 0, base + R, 0));
  return g;
}

function particles(n: number, r: number, mat: THREE.Material) {
  const im = new THREE.InstancedMesh(new THREE.SphereGeometry(r, 8, 6), mat, n);
  im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  im.userData.noFit = true;
  return im;
}

function flameMesh(color: string) {
  const g = new THREE.Group();
  const outer = mesh(new THREE.ConeGeometry(0.12, 0.42, 20), glow(color, 0.75));
  const inner = mesh(new THREE.ConeGeometry(0.06, 0.22, 16), glow('#FFF7D6', 0.9), 0, -0.06, 0);
  g.add(outer, inner);
  g.userData.noFit = true;
  return g;
}

export function reactionDef(v: Visual, opts: {none: boolean; start: string; added?: string}): SceneDef {
  const setup = v.setup;
  const wide = setup === 'beaker' || setup === 'electro' || setup === 'burn';
  return {
    floor: true,
    dist: setup === 'poly' ? 7.5 : wide ? 7.0 : 6.6,
    target: [0, setup === 'poly' ? 1.6 : setup === 'tube' ? 1.35 : 1.3, 0],
    orbit: () => [25, 14],
    setup: (k: Kit) => {
      const scene = k.scene;
      const t0 = performance.now();
      const root = new THREE.Group();
      scene.add(root);
      const m4 = new THREE.Matrix4();
      const q = new THREE.Quaternion();
      const sc = new THREE.Vector3();
      const pos = new THREE.Vector3();
      const v3 = new THREE.Vector3();
      const updates: ((t: number, p: number) => void)[] = [];
      const labels: {set: ReturnType<Kit['label']>; at: THREE.Vector3; when: (p: number) => boolean}[] = [];
      const addLabel = (text: string, at: THREE.Vector3, color = '#2B2823', when: (p: number) => boolean = () => true) => labels.push({set: k.label(text, color), at, when});

      // bàn thí nghiệm
      const bench = mesh(new THREE.BoxGeometry(5.2, 0.08, 2.2), std('#E7E2D8'), 0, -0.04, 0);
      bench.receiveShadow = true;
      root.add(bench);

      // ---------- dụng cụ chứa dung dịch (ống nghiệm, cốc, điện phân)
      const vessel = setup === 'tube' || setup === 'beaker' || setup === 'electro';
      const R = setup === 'tube' ? 0.32 : 0.85;
      const H = setup === 'tube' ? 2.3 : 1.5;
      const base = setup === 'tube' ? 0.3 : 0.02;
      const round = setup === 'tube';
      const hl = setup === 'tube' ? 1.05 : 0.95;
      const liqTop = base + (round ? R : 0) + hl;
      const liqMat = new THREE.MeshStandardMaterial({color: col(v.liquidFrom), transparent: true, opacity: v.liquidFrom ? 0.6 : 0.28, roughness: 0.15, depthWrite: false});
      const cFrom = col(v.liquidFrom);
      const cTo = col(v.liquidTo);
      const aFrom = v.liquidFrom ? 0.6 : 0.28;
      const aTo = v.liquidTo ? 0.6 : 0.28;
      if (vessel) {
        if (setup === 'tube') {
          root.add(tube(R, H, base));
          // giá kẹp phía sau ống (không che dung dịch)
          const stand = new THREE.Group();
          stand.add(mesh(new THREE.BoxGeometry(0.9, 0.05, 0.6), std('#B08968'), 0, 0.025, -0.45));
          stand.add(mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.6, 10), std('#78716C', {metalness: 0.5}), 0, 1.3, -0.6));
          stand.add(mesh(new THREE.BoxGeometry(0.05, 0.05, 0.62), std('#78716C', {metalness: 0.5}), 0, 2.1, -0.3));
          stand.add(mesh(new THREE.TorusGeometry(R + 0.04, 0.02, 8, 30), std('#78716C', {metalness: 0.5}), 0, 2.1, 0).rotateX(Math.PI / 2));
          root.add(stand);
        } else {
          const g = glass();
          root.add(mesh(new THREE.CylinderGeometry(R, R * 0.96, H, 48, 1, true), g, 0, base + H / 2, 0));
          root.add(mesh(new THREE.CircleGeometry(R * 0.96, 48), g, 0, base + 0.005, 0).rotateX(-Math.PI / 2));
        }
        if (v.liquid || v.liquidFrom || v.liquidTo) root.add(liquid(R * 0.95, hl, base, liqMat, round));
        updates.push((_t, p) => {
          liqMat.color.copy(cFrom).lerp(cTo, p);
          liqMat.opacity = aFrom + (aTo - aFrom) * p;
        });
        addLabel(opts.start, new THREE.Vector3(0, base - 0.05, R + 0.2), '#2B2823');
      }

      // ---------- chất rắn ban đầu / kim loại bám
      const bottomY = base + (round ? 0.14 : 0.1);
      if (vessel && v.solid) {
        const floats = setup === 'beaker' && ['Na', 'K', 'Li', 'Ca', 'Ba'].includes(v.solid.formula);
        const sMat = std(v.solid.color, {metalness: /Na|K|Li|Ca|Ba|Mg|Al|Zn|Fe|Cu|Ag/.test(v.solid.formula) ? 0.6 : 0.1, roughness: 0.4});
        const dep = v.deposit ? new THREE.Color(v.deposit.color) : null;
        const s0 = new THREE.Color(v.solid.color);
        if (v.deposit && !floats) {
          const nail = mesh(new THREE.CylinderGeometry(0.045, 0.045, H * 0.85, 12), sMat, 0.08, base + H * 0.5, 0);
          const head = mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.04, 16), sMat, 0.08, base + H * 0.92, 0);
          root.add(nail, head);
          updates.push((_t, p) => sMat.color.copy(s0).lerp(dep!, Math.min(1, p * 1.3)));
        } else {
          const chunk = mesh(new THREE.IcosahedronGeometry(setup === 'tube' ? 0.11 : 0.14, 0), sMat, 0, floats ? liqTop + 0.03 : bottomY, 0);
          root.add(chunk);
          updates.push((t, p) => {
            const s = v.solid!.consumed ? Math.max(0.05, 1 - 0.9 * p) : 1;
            chunk.scale.setScalar(s);
            if (floats && !opts.none) chunk.position.set(Math.sin(t * 2.2) * (R - 0.25), liqTop + 0.03, Math.cos(t * 1.6) * (R - 0.3));
            else if (!floats) chunk.position.y = bottomY + (1 - Math.min(1, t / 0.8)) * 1.6;
            chunk.rotation.y = t * 0.6;
            if (dep) sMat.color.copy(s0).lerp(dep, Math.min(1, p * 1.3));
          });
        }
        addLabel(pretty(v.solid.formula), new THREE.Vector3(R + 0.25, bottomY + 0.1, 0), '#57534E');
      }

      // ---------- kết tủa: hạt lơ lửng rồi lắng thành lớp ở đáy
      if (vessel && v.ppt && !opts.none) {
        const n = 260;
        const im = particles(n, setup === 'tube' ? 0.034 : 0.04, std(v.ppt.color, {roughness: 0.9}));
        root.add(im);
        updates.push((t, p) => {
          for (let i = 0; i < n; i++) {
            const born = (i / n) * 0.85;
            if (p < born) {
              sc.setScalar(0);
            } else {
              const a = rnd(i, 3) * Math.PI * 2;
              const rr = Math.sqrt(rnd(i, 4)) * R * 0.85;
              const settle = Math.min(1, (p - born) * 3 + ((t * 0.05 + rnd(i)) % 0.3));
              const yTop = base + (round ? R : 0) + rnd(i, 5) * hl;
              const pile = base + 0.04 + rnd(i, 6) * 0.12 * (0.4 + p) * (round ? 1 - (rr / R) * 0.6 : 1);
              pos.set(Math.cos(a) * rr * (round ? 1 - settle * 0.5 : 1), yTop + (pile - yTop) * settle, Math.sin(a) * rr * (round ? 1 - settle * 0.5 : 1));
              sc.setScalar(1);
            }
            m4.compose(pos, q, sc);
            im.setMatrixAt(i, m4);
          }
          im.instanceMatrix.needsUpdate = true;
        });
        addLabel(`↓ ${pretty(v.ppt.formula)}`, new THREE.Vector3(-R - 0.35, base + 0.2, 0), '#92400E', (p) => p > 0.2);
      }

      // ---------- bọt khí sinh ra / khí sục vào
      const bubbleSet = (n: number, x: number, z: number, spread: number, yFrom: number, yTo: number, color: string | null, rate: (t: number, p: number) => number, seed: number) => {
        const mat = new THREE.MeshStandardMaterial({color: color ?? '#FFFFFF', transparent: true, opacity: color ? 0.75 : 0.55, roughness: 0.1, depthWrite: false});
        const im = particles(n, 0.03, mat);
        root.add(im);
        updates.push((t, p) => {
          const on = Math.round(n * Math.max(0, Math.min(1, rate(t, p))));
          for (let i = 0; i < n; i++) {
            const speed = 0.35 + rnd(i + seed, 3) * 0.5;
            const life = (t * speed + rnd(i + seed)) % 1;
            const a = rnd(i + seed, 5) * Math.PI * 2;
            const rr = rnd(i + seed, 6) * spread;
            pos.set(x + Math.cos(a) * rr + Math.sin(t * 5 + i) * 0.01, yFrom + life * (yTo - yFrom), z + Math.sin(a) * rr);
            sc.setScalar(i < on ? 0.6 + life * 0.8 : 0);
            m4.compose(pos, q, sc);
            im.setMatrixAt(i, m4);
          }
          im.instanceMatrix.needsUpdate = true;
        });
      };
      const cloud = (x: number, y: number, color: string, amount: (p: number) => number, seed = 0) => {
        const puffs: THREE.Mesh[] = [];
        for (let i = 0; i < 9; i++) {
          const m = mesh(new THREE.SphereGeometry(0.16, 12, 10), new THREE.MeshStandardMaterial({color, transparent: true, opacity: 0, depthWrite: false}));
          m.userData.noFit = true;
          puffs.push(m);
          root.add(m);
        }
        updates.push((t, p) => {
          puffs.forEach((m, i) => {
            const life = (t * 0.3 + rnd(i + seed, 9)) % 1;
            m.position.set(x + (rnd(i + seed, 4) - 0.5) * 0.4 + Math.sin(t + i) * 0.05, y + life * 0.9, (rnd(i + seed, 7) - 0.5) * 0.3);
            m.scale.setScalar(0.6 + life * 1.6);
            (m.material as THREE.MeshStandardMaterial).opacity = 0.35 * amount(p) * (1 - life);
          });
        });
      };
      if (vessel && v.gas && !opts.none && setup !== 'electro') {
        const top = setup === 'tube' ? base + R + H : base + H;
        bubbleSet(70, 0, 0, v.solid ? 0.08 : R * 0.7, bottomY, liqTop, v.gas.color, (t, p) => (t < 1 ? 0 : Math.max(0.15, 1 - p * 0.75)), 3);
        const cc = v.gas.formula === 'NO' ? '#9A3412' : v.gas.color;
        if (cc) cloud(0, top - 0.1, cc, (p) => Math.min(1, p * 2));
        addLabel(`↑ ${pretty(v.gas.formula)}`, new THREE.Vector3(R + 0.3, top - 0.1, 0), '#0369A1', (p) => p > 0.15);
      }
      if (vessel && v.gasIn) {
        const tip = new THREE.Vector3(-0.08, bottomY + 0.05, 0);
        const path = new THREE.CatmullRomCurve3([new THREE.Vector3(-2.1, base + H + 0.35, 0), new THREE.Vector3(-0.08, base + H + 0.35, 0), new THREE.Vector3(-0.08, base + H * 0.6, 0), tip]);
        root.add(mesh(new THREE.TubeGeometry(path, 40, 0.03, 8, false), glass()));
        bubbleSet(40, -0.08, 0, 0.03, tip.y, liqTop, v.gasIn.color, (t) => (t > 0.3 ? 0.9 : 0), 50);
        addLabel(`khí ${pretty(v.gasIn.formula)}`, new THREE.Vector3(-1.9, base + H + 0.5, 0), '#57534E');
      }
      if (vessel && v.drop) {
        const dropMat = new THREE.MeshStandardMaterial({color: v.drop.color ?? '#BADCF0', transparent: true, opacity: 0.85});
        const pip = mesh(new THREE.CylinderGeometry(0.04, 0.02, 0.6, 12), glass(), 0, base + H + 0.55, 0);
        const bulb = mesh(new THREE.SphereGeometry(0.08, 16, 12), std('#57534E'), 0, base + H + 0.9, 0);
        const drops = [0, 1, 2].map(() => mesh(new THREE.SphereGeometry(0.03, 10, 8), dropMat));
        root.add(pip, bulb, ...drops);
        updates.push((t) => {
          const show = t < 1.6;
          pip.visible = bulb.visible = show;
          drops.forEach((d, i) => {
            const life = (t * 2 - i * 0.35) % 1;
            d.visible = show && t * 2 - i * 0.35 > 0;
            d.position.set(0, base + H + 0.25 - life * (base + H + 0.25 - liqTop), 0);
          });
        });
        if (opts.added) addLabel(opts.added, new THREE.Vector3(0.3, base + H + 0.9, 0), '#57534E', () => true);
      }

      // ---------- điện phân
      if (setup === 'electro') {
        const ex = [-0.42, 0.42];
        const elMat = std('#44403C', {metalness: 0.5});
        const catMat = std('#44403C', {metalness: 0.5});
        ex.forEach((x, i) => root.add(mesh(new THREE.BoxGeometry(0.1, 1.6, 0.3), i === 0 ? catMat : elMat, x, 0.95, 0)));
        root.add(mesh(new THREE.BoxGeometry(0.5, 0.25, 0.3), std('#FBBF24'), 0, 2.15, 0));
        k.line('#57534E', 2, [ex[0], 1.75, 0, ex[0], 2.15, 0, -0.25, 2.15, 0]);
        k.line('#57534E', 2, [0.25, 2.15, 0, ex[1], 2.15, 0, ex[1], 1.75, 0]);
        addLabel('catot (−)', new THREE.Vector3(ex[0], 1.85, 0.25), '#57534E');
        addLabel('anot (+)', new THREE.Vector3(ex[1], 1.85, 0.25), '#57534E');
        const cath = v.gases.find((g) => g.formula === 'H2');
        const an = v.gases.find((g) => g.formula !== 'H2');
        if (!opts.none) {
          if (cath) bubbleSet(45, ex[0], 0.16, 0.06, 0.15, liqTop, null, (t) => (t > 0.8 ? 0.9 : 0), 61);
          if (an) bubbleSet(45, ex[1], 0.16, 0.06, 0.15, liqTop, an.color, (t) => (t > 0.8 ? 0.8 : 0), 71);
          if (an?.color) cloud(ex[1], liqTop + 0.1, an.color, (p) => p, 5);
          if (v.deposit) {
            const d0 = new THREE.Color('#44403C');
            const d1 = new THREE.Color(v.deposit.color);
            updates.push((_t, p) => catMat.color.copy(d0).lerp(d1, Math.min(1, p * 1.3)));
          }
        }
      }

      // ---------- đốt trong bình khí
      if (setup === 'burn') {
        const jr = 0.75;
        const jh = 2.3;
        const g = glass();
        root.add(mesh(new THREE.CylinderGeometry(jr, jr, jh, 48, 1, true), g, 0, jh / 2, 0));
        root.add(mesh(new THREE.CylinderGeometry(jr * 0.98, jr * 0.98, 0.15, 48), new THREE.MeshStandardMaterial({color: '#BADCF0', transparent: true, opacity: 0.35}), 0, 0.08, 0));
        const sy = 1.05;
        root.add(mesh(new THREE.CylinderGeometry(0.015, 0.015, jh + 0.6 - sy, 8), std('#57534E', {metalness: 0.6}), 0, sy + (jh + 0.6 - sy) / 2, 0));
        root.add(mesh(new THREE.SphereGeometry(0.12, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), std('#57534E', {metalness: 0.6, side: THREE.DoubleSide}), 0, sy, 0));
        const fuelMat = std(v.solid?.color ?? '#A8A29E');
        const fuel = mesh(new THREE.IcosahedronGeometry(0.08, 0), fuelMat, 0, sy - 0.02, 0);
        root.add(fuel);
        // lửa "trắng" (Mg, Al) vẽ vàng chói: màu trắng không thấy được trên nền sáng
        const fl = flameMesh(!v.flame || v.flame === '#F5F5F4' ? '#FACC15' : v.flame);
        fl.position.set(0, sy + 0.2, 0);
        root.add(fl);
        const light = new THREE.PointLight(v.flame ?? '#FBBF24', 0, 6);
        light.position.set(0, sy + 0.3, 0);
        root.add(light);
        const halo = mesh(new THREE.SphereGeometry(0.5, 24, 16), glow('#FDE68A', 0.0));
        halo.position.set(0, sy + 0.15, 0);
        halo.userData.noFit = true;
        root.add(halo);
        const sparks = particles(40, 0.018, glow('#FACC15', 1));
        root.add(sparks);
        const s0 = new THREE.Color(v.solid?.color ?? '#A8A29E');
        const s1 = new THREE.Color(v.solidTo?.color ?? v.solid?.color ?? '#A8A29E');
        const floorMat = new THREE.MeshStandardMaterial({color: v.solidTo?.color ?? '#E7E5E4', transparent: true, opacity: 0});
        root.add(mesh(new THREE.CylinderGeometry(jr * 0.9, jr * 0.9, 0.03, 40), floorMat, 0, 0.17, 0));
        updates.push((t, p) => {
          const burning = !opts.none && t > 0.8 && p < 0.985;
          const amt = burning ? Math.sin(Math.min(1, p * 1.2) * Math.PI) * 0.7 + 0.3 : 0;
          const fl2 = 1 + 0.12 * Math.sin(t * 23);
          fl.visible = burning;
          fl.scale.set(amt * 2.6, amt * 3.2 * fl2, amt * 2.6);
          light.intensity = burning ? (v.light ? 9 : 3) * amt : 0;
          (halo.material as THREE.MeshBasicMaterial).opacity = burning && v.light ? 0.22 * amt * (0.85 + 0.15 * Math.sin(t * 31)) : 0;
          halo.scale.setScalar(0.5 + amt * 0.9);
          fuelMat.color.copy(s0).lerp(s1, p);
          fuel.scale.setScalar(v.solid?.consumed ? Math.max(0.3, 1 - 0.6 * p) : 1);
          for (let i = 0; i < 40; i++) {
            const life = (t * 1.4 + rnd(i, 31)) % 1;
            const a = rnd(i, 32) * Math.PI * 2;
            const b = rnd(i, 33) * Math.PI - Math.PI / 2;
            pos.set(Math.cos(a) * Math.cos(b) * life * 0.6, sy + Math.sin(b) * life * 0.4 - life * life * 0.3, Math.sin(a) * Math.cos(b) * life * 0.6);
            sc.setScalar(burning && (v.light || v.solid?.formula === 'Fe') ? 1 - life : 0);
            m4.compose(pos, q, sc);
            sparks.setMatrixAt(i, m4);
          }
          sparks.instanceMatrix.needsUpdate = true;
          floorMat.opacity = p > 0.6 ? Math.min(0.9, (p - 0.6) * 2.5) : 0;
        });
        if (v.smoke && !opts.none) cloud(0, sy + 0.4, v.smoke, (p) => Math.min(1, p * 1.5), 11);
        addLabel(opts.added ?? 'bình khí O₂', new THREE.Vector3(0, jh + 0.15, jr), '#57534E');
        if (v.solid) addLabel(pretty(v.solid.formula), new THREE.Vector3(0.25, sy, 0), '#2B2823', (p) => p < 0.6);
        if (v.solidTo) addLabel(pretty(v.solidTo.formula), new THREE.Vector3(jr + 0.2, 0.2, 0), '#92400E', (p) => p > 0.6);
      }

      // ---------- nung trong ống nghiệm trên đèn cồn
      if (setup === 'heat') {
        const g = new THREE.Group();
        g.position.set(0.1, 1.15, 0);
        g.rotation.z = Math.PI / 2 - 0.15;
        const tr = 0.22;
        const tl = 1.9;
        const gm = glass();
        g.add(mesh(new THREE.CylinderGeometry(tr, tr, tl, 32, 1, true), gm, 0, 0, 0));
        g.add(mesh(new THREE.SphereGeometry(tr, 32, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), gm, 0, -tl / 2, 0));
        const sMat = std(v.solid?.color ?? '#A8A29E');
        const pile = mesh(new THREE.SphereGeometry(tr * 0.85, 24, 12), sMat, tr * 0.35, -tl / 2 + 0.25, 0);
        pile.scale.set(0.55, 1.6, 0.9);
        g.add(pile);
        root.add(g);
        // giá kẹp
        root.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.2, 8), std('#78716C', {metalness: 0.5}), 1.6, 1.1, -0.3));
        root.add(mesh(new THREE.BoxGeometry(1.0, 0.05, 0.05), std('#78716C', {metalness: 0.5}), 1.1, 1.3, -0.3));
        // đèn cồn
        root.add(mesh(new THREE.SphereGeometry(0.32, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.62), new THREE.MeshStandardMaterial({color: '#9CC7E0', transparent: true, opacity: 0.8}), -0.75, 0.0, 0).rotateX(Math.PI));
        root.add(mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.32, 24), new THREE.MeshStandardMaterial({color: '#9CC7E0', transparent: true, opacity: 0.75}), -0.75, 0.16, 0));
        root.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.12, 10), std('#A8A29E'), -0.75, 0.38, 0));
        const fl = flameMesh('#3B82F6');
        fl.position.set(-0.75, 0.62, 0);
        root.add(fl);
        const s0 = new THREE.Color(v.solid?.color ?? '#A8A29E');
        const s1 = new THREE.Color(v.solidTo?.color ?? v.solid?.color ?? '#A8A29E');
        const mouth = new THREE.Vector3(1.05, 1.32, 0);
        updates.push((t, p) => {
          fl.scale.setScalar(1 + 0.1 * Math.sin(t * 20));
          sMat.color.copy(s0).lerp(s1, p);
          const k2 = v.solid?.consumed && !v.solidTo ? Math.max(0.1, 1 - 0.9 * p) : 1;
          pile.scale.set(0.55 * k2, 1.6 * k2, 0.9 * k2);
          if (v.light) sMat.emissive.set(p > 0.1 && p < 0.9 ? '#F97316' : '#000000');
        });
        if (v.gas && !opts.none) {
          cloud(mouth.x + 0.2, mouth.y, v.gas.color ?? '#D6D3D1', (p) => Math.min(1, p * 2) * (v.gas!.color ? 1 : 0.5), 21);
          addLabel(`↑ ${pretty(v.gas.formula)}${v.gas.formula === 'O2' ? ' (que đóm bùng cháy)' : ''}`, new THREE.Vector3(mouth.x + 0.3, mouth.y + 0.7, 0), '#0369A1', (p) => p > 0.15);
        }
        if (v.smoke && !opts.none) cloud(mouth.x, mouth.y, v.smoke, (p) => Math.min(1, p * 1.5), 23);
        if (v.solid) addLabel(pretty(v.solid.formula), new THREE.Vector3(-0.6, 1.0, 0.3), '#2B2823', (p) => p < 0.5);
        if (v.solidTo) addLabel(`→ ${pretty(v.solidTo.formula)}`, new THREE.Vector3(-0.6, 1.0, 0.3), '#92400E', (p) => p >= 0.5);
      }

      // ---------- bình khí (phản ứng giữa các khí)
      if (setup === 'gas') {
        const fr = 0.85;
        root.add(mesh(new THREE.SphereGeometry(fr, 40, 28), glass(), 0, 1.0, 0));
        root.add(mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.6, 24, 1, true), glass(), 0, 1.0 + fr + 0.25, 0));
        const tint = new THREE.MeshStandardMaterial({color: col(v.liquidFrom), transparent: true, opacity: v.liquidFrom ? 0.35 : 0, depthWrite: false});
        root.add(mesh(new THREE.SphereGeometry(fr * 0.97, 32, 24), tint, 0, 1.0, 0));
        const flash = new THREE.PointLight('#FFF7D6', 0, 6);
        flash.position.set(0, 1, 0);
        root.add(flash);
        const smoke = v.smoke ? particles(160, 0.04, std(v.smoke, {transparent: true, opacity: 0.7})) : null;
        if (smoke) root.add(smoke);
        const fl = v.flame ? flameMesh(v.flame) : null;
        if (fl) {
          fl.position.set(0, 1.0 + fr + 0.75, 0);
          root.add(fl);
        }
        updates.push((t, p) => {
          tint.color.copy(cFrom).lerp(cTo, p);
          tint.opacity = (v.liquidFrom ? 0.35 : 0) + ((v.liquidTo ? 0.35 : 0) - (v.liquidFrom ? 0.35 : 0)) * p;
          flash.intensity = v.light && p > 0.05 && p < 0.6 ? 8 * Math.sin(((p - 0.05) / 0.55) * Math.PI) : 0;
          if (fl) {
            fl.visible = !opts.none && t > 0.8;
            fl.scale.setScalar((1 - p * 0.5) * (1 + 0.1 * Math.sin(t * 22)));
          }
          if (smoke) {
            const on = Math.round(160 * Math.min(1, p * 1.4));
            for (let i = 0; i < 160; i++) {
              const a = rnd(i, 41) * Math.PI * 2;
              const b = Math.acos(2 * rnd(i, 44) - 1);
              const d = Math.cbrt(rnd(i, 42)) * (fr - 0.1);
              pos.set(Math.sin(b) * Math.cos(a) * d + Math.sin(t + i) * 0.02, 1.0 + Math.cos(b) * d, Math.sin(b) * Math.sin(a) * d);
              sc.setScalar(i < on ? 1 : 0);
              m4.compose(pos, q, sc);
              smoke.setMatrixAt(i, m4);
            }
            smoke.instanceMatrix.needsUpdate = true;
          }
        });
        addLabel(opts.start, new THREE.Vector3(0, 0.05, fr), '#2B2823');
      }

      // ---------- polime / peptit: hạt mắt xích nối thành mạch xoắn
      if (setup === 'poly' && v.poly) {
        const info = v.poly;
        const peptide = !/n$/.test(info.product) && !!info.byproduct;
        const N = peptide ? Math.max(2, info.monomers.length) : 14;
        const colors = ['#2563EB', '#C2410C', '#059669', '#7C3AED'];
        const beads = Array.from({length: N}, (_, i) => {
          const b = mesh(new THREE.SphereGeometry(peptide ? 0.32 : 0.2, 24, 16), std(colors[(info.monomers.length > 1 ? i % info.monomers.length : 0) % colors.length], {roughness: 0.35}));
          root.add(b);
          return b;
        });
        const bonds = Array.from({length: N - 1}, () => {
          const c = mesh(new THREE.CylinderGeometry(0.05, 0.05, 1, 10), std('#57534E'));
          c.visible = false;
          root.add(c);
          return c;
        });
        const waters = info.byproduct ? Array.from({length: N - 1}, () => {
          const w = mesh(new THREE.SphereGeometry(0.1, 14, 10), std('#38BDF8', {transparent: true, opacity: 1}));
          w.visible = false;
          w.userData.noFit = true;
          root.add(w);
          return w;
        }) : [];
        const target = (i: number) => (peptide ? new THREE.Vector3((i - (N - 1) / 2) * 0.9, 1.5, 0) : new THREE.Vector3((i - (N - 1) / 2) * 0.36, 1.6 + Math.sin(i * 0.9) * 0.3, Math.cos(i * 0.9) * 0.3));
        const start = (i: number) => new THREE.Vector3((rnd(i, 61) - 0.5) * 4.2, 0.5 + rnd(i, 62) * 2.4, (rnd(i, 63) - 0.5) * 1.6);
        const up = new THREE.Vector3(0, 1, 0);
        updates.push((t, p) => {
          const joined = Math.floor(p * (N - 1) + 1e-6);
          beads.forEach((b, i) => {
            const kk = Math.max(0, Math.min(1, p * (N - 1) - (i - 1)));
            const e = kk * kk * (3 - 2 * kk);
            const s = start(i);
            const tg = target(i);
            b.position.copy(s).lerp(tg, e);
            b.position.y += (1 - e) * Math.sin(t * 2 + i) * 0.08;
          });
          bonds.forEach((c, i) => {
            c.visible = i < joined;
            if (!c.visible) return;
            const a = beads[i].position;
            const b = beads[i + 1].position;
            v3.subVectors(b, a);
            c.position.copy(a).addScaledVector(v3, 0.5);
            c.scale.set(1, v3.length(), 1);
            c.quaternion.setFromUnitVectors(up, v3.clone().normalize());
          });
          waters.forEach((w, i) => {
            const age = Math.max(0, Math.min(1, p * (N - 1) - i));
            w.visible = i < joined && age < 1;
            const mid = target(i).add(target(i + 1)).multiplyScalar(0.5);
            w.position.set(mid.x + age * 0.3, mid.y + 0.3 + age * 1.2, mid.z);
            (w.material as THREE.MeshStandardMaterial).opacity = 1 - age;
          });
        });
        addLabel(`→ ${pretty(info.product)}${info.byproduct ? ` + ${pretty(info.byproduct)}` : ''}`, new THREE.Vector3(0, 2.4, 0), '#92400E', (p) => p > 0.95);
        info.monomers.forEach((m, i) => addLabel(pretty(m), new THREE.Vector3(-2.2, 2.6 - i * 0.35, 0), colors[i % colors.length], (p) => p < 0.95));
      }

      // ---------- nhiệt kế
      if (vessel && v.tempDelta !== 0 && !opts.none) {
        const x = (setup === 'tube' ? R : R) + 0.55;
        root.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.6, 12), glass(), x, 1.0, 0));
        root.add(mesh(new THREE.SphereGeometry(0.08, 16, 12), std(v.tempDelta > 0 ? '#DC2626' : '#2563EB'), x, 0.18, 0));
        const colm = mesh(new THREE.CylinderGeometry(0.025, 0.025, 1, 10), std(v.tempDelta > 0 ? '#DC2626' : '#2563EB'), x, 0.2, 0);
        root.add(colm);
        const tl = k.label('25 °C', v.tempDelta > 0 ? '#B91C1C' : '#1D4ED8');
        const tAt = new THREE.Vector3(x, 1.95, 0);
        updates.push((_t, p) => {
          const T = 25 + v.tempDelta * p;
          const h = Math.max(0.05, Math.min(1.5, ((T + 10) / 110) * 1.5));
          colm.scale.y = h;
          colm.position.y = 0.2 + h / 2;
          tl(tAt, undefined, `${T.toFixed(0)} °C`);
        });
      }

      return () => {
        const t = (performance.now() - t0) / 1000;
        const p = opts.none ? 0 : progressAt(t);
        for (const u of updates) u(t, p);
        for (const l of labels) l.set(l.when(p) ? l.at : null);
        q.identity();
      };
    },
  };
}

export const ReactionScene3D: React.FC<{visual: Visual; none: boolean; start: string; added?: string; onFail: () => void}> = ({visual, none, start, added, onFail}) => {
  const def = useMemo(() => reactionDef(visual, {none, start, added}), [visual, none, start, added]);
  return <Stage3D def={def} p={{}} t={0} s={{}} onFail={onFail} autoFit />;
};

export default ReactionScene3D;
