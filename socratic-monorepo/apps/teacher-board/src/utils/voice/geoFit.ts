/**
 * Chỉnh hình cho đúng MỌI điều kiện đề cho. Bộ đọc đề dựng khung hình (tên đỉnh, cạnh); ở đây mỗi điều kiện trong lời
 * ("góc BAC bằng 120 độ", "SC tạo với đáy góc 45 độ", "tam giác SAB đều và nằm trong mặt phẳng vuông góc với đáy") thành
 * một phương trình theo tọa độ đỉnh, giải bằng bình phương tối thiểu từ hình đang có nên hình đổi ít nhất.
 */
import {affDef, evalLength, type GeoDef, type GeoScene} from '../geometryProblem';
import {applyDefs} from '../geoTools';
import {cross, dot, len, norm, sub, type V3} from '../solids';

type Pts = Record<string, V3>;
interface Cond {
  /** lời đề, để báo khi không thỏa được */
  text: string;
  /** các phần dư, mỗi số bằng 0 khi thỏa; u = độ dài ứng với 1 đơn vị của đề */
  res: (p: Pts, u: number) => number[];
}
export interface Fitted {
  scene: GeoScene;
  /** phần lời không phải điều kiện nào ở đây hiểu được */
  rest: string[];
  /** điều kiện hiểu nhưng hình không thỏa được */
  broken: string[];
}

