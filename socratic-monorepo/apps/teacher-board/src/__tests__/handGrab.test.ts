import {curveGripAt, curveParamAt, solveCurveParam} from '../engines/families/CurveLab';
import type {CurveData, P} from '../utils/presets/types';
// Bàn tay cầm vật của mô hình trên bảng phấn: trúng vật thì cầm, trượt thì về cách cũ, tay tì thì trả về
import {afterEach, describe, expect, it, vi} from 'vitest';
import {handBus, handGrab, type GrabTarget} from '../utils/chalkFrame';
import {setChalkHold} from '../utils/chalkHold';
import {chalkHoldTarget, gripPoint, handPointTarget, solveGrip, solveGripAll, trayOptions} from '../engines/families/HandControl';
import {PRESETS} from '../utils/presets';
import {electromagnet} from '../utils/presets/electromagnetField';
import type {Grip, ProcessData, ProcessItem, SceneData} from '../utils/presets/types';
import {alongPath, solvePath, tweenAt} from '../engines/families/ProcessSteps';
import {initialP, initialS} from '../engines/families/Controls';
import * as THREE from 'three';
import {SCENES} from '../engines/families/Scenes3D';
import {LineMaterial} from 'three/examples/jsm/lines/LineMaterial.js';
import {LineSegments2} from 'three/examples/jsm/lines/LineSegments2.js';
import {LineSegmentsGeometry} from 'three/examples/jsm/lines/LineSegmentsGeometry.js';
import {setLine, type Grab3, type Kit} from '../engines/families/Stage3D';

const W = window.innerWidth;
const H = window.innerHeight;
const at = (x: number, y: number, down = true) => ({u: x / W, v: y / H, down});

function target(cx: number, cy: number) {
  const log: string[] = [];
  const t: GrabTarget = {
    hit: (x, y) => (Math.hypot(x - cx, y - cy) < 50 ? Math.hypot(x - cx, y - cy) : null),
    start: () => log.push('start'),
    move: (x) => log.push(`move ${Math.round(x)}`),
    end: () => log.push('end'),
    cancel: () => log.push('cancel'),
  };
  return {t, log};
}

const offs: (() => void)[] = [];
afterEach(() => offs.splice(0).forEach((f) => f()));

describe('handGrab', () => {
  it('tay đặt trúng vật: cầm, kéo theo, nhả; cách cũ không nhận lượt đó', () => {
    const {t, log} = target(100, 100);
    offs.push(handGrab.add(t));
    const old = vi.fn();
    offs.push(handBus.subscribe(old));
    handBus.publish(at(110, 100));
    handBus.publish(at(300, 120)); // đã cầm thì đi xa vật vẫn kéo
    handBus.publish(at(300, 120, false));
    expect(log).toEqual(['start', 'move 110', 'move 300', 'end']);
    expect(old).not.toHaveBeenCalled();
    expect(handGrab.active).toBe(false);
  });
  it('đặt trượt vật: cả lượt về cách cũ, kể cả khi tay đi ngang qua vật', () => {
    const {t, log} = target(100, 100);
    offs.push(handGrab.add(t));
    const old = vi.fn();
    offs.push(handBus.subscribe(old));
    handBus.publish(at(400, 100));
    handBus.publish(at(100, 100));
    handBus.publish(at(100, 100, false));
    expect(log).toEqual([]);
    expect(old).toHaveBeenCalledTimes(3);
    // lượt sau đặt trúng thì cầm được
    handBus.publish(at(100, 100));
    expect(log).toEqual(['start', 'move 100']);
    handBus.publish(at(100, 100, false));
  });
  it('tay tì để viết: vật đang cầm trả về (cancel)', () => {
    const {t, log} = target(100, 100);
    offs.push(handGrab.add(t));
    handBus.publish(at(100, 100));
    handBus.publish({...at(100, 100, false), cancel: true});
    expect(log).toEqual(['start', 'move 100', 'cancel']);
  });
  it('hai vật: cầm vật gần tay hơn', () => {
    const a = target(100, 100);
    const b = target(140, 100);
    offs.push(handGrab.add(a.t), handGrab.add(b.t));
    handBus.publish(at(130, 100));
    expect(a.log).toEqual([]);
    expect(b.log[0]).toBe('start');
    handBus.publish(at(130, 100, false));
  });
});

