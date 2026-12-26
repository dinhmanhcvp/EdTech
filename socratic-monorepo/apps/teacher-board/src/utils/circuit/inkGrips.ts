/** Mạch vẽ bằng phấn: từng linh kiện là một vật cầm được ngay trên bảng (xem `InkGrip`). */
import type {InkGrip} from '../chalkHold';
import {around, choose} from '../drawn/grips';
import {called, key, mainKeyOf, slidersOf} from './model';
import type {Circuit, Part} from './netlist';

/** tay đưa đi chừng này (đơn vị bảng) là gạt khóa */
const LIFT = 20;
/** đại lượng không có vị trí trên hình: đi hết thang trong chừng này đơn vị bảng */
const SPAN = 200;

export function circuitGrips(c: Circuit): InkGrip[] {
  const sliders = slidersOf(c);
  const mainKey = mainKeyOf(c, sliders);
  // cùng điều kiện với cảnh: khóa không nằm trong "Đang xem", và chỉ một linh kiện thì không có gì để chọn
  const seen = c.parts.filter((q) => q.kind !== 'switch' && q.kind !== 'spdt');
  const spots = seen.map((q) => ({id: q.id, at: {x: (q.a.x + q.b.x) / 2, y: (q.a.y + q.b.y) / 2}}));
  return c.parts.flatMap((q: Part): InkGrip[] => {
    const name = called(q);
    const [dx, dy] = [q.b.x - q.a.x, q.b.y - q.a.y];
    const L = Math.hypot(dx, dy) || 1;
    const u = {x: dx / L, y: dy / L};
    const pad = Math.max(12, Math.min(35, L * (['lamp', 'motor', 'ammeter', 'voltmeter', 'galvanometer', 'ac'].includes(q.kind) ? 0.5 : 0.25)));
    const box = around([q.a, q.b, ...(q.c ? [q.c] : []), ...(q.d ? [q.d] : [])], pad);
    // gạt khóa về phía nào cũng là đổi: đang mở thì đóng, đang đóng thì mở; người đứng bảng khỏi phải nhớ chiều
    if (q.kind === 'switch') return [{name, box, move: (to, from, was) => ({[key(q, 'k')]: Math.hypot(to.x - from.x, to.y - from.y) >= LIFT ? 1 - Number(was[key(q, 'k')]) : was[key(q, 'k')]})}];
    if (q.kind === 'spdt' && q.c) {
      const [ex, ey] = [q.c.x - q.b.x, q.c.y - q.b.y];
      const l = Math.hypot(ex, ey) || 1;
      return [{name, box, move: (to, from, was) => {
        const go = ((to.x - from.x) * ex + (to.y - from.y) * ey) / l;
        return {[key(q, 'k')]: go >= LIFT ? 1 : go <= -LIFT ? 0 : was[key(q, 'k')]};
      }}];
    }
    const sel: Record<string, string> = seen.length > 1 ? {sel: q.id} : {};
    const main = sliders.find((s) => s.key === mainKey(q));
    // đồng hồ, diode: đưa tay tới đâu thì xem số đo ở đó
    if (!main) return seen.length > 1 ? [choose(name, box, 'sel', spots)] : [];
    const flat = Math.abs(u.x) >= Math.abs(u.y);
    const move: InkGrip['move'] = (to, from, was) => {
      const [mx, my] = [to.x - from.x, to.y - from.y];
      // con chạy đi theo hình chiếu của tay lên thân biến trở; còn lại: lên là tăng, linh kiện nằm ngang thì sang phải cũng tăng
      const by = q.kind === 'pot' ? ((mx * u.x + my * u.y) / L) * 100 : (((flat ? mx : 0) - my) * (main.max - main.min)) / SPAN;
      return {...sel, [main.key]: Number(was[main.key]) + by};
    };
    // hai chốt A, B ở xa nhau, giữa chúng là cả mạch: cầm ở từng chốt
    return q.kind === 'terminals' ? [q.a, q.b].map((p) => ({name, box: around([p], 25), move})) : [{name, box, move}];
  });
}