const P = "[A-Z]'?";
const NOT = "(?![\\p{L}'])";
const SEG = `${P}${P}${NOT}`;
const POLY = `(?:${P}){3,6}${NOT}`;
const VAL = "\\d+(?:,\\d+)?a?(?:√\\d+)?(?:\\/\\d+)?|a(?:√\\d+)?(?:\\/\\d+)?|√\\d+(?:\\/\\d+)?";
const PLANE = `(?:(?:mặt phẳng |mặt bên |mặt đáy |mặt |mp ?|tam giác )?\\(?${POLY}\\)?|(?:mặt phẳng |mặt )?đáy(?: \\(?${POLY}\\)?)?)`;
const LINE = `(?:đường thẳng |cạnh bên |cạnh |đường chéo |đoạn thẳng |đoạn )?${SEG}`;
const SHAPE = 'vuông cân|vuông|đều|cân';
const pts = (s: string): string[] => s.match(/[A-Z]'?/g) ?? [];
const RAD = Math.PI / 180;

/** các đỉnh của đáy, đỉnh chóp, đỉnh trên; hình phẳng thì `base` là đa giác */
function skeleton(sc: GeoScene, text: string) {
  const solid = /([A-Z])\.((?:[A-Z]){3,6})(?![A-Z'])/.exec(text);
  if (solid) return {base: pts(solid[2]), apex: solid[1], top: [] as string[]};
  const prism = /((?:[A-Z]){3,6})\.(?:[A-Z]')+/.exec(text);
  if (prism) return {base: pts(prism[1]), apex: null, top: pts(prism[1]).map((n) => `${n}'`)};
  const m = /(?:tứ diện|tam giác|tứ giác|hình [\p{L} ]+?|hình vuông)(?: (?:đều|vuông|cân|nhọn|tù|vuông cân))* ((?:[A-Z]){3,6})(?![\p{L}'])/u.exec(text);
  const all = m ? pts(m[1]) : [];
  if (sc.dim === 3 && all.length === 4) {
    const low = all.filter((n) => Math.abs(sc.pts[n]?.[1] ?? 1) < 1e-9);
    if (low.length === 3) return {base: low, apex: all.find((n) => !low.includes(n))!, top: [] as string[]};
  }
  return {base: all, apex: null, top: [] as string[]};
}

const unit = (a: V3): V3 => {
  const l = len(a);
  return l > 1e-9 ? ([a[0] / l, a[1] / l, a[2] / l] as V3) : [0, 0, 0];
};
const seg = (p: Pts, s: string[]) => sub(p[s[1]], p[s[0]]);
const nor = (p: Pts, s: string[]) => norm(cross(sub(p[s[1]], p[s[0]]), sub(p[s[2]], p[s[0]])));

function conditions(text: string, extra: string, sc: GeoScene, size: number): {conds: Cond[]; rest: string[]; numeric: boolean} {
  const sk = skeleton(sc, text);
  const {base, apex, top} = sk;
  const conds: Cond[] = [];
  let numeric = false;
  let t = ` ${text}, ${extra} `.replace(/đáy (?:lớn|nhỏ|bé) (?=[A-Z]{2}(?![A-Z]))/gu, '');
  const ok = (ns: string[]) => ns.every((n) => !!sc.pts[n]);
  const put = (words: string, res: Cond['res']) => conds.push({text: words.trim(), res});
  /** đọc một mẫu câu rồi gạch khỏi lời; trả false = để lại */
  const take = (src: string, f: (m: RegExpExecArray) => boolean | void) => {
    const re = new RegExp(`(?<![\\p{L}'])(?:${src})`, 'gu');
    t = t.replace(re, (...a) => {
      const m = a as unknown as RegExpExecArray;
      return f(m) === false ? a[0] : ' ‖ ';
    });
  };
  const planeOf = (s: string): string[] | null => {
    const n = pts(s.replace(/[()]/g, ''));
    const q = n.length >= 3 ? n : /đáy/.test(s) ? base : null;
    return q && q.length >= 3 && ok(q) ? q : null;
  };
  const perpLP = (l: string[], q: string[]): Cond['res'] => (p) => [1, 2].map((i) => dot(unit(seg(p, l)), unit(sub(p[q[i]], p[q[0]]))));
  const eq = (a: string[], k: number, b: string[]): Cond['res'] => (p) => [(len(seg(p, a)) - k * len(seg(p, b))) / size];
  const is = (a: string[], v: number): Cond['res'] => (p, u) => [(len(seg(p, a)) - v * u) / size];
  const right = (o: string, a: string, b: string): Cond['res'] => (p) => [dot(unit(sub(p[a], p[o])), unit(sub(p[b], p[o])))];
  const sum = (...r: Cond['res'][]): Cond['res'] => (p, u) => r.flatMap((x) => x(p, u));
  const allEq = (s: string[][]) => sum(...s.slice(1).map((x) => eq(x, 1, s[0])));
  const angle = (o: string, a: string, b: string, d: number): Cond['res'] => (p) => [dot(unit(sub(p[a], p[o])), unit(sub(p[b], p[o]))) - Math.cos(d * RAD)];
  const para = (q: string[]): Cond['res'] => (p) => [0, 1, 2].map((i) => (p[q[0]][i] + p[q[2]][i] - p[q[1]][i] - p[q[3]][i]) / size);
  const sides = (q: string[]) => q.map((n, i) => [n, q[(i + 1) % q.length]]);

  const triangle = (q: string[], word: string, at?: string): Cond['res'] | null => {
    if (word === 'đều') return allEq(sides(q));
    const o = at ?? null;
    if (!o || !q.includes(o)) return null;
    const [a, b] = q.filter((n) => n !== o);
    const c = eq([o, a], 1, [o, b]);
    return word === 'cân' ? c : word === 'vuông' ? right(o, a, b) : sum(right(o, a, b), c);
  };
  const quad = (q: string[], word: string): Cond['res'] | null => {
    const [A, B, C, D] = q;
    if (/thang/.test(word)) {
      const [ab, ad] = [Math.abs(dot(unit(seg(sc.pts, [A, B])), unit(seg(sc.pts, [D, C])))), Math.abs(dot(unit(seg(sc.pts, [A, D])), unit(seg(sc.pts, [B, C]))))];
      const [x, y, legs] = ab > ad ? [[A, B], [D, C], [[A, D], [B, C]]] : [[A, D], [B, C], [[A, B], [D, C]]];
      const par: Cond['res'] = (p) => [...cross(unit(seg(p, x)), unit(seg(p, y)))];
      return /cân/.test(word) ? sum(par, eq(legs[0], 1, legs[1]), (p) => [len(sub(p[A], p[C])) / size - len(sub(p[B], p[D])) / size]) : par;
    }
    const r: Cond['res'][] = [para(q)];
    if (/vuông|chữ nhật/.test(word)) r.push(right(A, B, D));
    if (/vuông|thoi/.test(word)) r.push(eq([A, B], 1, [A, D]));
    return sum(...r);
  };

  // ---- loại hình
  const shapeOf = (s: string) => /hình vuông|hình chữ nhật|hình thoi|hình bình hành|hình thang(?: cân)?/.exec(s)?.[0];
  const flat = base.length === 4 && ok(base) ? (shapeOf(text) ?? (/hộp chữ nhật/.test(text) ? 'chữ nhật' : /lập phương|(?:chóp|trụ) tứ giác đều/.test(text) || (/(?:chóp|trụ) (?:tứ giác )?đều|chóp đều|trụ đều/.test(text) && base.length === 4) ? 'vuông' : /hình hộp|khối hộp/.test(text) ? 'bình hành' : null)) : null;
  if (flat) put(flat, quad(base, flat)!);
  if (base.length === 3 && ok(base) && /(?:chóp|trụ) (?:tam giác )?đều|chóp đều|trụ đều|tứ diện đều/.test(text)) put('đáy là tam giác đều', triangle(base, 'đều')!);
  if (apex && sc.pts[apex] && ok(base)) {
    const legs = base.map((n) => [apex, n]);
    if (/(?:các )?mặt bên (?:đều )?là (?:các |những )?tam giác đều|tứ diện đều|tất cả các cạnh (?:đều )?bằng/.test(text)) put('các cạnh bằng nhau', allEq([sides(base)[0], ...legs]));
    else if (/chóp (?:tứ giác |tam giác |lục giác )?đều/.test(text)) put('hình chóp đều', allEq(legs));
  }
  // khối nón: đỉnh, tâm, bán kính giữ nguyên; đầu đường sinh, dây cung nằm trên đường tròn đáy
  const rim = sc.dim === 3 && /hình nón|khối nón/.test(text) ? sc.circles?.[0] : undefined;
  if (rim) {
    // "3,0" là số máy tự đặt khi đề chỉ cho góc ở đỉnh, không phải số đo của đề
    take(`bán kính(?: đáy)? (?:=|bằng|là) (?!3,0)(${VAL})(?![\\p{L}\\d'])`, (m) => {
      const v = evalLength(m[1]);
      if (v) put(m[0], (_, u) => [(rim.r - v * u) / size]);
      return !!v;
    });
    const ends = sc.order.filter((n) => Math.abs(sc.pts[n][1]) < 1e-9 && len(sub(sc.pts[n], rim.center)) > 1e-6 * size);
    const still = sc.order.filter((n) => !ends.includes(n));
    if (ends.length) put('hình nón', (p) => [...still.flatMap((n) => sub(p[n], sc.pts[n]).map((v) => v / size)), ...ends.map((n) => (len(sub(p[n], rim.center)) - rim.r) / size)]);
  }
  const cut = /chóp cụt/.test(text) && top.length > 0 && ok([...base, ...top]);
  if (cut) {
    const [lo, hi] = [sides(base), sides(top)];
    put('hai đáy đồng dạng', sum(...hi.map((e, i): Cond['res'] => (p) => [...cross(unit(seg(p, e)), unit(seg(p, lo[i]))), ...(i ? [(len(seg(p, e)) * len(seg(p, lo[0])) - len(seg(p, hi[0])) * len(seg(p, lo[i]))) / size / size] : [])])));
    if (/đều/.test(text)) put('chóp cụt đều', sum(base.length === 4 ? quad(base, 'vuông')! : triangle(base, 'đều')!, allEq(base.map((n, i) => [n, top[i]]))));
    for (const [w, e] of [['lớn', lo[0]], ['(?:nhỏ|bé)', hi[0]]] as const)
      take(`đáy ${w}(?: ${POLY})?(?: có)? cạnh(?: đáy)?(?: =| bằng)? (${VAL})(?![\\p{L}\\d'])(?: cm)?`, (m) => {
        const v = evalLength(m[1]);
        if (!v) return false;
        numeric = true;
        put(m[0], is(e, v));
      });
  }
  if (top.length && !cut && ok([...base, ...top])) {
    if (/đứng|trụ (?:tứ giác |tam giác |lục giác )?đều|chữ nhật ABCD\.|hộp chữ nhật|lập phương/.test(text)) put('cạnh bên vuông góc với đáy', perpLP([base[0], top[0]], base));
    if (/lập phương|tất cả các cạnh (?:đều )?bằng/.test(text)) put('các cạnh bằng nhau', allEq([...sides(base), [base[0], top[0]]]));
  }
  // "hình thang vuông tại A và D"
  take(`thang(?: ${POLY})? vuông tại (${P}) và (${P})`, (m) => {
    const i = base.indexOf(m[1]);
    const j = base.indexOf(m[2]);
    if (i < 0 || j < 0) return false;
    const n = base.length;
    const other = (x: number, y: number) => base[(x + (((x - y) % n) + n) % n) % n];
    put(m[0], sum(right(m[1], m[2], other(i, j)), right(m[2], m[1], other(j, i))));
  });

  // ---- mặt phẳng, hình chiếu (đứng trước vì dài hơn)
  take(`(?:và )?(?:nằm |thuộc )?trong mặt phẳng vuông góc với (${PLANE})`, (m) => {
    const face = [...text.slice(0, text.indexOf(m[0].trim())).matchAll(new RegExp(`(?:tam giác|mặt bên|mặt phẳng|mặt) \\(?(${POLY})`, 'gu'))].pop()?.[1];
    const [a, b] = [face && planeOf(face), planeOf(m[1])];
    if (!a || !b) return false;
    put(`(${face}) vuông góc với đáy`, (p) => [dot(nor(p, a), nor(p, b))]);
  });
  take(`(?:hai |các )?(?:mặt phẳng|mặt bên) \\(?(${POLY})\\)? và (?:mặt phẳng |mặt bên )?\\(?(${POLY})\\)? cùng vuông góc với (?:mặt phẳng )?(${PLANE})`, (m) => {
    const [a, b, c] = [planeOf(m[1]), planeOf(m[2]), planeOf(m[3])];
    if (!a || !b || !c) return false;
    put(m[0], (p) => [dot(nor(p, a), nor(p, c)), dot(nor(p, b), nor(p, c))]);
  });
  take(`(?:mặt phẳng|mặt bên) \\(?(${POLY})\\)? vuông góc với (${PLANE})`, (m) => {
    const [a, b] = [planeOf(m[1]), planeOf(m[2])];
    if (!a || !b) return false;
    put(m[0], (p) => [dot(nor(p, a), nor(p, b))]);
  });
  // hình chiếu của đỉnh: điểm H đã được dựng trước (xem `projections`)
  take(`hình chiếu(?: vuông góc)? của (?:điểm |đỉnh )?(${P}) (?:lên|trên|xuống) (${PLANE}) (?:là|trùng với) (?:(?:trung điểm|trọng tâm|trực tâm|tâm|điểm) )?(${P})(?:(?: của| thuộc)? (?:cạnh |đoạn |tam giác |hình [\\p{L} ]+?|đáy )*(?:${P}){0,4}${NOT})?`, (m) => {
    const q = planeOf(m[2]);
    if (!q || !ok([m[1], m[3]])) return false;
    put(m[0], perpLP([m[3], m[1]], q));
  });

  // ---- góc
  const D = '(?:(?:=|bằng|là|(?:một |1 )?góc) ?)*(\\d[\\d,]*)°';
  const deg = (s: string) => parseFloat(s.replace(',', '.'));
  const between = (A: string, B: string, d: number, words: string): boolean => {
    const isPlane = (s: string) => /đáy|phẳng|mặt(?! )/.test(s) || pts(s).length >= 3 || /^mặt/.test(s);
    // "các mặt bên cùng tạo với đáy": từng mặt, từng cạnh
    if (apex && /^(?:các|mỗi) (?:mặt|cạnh) bên$/.test(A.trim()) && ok(base)) return base.map((n, i) => between(/mặt/.test(A) ? `mặt phẳng ${apex}${n}${base[(i + 1) % base.length]}` : `${apex}${n}`, B, d, words)).every(Boolean);
    if (/^(?:các )?(?:mặt bên|cạnh bên)$/.test(A.trim()) && base.length && ok(base)) A = /mặt/.test(A) ? `mặt phẳng ${apex ?? ''}${base[0]}${base[1]}` : `${apex ?? top[0]}${base[0]}`;
    const [pa, pb] = [isPlane(A), isPlane(B)];
    const [na, nb] = [pa ? planeOf(A) : pts(A), pb ? planeOf(B) : pts(B)];
    if (!na || !nb || !ok([...na, ...nb]) || na.length < 2 || nb.length < 2) return false;
    numeric = true;
    if (pa && pb) put(words, (p) => [Math.abs(dot(nor(p, na), nor(p, nb))) - Math.cos(d * RAD)]);
    else if (pa || pb) {
      const [l, q] = pa ? [nb, na] : [na, nb];
      put(words, (p) => [Math.abs(dot(unit(seg(p, l)), nor(p, q))) - Math.sin(d * RAD)]);
    } else {
      // "hai bán kính OA và OB tạo với nhau góc 120": chung gốc thì là góc giữa hai tia
      const o = na[0] === nb[0] && d > 90 ? 1 : 0;
      put(words, (p) => [(o ? (v: number) => v : Math.abs)(dot(unit(seg(p, na)), unit(seg(p, nb)))) - Math.cos(d * RAD)]);
    }
    return true;
  };
  const THING = `(?:(?:hai |các )?(?:mặt phẳng|mặt bên|mặt)(?: \\(?${POLY}\\)?)?|${LINE}|(?:các |mỗi )?(?:cạnh bên|mặt bên)|\\(${POLY}\\)|(?:mặt )?đáy(?: \\(?${POLY}\\)?)?|(?:hai )?đường thẳng ${SEG})`;
  take(`(${SEG}) và (?:bán kính )?(${SEG}) (?:tạo|hợp) với nhau ${D}`, (m) => between(m[1], m[2], deg(m[3]), m[0]));
  take(`((?:góc ${P}${P}${P} (?:=|bằng) )+)góc (${P}${P}${P}) (?:=|bằng) (\\d[\\d,]*)°`, (m) => {
    const all = [...m[1].matchAll(/góc ((?:[A-Z]'?){3})/g)].map((x) => pts(x[1])).concat([pts(m[2])]);
    if (!ok(all.flat())) return false;
    numeric = true;
    put(m[0], sum(...all.map((q) => angle(q[1], q[0], q[2], deg(m[3])))));
  });
  take(`góc giữa (?:hai )?(${THING}) (?:và|với) (${THING}|\\(?${POLY}\\)?) ${D}`, (m) => between(m[1], m[2], deg(m[3]), m[0]));
  take(`(${THING}) (?:cùng )?(?:tạo|hợp) với (${THING}|\\(?${POLY}\\)?) ${D}`, (m) => between(m[1], m[2], deg(m[3]), m[0]));
  take(`góc (${P})(${P})(${P})${NOT} ${D}`, (m) => {
    if (!ok([m[1], m[2], m[3]])) return false;
    numeric = true;
    put(m[0], angle(m[2], m[1], m[3], deg(m[4])));
  });
  take(`góc (${P}) (lớn|nhỏ|bé) hơn góc (${P}) ${D}`, (m) => {
    const [i, j] = [base.indexOf(m[1]), base.indexOf(m[3])];
    if (i < 0 || j < 0 || !ok(base)) return false;
    numeric = true;
    const at = (p: Pts, k: number) => Math.acos(Math.max(-1, Math.min(1, dot(unit(sub(p[base[(k + 1) % base.length]], p[base[k]])), unit(sub(p[base[(k + base.length - 1) % base.length]], p[base[k]]))))));
    put(m[0], (p) => [at(p, i) - at(p, j) - (m[2] === 'lớn' ? 1 : -1) * deg(m[4]) * RAD]);
  });
  take(`góc (${P})${NOT} ${D}`, (m) => {
    const i = base.indexOf(m[1]);
    if (i < 0 || !ok(base)) return false;
    numeric = true;
    put(m[0], angle(m[1], base[(i + 1) % base.length], base[(i + base.length - 1) % base.length], deg(m[2])));
  });

  // góc nhị diện [S, CD, A]: hai nửa mặt phẳng chung cạnh CD
  take(`góc (?:phẳng )?nhị diện (?:cạnh )?\\[?(${P}),? ?(${SEG}),? ?(${P})\\]? ${D}`, (m) => {
    const [a, l, b] = [m[1], pts(m[2]), m[3]];
    if (!ok([a, ...l, b])) return false;
    numeric = true;
    const arm = (p: Pts, n: string) => {
      const [u, v] = [unit(seg(p, l)), sub(p[n], p[l[0]])];
      const k = dot(u, v);
      return unit([v[0] - k * u[0], v[1] - k * u[1], v[2] - k * u[2]]);
    };
    put(m[0], (p) => [dot(arm(p, a), arm(p, b)) - Math.cos(deg(m[4]) * RAD)]);
  });
  // ---- khoảng cách
  take(`khoảng cách từ (?:điểm |đỉnh )?(${P}) (?:đến|tới) (?:(${PLANE})|${LINE}) (?:=|bằng|là) (${VAL})(?![\\p{L}\\d'])`, (m) => {
    const v = evalLength(m[3]);
    const q = m[2] ? planeOf(m[2]) : null;
    const l = pts(m[0].split(/ (?:đến|tới) /)[1].split(/ (?:=|bằng|là) /)[0]);
    if (!v || !ok([m[1], ...l]) || (!q && l.length !== 2)) return false;
    numeric = true;
    put(m[0], (p, u) => [((q ? Math.abs(dot(sub(p[m[1]], p[q[0]]), nor(p, q))) : len(cross(sub(p[m[1]], p[l[0]]), unit(seg(p, l))))) - v * u) / size]);
  });
  take(`khoảng cách giữa (?:hai )?(?:đường thẳng )?(${SEG}) và (?:đường thẳng )?(${SEG}) (?:=|bằng|là) (${VAL})(?![\\p{L}\\d'])`, (m) => {
    const v = evalLength(m[3]);
    const [a, b] = [pts(m[1]), pts(m[2])];
    if (!v || !ok([...a, ...b])) return false;
    numeric = true;
    put(m[0], (p, u) => {
      const n = cross(seg(p, a), seg(p, b));
      const w = sub(p[b[0]], p[a[0]]);
      return [((len(n) > 1e-6 * size * size ? Math.abs(dot(w, norm(n))) : len(cross(w, unit(seg(p, a))))) - v * u) / size];
    });
  });

  // ---- tam giác nào đó đều, cân, vuông
  take(`(?:tam giác|đáy|mặt bên) (?:\\(?(${P}${P}${P})${NOT}\\)? )?(?:là )?(?:một )?(?:tam giác )?(?:(${P}${P}${P})${NOT} )?(${SHAPE})(?! góc)(?: (?:tại|ở) (${P})${NOT})?`, (m) => {
    const n = m[1] ?? m[2];
    const q = n ? pts(n) : base.length === 3 ? base : null;
    if (!q || !ok(q)) return false;
    const r = triangle(q, m[3], m[4]);
    if (!r) return false;
    put(m[0], r);
  });

  // ---- vuông góc, song song
  take(`(${SEG})(?:,| và)? (${SEG})(?:,| và)? (${SEG}) đôi một vuông góc(?: với nhau)?`, (m) => {
    const l = [pts(m[1]), pts(m[2]), pts(m[3])];
    if (!ok(l.flat())) return false;
    put(m[0], (p) => [[0, 1], [0, 2], [1, 2]].map(([i, j]) => dot(unit(seg(p, l[i])), unit(seg(p, l[j])))));
  });
  take(`(${SEG}) và (${SEG}) vuông góc(?: với nhau| nhau)`, (m) => {
    const [a, b] = [pts(m[1]), pts(m[2])];
    if (!ok([...a, ...b])) return false;
    put(m[0], (p) => [dot(unit(seg(p, a)), unit(seg(p, b)))]);
  });
  take(`(?:điểm )?(${P}) nằm giữa (?:hai điểm )?(${P}) và (${P})${NOT}`, (m) => {
    const [x, a, b] = [m[1], m[2], m[3]];
    if (!ok([x, a, b])) return false;
    put(m[0], (p) => [...cross(sub(p[x], p[a]), unit(sub(p[b], p[a]))).map((v) => v / size), Math.max(0, dot(sub(p[x], p[a]), sub(p[x], p[b])) / size / size + 0.01)]);
  });
  take(`(?:hai )?(?:mặt phẳng|mặt bên) \\(?(${POLY})\\)? và (?:mặt phẳng |mặt bên )?\\(?(${POLY})\\)? vuông góc(?: với nhau| nhau)`, (m) => {
    const [a, b] = [planeOf(m[1]), planeOf(m[2])];
    if (!a || !b) return false;
    put(m[0], (p) => [dot(nor(p, a), nor(p, b))]);
  });
  take(`(?:tứ giác|mặt bên|mặt) \\(?((?:${P}){4})\\)? là (?:một )?hình (vuông|chữ nhật|thoi)`, (m) => {
    const q = pts(m[1]);
    if (!ok(q)) return false;
    put(m[0], quad(q, m[2])!);
  });
  take(`(?:điểm )?(${P}) (?:thuộc|nằm trên) (?:cạnh |đoạn )(${SEG})`, (m) => {
    const [a, b] = pts(m[2]);
    if (!ok([m[1], a, b]) || a === m[1] || b === m[1]) return false;
    put(m[0], (p) => [...cross(sub(p[m[1]], p[a]), unit(seg(p, [a, b])))].map((v) => v / size));
  });
  take(`(${SEG})(?: và (${SEG}))? (?:cùng )?vuông góc (?:với )?(?:(${PLANE})|(?:${LINE}))`, (m) => {
    const tail = pts(m[0].split('vuông góc')[1]);
    const q = m[3] ? planeOf(m[3]) : null;
    const ls = [m[1], m[2]].filter(Boolean).map(pts);
    if (!ok([...ls.flat(), ...tail]) || (!q && tail.length !== 2)) return false;
    put(m[0], sum(...ls.map((l) => (q ? perpLP(l, q) : ((p: Pts) => [dot(unit(seg(p, l)), unit(seg(p, tail)))]) as Cond['res']))));
  });
  take(`(${SEG}) song song (?:với )?(${SEG})`, (m) => {
    const [a, b] = [pts(m[1]), pts(m[2])];
    if (!ok([...a, ...b])) return false;
    put(m[0], (p) => [...cross(unit(seg(p, a)), unit(seg(p, b)))]);
  });

  // ---- tọa độ cho sẵn: một đơn vị của đề đúng bằng một đơn vị của hình
  take(`(${P})\\((-?\\d[^()]*;[^()]*)\\)`, (m) => {
    const v = m[2].split(';').map((s) => parseFloat(s.replace(',', '.')));
    if (!ok([m[1]]) || v.some((n) => !Number.isFinite(n))) return false;
    put(m[0], (p, u) => [...v.map((n, i) => (p[m[1]][i] - n) / size), Math.log(u)]);
  });

  // ---- độ dài
  take(`(?:cạnh )?(${SEG}(?: (?:=|bằng|và) ${SEG})*) (?:=|bằng|dài) (?:(${VAL})(?![\\p{L}\\d'/]|,\\d| ?(?:lần )?${SEG}| ?R)|(\\d+(?:,\\d+)?(?:\\/\\d+)?|√\\d+)? ?(?:lần )?(${SEG})(?:\\/(\\d+))?)(?: cm| dm| mm| m(?!\\p{L}))?`, (m) => {
    const ls = m[1].match(new RegExp(SEG, 'gu'))!.map(pts);
    const to = m[4] ? pts(m[4]) : null;
    const v = m[2] ? evalLength(m[2]) : ((m[3] ? evalLength(m[3]) : 1) ?? 1) / Number(m[5] ?? 1);
    if (!ok([...ls.flat(), ...(to ?? [])]) || !v) return false;
    if (!to) numeric = true;
    put(m[0], sum(...ls.map((l) => (to ? eq(l, v, to) : is(l, v)))));
  });
  take(`(?:(?<!các )cạnh|cạnh đáy|(?:tất cả )?các cạnh(?: đều)?)(?: đều)?(?: =| bằng)? (${VAL})(?![\\p{L}\\d'])(?: cm)?`, (m) => {
    const v = evalLength(m[1]);
    if (!v || base.length < 3 || !ok(base)) return false;
    numeric = true;
    put(m[0], is([base[0], base[1]], v));
  });
  take(`(?:các|mỗi) cạnh bên(?: đều| cùng)?(?: =| bằng)? (${VAL})(?![\\p{L}\\d'])`, (m) => {
    const v = evalLength(m[1]);
    if (!v || !apex || !ok([apex, ...base])) return false;
    numeric = true;
    put(m[0], sum(...base.map((n) => is([apex, n], v))));
  });
  take(`(${P}) cách đều (?:các |ba |3 |bốn |4 )?(?:điểm |đỉnh )?((?:${P}(?: và |, | )?){2,5})${NOT}`, (m) => {
    const q = pts(m[2]);
    if (!ok([m[1], ...q])) return false;
    put(m[0], allEq(q.map((n) => [m[1], n])));
  });
  take(`góc (${P}${P}${P}) (?:=|bằng) góc (${P}${P}${P})${NOT}`, (m) => {
    const [a, b] = [pts(m[1]), pts(m[2])];
    if (!ok([...a, ...b])) return false;
    const cos = (p: Pts, q: string[]) => dot(unit(sub(p[q[0]], p[q[1]])), unit(sub(p[q[2]], p[q[1]])));
    put(m[0], (p) => [cos(p, a) - cos(p, b)]);
  });
  take(`cạnh bên(?: =| bằng)? (${VAL})(?![\\p{L}\\d'])`, (m) => {
    const v = evalLength(m[1]);
    const o = apex ?? top[0];
    // hình thang phẳng: hai cạnh bên
    if (v && !o && base.length === 4 && ok(base)) {
      numeric = true;
      put(m[0], sum(is([base[0], base[3]], v), is([base[1], base[2]], v)));
      return;
    }
    if (!v || !o || !ok([o, base[0]])) return false;
    numeric = true;
    put(m[0], is([base[0], o], v));
  });
  take(`bán kính(?: R)?(?: =| bằng)? (${VAL})(?![\\p{L}\\d'])(?: cm)?`, (m) => {
    const v = evalLength(m[1]);
    const c = sc.dim === 2 ? sc.circles?.[0] : undefined;
    if (!v || !c) return false;
    numeric = true;
    const on = sc.order.find((n) => sc.pts[n] && Math.abs(len(sub(sc.pts[n], c.center)) - c.r) < 1e-6 * size);
    const o = sc.order.find((n) => len(sub(sc.pts[n], c.center)) < 1e-6 * size);
    if (on && o) put(m[0], is([o, on], v));
  });
  // "dây BC bằng R√3": so với bán kính của đường tròn đi qua B
  take(`(${SEG}) (?:=|bằng) (\\d+)? ?[rR] ?(√\\d+)?${NOT}`, (m) => {
    const l = pts(m[1]);
    const c = sc.dim === 2 && ok(l) ? sc.circles?.[0] : undefined;
    const o = c && sc.order.find((n) => len(sub(sc.pts[n], c.center)) < 1e-6 * size);
    const on = c && sc.order.find((n) => Math.abs(len(sub(sc.pts[n], c.center)) - c.r) < 1e-6 * size);
    if (!o || !on) return false;
    put(m[0], eq(l, Number(m[2] ?? 1) * (m[3] ? Math.sqrt(+m[3].slice(1)) : 1), [o, on]));
  });
  take(`chiều cao(?: =| bằng)? (${VAL})(?![\\p{L}\\d'])`, (m) => {
    const v = evalLength(m[1]);
    const o = apex ?? top[0];
    if (!v || !o || !ok([o, ...base])) return false;
    numeric = true;
    put(m[0], (p, u) => [(Math.abs(dot(sub(p[o], p[base[0]]), nor(p, base))) - v * u) / size]);
  });
  take(`(${SEG}) (nhỏ|bé|ngắn|lớn|dài) hơn (${SEG})`, (m) => {
    const [a, b] = /lớn|dài/.test(m[2]) ? [pts(m[3]), pts(m[1])] : [pts(m[1]), pts(m[3])];
    if (!ok([...a, ...b])) return false;
    put(m[0], (p) => [Math.max(0, len(seg(p, a)) * 1.25 - len(seg(p, b))) / size]);
  });
  if (base.length === 3 && /(?<!\p{L})nhọn/u.test(text) && ok(base))
    put('tam giác nhọn', (p) => base.map((o, i) => Math.max(0, 0.12 - dot(unit(sub(p[base[(i + 1) % 3]], p[o])), unit(sub(p[base[(i + 2) % 3]], p[o]))))));
  if (base.length === 4 && /nội tiếp (?:trong )?đường tròn/.test(text) && sc.pts.O) put('tứ giác nội tiếp', allEq(base.map((n) => ['O', n])));

  const diam = /nội tiếp (?:trong )?(?:nửa )?đường tròn (?:tâm [A-Z] )?đường kính ([A-Z])([A-Z])(?![\p{L}'])/u.exec(text);
  if (diam && ok(base) && base.includes(diam[1]) && base.includes(diam[2]))
    put(diam[0], sum(...base.filter((n) => n !== diam[1] && n !== diam[2]).map((n) => right(n, diam[1], diam[2]))));
  if (base.length === 4 && ok(base) && /nửa (?:hình )?lục giác đều/.test(text)) {
    const big = /(?:đường kính |đáy lớn )([A-Z]{2})/.exec(text)?.[1] ?? /([A-Z]{2}) = 2a/.exec(text)?.[1] ?? base[0] + base[3];
    const [long, short] = [0, 1].map((k) => sides(base).filter((e) => e.every((n) => big.includes(n)) === !k));
    if (long.length) put('nửa lục giác đều', sum(...short.map((e) => eq(e, 0.5, long[0]))));
  }
  // "mặt bên SBC là tam giác đều cạnh a và vuông góc với đáy"
  take(`và (?:cùng )?vuông góc với (${PLANE})`, (m) => {
    const face = [...text.slice(0, text.indexOf(m[0].trim())).matchAll(new RegExp(`(?:tam giác|mặt bên|mặt phẳng|mặt) \\(?(${POLY})`, 'gu'))].pop()?.[1];
    const [a, b] = [face && planeOf(face), planeOf(m[1])];
    if (!a || !b || a.every((n) => b.includes(n))) return false;
    put(`(${face}) vuông góc với đáy`, (p) => [dot(nor(p, a), nor(p, b))]);
  });

  return {conds, numeric, rest: t.split(/‖|,(?!\d)/).map((x) => x.replace(/\s+/g, ' ').trim()).filter(Boolean)};
}

/** "hình chiếu của S lên đáy là trung điểm H của AB": lệnh dựng H phải làm trước khi chỉnh hình */
export function projections(text: string): string[] {
  const re = new RegExp(`hình chiếu(?: vuông góc)? của (?:điểm |đỉnh )?${P} (?:lên|trên|xuống) ${PLANE} (?:là|trùng với) (trung điểm|trọng tâm|trực tâm|tâm) (${P})${NOT}(?: của)?( (?:cạnh |đoạn |tam giác |hình [\\p{L} ]+?|đáy )*(?:${P}){0,4}${NOT})?`, 'gu');
  return [
    ...[...text.matchAll(re)].map((m) => `${m[2]} là ${m[1]} ${(m[3] ?? ' đáy').trim()}`),
    // "… là điểm H nằm trên cạnh AB"
    ...[...text.matchAll(/hình chiếu[^,]*? (?:là|trùng với) điểm ([A-Z]) (?:nằm )?(?:trên|thuộc) (?:cạnh |đoạn |đoạn thẳng )?([A-Z]{2})(?![\p{L}'])/gu)].map((m) => `${m[1]} thuộc cạnh ${m[2]}`),
    // đáy "là hình vuông cạnh a tâm O"; "hai bán kính OA và OB"; "tâm I của đường tròn nội tiếp tam giác ABC"
    ...(/hình (?:chóp|lăng trụ|hộp)/.test(text) ? [...text.matchAll(/(?:hình (?:vuông|chữ nhật|thoi|bình hành)|đáy)(?:(?! tâm |,).)* tâm ([A-Z])(?![\p{L}'])/gu)].map((m) => `${m[1]} là tâm đáy`) : []),
    ...[...text.matchAll(/tâm (?:của )?(?:hình [\p{L} ]+|đáy)(?: [A-Z]{3,6})? là ([A-Z])(?![\p{L}'])/gu)].map((m) => `${m[1]} là tâm đáy`),
    ...[...text.matchAll(/(tam giác đều|hình vuông|hình thoi|hình chữ nhật|hình bình hành|lục giác đều) ((?:[A-Z]){3,6})(?![A-Z.'])(?:(?! tâm |,).)* tâm ([A-Z])(?![\p{L}'])/gu)].map((m) => (m[2].length === 3 ? `${m[3]} là trọng tâm tam giác ${m[2]}` : `${m[3]} là trung điểm ${m[2][0]}${m[2][m[2].length / 2]}`)),
    ...[...text.matchAll(/hai bán kính ([A-Z])([A-Z]) (?:và )?\1([A-Z])/g)].flatMap((m) => [`${m[2]} thuộc đường tròn`, `${m[3]} thuộc đường tròn`]),
    ...[...text.matchAll(/tâm ([A-Z]) của đường tròn (nội tiếp|ngoại tiếp) tam giác ([A-Z]{3})/g)].map((m) => `${m[1]} là tâm đường tròn ${m[2]} tam giác ${m[3]}`),
    // "tam giác ABC trọng tâm G"
    ...[...text.matchAll(/tam giác ([A-Z]{3})(?: (?:nhọn|đều|cân|vuông))?(?: tại [A-Z])?,? (?:có |với )?(trọng tâm|trực tâm) ([A-Z])(?![\p{L}'])/gu)].map((m) => `${m[3]} là ${m[2]} tam giác ${m[1]}`),
  ];
}

/** giải hệ thường nhỏ (Gauss có chọn trụ) */
function solve(a: number[][], b: number[]): number[] | null {
  const n = b.length;
  const m = a.map((r, i) => [...r, b[i]]);
  for (let c = 0; c < n; c++) {
    let q = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(m[r][c]) > Math.abs(m[q][c])) q = r;
    if (Math.abs(m[q][c]) < 1e-14) return null;
    [m[c], m[q]] = [m[q], m[c]];
    for (let r = c + 1; r < n; r++) {
      const f = m[r][c] / m[c][c];
      if (f) for (let k = c; k <= n; k++) m[r][k] -= f * m[c][k];
    }
  }
  const x = Array<number>(n).fill(0);
  for (let i = n - 1; i >= 0; i--) x[i] = (m[i][n] - m[i].slice(i + 1, n).reduce((s, v, k) => s + v * x[i + 1 + k], 0)) / m[i][i];
  return x;
}

const TOL = 1e-4;

/** hình chóp cụt: bộ đọc đề dựng như lăng trụ; thu đáy trên lại một nửa quanh tâm và thả các đỉnh của nó ra để chỉnh */
function frustum(sc: GeoScene, text: string): GeoScene {
  const {base, top} = skeleton(sc, text);
  if (!/chóp cụt/.test(text) || !top.length || ![...base, ...top].every((n) => sc.pts[n]) || sc.defs?.[top[1]]?.k !== 'trans') return sc;
  const mid = [0, 1, 2].map((i) => top.reduce((s, n) => s + sc.pts[n][i], 0) / top.length);
  const pts2 = {...sc.pts, ...Object.fromEntries(top.map((n) => [n, sc.pts[n].map((v, i) => (v + mid[i]) / 2) as V3]))};
  const [o, a, b] = base;
  return applyDefs({...sc, title: sc.title.replace(/lăng trụ(?: đứng| đều)*/iu, 'chóp cụt'), pts: pts2, defs: {...sc.defs, ...Object.fromEntries(top.map((n) => [n, affDef(o, a, b, pts2[o], pts2[a], pts2[b], pts2[n])]))}});
}

type Def = GeoDef & Record<string, unknown>;
/** thông số trượt được trong công thức của điểm: vị trí trên đoạn, chân dây cung, hướng cát tuyến */
const SLIDE: Partial<Record<GeoDef['k'], [string, number]>> = {seg: ['t', 1], chd: ['d', 1], lcint: ['deg', 57], vec: ['dx', 1]};

/** `text` = phần cho của đề (đã qua geoNames và đổi số), các ý ngăn bằng dấu phẩy. */
export function fitScene(raw: GeoScene, text: string, extra = ''): Fitted {
  const sc0 = frustum(raw, text);
  const ps = Object.values(sc0.pts);
  const size = Math.max(1e-6, ...ps.map((a) => Math.max(...ps.map((b) => len(sub(a, b))))));
  // công thức ghi bán kính bằng số thì đổi sang "đi qua điểm" khi đường tròn dựng từ điểm, để theo được khi hình đổi
  const near = (a: number, b: number) => Math.abs(a - b) < 1e-6 * size;
  const circles = (sc0.circles ?? []).map((c) => ({c, o: Object.keys(sc0.pts).find((n) => len(sub(sc0.pts[n], c.center)) < 1e-6 * size)}));
  const through = (o: unknown, r: unknown) => circles.find((q) => q.o === o && typeof r === 'number' && near(q.c.r, r));
  const defs: Record<string, GeoDef> = Object.fromEntries(
    Object.entries(sc0.defs ?? {}).map(([n, d0]) => {
      const d = d0 as Def;
      const of = d.q === '' ? through(d.o, d.r)?.c.of : undefined;
      const q = of && (of.f === 'cp' ? of.n[1] : ['diam', 'semi', 'circum'].includes(of.f) ? of.n[0] : undefined);
      return [n, q && q !== n ? ({...d, q, r: undefined} as unknown as GeoDef) : d0];
    }),
  );
  const sc: GeoScene = {...sc0, defs};
  const {conds, rest, numeric} = conditions(text, extra, sc, size);
  if (!conds.length) return {scene: sc0, rest, broken: []};
  // ẩn số: điểm tự do và đỉnh chóp / đỉnh trên (công thức `aff` tính lại sau), thông số trượt, bán kính cho bằng số
  const free = sc.order.filter((n) => !defs[n] || defs[n].k === 'aff');
  const flat = Object.entries(defs).filter(([, d]) => d.k !== 'aff') as [string, Def][];
  const slots = free.flatMap((n) => (sc.dim === 2 ? [0, 1] : Math.abs(sc.pts[n][1]) < 1e-9 && !/\(-?\d[^()]*;/.test(text) ? [0, 2] : [0, 1, 2]).map((i) => [n, i] as const));
  const slides = new Map<string, {names: string[]; key: string; unit: number; v: number}>();
  for (const [n, d] of flat) {
    const w = SLIDE[d.k];
    if (!w || ('fix' in d && d.fix)) continue;
    const v = d[w[0]] as number;
    const id = d.k === 'seg' ? n : [d.k, d.o, d.a, d.b, v].join();
    slides.set(id, {names: [...(slides.get(id)?.names ?? []), n], key: w[0], unit: w[1], v: v / w[1]});
  }
  const slide = [...slides.values()];
  const rings = circles.filter((q) => q.o && !q.c.kind && sc.dim === 2 && (!q.c.of || flat.some(([, d]) => ['1', '2'].some((i) => d[`q${i}`] === '' && d[`o${i}`] === q.o))));
  // điểm tự do đang nằm trên đường tròn thì phải ở lại trên đó
  const riders = circles.flatMap((q, k) => (q.o && sc.dim === 2 ? free.filter((n) => n !== q.o && near(len(sub(sc.pts[n], q.c.center)), q.c.r) && !q.c.of?.n.includes(n)).map((n) => [n, k] as const) : []));
  const build = (x: number[]): GeoScene => {
    const pts2: Pts = {...sc.pts};
    for (const n of free) pts2[n] = [...sc.pts[n]] as V3;
    slots.forEach(([n, i], k) => (pts2[n][i] = x[k]));
    if (!flat.length && !circles.length) return {...sc, pts: pts2};
    const d2: Record<string, GeoDef> = Object.fromEntries(flat);
    slide.forEach((s, k) => s.names.forEach((n) => (d2[n] = {...d2[n], [s.key]: (s.key === 't' || s.key === 'd' ? Math.max(-0.98, Math.min(0.98, x[slots.length + k])) : x[slots.length + k]) * s.unit} as GeoDef)));
    const cs = [...(sc.circles ?? [])];
    rings.forEach((q, k) => {
      const r = q.c.r * Math.exp(x[slots.length + slide.length + k]);
      cs[sc.circles!.indexOf(q.c)] = {...q.c, r, center: pts2[q.o!]};
      // giao của hai đường tròn ghi riêng (o1, r1), (o2, r2)
      for (const [n, d] of flat)
        for (const i of ['', '1', '2'])
          if (!d[`q${i}`] && d[`o${i}`] === q.o && typeof d[`r${i}`] === 'number' && near(d[`r${i}`] as number, q.c.r)) d2[n] = {...d2[n], [`r${i}`]: r} as GeoDef;
    });
    return applyDefs({...sc, pts: pts2, defs: d2, circles: cs});
  };
  const x0 = [...slots.map(([n, i]) => sc.pts[n][i]), ...slide.map((s) => s.v), ...rings.map(() => 0), Math.log(size / 3)];
  const at = (x: number[]) => build(x).pts as Pts;
  const residual = (x: number[]) => {
    const q = build(x);
    return [
      ...conds.flatMap((c) => c.res(q.pts as Pts, Math.exp(x[x.length - 1]))),
      ...riders.map(([n, k]) => (len(sub(q.pts[n] as V3, q.pts[circles[k].o!] as V3)) - q.circles![k].r) / size),
    ];
  };
  // chọn đơn vị ban đầu khớp hình nhất
  const cost = (r: number[]) => r.reduce((s, v) => s + v * v, 0);
  let x = [...x0];
  for (let k = -12; k <= 12; k++) {
    const y = [...x0];
    y[y.length - 1] += k * 0.25;
    if (cost(residual(y)) < cost(residual(x))) x = y;
  }
  // tinh chỉnh đơn vị: chỉ có một số đo thì hình không phải đổi
  for (let h = 0.125; h > 1e-9; h /= 2)
    for (const s of [-h, h]) {
      const y = [...x];
      y[y.length - 1] += s;
      if (cost(residual(y)) < cost(residual(x))) x = y;
    }
  const worst = (y: number[]) => Math.max(0, ...residual(y).map(Math.abs));
  if (worst(x) > TOL) {
    for (const keep of [1e-2, 1e-4, 1e-7, 0]) {
      let mu = 1e-3;
      const full = (y: number[]) => [...residual(y), ...y.map((v, i) => ((v - x0[i]) / (i === y.length - 1 ? 1 : size)) * Math.sqrt(keep) * (i === y.length - 1 ? 0 : 1))];
      let r = full(x);
      for (let it = 0; it < 30; it++) {
        const J = x.map((v, i) => {
          const h = 1e-6 * Math.max(1, Math.abs(v));
          const y = [...x];
          y[i] += h;
          return full(y).map((q, k) => (q - r[k]) / h);
        });
        const g = J.map((c) => -c.reduce((s, v, k) => s + v * r[k], 0));
        const H = J.map((c) => J.map((d) => c.reduce((s, v, k) => s + v * d[k], 0)));
        let moved = false;
        for (let tries = 0; tries < 6; tries++) {
          const d = solve(H.map((row, i) => row.map((v, k) => (i === k ? v + mu * (1 + v) : v))), g);
          if (d) {
            const y = x.map((v, i) => v + d[i]);
            const ry = full(y);
            if (cost(ry) < cost(r)) {
              moved = cost(r) - cost(ry) > 1e-18;
              x = y;
              r = ry;
              mu = Math.max(1e-12, mu / 8);
              break;
            }
          }
          mu *= 10;
        }
        if (!moved || cost(r) < 1e-20) break;
      }
      if (worst(x) < TOL * 1e-3) break;
    }
  }
  const out = build(x);
  const p = out.pts as Pts;
  const u = Math.exp(x[x.length - 1]);
  const good = Object.values(p).every((v) => v.every(Number.isFinite)) && spread(p, free, size);
  const broken = conds.filter((c) => c.res(good ? p : (sc.pts as Pts), good ? u : Math.exp(x0[x0.length - 1])).some((v) => Math.abs(v) > 20 * TOL)).map((c) => c.text);
  if (!good) return {scene: sc0, rest, broken};
  const next: Record<string, GeoDef> = {...defs, ...out.defs};
  for (const [n, d] of Object.entries(defs)) if (d.k === 'aff') next[n] = affDef(d.o, d.a, d.b, p[d.o], p[d.a], p[d.b], p[n]);
  // "rigid": kéo đỉnh thì phóng cả hình, số đo của đề vẫn đúng
  return {scene: applyDefs({...sc, pts: p, defs: next, circles: out.circles, ...(numeric ? {rigid: true} : {})}), rest, broken};
}

/** hình suy biến (hai đỉnh dính nhau) thì không nhận */
const spread = (p: Pts, names: string[], size: number) => names.every((a, i) => names.slice(i + 1).every((b) => len(sub(p[a], p[b])) > size * 0.02));