describe('solveGrip', () => {
  it('nam châm điện: tay ở đâu thì lõi tới đó (kẹp trong thang)', () => {
    const data = PRESETS.PHYS_ELECTROMAGNET.data as SceneData;
    const p = {x: -14, I: 2, N: 500};
    const [x0, y0] = gripPoint(data, {...p, x: 6}, {}, 0)!;
    expect(solveGrip(data, p, {}, [x0, y0 + 40])).toBeCloseTo(6, 5);
    expect(solveGrip(data, p, {}, [-1000, y0])).toBe(-18);
  });
});

describe('hai tay trên cùng một mô hình', () => {
  // hai vật đã vẽ, mỗi vật một đại lượng riêng
  const setup = () => {
    const p: P = {a: 0, b: 0};
    const box = (x: number) => ({x0: x - 30, y0: 270, x1: x + 30, y1: 330});
    const grip = (k: string, x: number) => ({name: k, box: box(x), move: (q: {x: number}, from: {x: number}, was: Record<string, number | string>) => ({[k]: Number(was[k]) + (q.x - from.x) / 10})});
    setChalkHold({id: 'M', box: {x0: 0, y0: 200, x1: 900, y1: 400}, toInk: (x, y) => ({x, y}), grips: [grip('a', 200), grip('b', 600)]});
    offs.push(() => setChalkHold(null));
    offs.push(handGrab.add(chalkHoldTarget(() => ({id: 'M', data: {}, p, set: (k, v) => (p[k] = Number(v))}))));
    return p;
  };
  it('tay chính cầm vật a, tay thứ hai cầm vật b; không ai cầm được vật đang có tay', () => {
    const p = setup();
    handBus.publish(at(200, 300));
    handBus.publish(at(250, 300));
    expect(handGrab.take(205, 300)).toBeNull();
    const two = handGrab.take(600, 300)!;
    two.move(700, 300);
    expect(p).toEqual({a: 5, b: 10});
    handBus.publish(at(300, 300));
    expect(p).toEqual({a: 10, b: 10});
    two.cancel(); // chỉ vật của tay này trả về
    expect(p).toEqual({a: 10, b: 0});
    handBus.publish(at(300, 300, false));
    const again = handGrab.take(200, 300)!; // buông rồi thì cầm lại được
    again.end();
    expect(p.a).toBe(10);
  });
});

describe('tay tì để viết', () => {
  it('buông báo "undo": mô hình biết là tay tì, không phải thả vật', () => {
    const p: P = {a: 0};
    setChalkHold({id: 'M', box: {x0: 0, y0: 200, x1: 900, y1: 400}, toInk: (x, y) => ({x, y}), grips: [{name: 'a', box: {x0: 170, y0: 270, x1: 230, y1: 330}, move: (q, from) => ({a: q.x - from.x})}]});
    offs.push(() => setChalkHold(null));
    const held: string[] = [];
    offs.push(handGrab.add(chalkHoldTarget(() => ({id: 'M', data: {grip: {key: 'a', name: 'a'} as Grip}, p, set: (k, v) => (p[k] = Number(v)), onHold: (_, on, undo) => held.push(`${on ? 'cầm' : 'buông'}${undo ? ' undo' : ''}`)}))));
    handBus.publish(at(200, 300));
    handBus.publish(at(250, 300));
    handBus.publish({...at(250, 300, false), cancel: true});
    expect(held).toEqual(['cầm', 'buông undo']);
    expect(p.a).toBe(0);
  });
});

