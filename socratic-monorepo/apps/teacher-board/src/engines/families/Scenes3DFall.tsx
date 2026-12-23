import * as THREE from 'three';
import {f1, f2} from '../../utils/presets/sceneKit';
import {FALL_PLACES, fallPair, fallState, rulerStep, strobeStep} from '../../utils/presets/lyFall';
import {glassify, loadModel, partOf} from './labParts';
import {setLine, type Kit, type SceneDef} from './Stage3D';
import {V, group} from './Scenes3DMore';

/**
 * Rơi tự do 3D: ống Newton (thư viện `board-parts2.glb`: VacuumTube, VacuumCaps) cao 6,4 đơn vị = độ cao thả h,
 * viên bi thép và chiếc lông chim, thước đứng chia mét, ảnh hoạt nghiệm (bóng mờ ở các thời điểm cách đều), mũi tên vận tốc.
 */
const LIB = '/models/board-parts2.glb';
const TOP = 5.85;
const BOT = 0.42;
const GHOSTS = 14;

/** chiếc lông chim: phiến mỏng hình lá có sống giữa, hơi cong */
function featherMesh(opacity = 1): THREE.Group {
  const g = new THREE.Group();
  const sh = new THREE.Shape();
  sh.moveTo(0, -0.34);
  sh.bezierCurveTo(0.2, -0.2, 0.19, 0.2, 0, 0.42);
  sh.bezierCurveTo(-0.19, 0.2, -0.2, -0.2, 0, -0.34);
  const vane = new THREE.Mesh(new THREE.ShapeGeometry(sh, 18), new THREE.MeshStandardMaterial({color: '#7C8FA8', roughness: 0.85, side: THREE.DoubleSide, transparent: opacity < 1, opacity}));
  vane.castShadow = opacity >= 1;
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.02, 0.98, 8), new THREE.MeshStandardMaterial({color: '#F1EAD8', roughness: 0.6, transparent: opacity < 1, opacity}));
  shaft.position.y = -0.06;
  g.add(vane, shaft);
  // tơ lông: các nét xiên mảnh hai bên sống
  const barbs: number[] = [];
  for (let i = 0; i < 9; i++) {
    const y = -0.26 + i * 0.07;
    const w = 0.15 * Math.sin(((i + 1) / 10) * Math.PI);
    barbs.push(0, y, 0.002, w, y + 0.05, 0.002, 0, y, 0.002, -w, y + 0.05, 0.002);
  }
  const bg = new THREE.BufferGeometry();
  bg.setAttribute('position', new THREE.Float32BufferAttribute(barbs, 3));
  g.add(new THREE.LineSegments(bg, new THREE.LineBasicMaterial({color: '#4E607A', transparent: true, opacity: 0.8 * opacity})));
  g.scale.setScalar(1.35);
  return g;
}
const steel = (opacity = 1) => {
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.2, 32, 20), new THREE.MeshStandardMaterial({color: '#AEB7C2', metalness: 0.92, roughness: 0.18, transparent: opacity < 1, opacity}));
  m.castShadow = opacity >= 1;
  return m;
};

