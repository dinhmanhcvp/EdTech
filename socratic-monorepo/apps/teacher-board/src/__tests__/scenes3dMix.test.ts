import {readFileSync, statSync} from 'node:fs';
import {join} from 'node:path';
import {describe, expect, it, vi} from 'vitest';
import * as THREE from 'three';
import {BLENDER6_SCENES, CUP, FLASK, LIP, pourAngle, tilted} from '../engines/families/Scenes3DBlender6';
import {setLine, type Kit} from '../engines/families/Stage3D';
import {initialP, initialS} from '../engines/families/Controls';
import {drawnScene} from '../utils/drawn';
import type {Fig} from '../utils/drawn/mech';
import {PRESETS} from '../utils/presets';
import {veilText} from '../utils/problem/veil';
import {LineMaterial} from 'three/examples/jsm/lines/LineMaterial.js';
import {LineSegments2} from 'three/examples/jsm/lines/LineSegments2.js';
import {LineSegmentsGeometry} from 'three/examples/jsm/lines/LineSegmentsGeometry.js';

const root = join(__dirname, '../..');
/** bộ dụng cụ giả, gom mọi chữ cảnh định hiện */
function kitOf(said: string[]): Kit {
  return {
    scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(), controls: {target: new THREE.Vector3()}, night: false,
    line: (color: string, width: number, pts?: number[], segments = false) => {
      const o = new LineSegments2(new LineSegmentsGeometry(), new LineMaterial({color, linewidth: width})) as ReturnType<Kit['line']>;
      o.userData.poly = !segments;
      if (pts) setLine(o, pts);
      return o;
    },
    label: () => (_at: unknown, _par: unknown, text?: string) => void (text && said.push(text)),
    caption: (x: string) => void said.push(x),
    say: (x: string) => (said.push(x), x),
    drag: () => () => undefined, set: () => undefined, pick: () => undefined,
  } as unknown as Kit;
}

describe('cảnh 3D pha dung dịch và nhiễm sắc thể', () => {
  it('tệp mô hình: đủ mọi bộ phận cảnh lắp vào, không quá 700 KB', () => {
    const b = readFileSync(join(root, 'public/models/board-parts6.glb'));
    const names = (JSON.parse(b.toString('utf8', 20, 20 + b.readUInt32LE(12))) as {nodes: {name: string}[]}).nodes.map((n) => n.name);
    const src = readFileSync(join(root, 'src/engines/families/Scenes3DBlender6.tsx'), 'utf8');
    const used = [...src.matchAll(/(?:get|add)\('(\w+)'/g)].map((m) => m[1]).filter((n) => n !== 'Bottle');
    expect(used.length).toBeGreaterThan(14);
    for (const n of used) expect(names, n).toContain(n);
    // cảnh tự đặt cỡ theo khối lượng: tệp mang sẵn tỉ lệ thu nhỏ thì đống chất rắn biến mất
    expect(b.toString('utf8', 20, 20 + b.readUInt32LE(12))).not.toContain('"scale"');
    expect(statSync(join(root, 'public/models/board-parts6.glb')).size).toBeLessThan(700 * 1024);
  });
  it('lòng cốc, lòng bình nằm trong thành dụng cụ của mô hình', () => {
    const py = readFileSync(join(root, '../../tools/lab-models/board_parts6.py'), 'utf8');
    const outer = (k: string) => [...new RegExp(`^${k} = \\[(.*)\\]`, 'm').exec(py)![1].matchAll(/\(([\d.]+), ([\d.]+)\)/g)].map((m) => [Number(m[1]), Number(m[2])]);
    for (const [k, t] of [['BEAKER', CUP], ['FLASK', FLASK]] as const)
      for (let y = 0.1; y < 0.78; y += 0.04) {
        const pts = outer(k);
        const i = pts.findIndex((q) => q[1] >= y);
        const r = pts[i - 1][0] + ((pts[i][0] - pts[i - 1][0]) * (y - pts[i - 1][1])) / (pts[i][1] - pts[i - 1][1]);
        expect(t.rAt(y), `${k} y=${y}`).toBeLessThan(r - 0.008);
        expect(t.rAt(y), `${k} y=${y}`).toBeGreaterThan(r - 0.045);
      }
  });
  it('mực nước đúng thể tích; cốc nghiêng thì mặt thoáng vừa chạm mỏ rót', () => {
    expect(CUP.at(CUP.full / 2)).toBeCloseTo(0.42, 1);
    expect(tilted(0.5, 0)).toBeCloseTo(CUP.at(CUP.full / 2), 1);
    for (const f of [0.1, 0.4, 0.8]) {
      const a = pourAngle(f);
      expect(tilted(f, a)).toBeCloseTo(LIP[1] * Math.cos(a) - LIP[0] * Math.sin(a), 1);
    }
    expect(pourAngle(0.1)).toBeGreaterThan(pourAngle(0.8));
  });
  it('mở từ đề: nồng độ, tỉ lệ giao tử tính ra không lộ trong chữ của cảnh', () => {
    const said: string[] = [];
    const d = PRESETS.CHEM_SOLUTION_MIX.data as Parameters<typeof initialP>[0];
    const step = BLENDER6_SCENES.CHEM_SOLUTION_MIX.setup(kitOf(said));
    for (const mode of ['tan', 'dm', 'loang', 'loangPt', 'tron', 'tronPt']) for (const t of [0, 3, 8]) step({p: initialP(d), t, s: {...initialS(d), mode}});
    const shown = said.map((x) => veilText(x, [])).join(' | ');
    expect(said.join()).toContain('13,79%');
    expect(shown).not.toMatch(/\d\s*(%|mol|M\b)/);

    const clock = vi.spyOn(performance, 'now');
    for (const fig of [{kind: 'linkage', num: {f: 20}, p1: 'AB/ab', letters: ['A', 'B'], sex: ['cái']}, {kind: 'linkage3', num: {d1: 10, d2: 20, c: 0.5}, letters: ['A', 'B', 'D']}] as unknown as Fig[]) {
      const g: string[] = [];
      const data = drawnScene(fig);
      let ms = 0;
      clock.mockImplementation(() => ms);
      const run = BLENDER6_SCENES[fig.kind === 'linkage' ? 'DRAWN_LINKAGE' : 'DRAWN_LINKAGE3'].setup(kitOf(g));
      for (; ms < 14000; ms += 50) run({p: initialP(data), t: 0, s: {...initialS(data), fig: JSON.stringify(fig)}});
      const names = [...new Set(g)].filter((x) => /^[A-Za-z]{2,3} /.test(x));
      expect(names, fig.kind).toHaveLength(4);
      for (const x of names) expect(veilText(x, []), x).toMatch(/\?%$/);
    }
    clock.mockRestore();
  });
});