describe('hình phấn là chỗ cầm (chalkHold)', () => {
  // ống dây vẽ từ x = 300 tới 500 (20 px = 1 cm), lõi vẽ ở x = 100..300, tức tâm lệch −10 cm
  const setup = (half: number) => {
    const p: P = {x: -10, I: 2, N: 500};
    setChalkHold({id: 'PHYS_ELECTROMAGNET', box: {x0: 20, y0: 250, x1: 780, y1: 350}, half, value: (q) => (q.x - 400) / 20, toInk: (x, y) => ({x, y})});
    offs.push(() => setChalkHold(null));
    const data = {...(PRESETS.PHYS_ELECTROMAGNET.data as SceneData)};
    data.sliders = data.sliders!.map((q) => (q.key === 'x' ? {...q, value: -10} : q));
    offs.push(handGrab.add(chalkHoldTarget(() => ({id: 'PHYS_ELECTROMAGNET', data, p, set: (k, v) => (p[k] = Number(v))}))));
    return p;
  };
  it('đặt tay ở đầu lõi đã vẽ rồi đưa qua cuộn dây: lõi đi theo đúng tỉ lệ hình vẽ, tới giữa cuộn thì B lớn nhất', () => {
    const p = setup(5);
    handBus.publish(at(140, 300)); // cách tâm lõi 60 px = 3 cm
    expect(p.x).toBe(-10); // đặt yên: không đổi
    const B: number[] = [];
    for (let x = 160; x <= 540; x += 20) {
      handBus.publish(at(x, 300));
      B.push(electromagnet(p.N, p.I, p.x).B);
    }
    expect(p.x).toBeCloseTo(10, 6);
    const top = B.indexOf(Math.max(...B));
    expect(160 + 20 * top).toBe(340); // tay đi thêm đúng 200 px = 10 cm thì tâm lõi trùng tâm cuộn
    expect(B.slice(0, top + 1)).toEqual([...B.slice(0, top + 1)].sort((a, b) => a - b));
    handBus.publish(at(540, 300, false));
  });
  it('chỉ vẽ cuộn dây, vật thật cầm trên tay: vật ở đâu so với cuộn thì lõi ở đó', () => {
    const p = setup(0);
    handBus.publish(at(200, 300));
    expect(p.x).toBe(-10);
    handBus.publish(at(400, 300));
    expect(p.x).toBeCloseTo(0, 6);
    handBus.publish({...at(400, 300, false), cancel: true}); // hóa ra là tì tay
    expect(p.x).toBe(-10);
  });
  it('ngoài hình vẽ hoặc mô hình khác: không cầm', () => {
    const p = setup(5);
    handBus.publish(at(400, 600));
    handBus.publish(at(500, 600));
    handBus.publish(at(500, 600, false));
    expect(p.x).toBe(-10);
  });
});

/** sân khấu giả: ghi lại vật kéo được và giá trị cảnh đặt */
function kitOf() {
  const scene = new THREE.Scene();
  const drags: {obj: THREE.Object3D; spec: Parameters<Kit['drag']>[1]}[] = [];
  const sets: [string, number | string][] = [];
  const kit = {
    scene,
    camera: new THREE.PerspectiveCamera(),
    controls: {target: new THREE.Vector3(), autoRotate: false} as unknown as Kit['controls'],
    night: false,
    zUp: () => new THREE.Group(),
    line: (c: string, w: number, pts?: number[], seg = false) => {
      const o = new LineSegments2(new LineSegmentsGeometry(), new LineMaterial({linewidth: w})) as ReturnType<Kit['line']>;
      o.userData.poly = !seg;
      if (pts) setLine(o, pts);
      return o;
    },
    arrow: () => Object.assign({obj: new THREE.Group()}, {set: () => undefined}),
    label: () => () => undefined,
    caption: () => undefined,
    pick: () => undefined,
    drag: (obj: THREE.Object3D, spec: Parameters<Kit['drag']>[1]) => (drags.push({obj, spec}), () => undefined),
    card: () => () => undefined,
    callout: () => () => undefined,
    set: (k: string, v: number | string) => void sets.push([k, v]),
  } as unknown as Kit;
  return {scene, drags, sets, kit};
}
const dragsOf = (id: string) => {
  const k = kitOf();
  SCENES[id]?.setup(k.kit);
  return k;
};

