// @ts-nocheck -- tọa độ thiếu thì ném lỗi, unmetFacts bắt lại
/**
 * Chấm hình dựng từ đề: mỗi dữ kiện của đề viết thành một dòng, trả về những dòng hình KHÔNG thỏa.
 *   mid M A B · cen G A B C (trọng tâm) · on P A C (thuộc đoạn) · line P A C (thuộc đường thẳng) · foot H A SB · foot H A (SBC)
 *   perp AB CD · perp SA (ABC) · perpp (SAB) (ABC) · par AB CD · par MN (ABC) · cop A B C D (đồng phẳng)
 *   eq AB CD 2 (AB = 2·CD, bỏ số = 1) · ang ABC 60 (góc tại B) · ang2 AB CD 60 (góc hai đường thẳng) · angp SC (ABCD) 45 · angpp (SBC) (ABC) 60
 *   has A B C (có điểm) · conv A B C D (tứ giác lồi, đúng thứ tự) · sec (MNP) (có thiết diện nằm trong mặt phẳng MNP)
 */
import type {GeoScene} from '../utils/geometryProblem';

type V = number[];
const sub = (a: V, b: V) => a.map((x, i) => x - b[i]);
const dot = (a: V, b: V) => a.reduce((s, x, i) => s + x * b[i], 0);
const len = (a: V) => Math.sqrt(dot(a, a));
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const names = (s: string) => s.replace(/[().]/g, '').match(/[A-Z]\d?'?/g) ?? [];
const DEG = 180 / Math.PI;
const EPS = 0.02;

export function unmetFacts(scene: GeoScene, facts: string[]): string[] {
  const p = (n: string): V => {
    const q = scene.pts[n];
    if (!q) throw new Error(`thiếu ${n}`);
    return [q[0], q[1], q[2] ?? 0];
  };
  const dir = (s: string) => {
    const [a, b] = names(s);
    const d = sub(p(b), p(a));
    return d.map((x) => x / (len(d) || 1));
  };
  const nor = (s: string) => {
    const [a, b, c] = names(s).map(p);
    const n = cross(sub(b, a), sub(c, a));
    return n.map((x) => x / (len(n) || 1));
  };
  const near = (a: number, b: number, e = EPS) => Math.abs(a - b) <= e * Math.max(1, Math.abs(b));
  const size = Math.max(...scene.order.map((n) => scene.pts[n]).filter(Boolean).flatMap((a) => scene.order.map((n) => scene.pts[n]).filter(Boolean).map((b) => len(sub([a[0], a[1], a[2] ?? 0], [b[0], b[1], b[2] ?? 0])))), 1e-9);
  const same = (a: V, b: V) => len(sub(a, b)) < EPS * size;
  const isPlane = (s: string) => s.startsWith('(');
  const between = (n: string, a: string, b: string, inside: boolean) => {
    const [P, A, B] = [p(n), p(a), p(b)];
    const d = sub(B, A);
    const t = dot(sub(P, A), d) / dot(d, d);
    return same(P, A.map((x, i) => x + t * d[i])) && (!inside || (t > -EPS && t < 1 + EPS));
  };
  const angle = (u: V, v: V) => Math.acos(Math.max(-1, Math.min(1, dot(u, v) / (len(u) * len(v) || 1)))) * DEG;
  const acute = (a: number) => Math.min(a, 180 - a);
  const ok = (f: string): boolean => {
    const [k, ...a] = f.split(/\s+/);
    switch (k) {
      case 'has': return a.every((n) => !!p(n));
      case 'mid': return same(p(a[0]), p(a[1]).map((x, i) => (x + p(a[2])[i]) / 2));
      case 'cen': return same(p(a[0]), p(a[1]).map((x, i) => (x + p(a[2])[i] + p(a[3])[i]) / 3));
      case 'on': return between(a[0], a[1], a[2], true);
      case 'line': return between(a[0], a[1], a[2], false);
      case 'foot': {
        const HA = sub(p(a[1]), p(a[0]));
        const q = names(a[2]);
        if (isPlane(a[2])) return Math.abs(dot(sub(p(a[0]), p(q[0])), nor(a[2]))) < EPS * size && len(cross(HA, nor(a[2]))) < EPS * size;
        return between(a[0], q[0], q[1], false) && Math.abs(dot(HA, dir(a[2]))) < EPS * size;
      }
      case 'perp': return isPlane(a[1]) ? near(len(cross(dir(a[0]), nor(a[1]))), 0) : near(dot(dir(a[0]), dir(a[1])), 0);
      case 'perpp': return near(dot(nor(a[0]), nor(a[1])), 0);
      case 'par': return isPlane(a[1]) ? near(dot(dir(a[0]), nor(a[1])), 0) : near(len(cross(dir(a[0]), dir(a[1]))), 0);
      case 'cop': {
        const n = nor(a.slice(0, 3).join(''));
        return a.slice(3).every((x) => Math.abs(dot(sub(p(x), p(a[0])), n)) < EPS * size);
      }
      case 'eq': {
        const l = (s: string) => len(sub(p(names(s)[1]), p(names(s)[0])));
        return near(l(a[0]) / l(a[1]), Number(a[2] ?? 1));
      }
      case 'ang': {
        const [x, y, z] = names(a[0]);
        return near(angle(sub(p(x), p(y)), sub(p(z), p(y))), Number(a[1]));
      }
      case 'ang2': return near(acute(angle(dir(a[0]), dir(a[1]))), Number(a[2]));
      case 'angp': return near(90 - acute(angle(dir(a[0]), nor(a[1]))), Number(a[2]));
      case 'angpp': return near(acute(angle(nor(a[0]), nor(a[1]))), Number(a[2]));
      case 'conv': {
        const q = a.map(p);
        const s = q.map((_, i) => cross(sub(q[(i + 1) % q.length], q[i]), sub(q[(i + 2) % q.length], q[(i + 1) % q.length])));
        return s.every((c) => dot(c, s[0]) > 0);
      }
      case 'sec': {
        const n = nor(a[0]);
        const o = p(names(a[0])[0]);
        return (scene.sections ?? []).some((x) => x.plane.every((q) => Math.abs(dot(sub(p(q), o), n)) < EPS * size));
      }
      default: throw new Error(`không có loại "${k}"`);
    }
  };
  return facts.filter((f) => {
    try {
      return !ok(f);
    } catch (e) {
      if (/không có loại/.test(String(e))) throw e;
      return true;
    }
  });
}
