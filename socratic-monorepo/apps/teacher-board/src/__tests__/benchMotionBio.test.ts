import {readFileSync} from 'fs';
import {join} from 'path';
import * as THREE from 'three';
import {describe, expect, it} from 'vitest';
import {BENCH_FX, type FxCtx} from '../engines/families/benchMotion';
import {BIO_FX, BIO_FX_PARTS} from '../engines/families/benchMotionBio';
import {LAB_ALIAS} from '../engines/families/labLessons';
import {BENCH_MOVES} from '../utils/lab/hands/benchMoves';
import {MERGED} from '../utils/lab/hands/benchPick';
import {BIO_EXPERIMENTS} from '../utils/lab/bio/experiments';
import {initialPhys} from '../utils/lab/phys/engine';

const nodes = (() => {
  const b = readFileSync(join(__dirname, '../../public/models/bench-bio.glb'));
  const json = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString('utf8')) as {nodes: {name: string}[]};
  return new Set(json.nodes.map((n) => n.name));
})();

/** chạy hiệu ứng của một bài `frames` khung hình ở trạng thái `s`/`p` cho trước; trả chữ kí vị trí của mọi phần động và mọi vật vẽ thêm */
function run(id: string, patch: {p?: Record<string, number>; s?: Record<string, string>} = {}, frames = 480, measured = true) {
  const e = BIO_EXPERIMENTS.find((x) => x.id === id)!;
  const parts = new Map<number, THREE.Object3D>();
  for (const n of new Set([...(BIO_FX_PARTS[id] ?? []), ...(BENCH_MOVES[id] ?? []).map((m) => m.n)])) parts.set(n, new THREE.Group());
  const root = new THREE.Group();
  const st = initialPhys(e);
  const p = {...st.p, ...patch.p};
  const s = {...st.s, ...patch.s};
  const L = measured ? {p, s, rows: 1, row: e.measure(p, s, () => 0.5, 0) as Record<string, number>} : {p, s, rows: 0};
  const ctx: FxCtx = {e, root, part: (n) => parts.get(n), choiceNum: () => 1};
  const update = BIO_FX[id](ctx);
  const sig = () => {
    const out: string[] = [];
    parts.forEach((o) => out.push([o.position.x, o.position.y, o.position.z, o.rotation.z, o.scale.x, o.scale.y, o.visible ? 1 : 0].map((v) => Number(v).toFixed(3)).join(',')));
    root.traverse((o) => {
      const m = o as THREE.InstancedMesh;
      out.push([o.position.x, o.position.y, o.position.z, o.rotation.z, o.scale.y, o.visible ? 1 : 0].map((v) => Number(v).toFixed(3)).join(','));
      if (m.isInstancedMesh) out.push(Array.from(m.instanceMatrix.array).map((v) => v.toFixed(2)).join(','));
      const mat = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
      if (mat?.color) out.push(mat.color.getHexString() + (mat.opacity ?? 1).toFixed(2));
    });
    return out.join('|');
  };
  for (let f = 0; f < frames; f++) {
    for (const o of parts.values()) {
      o.position.set(0, 0, 0);
      o.rotation.set(0, 0, 0);
      o.scale.set(1, 1, 1);
    }
    update(1 / 60, L, f / 60);
    if (f % 10) continue; // ghi chữ kí cả cảnh khá nặng: soi mỗi 10 khung
    const now = sig();
    expect(now, `${id} ra số vô nghĩa ở khung ${f}`).not.toMatch(/NaN|Infinity/);
  }
  return {last: sig()};
}