describe('mọi mô hình có vật cầm', () => {
  const ids = Object.keys(PRESETS).filter((id) => (PRESETS[id].data as SceneData | undefined)?.grip);
  it('mọi mô hình trên bảng đều có vật để cầm', () => {
    const none = Object.entries(PRESETS).filter(([id, spec]) => {
      const d = spec.data as unknown as Record<string, unknown> | undefined;
      switch (spec.family as string) {
        case 'CHEM_BENCH': // bài của phòng thực hành: cầm bằng camera
        case 'PHYS_BENCH':
        case 'TABLE_LAB': // kính lúp
        case 'CURVE_LAB': // vạch con trỏ và các đường
        case 'ANATOMY_FLOW': // tay chỉ bộ phận / xoay cơ quan
          return false;
        case 'PROCESS_STEPS':
        case 'FEEDBACK_SYSTEM':
          return !d?.hold;
        case 'TRIAL_LAB':
          return !d?.holdName;
        default:
          return !d?.grip && !dragsOf(id).drags.length;
      }
    });
    expect(none.map(([id]) => id)).toEqual([]);
  });
  // vài giá trị của mỗi vật (kể cả vật phụ), ở đúng nội dung có vật đó
  const cases = ids.flatMap((id) => {
    const g = (PRESETS[id].data as SceneData).grip!;
    return [g, ...(g.alt ?? [])].map((q) => [`${id} · ${q.name ?? q.key}`, id, q] as [string, string, Grip]);
  });
  it.each(cases)('%s: vật có trên hình; tay đặt đúng chỗ vật ứng với v thì ra lại v', (_n, id, g) => {
    const data = PRESETS[id].data as SceneData;
    const s: Record<string, string> = {...initialS(data as never), ...({BIO_SCALE_CELL_TYPES: {mode: 'sv'}} as Record<string, Record<string, string>>)[id]};
    if (g.when && !g.when[1].includes(s[g.when[0]])) s[g.when[0]] = g.when[1][0];
    // đại lượng chỉ có ở một nội dung (công tắc, lựa chọn) thì mở nội dung đó
    const p = {...initialP(data as never)};
    for (const q of data.toggles ?? []) if (gripPoint(data, p, s, 0, g) === null) p[q.key] = 1;
    const at = (o: Record<string, number | string>) => {
      const np = {...p};
      const ns = {...s};
      for (const [k, v] of Object.entries(o)) typeof v === 'number' ? (np[k] = v) : (ns[k] = v);
      return gripPoint(data, np, ns, 0, g);
    };
    expect(gripPoint(data, p, s, 0, g)).not.toBeNull();
    const sl = (k?: string) => data.sliders?.find((q) => q.key === k);
    const val = (k: string, f: number) => Math.round(((sl(k)!.max - sl(k)!.min) * f) / sl(k)!.step) * sl(k)!.step + sl(k)!.min;
    const wants: Record<string, number | string>[] = sl(g.key)
      ? [0.25, 0.7].map((f) => ({[g.key]: val(g.key, f), ...(g.key2 ? {[g.key2]: val(g.key2, 1 - f)} : {})}))
      : trayOptions(data, g).map(([v]) => ({[g.key]: v}));
    expect(wants.length).toBeGreaterThan(1);
    let tried = 0;
    for (const w of wants) {
      const pt = at(w);
      if (!pt) continue;
      tried++;
      const got = solveGripAll(data, p, s, pt, 0, g);
      if (!sl(g.key)) expect(got).toEqual(w);
      // cùng chỗ trên hình (vài px) — không đòi đúng số khi hai giá trị cho cùng một hình
      const back = at(got)!;
      expect(Math.hypot(back[0] - pt[0], back[1] - pt[1])).toBeLessThan(4);
    }
    expect(tried).toBeGreaterThan(0);
    // chỗ vẽ vòng cam phải nằm trong hình
    const [x, y] = g.show?.(p, s, 0) ?? gripPoint(data, p, s, 0, g)!;
    expect(x).toBeGreaterThanOrEqual(0);
    expect(x).toBeLessThanOrEqual(g.tray ? 560 : data.viewBox[0]);
    expect(y).toBeGreaterThanOrEqual(0);
    expect(y).toBeLessThanOrEqual(g.tray ? 200 : data.viewBox[1]);
  });
});

