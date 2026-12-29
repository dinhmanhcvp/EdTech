/**
 * SỐ ĐO GHI TAY cạnh các cạnh của hình phẳng vẽ tay ("3", "4 cm", "2,5 cm", "a"): cụm nét chữ số nằm sát MỘT cạnh, đọc chắc, thì nắn hình cho
 * đúng tỉ lệ và in nhãn thay nét viết. Đọc không chắc hoặc bộ số không lập được hình: hình giữ như cũ, nét số ở lại trên bảng.
 * Thuần tính toán (không React/DOM).
 */
import {fitLengths, givenLengths, lengthMarks} from './geoLengths';
import {buildScene, renderScene, type GeoScene} from './geometryProblem';
import {applyDefs, fitSceneToBox} from './geoTools';
import {placeOnInk} from './sketchFigure';
import {frameStrokes} from './sketchSolid';
import {bboxOfStrokes, recognizeLocal} from './inkConvert';
import {classify} from './inkRecognizer';
import type {Stroke} from './lassoGeometry';

type Pt = {x: number; y: number};
const LABEL = /^(?:(?:[1-9]\d*(?:,\d+)?|0,\d*[1-9]\d*)a?|a)$/;

/** gộp các nét nhỏ đứng sát nhau thành từng cụm chữ */
function clusters(strokes: Stroke[]): Stroke[][] {
  let groups = strokes.map((s) => [s]);
  const near = (a: Stroke[], b: Stroke[]) => {
    const [p, q] = [bboxOfStrokes(a), bboxOfStrokes(b)];
    const h = Math.max(p.y1 - p.y0, q.y1 - q.y0, 16);
    return Math.max(q.x0 - p.x1, p.x0 - q.x1) < 0.8 * h && Math.max(q.y0 - p.y1, p.y0 - q.y1) < 0.4 * h;
  };
  for (let i = 0; i < groups.length; i++)
    for (let j = i + 1; j < groups.length; j++)
      if (near(groups[i], groups[j])) {
        groups[i] = [...groups[i], ...groups[j]];
        groups.splice(j, 1);
        j = i; // cụm đã to ra: xét lại từ đầu
      }
  return groups;
}

/** nét khép kín: hai đầu gần nhau */
function closed(s: Stroke): boolean {
  const b = bboxOfStrokes([s]);
  const [p, q] = [s.points[0], s.points[s.points.length - 1]];
  return Math.hypot(p.x - q.x, p.y - q.y) < 0.3 * (b.y1 - b.y0);
}
/** nét khép kín tròn đều: số 0 */
function isOval(s: Stroke): boolean {
  const b = bboxOfStrokes([s]);
  const [rx, ry] = [(b.x1 - b.x0) / 2, (b.y1 - b.y0) / 2];
  if (rx < 0.3 * ry || !closed(s)) return false;
  return s.points.reduce((t, k) => t + Math.abs(Math.hypot((k.x - b.x0 - rx) / rx, (k.y - b.y0 - ry) / ry) - 1), 0) / s.points.length < 0.18;
}

/** các nét chồng nhau theo chiều ngang là một chữ (vạch của số 4, 7, nét trên của số 5, hai vòng của số 8) */
function letters(g: Stroke[]): Stroke[][] {
  const out: Stroke[][] = [];
  for (const s of [...g].sort((a, b) => bboxOfStrokes([a]).x0 - bboxOfStrokes([b]).x0)) {
    const last = out[out.length - 1];
    const [p, q] = [last && bboxOfStrokes(last), bboxOfStrokes([s])];
    // cuống số 9 chỉ chạm mép vòng tròn của nó
    const stem = p && q.x1 - q.x0 < 0.3 * (q.y1 - q.y0) && closed(last[0]) && p.x1 - q.x0 > -0.15 * (p.y1 - p.y0) && (p.y1 - p.y0) < 0.8 * (q.y1 - q.y0);
    if (p && (stem || p.x1 - q.x0 > 0.35 * Math.min(p.x1 - p.x0, q.x1 - q.x0))) last.push(s);
    else out.push([s]);
  }
  return out;
}

