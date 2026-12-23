'use client';

import React, {useMemo} from 'react';
import * as THREE from 'three';
import {BENCH_ACTION, BENCH_AFTER, BENCH_KNIFE, BENCH_LOOP, BENCH_MOVES, BENCH_WATCH, BENCH_PICK, BENCH_PULL, BENCH_SETUP, actName, dragT, grabOf, isTimeUnit, pullParam, type BenchMove} from '../../utils/lab/hands/benchMoves';
import {AUTO_FLAG, BALANCE, MERGED, PARAM_PICK, SELECTOR, countOf, countSpot, countValue, isToggle, pickProp, tintOf, trayLayout, trayLabel} from '../../utils/lab/hands/benchPick';
import {BENCH_POLAR, angleParam, armFromPointer, fitAngles, initAngles, polarOf} from '../../utils/lab/hands/forceBoard';
import {setProgress} from '../../utils/lab/hands/progress';
import {rimLight} from './rimLight';
import {addTriangles, newGrid, routeWire, sealGrid, wireHits, type WireGrid} from '../../utils/lab/hands/wireRoute';
import {MAGNET, OVER_R, STROKE, dropped, newSqueeze, newStir, pourStep, pourTilt, pullIn, squash, squeezeStep, stirProgress, stirStep} from '../../utils/lab/hands/benchActs';
import {BENCH_FX, FX_EDGE, FX_PARTS} from './benchMotion';
import {BIO_FX, BIO_FX_PARTS} from './benchMotionBio';
import {benchTop, handPointers, handSliders, labRoom, type HandsInput} from './handsKit';
import {solid} from './handsModels';
import {dress, glassify, loadModel, partOf} from './labParts';
import {cellText, tableCols} from '../../utils/lab/phys/engine';
import type {BenchLive} from './PhysBench';
import {Stage3D, setLine, type Kit, type SceneDef} from './Stage3D';

/** Cầu nối của bài thực hành SGK trong /lab: trạng thái đo đạc (do bảng điều khiển giữ) + tệp mô hình chứa bộ dụng cụ. */
export type Bench3DLive = BenchLive & {file: 'phys' | 'bio'};

/**
 * Cầm trực tiếp dụng cụ: chụm (hoặc nhấn chuột) vào bộ phận động rồi kéo; bộ phận bám theo tay, tham số của bài đổi theo.
 * Kéo theo trục của bộ phận (đứng / ngang); bộ phận chỉ phóng to thì kéo ngang. Trỏ đúng thì bộ phận viền sáng và hiện tên.
 */
interface Grabbable {
  obj: THREE.Object3D;
  m: BenchMove;
  read: () => number;
  write: (t: number) => void;
  text: () => string;
}
/** khoảng cách giữa các núm / đồng hồ cùng hàng mép bàn (đơn vị cảnh): đủ xa để tay trên webcam không chụm nhầm núm bên cạnh */
const DIAL_GAP = 1.4;
/** vị trí (x, z) núm / đồng hồ thứ j ở hàng mép bàn phía trước */
export const dialAt = (j: number): [number, number] => [-3.3 + j * DIAL_GAP, 2.3];
/** vị trí (x, z) công tắc chọn thứ i: cột 3 công tắc, quá 3 thì sang cột bên cạnh (mặt bàn chỉ sâu tới z ≈ 2,9) */
export const choiceAt = (i: number): [number, number] => [1.1 + Math.floor(i / 3) * 0.8, 0.9 + (i % 3) * 0.8];
/** nút đo (cam lớn) */
export const MEASURE_AT: [number, number] = [3.4, 2.45];
type Rim = ReturnType<typeof rimLight>;

function partGrabs(k: Kit, P: ReturnType<typeof handPointers>, parts: () => Grabbable[], scale: () => number, rim: Rim) {
  const ray = new THREE.Raycaster();
  const v2 = new THREE.Vector2();
  const box = new THREE.Box3();
  const plane = new THREE.Plane();
  const marks = new Map<THREE.Object3D, ReturnType<Kit['label']>>();
  const markOf = (o: THREE.Object3D) => {
    let mk = marks.get(o);
    if (!mk) {
      mk = k.label('', '#D9481C');
      marks.set(o, mk);
    }
    return mk;
  };
  const held: ({p: Grabbable; t0: number; at: THREE.Vector3} | null)[] = P.ptrs.map(() => null);
  const centre = (o: THREE.Object3D, out = new THREE.Vector3()) => box.setFromObject(o).getCenter(out);
  /** bộ phận dưới con trỏ: trúng thẳng lưới của dụng cụ thì chọn (cầm ở bất kì chỗ nào của nó), không thì lấy bộ phận có tâm gần nhất trong tầm với (ngón tay không cần chính xác) */
  const near = (nx: number, ny: number, reach: number) => {
    ray.setFromCamera(v2.set(nx, ny), k.camera);
    let best: Grabbable | null = null;
    let bd = reach;
    const c = new THREE.Vector3();
    for (const p of parts()) {
      if (ray.intersectObject(p.obj, true).length) return p;
      const d = P.distAt(nx, ny, centre(p.obj, c));
      if (d < bd) {
        bd = d;
        best = p;
      }
    }
    return best;
  };
  /** điểm của tia nhìn trên mặt phẳng đi qua `ref`: đứng (hướng về máy quay theo z) khi kéo lên xuống, nằm ngang khi kéo ngang */
  const on = (nx: number, ny: number, ref: THREE.Vector3, vertical: boolean) => {
    ray.setFromCamera(v2.set(nx, ny), k.camera);
    plane.set(vertical ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0), vertical ? -ref.z : -ref.y);
    return ray.ray.intersectPlane(plane, new THREE.Vector3()) ?? ref.clone();
  };
  return {
    grab: (nx: number, ny: number, reach = 0.09) => near(nx, ny, reach) !== null,
    step() {
      let shown: Grabbable | null = null;
      P.ptrs.forEach((ptr, n) => {
        const hover = ptr.active && !held[n] ? near(ptr.ndc.x, ptr.ndc.y, ptr.reach) : null;
        if (ptr.pressed && hover) held[n] = {p: hover, t0: hover.read(), at: on(ptr.ndc.x, ptr.ndc.y, centre(hover.obj), hover.m.axis === 'y')};
        if (ptr.released || !ptr.active) held[n] = null;
        const h = held[n];
        if (h) {
          const to = on(ptr.ndc.x, ptr.ndc.y, h.at, h.p.m.axis === 'y');
          const axis = h.p.m.axis === 'y' ? 'y' : h.p.m.axis === 'z' ? 'z' : 'x';
          h.p.write(dragT(h.p.m, h.t0, (to[axis] - h.at[axis]) / scale()));
          shown = h.p;
        } else if (hover) shown = hover;
        ptr.hot = !!hover || !!h;
      });
      // bộ phận đang trỏ tới / đang kéo: viền sáng và ghi tên kèm số đang chỉnh; lúc khác dụng cụ để trống như thật
      for (const p of parts()) {
        const active = p.obj.visible && (shown as Grabbable | null)?.obj === p.obj;
        if (active) rim.want(p.obj);
        const at = active ? box.setFromObject(p.obj).getCenter(new THREE.Vector3()) : null;
        markOf(p.obj)(at && at.setY(box.max.y + 0.22), undefined, `${(p.m.what ?? '').replace(/^./, (q) => q.toUpperCase())} · ${p.text()}`);
      }
    },
  };
}

/** viên nước đá: hộp trong bo cạnh, gốc ở giữa đáy như mọi vật trong `bench-props.glb` */
const iceCube = () => {
  const g = new THREE.Group();
  const m = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.1, 0.11), new THREE.MeshPhysicalMaterial({color: '#DCEFFA', transparent: true, opacity: 0.72, roughness: 0.12, clearcoat: 0.6}));
  m.position.y = 0.05;
  m.castShadow = true;
  g.add(m);
  return g;
};
/** nối nhãn vào giữa câu: chỉ hạ chữ cái đầu (không đụng ký hiệu K, U, I, DNA, pH, CO₂ trong nhãn) */
const low = (s: string) => (/^.[A-Z0-9₀-₉]/.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1));
const fmt = (v: number, d = 2) => (Number.isFinite(v) ? v.toLocaleString('vi-VN', {maximumFractionDigits: d}) : '—');

/** Nút bấm tròn trên mặt bàn: chụm (hoặc nhấn chuột) vào nút = một lần bấm. */
function pads(k: Kit, P: ReturnType<typeof handPointers>, defs: {at: [number, number]; color: string; r: number; side?: boolean; text: () => string; press: () => void; notch?: () => [number, number]}[]) {
  const v3 = new THREE.Vector3();
  const rigs = defs.map((d) => {
    const base = solid(k.scene, new THREE.CylinderGeometry(d.r + 0.05, d.r + 0.07, 0.06, 28), '#2C2F33', {x: d.at[0], y: 0.03, z: d.at[1]});
    const cap = solid(k.scene, new THREE.CylinderGeometry(d.r, d.r, 0.1, 28), d.color, {x: d.at[0], y: 0.1, z: d.at[1], rough: 0.4});
    return {d, base, cap, tag: k.label(d.text()), down: 0};
  });
  // lựa chọn (có `notch`) là CÔNG TẮC XOAY chọn nấc dựng bằng Blender: mỗi lần chụm, núm vặn sang nấc kế tiếp
  void loadModel('/models/lab-parts.glb')
    .then((lib) =>
      rigs.forEach((r) => {
        if (!r.d.notch) return;
        dress(r.base, partOf(lib, 'SelectorBase'));
        dress(r.cap, partOf(lib, 'SelectorKnob'));
      }),
    )
    .catch(() => undefined);
  const near = (nx: number, ny: number, reach: number) => {
    let best = -1;
    let bd = reach;
    rigs.forEach((r, i) => {
      const dist = P.distAt(nx, ny, v3.copy(r.cap.position));
      if (dist < bd) {
        bd = dist;
        best = i;
      }
    });
    return best;
  };
  return {
    grab: (nx: number, ny: number, reach = 0.07) => near(nx, ny, reach) >= 0,
    step(dt: number) {
      P.ptrs.forEach((ptr) => {
        const i = ptr.active ? near(ptr.ndc.x, ptr.ndc.y, ptr.reach) : -1;
        if (i < 0) return;
        ptr.hot = true;
        if (ptr.pressed) {
          rigs[i].down = 0.18;
          rigs[i].d.press();
        }
      });
      for (const r of rigs) {
        r.down = Math.max(0, r.down - dt);
        r.cap.position.y = r.down > 0 ? 0.06 : 0.1; // nút lún xuống một nhịp khi bấm
        if (r.d.notch) {
          const [i, n] = r.d.notch();
          r.cap.rotation.y += (-(i - (n - 1) / 2) * 0.3 - r.cap.rotation.y) * Math.min(1, dt * 12); // núm xoay êm tới nấc đang chọn
        }
        r.tag(r.d.side ? v3.set(r.d.at[0] + 1.25, 0.1, r.d.at[1]) : v3.set(r.d.at[0], 0.1, r.d.at[1] + r.d.r + 0.3), undefined, r.d.text());
      }
    },
  };
}

