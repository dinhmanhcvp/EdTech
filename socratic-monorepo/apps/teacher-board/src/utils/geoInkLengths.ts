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
const LABEL = /^(\d+(?:[.,]\d+)?a?|a)(mm|cm|dm|m)?$/;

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

/** chữ của một cụm; null khi máy đọc không chắc */
function readText(g: Stroke[]): string | null {
  const lines = recognizeLocal(g).lines;
  if (lines.length !== 1 || lines[0].confidence < (/(mm|cm|dm|m)$/.test(lines[0].latex.replace(/\s/g, '')) ? 0.65 : 0.8)) return null;
  // độ tin cậy của cả dòng không phân biệt được 5 với 6, 8: xét thêm chữ số đã chọn có hơn hẳn chữ số khác không
  const close = lines[0].symbols?.some(({ch, strokes}) => {
    const digits = /\d/.test(ch) ? classify(strokes).filter((c) => /^\d$/.test(c.ch)) : [];
    const mine = digits.find((c) => c.ch === ch);
    return !!mine && digits.some((c) => c.ch !== ch && c.cost - mine.cost < 0.006);
  });
  if (close) return null;
  return lines[0].latex.replace(/\\[,;: ]|\s/g, '').replace(/\{,\}/g, ',');
}

/** đọc một cụm thành "số [đơn vị]"; null khi không chắc */
function readLabel(g: Stroke[]): {num: string; unit: string} | null {
  const b = bboxOfStrokes(g);
  const H = b.y1 - b.y0;
  // dấu phẩy thập phân (nét ngắn sát đáy) hay bị đọc thành "1" hoặc "/" ("2,5" → "215"): tách theo nó rồi đọc hai bên
  const comma = g.find((s) => {
    const q = bboxOfStrokes([s]);
    return q.y1 - q.y0 < 0.4 * H && q.x1 - q.x0 < 0.3 * H && q.y0 > b.y0 + 0.65 * H;
  });
  let text: string | null;
  if (comma) {
    const mid = (s: Stroke) => (bboxOfStrokes([s]).x0 + bboxOfStrokes([s]).x1) / 2;
    const side = (before: boolean) => g.filter((s) => s !== comma && mid(s) < mid(comma) === before);
    const [l, r] = [side(true), side(false)];
    const [a, z] = [l.length ? readText(l) : null, r.length ? readText(r) : null];
    text = a && z && /^\d+$/.test(a) && /^\d/.test(z) ? `${a},${z}` : null;
  } else text = readText(g);
  const m = text ? LABEL.exec(text) : null;
  // độ dài 0 không có thật: đó là chữ bị đọc nhầm
  return m && !/^0+a?$/.test(m[1]) ? {num: m[1], unit: m[2] ?? ''} : null;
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
      return {s, t, d: Math.hypot(c.x - p.x - u * dx, c.y - p.y - u * dy), cross: Math.min(...off) < -4 && Math.max(...off) > 4};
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
  // một cạnh có hai cụm chữ: không biết cụm nào là số đo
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