/** hai chữ số khác nhau mà điểm sát nhau thì coi như không đọc được */
const CLOSE = 0.006;
/** một chữ, chỉ xét trong bảng `among`; null khi không giống chữ nào, hoặc giống hai chữ như nhau */
function letter(g: Stroke[], among: RegExp): string | null {
  const all = classify(g.map((s) => s.points), 99);
  // giống 9, q, y mà hai nét không nét nào khép vòng: số 4 hở đầu
  if (among.test('4') && g.length === 2 && /[9qyY]/.test(all[0]?.ch) && !g.some(closed)) return '4';
  // chân hẹp như một cuống thì chỉ có thể là 1, 4, 7, 9
  const b = bboxOfStrokes(g);
  const foot = g.flatMap((s) => s.points).filter((p) => p.y > b.y1 - 0.3 * (b.y1 - b.y0)).map((p) => p.x);
  const thin = Math.max(...foot) - Math.min(...foot) < 0.5 * (b.x1 - b.x0);
  const [one, two] = all.filter((c) => among.test(c.ch) && !(thin && /[023568]/.test(c.ch)));
  if (among.test('0') && g.length === 1 && isOval(g[0])) return '0';
  return one && one.cost < all[0].cost + 0.06 && one.cost < 0.17 && (!two || two.cost - one.cost > CLOSE) ? one.ch : null;
}

/**
 * Đọc một cụm thành "số [đơn vị]"; null khi không chắc. Ở cạnh hình chỉ có số đo, nên chỉ so với chữ số, "a" và chữ của đơn vị:
 * bộ đọc chung xét cả bảng chữ cái, số 9 dễ thành "q", số 6 thành "b".
 */
function readLabel(g: Stroke[]): {num: string; unit: string} | null {
  const box = bboxOfStrokes(g);
  const H = box.y1 - box.y0;
  const cells = letters(g);
  const at = cells.map(bboxOfStrokes);
  // dấu phẩy thập phân: nét ngắn sát đáy
  const comma = at.findIndex((q) => q.y1 - q.y0 < 0.4 * H && q.x1 - q.x0 < 0.3 * H && q.y0 > box.y0 + 0.65 * H);
  // chữ của đơn vị và "a" thấp hơn chữ số; "d" cao bằng
  const low = (i: number) => at[i].y0 > box.y0 + 0.25 * H;
  const n = cells.length;
  const m = n > 1 && low(n - 1) && letter(cells[n - 1], /^[acm]$/) === 'm' ? n - 1 : n;
  const c = m < n && m > 1 && (low(m - 1) ? letter(cells[m - 1], /^[acm]$/) : letter(cells[m - 1], /^[0-9d]$/));
  const end = c && /[cmd]/.test(c) ? m - 1 : m;
  const unit = m === n ? '' : end < m ? `${c}m` : 'm';
  const num = cells.slice(0, end).map((s, i) => (i === comma ? ',' : letter(s, i === end - 1 ? /^[0-9a]$/ : /^\d$/)));
  const text = num.join('');
  return num.every(Boolean) && LABEL.test(text) ? {num: text, unit} : null;
}

/** cạnh mà cụm chữ đứng sát khoảng giữa (không phải ở đỉnh, không cắt ngang cạnh như vạch đánh dấu); null nếu không rõ cạnh nào */
function sideOf(g: Stroke[], sides: [string, string][], at: Record<string, Pt>, reach: number): [string, string] | null {
  const b = bboxOfStrokes(g);
  const c = {x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2};
  const ds = sides
    .map((s) => {
      const [p, q] = [at[s[0]], at[s[1]]];
      const [dx, dy] = [q.x - p.x, q.y - p.y];
      const L2 = dx * dx + dy * dy || 1;
      const t = ((c.x - p.x) * dx + (c.y - p.y) * dy) / L2;
      const u = Math.min(1, Math.max(0, t));
      const off = g.flatMap((k) => k.points).map((r) => ((r.x - p.x) * dy - (r.y - p.y) * dx) / Math.sqrt(L2));
      // nhãn dài ("2,5 cm") cạnh một cạnh đứng: tính từ mép chữ, đừng tính từ giữa
      const half = (Math.abs(dy) * (b.x1 - b.x0) + Math.abs(dx) * (b.y1 - b.y0)) / 2 / Math.sqrt(L2) - 14;
      return {s, t, d: Math.max(0, Math.hypot(c.x - p.x - u * dx, c.y - p.y - u * dy) - Math.max(0, half)), cross: Math.min(...off) < -4 && Math.max(...off) > 4};
    })
    .sort((a, z) => a.d - z.d);
  const [best, next] = ds;
  return best && best.d <= reach && best.t > 0.2 && best.t < 0.8 && !best.cross && (!next || next.d > 1.25 * best.d) ? best.s : null;
}

export interface InkLengths {
  scene: GeoScene;
  at?: Pt;
  /** nét bị thay bằng hình (nét số không dùng được thì không nằm trong này) */
  replace: Set<string>;
}

