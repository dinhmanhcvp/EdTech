import {readFileSync} from 'fs';
import {join} from 'path';
import * as THREE from 'three';
import {describe, expect, it} from 'vitest';
import {BENCH_FX, FX_PARTS, METERS, METER_SWEEP, type FxCtx} from '../engines/families/benchMotion';
import {LAB_ALIAS} from '../engines/families/labLessons';
import {BENCH_MOVES, BENCH_PULL} from '../utils/lab/hands/benchMoves';
import {PHYS_EXPERIMENTS} from '../utils/lab/phys/experiments';
import {initialPhys} from '../utils/lab/phys/engine';

const nodes = (() => {
  const b = readFileSync(join(__dirname, '../../public/models/bench-phys.glb'));
  const json = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString('utf8')) as {nodes: {name: string}[]};
  return new Set(json.nodes.map((n) => n.name));
})();

describe('bài thực hành Vật lí không đứng yên: mỗi bài có chuyển động theo quy luật của bài', () => {
  it('mọi bài SGK Vật lí (trừ bài đã gộp sang bài tay) đều có hiệu ứng chuyển động; phần động tự do có trong tệp mô hình', () => {
    for (const e of PHYS_EXPERIMENTS) {
      if (LAB_ALIAS[`PHYS_LAB_${e.id}`]) continue;
      expect(BENCH_FX[e.id], `${e.id} chưa có chuyển động`).toBeTypeOf('function');
    }
    for (const [id, ns] of Object.entries(FX_PARTS)) for (const n of ns) expect(nodes.has(`Mov_${id}_${n}`), `Mov_${id}_${n}`).toBe(true);
  });

  for (const e of PHYS_EXPERIMENTS) {
    if (!BENCH_FX[e.id]) continue;
    it(`${e.id}: chạy 8 giây không lỗi, không ra số vô nghĩa, và có bộ phận thật sự dịch chuyển hoặc quay`, () => {
      const parts = new Map<number, THREE.Object3D>();
      const used = new Set<number>([...(FX_PARTS[e.id] ?? []), ...(BENCH_MOVES[e.id] ?? []).map((m) => m.n)]);
      for (const n of used) parts.set(n, new THREE.Group());
      const root = new THREE.Group();
      const st = initialPhys(e);
      const ctx: FxCtx = {e, root, part: (n) => parts.get(n), choiceNum: (key, d = 1) => Number(/-?\d+(?:[.,]\d+)?/.exec(e.choices?.find((c) => c.key === key)?.options.find((o) => o[0] === st.s[key])?.[1] ?? '')?.[0].replace(',', '.') ?? d)};
      const update = BENCH_FX[e.id](ctx);
      const moved = new Set<string>();
      const first = new Map<number, string>();
      for (let f = 0; f < 480; f++) {
        for (const o of parts.values()) {
          o.position.set(0, 0, 0);
          o.rotation.set(0, 0, 0);
          o.scale.set(1, 1, 1);
        }
        // 1 giây đầu chưa làm thí nghiệm (dụng cụ đứng yên là đúng); sau đó LÀM một lần (một dòng số đo, khóa đóng); giữa chừng đổi thông số sang giá trị nhỏ nhất
        const p = f < 300 ? st.p : Object.fromEntries(e.sliders.map((q) => [q.key, q.min]));
        const did = f >= 60;
        update(1 / 60, {p, s: st.s, rows: did ? 1 : 0, on: did, ready: true, row: did && f < 300 && e.columns.length ? e.measure(st.p, st.s, () => 0.4, 0) : undefined}, f / 60);
        parts.forEach((o, n) => {
          const sig = `${o.position.x.toFixed(3)},${o.position.y.toFixed(3)},${o.rotation.x.toFixed(3)},${o.rotation.y.toFixed(3)},${o.rotation.z.toFixed(3)},${o.scale.x.toFixed(3)},${o.scale.y.toFixed(3)}`;
          expect(sig, `${e.id} bộ phận ${n} ra số vô nghĩa`).not.toMatch(/NaN|Infinity/);
          if (!first.has(n)) first.set(n, sig);
          else if (first.get(n) !== sig) moved.add(String(n));
        });
      }
      // hiệu ứng chỉ gồm hạt/sóng/đèn (không có phần động Blender): chỉ cần chạy sạch
      const animatedParts = [...(FX_PARTS[e.id] ?? [])];
      if (animatedParts.length) expect(moved.size, `${e.id}: không bộ phận nào chuyển động`).toBeGreaterThan(0);
      // mọi vật vẽ thêm (hạt, vòng sóng, đèn) cũng không được có toạ độ vô nghĩa
      root.traverse((o) => {
        expect(Number.isFinite(o.position.x + o.position.y + o.position.z), `${e.id} có vật vẽ thêm lỗi toạ độ`).toBe(true);
      });
    });
  }

  it('kim đồng hồ chỉ đúng số ghi vào bảng; khóa K mở thì kim về vạch 0 (bài Ohm)', () => {
    const e = PHYS_EXPERIMENTS.find((x) => x.id === 'OHM_LAW')!;
    const st = initialPhys(e);
    const parts = new Map<number, THREE.Object3D>([[1, new THREE.Group()], [2, new THREE.Group()]]);
    const update = BENCH_FX.OHM_LAW({e, root: new THREE.Group(), part: (n) => parts.get(n), choiceNum: () => 1});
    const row = e.measure(st.p, st.s, () => 0.4, 0);
    for (let f = 0; f < 240; f++) update(1 / 60, {p: st.p, s: st.s, rows: 1, on: true, ready: true, row}, f / 60);
    // thang ampe kế 0–0,3 A quét 90°: kim dựng thẳng = 0,15 A
    const [lo, hi] = METERS.OHM_LAW[1];
    const shown = lo + ((METER_SWEEP / 2 - parts.get(1)!.rotation.z) / METER_SWEEP) * (hi - lo);
    expect(shown).toBeCloseTo(row.I, 2);
    expect(row.I).toBeCloseTo(st.p.U / 47, 2);
    for (let f = 0; f < 240; f++) update(1 / 60, {p: st.p, s: st.s, rows: 1, on: false, ready: true, row}, 4 + f / 60);
    expect(parts.get(1)!.rotation.z).toBeCloseTo(METER_SWEEP / 2, 1);
    expect(parts.get(2)!.rotation.z).toBeCloseTo(METER_SWEEP / 2, 1);
  });

  it('rơi tự do chạy theo thời gian thật: trụ thép tới cổng quang đúng lúc t = √(2h/g)', () => {
    const e = PHYS_EXPERIMENTS.find((x) => x.id === 'FREE_FALL_G')!;
    const st = initialPhys(e);
    const ball = new THREE.Group();
    const gate = new THREE.Group();
    const mv = BENCH_MOVES.FREE_FALL_G[0];
    const slider = e.sliders[0];
    const gy = mv.a + ((mv.b - mv.a) * (st.p.h - slider.min)) / (slider.max - slider.min);
    const update = BENCH_FX.FREE_FALL_G({e, root: new THREE.Group(), part: (n) => (n === 2 ? ball : gate), choiceNum: () => 1});
    const tReal = Math.sqrt((2 * st.p.h) / 9.79);
    let hit = -1;
    for (let f = 0; f < 600 && hit < 0; f++) {
      ball.position.set(0, 1.95, -0.2);
      gate.position.set(0, gy, 0);
      update(1 / 600, {p: st.p, s: st.s, rows: f < 10 ? 0 : 1}, f / 600);
      if (f >= 10 && ball.position.y <= gy) hit = (f - 10) / 600;
    }
    expect(hit).toBeGreaterThan(0);
    expect(Math.abs(hit - tReal)).toBeLessThan(0.01);
  });

  it('bài kéo–thả vật (BENCH_PULL): vật kéo là phần động tự do có trong tệp mô hình, hướng kéo đã chuẩn hoá, tầm kéo hợp lí', () => {
    for (const [id, pl] of Object.entries(BENCH_PULL)) {
      if (!PHYS_EXPERIMENTS.some((x) => x.id === id)) continue; // bài Sinh kiểm trong benchMotionBio.test.ts
      expect(FX_PARTS[id]?.includes(pl.n), `${id}: vật ${pl.n} phải là phần động tự do của hiệu ứng`).toBe(true);
      expect(nodes.has(`Mov_${id}_${pl.n}`), `Mov_${id}_${pl.n}`).toBe(true);
      expect(Math.hypot(...pl.dir), id).toBeCloseTo(1, 5);
      expect(pl.max).toBeGreaterThan(0.2);
      expect(pl.max).toBeLessThan(1.5);
    }
  });
});