describe('nắm tay đặt chỗ trống (cầm từ xa)', () => {
  const far = () => {
    const {t, log} = target(100, 100);
    return {log, t: {...t, reach: () => [100, 100] as [number, number], spot: () => [100, 100] as [number, number]}};
  };
  it('tay di chuyển thì vật đi đúng quãng tay đi; cách cũ không nhận', () => {
    const {t, log} = far();
    offs.push(handGrab.add(t));
    const old = vi.fn();
    offs.push(handBus.subscribe(old));
    handBus.publish({...at(500, 300), moved: true} as never);
    expect(handGrab.holding).toBe(true);
    handBus.publish({...at(560, 300), moved: true} as never);
    handBus.publish({...at(560, 300, false), moved: true} as never);
    expect(log[0]).toBe('start');
    expect(log).toContain('move 160');
    expect(log[log.length - 1]).toBe('end');
    expect(old).not.toHaveBeenCalled();
    expect(handGrab.holding).toBe(false);
  });
  it('tay đặt yên (đang tì): chưa cầm gì', () => {
    const {t, log} = far();
    offs.push(handGrab.add(t));
    handBus.publish({...at(500, 300), moved: false} as never);
    expect(log).toEqual([]);
    expect(handGrab.holding).toBe(false);
    handBus.publish({...at(500, 300, false), moved: false} as never);
  });
  it('hóa ra là tay tì để viết: vật trả về', () => {
    const {t, log} = far();
    offs.push(handGrab.add(t));
    handBus.publish({...at(500, 300), moved: true} as never);
    handBus.publish({...at(500, 300, false), cancel: true} as never);
    expect(log[log.length - 1]).toBe('cancel');
  });
  it('mô hình từ chối (reach = null): lượt tay về cách cũ', () => {
    const {t, log} = far();
    offs.push(handGrab.add({...t, reach: () => null}));
    const old = vi.fn();
    offs.push(handBus.subscribe(old));
    handBus.publish({...at(500, 300), moved: true} as never);
    handBus.publish({...at(500, 300, false), moved: true} as never);
    expect(log).toEqual([]);
    expect(old).toHaveBeenCalled();
  });
});

describe('cầm vật của bài quá trình', () => {
  const procs = Object.entries(PRESETS).filter(([, q]) => q.family === 'PROCESS_STEPS').map(([id, q]) => [id, q.data as unknown as ProcessData] as [string, ProcessData]);
  it.each(procs)('%s: đường đi đủ bước, đưa vật dọc đường thì qua lần lượt từng bước', (_id, d) => {
    expect(d.hold).toBeTruthy();
    if (d.hold!.item) expect(d.items.some((q) => q.id === d.hold!.item)).toBe(true);
    const path = d.hold!.path;
    if (!path) return expect(d.hold!.item).toBeTruthy();
    expect(path.length).toBe(d.steps.length);
    let u = 0;
    for (let k = 0; k <= (path.length - 1) * 12; k++) {
      u = solvePath(path, u, ...alongPath(path, k / 12));
      expect(Math.abs(u - k / 12)).toBeLessThan(0.2);
    }
    for (const [x, y] of path) {
      expect(x).toBeGreaterThan(0);
      expect(x).toBeLessThan(d.viewBox[0]);
      expect(y).toBeGreaterThan(0);
      expect(y).toBeLessThan(d.viewBox[1]);
    }
  });
  it('giữa hai bước: chỗ và độ mờ nội suy, đúng bước thì trùng khung của bước', () => {
    const it0 = {id: 'a', kind: 'circle', fill: '#000', frames: [{at: 1, x: 10, y: 0}, {at: 2, x: 30, y: 40, o: 0}]} as ProcessItem;
    expect(tweenAt(it0, 0)).toBeNull();
    expect(tweenAt(it0, 0.5)).toMatchObject({x: 10, y: 0, o: 0.5});
    expect(tweenAt(it0, 1.5)).toMatchObject({x: 20, y: 20, o: 0.5});
    expect(tweenAt(it0, 2)).toMatchObject({x: 30, y: 40, o: 0});
  });
});

