'use client';
/**
 * Thí nghiệm mô phỏng 3D của Phòng phản ứng (cùng mô tả `Visual` với bản 2D): ống nghiệm / cốc / đốt trong bình khí /
 * nung trên đèn cồn / điện phân / bình cầu khí / mạch polymer, kèm chai hóa chất dán nhãn của các chất tham gia.
 * Dụng cụ dựng bằng Blender (`tools/lab-models/reaction_parts.py` → `reaction-parts.glb`); mẩu rắn, kết tủa, bọt, khí vẽ bằng
 * `chemFx3D` (cùng bộ với bàn Hóa). Xoay, phóng bằng chuột hay ngón tay (khung Stage3D chung của bảng).
 * `clock()` trả 0 (trước) / 1 (sau) để dừng ở một mốc, null = chạy theo thời gian; dựng lại cảnh (đổi `key`) là chạy lại từ đầu.
 */
import React, {useMemo, useRef, useState} from 'react';
import * as THREE from 'three';
import {Stage3D, type Kit, type SceneDef} from './Stage3D';
import {glassMaterial, glassify, labelBottle, loadModel, partOf, type Skin} from './labParts';
import {fillGeo, pieceMesh, vesselFx, type SpeciesInfo, type VesselFx} from './chemFx3D';
import {progressAt} from '../reactionExperimentDraw';
import type {Visual} from '../../utils/chemReact/visual';
import {pretty} from '../../utils/chemReact/visual';
import {substance} from '../../utils/chemReact/substances';
import {hexOf} from '../../utils/chemReact/colors';
import {lookOf, type SolidLook} from '../../utils/lab/chem/looks';
import type {Derived} from '../../utils/lab/chem/types';