/** `scene`, `at`: hình sắp đặt lên bảng thay các nét `ink`. Không có nét số nào cạnh cạnh thì trả nguyên như nhận vào. */
export function inkLengths(scene: GeoScene, at: Pt | undefined, ink: Stroke[]): InkLengths {
  const same: InkLengths = {scene, at, replace: new Set(ink.map((s) => s.id))};
  const names = /(?<![\p{L}'])(?:[A-Z]'?){3,8}(?![\p{L}'])/u.exec(scene.title)?.[0].match(/[A-Z]'?/g) ?? [];
  if (scene.dim !== 2 || !at || !names.length || !names.every((n) => scene.pts[n])) return same;
  const frame = frameStrokes(ink);
  const small = ink.filter((s) => !frame.includes(s));
  if (!small.length) return same;
  // đỉnh hình trên bảng = đỉnh cảnh ép vào khung của các nét hình (khung cả vùng viết thì bị số làm phình ra); hình có đường tròn: theo chỗ đặt
  const verts = renderScene(scene).verts;
  const xy = scene.order.map((n, i) => [n, verts[i]] as const).filter(([, v]) => v);
  const [xs, ys] = [xy.map(([, v]) => v.x), xy.map(([, v]) => v.y)];
  const [x0, y0] = [Math.min(...xs), Math.min(...ys)];
  const [w, h] = [Math.max(...xs) - x0, Math.max(...ys) - y0];
  const box = bboxOfStrokes(frame);
  const fit = !scene.circles?.length && w > 0 && h > 0;
  const anchors: Record<string, Pt> = Object.fromEntries(xy.map(([n, v]) => [n, fit ? {x: box.x0 + ((v.x - x0) / w) * (box.x1 - box.x0), y: box.y0 + ((v.y - y0) / h) * (box.y1 - box.y0)} : {x: v.x + at.x, y: v.y + at.y}]));

  const sides = names.map((n, i) => [n, names[(i + 1) % names.length]] as [string, string]);
  const reach = Math.max(45, 0.18 * Math.hypot(box.x1 - box.x0, box.y1 - box.y0));
  const found = clusters(small).flatMap((g) => {
    const side = sideOf(g, sides, anchors, reach);
    return side ? [{g, side, read: readLabel(g)}] : [];
  });
  if (!found.length) return same;
  // còn một cụm cạnh cạnh mà không đọc chắc (hay một cạnh có hai cụm): không đoán trên nửa bộ số; riêng chữ cái tên điểm thì bỏ qua
  const sure = found.every((f) => (f.read ? found.filter((o) => o.side === f.side).length === 1 : /^[A-Z]'?$/.test(recognizeLocal(f.g).lines[0]?.latex ?? '')));
  const good = sure ? found.filter((f) => f.read) : [];
  const text = good.map((f) => `${f.side.join('')} = ${f.read!.num} ${f.read!.unit}`).join('; ');
  const letters = new Set(good.map((f) => f.read!.num.includes('a')));
  const read = letters.size === 1 ? givenLengths(text) : []; // lẫn số với "a": không so tỉ lệ được
  const given = read.length === good.length ? read : []; // rơi mất số nào thì thôi cả bộ

  const solve = (sc: GeoScene): GeoScene | null => {
    const moved = fitLengths(sc.pts, names, given, '', sc.title);
    const out = moved ? applyDefs({...sc, pts: {...sc.pts, ...moved}}) : sc;
    const ok = given.every((g) => Math.abs(Math.hypot(out.pts[g.a][0] - out.pts[g.b][0], out.pts[g.a][1] - out.pts[g.b][1]) - g.v) < 1e-3 * g.v);
    return ok ? out : null;
  };
  let solved = given.length ? solve(scene) : null;
  // tam giác vẽ ẩu bị đoán là cân / đều / vuông mà số đo nói khác: số đo người viết thắng
  if (!solved && given.length && names.length === 3 && !scene.circles?.length && !scene.aux.length && /cân|đều|vuông/u.test(scene.title)) {
    const plain = buildScene(`tam giác ${names.join('')}, ${names.map((n) => `${n}(${scene.pts[n][0].toFixed(4)};${scene.pts[n][1].toFixed(4)})`).join(', ')}`).scene;
    solved = plain && solve(plain);
  }
  // cỡ và chỗ đặt theo nét hình, không theo vùng có cả chữ số
  const settle = (sc: GeoScene) => placeOnInk(fit ? fitSceneToBox(sc, box.x1 - box.x0, box.y1 - box.y0) : sc, anchors);
  const used = new Set(solved ? good.flatMap((f) => f.g.map((s) => s.id)) : []);
  for (const f of found) for (const s of f.g) if (!used.has(s.id)) same.replace.delete(s.id);
  const placed = settle(solved ? {...solved, lengths: lengthMarks(given, (n) => !!solved!.pts[n]), rigid: true} : scene);
  return {scene: placed.scene, at: placed.origin, replace: same.replace};
}
