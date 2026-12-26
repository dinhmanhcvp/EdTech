'use client';

import React, {useMemo} from 'react';
import * as THREE from 'three';
import {substanceRows, vesselRows, type Row} from '../../utils/lab/chem/cards';
import {derive} from '../../utils/lab/chem/engine';
import {SPECIES, SUBSTANCES} from '../../utils/lab/chem/species';
import type {Action, Derived, LabState, Substance} from '../../utils/lab/chem/types';
import {benchTop, handPointers, labRoom, type HandsInput} from './handsKit';
import {solid} from './handsModels';
import {fillGeo, pieceMesh, vesselFx} from './chemFx3D';
import {lookOf} from '../../utils/lab/chem/looks';
import {labelUpTurn, pourBase, scoopKind} from '../../utils/lab/chem/vessel';
import {tiltFor} from '../../utils/lab/hands/handTracker';
import {MISHAPS, chemMishapOf, spillOf, type CareState} from '../../utils/lab/hands/mishap';
import {flameMesh, mishapFx, mishapSound, type MishapOpts} from './mishapFx';
import {chemCare, type CareGrip} from './chemCare3D';
import {glassMaterial, labelBottle, loadModel, partOf} from './labParts';
import {chemGear, type GearId} from './chemGear3D';
import {Stage3D, type SceneDef} from './Stage3D';

export const CHEM_GROUPS = ['Acid', 'Base', 'Muối', 'Halogen', 'Kim loại', 'Chất rắn', 'Hữu cơ', 'Chỉ thị'] as const;
/** nhóm kệ riêng của bài đang làm: chỉ bày đúng các hóa chất bài cần */
export const LESSON_GROUP = 'Bài này';
/** Trạng thái bàn hóa học dùng chung giữa bảng điều khiển React và cảnh 3D (cảnh chỉ đọc `lab`, ghi qua `dispatch`). */
export interface ChemLive {
  lab: LabState;
  dispatch: (a: Action) => void;
  group: string;
  setGroup: (g: string) => void;
  /** mã bài SGK đang mở (rỗng = bàn tự do): quyết định bày thêm dụng cụ nào */
  lesson?: string;
  /** hóa chất của bài đang làm (id); có thì kệ có thêm nhóm `LESSON_GROUP` */
  only?: string[];
  /** lượng mỗi lần cho thêm của một chất (mL hoặc g) */
  amountOf: (id: string) => number;
  /** hệ số tua nhanh thời gian phản ứng */
  scale: number;
  active: number;
  setActive: (i: number) => void;
  /** do bảng điều khiển gán: nhận id sự cố để hiện thẻ giải thích */
  report?: (id: string) => void;
  /** do bảng điều khiển gán: tiến độ xử lí sự cố (các việc phải làm, tình trạng mắt) */
  onCare?: (s: CareState | null) => void;
  /** do cảnh gán: xem lại sự cố vừa rồi, quay chậm */
  replay?: () => void;
}

const VX = [-2.9, -2.1, -1.3, -0.5, 1.4];
const VZ = 1.05;
const TUBE_H = 1.0;
const BEAKER_H = 0.85;
const BIN: [number, number] = [3.2, 0.1];
const GOGGLES = new THREE.Vector3(3.15, 0, 2.3);
const TAB_Z = -1.2;
/** ô đặt chai trên kệ; dãy ít chai (≤ 8, như kệ "Bài này") đặt thưa hơn để tay trên webcam không chụm nhầm chai bên cạnh */
const slot = (i: number, n = 13): [number, number] => [-3.8 + (i % 13) * (n <= 8 ? Math.min(0.95, 3.5 / Math.max(1, n - 1)) : 0.62), -2.45 + Math.floor(i / 13) * 0.55];
const GROUP_COLOR: Record<string, string> = {Acid: '#D9481C', Base: '#2459C9', Muối: '#7A8394', Halogen: '#2E9B57', 'Kim loại': '#B9BEC5', 'Chất rắn': '#C9A24B', 'Hữu cơ': '#C2184A', 'Chỉ thị': '#6B4BC8'};
const contentColor = (s: Substance): string => {
  const sp = Object.keys(s.species).map((k) => SPECIES[k]?.color).find(Boolean);
  return sp ?? (s.kind === 'solid' ? '#D8D2C4' : '#BFE3F5');
};