describe('vật kéo được của cảnh 3D Vật lí', () => {
  // cảnh 3D đã gắn vật kéo cho bảng phấn: kéo tới đúng chỗ vật đang đứng thì giá trị gần như không đổi (công thức đổi đơn vị đúng chiều)
  const IDS: [string, string, Record<string, number>?, Record<string, string>?][] = [
    ['PHYS_NEWTON_CRADLE', 'th0'],
    ['PHYS_EM_WAVE_3D', 'E0'],
    ['PHYS_EARTH_SEASONS', 'day'],
    ['PHYS_MAGNETIC_FIELD', 'v', {v: 3}],
    ['PHYS_EM_INDUCTION', 'S'],
    ['PHYS_CIRCULAR_MOTION', 'r'],
    ['PHYS_KINETIC_GAS_PARTICLES', 'V'],
    ['PHYS_STATES_OF_MATTER', 'T'],
    ['PHYS_ALPHA_SCATTERING', 'E'],
    ['PHYS_KINEMATICS_1D', 'v0'],
    ['PHYS_ELECTROMAGNET', 'x'],
    ['CHEM_ATOM_STRUCTURE', 'z'],
    ['CHEM_LIPID_SOAP', 'c'],
    ['CHEM_ELECTROLYSIS', 'I'],
    ['CHEM_POLYMER', 'n'],
    ['BIO_SCALE_CELL_TYPES', 'L', undefined, {mode: 'sv'}],
    ['BIO_BIOMOLECULES', 'lvl'],
    ['BIO_MEMBRANE_TRANSPORT', 'out'],
  ];
  it.each(IDS)('%s → %s', (id, key, over, overS) => {
    const {scene, drags, sets, kit} = kitOf();
    const data = PRESETS[id].data as SceneData;
    const p = {...initialP(data as never), ...over};
    const s = {...initialS(data as never), ...overS};
    const update = SCENES[id].setup(kit);
    update({p, t: 0, s});
    scene.updateMatrixWorld(true);
    const sl = data.sliders!.find((q) => q.key === key)!;
    let got: number | undefined;
    for (const d of drags) {
      sets.length = 0;
      d.spec.onMove(d.obj.getWorldPosition(new THREE.Vector3()));
      const hit = sets.find(([k]) => k === key);
      if (hit) got = Number(hit[1]);
    }
    expect(got, `${id}: không có vật kéo đặt ${key}`).toBeDefined();
    expect(Math.abs(got! - p[key]), `${id}: ${got} so với ${p[key]}`).toBeLessThan((sl.max - sl.min) * 0.04 + sl.step);
  });
});