describe('bài thực hành Sinh học: hiệu ứng chạy sạch và phản ứng theo lựa chọn của bài', () => {
  it('mọi bài SGK Sinh (trừ bài đã gộp) đều có hiệu ứng; không trùng mã với bài Lí; phần động có trong tệp mô hình', () => {
    for (const e of BIO_EXPERIMENTS) {
      if (LAB_ALIAS[`BIO_LAB_${e.id}`]) continue;
      expect(BIO_FX[e.id], `${e.id} chưa có chuyển động`).toBeTypeOf('function');
      expect(BENCH_FX[e.id], `${e.id} trùng mã bài Lí`).toBeUndefined();
    }
    for (const [id, ns] of Object.entries(BIO_FX_PARTS)) for (const n of ns) expect(nodes.has(`Mov_${id}_${n}`), `Mov_${id}_${n}`).toBe(true);
    for (const id of ['ENZYME', 'YOGURT', 'SEED_RESPIRATION']) expect(nodes.has(`Mov_${id}_1`), `cần gạt ${id}`).toBe(true);
  });

  // vật thật đứng yên khi chưa ai làm gì (tiêu bản, hũ sữa chua, vòng gỗ…): chỉ đòi chạy sạch trước và sau khi đo, không đòi phải động đậy
  for (const e of BIO_EXPERIMENTS)
    it(`${e.id}: chạy 8 giây trước và sau khi đo, không lỗi, không số vô nghĩa`, () => {
      run(e.id, {}, 480, false);
      run(e.id);
    });

  it('hình phản ứng theo lựa chọn / thanh trượt: đổi điều kiện thì trạng thái cuối khác đi', () => {
    const differ = (id: string, a: Parameters<typeof run>[1], b: Parameters<typeof run>[1]) => expect(run(id, a, 600).last, `${id} không phản ứng`).not.toBe(run(id, b, 600).last);
    differ('BIOMOLECULES', {s: {sample: 'starch', reagent: 'iodine'}}, {s: {sample: 'water', reagent: 'iodine'}}); // dương tính ↔ âm tính
    differ('ENZYME', {p: {T: 37}}, {p: {T: 90}}); // enzyme biến tính: không mất màu
    differ('YOGURT', {p: {t: 0}}, {p: {t: 12}});
    differ('LEAF_STARCH', {p: {h: 0}, s: {dark: 'yes'}}, {p: {h: 8}, s: {dark: 'yes'}});
    differ('SEED_RESPIRATION', {s: {g: 'live'}}, {s: {g: 'boiled'}});
    differ('TROPISM', {p: {d: 5}, s: {grp: 'exp'}}, {p: {d: 5}, s: {grp: 'ctrl'}});
    differ('APICAL_DOMINANCE', {p: {d: 0}}, {p: {d: 28}}); // hai cây bày cạnh nhau, cùng lớn theo ngày
    differ('MODIFICATION', {p: {N: 0}}, {p: {N: 200}});
    differ('QUADRAT', {s: {site: 'A'}}, {s: {site: 'C'}});
    differ('COMMUNITY', {s: {site: 'forest'}}, {s: {site: 'rice'}});
    differ('DNA_EXTRACT', {s: {grind: 'no', lysis: 'no', filter: 'no', eth: 'warm'}}, {s: {grind: 'yes', lysis: 'yes', filter: 'yes', eth: 'cold'}});
    differ('PIGMENT', {p: {ds: 4}}, {p: {ds: 10}});
    differ('METAMORPHOSIS', {p: {d: 0}}, {p: {d: 60}});
  }, 30000);
});

describe('lựa chọn gắn với dụng cụ thật trên bàn (BENCH_PICK)', () => {
  it('mọi chốt chạm trỏ tới đúng một lựa chọn có thật của bài (Sinh hoặc Lí); bài nhiều lựa chọn không để chồng vị trí', async () => {
    const {BENCH_PICK} = await import('../utils/lab/hands/benchMoves');
    const {PHYS_EXPERIMENTS} = await import('../utils/lab/phys/experiments');
    for (const [id, picks] of Object.entries(BENCH_PICK)) {
      const e = BIO_EXPERIMENTS.find((x) => x.id === id) ?? PHYS_EXPERIMENTS.find((x) => x.id === id);
      expect(e, `${id} không phải bài SGK`).toBeTruthy();
      const at = Object.entries(picks).filter(([key]) => !MERGED[id]?.includes(key));
      for (const [key] of at) expect(e!.choices?.some((c) => c.key === key), `${id}.${key} không có trong lựa chọn của bài`).toBe(true);
      for (let i = 0; i < at.length; i++) for (let j = i + 1; j < at.length; j++) expect(Math.hypot(at[i][1][0] - at[j][1][0], at[i][1][2] - at[j][1][2]), `${id}: hai chốt quá gần nhau`).toBeGreaterThan(0.4);
    }
  });

  it('bài Sinh kéo–thả vật (BENCH_PULL): vật kéo là phần động tự do có trong tệp mô hình', async () => {
    const {BENCH_PULL} = await import('../utils/lab/hands/benchMoves');
    for (const [id, pl] of Object.entries(BENCH_PULL)) {
      if (!BIO_EXPERIMENTS.some((x) => x.id === id)) continue;
      expect(BIO_FX_PARTS[id]?.includes(pl.n), `${id}: vật ${pl.n}`).toBe(true);
      expect(nodes.has(`Mov_${id}_${pl.n}`), `Mov_${id}_${pl.n}`).toBe(true);
    }
  });
});