const WATER = '#A9D3F2';
/** nền giấy ấm của hệ thống (cùng màu nền Stage3D của bảng) */
const BG = '#EEEAE0';
const rnd = (i: number, k = 1) => {
  const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const col = (h: string | null | undefined) => new THREE.Color(h ?? WATER);
/** màu dung dịch nhạt (hồng nhạt, vàng nhạt) tăng đậm một chút: thủy tinh và đèn làm bạc màu, cuối lớp không nhận ra */
const vivid = (h: string | null | undefined) => {
  const c = col(h);
  if (!h) return c;
  const hsl = {h: 0, s: 0, l: 0};
  c.getHSL(hsl, THREE.SRGBColorSpace);
  return hsl.s > 0.2 && hsl.l > 0.6 ? c.setHSL(hsl.h, Math.min(1, hsl.s * 1.15), 0.55, THREE.SRGBColorSpace) : c;
};
const std = (c: string, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({color: c, roughness: 0.6, ...extra});
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

function mesh(g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0): THREE.Mesh {
  const o = new THREE.Mesh(g, m);
  o.position.set(x, y, z);
  return o;
}

/** dạng mẩu rắn của chất ngoài bảng hình của bàn Hóa */
const LOOK: Record<string, SolidLook> = {K: 'float-metal', Li: 'float-metal', Al: 'foil', Ag: 'foil', Pb: 'foil', Ni: 'granule', Cr: 'granule', Sn: 'granule', CaCO3: 'granule', NaOH: 'pellet', KOH: 'pellet', NaCl: 'crystal', KMnO4: 'crystal', C12H22O11: 'crystal', C6H12O6: 'crystal'};
/** tra chất theo công thức cho bộ vẽ mẩu rắn / kết tủa / khí */
const speciesOf: SpeciesInfo = (f) => {
  const s = substance(f);
  if (!s) return undefined;
  const look = LOOK[f] ?? (lookOf(f) === 'fine' && s.state === 's' ? (/kim loại/.test(s.cls) ? 'chunk' : 'powder') : lookOf(f));
  return {phase: s.state === 'g' ? 'g' : 's', color: hexOf(s.color) ?? (s.state === 'g' ? undefined : '#E7E5E4'), look};
};

/** giọt lửa: biên dạng tròn xoay, gốc ở đáy, cao 1, rộng ~0,5 */
const flameGeo = () => new THREE.LatheGeometry([[0, 0], [0.16, 0.06], [0.25, 0.2], [0.23, 0.38], [0.15, 0.6], [0.07, 0.8], [0, 1]].map(([r, y]) => new THREE.Vector2(r, y)), 24);
/** ngọn lửa ba lớp (hai lớp ngoài hòa thường để rõ trên nền sáng, lõi cộng sáng); `set(t, cỡ)` mỗi khung hình */
function flame(color: string) {
  const g = new THREE.Group();
  const geo = flameGeo();
  const layer = (c: string, s: number, o: number, add = false) => {
    const m = mesh(geo, new THREE.MeshBasicMaterial({color: c, transparent: true, opacity: o, depthWrite: false, toneMapped: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending}));
    m.scale.set(s, s, s);
    m.userData.noFit = true;
    g.add(m);
    return m;
  };
  const ls = [layer(color, 1, 0.55), layer(color, 0.72, 0.75), layer('#FFF3C4', 0.4, 0.85, true)];
  const light = new THREE.PointLight(color, 0, 5);
  light.position.y = 0.3;
  g.add(light);
  return {
    g,
    set(t: number, size: number, power = 2) {
      g.visible = size > 0.01;
      ls.forEach((m, i) => {
        const s = size * [1, 0.72, 0.4][i];
        m.scale.set(s * (1 + 0.08 * Math.sin(t * 17 + i)), s * (1 + 0.16 * Math.sin(t * 23 + i * 2) + 0.06 * Math.sin(t * 41)), s * (1 + 0.08 * Math.cos(t * 19 + i)));
        m.rotation.y = t * 3 + i;
      });
      light.intensity = power * size;
    },
  };
}

export interface Reagent {
  formula: string;
  name: string;
}
export interface SceneOpts {
  none: boolean;
  reagents: Reagent[];
  /** 0 = trước, 1 = sau, null = chạy */
  clock?: () => number | null;
  onFail?: () => void;
  /** mô hình Blender nạp xong (để canh lại khung hình) */
  onReady?: () => void;
}

export function reactionDef(v: Visual, opts: SceneOpts): SceneDef {
  const setup = v.setup;
  const dist: Record<Visual['setup'], number> = {tube: 2.3, beaker: 2.1, burn: 3.0, heat: 2.5, electro: 2.3, gas: 2.8, poly: 7.5};
  const targetY: Record<Visual['setup'], number> = {tube: 1.05, beaker: 0.8, burn: 1.15, heat: 0.95, electro: 0.75, gas: 1.0, poly: 1.6};
  return {
    floor: false,
    noGrid: true,
    dist: dist[setup],
    target: [0, targetY[setup], 0],
    orbit: () => [10, 19],
    setup: (k: Kit) => {
      const t0 = performance.now();
      k.scene.background = new THREE.Color(BG);
      k.scene.fog = null;
      // không cho vòng ra sau tường gạch hay chui xuống dưới bàn
      k.controls.minAzimuthAngle = -Math.PI / 2.6;
      k.controls.maxAzimuthAngle = Math.PI / 2.6;
      k.controls.maxPolarAngle = Math.PI / 2 - 0.04;
      const root = new THREE.Group();
      k.scene.add(root);
      const updates: ((t: number, p: number, dt: number) => void)[] = [];
      const labels: {set: ReturnType<Kit['label']>; at: THREE.Vector3; when: (p: number) => boolean; text?: (p: number) => string}[] = [];
      const addLabel = (text: string | ((p: number) => string), at: THREE.Vector3, color = '#2B2823', when: (p: number) => boolean = () => true) =>
        labels.push({set: k.label(typeof text === 'string' ? text : '', color), at, when, text: typeof text === 'string' ? undefined : text});
      const running = (p: number) => !opts.none && p > 0.01 && p < 0.99;

      const build = (lib: THREE.Group, chem: THREE.Group) => {
        const put = (name: string, at: [number, number, number], parent: THREE.Object3D = root): Skin | null => {
          const sk = partOf(lib, name);
          if (!sk) return null;
          glassify(sk.obj);
          sk.obj.traverse((o) => {
            const m = o as THREE.Mesh;
            if (m.isMesh && (m.material as THREE.Material).name === 'glass') m.userData.noFit = false;
          });
          sk.obj.position.set(...at);
          parent.add(sk.obj);
          return sk;
        };
        const bench = put('Bench', [0, 0, 0]);
        bench?.obj.traverse((o) => (o.userData.noFit = true));

        // ---------- chai hóa chất dán nhãn: các chất tham gia
        const wideSet = setup === 'burn' || setup === 'electro' || setup === 'gas' || setup === 'heat';
        const bottleX = setup === 'poly' ? [] : wideSet ? [-1.2, 1.2, -1.65] : [-0.98, 1.0, -1.42];
        opts.reagents.slice(0, bottleX.length).forEach((r, i) => {
          const s = substance(r.formula);
          if (s?.state === 'g') return; // khí không đựng trong chai này
          const sk = partOf(chem, 'Bottle');
          if (!sk) return;
          glassify(sk.obj, 0.12);
          for (const m of sk.mats) {
            if (m.name === 'liquid') {
              const c = hexOf(s?.state === 'aq' ? (s.aqColor ?? s.color) : s?.color);
              m.color.set(c ?? WATER);
              m.transparent = true;
              m.opacity = c ? 0.9 : 0.45;
            } else if (m.name === 'cap') m.color.set('#3B4252');
          }
          labelBottle(sk, pretty(r.formula).length > 14 ? r.name : pretty(r.formula), r.name);
          sk.obj.scale.setScalar(1.35);
          sk.obj.position.set(bottleX[i], 0, -0.62);
          sk.obj.rotation.y = -bottleX[i] * 0.12;
          root.add(sk.obj);
        });

        /** đèn cồn đang cháy, đầu bấc ở (x, 0,47, z) */
        const burner = (x: number, z = 0) => {
          put('Lamp', [x, 0, z]);
          const f = flame('#3B82F6');
          f.g.position.set(x, 0.46, z);
          root.add(f.g);
          updates.push((t) => f.set(t, opts.none ? 0 : 0.2, 3));
        };
        /** nhiệt kế đứng với đáy bầu ở `at`: cột rượu theo hai mốc 0 °C (0,2) và 100 °C (1,3) */
        const thermometer = (at: THREE.Vector3, tilt = 0) => {
          const g = new THREE.Group();
          g.position.copy(at);
          g.rotation.z = tilt;
          root.add(g);
          put('Thermometer', [0, 0, 0], g)?.obj.traverse((o) => (o.userData.noFit = true));
          const c = std(v.tempDelta > 0 ? '#EF4444' : '#3B82F6', {roughness: 0.3, emissive: v.tempDelta > 0 ? '#7F1D1D' : '#1E3A8A'});
          const column = mesh(new THREE.CylinderGeometry(0.011, 0.011, 1, 10), c);
          g.add(mesh(new THREE.SphereGeometry(0.03, 16, 12), c, 0, 0.045, 0), column);
          const top = new THREE.Vector3();
          const set = k.label('25 °C', v.tempDelta > 0 ? '#B91C1C' : '#1D4ED8');
          updates.push((_t, p) => {
            const T = 25 + v.tempDelta * p;
            const y = 0.2 + (T / 100) * 1.1;
            column.scale.y = y - 0.05;
            column.position.y = 0.05 + (y - 0.05) / 2;
            g.updateMatrixWorld();
            set(g.localToWorld(top.set(0, 1.55, 0)), undefined, `${T.toFixed(0)} °C`);
          });
        };
        /** nhóm bọt khí tự vẽ (điện cực, ống dẫn khí) */
        const bubbles = (n: number, from: THREE.Vector3, spread: number, yTo: number, color: string | null, on: (p: number) => number, seed: number) => {
          const im = new THREE.InstancedMesh(new THREE.SphereGeometry(0.022, 10, 8), std(color ?? '#FFFFFF', {transparent: true, opacity: color ? 0.85 : 0.65, roughness: 0.05, metalness: 0.2, depthWrite: false}), n);
          im.userData.noFit = true;
          im.frustumCulled = false;
          root.add(im);
          const M = new THREE.Matrix4();
          const Q = new THREE.Quaternion();
          const S = new THREE.Vector3();
          const P = new THREE.Vector3();
          updates.push((t, p) => {
            const count = Math.round(n * clamp01(on(p)));
            for (let i = 0; i < n; i++) {
              const life = (t * (0.45 + rnd(i + seed, 3) * 0.5) + rnd(i + seed)) % 1;
              const a = rnd(i + seed, 5) * Math.PI * 2;
              const rr = rnd(i + seed, 6) * spread * (1 + life);
              P.set(from.x + Math.cos(a) * rr + Math.sin(t * 6 + i) * 0.008, from.y + life * (yTo - from.y), from.z + Math.sin(a) * rr);
              M.compose(P, Q, S.setScalar(i < count ? 0.55 + life * 0.8 : 0));
              im.setMatrixAt(i, M);
            }
            im.instanceMatrix.needsUpdate = true;
          });
        };
        /** khói / hơi: đốm mờ bay lên từ `at` */
        const puffs = (at: THREE.Vector3, color: string, amount: (p: number) => number, spread = 0.2, rise = 0.8, seed = 0) => {
          const geo = new THREE.SphereGeometry(0.09, 12, 10);
          const list = Array.from({length: 14}, () => {
            const m = mesh(geo, new THREE.MeshBasicMaterial({color, transparent: true, opacity: 0, depthWrite: false}));
            m.userData.noFit = true;
            root.add(m);
            return m;
          });
          updates.push((t, p) =>
            list.forEach((m, i) => {
              const life = (t * 0.28 + i / list.length) % 1;
              m.position.set(at.x + (rnd(i + seed, 4) - 0.5) * spread * (1 + life * 2) + Math.sin(t + i) * 0.04, at.y + life * rise, at.z + (rnd(i + seed, 7) - 0.5) * spread * (1 + life));
              m.scale.setScalar(0.5 + life * 1.6);
              (m.material as THREE.MeshBasicMaterial).opacity = 0.3 * clamp01(amount(p)) * (1 - life);
            }),
          );
        };

        // ================================================== ống nghiệm / cốc / điện phân: dung dịch
        if (setup === 'tube' || setup === 'beaker' || setup === 'electro') {
          const tube = setup === 'tube';
          const r = tube ? 0.17 : 0.55;
          const h = tube ? 1 : 0.85;
          const lh = tube ? 0.55 : setup === 'electro' ? 0.62 : 0.48;
          const base = tube ? 0.64 : v.heated && setup === 'beaker' ? 0.63 : 0;
          const vg = new THREE.Group();
          vg.position.y = base;
          // ống nghiệm nhỏ so với khung: phóng lớn để mẩu, bọt, kết tủa nhìn rõ từ cuối lớp
          const S = tube ? 1.45 : 1;
          const scaled = new THREE.Group();
          scaled.scale.setScalar(S);
          root.add(scaled);
          if (tube) {
            vg.position.y = base / S;
            scaled.add(vg);
            put('Stand', [0, 0, 0], scaled)?.obj.traverse((o) => (o.userData.noFit = true)); // cọc giá cao, không tính khi canh khung
            vg.position.y = v.heated ? 0.46 : 0.36; // kẹp ở cao 1,12 giữ ống phía trên mặt dung dịch
            put('Tube', [0, 0, 0], vg);
          } else {
            root.add(vg);
            if (base > 0) put('Tripod', [0, 0, 0]);
            put('Beaker', [0, 0, 0], vg);
          }
          if (v.heated && setup !== 'electro') burner(0);
          const bottom = vg.position.y * S; // cao thế giới của đáy dụng cụ
          const world = (y: number) => bottom + y * S;
          const floorY = tube ? 0.012 : 0.03;

          const hasLiquid = v.liquid || !!v.liquidFrom || !!v.liquidTo || v.setup === 'electro';
          const liqMat = new THREE.MeshPhysicalMaterial({color: col(v.liquidFrom), transparent: true, opacity: 0.3, roughness: 0.15, clearcoat: 0.4, envMapIntensity: 0.45, depthWrite: false});
          const cFrom = vivid(v.liquidFrom);
          const cTo = vivid(v.liquidTo);
          const aFrom = v.liquidFrom ? 0.82 : 0.34;
          const aTo = v.liquidTo ? 0.82 : 0.34;
          if (hasLiquid) {
            const body = mesh(fillGeo(tube ? 'tube' : 'beaker', floorY, floorY + lh, tube ? 0.022 : 0.018), liqMat);
            vg.add(body);
          }
          updates.push((_t, p) => {
            liqMat.color.copy(cFrom).lerp(cTo, p);
            liqMat.opacity = aFrom + (aTo - aFrom) * p;
          });

          // lớp không tan nổi trên mặt (dầu mỡ, ester, benzene; xà phòng rắn)
          if (v.layer) {
            const ly = v.layer;
            const soap = ly.mode === 'soap';
            const th = tube ? 0.14 : 0.1;
            const oil = std(ly.color, {transparent: true, opacity: 0.85, roughness: 0.15, depthWrite: false});
            const top = mesh(fillGeo(tube ? 'tube' : 'beaker', floorY + lh, floorY + lh + th, 0), oil);
            vg.add(top);
            let cake: THREE.Mesh | null = null;
            if (soap) {
              cake = mesh(new THREE.CylinderGeometry(r * 0.9, r * 0.9, th * 0.9, 40), std('#F5F1E6', {roughness: 0.95}), 0, floorY + lh + th * 0.5, 0);
              vg.add(cake);
            }
            updates.push((_t, p) => {
              const k2 = ly.mode === 'appear' ? p : ly.mode === 'stay' ? 1 : 1 - p;
              top.visible = k2 > 0.03;
              oil.opacity = 0.85 * clamp01(k2);
              if (cake) {
                cake.visible = p > 0.35;
                cake.scale.setScalar(clamp01((p - 0.35) * 1.6));
              }
            });
            addLabel(soap ? (p) => (p < 0.5 ? `lớp ${pretty(v.solid?.formula ?? opts.reagents[0]?.formula ?? '')}` : `lớp xà phòng ${pretty(ly.formula)}`) : `lớp ${pretty(ly.formula)}`, new THREE.Vector3(r * S + 0.12, world(floorY + lh + th), 0.1), '#92400E', (p) => ly.mode === 'stay' || soap || (ly.mode === 'appear' ? p > 0.3 : p < 0.7));
          }

          // mốc vô hình cho khung hình: thấy miệng dụng cụ, không lùi theo cả ống hút và cọc giá
          root.add(mesh(new THREE.BoxGeometry(0.02, 0.02, 0.02), new THREE.MeshBasicMaterial({colorWrite: false, depthWrite: false}), 0, world(h) + 0.12, 0));

          // mẩu rắn, kết tủa, bọt, khí: cùng bộ vẽ với bàn Hóa
          const fxG = new THREE.Group();
          vg.add(fxG);
          const fx: VesselFx = vesselFx(fxG, r, h, speciesOf);
          const solidF = v.solid && v.solid.formula !== v.layer?.formula && speciesOf(v.solid.formula)?.phase === 's' ? v.solid.formula : undefined;
          const gasF = v.gas?.formula;
          const liqNow = new THREE.MeshStandardMaterial({transparent: true});
          // kết tủa có màu vẽ đậm hơn (đèn phòng làm bạc màu); kết tủa trắng giữ nguyên
          const pptColor = (() => {
            const c = new THREE.Color(v.ppt?.color ?? '#F5F5F4');
            const hsl = {h: 0, s: 0, l: 0};
            c.getHSL(hsl, THREE.SRGBColorSpace);
            return hsl.s > 0.3 && hsl.l < 0.85 ? `#${c.setHSL(hsl.h, Math.min(1, hsl.s * 1.1), Math.min(hsl.l, 0.3), THREE.SRGBColorSpace).getHexString()}` : `#${c.getHexString()}`;
          })();
          const moles = (p: number) => {
            const m: Record<string, number> = {};
            if (solidF) m[solidF] = 0.01 * (v.solid!.consumed && !opts.none ? 1 - (v.deposit ? 0.25 : 0.97) * p : 1);
            if (gasF && !opts.none && p > 0.05 && setup !== 'electro') m[gasF] = 1.2e-4 * p;
            return m;
          };
          const derived = (p: number): Derived =>
            ({
              bubbles: setup !== 'electro' && (gasF || v.gasIn) && running(p) ? Math.max(0.3, 1 - p * 0.6) : 0,
              temp: v.heated && !opts.none && p > 0.2 ? 90 : 25 + v.tempDelta * p,
              precipitates: v.ppt && !opts.none && p > 0.02 ? [{species: v.ppt.formula, mol: 0.004 * p, color: pptColor}] : [],
            }) as unknown as Derived;
          fx.update(moles(0), derived(0), lh, 0, 0.016, liqNow); // ghi lượng ban đầu trước khi nhảy tới mốc "sau"
          updates.push((t, p, dt) => {
            liqNow.color.copy(liqMat.color);
            liqNow.opacity = liqMat.opacity;
            // thời gian lắng được tua nhanh ×4: cảnh chỉ dài vài giây
            // dừng ở mốc "trước / sau": bước thời gian rất dài để kết tủa đã nằm yên ở đáy
            fx.update(moles(p), derived(p), hasLiquid ? lh : 0, t * 1000, opts.clock?.() != null ? 60 : v.ppt ? dt * 4 : dt, liqNow);
            if (v.ppt) {
              liqMat.color.copy(liqNow.color);
              liqMat.opacity = liqNow.opacity;
            }
            fxG.traverse((o) => {
              const m = o as THREE.Mesh;
              const sp = m.userData.sp as string | undefined;
              if (!sp) return;
              // bộ vẽ chung đặt cỡ mẩu theo ống thật, trên bảng quá nhỏ: phóng đinh, lá, hạt cho cả lớp nhìn thấy
              const look = speciesOf(sp)?.look;
              if (tube && look === 'nail') {
                // đinh: dài gấp 3, thân mập gấp 7 (đinh thật tỉ lệ này chỉ còn một sợi chỉ)
                const sz = m.scale.x;
                m.scale.set(sz * 7, sz * 3.5, sz * 7);
                m.position.y += sz * 2.4;
              } else {
                const big = tube && look === 'foil' ? 2.4 : tube && (look === 'granule' || look === 'turnings') ? 1.5 : 1;
                m.scale.multiplyScalar(big);
                m.position.y += (big - 1) * m.scale.x * 0.3;
              }
              if (v.deposit && sp === solidF) (m.material as THREE.MeshStandardMaterial).color.set(v.solid!.color).lerp(new THREE.Color(v.deposit.color), clamp01(p * 1.3));
            });
          });

          // khí sục vào qua ống dẫn
          if (v.gasIn) {
            const y = world(h) + 0.22;
            const tip = new THREE.Vector3(-0.05 * S, world(floorY + 0.06), 0);
            const path = new THREE.CatmullRomCurve3([new THREE.Vector3(-1.35, y, 0), new THREE.Vector3(-0.35, y, 0), new THREE.Vector3(-0.09 * S, y - 0.08, 0), new THREE.Vector3(-0.07 * S, world(h * 0.6), 0), tip], false, 'catmullrom', 0.15);
            root.add(mesh(new THREE.TubeGeometry(path, 64, 0.032, 12, false), glassMaterial('#9CC3E6', 0.6)));
            bubbles(36, tip, 0.03, world(floorY + lh), hexOf(substance(v.gasIn.formula)?.color), (p) => (running(p) ? 1 : 0), 50);
            addLabel(`khí ${pretty(v.gasIn.formula)} sục vào`, new THREE.Vector3(-1.25, y + 0.14, 0), '#57534E');
          }
          // nhỏ dung dịch thứ hai bằng ống hút
          if (v.drop) {
            const tipY = world(h) + 0.16;
            const pip = put('Dropper', [0.03, tipY, 0]);
            pip?.obj.traverse((o) => (o.userData.noFit = true));
            const dropMat = std(v.drop.color ?? WATER, {transparent: true, opacity: v.drop.color ? 0.95 : 0.7, roughness: 0.1});
            if (pip) {
              const inPipette = mesh(new THREE.CylinderGeometry(0.02, 0.012, 0.36, 12), dropMat, 0.03, tipY + 0.24, 0);
              inPipette.userData.noFit = true;
              root.add(inPipette);
            }
            const drops = [0, 1, 2].map(() => {
              const d = mesh(new THREE.SphereGeometry(0.022, 12, 10).scale(1, 1.4, 1), dropMat);
              d.userData.noFit = true;
              root.add(d);
              return d;
            });
            updates.push((t, p) => {
              drops.forEach((d, i) => {
                const life = (t * 1.3 + i / 3) % 1;
                d.visible = running(p) && p < 0.55;
                d.position.set(0.03, tipY - life * life * (tipY - world(floorY + lh)), 0);
              });
            });
            addLabel(`nhỏ ${pretty(v.drop.formula)}`, new THREE.Vector3(0.22, tipY + 0.75, 0), '#57534E');
          }

          // ---------- điện phân: hai điện cực than, bộ nguồn, dây nối
          if (setup === 'electro') {
            put('Supply', [0, 0, -1.2]);
            const ex = [-0.3, 0.3];
            const electrodes = ex.map((x) => put('Electrode', [x, 0.08, 0]));
            ex.forEach((x, i) => {
              const post = new THREE.Vector3(i ? 0.32 : -0.32, 0.16, -0.82);
              const top = new THREE.Vector3(x, 1.2, 0);
              const wire = new THREE.CatmullRomCurve3([post, new THREE.Vector3(post.x * 2.1, 0.3, -0.6), new THREE.Vector3(x * 2.2, 1.1, -0.3), new THREE.Vector3(x * 1.3, 1.36, -0.05), top]);
              root.add(mesh(new THREE.TubeGeometry(wire, 64, 0.016, 10, false), std(i ? '#DC2626' : '#111827', {roughness: 0.4})));
            });
            addLabel('cathode (−)', new THREE.Vector3(ex[0] - 0.2, 1.05, 0.3), '#1F2937');
            addLabel('anode (+)', new THREE.Vector3(ex[1] + 0.2, 1.05, 0.3), '#B91C1C');
            const cath = v.gases.find((g) => g.formula === 'H2');
            const an = v.gases.find((g) => g.formula !== 'H2');
            if (cath) {
              bubbles(60, new THREE.Vector3(ex[0], 0.12, 0.06), 0.06, floorY + lh, null, (p) => (running(p) ? 1 : 0), 61);
              addLabel(`↑ ${pretty(cath.formula)}`, new THREE.Vector3(ex[0] - 0.42, 0.45, 0.3), '#0369A1', (p) => p > 0.05);
            }
            if (an) {
              bubbles(50, new THREE.Vector3(ex[1], 0.12, 0.06), 0.06, floorY + lh, an.color ? '#D9F99D' : null, (p) => (running(p) ? 1 : 0), 71);
              if (an.color) puffs(new THREE.Vector3(ex[1], 0.72, 0), an.color, (p) => p, 0.16, 0.5, 5);
              addLabel(`↑ ${pretty(an.formula)}`, new THREE.Vector3(ex[1] + 0.42, 0.45, 0.3), '#0369A1', (p) => p > 0.05);
            }
            const metal = v.deposit;
            const cathode = electrodes[0];
            if (metal && cathode) {
              const coat = mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.55, 24), std(metal.color, {metalness: 0.7, roughness: 0.55}), ex[0], 0.37, 0);
              root.add(coat);
              updates.push((_t, p) => {
                coat.visible = p > 0.08;
                coat.scale.set(0.82 + 0.25 * p, 1, 0.82 + 0.25 * p);
              });
              addLabel(`${pretty(metal.formula)} bám vào cathode`, new THREE.Vector3(ex[0] - 0.5, 0.2, 0.35), '#92400E', (p) => p > 0.3);
            }
          }

          if (solidF) addLabel(pretty(solidF), new THREE.Vector3(r * S + 0.16, world(floorY + 0.08), 0.12), '#44403C', (p) => !v.solid!.consumed || p < 0.6);
          if (v.ppt && !opts.none) addLabel(`↓ ${pretty(v.ppt.formula)}`, new THREE.Vector3(-r * S - 0.18, world(floorY + 0.14), 0.12), '#92400E', (p) => p > 0.2);
          if (v.deposit && setup !== 'electro') addLabel(`${pretty(v.deposit.formula)} bám`, new THREE.Vector3(r * S + 0.16, world(floorY + 0.32), 0.12), '#92400E', (p) => p > 0.3);
          if (gasF && !opts.none && setup !== 'electro') addLabel(`↑ ${pretty(gasF)}`, new THREE.Vector3(r * S + 0.14, world(h) + 0.06, 0), '#0369A1', (p) => p > 0.15);
          if (v.tempDelta !== 0 && !opts.none && setup !== 'electro') {
            if (tube) thermometer(new THREE.Vector3(0.1, world(floorY + 0.12), -0.04), -0.05);
            else thermometer(new THREE.Vector3(0.34, world(floorY + 0.01), -0.2), -0.14);
          }
        }

        // ================================================== đốt trong bình khí
        if (setup === 'burn') {
          put('Jar', [0, 0, 0]);
          const water = mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.1, 48), std(WATER, {transparent: true, opacity: 0.35}), 0, 0.09, 0);
          root.add(water);
          const sy = 0.95;
          put('Spoon', [0, sy, 0]);
          const fuel = v.solid?.formula ?? opts.reagents.find((r) => r.formula !== 'O2' && r.formula !== 'Cl2')?.formula;
          const piece = pieceMesh(v.solid?.formula ?? '', 0.13);
          (piece.material as THREE.MeshStandardMaterial).color.set(v.solid?.color ?? '#CBD5E1');
          piece.position.set(0, sy + 0.07, 0);
          root.add(piece);
          const fl = flame(!v.flame || v.flame === '#F5F5F4' ? '#FFE9A8' : v.flame);
          fl.g.position.set(0, sy + 0.08, 0);
          root.add(fl.g);
          const halo = mesh(new THREE.SphereGeometry(0.34, 24, 16), new THREE.MeshBasicMaterial({color: '#FFF4CC', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending}), 0, sy + 0.25, 0);
          halo.userData.noFit = true;
          root.add(halo);
          const sparks = new THREE.InstancedMesh(new THREE.SphereGeometry(0.012, 6, 5), new THREE.MeshBasicMaterial({color: '#FFD166'}), 60);
          sparks.userData.noFit = true;
          sparks.frustumCulled = false;
          root.add(sparks);
          const s0 = new THREE.Color(v.solid?.color ?? '#CBD5E1');
          const s1 = new THREE.Color(v.solidTo?.color ?? v.solid?.color ?? '#CBD5E1');
          const ash = std(v.solidTo?.color ?? '#E7E5E4', {roughness: 1});
          const heap = mesh(new THREE.SphereGeometry(0.22, 28, 10, 0, Math.PI * 2, 0, Math.PI / 2), ash, 0, 0.14, 0);
          root.add(heap);
          const M = new THREE.Matrix4();
          const Q = new THREE.Quaternion();
          const S = new THREE.Vector3();
          const P = new THREE.Vector3();
          updates.push((t, p) => {
            const burning = running(p) && p > 0.04;
            const amt = burning ? 0.65 + 0.35 * Math.sin(Math.min(1, p) * Math.PI) : 0;
            fl.set(t, amt * (v.light ? 0.75 : 0.55), v.light ? 8 : 3);
            (halo.material as THREE.MeshBasicMaterial).opacity = burning && v.light ? 0.16 * amt * (0.85 + 0.15 * Math.sin(t * 31)) : 0;
            (piece.material as THREE.MeshStandardMaterial).color.copy(s0).lerp(s1, p);
            piece.scale.setScalar(0.13 * (v.solid?.consumed ? Math.max(0.35, 1 - 0.65 * p) : 1));
            piece.visible = !!v.solid || p < 0.9;
            const spark = burning && (v.light || v.solid?.formula === 'Fe');
            for (let i = 0; i < 60; i++) {
              const life = (t * 1.5 + rnd(i, 31)) % 1;
              const a = rnd(i, 32) * Math.PI * 2;
              const b = rnd(i, 33) * Math.PI - Math.PI / 2;
              P.set(Math.cos(a) * Math.cos(b) * life * 0.45, sy + 0.15 + Math.sin(b) * life * 0.4 - life * life * 0.35, Math.sin(a) * Math.cos(b) * life * 0.45);
              M.compose(P, Q, S.setScalar(spark ? 1 - life : 0));
              sparks.setMatrixAt(i, M);
            }
            sparks.instanceMatrix.needsUpdate = true;
            const made = v.solidTo && !opts.none ? clamp01((p - 0.35) * 1.6) : 0;
            heap.visible = made > 0.02;
            heap.scale.set(0.4 + made * 0.8, made * 0.45, 0.4 + made * 0.8);
          });
          if (v.smoke && !opts.none) puffs(new THREE.Vector3(0, sy + 0.4, 0), v.smoke, (p) => p * 1.5, 0.35, 0.9, 11);
          const gasName = opts.reagents.find((r) => r.formula === 'O2' || r.formula === 'Cl2')?.formula ?? 'O2';
          addLabel(`bình khí ${pretty(gasName)}`, new THREE.Vector3(0.72, 1.55, 0.2), '#57534E');
          if (fuel) addLabel(pretty(fuel), new THREE.Vector3(-0.42, sy + 0.05, 0.2), '#2B2823', (p) => p < 0.6);
          if (v.solidTo) addLabel(pretty(v.solidTo.formula), new THREE.Vector3(0.55, 0.22, 0.3), '#92400E', (p) => p > 0.6);
          if (v.gas && !opts.none) addLabel(`tạo ${pretty(v.gas.formula)}`, new THREE.Vector3(-0.62, 1.55, 0.2), '#0369A1', (p) => p > 0.3);
        }

        // ================================================== nung chất rắn trong ống nghiệm
        if (setup === 'heat') {
          const g = new THREE.Group();
          root.add(g);
          g.scale.setScalar(1.25);
          put('StandH', [0.15, 0, 0], g);
          const tg = new THREE.Group();
          // ống nằm ngang, miệng hơi chúc xuống (cách nung chất rắn đúng: hơi nước không chảy ngược làm vỡ ống)
          tg.position.set(-0.45, 1.03, 0);
          tg.rotation.z = -Math.PI / 2 - 0.09;
          g.add(tg);
          put('Tube', [0, 0, 0], tg);
          const s0 = new THREE.Color(v.solid?.color ?? '#A8A29E');
          const s1 = new THREE.Color(v.solidTo?.color ?? v.solid?.color ?? '#A8A29E');
          const sMat = std(v.solid?.color ?? '#A8A29E', {roughness: 0.9});
          const grains = Array.from({length: 46}, (_, i) => {
            const m = mesh(new THREE.DodecahedronGeometry(0.028 + rnd(i, 2) * 0.02), sMat, 0.06 + rnd(i, 3) * 0.06, 0.06 + rnd(i, 4) * 0.34, (rnd(i, 5) - 0.5) * 0.17);
            m.rotation.set(rnd(i, 6) * 6, rnd(i, 7) * 6, 0);
            tg.add(m);
            return m;
          });
          g.updateMatrixWorld(true);
          const hot = tg.localToWorld(new THREE.Vector3(0.05, 0.22, 0));
          const mouth = tg.localToWorld(new THREE.Vector3(0, 1.08, 0));
          burner(hot.x);
          updates.push((t, p) => {
            sMat.color.copy(s0).lerp(s1, p);
            sMat.emissive.set(v.light && running(p) ? '#F97316' : '#000000');
            const left = v.solid?.consumed && !v.solidTo ? 1 - 0.9 * p : 1;
            grains.forEach((m, i) => (m.visible = i / grains.length < left + 0.02));
          });
          if (v.gas && !opts.none) {
            puffs(mouth, v.gas.color ?? '#E5E7EB', (p) => (running(p) ? (v.gas!.color ? 1.4 : 0.6) : 0), 0.14, 0.7, 21);
            addLabel(`↑ ${pretty(v.gas.formula)}${v.gas.formula === 'O2' ? ' (que đóm bùng cháy)' : ''}`, new THREE.Vector3(mouth.x + 0.25, mouth.y + 0.45, 0), '#0369A1', (p) => p > 0.15);
          }
          if (v.smoke && !opts.none) puffs(mouth, v.smoke, (p) => (running(p) ? 1.3 : 0), 0.16, 0.8, 23);
          if (v.solid) addLabel(pretty(v.solid.formula), new THREE.Vector3(hot.x - 0.3, hot.y + 0.45, 0), '#2B2823', (p) => p < 0.5);
          if (v.solidTo) addLabel(pretty(v.solidTo.formula), new THREE.Vector3(hot.x - 0.3, hot.y + 0.45, 0), '#92400E', (p) => p >= 0.5);
          if (v.layer === undefined && v.liquid === false && v.tempDelta !== 0 && !opts.none) addLabel('đun nóng', new THREE.Vector3(hot.x, 0.25, 0.4), '#B91C1C');
        }

        // ================================================== bình cầu chứa khí
        if (setup === 'gas') {
          put('Flask', [0, 0, 0]);
          const c = new THREE.Vector3(0, 0.68, 0);
          const aFrom = v.liquidFrom ?? hexOf(opts.reagents.map((r) => substance(r.formula)?.color).find((x) => x && x !== 'không màu'));
          const cFrom = col(aFrom);
          const cTo = col(v.liquidTo ?? v.gases.map((g) => g.color).find(Boolean));
          const oFrom = aFrom ? 0.4 : 0;
          const oTo = v.liquidTo || v.gases.some((g) => g.color) ? 0.4 : 0;
          const tint = new THREE.MeshBasicMaterial({color: cFrom, transparent: true, opacity: oFrom, depthWrite: false});
          const ball = mesh(new THREE.SphereGeometry(0.58, 40, 28), tint, c.x, c.y, c.z);
          root.add(ball);
          const flash = new THREE.PointLight('#FFF7D6', 0, 6);
          flash.position.copy(c);
          root.add(flash);
          // hạt phân tử khí chuyển động (đủ thấy trong bình có khí dù khí không màu)
          const N = 70;
          const mol = new THREE.InstancedMesh(new THREE.SphereGeometry(0.022, 10, 8), std('#FFFFFF', {transparent: true, opacity: 0.75}), N);
          mol.userData.noFit = true;
          mol.frustumCulled = false;
          root.add(mol);
          const smoke = v.smoke || v.ppt ? std(v.smoke ?? v.ppt!.color, {transparent: true, opacity: 0.9, roughness: 1}) : null;
          const sm = smoke ? new THREE.InstancedMesh(new THREE.SphereGeometry(0.02, 8, 6), smoke, 240) : null;
          if (sm) {
            sm.userData.noFit = true;
            sm.frustumCulled = false;
            root.add(sm);
          }
          const M = new THREE.Matrix4();
          const Q = new THREE.Quaternion();
          const S = new THREE.Vector3();
          const P = new THREE.Vector3();
          const inBall = (i: number, k: number, d: number) => {
            const a = rnd(i, k) * Math.PI * 2;
            const b = Math.acos(2 * rnd(i, k + 3) - 1);
            return P.set(c.x + Math.sin(b) * Math.cos(a) * d, c.y + Math.cos(b) * d, c.z + Math.sin(b) * Math.sin(a) * d);
          };
          const fl = v.flame ? flame(v.flame) : null;
          if (fl) {
            fl.g.position.set(0, 1.9, 0);
            root.add(fl.g);
          }
          updates.push((t, p) => {
            tint.color.copy(cFrom).lerp(cTo, p);
            tint.opacity = oFrom + (oTo - oFrom) * p;
            flash.intensity = v.light && running(p) && p < 0.6 ? 8 * Math.sin((p / 0.6) * Math.PI) : 0;
            fl?.set(t, running(p) ? 0.45 : 0, 3);
            for (let i = 0; i < N; i++) {
              inBall(i, 41, 0.5 * Math.cbrt(rnd(i, 42)));
              P.x += Math.sin(t * (2 + rnd(i) * 3) + i) * 0.05;
              P.y += Math.cos(t * (2 + rnd(i, 9) * 3) + i * 2) * 0.05;
              M.compose(P, Q, S.setScalar(v.smoke ? 1 - p * 0.9 : 1));
              mol.setMatrixAt(i, M);
            }
            mol.instanceMatrix.needsUpdate = true;
            if (sm) {
              const on = opts.none ? 0 : Math.round(240 * clamp01(p * 1.4));
              for (let i = 0; i < 240; i++) {
                inBall(i, 51, 0.54 * Math.cbrt(rnd(i, 52)));
                P.y -= v.ppt && !v.smoke ? p * 0.2 : 0;
                M.compose(P, Q, S.setScalar(i < on ? 1 : 0));
                sm.setMatrixAt(i, M);
              }
              sm.instanceMatrix.needsUpdate = true;
            }
          });
          addLabel(opts.reagents.map((r) => pretty(r.formula)).join(' + '), new THREE.Vector3(-0.95, 1.05, 0.2), '#2B2823', (p) => p < 0.5);
          addLabel(v.smoke ? `khói ${pretty(v.ppt?.formula ?? '')}`.trim() : 'sản phẩm', new THREE.Vector3(-0.95, 1.05, 0.2), '#92400E', (p) => p >= 0.5 && !opts.none);
        }

        // ================================================== polymer / peptide: hạt mắt xích nối thành mạch
        if (setup === 'poly' && v.poly) {
          const info = v.poly;
          const peptide = !/n$/.test(info.product) && !!info.byproduct;
          const N = peptide ? Math.max(2, info.monomers.length) : 14;
          const colors = ['#3B82F6', '#F97316', '#10B981', '#A855F7'];
          const beads = Array.from({length: N}, (_, i) => {
            const b = mesh(new THREE.SphereGeometry(peptide ? 0.32 : 0.2, 32, 24), std(colors[(info.monomers.length > 1 ? i % info.monomers.length : 0) % colors.length], {roughness: 0.25, metalness: 0.1}));
            root.add(b);
            return b;
          });
          const bonds = Array.from({length: N - 1}, () => {
            const c = mesh(new THREE.CylinderGeometry(0.05, 0.05, 1, 12), std('#CBD5E1'));
            c.visible = false;
            root.add(c);
            return c;
          });
          const waters = info.byproduct
            ? Array.from({length: N - 1}, () => {
                const w = mesh(new THREE.SphereGeometry(0.1, 16, 12), std('#38BDF8', {transparent: true, opacity: 1}));
                w.visible = false;
                w.userData.noFit = true;
                root.add(w);
                return w;
              })
            : [];
          const target = (i: number) => (peptide ? new THREE.Vector3((i - (N - 1) / 2) * 0.9, 1.5, 0) : new THREE.Vector3((i - (N - 1) / 2) * 0.36, 1.6 + Math.sin(i * 0.9) * 0.3, Math.cos(i * 0.9) * 0.3));
          const start = (i: number) => new THREE.Vector3((rnd(i, 61) - 0.5) * 4.2, 0.5 + rnd(i, 62) * 2.2, (rnd(i, 63) - 0.5) * 1.4);
          const up = new THREE.Vector3(0, 1, 0);
          const v3 = new THREE.Vector3();
          updates.push((t, p) => {
            const joined = Math.floor(p * (N - 1) + 1e-6);
            beads.forEach((b, i) => {
              const kk = clamp01(p * (N - 1) - (i - 1));
              const e = kk * kk * (3 - 2 * kk);
              b.position.copy(start(i)).lerp(target(i), e);
              b.position.y += (1 - e) * Math.sin(t * 2 + i) * 0.08;
            });
            bonds.forEach((c, i) => {
              c.visible = i < joined;
              if (!c.visible) return;
              v3.subVectors(beads[i + 1].position, beads[i].position);
              c.position.copy(beads[i].position).addScaledVector(v3, 0.5);
              c.scale.set(1, v3.length(), 1);
              c.quaternion.setFromUnitVectors(up, v3.normalize());
            });
            waters.forEach((w, i) => {
              const age = clamp01(p * (N - 1) - i);
              w.visible = i < joined && age < 1;
              const mid = target(i).add(target(i + 1)).multiplyScalar(0.5);
              w.position.set(mid.x + age * 0.3, mid.y + 0.3 + age * 1.2, mid.z);
              (w.material as THREE.MeshStandardMaterial).opacity = 1 - age;
            });
          });
          addLabel(`→ ${pretty(info.product)}${info.byproduct ? ` + ${pretty(info.byproduct)}` : ''}`, new THREE.Vector3(0, 2.5, 0), '#92400E', (p) => p > 0.95);
          info.monomers.forEach((m, i) => addLabel(pretty(m), new THREE.Vector3(-2.2, 2.8 - i * 0.35, 0), colors[i % colors.length], (p) => p < 0.95));
        }
      };

      let last = 0;
      let ready = false;
      Promise.all([loadModel('/models/reaction-parts.glb'), loadModel('/models/chem-parts.glb')])
        .then(([lib, chem]) => {
          build(lib, chem);
          ready = true;
          opts.onReady?.();
        })
        .catch(() => opts.onFail?.());

      return () => {
          if (!ready) return;
          const t = (performance.now() - t0) / 1000;
          const dt = Math.min(0.2, Math.max(0.001, t - last)); // máy chậm (bảng Android) vẫn lắng kịp theo đồng hồ
          last = t;
          const p = opts.clock?.() ?? (opts.none ? 0 : progressAt(t));
          for (const u of updates) u(t, p, dt);
          for (const l of labels) l.set(l.when(p) ? l.at : null, undefined, l.text?.(p));
      };
    },
  };
}

export const ReactionScene3D: React.FC<{visual: Visual; none: boolean; reagents: Reagent[]; freeze: 0 | 1 | null; onFail: () => void}> = ({visual, none, reagents, freeze, onFail}) => {
  const at = useRef(freeze);
  at.current = freeze;
  const fail = useRef(onFail);
  fail.current = onFail;
  const key = reagents.map((r) => r.formula).join('+');
  // khung Stage3D chỉ tự canh vài giây đầu: nạp mô hình xong thì đổi `s` để canh lại (mạng / máy chậm vẫn vừa khung)
  const [loaded, setLoaded] = useState(0);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const def = useMemo(() => reactionDef(visual, {none, reagents, clock: () => at.current, onFail: () => fail.current(), onReady: () => setLoaded((n) => n + 1)}), [visual, none, key]);
  return <Stage3D def={def} p={{}} t={0} s={{loaded: String(loaded)}} onFail={onFail} autoFit fill />;
};

export default ReactionScene3D;