function makeDef(input: HandsInput, live: Bench3DLive): SceneDef {
  return {
    floor: true,
    room: true,
    bright: true,
    dist: 8.2,
    target: [-0.3, 0.3, 0.35],
    orbit: () => [0, 50],
    setup: (k) => {
      const e = live.e;
      // bài Sinh: bàn đá granite đen lấm tấm; bài Lí: bàn laminate xám nhạt viền gỗ; cả hai trong phòng thí nghiệm sáng của môn
      labRoom(k, [8.4, 5.6, -0.3, 0.1], live.file);
      benchTop(k, [8.4, 5.6, -0.3, 0.1], live.file === 'bio' ? 'granite' : 'laminate');
      const P = handPointers(k, input, 0.3);

      // bộ dụng cụ Blender của bài + các phần động theo thanh trượt
      const root = new THREE.Group();
      root.position.set(-0.3, 0, -0.8);
      root.scale.setScalar(1.4);
      let setObj: THREE.Object3D | null = null;
      // chưa tải xong bộ dụng cụ thì chưa bày gì lên bàn: vòng đích, số hiện trên đồng hồ, vệt sáng của hiệu ứng không được lơ lửng trên mặt bàn trống
      root.visible = false;
      k.scene.add(root);
      const movers: {obj: THREE.Object3D; base: THREE.Vector3; m: (typeof BENCH_MOVES)[string][number]}[] = [];
      /** mọi phần động theo số thứ tự (kể cả phần chạy tự do không gắn thanh trượt) để hiệu ứng chuyển động ghi đè */
      const rim = rimLight();
      const byN = new Map<number, {obj: THREE.Object3D; base: THREE.Vector3; free: boolean}>();
      /** bộ dụng cụ (Set_ + Mov_) đã tải xong: trước đó bước cầm phần động phải CHỜ, không được coi là thiếu phần mà bỏ qua */
      let setLoaded = false;
      /** phần động chỉ dùng cho bước chuẩn bị (không thanh trượt, không hiệu ứng): mỗi khung hình về gốc rồi cộng độ lệch đang cầm / đang để ở mép bàn */
      const setupParts: {obj: THREE.Object3D; base: THREE.Vector3}[] = [];
      void loadModel(`/models/bench-${live.file}.glb`)
        .then((lib) => {
          const set = partOf(lib, `Set_${e.id}`);
          if (set) {
            glassify(set.obj);
            // mỗi bộ dụng cụ tự phóng vừa bàn theo kích thước thật: bộ thấp, gọn thì to; bộ cao (giá treo) hay dài (đường ray) thì nhỏ hơn để không bị cắt
            const bb = new THREE.Box3().setFromObject(set.obj);
            // bài Sinh: nhiều bộ phận chính (giá ống, bầu giâm, kính lúp…) là phần động nên phải tính cả chúng khi căn giữa bàn
            if (live.file === 'bio')
              lib.traverse((o) => {
                if (o.name.startsWith(`Mov_${e.id}_`)) bb.union(new THREE.Box3().setFromObject(o));
              });
            const sz = bb.getSize(new THREE.Vector3());
            const s = Math.min(1.7, Math.max(0.9, Math.min(7.4 / sz.x, 2.9 / sz.y, 3.0 / sz.z)));
            root.scale.setScalar(s);
            root.position.set(-0.3 - ((bb.min.x + bb.max.x) / 2) * s, 0, 0.75 - bb.max.z * s);
            // bộ dụng cụ kẹp ở mép bàn (ròng rọc bài định luật II Newton): điểm x = FX_EDGE trùng mép phải mặt bàn (bàn rộng 8,4, tâm x −0,3)
            const edgeX = FX_EDGE[e.id];
            if (edgeX !== undefined) root.position.x = -0.3 + 8.4 / 2 - 0.02 - edgeX * s;
            root.add(set.obj);
            setObj = set.obj;
          }
          // phần động có hướng quay riêng trong tệp mô hình (pit-tông nằm ngang, núm quay ra trước): bọc thêm một nhóm để hiệu ứng đặt lại góc về 0 không làm mất hướng đó
          const mount = (name: string) => {
            const src = lib.getObjectByName(name);
            const sk = partOf(lib, name);
            if (!src || !sk) return null;
            glassify(sk.obj);
            let obj = sk.obj;
            if (Math.abs(src.quaternion.w) < 0.9999) {
              obj = new THREE.Group();
              obj.add(sk.obj);
            }
            obj.position.copy(src.position);
            root.add(obj);
            return {obj, base: src.position.clone()};
          };
          for (const m of BENCH_MOVES[e.id] ?? []) {
            const q = byN.get(m.n) ?? mount(`Mov_${e.id}_${m.n}`);
            if (!q) continue;
            movers.push({obj: q.obj, base: q.base, m});
            byN.set(m.n, {obj: q.obj, base: q.base, free: false});
          }
          for (const n of FX_PARTS[e.id] ?? BIO_FX_PARTS[e.id] ?? []) {
            const q = byN.has(n) ? null : mount(`Mov_${e.id}_${n}`);
            if (q) byN.set(n, {...q, free: true});
          }
          // phần động mà bước CHUẨN BỊ cầm đặt vào chỗ (thước, micro, lực kế, nhiệt kế…): nạp cả khi không gắn thanh trượt / hiệu ứng
          for (const s of setup) {
            const n = s.act?.part;
            const q = n === undefined || byN.has(n) ? null : mount(`Mov_${e.id}_${n}`);
            if (!q) continue;
            byN.set(n!, {...q, free: false});
            setupParts.push(q);
          }
          layout();
          // chưa tới bước của nó thì vật nằm sẵn ở mép bàn (chưa lắp), không đứng sẵn đúng chỗ rồi mới "nhảy" ra mép bàn
          for (const [i, s] of setup.entries()) {
            const a = s.act;
            const q = a?.part !== undefined ? byN.get(a.part) : undefined;
            if (a && q && !done[i] && !partOffs.has(q.obj)) partOffs.set(q.obj, tableOff(q, i));
          }
          setLoaded = true;
          root.visible = true;
          wireGrid = buildWireGrid();
        })
        .catch(() => {
          setLoaded = true; // không tải được bộ dụng cụ: bước dùng phần động được bỏ qua thay vì kẹt
          root.visible = true;
        });

      /**
       * lưới vật cản cho dây nối (wireRoute): mọi tam giác của bộ dụng cụ và các phần động không phải vật cầm đặt ở bước chuẩn bị, đổi sang hệ bộ dụng cụ.
       * Dây vắt qua vật thấp, vòng quanh vật cao, không xuyên đế khóa, thân đồng hồ hay biến trở.
       */
      let wireGrid: WireGrid | null = null;
      const WIRE_BOUNDS = [-5.2, -3, 5.2, 3];
      /** mặt bàn tại (x, z) đang có dụng cụ đứng yên (thấp hơn 0,5) */
      const taken = (x: number, z: number) => {
        const g = wireGrid;
        if (!g) return false;
        const iv = g.iv[Math.floor((z - g.z0) / g.cell) * g.nx + Math.floor((x - g.x0) / g.cell)];
        return !!iv && iv[0] < 0.5;
      };
      const buildWireGrid = (): WireGrid | null => {
        if (!setObj) return null;
        root.updateMatrixWorld(true);
        const g = newGrid(WIRE_BOUNDS[0], WIRE_BOUNDS[1], WIRE_BOUNDS[2], WIRE_BOUNDS[3], 0.05);
        const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
        const m = new THREE.Matrix4();
        const v = new THREE.Vector3();
        const held = new Set(setup.map((st) => st.act?.part).filter((n) => n !== undefined));
        const objs = [setObj, ...[...byN.entries()].filter(([n]) => !held.has(n)).map(([, q]) => q.obj)];
        for (const o of objs)
          o.traverse((c) => {
            const mesh = c as THREE.Mesh;
            const pos = mesh.isMesh ? (mesh.geometry.getAttribute('position') as THREE.BufferAttribute | undefined) : undefined;
            if (!pos) return;
            m.multiplyMatrices(inv, mesh.matrixWorld);
            const arr = new Float32Array(pos.count * 3);
            for (let i = 0; i < pos.count; i++) {
              v.fromBufferAttribute(pos, i).applyMatrix4(m);
              arr[i * 3] = v.x;
              arr[i * 3 + 1] = v.y;
              arr[i * 3 + 2] = v.z;
            }
            addTriangles(g, arr, mesh.geometry.index ? mesh.geometry.index.array : null);
          });
        return sealGrid(g);
      };
      const slider = (key: string) => e.sliders.find((p) => p.key === key)!;
      const unit = (key: string) => {
        const p = slider(key);
        return (live.st.p[key] - p.min) / (p.max - p.min || 1);
      };
      // thanh trượt nào có bộ phận cầm được thì kéo thẳng dụng cụ, không cần ray ở mép bàn
      const timed = e.sliders.filter((p) => !grabOf(e.id, p.key) && isTimeUnit(p.unit));
      // thông số chỉnh bằng VẬT THẬT (lọ đệm pH, xấp phiếu, dải giấy kẻ vạch, mẩu mẫu lên đĩa cân, gói phân, từng con cá): benchPick.PARAM_PICK
      const paramSpecs = e.sliders.filter((p) => PARAM_PICK[e.id]?.[p.key]).map((p) => ({p, pp: PARAM_PICK[e.id][p.key]}));
      const railed = e.sliders.filter((p) => !grabOf(e.id, p.key) && !isTimeUnit(p.unit) && !PARAM_PICK[e.id]?.[p.key] && !polarOf(e.id, p.key) && BENCH_PULL[e.id]?.param !== p.key);
      const setParam = (key: string, t: number) => {
        const p = slider(key);
        const value = Math.min(p.max, Math.max(p.min, Math.round((p.min + (p.max - p.min) * t) / p.step) * p.step));
        if (value !== live.st.p[key]) live.dispatch({type: 'set', key, value});
      };
      // không còn thanh ray: mọi thông số không có bộ phận riêng đều là núm xoay hoặc đồng hồ hẹn giờ; `sliders` giữ cho các chỗ gọi bên dưới
      const sliders = handSliders(k, P, [], [-3.9, 1.4], setParam, () => '');
      const action = BENCH_ACTION[e.id] ?? 'Đo';
      // mỗi lần đo nhớ thông số lúc đo: dụng cụ trong cảnh (kim, số hiện, mực nhiệt kế) chỉ đúng dòng vừa ghi chừng nào thông số chưa đổi
      const sigOf = () => JSON.stringify([live.st.p, live.st.s]);
      let rowSig = '';
      let rowsSeen = 0;
      const measure = () => {
        // dụng cụ chưa ở trạng thái đọc được số (chưa thăng bằng, chưa cộng hưởng…): nói lý do, không ghi dòng nào
        const no = e.block?.(live.st.p, live.st.s);
        if (no) return warn(no, levOn ? levHandleWorld(new THREE.Vector3()) : root.localToWorld(new THREE.Vector3(0, 1, 0)));
        live.dispatch({type: 'measure'});
      };
      // CHUẨN BỊ: các việc làm một lần trên dụng cụ (đặt, nối, treo, nhúng…), làm theo THỨ TỰ NÀO CŨNG ĐƯỢC như phòng thí nghiệm thật:
      // vật của mọi việc chưa làm bày sẵn trên bàn, chụm vào vật nào là làm việc đó (`stage` = việc đang làm). Chỉ việc mà về vật lí cần việc khác
      // xong trước (`BENCH_AFTER`) mới bị chặn, kèm lời giải thích. Đo khi chưa chuẩn bị xong thì không ra số đo và được nhắc việc còn thiếu.
      const setup = e.columns.length ? BENCH_SETUP[e.id] ?? [] : [];
      const after = BENCH_AFTER[e.id] ?? {};
      /** chỗ bày sẵn vật của từng việc ở mép bàn: mọi vật cùng hiện một lúc nên vật trùng chỗ được dịch ngang cho khỏi chồng lên nhau */
      const layoutSpots = (zMax = 9, x0 = -9, x1 = 9, fixed: [number, number, number][] = []) => {
        const used = [...fixed];
        return setup.map((st) => {
          const a = st.act;
          if (!a || a.prop === 'self' || a.kind === 'turn' || a.kind === 'squeeze') return a?.from ?? st.at;
          const px = Math.min(x1, Math.max(x0, a.from[0]));
          const p: [number, number, number] = [px, a.from[1], Math.min(zMax, a.from[2])];
          for (let k = 1; k < 16 && (p[0] < x0 || p[0] > x1 || used.some((u) => Math.hypot(u[0] - p[0], u[2] - p[2]) < 0.66)); k++) p[0] = px + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.4;
          used.push(p);
          return p;
        });
      };
      let spot = layoutSpots();
      /** phần mặt bàn bày được đồ (hệ bộ dụng cụ), tính trong `layout` */
      const area = {x0: -9, x1: 9, zf: 9};
      /** độ lệch đưa phần động từ chỗ lắp ra chỗ bày của việc i: đáy vật chạm mặt bàn (gốc của lò xo, thước… nằm ở đầu trên nên không lấy gốc làm mốc) */
      const tableOff = (q: {obj: THREE.Object3D; base: THREE.Vector3}, i: number) => {
        root.updateMatrixWorld(true);
        const now = q.obj.getWorldPosition(new THREE.Vector3());
        const b = new THREE.Box3().setFromObject(q.obj);
        const lo = b.min.sub(now).divideScalar(root.scale.x);
        const hi = b.max.sub(now).divideScalar(root.scale.x);
        // cả thân vật nằm trong mặt bàn và phía sau khay chọn
        const x = Math.max(area.x0 - lo.x, Math.min(area.x1 - hi.x, spot[i][0]));
        const z = Math.min(area.zf - hi.z, spot[i][2]);
        return new THREE.Vector3(x - q.base.x, 0.012 - lo.y - q.base.y, z - q.base.z);
      };
      const done = setup.map(() => false);
      /** việc i làm được chưa: việc phải làm trước nó (nếu có) đã xong */
      const ready = (i: number) => after[i] === undefined || done[after[i]];
      /** việc nên làm tiếp: việc chưa làm đầu tiên làm được ngay; hết việc = setup.length */
      const nextOpen = () => {
        const i = done.findIndex((d, j) => !d && ready(j));
        return i >= 0 ? i : done.findIndex((d) => !d) >= 0 ? done.findIndex((d) => !d) : setup.length;
      };
      let stage = 0;
      const setupDone = () => done.every(Boolean);
      live.guard = () => (setupDone() ? null : `Chưa đo được, trên bàn còn phải: ${setup.filter((_, i) => !done[i]).map((st) => low(st.label)).join('; ')}.`);
      /** lời nhắc khi làm sai trình tự vật lí / đo khi chưa chuẩn bị xong (hiện vài giây ở chỗ vật) */
      const warnTag = k.label('', '#C4261A');
      let warnT = 0;
      let warnAt = new THREE.Vector3();
      let warnText = '';
      const warn = (text: string, at: THREE.Vector3) => {
        warnText = text;
        warnAt = at.clone();
        warnT = 3;
      };
      // ---- THAO TÁC THẬT (benchActs): cầm vật thật từ `bench-props.glb` hoặc phần động của bộ dụng cụ; đặt, rót, khuấy, bóp bóng bằng cử chỉ 2D
      let propLib: THREE.Object3D | null = null;
      void loadModel('/models/bench-props.glb')
        .then((l) => {
          propLib = l;
        })
        .catch(() => undefined);
      const A = {part: false, off: new THREE.Vector3(), home: new THREE.Vector3(), for: -1, obj: null as THREE.Object3D | null, held: -1, prog: 0, tilt: 0.12, sq: 0, stir: newStir(), pump: newSqueeze(), lipH: 0.4};
      /** trạng thái riêng của từng việc chuẩn bị (vật, tiến độ rót / khuấy…) khi học sinh chuyển sang làm việc khác */
      const armed: (typeof A | null)[] = setup.map(() => null);
      let prearmed = false;
      // phần động có sẵn của bộ dụng cụ (`Mov_*`: xe, cổng quang, quả cân, bi, pit-tông…) làm vật để cầm: dịch ra mép bàn bằng một độ lệch `off` cộng lên sau mọi hiệu ứng
      const partOffs = new Map<THREE.Object3D, THREE.Vector3>();
      /** độ lệch `partOffs` đã cộng vào vị trí phần động trong khung này chưa (cộng ở cuối khung, đặt lại ở đầu khung) */
      let offApplied = false;
      const partAnims: {off: THREE.Vector3; from: THREE.Vector3; to: THREE.Vector3; t: number}[] = [];
      const partTo = (off: THREE.Vector3, to: THREE.Vector3) => partAnims.push({off, from: off.clone(), to: to.clone(), t: 0});
      const localCenter = (o: THREE.Object3D) => root.worldToLocal(new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3()));
      if (process.env.NODE_ENV !== 'production' && typeof window !== 'undefined') (window as unknown as {__bench?: unknown}).__bench = {A, partOffs, byN, stageOf: () => stage, setup, cam: k.camera, root, wireHits: () => wires.map((w) => (wireGrid && w.pts.length ? wireHits(wireGrid, w.pts, w.r, 0.09, levBox ? [levBox] : []) : -1))};
      const anims: {obj: THREE.Object3D; from: THREE.Vector3; to: THREE.Vector3; ry: number; t: number}[] = [];
      const actTag = k.label('', '#D9481C');
      const streamMat = new THREE.MeshStandardMaterial({color: '#9CD0F0', transparent: true, opacity: 0.85, roughness: 0.1});
      const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1, 10), streamMat);
      stream.visible = false;
      root.add(stream);
      const pools = new Map<number, THREE.Mesh>();
      /** dây điện / ống mềm: ống tròn võng từ cực cố định (`anchor`) tới đuôi phích; chỉ dựng lại hình khi hai đầu đổi chỗ */
      const wires: {mesh: THREE.Mesh; obj: THREE.Object3D; anchor: [number, number, number]; h: number; r: number; key: string; step: number; taut: boolean; pts: [number, number, number][]}[] = [];
      let levBox: number[] | null = null;
      let levBoxKey = '';
      const cableMats = new Map<string, THREE.MeshStandardMaterial>();
      const cableMat = (c: {color: string; opacity?: number}) => {
        const k2 = `${c.color}|${c.opacity ?? 1}`;
        let m = cableMats.get(k2);
        if (!m) {
          m = new THREE.MeshStandardMaterial({color: c.color, roughness: 0.45, metalness: 0.05, transparent: (c.opacity ?? 1) < 1, opacity: c.opacity ?? 1});
          cableMats.set(k2, m);
        }
        return m;
      };
      const aw = new THREE.Vector3();
      const aq = new THREE.Vector3();
      const curAct = () => (setupDone() ? undefined : setup[stage].act);
      const localAt = (x: number, y: number, planeY: number) => {
        root.updateMatrixWorld();
        return root.worldToLocal(P.onPlane(x, y, root.localToWorld(aw.set(0, planeY, 0)).y, aq));
      };
      const worldPt = (v: THREE.Vector3) => {
        root.updateMatrixWorld();
        return root.localToWorld(aw.copy(v));
      };
      const goTo = (o: THREE.Object3D, to: THREE.Vector3, ry = 0) => {
        o.rotation.x = o.rotation.z = 0;
        anims.push({obj: o, from: o.position.clone(), to: to.clone(), ry, t: 0});
      };
      /** một bước thao tác xong: sang bước kế; vật cầm (lọ, chày) trả về chỗ cũ */
      const actFinish = (home?: THREE.Vector3) => {
        if (home && A.obj) goTo(A.obj, home);
        A.held = -1;
        if (stage < setup.length) done[stage] = true;
        armed[stage] = null;
        A.for = -1;
        stage = nextOpen();
      };
      /** chuyển sang làm việc j: cất trạng thái việc đang làm, lấy lại trạng thái của việc j */
      const focus = (j: number) => {
        if (j === stage) return;
        if (A.for === stage && stage < setup.length && !done[stage]) armed[stage] = {...A};
        stage = j;
        A.for = -1;
        ensureProp();
      };
      const ensureProp = () => {
        const a = curAct();
        if (a && A.for !== stage && armed[stage]) {
          Object.assign(A, armed[stage]);
          return;
        }
        if (!a || A.for === stage || !propLib) return;
        if (a.kind === 'press' && a.prop === 'self') {
          A.for = stage;
          A.obj = null;
          return;
        }
        if (a.kind === 'turn') {
          // ốc tai hồng trên ren ở đầu thanh: trục ren dọc theo thanh (x), học sinh vặn quanh trục đó
          const nut = new THREE.Group();
          const steel = new THREE.MeshStandardMaterial({color: '#C9CCD2', metalness: 0.85, roughness: 0.28});
          const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.3, 12).rotateZ(Math.PI / 2), steel);
          const hex = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 6).rotateZ(Math.PI / 2), steel);
          const wing = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.2, 0.035), steel);
          wing.position.x = 0.0;
          nut.add(rod, hex, wing);
          nut.position.set(...setup[stage].at);
          // ốc nằm TRÊN thanh: gắn vào chính phần động bị chỉnh để nghiêng / dao động cùng thanh
          const host = a.tilt ? byN.get(a.tilt.part)?.obj : undefined;
          if (host) {
            nut.position.sub(host.position);
            host.add(nut);
          } else root.add(nut);
          Object.assign(A, {part: false, for: stage, obj: nut, held: -1, prog: 0, tilt: 0.12, sq: 0, stir: newStir(), pump: newSqueeze(), lipH: 0});
          return;
        }
        if (a.part !== undefined) {
          if (!setLoaded) return;
          const q = byN.get(a.part);
          if (!q) {
            A.for = stage;
            A.obj = null;
            return actFinish(); // thiếu phần động: bỏ qua bước, không để học sinh kẹt
          }
          const off = tableOff(q, stage);
          partOffs.set(q.obj, off);
          Object.assign(A, {for: stage, obj: q.obj, part: true, off, home: off.clone(), held: -1, prog: 0, tilt: 0.12, sq: 0, lipH: 0.3});
          return;
        }
        const sk = partOf(propLib, `Prop_${a.prop}`);
        if (!sk) {
          A.for = stage;
          A.obj = null;
          return actFinish(); // thiếu mô hình: bỏ qua bước, không để học sinh kẹt
        }
        glassify(sk.obj, 0.18);
        // rót thuốc / hạt / cát: chất trong lọ lấy màu của thứ sắp rót
        if (a.kind === 'pour' && a.color) for (const m of sk.mats) if (m.name === 'tint') m.color.set(a.color);
        sk.obj.position.set(...(a.kind === 'squeeze' ? setup[stage].at : spot[stage]));
        // phích chuối thật nhỏ hơn đồng hồ nhiều: thu lại để cắm vừa cực
        if (a.kind === 'connect' && a.prop === 'plug') sk.obj.scale.setScalar(0.55);
        // hộp bao đo TRƯỚC khi gắn vào bộ dụng cụ (bộ dụng cụ được phóng ×0,9–1,7): mọi kích thước dưới đây theo hệ của bộ dụng cụ
        const bb = new THREE.Box3().setFromObject(sk.obj);
        root.add(sk.obj);
        if (a.kind === 'press') {
          // công tắc nguồn trên bàn: phím bập bênh riêng để lật khi bấm, dây đi tới chân thiết bị
          const key = partOf(propLib, 'Prop_rocker');
          if (key) {
            key.obj.position.set(0, 0.1, 0);
            key.obj.rotation.z = -0.16;
            key.obj.name = 'phím';
            sk.obj.add(key.obj);
          }
          sk.obj.userData.led = sk.mats.find((m) => m.name === 'swled');
          const mesh = new THREE.Mesh(new THREE.BufferGeometry(), cableMat({color: '#24262B'}));
          mesh.castShadow = true;
          root.add(mesh);
          // dây ra ở chân mặt trước của thiết bị, không vắt qua màn hình hay nóc máy
          const foot: [number, number, number] = [...(a.src ?? [setup[stage].at[0], 0.04, setup[stage].at[2]])];
          for (let q = 0; q < 24 && taken(foot[0], foot[2]); q++) foot[2] += 0.05;
          wires.push({mesh, obj: sk.obj, anchor: foot, h: 0.045, r: 0.016, key: '', step: stage, taut: false, pts: []});
        }
        if (a.kind === 'connect') {
          // dây nối: một đầu cố định ở cực của thiết bị (`src`), đầu kia theo đuôi phích / đầu ống; cập nhật ở `frameAct`
          const c = a.cable ?? {color: '#C4261A', r: 0.014};
          const mesh = new THREE.Mesh(new THREE.BufferGeometry(), cableMat(c));
          mesh.castShadow = true;
          root.add(mesh);
          wires.push({mesh, obj: sk.obj, anchor: a.src ?? [spot[stage][0], 0.05, spot[stage][2] + 0.55], h: bb.max.y - sk.obj.position.y, r: c.r, key: '', step: stage, taut: e.id === 'STANDING_WAVE', pts: []});
        }
        Object.assign(A, {part: false, for: stage, obj: sk.obj, held: -1, prog: 0, tilt: 0.12, sq: 0, stir: newStir(), pump: newSqueeze(), lipH: Math.max(0.2, bb.max.y - sk.obj.position.y)});
      };
      /** lật phím công tắc sang "bật" và đèn báo sáng */
      const flip = (o: THREE.Object3D) => {
        const key = o.getObjectByName('phím');
        if (key) key.rotation.z = 0.16;
        (o.userData.led as THREE.MeshStandardMaterial | undefined)?.emissive.set('#FF3B1F');
      };
      let lost = 0;
      /** nhận một con trỏ cho bước thao tác thật; true = con trỏ đang dùng cho vật này */
      const actInput = (ptr: (typeof P.ptrs)[number], n: number, dt: number): boolean => {
        ensureProp();
        const a = curAct();
        if (a?.kind === 'press') {
          const g = gripOf(stage);
          const onSwitch = ptr.active && !!g && P.distAt(ptr.ndc.x, ptr.ndc.y, g) < Math.max(0.12, ptr.reach);
          ptr.hot = ptr.hot || onSwitch;
          if (!ptr.pressed || !onSwitch) return false;
          if (A.obj) flip(A.obj);
          actFinish();
          return true;
        }
        const o = A.obj;
        if (!a || !o || A.for !== stage) return false;
        const {x, y} = ptr.ndc;
        const r = Math.max(0.14, ptr.reach);
        const [ax, ay, az] = setup[stage].at;
        const home = new THREE.Vector3(...spot[stage]);
        // trong vòng lặp con trỏ các phần động vừa được đặt lại về vị trí gốc (độ lệch `off` được cộng ở cuối khung hình): tâm thật = tâm gốc + off
        const grab = A.part ? localCenter(o).add(A.off) : o.parent !== root ? nutAt.clone() : o.position.clone().add(new THREE.Vector3(0, A.lipH * 0.45, 0));
        const nearProp = ptr.active && P.distAt(x, y, worldPt(grab)) < r;
        if (A.held < 0 && ptr.pressed && nearProp) A.held = n;
        if (A.held !== n) return false;
        ptr.hot = true;
        const down = ptr.active && ptr.down;
        // camera mất dấu tay thoáng qua: vật vẫn trong tay, chưa coi là buông
        lost = !ptr.active && ptr.hand ? lost + dt : 0;
        if (lost > 0 && lost < 0.35) return true;
        const ease = 1 - Math.exp(-dt * 20);
        if (a.kind === 'turn') {
          // vặn: xoay quanh ốc hay miết ngang đều được; ốc quay theo quãng tay đi
          if (!down) {
            A.held = -1;
            A.stir.at = null;
            return true;
          }
          const h = localAt(x, y, ay);
          A.stir = stirStep(A.stir, h.x, h.z, true);
          A.prog = stirProgress(A.stir, a.n ?? 2);
          o.rotation.x = (A.stir.total / STROKE) * 2 * Math.PI;
          if (A.prog >= 1) actFinish();
          return true;
        }
        if (a.kind === 'squeeze') {
          A.pump = squeezeStep(A.pump, down, true);
          if (!down) A.held = -1;
          if (A.pump.pumps >= (a.n ?? 5)) actFinish();
          return true;
        }
        if (A.part) {
          const hp = localAt(x, y, ay);
          const near = Math.hypot(hp.x - ax, hp.z - az);
          if (!down) {
            A.held = -1;
            if (near < MAGNET * 0.9 || dropped(P.distAt(x, y, worldPt(new THREE.Vector3(ax, ay, az))), Math.max(0.2, ptr.reach))) {
              partTo(A.off, new THREE.Vector3());
              actFinish();
              return true;
            }
            // đặt xuống chỗ trống nào trên bàn thì nằm yên ở đó; chỗ có dụng cụ thì vật về chỗ cũ
            const c = localCenter(o).add(A.off);
            if (!taken(c.x, c.z)) A.home.set(A.off.x, A.home.y, A.off.z);
            partTo(A.off, A.home);
            return true;
          }
          // vật theo tay có quán tính nhẹ; lại gần chỗ của nó thì tự trượt vào khớp
          const c = localCenter(o).add(A.off);
          const m = pullIn(near);
          const to = new THREE.Vector3(A.off.x + Math.max(-3.1, Math.min(3.1, hp.x)) - c.x, A.off.y + ay + 0.25 - c.y, A.off.z + Math.max(-1.7, Math.min(2.6, hp.z)) - c.z).multiplyScalar(1 - m);
          A.off.lerp(to, ease);
          return true;
        }
        const h = localAt(x, y, ay);
        const hx = Math.max(-3.1, Math.min(3.1, h.x));
        const hz = Math.max(-1.7, Math.min(2.6, h.z));
        const near = Math.hypot(hx - ax, hz - az);
        const m = pullIn(near);
        const mix = (from: number, to: number, u: number) => from + (to - from) * u;
        if (!down) {
          A.held = -1;
          if ((a.kind === 'place' || a.kind === 'connect') && (near < MAGNET * 0.9 || dropped(P.distAt(x, y, worldPt(new THREE.Vector3(ax, ay, az))), Math.max(0.2, ptr.reach)))) {
            goTo(o, new THREE.Vector3(...(a.rest ?? [ax, ay, az])), a.rot ?? 0);
            actFinish();
            return true;
          }
          // tiến độ rót / khuấy vẫn giữ; vật nằm lại chỗ trống vừa đặt, chỗ có dụng cụ thì về chỗ cũ
          if (!taken(hx, hz) && hz > az + 0.3) spot[stage] = [hx, home.y, hz];
          goTo(o, new THREE.Vector3(...spot[stage]));
          return true;
        }
        const planeY = ay + 0.55;
        if (a.kind === 'place' || a.kind === 'connect') {
          const [rx, ry, rz] = a.rest ?? [ax, ay, az];
          o.position.lerp(aw.set(mix(hx, rx, m), mix(ay + 0.2, ry + 0.02, m), mix(hz, rz, m)), ease);
          o.rotation.y += ((a.rot ?? 0) * m - o.rotation.y) * ease;
        } else if (a.kind === 'pour') {
          // vị trí tay = MIỆNG lọ; lại gần miệng dụng cụ thì lọ tự canh vào giữa rồi nghiêng
          const over = near < OVER_R;
          A.tilt = pourTilt(A.tilt, over, true, dt);
          A.prog = pourStep(A.prog, dt, over && A.tilt > 0.8, true, a.n ?? 2.2);
          o.rotation.set(0, 0, A.tilt);
          o.position.lerp(aw.set(mix(hx, ax, m * 0.9) + A.lipH * Math.sin(A.tilt), planeY - A.lipH * Math.cos(A.tilt), mix(hz, az, m * 0.9)), ease);
          if (A.prog >= 1) actFinish(home);
        } else if (a.kind === 'stir') {
          // đầu chày / khăn không ra khỏi lòng dụng cụ khi tay còn ở quanh đó
          const inside = near < OVER_R;
          const k2 = inside ? Math.min(1, 0.11 / Math.max(0.001, near)) : 1;
          const sx = inside ? ax + (hx - ax) * k2 : hx;
          const sz = inside ? az + (hz - az) * k2 : hz;
          o.position.lerp(aw.set(sx, ay + (inside ? 0.02 : 0.2), sz), ease);
          o.rotation.set((sz - az) * 1.6 * (inside ? 1 : 0), 0, -(sx - ax) * 1.6 * (inside ? 1 : 0));
          A.stir = stirStep(A.stir, hx, hz, inside);
          A.prog = stirProgress(A.stir, a.n ?? 3);
          if (A.prog >= 1) actFinish(home);
        }
        return true;
      };
      /** vật thật của bước hiện tại có đang dưới con trỏ không (để cảnh khoá xoay máy quay và nhận cú chụm / nhấn chuột) */
      const actNear = (nx: number, ny: number, reach: number) => !setupDone() && (A.held >= 0 || pendingAt(nx, ny, reach) >= 0);
      /** chỗ cầm (hệ thế giới) của vật thuộc việc chuẩn bị j; null = việc chưa có vật (chưa tải) */
      const gripOf = (j: number): THREE.Vector3 | null => {
        const a = setup[j].act;
        if (!a) return null;
        if (a.kind === 'press' && a.prop === 'self') return worldPt(new THREE.Vector3(...setup[j].at)).clone();
        const S = j === stage && A.for === stage ? A : armed[j];
        const o = S?.obj;
        if (!S || !o) return null;
        if (S.part) {
          // trong vòng con trỏ phần động vừa đặt lại (chưa cộng độ lệch); ngoài vòng thì vị trí đã cộng sẵn
          const c = localCenter(o);
          return worldPt(offApplied ? c : c.add(S.off)).clone();
        }
        if (o.parent !== root) return o.getWorldPosition(new THREE.Vector3());
        return worldPt(o.position.clone().add(new THREE.Vector3(0, S.lipH * 0.45, 0))).clone();
      };
      if (process.env.NODE_ENV !== 'production' && typeof window !== 'undefined')
        Object.assign((window as unknown as {__bench: object}).__bench, {grip: (j: number) => gripOf(j), doneOf: () => done.slice(), after, warnOf: () => (warnT > 0 ? warnText : '')});
      /** việc chuẩn bị chưa làm có vật gần con trỏ nhất (−1 = không có) */
      const pendingAt = (nx: number, ny: number, reach: number): number => {
        let best = -1;
        let bd = Infinity;
        setup.forEach((st, j) => {
          if (done[j]) return;
          const g = gripOf(j);
          const d = g ? P.distAt(nx, ny, g) : Infinity;
          if (d < reach && d < bd) {
            bd = d;
            best = j;
          }
        });
        return best;
      };
      // chỉ khi phát triển: chỗ cầm của vật bước hiện tại (hệ bộ dụng cụ) cho máy dò trình duyệt kéo thử từng bước chuẩn bị
      if (process.env.NODE_ENV !== 'production' && typeof window !== 'undefined')
        Object.assign((window as unknown as {__bench: object}).__bench, {grabPt: () => (curAct()?.prop === 'self' ? new THREE.Vector3(...setup[stage].at) : A.obj && A.for === stage ? (A.part ? localCenter(A.obj) : A.obj.parent !== root ? nutAt.clone() : A.obj.position.clone().add(new THREE.Vector3(0, A.lipH * 0.45, 0))) : null)});
      /** coi như đã làm xong mọi việc chuẩn bị (vật về đúng chỗ): dùng cho "Xem thao tác mẫu" */
      const arrange = () => {
        setup.forEach((st, i) => {
          if (done[i]) return;
          focus(i);
          ensureProp();
          const a = st.act;
          if (A.for === i && A.obj && a) {
            if (A.part) A.off.set(0, 0, 0);
            else if (a.kind === 'press') flip(A.obj);
            else if (a.kind === 'place' || a.kind === 'connect') A.obj.position.set(...(a.rest ?? st.at));
          }
          done[i] = true;
          armed[i] = null;
          A.for = -1;
        });
        stage = setup.length;
      };
      live.arrange = arrange;
      // máy dò (chỉ bản dev): chuẩn bị xong rồi đo một lần — để chụp ảnh giữa thí nghiệm
      if (process.env.NODE_ENV !== 'production' && typeof window !== 'undefined')
        Object.assign((window as unknown as {__bench: object}).__bench, {
          finishAll: () => {
            arrange();
            measure();
          },
        });
      /** góc lệch còn lại của phần bị chỉnh bằng vặn ốc (thanh đòn chưa cân bằng) */
      let tiltNow = 0;
      /** chỗ ốc ĐANG HIỆN (hệ bộ dụng cụ), lấy sau khi thanh đã nghiêng xong khung trước: vòng con trỏ đầu khung đặt lại thanh về thẳng nên không đọc trực tiếp được */
      const nutAt = new THREE.Vector3();
      const tiltStep = setup.findIndex((st) => st.act?.kind === 'turn' && st.act.tilt);
      const frameAct = (dt: number, elapsed: number) => {
        // bày sẵn vật của MỌI việc chuẩn bị trên bàn ngay khi bộ dụng cụ và đồ vật tải xong
        if (!prearmed && setLoaded && propLib && setup.length) {
          prearmed = true;
          const first = nextOpen();
          for (let i = 0; i < setup.length; i++)
            if (!done[i]) {
              focus(i);
              ensureProp();
            }
          focus(first < setup.length && !done[first] ? first : nextOpen());
        }
        ensureProp();
        // chất dựng sẵn trong bộ dụng cụ (nước trong khay, cát đáy bể, hạt trong bình) chỉ dâng lên theo lượng ĐÃ RÓT
        setup.forEach((st, i) => {
          if (!st.act?.fills || !setObj) return;
          const v = done[i] ? 1 : A.for === i ? A.prog : armed[i]?.prog ?? 0;
          const pourIn = (o: THREE.Object3D) => {
            const m = o as THREE.Mesh;
            if (!m.isMesh || !st.act!.fills!.includes((m.material as THREE.Material).name)) return;
            m.geometry.boundingBox ?? m.geometry.computeBoundingBox();
            m.visible = v > 0.02;
            m.scale.y = Math.max(0.02, v);
            m.position.y = m.geometry.boundingBox!.min.y * (1 - m.scale.y);
          };
          setObj.traverse(pourIn);
          byN.forEach((q) => q.obj.traverse(pourIn)); // hũ, khay là vật cầm riêng: chất trong đó cũng chờ rót
        });
        if (tiltStep >= 0) {
          const tl = setup[tiltStep].act!.tilt!;
          if (done[tiltStep]) tiltNow = 0;
          else if (A.for !== tiltStep) tiltNow = tl.angle * (1 - (armed[tiltStep]?.prog ?? 0));
          const bar = byN.get(tl.part)?.obj;
          if (bar) bar.rotation.z += tiltNow;
          const nut = A.for === tiltStep ? A.obj : armed[tiltStep]?.obj ?? null;
          if (nut && nut.parent !== root) {
            nut.updateWorldMatrix(true, false);
            root.worldToLocal(nut.getWorldPosition(nutAt));
          }
        }
        for (let i = anims.length - 1; i >= 0; i--) {
          const m = anims[i];
          m.t = Math.min(1, m.t + dt / 0.3);
          const u = m.t * m.t * (3 - 2 * m.t);
          m.obj.position.lerpVectors(m.from, m.to, u);
          m.obj.rotation.y += (m.ry - m.obj.rotation.y) * u;
          if (m.t >= 1) anims.splice(i, 1);
        }
        for (const m of partAnims) {
          m.t = Math.min(1, m.t + dt / 0.35);
          m.off.lerpVectors(m.from, m.to, m.t * m.t * (3 - 2 * m.t));
        }
        for (let i = partAnims.length - 1; i >= 0; i--) if (partAnims[i].t >= 1) partAnims.splice(i, 1);
        for (const [po, off] of partOffs) po.position.add(off);
        offApplied = true;
        // dây nối theo đuôi phích (cả phích đang cầm và phích đã nối xong)
        for (const w of wires) {
          // sợi dây đàn hồi của bài sóng dừng: buộc xong thì dây căng thẳng do hiệu ứng của bài vẽ (rung thành bụng sóng), không còn sợi võng và phích cầm
          if (w.taut && done[w.step]) {
            w.mesh.visible = w.obj.visible = false;
            continue;
          }
          const tail: [number, number, number] = [w.obj.position.x, w.obj.position.y + w.h * 0.92, w.obj.position.z];
          const key = `${tail.map((x) => x.toFixed(3)).join()}|${wireGrid ? 1 : 0}|${levBoxKey}`;
          if (key === w.key) continue;
          w.key = key;
          // dây vắt qua vật thấp / vòng quanh vật cao, không xuyên dụng cụ (cả khóa dao, sổ ghi đặt sau); phích đang cầm không tính là vật cản
          w.pts = routeWire(w.anchor, tail, wireGrid, {r: w.r, extra: levBox ? [levBox] : [], bounds: WIRE_BOUNDS});
          const curve = new THREE.CatmullRomCurve3(w.pts.map((q) => new THREE.Vector3(...q)));
          w.mesh.geometry.dispose();
          w.mesh.geometry = new THREE.TubeGeometry(curve, 56, w.r, 8, false);
        }
        const a = curAct();
        const o = A.obj;
        stream.visible = false;
        // trỏ vào / đang cầm vật nào thì vật đó viền sáng và xưng tên; cách làm nằm trong tab Hướng dẫn
        const hov = setupDone() ? -1 : A.held >= 0 ? stage : P.ptrs.map((q) => (q.active ? pendingAt(q.ndc.x, q.ndc.y, 0.12) : -1)).find((j) => j >= 0) ?? -1;
        const S = hov >= 0 ? (hov === stage && A.for === stage ? A : armed[hov]) : null;
        rim.want(S?.obj);
        actTag(hov >= 0 ? gripOf(hov)?.add(new THREE.Vector3(0, 0.4, 0)) ?? null : null, undefined, hov >= 0 ? actName(e.id, hov).replace(/^./, (q) => q.toUpperCase()) : '');
        if (!a || !o || A.for !== stage) return;
        const [ax, ay, az] = setup[stage].at;
        if (A.held < 0 && a.kind === 'pour') A.tilt += (0.12 - A.tilt) * (1 - Math.exp(-dt * 7));
        if (a.kind === 'squeeze') {
          A.sq = squash(A.pump.down, A.sq, dt);
          o.scale.set(1 + 0.14 * A.sq, 1 - 0.34 * A.sq, 1 + 0.14 * A.sq);
        }
        if (a.kind === 'pour') {
          let pool = pools.get(stage);
          if (!pool) {
            pool = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 1, 24), new THREE.MeshStandardMaterial({color: a.color ?? '#9CD0F0', transparent: true, opacity: 0.75, roughness: 0.1}));
            root.add(pool);
            pools.set(stage, pool);
          }
          const ph = 0.02 + 0.2 * A.prog;
          pool.visible = A.prog > 0 && !a.fills;
          pool.scale.set(1, ph, 1);
          pool.position.set(ax, ay - 0.28 + ph / 2, az);
          if (A.held >= 0 && A.tilt > 0.8 && A.prog < 1) {
            const lipY = o.position.y + A.lipH * Math.cos(A.tilt);
            const lipX = o.position.x - A.lipH * Math.sin(A.tilt);
            const low = ay - 0.28 + ph;
            streamMat.color.set(a.color ?? '#9CD0F0');
            stream.visible = true;
            stream.scale.set(1, Math.max(0.05, lipY - low), 1);
            stream.position.set(lipX, (lipY + low) / 2, o.position.z);
          }
        }
        if (a.kind === 'turn' && a.tilt) tiltNow = a.tilt.angle * (1 - A.prog);
      };
      // mỗi lựa chọn của bài là một nút tròn: bấm = sang lựa chọn kế tiếp; nút cam lớn = một lần đo
      const cycle = (c: NonNullable<typeof e.choices>[number]) => {
        const at = c.options.findIndex((o) => o[0] === live.st.s[c.key]);
        live.dispatch({type: 'choose', key: c.key, value: c.options[(at + 1) % c.options.length][0]});
      };
      // ---- CHỌN phương án bằng VẬT THẬT (benchPick): mỗi phương án là một vật trên khay ở mép bàn; cầm một vật đặt vào chỗ dùng ở dụng cụ để chọn
      const choices = e.choices ?? [];
      const targetOf = (c: (typeof choices)[number], i: number): [number, number, number] => BENCH_PICK[e.id]?.[c.key] ?? [-0.6 + i * 0.9, 0.2, 0.2];
      let trayZ = 2.0;
      let trayX: [number, number] = [-3.1, 3.1];
      const toggles = choices.map((c) => isToggle(c.options.map((o) => o[1])));
      // cờ do bước chuẩn bị đặt (AUTO_FLAG): không có vật, không có vòng; cảnh tự đặt "Rồi" khi bước làm xong
      const autoStep = choices.map((c) => AUTO_FLAG[e.id]?.[c.key]);
      const selector = choices.map((c) => !!SELECTOR[e.id]?.includes(c.key));
      const merged = choices.map((c) => !!MERGED[e.id]?.includes(c.key));
      const groups = choices.map((c, i) => (autoStep[i] !== undefined || selector[i] ? 0 : toggles[i] ? 1 : c.options.length));
      const slotsX = trayLayout(groups);
      type PickItem = {ci: number; opt: number; obj: THREE.Object3D | null; slot: THREE.Vector3; tag: ReturnType<typeof k.label>; held: boolean; label: string};
      /** chiều cao vật (hệ bộ dụng cụ), để nhãn nằm sát ngay trên vật */
      const tall = (o: THREE.Object3D): number => (o.userData.tall ??= (new THREE.Box3().setFromObject(o).max.y - o.getWorldPosition(new THREE.Vector3()).y) / root.scale.y);
      const pickItems: PickItem[] = choices.flatMap((c, ci) =>
        slotsX[ci].map((x, j) => {
          const opt = toggles[ci] ? 1 : j;
          return {ci, opt, obj: null, slot: new THREE.Vector3(x, 0.017, trayZ), tag: k.label('', '#8A6A12'), held: false, label: e.reading ? c.label.replace(/^Đã đọc: q/, 'Q') : toggles[ci] && !/^cổng quang/i.test(c.options[0][1]) ? `${c.label}: ${c.options[1][1]}` : c.options[opt][1]} as PickItem;
        }),
      );
      const pickSpots = choices.map((c, i) => ({at: new THREE.Vector3(...targetOf(c, i)), tag: k.label('', '#8A6A12')}));
      const tray = pickItems.length ? new THREE.Mesh(new THREE.BoxGeometry(1, 0.012, 0.46), new THREE.MeshStandardMaterial({color: '#6B4A2E', roughness: 0.7})) : null;
      if (tray) {
        // khay gỗ dọc mép bàn phía người nhìn (giấy trắng, thủy tinh, kim loại đặt lên đều nổi rõ)
        tray.scale.x = trayX[1] - trayX[0];
        tray.position.set(0, 0.01, trayZ);
        root.add(tray);
      }
      /**
       * Mỗi bộ dụng cụ phóng một tỉ lệ khác nhau nên chỗ bày vật phải tính lại trên MẶT BÀN THẬT (x −4,2…3,6; mép trước z = 2,6) khi đã biết tỉ lệ:
       * hàng sát mép là khay chọn (cạnh các núm, đồng hồ hẹn giờ), hàng trong là vật của việc chuẩn bị và vật chỉnh thông số. Không vật nào lơ lửng ngoài bàn.
       */
      const layout = () => {
        const s = root.scale.x;
        const lx = (w: number) => (w - root.position.x) / s;
        const lz = (w: number) => (w - root.position.z) / s;
        const nd = timed.length + railed.length + selector.filter(Boolean).length;
        const x0 = lx(-4.1);
        const x1 = lx(3.5);
        trayZ = lz(2.45);
        if (tray) {
          const left = nd ? lx(dialAt(nd - 1)[0] + 0.75) : x0;
          const row = trayLayout(groups, Math.min(5.6, x1 - left - 0.5), Math.min(0.4, (x1 - left) * 0.08));
          const all = row.flat();
          const half = (all[all.length - 1] - all[0]) / 2 + 0.3;
          const c = Math.min(x1 - half, Math.max(left + half, 0));
          let i = 0;
          for (const g of row) for (const x of g) pickItems[i++].slot.set(x + c, 0.017, trayZ);
          trayX = [c - half, c + half];
          tray.scale.x = 2 * half;
          tray.position.set(c, 0.01, trayZ);
        }
        area.x0 = x0 + 0.05;
        area.x1 = x1;
        area.zf = tray ? trayZ - 0.27 : lz(2.6);
        // hàng trong: trước mặt bộ dụng cụ, sau khay và sau các núm
        const zIn = tray ? trayZ - 0.62 : nd ? lz(1.6) : lz(2.3);
        for (const {si, slot} of paramItems) slot.z = Math.min(zIn + (slot.z - paramSpecs[si].pp.from[2]), slot.z);
        // cả hàng vật dịch ngang cho nằm trọn trên mặt bàn
        paramSpecs.forEach((_, si) => {
          const xs = paramItems.filter((it) => it.si === si).map((it) => it.slot.x);
          const m = 0.3;
          const dx = Math.max(0, x0 + m - Math.min(...xs)) - Math.max(0, Math.max(...xs) - (x1 - m));
          for (const it of paramItems) if (it.si === si) it.slot.x += dx;
          pileAt[si].x += dx;
          pileAt[si].z = Math.min(zIn, pileAt[si].z);
        });
        const taken = paramItems.map((it) => [it.slot.x, 0, it.slot.z] as [number, number, number]);
        spot = layoutSpots(zIn, x0, x1, taken);
      };
      let pickFail = false;
      const stateOn = (it: PickItem) => {
        const c = choices[it.ci];
        return live.st.s[c.key] === c.options[it.opt][0];
      };
      const choose = (it: PickItem, on: boolean) => {
        const c = choices[it.ci];
        const value = toggles[it.ci] ? c.options[on ? 1 : 0][0] : c.options[it.opt][0];
        if (live.st.s[c.key] !== value) live.dispatch({type: 'choose', key: c.key, value});
      };
      // vật chọn nằm trên MẶT dụng cụ dưới chỗ dùng: bắn tia từ chỗ dùng xuống bộ dụng cụ lấy độ cao (không lơ lửng); chưa tải xong thì hạ 0,1
      const surfRay = new THREE.Raycaster();
      const surfCache = new Map<string, number>();
      const surfaceAt = (tx: number, ty: number, tz: number): number => {
        const key = `${tx},${ty},${tz}`;
        if (surfCache.has(key)) return surfCache.get(key)!;
        if (!setObj) return Math.max(0, ty - 0.1);
        root.updateMatrixWorld(true);
        surfRay.set(root.localToWorld(new THREE.Vector3(tx, ty + 0.15, tz)), new THREE.Vector3(0, -1, 0));
        const h = surfRay.intersectObject(setObj, true)[0];
        const y = h ? Math.max(0, root.worldToLocal(h.point.clone()).y) : 0;
        surfCache.set(key, y);
        return y;
      };
      const pickRest = (it: PickItem) => {
        const [tx, ty, tz] = targetOf(choices[it.ci], it.ci);
        return new THREE.Vector3(tx, surfaceAt(tx, ty, tz), tz);
      };
      const buildPickItems = () => {
        if (!propLib || pickFail || pickItems.every((it) => it.obj)) return;
        for (const it of pickItems) {
          if (it.obj) continue;
          const c = choices[it.ci];
          const sk = partOf(propLib, `Prop_${pickProp(e.id, c.key, it.opt)}`);
          if (!sk) {
            pickFail = true; // thiếu mô hình: quay về cách chạm chỗ dùng để đổi, không để học sinh kẹt
            continue;
          }
          glassify(sk.obj, 0.2);
          const col = new THREE.Color(tintOf(c.options[it.opt][1], it.opt));
          for (const m of sk.mats) if (m.name === 'tint') m.color.copy(col);
          sk.obj.position.copy(it.slot);
          root.add(sk.obj);
          it.obj = sk.obj;
          it.obj.name = `pick-${pickProp(e.id, c.key, it.opt)}`;
        }
      };
      const pickWorld = new THREE.Vector3();
      const pickGrab = (it: PickItem) => new THREE.Vector3().copy(it.obj!.position).add(new THREE.Vector3(0, 0.15, 0));
      /** vật chọn dưới con trỏ (gần nhất trong tầm với) */
      const pickAt = (nx: number, ny: number, reach: number) => {
        root.updateMatrixWorld();
        let best: PickItem | undefined;
        let bd = reach;
        for (const it of pickItems) {
          // vật "có / không" đã nhập vào bộ dụng cụ (ẩn) vẫn cầm ra lại được, nếu không thì không bỏ chọn được nữa
          if (!it.obj || (!it.obj.visible && !toggles[it.ci])) continue;
          const d = P.distAt(nx, ny, root.localToWorld(pickWorld.copy(pickGrab(it))));
          if (d < bd) {
            bd = d;
            best = it;
          }
        }
        return best;
      };
      const pickRingAt = (nx: number, ny: number, reach: number) => {
        root.updateMatrixWorld();
        return pickFail ? pickSpots.findIndex((q) => P.distAt(nx, ny, root.localToWorld(pickWorld.copy(q.at))) < reach) : -1;
      };
      /** nhận một con trỏ cho việc chọn bằng vật; true = con trỏ đang cầm / vừa nhả một vật chọn */
      const pickInput = (ptr: (typeof P.ptrs)[number], n: number): boolean => {
        const {x, y} = ptr.ndc;
        const down = ptr.active && ptr.down;
        const held = pickItems.find((it) => it.held && pickHeldBy.get(it) === n);
        if (held) {
          ptr.hot = true;
          if (down) {
            const ci = held.ci;
            const {at} = pickSpots[ci];
            const h = localAt(x, y, at.y);
            pickPos.set(Math.max(-3.1, Math.min(3.1, h.x)), at.y + 0.22, Math.max(-1.7, Math.min(2.6, h.z)));
            // lại gần dụng cụ thì vật tự trượt vào chỗ dùng
            pickPos.lerp(pickRest(held), 0.9 * pullIn(Math.hypot(h.x - at.x, h.z - at.z)));
            return true;
          }
          // buông ở dụng cụ thì chọn phương án của vật này; không thì vật về khay (hoặc về dụng cụ nếu đang là phương án chọn)
          const ci = held.ci;
          const near = P.distAt(x, y, root.localToWorld(pickWorld.copy(pickSpots[ci].at))) < Math.max(0.24, ptr.reach);
          held.held = false;
          pickHeldBy.delete(held);
          if (near) choose(held, true);
          else if (toggles[ci]) choose(held, false);
          return true;
        }
        if (!ptr.pressed || !ptr.active) return false;
        const it = pickAt(x, y, Math.max(0.14, ptr.reach));
        if (!it) return false;
        it.held = true;
        pickHeldBy.set(it, n);
        pickPos.copy(it.obj!.position);
        return true;
      };
      const pickHeldBy = new Map<PickItem, number>();
      const pickPos = new THREE.Vector3();
      const readCard = e.reading ? k.card('#C4261A') : null;
      const framePick = (dt: number) => {
        buildPickItems();
        const f = 1 - Math.exp(-dt * 12);
        // cờ do bước chuẩn bị đặt: làm xong bước thì tự thành "Rồi"
        choices.forEach((c, i) => {
          const st = autoStep[i];
          if (st !== undefined && done[st] && live.st.s[c.key] !== c.options[1][0]) live.dispatch({type: 'choose', key: c.key, value: c.options[1][0]});
        });
        const hovered = new Set(P.ptrs.filter((q) => q.active).map((q) => pickAt(q.ndc.x, q.ndc.y, 0.16)).filter(Boolean));
        for (const it of pickItems) {
          if (!it.obj) continue;
          const on = stateOn(it);
          const goal = it.held ? pickPos : on ? pickRest(it) : it.slot;
          it.obj.position.lerp(goal, it.held ? 1 - Math.exp(-dt * 20) : f);
          if (it.held || hovered.has(it)) rim.want(it.obj);
          it.obj.visible = !(on && !it.held && merged[it.ci] && it.obj.position.distanceTo(goal) < 0.08);
          it.obj.rotation.set(0, 0, 0);
          const c = choices[it.ci];
          root.updateMatrixWorld();
          // nhãn xen kẽ hai tầng và rút gọn cho khỏi chồng nhau; chỉ hiện đủ tên khi trỏ vào hoặc đang cầm
          const full = it.held || hovered.has(it);
          const short = trayLabel(it.label);
          it.tag(on && !full ? null : root.localToWorld(pickWorld.copy(it.obj.position).add(new THREE.Vector3(0, tall(it.obj) + (full ? 0.3 : 0.16), 0))), undefined, `${on ? '✓ ' : ''}${full ? it.label : short}`);
          void c;
        }
        if (readCard) {
          const it = pickItems.find((q) => q.held) ?? pickItems.find((q) => hovered.has(q));
          const c = it && choices[it.ci];
          readCard(it?.obj ? root.localToWorld(pickWorld.copy(it.obj.position).add(new THREE.Vector3(0, 0.45, 0))) : null, c ? [{t: 'h', a: c.label.replace(/^Đã đọc: /, '')}, ...e.reading![c.key].map((a) => ({t: 'p' as const, a: `• ${a}`}))] : undefined);
        }
        choices.forEach((c, i) => {
          const cur = c.options.find((o) => o[0] === live.st.s[c.key])?.[1] ?? '';
          const [tx, ty, tz] = targetOf(c, i);
          root.updateMatrixWorld();
          if (autoStep[i] !== undefined || selector[i]) return pickSpots[i].tag(null);
          pickSpots[i].tag(root.localToWorld(pickWorld.set(tx, ty + 0.5, tz)), undefined, pickFail ? `${c.label}: ${cur} · chạm để đổi` : e.reading ? `Chỗ đọc${cur === 'Rồi' ? ': đã đọc' : ''}` : `${c.label}: ${cur}`);
        });
      };
      // ---- THÔNG SỐ bằng VẬT THẬT (thay cần gạt cam trên rãnh): `set` — mỗi vật một giá trị, đặt vào chỗ dùng là chọn;
      // `count` — mỗi vật một đơn vị, giá trị = số vật đang ở chỗ dùng (thả từng con cá vào bể, đặt từng mẩu mẫu lên đĩa cân, bón từng gói phân)
      type ParamItem = {si: number; j: number; obj: THREE.Object3D | null; slot: THREE.Vector3; held: boolean; tag: ReturnType<typeof k.label>};
      /** vật to nhỏ khác nhau (lát cắt thân cây): xếp theo bề ngang thật của từng vật, cách nhau 0,08 */
      const sizedRow = (pp: (typeof paramSpecs)[number]['pp']) => {
        const w = pp.values!.map((v) => 0.62 * pp.size!(v) + 0.08);
        const total = w.reduce((a, b) => a + b, 0);
        return w.map((q, i) => w.slice(0, i).reduce((a, b) => a + b, 0) + q / 2 - total / 2);
      };
      const paramItems: ParamItem[] = paramSpecs.flatMap(({pp}, si) => {
        const n = pp.mode === 'set' ? pp.values!.length : pp.n ?? 0;
        return Array.from({length: n}, (_, j) => {
          // chỗ bày lúc đầu: hàng ngang (set) hoặc đống / dãy hai hàng (count) quanh `from`
          const slot =
            pp.mode === 'set'
              ? new THREE.Vector3(pp.from[0] + (pp.size ? sizedRow(pp)[j] : (j - (n - 1) / 2) * (pp.prop === 'jug' ? 0.58 : 0.4)), pp.from[1], pp.from[2])
              : pp.prop === 'fish'
                ? new THREE.Vector3(pp.from[0] + Math.cos(j * 2.4) * 0.07 * Math.min(1, j / 3), 0.07 + 0.028 * j, pp.from[2] + Math.sin(j * 2.4) * 0.07 * Math.min(1, j / 3))
                : new THREE.Vector3(pp.from[0] + ((j % Math.ceil(n / 2)) - (Math.ceil(n / 2) - 1) / 2) * 0.27, pp.from[1], pp.from[2] + Math.floor(j / Math.ceil(n / 2)) * 0.26 - 0.13);
          return {si, j, obj: null, slot, held: false, tag: k.label('', '#8A6A12')} as ParamItem;
        });
      });
      /** giữa đống vật chờ của từng thông số (sau khi xếp lại theo mặt bàn) */
      const pileAt = paramSpecs.map(({pp}) => new THREE.Vector3(...pp.from));
      const paramSpots = paramSpecs.map(({pp}) => ({at: new THREE.Vector3(pp.at[0], pp.at[1] + (pp.prop === 'fish' ? 0.45 : 0.15), pp.at[2]), tag: k.label('', '#8A6A12'), pile: k.label('', '#8A6A12')}));
      // cá chờ thả nằm trong cốc nước (không nằm khô trên bàn)
      const fishCups: {si: number; obj: THREE.Object3D | null}[] = paramSpecs.map(({pp}, si) => ({si, obj: null})).filter((c) => paramSpecs[c.si].pp.prop === 'fish');
      const pVal = (si: number) => live.st.p[paramSpecs[si].p.key];
      const pSet = (si: number, value: number) => {
        const {p} = paramSpecs[si];
        const v = Math.min(p.max, Math.max(p.min, value));
        if (v !== live.st.p[p.key]) live.dispatch({type: 'set', key: p.key, value: v});
      };
      /** vật đang ở chỗ dùng: set — vật có đúng giá trị hiện tại; count — j < số vật ứng với giá trị */
      const paramOn = (it: ParamItem) => {
        const {pp} = paramSpecs[it.si];
        return pp.mode === 'set' ? pp.values![it.j] === pVal(it.si) : it.j < countOf(pp, pVal(it.si));
      };
      /** độ dời hiện tại của phần động mà chỗ dùng nằm trên (xe lăn đang chạy, đang bị kéo, còn ở mép bàn) */
      const rideOff = (pp: (typeof paramSpecs)[number]['pp'], out: THREE.Vector3) => {
        const q = pp.ride !== undefined ? byN.get(pp.ride) : undefined;
        return q ? out.copy(q.obj.position).sub(q.base) : out.set(0, 0, 0);
      };
      const rideV = new THREE.Vector3();
      const paramRest = (it: ParamItem): THREE.Vector3 => {
        const {pp} = paramSpecs[it.si];
        const [tx, ty, tz] = pp.mode === 'set' ? pp.at : countSpot(pp, it.j);
        if (pp.prop === 'fish' || pp.prop === 'weed') return new THREE.Vector3(tx, ty, tz); // cá bơi giữa nước, rong cắm xuống cát (không nằm trên mặt nước)
        // khay cân / chồng gia trọng trên xe: độ cao đã biết (không dò mặt bộ dụng cụ: cân là vật rời, xe chạy)
        if (pp.scale || pp.stack) return new THREE.Vector3(tx, ty + (pp.scale ? (it.j % 3) * 0.012 : 0), tz).add(rideOff(pp, rideV));
        return new THREE.Vector3(tx, surfaceAt(tx, ty, tz), tz);
      };
      /** cân điện tử dưới khay của thông số `scale`: vật rời từ bench-props.glb + chữ số trên ô LCD (vẽ canvas) */
      const scales = paramSpecs.map(({pp}) => (pp.scale ? {obj: null as THREE.Object3D | null, ctx: null as CanvasRenderingContext2D | null, tex: null as THREE.CanvasTexture | null, last: ''} : null));
      const buildScales = () => {
        scales.forEach((sc, si) => {
          if (!sc || sc.obj || !propLib) return;
          const sk = partOf(propLib, 'Prop_balance');
          if (!sk) return;
          const {pp} = paramSpecs[si];
          sk.obj.position.set(pp.at[0] - BALANCE.pan[0], 0, pp.at[2] - BALANCE.pan[2]);
          const cv = document.createElement('canvas');
          cv.width = 256;
          cv.height = 90;
          sc.ctx = cv.getContext('2d');
          sc.tex = new THREE.CanvasTexture(cv);
          const L = BALANCE.lcd;
          const plane = new THREE.Mesh(new THREE.PlaneGeometry(L.w * 0.94, L.h * 0.86).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({map: sc.tex, transparent: true}));
          plane.position.set(L.x, L.y + 0.001, L.z);
          sk.obj.add(plane);
          root.add(sk.obj);
          sc.obj = sk.obj;
        });
      };
      /** số trên màn cân: tổng khối lượng các mẩu đang nằm trên khay (khay đã trừ bì) */
      const drawScale = (si: number, grams: number) => {
        const sc = scales[si];
        if (!sc?.ctx || !sc.tex) return;
        const text = `${grams.toFixed(1).replace('.', ',')} g`;
        if (text === sc.last) return;
        sc.last = text;
        const g = sc.ctx;
        g.clearRect(0, 0, 256, 90);
        g.fillStyle = '#1C2418';
        g.font = '700 62px ui-monospace, Consolas, monospace';
        g.textAlign = 'right';
        g.textBaseline = 'middle';
        g.fillText(text, 246, 48);
        sc.tex.needsUpdate = true;
      };
      const buildParamItems = () => {
        if (!propLib || paramItems.every((it) => it.obj)) return;
        for (const it of paramItems) {
          if (it.obj) continue;
          const {pp} = paramSpecs[it.si];
          const sk = pp.prop === 'ice' ? {obj: iceCube(), mats: [] as THREE.MeshStandardMaterial[]} : partOf(propLib, `Prop_${pp.prop}`);
          if (!sk) continue;
          if (pp.prop !== 'ice') glassify(sk.obj, 0.2);
          const v = pp.mode === 'set' ? pp.values![it.j] : 0;
          // mẩu mẫu: cùng một lá gan gà (nâu đỏ như trong cối), không tô mỗi mẩu một màu
          const col = new THREE.Color(pp.tint ? pp.tint(v) : pp.prop === 'sample' ? ['#7A3A2A', '#83402E', '#6E3426'][it.j % 3] : pp.prop === 'fish' ? ['#E8742A', '#E8A03A', '#D9481C', '#F2C14E'][it.j % 4] : tintOf(pp.name(v), it.j));
          for (const m of sk.mats) if (m.name === 'tint') m.color.copy(col);
          // xấp phiếu dày theo số phiếu; dải giấy sắc kí: vạch chì đích dời theo quãng đường dung môi
          if (pp.grow) sk.obj.scale.set(1, Math.max(0.4, v / 50), 1);
          if (pp.size) sk.obj.scale.setScalar(pp.size(v));
          if (pp.prop === 'fish' && it.slot.y > 0) sk.obj.scale.setScalar(0.6);
          sk.obj.position.copy(it.slot);
          root.add(sk.obj);
          it.obj = sk.obj;
        }
        for (const c of fishCups) {
          if (c.obj) continue;
          const sk = partOf(propLib, 'Prop_jug');
          if (!sk) continue;
          glassify(sk.obj, 0.15);
          const f = paramSpecs[c.si].pp.from;
          sk.obj.position.set(f[0], 0, f[2]);
          sk.obj.scale.set(1.2, 1, 1.2);
          root.add(sk.obj);
          c.obj = sk.obj;
        }
      };
      const paramHeldBy = new Map<ParamItem, number>();
      const paramPos = new THREE.Vector3();
      const paramW = new THREE.Vector3();
      const paramAt = (nx: number, ny: number, reach: number): ParamItem | undefined => {
        root.updateMatrixWorld();
        let best: ParamItem | undefined;
        let bd = reach;
        for (const it of paramItems) {
          if (!it.obj) continue;
          const {pp} = paramSpecs[it.si];
          const riding = pp.ride !== undefined && paramOn(it);
          const d = P.distAt(nx, ny, root.localToWorld(paramW.copy(it.obj.position).add(new THREE.Vector3(0, riding ? 0.02 : 0.12, 0))));
          // gia trọng đang nằm trên xe: chỉ cầm khi chụm đúng vào nó (chụm vào thân xe là kéo xe để làm thí nghiệm)
          if (riding && d > 0.05) continue;
          if (d < bd) {
            bd = d;
            best = it;
          }
        }
        return best;
      };
      /** đổi chỗ hai vật cùng loại (count): vật được cầm luôn là vật CUỐI của phần đang dùng / ĐẦU của phần chờ, nên số vật ở chỗ dùng đúng bằng giá trị */
      const swapItems = (a: ParamItem, b: ParamItem) => {
        if (a === b) return;
        [a.obj, b.obj] = [b.obj, a.obj];
        if (!paramOn(a)) [a.slot, b.slot] = [b.slot, a.slot];
      };
      const paramInput = (ptr: (typeof P.ptrs)[number], n: number): boolean => {
        const {x, y} = ptr.ndc;
        const held = paramItems.find((it) => it.held && paramHeldBy.get(it) === n);
        if (held) {
          ptr.hot = true;
          const {pp} = paramSpecs[held.si];
          if (ptr.active && ptr.down) {
            const h = localAt(x, y, pp.at[1]);
            paramPos.set(Math.max(-3.1, Math.min(3.1, h.x)), pp.at[1] + 0.25, Math.max(-1.7, Math.min(2.6, h.z)));
            const {at} = paramSpots[held.si];
            if (pp.mode === 'set') paramPos.lerp(paramRest(held), 0.9 * pullIn(Math.hypot(h.x - at.x, h.z - at.z)));
            return true;
          }
          held.held = false;
          paramHeldBy.delete(held);
          root.updateMatrixWorld();
          const near = P.distAt(x, y, root.localToWorld(paramW.copy(paramSpots[held.si].at))) < Math.max(pp.mode === 'count' ? 0.28 : 0.24, ptr.reach);
          const c = countOf(pp, pVal(held.si));
          if (pp.mode === 'set') {
            if (near) pSet(held.si, pp.values![held.j]);
          } else if (near && held.j >= c) pSet(held.si, countValue(pp, c + 1, -Infinity, Infinity));
          else if (!near && held.j < c) pSet(held.si, countValue(pp, c - 1, -Infinity, Infinity));
          return true;
        }
        if (!ptr.pressed || !ptr.active) return false;
        let it = paramAt(x, y, Math.max(0.14, ptr.reach));
        if (!it) return false;
        const {pp} = paramSpecs[it.si];
        if (pp.after !== undefined && setup[pp.after] && !done[pp.after]) {
          warn(`Phải làm trước: ${low(setup[pp.after].label)}`, root.localToWorld(it.obj!.position.clone().add(new THREE.Vector3(0, 0.5, 0))));
          return false;
        }
        if (pp.mode === 'count') {
          // cầm một vật ở đống thì thành vật đầu tiên chưa dùng; cầm một vật ở chỗ dùng thì thành vật cuối đang dùng
          const c = countOf(pp, pVal(it.si));
          const same = paramItems.filter((q) => q.si === it!.si);
          const canon = it.j < c ? same[c - 1] : same[Math.min(same.length - 1, c)];
          if (canon && canon !== it) {
            const p0 = it.obj!.position.clone();
            swapItems(it, canon);
            canon.obj!.position.copy(p0);
            it = canon;
          }
        }
        it.held = true;
        paramHeldBy.set(it, n);
        paramPos.copy(it.obj!.position);
        return true;
      };
      const frameParam = (dt: number) => {
        buildParamItems();
        buildScales();
        const f = 1 - Math.exp(-dt * 12);
        const tnow = performance.now() / 1000;
        const hovered = new Set(P.ptrs.filter((q) => q.active).map((q) => paramAt(q.ndc.x, q.ndc.y, 0.16)).filter(Boolean));
        root.updateMatrixWorld();
        for (const it of paramItems) {
          if (!it.obj) continue;
          const {pp} = paramSpecs[it.si];
          const on = paramOn(it);
          const goal = it.held ? paramPos : on ? paramRest(it) : it.slot;
          // móc cân chưa treo lên dụng cụ thì các quả cân của nó cũng chưa có
          if (pp.ride !== undefined) it.obj.visible = !on || it.held || byN.get(pp.ride)?.obj.visible !== false;
          if (pp.merged) it.obj.visible = !(on && !it.held && it.obj.position.distanceTo(goal) < 0.08);
          if (on && !it.held && pp.ride !== undefined) {
            // vật nằm trên xe: bám theo xe ngay (xe chạy nhanh), chỉ phần lệch lúc vừa đặt xuống là trôi dần về chỗ
            const lag = (it.obj.userData.lag as THREE.Vector3 | undefined) ?? it.obj.position.clone().sub(goal);
            lag.multiplyScalar(1 - f);
            it.obj.userData.lag = lag;
            it.obj.position.copy(goal).add(lag);
          } else {
            delete it.obj.userData.lag;
            it.obj.position.lerp(goal, it.held ? 1 - Math.exp(-dt * 20) : f);
          }
          if (it.held || hovered.has(it)) rim.want(it.obj);
          // mẩu mẫu trên khay cân: bỏ đĩa nhỏ riêng (mẩu nằm trong khay của cân), thu nhỏ cho vừa khay
          if (pp.scale) {
            const inBoat = on && !it.held;
            it.obj.traverse((o) => {
              const m = (o as THREE.Mesh).material as THREE.Material | undefined;
              if (m && m.name === 'weighboat') m.visible = !inBoat;
            });
            it.obj.scale.setScalar(inBoat ? 0.55 : 1);
          }
          if (pp.prop === 'fish') {
            // cá trong bể bơi lượn chậm, cá trong cốc nằm yên hơn; đầu cá theo hướng bơi
            const sw = on && !it.held ? 1 : 0.25;
            it.obj.position.x += Math.sin(tnow * 0.7 + it.j * 1.9) * 0.0035 * sw;
            it.obj.position.z += Math.cos(tnow * 0.55 + it.j) * 0.002 * sw;
            it.obj.rotation.set(0, it.j * 1.3 + Math.sin(tnow * 0.7 + it.j * 1.9) * 0.8 * sw, 0);
            it.obj.scale.setScalar(on || it.held ? 1 : 0.6);
          } else it.obj.rotation.set(0, 0, 0);
          // nhãn: set — mỗi vật một nhãn (rút gọn, đủ khi trỏ / cầm); count — một nhãn cho đống và một cho chỗ dùng
          if (pp.mode === 'set') {
            const full = it.held || hovered.has(it);
            const label = pp.name(pp.values![it.j]);
            it.tag(on && !full ? null : root.localToWorld(paramW.copy(it.obj.position).add(new THREE.Vector3(0, tall(it.obj) + (full ? 0.3 : 0.16), 0))), undefined, `${on ? '✓ ' : ''}${full ? label : label.replace(/^(Đệm |Xấp |Giấy kẻ vạch )/, '')}`);
          } else it.tag(null);
        }
        paramSpecs.forEach(({p, pp}, si) => {
          const r = paramSpots[si];
          if (pp.ride !== undefined) r.at.set(pp.at[0], pp.at[1] + 0.15, pp.at[2]).add(rideOff(pp, rideV));
          if (pp.scale) drawScale(si, paramItems.filter((it) => it.si === si && paramOn(it) && !it.held).length * (pp.unit ?? 1));
          root.updateMatrixWorld();
          const gone = pp.ride !== undefined && byN.get(pp.ride)?.obj.visible === false;
          r.tag(gone ? null : root.localToWorld(paramW.set(pp.at[0], pp.at[1] + (pp.prop === 'fish' ? 1.0 : 0.75), pp.at[2]).add(rideOff(pp, rideV))), undefined, pp.mode === 'set' ? `${p.label}: ${fmt(pVal(si), 3)}${p.unit ? ` ${p.unit}` : ''}` : pp.name(pVal(si)));
          if (pp.mode === 'count') {
            const left = (pp.n ?? 0) - countOf(pp, pVal(si));
            r.pile(left > 0 ? root.localToWorld(paramW.copy(pileAt[si]).setY(pp.prop === 'fish' ? 0.55 : 0.4)) : null, undefined, `Còn ${left} ${pp.one ?? 'vật'}`);
          } else r.pile(null);
        });
      };
      // ---- KÉO LỰC KẾ trên bảng từ (forceBoard.BENCH_POLAR): chụm vào lực kế đỏ / xanh rồi kéo trên mặt bảng — hướng kéo là phương lực,
      // kéo xa thì lò xo dãn, số chỉ lớn; góc giữa hai lực và hai độ lớn ghi vào thông số F1, F2, a. Lực kế thứ ba tự cân bằng (benchMotion).
      const polar = BENCH_POLAR[e.id];
      const polarHeld: number[] = P.ptrs.map(() => -1);
      const polarPlane = new THREE.Plane();
      const polarQ = new THREE.Vector3();
      const polarW = new THREE.Vector3();
      const polarTag = k.label('', '#D9481C');
      /** chốt ghim ở đầu ngoài lực kế i (thế giới): chỗ chụm để kéo */
      const polarPin = (i: number, out: THREE.Vector3) => {
        const arm = polar!.arms[i];
        const th = (root.userData.fcT as [number, number] | undefined)?.[i] ?? initAngles(live.st.p[polar!.angle])[i];
        const r = polar!.pin + polar!.k * live.st.p[arm.F] - 0.12;
        root.updateMatrixWorld();
        return root.localToWorld(out.set(polar!.centre[0] + Math.cos(th) * r, polar!.centre[1] + Math.sin(th) * r, polar!.centre[2]));
      };
      const polarReady = () => !!polar && !!byN.get(polar.arms[0].n)?.obj.visible;
      const polarAt = (nx: number, ny: number, reach: number): number => {
        if (!polarReady()) return -1;
        let best = -1;
        let bd = reach;
        for (let i = 0; i < 2; i++) {
          const d = P.distAt(nx, ny, polarPin(i, polarW));
          if (d < bd) {
            bd = d;
            best = i;
          }
        }
        return best;
      };
      const polarInput = (ptr: (typeof P.ptrs)[number], n: number): boolean => {
        if (!polar) return false;
        const {x, y} = ptr.ndc;
        if (polarHeld[n] < 0) {
          if (!ptr.pressed || !ptr.active) return false;
          polarHeld[n] = polarAt(x, y, Math.max(0.1, ptr.reach));
          if (polarHeld[n] < 0) return false;
        }
        if (!ptr.active || !ptr.down) {
          polarHeld[n] = -1;
          return true;
        }
        const i = polarHeld[n];
        ptr.hot = true;
        root.updateMatrixWorld();
        polarPlane.setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 0, 1), root.localToWorld(polarW.set(...polar.centre)));
        pokeRay.setFromCamera(pokeV.set(x, y), k.camera);
        const q = pokeRay.ray.intersectPlane(polarPlane, polarQ);
        if (!q) return true;
        root.worldToLocal(q);
        const arm = polar.arms[i];
        const pF = slider(arm.F);
        const pA = slider(polar.angle);
        // tay ở chốt (cách đầu ngoài 0,12): bù lại để lực kế không nhảy khi vừa chụm
        const dx = q.x - polar.centre[0];
        const dy = q.y - polar.centre[1];
        const rr = Math.hypot(dx, dy) || 1;
        const hit = armFromPointer(polar, polar.centre[0] + (dx / rr) * (rr + 0.12), polar.centre[1] + (dy / rr) * (rr + 0.12), pF.min, pF.max, pF.step);
        const t = [...((root.userData.fcT as [number, number] | undefined) ?? initAngles(live.st.p[polar.angle]))] as [number, number];
        t[i] = hit.theta;
        const a = angleParam(t[0], t[1], pA.min, pA.max, pA.step);
        // góc bị làm tròn / kẹp (0–150°): lực kế đang kéo giữ đúng hướng tay, lực kế kia KHÔNG quay theo — chỉ lực kế đang kéo dừng ở mốc gần nhất
        const fixed = fitAngles([t[0], t[1]], a, (1 - i) as 0 | 1);
        root.userData.fcT = fixed;
        if (hit.F !== live.st.p[arm.F]) live.dispatch({type: 'set', key: arm.F, value: hit.F});
        if (a !== live.st.p[polar.angle]) live.dispatch({type: 'set', key: polar.angle, value: a});
        return true;
      };
      const framePolar = () => {
        if (!polar || !polarReady()) return polarTag(null);
        const busy = polarHeld.findIndex((h) => h >= 0);
        const hov = busy >= 0 ? polarHeld[busy] : P.ptrs.map((q) => (q.active ? polarAt(q.ndc.x, q.ndc.y, 0.12) : -1)).find((h) => h >= 0) ?? -1;
        if (hov < 0) return polarTag(null);
        const arm = polar.arms[hov];
        polarTag(polarPin(hov, polarW).add(new THREE.Vector3(0, 0.3, 0)), undefined, `${arm.what[0].toUpperCase()}${arm.what.slice(1)}: ${fmt(live.st.p[arm.F], 1)} N · góc giữa hai lực ${fmt(live.st.p[polar.angle], 0)}°`);
      };
      // chọn mức trên một MÁY (tần số loa…): công tắc xoay chia nấc cùng hàng với các núm, không phải tấm thẻ
      const buttons = pads(
        k,
        P,
        choices
          .filter((c) => SELECTOR[e.id]?.includes(c.key))
          .map((c, j) => ({
            at: dialAt(timed.length + railed.length + j),
            color: '#26221E',
            r: 0.24,
            text: () => `${c.label}: ${c.options.find((o) => o[0] === live.st.s[c.key])?.[1] ?? ''}`,
            press: () => cycle(c),
            notch: () => [c.options.findIndex((o) => o[0] === live.st.s[c.key]), c.options.length] as [number, number],
          })),
      );
      // bộ phận chỉ có sau khi mô hình tải xong nên danh sách lấy theo từng khung hình
      const unitText = (key: string) => `${fmt(live.st.p[key], 3)}${slider(key).unit ? ` ${slider(key).unit}` : ''}`;
      // thông số thời gian: ĐỒNG HỒ HẸN GIỜ nằm trên bàn (Blender), chụm rồi kéo ngang để quay kim (một vòng 300° = cả thang)
      const timers = timed.map((p, j) => {
        const [x] = dialAt(j);
        const body = solid(k.scene, new THREE.CylinderGeometry(0.3, 0.32, 0.08, 36), '#C9CED6', {x, y: 0.04, z: 2.3, metal: 0.6});
        const hand = solid(k.scene, new THREE.BoxGeometry(0.03, 0.02, 0.24).translate(0, 0, -0.12), '#C4261A', {x, y: 0.1, z: 2.3});
        const m: BenchMove = {n: 0, param: p.key, axis: 'rz', a: 0, b: 0, what: 'đồng hồ hẹn giờ'};
        return {p, body, hand, tag: k.label(p.label), grab: {obj: body, m, read: () => unit(p.key), write: (t: number) => setParam(p.key, t), text: () => unitText(p.key)}};
      });
      if (timers.length)
        void loadModel('/models/lab-parts.glb')
          .then((lib) =>
            timers.forEach((t) => {
              dress(t.body, partOf(lib, 'TimerBody'));
              dress(t.hand, partOf(lib, 'TimerHand'));
            }),
          )
          .catch(() => undefined);
      // thông số số học còn lại: NÚM XOAY chia độ (Blender `KnobDial` + `KnobCap`), chụm rồi kéo ngang để vặn (sang phải = tăng), cùng hàng với đồng hồ hẹn giờ
      const SWEEP = 1.5 * Math.PI;
      const dials = railed.map((p, j) => {
        const [x] = dialAt(timed.length + j);
        const base = solid(k.scene, new THREE.CylinderGeometry(0.27, 0.3, 0.08, 28), '#A8ADB3', {x, y: 0.04, z: 2.3});
        const cap = solid(k.scene, new THREE.CylinderGeometry(0.2, 0.22, 0.2, 28), '#E3B341', {x, y: 0.18, z: 2.3, metal: 0.4});
        solid(cap, new THREE.BoxGeometry(0.05, 0.05, 0.17), '#1D1B16', {y: 0.12, z: -0.09});
        const m: BenchMove = {n: 0, param: p.key, axis: 'rz', a: 0, b: 0, what: 'núm vặn'};
        return {p, x, base, cap, tag: k.label(p.label), grab: {obj: cap, m, read: () => unit(p.key), write: (t: number) => setParam(p.key, t), text: () => unitText(p.key)}};
      });
      if (dials.length)
        void loadModel('/models/lab-parts.glb')
          .then((lib) =>
            dials.forEach((d) => {
              d.base.visible = false;
              const dial = partOf(lib, 'KnobDial');
              if (dial) k.scene.add(dial.obj.translateX(d.x).translateZ(2.3));
              dress(d.cap, partOf(lib, 'KnobCap'));
            }),
          )
          .catch(() => undefined);
      const timerGrabs = partGrabs(k, P, () => [...timers, ...dials].map((t) => t.grab), () => 1, rim);
      const timerAt = new THREE.Vector3();
      const grabs = partGrabs(
        k,
        P,
        // phần động còn nằm chờ ở mép bàn (việc chuẩn bị chưa làm) là vật để đặt vào chỗ, chưa phải núm chỉnh thông số
        () => movers.filter((mv) => mv.m.what && grabOf(e.id, mv.m.param)?.n === mv.m.n && !setup.some((st, i) => !done[i] && st.act?.part === mv.m.n)).map((mv) => ({obj: mv.obj, m: mv.m, read: () => unit(mv.m.param), write: (t: number) => setParam(mv.m.param, t), text: () => unitText(mv.m.param)})),
        () => root.scale.x,
        rim,
      );
      // LÀM thí nghiệm: chạm (chụm / nhấn) vào chính dụng cụ = thực hiện thao tác của bài (thả xe, thả bi, gõ âm thoa…): thí nghiệm chạy lại từ đầu
      // và một dòng số đo được ghi. Dụng cụ để chạm: các vật chuyển động của bài (xe, bi, con lắc…), bài không có thì là cả bộ dụng cụ.
      const pokeRay = new THREE.Raycaster();
      const pokeV = new THREE.Vector2();
      let pokes = 0;
      const targets = (): THREE.Object3D[] => {
        const free = [...byN.values()].filter((q) => q.free).map((q) => q.obj);
        return free.length ? free : setObj ? [setObj] : [];
      };
      // `reach` > 0 (bàn tay): trúng nếu tia ở tâm HOẶC một trong 8 tia quanh đó trong tầm với chạm vật, vì ngón chụm trên webcam khó trúng đúng vật nhỏ (bi, quả lắc)
      const ringAt = Array.from({length: 8}, (_, i) => [Math.cos((i * Math.PI) / 4), Math.sin((i * Math.PI) / 4)]);
      const onMover = (nx: number, ny: number, reach = 0) => {
        const objs = targets();
        const hitAt = (x: number, y: number) => {
          pokeRay.setFromCamera(pokeV.set(x, y), k.camera);
          return objs.some((o) => pokeRay.intersectObject(o, true).length > 0);
        };
        return hitAt(nx, ny) || (reach > 0 && ringAt.some(([c, s]) => hitAt(nx + (c * reach * 0.8) / k.camera.aspect, ny + s * reach * 0.8)));
      };
      const doTag = k.label('', '#1F7A4D');
      // KÉO–THẢ vật chuyển động (BENCH_PULL): chụm vào vật, kéo lệch theo hướng của bài, thả ra thì thí nghiệm chạy
      const pull = BENCH_PULL[e.id];
      let pullHeld = -1;
      let pullD = 0;
      let pullFrom = 0;
      const pullStart = new THREE.Vector3();
      const pullPt = new THREE.Vector3();
      const pullPlane = new THREE.Plane();
      const pullDir = pull ? new THREE.Vector3(...pull.dir) : new THREE.Vector3();
      const pullObj = () => (pull ? byN.get(pull.n)?.obj : undefined);
      /** điểm của tia nhìn trên mặt phẳng đi qua `at`: nằm ngang khi kéo ngang, đứng (hướng về máy quay) khi kéo lên xuống */
      const pullOn = (nx: number, ny: number, at: THREE.Vector3, out: THREE.Vector3) => {
        pokeRay.setFromCamera(pokeV.set(nx, ny), k.camera);
        pullPlane.setFromNormalAndCoplanarPoint(Math.abs(pullDir.y) > 0.5 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0), at);
        return pokeRay.ray.intersectPlane(pullPlane, out) ?? out.copy(at);
      };
      const pullNear = (nx: number, ny: number, reach: number) => {
        const o = pullObj();
        if (!o || setupDone() === false) return false;
        pokeRay.setFromCamera(pokeV.set(nx, ny), k.camera);
        if (pokeRay.intersectObject(o, true).length) return true;
        return P.distAt(nx, ny, doBox.setFromObject(o).getCenter(pullPt)) < reach;
      };
      // THAO TÁC LÀM THÍ NGHIỆM cho bài không có vật để kéo, bằng đồ vật thật: bài điện ĐÓNG KHÓA DAO (lưỡi đồng quay từ mở sang đóng; thả ra bật mở);
      // bài bấm giờ BẤM NÚM ĐỒNG HỒ BẤM GIÂY có sẵn trong bộ dụng cụ; bài đọc / đếm / quan sát cầm BÚT VIẾT dọc dòng kẻ của sổ thí nghiệm (ghi kết quả).
      const knife = BENCH_KNIFE.has(e.id);
      const watchAt = knife ? undefined : BENCH_WATCH[e.id];
      const note = !knife && !watchAt;
      const levOn = e.columns.length > 0 && !pull;
      const lev = new THREE.Group();
      const levBase = new THREE.MeshStandardMaterial({color: knife ? '#1A1A1C' : '#2C2F33', roughness: 0.5});
      const levMetal = new THREE.MeshStandardMaterial({color: '#C98A4A', metalness: 0.8, roughness: 0.3});
      const levHandle = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 12), new THREE.MeshStandardMaterial({color: '#A8281C', roughness: 0.4}));
      const blade = new THREE.Group();
      if (knife) {
        const base = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.06, 0.3), levBase);
        base.position.set(0.3, 0.03, 0);
        lev.add(base);
        for (const px of [0, 0.62]) {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.12, 14), levMetal);
          post.position.set(px, 0.12, 0);
          lev.add(post);
        }
        const bl = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.025, 0.06), levMetal);
        bl.position.set(0.31, 0, 0);
        blade.add(bl);
        // tay cầm cách điện bằng bakelite đen như khóa dao thật
        (levHandle.material as THREE.MeshStandardMaterial).color.set('#26221E');
        levHandle.scale.set(1, 0.8, 0.8);
        levHandle.position.set(0.66, 0, 0);
        blade.add(levHandle);
        blade.position.set(0, 0.18, 0);
        lev.add(blade);
      } else if (watchAt) {
        // đồng hồ đã có trong bộ dụng cụ: núm bấm lún xuống khi nhấn
        levHandle.scale.setScalar(0.38);
        levHandle.position.set(0, 0.04, -0.2);
        lev.add(levHandle);
      } else {
        // sổ thí nghiệm mở trên bàn: bìa, hai trang giấy kẻ dòng, gáy lò xo; bút bi đứng trên đầu dòng
        const cover = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.02, 0.66), new THREE.MeshStandardMaterial({color: '#1F3A6B', roughness: 0.7}));
        cover.position.set(0.55, 0.01, 0);
        const paper = new THREE.MeshStandardMaterial({color: '#F6F3EA', roughness: 0.95});
        const rule = new THREE.MeshBasicMaterial({color: '#9DB4D6'});
        for (const sx of [-1, 1]) {
          const pg = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.012, 0.6), paper);
          pg.position.set(0.55 + sx * 0.315, 0.026, 0);
          lev.add(pg);
          for (let r = -2; r <= 2; r++) {
            const ln = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.001, 0.005), rule);
            ln.position.set(0.55 + sx * 0.315, 0.0325, r * 0.1 + 0.02);
            lev.add(ln);
          }
        }
        for (let i = 0; i < 12; i++) {
          const ring = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.004, 6, 12), levMetal);
          ring.position.set(0.55, 0.03, -0.27 + i * 0.049);
          ring.rotation.y = Math.PI / 2;
          lev.add(ring);
        }
        lev.add(cover);
        // bút: ngòi chạm giấy ngay dưới chỗ cầm, thân nghiêng về sau như tay đang cầm viết
        (levHandle.material as THREE.MeshStandardMaterial).visible = false;
        const pen = new THREE.Group();
        const nib = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.05, 12).rotateX(Math.PI), new THREE.MeshStandardMaterial({color: '#C9CED6', metalness: 0.9, roughness: 0.3}));
        nib.position.y = 0.025;
        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.34, 14), new THREE.MeshStandardMaterial({color: '#E9ECEF', roughness: 0.35}));
        body.position.y = 0.22;
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.1, 14), new THREE.MeshStandardMaterial({color: '#1F4FA8', roughness: 0.4}));
        cap.position.y = 0.36;
        const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.022, 0.1, 14), new THREE.MeshStandardMaterial({color: '#24262B', roughness: 0.8}));
        grip.position.y = 0.12;
        pen.add(nib, body, cap, grip);
        pen.rotation.set(-0.35, 0, -0.45);
        pen.position.y = -0.105;
        levHandle.add(pen);
        levHandle.position.set(0.32, 0.14, 0);
        lev.add(levHandle);
      }
      // nét chữ viết tay: một đường lượn chạy dọc dòng kẻ, hiện dần theo ngòi bút; mỗi lần ghi xong lưu thành một dòng trong sổ
      const INK_N = 120;
      const inkGeo = new THREE.BufferGeometry().setFromPoints(
        Array.from({length: INK_N}, (_, i) => {
          const u = i / (INK_N - 1);
          const x = 0.32 + u * 0.98;
          return new THREE.Vector3(x - 0.012 * Math.sin(u * 95), 0.034, 0.005 + 0.022 * Math.abs(Math.sin(u * 47)) * (0.6 + 0.4 * Math.sin(u * 7)));
        }),
      );
      const inkMat = new THREE.LineBasicMaterial({color: '#1B3A8C'});
      const ink = new THREE.Line(inkGeo, inkMat);
      ink.geometry.setDrawRange(0, 0);
      if (note) lev.add(ink);
      let inkRows = 0;
      let doCount = 0;
      // máy dò (chỉ bản dev): vị trí chỗ cầm, điểm cuối hành trình và số lần đã làm thí nghiệm bằng thiết bị này
      if (process.env.NODE_ENV !== 'production' && typeof window !== 'undefined')
        Object.assign((window as unknown as {__bench: object}).__bench, {lev: () => ({on: lev.visible, kind: knife ? 'knife' : watchAt ? 'watch' : 'note', grip: levHandle.getWorldPosition(new THREE.Vector3()), end: lev.localToWorld(knife ? new THREE.Vector3(0.66, 0.18, 0) : new THREE.Vector3(1.3, 0.14, 0)), done: doCount})});
      lev.visible = false;
      root.add(lev);
      const levTag = k.label('', '#D9481C');
      let levT = 0;
      let levHeld = -1;
      let levLock = false;
      let levPlaced = false;
      const levPos = new THREE.Vector3();
      const levW = new THREE.Vector3();
      const levPlane = new THREE.Plane();
      const levQ = new THREE.Vector3();
      const KNIFE_OPEN = 1.15;
      /** đặt khóa ở mép phía người nhìn của bộ dụng cụ, lệch sang trái để không đè nút chọn */
      /**
       * đặt khóa dao / sổ ghi vào CHỖ TRỐNG trên bàn: dò lưới vị trí quanh bộ dụng cụ, loại chỗ chồng lên vật của việc chuẩn bị, vòng đích, khay và vật chọn,
       * phần động, núm và đồng hồ hẹn giờ; trong các chỗ trống lấy chỗ gần mép trước bộ dụng cụ nhất. Chờ mọi vật đã bày xong mới đặt.
       */
      const levPlace = () => {
        if (levPlaced || !setObj || !propLib || (setup.length > 0 && !prearmed)) return;
        levPlaced = true;
        if (watchAt) return void lev.position.copy(levPos.set(watchAt[0], 0, watchAt[1]));
        root.updateMatrixWorld(true);
        const bb = new THREE.Box3().setFromObject(setObj);
        const a = root.worldToLocal(bb.min.clone());
        const b = root.worldToLocal(bb.max.clone());
        type Rect = [number, number, number, number];
        const obs: Rect[] = [];
        const circ = (x: number, z: number, r: number) => obs.push([x - r, z - r, x + r, z + r]);
        setup.forEach((st, i) => {
          circ(spot[i][0], spot[i][2], 0.35);
          circ(st.at[0], st.at[2], 0.3);
        });
        pickItems.forEach((it) => circ(it.slot.x, it.slot.z, 0.3));
        // dây nối đang nằm trên bàn (từ cực tới phích ở mép bàn) và đường dây sau khi nối: khóa / sổ không đặt đè lên dây
        for (const w of wires) for (const q of w.pts) circ(q[0], q[2], 0.1);
        setup.forEach((st) => {
          const s0 = st.act?.kind === 'connect' ? st.act.src : undefined;
          if (s0) for (let t = 0; t <= 1; t += 0.1) circ(s0[0] + (st.at[0] - s0[0]) * t, s0[2] + (st.at[2] - s0[2]) * t, st.act?.prop === 'nozzle' ? 0.3 : 0.1);
        });
        paramItems.forEach((it) => circ(it.slot.x, it.slot.z, 0.28));
        paramSpecs.forEach(({pp}) => circ(pp.at[0], pp.at[2], 0.3));
        if (pickItems.length) obs.push([trayX[0], trayZ - 0.25, trayX[1], trayZ + 0.25]);
        choices.forEach((c, i) => {
          const t = targetOf(c, i);
          circ(t[0], t[2], 0.28);
        });
        for (const q of byN.values()) {
          const qb = new THREE.Box3().setFromObject(q.obj);
          if (qb.isEmpty()) continue;
          // chừa cả chỗ vật đang bày ở mép bàn lẫn chỗ nó nằm sau khi dùng
          const po = partOffs.get(q.obj)?.clone().multiplyScalar(root.scale.x);
          for (const d of po ? [new THREE.Vector3(), offApplied ? po.negate() : po] : [new THREE.Vector3()]) {
            const u = root.worldToLocal(qb.min.clone().add(d));
            const v = root.worldToLocal(qb.max.clone().add(d));
            obs.push([Math.min(u.x, v.x), Math.min(u.z, v.z), Math.max(u.x, v.x), Math.max(u.z, v.z)]);
          }
        }
        // vòng kính phóng to đứng trên bàn: sổ đặt ngay sau nó thì bị che
        for (const o of root.children) if (o.userData.lens) circ(o.position.x, o.position.z - 0.9, 0.8);
        for (const w of [...timers.map((t) => t.body.position.clone()), ...dials.map((d) => new THREE.Vector3(d.x, 0, 2.3))]) {
          const l = root.worldToLocal(w);
          circ(l.x, l.z, 0.45 / root.scale.x);
        }
        const [fx0, fx1, fz] = knife ? [-0.12, 0.8, 0.22] : [-0.15, 1.25, 0.38];
        const px = Math.max(-2.6, Math.min(1.6, (a.x + b.x) / 2 - 0.6));
        const pz = Math.min(1.9, b.z + 0.55);
        let best: [number, number] = [px, pz];
        let bs = Infinity;
        const w0 = new THREE.Vector3();
        const w1 = new THREE.Vector3();
        for (let x = -3.2; x <= 2.61; x += 0.2)
          for (let z = -1.8; z <= 2.61; z += 0.2) {
            const R: Rect = [x + fx0, z - fz, x + fx1, z + fz];
            root.localToWorld(w0.set(R[0], 0, R[1]));
            root.localToWorld(w1.set(R[2], 0, R[3]));
            if (w0.x < -4.3 || w1.x > 3.7 || w0.z < -2.5 || w1.z > 2.75) continue; // trong mặt bàn
            let hit = 0;
            // chỗ dụng cụ đứng yên THẬT SỰ chiếm: sổ / khóa có thể nằm giữa bộ dụng cụ nhưng không đè lên hay chui dưới vật nào
            for (let cx = R[0] - 0.05; cx <= R[2] + 0.14; cx += 0.08) for (let cz = R[1] - 0.05; cz <= R[3] + 0.12; cz += 0.08) if (taken(cx, cz)) hit += 0.1;
            if (hit) hit += 0.6;
            // dụng cụ cao đứng ngay phía trước thì che mất trang giấy
            let hid = 0;
            for (let cx = R[0]; cx <= R[2]; cx += 0.16) for (let cz = R[3]; cz <= R[3] + 0.7; cz += 0.12) if (taken(cx, cz)) hid += 0.03;
            hit += Math.min(0.9, hid);
            for (const o of obs) if (R[0] < o[2] && R[2] > o[0] && R[1] < o[3] && R[3] > o[1]) hit++;
            const score = hit * 100 + Math.hypot(x - px, z - pz);
            if (score < bs) {
              bs = score;
              best = [x, z];
            }
          }
        lev.position.copy(levPos.set(best[0], 0, best[1]));
        // hộp đế khóa dao / sổ trong hệ bộ dụng cụ: dây nối vòng quanh / vắt qua, không xuyên
        lev.updateMatrixWorld(true);
        const lb = new THREE.Box3().setFromObject(lev);
        if (!lb.isEmpty()) {
          const u = root.worldToLocal(lb.min.clone());
          const v = root.worldToLocal(lb.max.clone());
          levBox = [Math.min(u.x, v.x), Math.min(u.y, v.y), Math.min(u.z, v.z), Math.max(u.x, v.x), Math.min(Math.max(u.y, v.y), 0.25), Math.max(u.z, v.z)];
          levBoxKey = levBox.map((q) => q.toFixed(2)).join();
          // khóa dao nằm TRONG mạch: hai dây cố định từ hai cực của khóa tới mạch
          const loop = knife ? BENCH_LOOP[e.id] : undefined;
          if (loop)
            for (const [from, x] of [[loop.a, -0.16], [loop.b, 0.76]] as const) {
              const pts = routeWire(from, [best[0] + x, 0.05, best[1]], wireGrid, {r: 0.014, extra: [levBox], bounds: WIRE_BOUNDS});
              const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q))), 56, 0.014, 8, false), cableMat({color: loop.color}));
              m.castShadow = true;
              root.add(m);
            }
        }
      };
      const levHandleWorld = (out: THREE.Vector3) => levHandle.getWorldPosition(out);
      const levNear = (nx: number, ny: number, reach: number) => {
        if (!levOn || !levPlaced) return false;
        root.updateMatrixWorld();
        return P.distAt(nx, ny, levHandleWorld(levW)) < reach;
      };
      /** tiến độ 0..1 theo vị trí con trỏ: khóa dao = góc lưỡi, bút = vị trí ngòi dọc dòng kẻ; đồng hồ: nhấn núm là đủ */
      const levFrom = (nx: number, ny: number) => {
        if (watchAt) return 1;
        pokeRay.setFromCamera(pokeV.set(nx, ny), k.camera);
        root.updateMatrixWorld();
        const o = lev.localToWorld(levW.set(0, knife ? 0.18 : 0.14, 0));
        levPlane.setFromNormalAndCoplanarPoint(knife ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0), o);
        const q = pokeRay.ray.intersectPlane(levPlane, levQ);
        if (!q) return levT;
        lev.worldToLocal(q);
        if (knife) return 1 - Math.max(0, Math.min(KNIFE_OPEN, Math.atan2(q.y - 0.18, q.x))) / KNIFE_OPEN;
        return Math.max(0, Math.min(1, (q.x - 0.32) / 0.98));
      };
      const HOLD = 1.0;
      const holdT: number[] = P.ptrs.map(() => 0);
      const holdLock: boolean[] = P.ptrs.map(() => false);
      const doBox = new THREE.Box3();
      P.grabWhen((nx, ny) => sliders.grab(nx, ny) || buttons.grab(nx, ny) || grabs.grab(nx, ny) || timerGrabs.grab(nx, ny) || actNear(nx, ny, 0.12) || !!pickAt(nx, ny, 0.12) || !!paramAt(nx, ny, 0.12) || pickRingAt(nx, ny, 0.1) >= 0 || levNear(nx, ny, 0.1) || polarAt(nx, ny, 0.12) >= 0 || (setupDone() && (pull ? pullNear(nx, ny, 0.09) : levOn ? false : onMover(nx, ny))));

      // chuyển động của bài: dụng cụ chạy theo quy luật vật lí của bài (benchMotion.ts)
      const fx = (BENCH_FX[e.id] ?? BIO_FX[e.id])?.({
        e,
        root,
        // phần còn chờ học sinh đặt vào chỗ (bước chuẩn bị chưa làm) đứng yên ở mép bàn: không cho hiệu ứng làm nó chạy / trượt khi đang cần cầm
        part: (n) => (setup.some((st, i) => !done[i] && st.act?.part === n) ? undefined : byN.get(n)?.obj),
        set: () => setObj,
        choice: (key) => live.st.s[key],
        choiceNum: (key, dflt = 1) => {
          const label = e.choices?.find((c) => c.key === key)?.options.find((o) => o[0] === live.st.s[key])?.[1] ?? '';
          const m = /-?\d+(?:[.,]\d+)?/.exec(label);
          return m ? parseFloat(m[0].replace(',', '.')) : dflt;
        },
      });
      let elapsed = 0;
      let last = performance.now();
      return () => {
        const now = performance.now();
        const dt = Math.min((now - last) / 1000, 0.05);
        last = now;
        elapsed += dt;
        P.step(1 - Math.exp(-dt * 28));
        if (!setLoaded) return k.caption(`${e.lesson}\nĐang bày dụng cụ lên bàn…`);
        sliders.step(Object.fromEntries(e.sliders.map((p) => [p.key, unit(p.key)])));
        buttons.step(dt);
        grabs.step();
        timerGrabs.step();
        for (const t of timers) {
          t.hand.rotation.y = -unit(t.p.key) * 5.24;
          t.tag(timerAt.set(t.body.position.x, 0.1, 2.98), undefined, `${t.p.label}: ${unitText(t.p.key)}`);
        }
        for (const d of dials) {
          d.cap.rotation.y = -(-SWEEP / 2 + unit(d.p.key) * SWEEP);
          d.tag(timerAt.set(d.x, 0.1, 2.98), undefined, `${d.p.label}: ${unitText(d.p.key)}`);
        }
        // mỗi khung hình đặt lại phần động về trạng thái theo thanh trượt, rồi hiệu ứng chuyển động ghi đè lên đó
        for (const {obj, base, m} of movers) {
          const x = m.a + (m.b - m.a) * unit(m.param);
          obj.position.copy(base);
          obj.rotation.set(0, 0, 0);
          if (m.axis === 's') obj.scale.setScalar(x);
          else if (m.axis === 'sy') obj.scale.set(1, x, 1);
          else if (m.axis === 'rz') obj.rotation.z = x;
          else obj.position[m.axis] = base[m.axis] + x;
        }
        for (const q of setupParts) q.obj.position.copy(q.base);
        for (const q of byN.values()) {
          if (!q.free) continue;
          q.obj.position.copy(q.base);
          q.obj.rotation.set(0, 0, 0);
          q.obj.scale.set(1, 1, 1);
        }
        offApplied = false;
        P.ptrs.forEach((ptr) => {
          const {x, y} = ptr.ndc;
          const r = Math.max(0.09, ptr.reach); // cùng tầm với của con trỏ: chụm gần núm / nút thì vặn núm, không làm thí nghiệm
          // chụm vào vật của việc chuẩn bị khác: chuyển sang làm việc đó (thứ tự tùy học sinh), trừ khi về vật lí chưa làm được
          if (!setupDone() && ptr.pressed && ptr.active && A.held < 0) {
            const j = pendingAt(x, y, Math.max(0.14, ptr.reach));
            if (j >= 0 && j !== stage) {
              if (!ready(j)) {
                warn(`Chưa làm được "${setup[j].label}": phải ${low(setup[after[j]].label)} trước`, gripOf(j) ?? worldPt(new THREE.Vector3(...setup[j].at)));
                return;
              }
              focus(j);
            }
          }
          if (!setupDone() && setup[stage]?.act && actInput(ptr, P.ptrs.indexOf(ptr), dt)) return;
          if (polar && polarInput(ptr, P.ptrs.indexOf(ptr))) return;
          if (pickItems.length && pickInput(ptr, P.ptrs.indexOf(ptr))) return;
          if (paramItems.length && paramInput(ptr, P.ptrs.indexOf(ptr))) return;
          // thiếu mô hình vật chọn: chạm chỗ dùng để đổi phương án kế tiếp (dự phòng)
          const rk = ptr.pressed && ptr.active ? pickRingAt(x, y, Math.max(0.1, ptr.reach)) : -1;
          if (rk >= 0) {
            cycle(choices[rk]);
            return;
          }
          const n2 = P.ptrs.indexOf(ptr);
          if (levOn && (setupDone() || levHeld === n2 || (ptr.pressed && levNear(x, y, Math.max(0.12, ptr.reach))))) {
            if (levHeld < 0 && ptr.pressed && ptr.active && !grabs.grab(x, y, r) && !timerGrabs.grab(x, y, r) && !sliders.grab(x, y) && !buttons.grab(x, y, r) && levNear(x, y, Math.max(0.12, ptr.reach))) levHeld = n2;
            if (levHeld === n2) {
              ptr.hot = true;
              if (ptr.active && ptr.down) {
                levT = levFrom(x, y);
                if (levT >= 0.95 && !levLock && !setupDone()) {
                  // đo khi chưa chuẩn bị xong: như ngoài đời, không ra số đo; nhắc việc còn thiếu
                  levLock = true;
                  warn(`Chưa đo được: còn phải ${setup.filter((_, i) => !done[i]).map((st) => low(st.label)).join('; ')}`, levHandleWorld(new THREE.Vector3()));
                } else if (levT >= 0.95 && !levLock) {
                  levLock = true;
                  doCount++;
                  measure();
                  if (note && inkRows < 4) {
                    const kept = new THREE.Line(inkGeo, inkMat);
                    kept.position.z = -0.1 * ++inkRows;
                    lev.add(kept);
                  }
                }
              } else levHeld = -1;
            }
            holdT[n2] = 0;
            return;
          }
          if (pull && setupDone()) {
            const o = pullObj();
            if (o && pullHeld < 0 && ptr.pressed && ptr.active && !grabs.grab(x, y, r) && !timerGrabs.grab(x, y, r) && !sliders.grab(x, y) && !buttons.grab(x, y, r) && pullNear(x, y, Math.max(0.1, ptr.reach))) {
              pullHeld = n2;
              pullFrom = 0;
              root.updateMatrixWorld();
              const w0 = o.getWorldPosition(new THREE.Vector3());
              pullOn(x, y, w0, pullStart);
            }
            if (pullHeld === n2 && o) {
              ptr.hot = true;
              if (ptr.active && ptr.down) {
                const w0 = o.getWorldPosition(new THREE.Vector3());
                pullOn(x, y, w0, pullPt);
                const dl = pullPt.sub(pullStart).divideScalar(root.scale.x);
                pullD = Math.max(0, Math.min(pull.max, dl.dot(pullDir)));
              } else {
                pullHeld = -1;
                if (pullD >= 0.2) {
                  // thông số do quãng kéo quyết định (thả bi từ vạch cao hơn trên máng → v₀ lớn hơn; kéo nam châm xa → đưa vào nhanh hơn)
                  if (pull.param) {
                    const tv = pullParam(pull, pullD);
                    setParam(pull.param, tv);
                    // setParam đã đổi thông số trong reducer: dòng đo dưới đây ghi đúng giá trị mới
                  }
                  if (e.columns.length) measure();
                  else pokes++;
                }
                pullFrom = pullD;
                pullD = 0;
              }
            }
            holdT[n2] = 0;
            return;
          }
          const free = ptr.active && ptr.down && setupDone() && !grabs.grab(x, y, r) && !timerGrabs.grab(x, y, r) && !sliders.grab(x, y) && !buttons.grab(x, y, r) && onMover(x, y, ptr.hand ? ptr.reach : 0);
          if (!free) {
            holdT[n2] = 0;
            holdLock[n2] = false;
            return;
          }
          // làm thí nghiệm = GIỮ chụm trên dụng cụ ~1 s (vòng tiến độ), không phải bấm một lần: tay không bấm nhầm khi lướt qua
          ptr.hot = true;
          if (holdLock[n2]) return;
          holdT[n2] += dt;
                    if (holdT[n2] >= HOLD) {
            holdLock[n2] = true;
            holdT[n2] = 0;
            if (e.columns.length) measure();
            else pokes++;
          }
        });
        // dòng mới có thể đến từ dụng cụ, từ nút Đo trên bảng hay từ thao tác mẫu
        if (live.st.rows.length !== rowsSeen) {
          rowsSeen = live.st.rows.length;
          rowSig = sigOf();
        }
        fx?.(dt, {p: live.st.p, s: live.st.s, rows: live.st.rows.length + pokes * 1000, idle: !!pull && live.st.rows.length + pokes === 0, row: live.st.rows.length && rowSig === sigOf() ? live.st.rows[live.st.rows.length - 1] : undefined, on: knife ? setupDone() && levT >= 0.9 : undefined, ready: setupDone(), steps: done, pull: pull ? (pullHeld >= 0 ? pullD : pullFrom) : 0}, elapsed);
        // vật đang được kéo: dịch theo tay; thả ra thì bật về nhanh (hiệu ứng của bài chạy từ đầu)
        if (pull) {
          const o = pullObj();
          if (pullHeld < 0 && pullFrom > 0) pullFrom = Math.max(0, pullFrom - dt * 3.5);
          const d = pullHeld >= 0 ? pullD : pullFrom;
          if (o && d > 0) o.position.addScaledVector(pullDir, d);
        }
        // cần gạt / khóa dao: chỉ hiện khi đã chuẩn bị xong; thả ra thì bật về vị trí mở
        if (levOn) {
          levPlace();
          lev.visible = levPlaced;
          if (levHeld < 0) {
            levT = Math.max(0, levT - dt * 2.2);
            if (levT < 0.3) levLock = false;
          }
          if (knife) blade.rotation.z = (1 - levT) * KNIFE_OPEN;
          else if (watchAt) levHandle.position.y = levHeld >= 0 ? 0.02 : 0.04;
          else {
            levHandle.position.x = 0.32 + levT * 0.98;
            // đang viết: nét hiện tới ngòi; ghi xong thì dòng vừa viết lùi lên trên (dòng mới ở dưới), tối đa 4 dòng
            ink.geometry.setDrawRange(0, levHeld >= 0 || levLock ? Math.ceil(levT * INK_N) : 0);
          }
          if (lev.visible) {
            root.updateMatrixWorld();
            const lh = levHeld >= 0 || P.ptrs.some((q) => q.active && levNear(q.ndc.x, q.ndc.y, 0.12));
            if (lh) rim.want(levHandle);
            levTag(lh && warnT <= 0 ? lev.localToWorld(levW.set(watchAt ? 0 : 0.45, 0.55, 0)) : null, undefined, watchAt ? 'Núm đồng hồ bấm giây' : knife ? 'Tay cầm khóa dao' : 'Bút ghi sổ thí nghiệm');
          } else levTag(null);
        }
        frameAct(dt, elapsed);
        // nhãn vàng trên dụng cụ có lựa chọn: ghi lựa chọn hiện tại
        framePick(dt);
        frameParam(dt);
        framePolar();
        warnT = Math.max(0, warnT - dt);
        warnTag(warnT > 0 ? warnAt.clone().setY(warnAt.y + 0.45) : null, undefined, warnText);
        // vật để kéo–thả làm thí nghiệm: trỏ vào thì viền sáng và xưng tên
        const po = pullObj();
        const pOver = !!po && (pullHeld >= 0 || P.ptrs.some((q) => q.active && pullNear(q.ndc.x, q.ndc.y, 0.1)));
        if (pOver) rim.want(po);
        if (pOver && pull) doTag(doBox.setFromObject(po!).getCenter(new THREE.Vector3()).setY(doBox.max.y + 0.4), undefined, pull.what.split(':')[0].replace(/^./, (q) => q.toUpperCase()));
        else doTag(null);
        rim.step(dt);
        setProgress({id: e.id, done: done.slice(), at: setupDone() ? setup.length : stage, rows: live.st.rows.length});
        const row = live.st.rows[live.st.rows.length - 1];
        k.caption(
          row ? `Lần đo ${live.st.rows.length}: ${tableCols(e).map((c) => `${c.label} = ${cellText(c, row[c.key])}${c.unit ? ` ${c.unit}` : ''}`).join(' · ')}` : '',
        );
      };
    },
  };
}

/** Cảnh 3D của một bài thực hành SGK (Vật lí / Sinh học): dụng cụ Blender trên bàn, con trượt và nút bấm điều khiển bằng tay. */
const HandsBench3D: React.FC<{input: HandsInput; live: Bench3DLive; onFail: () => void}> = ({input, live, onFail}) => {
  const def = useMemo(() => makeDef(input, live), [input, live]);
  return <Stage3D fill def={def} p={{}} t={0} s={{}} onFail={onFail} />;
};
export default HandsBench3D;