// không tham số (3 bài), đường không phụ thuộc tham số (nhiệt kế), hoặc trục tự co giãn nên đường trên màn hình không đổi hình (3 bài)
const NO_DRAG = new Set(['BIO_PLANT_GROWTH', 'PHYS_NUCLEAR_BINDING', 'CHEM_BOILING_POINTS', 'PHYS_THERMOMETER', 'PHYS_RADIOACTIVE_DECAY', 'PHYS_CAPACITOR', 'PHYS_HEAT_CALORIMETRY']);
describe('tay cầm đồ thị (CURVE_LAB)', () => {
  const ids = Object.keys(PRESETS).filter((id) => PRESETS[id].family === 'CURVE_LAB');
  it('có đủ bài đồ thị', () => expect(ids.length).toBeGreaterThanOrEqual(20));
  it.each(ids)('%s: đặt tay lên vạch con trỏ thì cầm con trỏ; lên đường thì kéo đường', (id) => {
    const data = PRESETS[id].data as CurveData;
    const p: P = Object.fromEntries(data.params.map((q) => [q.key, q.value]));
    // vạch con trỏ ở 35 % bề rộng vùng vẽ (52 … 544)
    expect(curveGripAt(data, p, 0.35, 52 + 0.35 * 492 + 5, 150, 60)?.kind).toBe('cur');
    // tìm một chỗ trên một đường mà có tham số lái được: kéo tới chỗ của giá trị khác thì ra lại chỗ đó
    let tried = 0;
    for (const f of [0.15, 0.5, 0.75, 0.9])
      for (const c of data.curves) {
        const key = curveParamAt(data, p, c.id, f);
        if (!key) continue;
        tried++;
        const q = data.params.find((k) => k.key === key)!;
        for (const g of [0.2, 0.8]) {
          const v = q.min + Math.round(((q.max - q.min) * g) / (q.step || 1)) * (q.step || 1);
          const target = {...p, [key]: v};
          const curveY = (pp: P) => {
            const [x0, x1] = typeof data.xRange === 'function' ? data.xRange(pp) : data.xRange;
            const x = x0 + f * (x1 - x0);
            const [y0, y1] = typeof data.yRange === 'function' ? data.yRange(pp) : data.yRange;
            const y = Math.max(y0, Math.min(y1, c.fn(x, pp)));
            return 260 - ((y - y0) / (y1 - y0)) * 246;
          };
          const Y = curveY(target);
          if (!Number.isFinite(Y)) continue;
          const got = solveCurveParam(data, p, key, c.id, f, Y);
          expect(Math.abs(curveY({...p, [key]: got}) - Y)).toBeLessThan(3);
        }
      }
    // bài không có tham số lái được đường (chỉ có con trỏ) thì thôi
    if (!NO_DRAG.has(id)) expect(tried).toBeGreaterThan(0);
  });
});

describe('tay chỉ vào sơ đồ cơ thể', () => {
  const setup = (in3d: boolean) => {
    const log: string[] = [];
    const box = {current: {getBoundingClientRect: () => ({left: 0, top: 0, right: 400, bottom: 300})} as unknown as Element};
    const grab3 = {current: {anchor: () => null, rect: () => new DOMRect(), el: document.body, hit: () => null, inside: () => true, start: (_x: number, _y: number, o?: boolean) => log.push(`spin ${o}`), move: (x: number) => log.push(`rot ${x}`), end: () => log.push('end3'), pick: (x: number) => (x < 200 ? 'tim' : 'phoi')} as Grab3};
    const partAt = (x: number) => (x < 200 ? 'tim' : x < 380 ? 'phoi' : null);
    const t = handPointTarget(() => ({in3d, box, grab3, partAt, hover: (id) => log.push(`hov ${id}`), pick: (id) => log.push(`pick ${id}`)}));
    return {t, log};
  };
  it('ngoài hình: không nhận', () => expect(setup(false).t.hit(500, 100)).toBeNull());
  it('2D: chạm tại chỗ = chọn bộ phận dưới tay', () => {
    const {t, log} = setup(false);
    t.start(100, 100);
    t.move(105, 100);
    t.end();
    expect(log.filter((l) => l.startsWith('pick'))).toEqual(['pick tim']);
  });
  it('2D: rê sang bộ phận khác rồi nhấc = tô theo tay, chọn chỗ nhấc', () => {
    const {t, log} = setup(false);
    t.start(100, 100);
    t.move(250, 100);
    t.end();
    expect(log).toEqual(['hov tim', 'hov phoi', 'hov null', 'pick phoi']);
  });
  it('2D: nhấc tay ở chỗ trống thì không chọn; tay tì để viết thì thôi', () => {
    const a = setup(false);
    a.t.start(100, 100);
    a.t.move(390, 100);
    a.t.end();
    expect(a.log.some((l) => l.startsWith('pick'))).toBe(false);
    const b = setup(false);
    b.t.start(100, 100);
    b.t.cancel();
    expect(b.log.some((l) => l.startsWith('pick'))).toBe(false);
  });
  it('3D: rê = xoay, không chọn; chạm tại chỗ = chọn', () => {
    const a = setup(true);
    a.t.start(100, 100);
    a.t.move(160, 100);
    a.t.end();
    expect(a.log).toEqual(['spin true', 'rot 160', 'end3', 'hov null']);
    const b = setup(true);
    b.t.start(100, 100);
    b.t.end();
    expect(b.log).toEqual(['hov null', 'pick tim']);
  });
});