/** mỗi sự cố dữ dội khác nhau: rót nước vào acid đặc phụt mạnh, tràn ống chỉ chảy xuống bàn */
const FX_OPTS: Record<string, MishapOpts> = {
  'acid-into-water': {power: 1, color: '#D9D2A0'},
  'boil-over': {power: 0.8},
  overflow: {power: 0.12, color: '#CFE3EE'},
  'spill-acid': {power: 0.35, color: '#E3E0B4'},
  'spill-base': {power: 0.35, color: '#DDE8EE'},
  'flammable-heat': {stay: true},
};
function makeDef(input: HandsInput, live: ChemLive): SceneDef {
  return {
    floor: true,
    room: true,
    bright: true,
    // theo bài: ít chai, bày gần lại; bàn tự do phải nhìn được cả kệ dài
    dist: live.lesson ? 7.1 : 7.8,
    target: live.lesson ? [-0.3, 0.45, 0.45] : [-0.3, 0.4, 0.0],
    orbit: () => [0, 34], // nhìn hơi thấp để thấy thân ống nghiệm (hiện tượng trong ống) qua khung giá
    setup: (k) => {
      labRoom(k, [8.4, 5.6, -0.3, 0.1], 'chem');
      benchTop(k, [8.4, 5.6, -0.3, 0.1], 'epoxy');
      const P = handPointers(k, input, 0.5);
      const fx = mishapFx(k);
      live.replay = () => fx.replay();
      const care = chemCare(k, fx, (nx, ny, p) => P.distAt(nx, ny, p), (s) => live.onCare?.(s), !live.lesson);
      const raise = (id: string, at: THREE.Vector3) => {
        const mh = MISHAPS[id];
        if (!mh) return;
        if (id !== 'no-goggles') {
          fx.go(mh.kind, at, FX_OPTS[id]);
          mishapSound(mh.kind);
        }
        care.start(id, at.y > 0.4 && mh.kind !== 'fire' ? at.clone().setY(0.02) : at, live.lab.goggles);
        live.report?.(id);
      };
      const v3 = new THREE.Vector3();
      const glassMat = glassMaterial;

      // ---- giá ống nghiệm, thùng thải, kính bảo hộ
      const rackBox = solid(k.scene, new THREE.BoxGeometry(3.4, 0.1, 0.7), '#7A5C3A', {rough: 0.8, x: -1.7, y: 0.05, z: VZ});
      const binBox = solid(k.scene, new THREE.BoxGeometry(0.9, 0.55, 0.9), '#A8ADB3', {rough: 0.6, x: BIN[0], y: 0.28, z: BIN[1]});
      const binTag = k.label('Thùng thải');
      const gog = new THREE.Group();
      gog.position.copy(GOGGLES);
      k.scene.add(gog);
      const gogPlain = [-1, 1].map((sx) => solid(gog, new THREE.TorusGeometry(0.13, 0.03, 8, 20), '#1D1B16', {x: sx * 0.16, y: 0.12}));
      const gogTag = k.label('Kính bảo hộ');

      const tmpCol = new THREE.Color();
      // máy dò (chỉ bản dev): đọc / ghi trạng thái bàn hóa học để dựng sẵn phản ứng khi kiểm tra hình ảnh
      if (process.env.NODE_ENV !== 'production' && typeof window !== 'undefined') (window as unknown as {__chem?: ChemLive}).__chem = live;
      // máy dò (chỉ bản dev): toạ độ chai đang bày trên kệ và miệng các ống để kéo chuột thật (rót, xúc chất rắn) rồi chụp ảnh tư thế
      const devPts = () => ({
        ready,
        bottles: bottles.filter((b) => b.g.visible).map((b) => ({id: b.s.id, kind: b.s.kind, p: [b.g.position.x, b.g.position.y + 0.3, b.g.position.z]})),
        mouths: vessels.map((v) => mouthOf(v, new THREE.Vector3()).toArray()),
        gear: Object.fromEntries([...gear.objs].map(([id]) => [id, gear.grip(id).toArray()])),
      });
      // ---- dụng cụ thủy tinh
      const vessels = live.lab.vessels.map((v0, i) => {
        const beaker = v0.kind === 'beaker';
        const r = beaker ? 0.55 : 0.17;
        const h = beaker ? BEAKER_H : TUBE_H;
        const g = new THREE.Group();
        g.position.set(VX[i], 0.1, VZ);
        k.scene.add(g);
        const shell = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 36, 1, true), glassMat('#DDEBF7', 0.22));
        shell.position.y = h / 2;
        const base = new THREE.Mesh(new THREE.CircleGeometry(r, 36).rotateX(-Math.PI / 2), glassMat('#DDEBF7', 0.3));
        const rim = new THREE.Mesh(new THREE.TorusGeometry(r, 0.015, 8, 36).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({color: '#E8E6F5', transparent: true, opacity: 0.6}));
        rim.position.y = h;
        // chất lỏng theo đúng lòng dụng cụ: đáy tròn của ống nghiệm, mặt khum (lưới đổi theo mức chất lỏng)
        const liquid = new THREE.Mesh(fillGeo(beaker ? 'beaker' : 'tube', 0.02, 0.05, 0), new THREE.MeshStandardMaterial({color: '#E0F2FE', transparent: true, opacity: 0.4, roughness: 0.2, depthWrite: false}));
        const flash = new THREE.PointLight('#FFF1C2', 0, 3);
        flash.position.y = h * 0.6;
        g.add(liquid, shell, base, rim, flash);
        // chất bên trong (mẩu rắn, kết tủa, bọt, khí, gương bạc, vạch khum): chemFx3D.ts
        const fx = vesselFx(g, r, h);
        return {g, h, r, lh: 0, shell, floor: base, rim, liquid, fx, flash, flashAt: -1e9, shownColor: new THREE.Color('#E0F2FE'), skin: null as THREE.Object3D | null, tag: k.label(v0.id), what: k.label(''), card: k.card('#2E9B57'), rows: [] as Row[], activeAt: -1e9, logLen: 0, home: new THREE.Vector3(VX[i], 0.1, VZ), base: {x: VX[i], z: VZ}};
      });

      /** miệng ống trong toạ độ cảnh (ống đang đun thì nghiêng) */
      const mouthOf = (v: {g: THREE.Group; h: number}, out: THREE.Vector3) => v.g.localToWorld(out.set(0, v.h, 0));
      const gear = chemGear(k, live, vessels, vessels.map((v) => v.home), (nx, ny, p) => P.distAt(nx, ny, p));
      // ---- đèn cồn (cầm, đặt dưới ống: chemGear3D.ts)
      const lamp = gear.objs.get('lamp')!;
      const lampPlain = [solid(lamp, new THREE.CylinderGeometry(0.22, 0.28, 0.32, 24), '#9FD3FF', {rough: 0.1, y: 0.16}), solid(lamp, new THREE.CylinderGeometry(0.06, 0.06, 0.12, 12), '#B9BEC5', {y: 0.38, metal: 0.8})];
      const flame = flameMesh(0);
      flame.position.y = 0.47;
      flame.scale.set(0.34, 0.5, 1);
      lamp.add(flame);

      // ---- kệ hóa chất: mọi chất trong CSDL, hiện theo nhóm
      const bottles = SUBSTANCES.map((s) => {
        const b = new THREE.Group();
        b.scale.setScalar(1.3);
        k.scene.add(b);
        solid(b, new THREE.CylinderGeometry(0.15, 0.15, 0.44, 20), '#8FB8D8', {rough: 0.15, y: 0.22});
        solid(b, new THREE.CylinderGeometry(0.135, 0.135, 0.3, 20), contentColor(s), {rough: 0.5, y: 0.2});
        solid(b, new THREE.CylinderGeometry(0.06, 0.07, 0.12, 12), '#8FB8D8', {y: 0.5, rough: 0.15});
        solid(b, new THREE.CylinderGeometry(0.075, 0.075, 0.06, 12), GROUP_COLOR[s.group] ?? '#666', {y: 0.58});
        return {s, g: b, home: new THREE.Vector3(), tilt: 0, stopper: null as THREE.Material | null};
      });
      const bottleTag = k.label('');
      // thẻ tính chất ngay trên chai khi trỏ vào / cầm; tính một lần cho mỗi chất
      const bottleCard = k.card('#E3B341');
      const bottleRows = new Map<string, Row[]>();
      if (process.env.NODE_ENV !== 'production' && typeof window !== 'undefined') (window as unknown as {__chemPts?: () => unknown}).__chemPts = () => devPts();
      const place = () => {
        const inGroup = (b: (typeof bottles)[number]) => (live.group === LESSON_GROUP ? !!live.only?.includes(b.s.id) : b.s.group === live.group);
        const mine = bottles.filter(inGroup);
        bottles.forEach((b) => (b.g.visible = ready && inGroup(b)));
        mine.forEach((b, i) => {
          const [x, z] = slot(i, mine.length);
          b.home.set(x, live.lesson ? 0.005 : 0.1, live.lesson ? z + 1.0 : z);
          if (b.g.position.lengthSq() === 0) b.g.position.copy(b.home); // lần đầu hiện: đặt ngay vào kệ, không bay từ gốc toạ độ
        });
      };
      let shownGroup = '';
      // bài SGK: thêm ô "Bài này" ở đầu dãy, kệ mở sẵn đúng hóa chất của bài
      const tabNames: string[] = live.only?.length ? [LESSON_GROUP, ...CHEM_GROUPS] : [...CHEM_GROUPS];
      // đang theo bài: trên bàn chỉ có hóa chất của bài (muốn lấy chất khác thì chọn nhóm trong bảng điều khiển)
      const tabs = (live.lesson ? [] : tabNames).map((gname, i) => {
        const tx = -4.05 + i * 0.6;
        const m = solid(k.scene, new THREE.BoxGeometry(0.54, 0.06, 0.26), GROUP_COLOR[gname] ?? '#E3B341', {rough: 0.5, x: tx, y: 0.035, z: TAB_Z});
        k.label(gname)(new THREE.Vector3(tx, 0.12, TAB_Z + 0.32));
        return {gname, m, pos: m.position};
      });

      // ---- mặc dụng cụ dựng bằng Blender (tools/lab-models/chem_parts.py) lên các hình khối; tải lỗi thì giữ hình khối.
      // Chưa tải xong thì CHƯA BÀY gì lên bàn (không để học sinh thấy hình khối tạm vài giây rồi mới đổi sang dụng cụ thật)
      let ready = false;
      const benchItems: THREE.Object3D[] = [rackBox, binBox, gog, ...vessels.map((v) => v.g), ...bottles.map((b) => b.g)];
      benchItems.forEach((o) => (o.visible = false));
      /** bày dụng cụ khi mô hình đã về; tải lỗi (`plain`) thì bày hình khối tạm thay cho mô hình */
      const showBench = (plain: boolean) => {
        ready = true;
        for (const o of vessels.map((v) => v.g)) o.visible = true;
        if (plain) rackBox.visible = binBox.visible = true;
        place();
      };
      loadModel('/models/chem-parts.glb')
        .then((lib) => {
          /** thủy tinh của mô hình dùng đúng vật liệu thủy tinh của cảnh (khúc xạ, lớp phủ bóng) */
          const glassy = (o: THREE.Object3D) =>
            o.traverse((c) => {
              const m = c as THREE.Mesh;
              if (!m.isMesh || (m.material as THREE.Material).name !== 'glass') return;
              m.material = glassMat('#DDEBF7', 0.1);
              m.castShadow = false;
            });
          const put = (name: string, x: number, z: number, plain: THREE.Object3D) => {
            const sk = partOf(lib, name);
            if (!sk) return;
            sk.obj.position.set(x, 0, z);
            k.scene.add(sk.obj);
            plain.visible = false;
          };
          put('Rack', -1.7, VZ, rackBox);
          put('Bin', BIN[0], BIN[1], binBox);
          vessels.forEach((v, i) => {
            const sk = partOf(lib, live.lab.vessels[i].kind === 'beaker' ? 'Beaker' : 'TestTube');
            if (!sk) return;
            glassy(sk.obj);
            v.shell.visible = v.floor.visible = false;
            v.g.add(sk.obj);
            v.skin = sk.obj;
          });
          const gg = partOf(lib, 'GogglesReal');
          if (gg) {
            gogPlain.forEach((m) => (m.visible = false));
            gog.add(gg.obj);
          }
          const lp = partOf(lib, 'Lamp');
          if (lp) {
            glassy(lp.obj);
            lampPlain.forEach((m) => (m.visible = false));
            lamp.add(lp.obj);
          }
          bottles.forEach((b) => {
            const sk = partOf(lib, 'Bottle');
            if (!sk) return;
            sk.mats.find((m) => m.name === 'liquid')?.color.set(contentColor(b.s));
            sk.mats.find((m) => m.name === 'cap')?.color.set(GROUP_COLOR[b.s.group] ?? '#666');
            glassy(sk.obj);
            labelBottle(sk, b.s.formula, b.s.label, GROUP_COLOR[b.s.group] ?? '#666');
            b.g.children.forEach((c) => (c.visible = false));
            b.g.add(sk.obj);
            b.stopper = sk.mats.find((m) => m.name === 'cap') ?? null;
          });
          gear.load(lib);
          care.load(lib);
          showBench(false);
        })
        .catch(() => (gear.load(null), showBench(true)));

      // dòng chất lỏng từ miệng chai xuống mặt chất lỏng trong ống: thon dần, trong suốt
      const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.02, 1, 10, 1, true), new THREE.MeshStandardMaterial({color: '#BFE3F5', transparent: true, opacity: 0.55, roughness: 0.05, depthWrite: false}));
      stream.visible = false;
      k.scene.add(stream);
      // ---- chất rắn KHÔNG rót như chất lỏng: lấy bằng THÌA (bột, tinh thể, viên) hoặc KẸP (mẩu kim loại, đinh, lá, sáp, nước đá) rồi nghiêng thìa / mở kẹp
      // trên miệng ống: từng hạt / mẩu rơi xuống (hạt rơi tự do, rơi tới mặt chất lỏng hoặc đáy thì biến vào ống: phần đã cho do chemFx3D vẽ)
      const steel = new THREE.MeshStandardMaterial({color: '#C9CED6', metalness: 0.85, roughness: 0.3});
      const spatula = new THREE.Group();
      {
        const handle = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.012, 0.05), steel);
        handle.position.x = 0.36;
        const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.075, 18, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(1.4, 0.45, 1), steel);
        bowl.material = steel.clone();
        (bowl.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
        spatula.add(handle, bowl);
      }
      const heap = new THREE.Group(); // chất trên thìa / mẩu trong kẹp
      spatula.add(heap);
      const tongs = new THREE.Group();
      for (const sz of [-1, 1]) {
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.014, 0.022), steel);
        arm.position.set(0.36, 0, sz * 0.03);
        arm.rotation.y = sz * 0.05;
        tongs.add(arm);
      }
      spatula.visible = tongs.visible = false;
      k.scene.add(spatula, tongs);
      let heapFor = '';
      const NG = 60;
      const grainGeo = new THREE.IcosahedronGeometry(1, 0);
      const grainMat = new THREE.MeshStandardMaterial({color: '#FFFFFF', roughness: 0.8});
      const grains = new THREE.InstancedMesh(grainGeo, grainMat, NG);
      grains.frustumCulled = false;
      k.scene.add(grains);
      const gr = Array.from({length: NG}, () => ({p: new THREE.Vector3(0, -9, 0), v: new THREE.Vector3(), stop: -9, s: 0, on: false}));
      let grainNext = 0;
      const gM = new THREE.Matrix4();
      const gQ = new THREE.Quaternion();
      const gS = new THREE.Vector3();
      const dropGrain = (at: THREE.Vector3, stop: number, size: number) => {
        const q = gr[grainNext];
        grainNext = (grainNext + 1) % NG;
        q.p.copy(at).add(v3.set((Math.random() - 0.5) * 0.03, 0, (Math.random() - 0.5) * 0.03));
        q.v.set((Math.random() - 0.5) * 0.15, -0.1, (Math.random() - 0.5) * 0.1);
        q.stop = stop;
        q.s = size * (0.6 + 0.8 * Math.random());
        q.on = true;
      };
      const stepGrains = (dt: number) => {
        for (let i = 0; i < NG; i++) {
          const q = gr[i];
          if (q.on) {
            q.v.y -= 9.8 * 0.35 * dt;
            q.p.addScaledVector(q.v, dt);
            if (q.p.y <= q.stop) q.on = false;
          }
          gM.compose(q.on ? q.p : v3.set(0, -9, 0), gQ.setFromAxisAngle(v3.set(0.3, 1, 0.2).normalize(), i), gS.setScalar(q.on ? q.s : 0));
          grains.setMatrixAt(i, gM);
        }
        grains.instanceMatrix.needsUpdate = true;
      };

      type Hold = {kind: 'bottle'; i: number} | {kind: 'vessel'; i: number} | {kind: 'gear'; id: GearId} | {kind: 'care'; id: CareGrip};
      const held: (Hold | null)[] = P.ptrs.map(() => null);
      const pos = new THREE.Vector3();
      type Hit = {kind: 'bottle'; i: number} | {kind: 'vessel'; i: number} | {kind: 'gear'; id: GearId} | {kind: 'care'; id: CareGrip} | {kind: 'goggles'} | {kind: 'tab'; g: string};
      const pick = (nx: number, ny: number, reach: number): Hit | null => {
        let best: Hit | null = null;
        let bd = reach;
        const tryAt = (p: THREE.Vector3, h: Hit) => {
          const d = P.distAt(nx, ny, p);
          if (d < bd) {
            bd = d;
            best = h;
          }
        };
        bottles.forEach((b, i) => b.g.visible && tryAt(pos.copy(b.g.position).setY(b.g.position.y + 0.3), {kind: 'bottle', i}));
        vessels.forEach((v, i) => {
          tryAt(pos.copy(v.g.position).setY(v.g.position.y + v.h * 0.45), {kind: 'vessel', i});
        });
        gear.pick((p, id) => tryAt(p, {kind: 'gear', id}));
        care.pick((p, id) => tryAt(p, {kind: 'care', id}));
        tryAt(pos.copy(gog.position), {kind: 'goggles'});
        tabs.forEach((t) => tryAt(t.pos, {kind: 'tab', g: t.gname}));
        return best;
      };
      P.grabWhen((nx, ny) => !!pick(nx, ny, 0.07));

      /** ống nào đang nằm dưới con trỏ (theo miệng ống trên màn hình) */
      const mouthAt = (nx: number, ny: number, skip = -1) => vessels.findIndex((v, j) => j !== skip && P.distAt(nx, ny, mouthOf(v, pos)) < 0.14);
      let derived: Derived[] = [];
      let seen: LabState | null = null;
      let seenLog = 0;
      let last = performance.now();
      let tickAcc = 0;
      let pourAcc = 0;
      let seenViol = 0; // số vi phạm đã xử lí: vi phạm mới → sự cố tương ứng
      let spillKindFor: 'acid' | 'base' | null = null; // chất vừa làm tràn là acid hay kiềm
      let airFor = 0; // thời gian nghiêng chai giữa không trung
      let spilled = false;
      let roll0 = 0; // góc cổ tay lúc nhấc chai (chỉ khi có camera độ sâu, xem WRIST_ROLL; webcam thường: chai tự nghiêng khi tới miệng ống)
      let poured = 0;
      let into = 0; // dụng cụ vừa được cho chất vào: sự cố do rót xảy ra ở đó
      let full = false;
      let fullFor = 0; // giây vẫn rót tiếp dù ống đã đầy
      let info = '';

      return () => {
        const now = performance.now();
        const dt = Math.min((now - last) / 1000, 0.05);
        last = now;
        P.step(1 - Math.exp(-dt * 28));
        fx.update(dt);
        {
          const viol = live.lab.violations;
          if (viol.length < seenViol) seenViol = viol.length; // làm lại thí nghiệm
          // nhiều vi phạm cùng lúc (rót nước vào acid đặc mà không đeo kính): diễn sự cố nặng nhất
          const ids = viol.slice(seenViol).map(chemMishapOf).filter((x): x is string => !!x);
          const id = ids.find((x) => MISHAPS[x].level === 'danger') ?? ids.find((x) => x !== 'no-goggles') ?? ids[0];
          if (id && !(id === 'no-goggles' && care.active())) {
            if (id === 'flammable-heat' && gear.lampAt() >= 0) {
              // ống bén lửa: cất đèn ngay, ống về giá và cháy ở đó
              const at = gear.lampAt();
              gear.putOut();
              raise(id, vessels[at].home.clone().setY(vessels[at].home.y + vessels[at].h));
            } else if (id === 'overflow' && spillKindFor) {
              // tràn acid / kiềm thì xử lí như đổ acid / kiềm: vũng hóa chất ở ngay trước ống
              raise(spillOf(spillKindFor), vessels[into].g.position.clone().setY(0.06).add(new THREE.Vector3(0, 0, vessels[into].r + 0.55)));
            } else raise(id, mouthOf(vessels[into], new THREE.Vector3()));
          }
          if (gear.boiling() > 10) {
            // sôi quá lâu mà không đưa đèn ra: chất lỏng phụt khỏi ống
            const at = gear.lampAt();
            raise('boil-over', mouthOf(vessels[at], new THREE.Vector3()));
            live.dispatch({type: 'discard', v: at});
            gear.putOut();
          }
          seenViol = viol.length;
        }
        if (shownGroup !== live.group) {
          shownGroup = live.group;
          place();
        }
        if (seen !== live.lab) {
          // phản ứng dữ dội (cháy, nổ, sodium chạy trên nước) thì ống chớp sáng một nhịp
          for (const e of live.lab.log.slice(seenLog)) if (/nổ|cháy|bùng|giọt tròn|chạy trên/i.test(e.text) && vessels[e.v]) vessels[e.v].flashAt = now;
          seenLog = live.lab.log.length;
          seen = live.lab;
          derived = live.lab.vessels.map(derive);
          // thẻ phản ứng trên từng ống: nội dung tính lại mỗi khi trạng thái đổi; có việc mới (cho chất, phản ứng) thì thẻ nổi lên 12 giây
          live.lab.vessels.forEach((v, i) => {
            const vs = vessels[i];
            vs.rows = vesselRows(v, derived[i]);
            if (v.log.length > vs.logLen) vs.activeAt = now;
            vs.logLen = v.log.length;
          });
        }
        // thời gian phản ứng: đang thao tác thì đúng giờ thật, tay nghỉ (chỉ chờ) thì nhân hệ số tua nhanh
        tickAcc += dt;
        if (tickAcc >= 0.5) {
          tickAcc = 0;
          if (gear.lampAt() < 0 && live.lab.vessels.some((v) => v.liquidMl > 0 || Object.keys(v.moles).length)) live.dispatch({type: 'wait', seconds: 0.5 * (held.some(Boolean) ? 1 : live.scale)});
        }

        let named: GearId | null = null;
        let safety: CareGrip | null = null;
        P.ptrs.forEach((p, n) => {
          const hover = p.active && !held[n] ? pick(p.ndc.x, p.ndc.y, p.reach) : null;
          if (p.pressed && hover) {
            if (hover.kind === 'goggles') {
              if (!live.lab.goggles) care.gogglesOn();
              live.dispatch({type: 'goggles', on: !live.lab.goggles});
            }
            else if (hover.kind === 'tab') live.setGroup(hover.g);
            else {
              held[n] = hover;
              roll0 = p.roll;
              airFor = 0;
              fullFor = 0;
              spilled = false;
              if (hover.kind === 'vessel') live.setActive(hover.i);
              if (hover.kind === 'gear') gear.grab(hover.id, p);
              if (hover.kind === 'care') care.grab(hover.id, p);
              pourAcc = 0;
              poured = 0;
            }
          }
          const h = held[n];
          if (h && (p.released || !p.active)) {
            if (h.kind === 'vessel') {
              const v = vessels[h.i];
              if (P.distAt(p.ndc.x, p.ndc.y, pos.set(BIN[0], 0.6, BIN[1])) < 0.16 || Math.hypot(v.g.position.x - BIN[0], v.g.position.z - BIN[1]) < 0.7) live.dispatch({type: 'discard', v: h.i});
            } else if (h.kind === 'gear') gear.release(h.id, p);
            else if (h.kind === 'care') care.release(h.id);
            held[n] = null;
          }
          p.hot = !!(held[n] ?? hover);
          const cur = held[n];
          const hv = cur ?? hover;
          if (hv?.kind === 'bottle') {
            const b = bottles[hv.i];
            info = `${b.s.label} (${b.s.formula})${b.s.hazard ? ` ⚠ ${b.s.hazard}` : ''}`;
            bottleTag(null);
            if (!bottleRows.has(b.s.id)) bottleRows.set(b.s.id, substanceRows(b.s.id));
            bottleCard(pos.copy(b.g.position).setY(b.g.position.y + 0.95), bottleRows.get(b.s.id));
          } else if (hv?.kind === 'vessel') info = `${live.lab.vessels[hv.i].id}`;
          else if (!hv) bottleTag(null);
          if (hv?.kind !== 'bottle') bottleCard(null);
          gear.glow(hv?.kind === 'bottle' ? bottles[hv.i].g : hv?.kind === 'vessel' ? vessels[hv.i].skin : hv?.kind === 'goggles' ? gog : hv?.kind === 'care' ? care.obj(hv.id) : null);
          if (hv?.kind === 'gear') (gear.hover(hv.id), (named = hv.id));
          if (hv?.kind === 'care') safety = hv.id;
          if (!cur) return;
          // có camera chiều sâu: tay nâng lên thì vật cầm nâng theo (`lift`); webcam thường: lift = 0, như cũ
          const target = P.carry(p, 1.5, v3);
          if (cur.kind === 'bottle') {
            const b = bottles[cur.i];
            const over = mouthAt(p.ndc.x, p.ndc.y);
            const solidSub = b.s.kind === 'solid';
            const tl = tiltFor(p.roll, roll0, over >= 0);
            const ov = over >= 0 ? vessels[over] : null;
            // điểm rót: ngay trên mép ống, lệch vào trong lòng ống một chút
            const lip = ov ? mouthOf(ov, v3).add(pos.set(ov.r * 0.55, 0.03, 0)) : null;
            const surfaceY = ov ? ov.g.position.y + 0.02 + Math.max(0, ov.lh) : 0;
            if (solidSub) {
              // chất rắn: chai về kệ, tay cầm THÌA (bột, tinh thể) / KẸP (mẩu) có sẵn một ít chất; tới miệng ống thì nghiêng thìa, hạt rơi xuống
              const sp = Object.keys(b.s.species)[0];
              const look = lookOf(sp);
              const tool = scoopKind(look) === 'spatula' ? spatula : tongs;
              (tool === spatula ? tongs : spatula).visible = false;
              tool.visible = true;
              if (heapFor !== b.s.id) {
                heapFor = b.s.id;
                heap.clear();
                const m = pieceMesh(sp, look === 'powder' ? 0.07 : look === 'crystal' ? 0.03 : 0.06);
                if (look === 'crystal' || look === 'pellet')
                  for (let q = 0; q < 6; q++) {
                    const c = pieceMesh(sp, look === 'pellet' ? 0.035 : 0.03);
                    c.position.set(((q % 3) - 1) * 0.035, 0.01 + Math.floor(q / 3) * 0.02, (q % 2) * 0.03 - 0.015);
                    heap.add(c);
                  }
                else heap.add(m);
                if (tool === tongs) {
                  tongs.remove(...tongs.children.filter((c) => c.userData.piece));
                  const pc = pieceMesh(sp, 0.07);
                  pc.userData.piece = true;
                  tongs.add(pc);
                }
                grainMat.color.set(SPECIES[sp]?.color ?? contentColor(b.s));
              }
              heap.visible = tool === spatula;
              const tipGoal = lip ? pos.set(lip.x - 0.04, lip.y + 0.06, lip.z) : target;
              tool.position.lerp(tipGoal, 1 - Math.exp(-dt * 16));
              // thìa nằm ngang khi mang đi, tới miệng ống thì xoay quanh cán cho chất trượt xuống; kẹp chúc mũi xuống rồi mở
              const tip = ov ? Math.min(1, tl) : 0;
              tool.rotation.set(tool === spatula ? -1.6 * tip : 0, 0, tool === tongs ? -0.6 - 0.5 * tip : -0.12, 'XYZ');
              b.g.position.lerp(b.home, 1 - Math.exp(-dt * 10));
              b.tilt += (0 - b.tilt) * (1 - Math.exp(-dt * 10));
              b.g.rotation.set(0, 0, b.tilt);
            } else {
              spatula.visible = tongs.visible = false;
              // tư thế rót thật: miệng chai tì trên mép ống, chai nghiêng về phía ống, NHÃN QUAY LÊN TRÊN (xoay chai quanh trục trước khi nghiêng)
              b.tilt += (1.9 * tl - b.tilt) * (1 - Math.exp(-dt * 10));
              const goal = lip ? (() => {
                const pb = pourBase(lip, b.tilt, 0.73);
                return pos.set(pb.x, pb.y, lip.z);
              })() : target;
              b.g.position.lerp(goal, 1 - Math.exp(-dt * 16));
              b.g.rotation.set(0, lip ? labelUpTurn(b.tilt) : 0, b.tilt, 'ZYX');
              if (b.stopper) b.stopper.visible = false; // nút chai đã mở
            }
            // nghiêng chai acid / base giữa không trung (chưa ở trên miệng ống) quá 0,6 s thì đổ ra bàn
            const spillKind = b.s.group === 'Acid' ? 'acid' : b.s.group === 'Base' ? 'base' : null;
            if (spillKind && over < 0 && tl > 0.5) {
              airFor += dt;
              if (airFor > 0.6 && !spilled) {
                spilled = true;
                raise(spillOf(spillKind), new THREE.Vector3(target.x, 0.06, target.z));
              }
            } else airFor = 0;
            const pouring = ov && (solidSub ? tl > 0.6 : b.tilt > 1.3);
            if (ov && pouring) {
              full = !solidSub && live.lab.vessels[over].liquidMl + live.amountOf(b.s.id) > live.lab.vessels[over].capacityMl;
              pourAcc += dt;
              const every = (solidSub ? 0.7 : 0.3) / Math.max(0.5, tl); // nghiêng nhiều thì rót nhanh hơn
              if (solidSub) {
                // hạt / mẩu rơi khỏi thìa / kẹp xuống mặt chất lỏng (hoặc đáy ống)
                const look = lookOf(Object.keys(b.s.species)[0]);
                const tool = spatula.visible ? spatula : tongs;
                const rate = look === 'powder' ? 40 : look === 'crystal' ? 22 : 0;
                if (rate && Math.random() < rate * dt) dropGrain(pos.copy(tool.position).add(v3.set(0.0, -0.02, 0)), surfaceY, look === 'powder' ? 0.008 : 0.016);
              }
              if (pourAcc >= every) {
                pourAcc = 0;
                const amt = live.amountOf(b.s.id);
                // vừa đầy: nhắc nhấc chai và chờ 1,2 s; vẫn cố rót thì tràn thật (một lần cho mỗi lần cầm chai, không ghi vi phạm liên tục)
                fullFor = full ? fullFor + every : 0;
                if (full && fullFor > 1.2 && !spilled) {
                  spilled = true;
                  into = over;
                  spillKindFor = spillKind;
                  live.dispatch({type: 'add', v: over, sub: b.s.id, amount: amt});
                }
                if (!full) {
                  if (into !== over || !poured) live.setActive((into = over));
                  live.dispatch({type: 'add', v: over, sub: b.s.id, amount: amt});
                  poured += amt;
                  if (solidSub && !spatula.visible) dropGrain(pos.copy(tongs.position), surfaceY, 0.035); // kẹp thả một mẩu
                }
              }
              if (full) info = `${live.lab.vessels[over].id} đã đầy: nhấc chai ra`;
              else info = solidSub ? `Đang cho ${b.s.label} vào ${live.lab.vessels[over].id} bằng ${spatula.visible ? 'thìa' : 'kẹp'}: đã cho ${poured.toFixed(poured < 1 ? 2 : 1)} g` : `Đang rót ${b.s.label} vào ${live.lab.vessels[over].id}: đã cho ${poured.toFixed(poured < 1 ? 2 : 1)} mL`;
              if (!solidSub && lip) {
                // dòng chảy từ miệng chai thẳng xuống mặt chất lỏng trong ống
                const len = Math.max(0.05, lip.y - surfaceY);
                stream.visible = true;
                (stream.material as THREE.MeshStandardMaterial).color.set(contentColor(b.s));
                stream.scale.set(1, len, 1);
                stream.position.set(lip.x - 0.02, lip.y - len / 2, lip.z);
              } else stream.visible = false;
            } else stream.visible = false;
          } else if (cur.kind === 'vessel') {
            const v = vessels[cur.i];
            v.g.position.lerp(pos.set(target.x, 0.9 + p.lift, target.z), 1 - Math.exp(-dt * 16));
          }
        });
        // vật không được cầm thì về chỗ
        const holding = (pred: (h: Hold) => boolean) => held.some((h) => h && pred(h));
        bottles.forEach((b, i) => {
          if (holding((h) => h.kind === 'bottle' && h.i === i)) return;
          b.g.position.lerp(b.home, 1 - Math.exp(-dt * 10));
          b.tilt += (0 - b.tilt) * (1 - Math.exp(-dt * 10));
          b.g.rotation.set(0, labelUpTurn(b.tilt), b.tilt, 'ZYX');
          if (b.stopper && b.tilt < 0.05) b.stopper.visible = true;
        });
        if (!holding((h) => h.kind === 'bottle')) {
          spatula.visible = tongs.visible = false;
          heapFor = '';
        }
        stepGrains(dt);
        if (!holding((h) => h.kind === 'bottle')) stream.visible = false;
        const told = gear.step(dt, (p, y, out) => P.onPlane(p.ndc.x, p.ndc.y, y + p.lift, out), derived);
        if (told) info = told;
        gear.name(named);
        care.step(dt, (p, y, out) => P.onPlane(p.ndc.x, p.ndc.y, y + p.lift, out));
        care.name(safety);
        flame.visible = gear.lampOut();
        flame.material.uniforms.t.value = now / 1000;

        // ---- vẽ dụng cụ theo trạng thái
        vessels.forEach((vs, i) => {
          const v = live.lab.vessels[i];
          const d = derived[i];
          if (!d) return;
          const onFire = gear.lift(i);
          if (!holding((h) => h.kind === 'vessel' && h.i === i)) vs.g.position.lerp(onFire?.pos ?? vs.home, 1 - Math.exp(-dt * 7));
          vs.g.rotation.x += ((onFire?.tilt ?? 0) - vs.g.rotation.x) * (1 - Math.exp(-dt * 7));
          const frac = Math.min(1, v.liquidMl / (v.kind === 'beaker' ? 150 : v.capacityMl));
          const lh = Math.max(0.001, frac * (vs.h - 0.1));
          vs.lh = lh;
          vs.liquid.visible = v.liquidMl > 0.01;
          // khối chất lỏng theo đáy tròn của ống / đáy cốc, mặt khum lõm ở giữa (nước làm ướt thủy tinh)
          vs.liquid.geometry = fillGeo(v.kind === 'beaker' ? 'beaker' : 'tube', 0.02, 0.02 + lh, vs.r < 0.3 ? 0.025 : 0.02);
          const m = vs.liquid.material as THREE.MeshStandardMaterial;
          // màu dung dịch đổi DẦN (hiện tượng đổi màu nhìn thấy được thay vì nhảy tức thì)
          // dung dịch không màu (nước, acid loãng…) gần như trong suốt, chỉ ánh nhẹ; có màu thì đậm theo nồng độ
          const clear = d.color === '#E0F2FE';
          vs.shownColor.lerp(tmpCol.set(clear ? '#F3F8FB' : d.color), 1 - Math.exp(-dt * 2.2));
          m.color.copy(vs.shownColor);
          // ánh sáng phòng và lớp thủy tinh làm nhạt màu: dung dịch màu mạnh (KMnO₄, phức sắt) phải sẫm như nhìn thật
          const deep = !clear && d.colorAlpha > 0.8;
          if (deep) m.color.multiplyScalar(0.6);
          vs.liquid.renderOrder = deep ? 1 : 0; // vẽ sau vỏ thủy tinh, không bị lớp trắng của vỏ phủ lên
          m.opacity = Math.min(0.92, (clear ? 0.14 : d.colorAlpha) + d.turbidity * 0.6);
          vs.fx.update(v.moles, d, lh, now, dt, m);
          // chớp sáng khi phản ứng dữ dội
          const since = (now - vs.flashAt) / 1000;
          vs.flash.intensity = since < 0.6 ? 14 * (1 - since / 0.6) * (0.6 + 0.4 * Math.sin(now / 25)) : 0;
          // thành phần đang có trong ống
          const inside = Object.entries(v.moles).filter(([, mol]) => mol > 1e-7).map(([sp]) => SPECIES[sp]?.name.replace(/^ion /, '') ?? sp);
          vs.what(inside.length && v.liquidMl > 0 ? pos.set(vs.g.position.x, vs.g.position.y + vs.h * 0.45, vs.g.position.z + vs.r + 0.05) : null, undefined, `${inside.slice(0, 3).join(', ')}${inside.length > 3 ? ` +${inside.length - 3}` : ''}`);
          // ống đang chọn, ống đang trỏ vào hoặc ống vừa có phản ứng: hiện thẻ ngay trên ống (thay cho chip một dòng)
          const pointed = P.ptrs.some((q) => q.active && P.distAt(q.ndc.x, q.ndc.y, pos.set(vs.g.position.x, vs.g.position.y + vs.h * 0.5, vs.g.position.z)) < 0.22);
          // thẻ chỉ hiện khi đang trỏ / cầm ống hoặc vài giây ở ống vừa có phản ứng mới nhất (mỗi lần một thẻ, không che ống bên cạnh); ống để yên thì cảnh gọn, không chữ che dụng cụ
          const inHand = held.some((h) => h?.kind === 'vessel' && h.i === i);
          const showCard = vs.rows.length > 0 && !care.active() && (pointed || inHand || (now - vs.activeAt < 6000 && vessels.every((o) => o.activeAt <= vs.activeAt)));
          if (showCard || !(pointed || inHand)) vs.what(null);
          vs.card(showCard ? pos.set(vs.g.position.x, vs.g.position.y + vs.h + 0.25, vs.g.position.z) : null, vs.rows);
          vs.tag(showCard || !(pointed || inHand) ? null : pos.set(vs.g.position.x, vs.g.position.y + vs.h + 0.3, vs.g.position.z), undefined, `${v.id} · ${d.temp.toFixed(0)} °C${d.ph !== null ? ` · pH ${d.ph.toFixed(1)}` : ''} · ${v.liquidMl.toFixed(1)} mL`);
        });
        const nearPt = (at: THREE.Vector3, r: number) => P.ptrs.some((q) => q.active && P.distAt(q.ndc.x, q.ndc.y, at) < r);
        // nhãn hướng dẫn cố định chỉ hiện khi cần: kính khi chưa đeo, thùng thải khi đang cầm ống, đèn cồn khi trỏ tới
        gog.visible = ready && !live.lab.goggles; // đã đeo thì kính không còn trên bàn
        gogTag(!live.lab.goggles || nearPt(pos.set(GOGGLES.x, 0.3, GOGGLES.z), 0.2) ? pos.set(GOGGLES.x, 0.55, GOGGLES.z) : null, undefined, live.lab.goggles ? 'Đang đeo kính bảo hộ' : 'Kính bảo hộ');
        binTag(held.some((h) => h?.kind === 'vessel') || nearPt(pos.set(BIN[0], 0.6, BIN[1]), 0.2) ? pos.set(BIN[0], 0.9, BIN[1]) : null);
        tabs.forEach((t) => t.m.scale.set(1, t.gname === live.group ? 2.2 : 1, 1));
        const seenTexts = (live.lab.vessels[live.active]?.log ?? []).filter((t) => !t.startsWith('cho ')).slice(-3);
        if (!ready) return void k.caption('Đang bày dụng cụ lên bàn…');
        k.caption(info || (seenTexts.length ? `${live.lab.vessels[live.active].id} · hiện tượng quan sát được\n${seenTexts.join('\n')}` : ''));
        info = '';
      };
    },
  };
}

const HandsChem3D: React.FC<{input: HandsInput; live: ChemLive; onFail: () => void}> = ({input, live, onFail}) => {
  const def = useMemo(() => makeDef(input, live), [input, live]);
  return <Stage3D fill def={def} p={{}} t={0} s={{}} onFail={onFail} />;
};
export default HandsChem3D;