const fallScene: SceneDef = {
  floor: true,
  dist: 20,
  target: [-1.6, 3.7, 0],
  orbit: () => [16, 6],
  setup: (k: Kit) => {
    const tube = group(k);
    loadModel(LIB)
      .then((lib) => {
        const v = partOf(lib, 'VacuumTube');
        const c = partOf(lib, 'VacuumCaps');
        if (v) {
          glassify(v.obj, 0.12);
          tube.add(v.obj);
        }
        if (c) tube.add(c.obj);
      })
      .catch(() => k.caption('Không tải được mô hình 3D — chuyển sang bản 2D'));
    // thước đứng: thanh gỗ sơn vàng có vạch, đặt sau ống
    const ruler = group(k);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.26, TOP - BOT + 0.5, 0.04), new THREE.MeshStandardMaterial({color: '#E0BE55', roughness: 0.7}));
    bar.position.set(-1.25, (TOP + BOT) / 2, 0);
    bar.castShadow = true;
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.1, 0.5), new THREE.MeshStandardMaterial({color: '#4A4F58', roughness: 0.5, metalness: 0.4}));
    foot.position.set(-1.25, 0.05, 0);
    ruler.add(bar, foot);
    const ticks = k.line('#5C4A1C', 1.6, [0, 0, 0, 0, 0, 0], true);
    ruler.add(ticks);
    const tickLabels = Array.from({length: 11}, () => k.label('', '#5C4A1C', true, 11));
    const ball = steel();
    const feather = featherMesh();
    k.scene.add(ball, feather);
    // cầm viên bi nâng lên / hạ xuống = đổi độ cao thả (thước tự đổi vạch, viên bi vẫn vẽ ở đầu ống nên tính theo độ dời của tay)
    let h = 0;
    let from: {h: number; y: number | null} = {h: 0, y: null};
    k.drag(ball, {
      onStart: () => (from = {h, y: null}),
      onMove: (pt) => {
        from.y ??= pt.y;
        k.set('h', from.h + ((pt.y - from.y) / (TOP - BOT)) * 100);
      },
    });
    const ghostsB = Array.from({length: GHOSTS}, () => steel(0.22));
    const ghostsF = Array.from({length: GHOSTS}, () => featherMesh(0.25));
    ghostsB.forEach((g) => k.scene.add(g));
    ghostsF.forEach((g) => k.scene.add(g));
    const marks = k.line('#2459C9', 1.2, [0, 0, 0, 0, 0, 0], true);
    k.scene.add(marks);
    const arrow = k.arrow('#D9481C', 0.035);
    k.scene.add(arrow.obj);
    const tagV = k.label('', '#D9481C', true, 12);
    const tagS = k.label('', '#2459C9', true, 12);
    let rulerKey = '';
    return ({p, t, s}) => {
      h = p.h;
      const st = fallPair(p.h, s.g, s.air === 'air', t);
      const Y = (m: number) => TOP - (Math.min(p.h, m) / p.h) * (TOP - BOT);
      tube.visible = !st.inAir;
      // thước: vạch theo độ cao thật
      const key = `${p.h}`;
      if (key !== rulerKey) {
        rulerKey = key;
        const step = rulerStep(p.h * 1.6); // thưa hơn bản 2D: nhãn 3D quá sát thì bị dạt khỏi vạch của nó
        const seg: number[] = [];
        let i = 0;
        for (let m = 0; m <= p.h + 1e-9; m += step, i++) {
          seg.push(-1.38, Y(m), 0.025, -1.12, Y(m), 0.025);
          if (m + step / 2 <= p.h) seg.push(-1.3, Y(m + step / 2), 0.025, -1.12, Y(m + step / 2), 0.025);
          if (i < tickLabels.length) tickLabels[i](V(-1.72, Y(m), 0), undefined, `${f1(m)} m`);
        }
        for (; i < tickLabels.length; i++) tickLabels[i](null);
        setLine(ticks, seg);
      }
      const sway = st.inAir && !st.feather.landed ? Math.sin(t * 5.2) : 0;
      ball.position.set(-0.24, Y(st.ball.s) + 0.2, 0);
      feather.position.set(0.26 + 0.12 * sway, Y(st.feather.s) + 0.36, 0);
      feather.rotation.set(0, 0.5 + (st.inAir ? t * 1.7 : 0), st.feather.landed ? Math.PI / 2 : 0.35 * sway);
      if (st.feather.landed) feather.position.y = BOT + 0.03;
      // ảnh hoạt nghiệm
      const dT = strobeStep(st.ball.tEnd);
      const seg: number[] = [];
      const tAll = Math.max(st.ball.tEnd, st.feather.tEnd);
      for (let i = 0; i < GHOSTS; i++) {
        const ti = (i + 1) * dT;
        const on = !!p.strobe && ti <= Math.min(t, tAll) + 1e-9;
        const sb = fallState(st.g, Math.min(ti, st.ball.tEnd), st.ball.vt).s;
        const sf = fallState(st.g, Math.min(ti, st.feather.tEnd), st.feather.vt).s;
        ghostsB[i].visible = on && ti <= st.ball.tEnd;
        ghostsF[i].visible = on && ti <= st.feather.tEnd;
        ghostsB[i].position.set(-0.24, Y(sb) + 0.2, 0);
        ghostsF[i].position.set(0.26, Y(sf) + 0.36, 0);
        ghostsF[i].rotation.y = 0.5;
        if (ghostsB[i].visible) seg.push(-1.1, Y(sb), 0, -0.46, Y(sb), 0);
      }
      if (!seg.length) seg.push(0, 0, 0, 0, 0, 0);
      setLine(marks, seg);
      const yb = ball.position.y;
      if (!st.ball.landed && st.ball.v > 0.05) {
        arrow.obj.visible = true;
        arrow.set(V(0.95, yb, 0), V(0.95, yb - Math.min(1.9, 0.25 + (st.ball.v / Math.sqrt(2 * st.g * p.h)) * 1.65), 0));
        tagV(V(1.5, yb - 0.35, 0), undefined, `v = ${f1(st.ball.v)} m/s`);
      } else {
        arrow.obj.visible = false;
        tagV(null);
      }
      tagS(V(-0.24, yb + 0.55, 0), undefined, `đã rơi ${f2(st.ball.s)} m`);
      const where = FALL_PLACES[s.g]?.name ?? 'Trái Đất';
      k.caption(
        st.inAir
          ? `Rơi trong không khí ở ${where}: bi thép gần như rơi tự do, lông chim bị cản (v giới hạn ≈ ${f1(st.feather.vt)} m/s)\nt = ${f2(Math.min(t, tAll))} s · bi thép chạm đáy sau ${f2(st.ball.tEnd)} s, lông chim sau ${f2(st.feather.tEnd)} s`
          : `Rơi tự do ở ${where}\nt = ${f2(Math.min(t, st.ball.tEnd))} s\ns = ${f2(st.ball.s)} m\nv = ${f2(st.ball.v)} m/s`,
      );
    };
  },
};

export const FALL_SCENES: Record<string, SceneDef> = {PHYS_FREE_FALL: fallScene};
