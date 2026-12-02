/**
 * Hình học thật của ống nghiệm / cốc ở bàn Hóa 3D (khớp `tools/lab-models/chem_parts.py`) và các phép tính thuần dùng để vẽ chất bên trong:
 * cột chất lỏng theo ĐÁY TRÒN của ống nghiệm (không phải hình trụ đáy phẳng), mặt khum, chỗ mẩu rắn nằm được ở đáy cong,
 * thứ tự các lớp kết tủa khi nhiều kết tủa cùng lắng, tư thế chai khi rót (miệng chai chạm mép ống, nhãn quay lên trên).
 */
import {SETTLE, lookOf, type SolidLook} from './looks';

export type VesselKind = 'tube' | 'beaker';
/** mặt TRONG (bán kính, cao) từ đáy lên: mặt ngoài của `chem_parts.py` lùi vào bề dày thành (ống 0,012; cốc 0,03) */
export const INNER: Record<VesselKind, [number, number][]> = {
  tube: [[0, 0.012], [0.07, 0.014], [0.105, 0.022], [0.128, 0.036], [0.145, 0.058], [0.154, 0.085], [0.158, 0.12], [0.158, 0.955]],
  beaker: [[0, 0.03], [0.49, 0.03], [0.515, 0.05], [0.52, 0.08], [0.52, 0.79]],
};
/** đáy trong (y thấp nhất chất lỏng chạm tới) */
export const floorY = (k: VesselKind): number => INNER[k][0][1];

/** bán kính trong ở độ cao y (nội suy theo biên dạng; dưới đáy = 0) */
export function innerR(k: VesselKind, y: number): number {
  const p = INNER[k];
  if (y <= p[0][1]) return 0;
  for (let i = 1; i < p.length; i++) {
    const [r1, y1] = p[i];
    const [r0, y0] = p[i - 1];
    if (y <= y1) return r0 + ((r1 - r0) * (y - y0)) / Math.max(1e-9, y1 - y0);
  }
  return p[p.length - 1][0];
}
/** độ cao thấp nhất mà lòng ống rộng ít nhất `rho`: mẩu rắn nằm lệch tâm phải nằm cao hơn đáy cong */
export function seatY(k: VesselKind, rho: number): number {
  const p = INNER[k];
  if (rho <= 0) return p[0][1];
  for (let i = 1; i < p.length; i++) {
    const [r1, y1] = p[i];
    const [r0, y0] = p[i - 1];
    if (r1 >= rho) return y0 + ((y1 - y0) * (rho - r0)) / Math.max(1e-9, r1 - r0);
  }
  return p[p.length - 1][1];
}

/**
 * Biên dạng (bán kính, cao) của khối chất lỏng / lớp lắng từ y0 tới y1, theo thành trong của dụng cụ (thu vào `shrink` để không chạm thủy tinh),
 * mặt trên lõm xuống `dip` ở giữa (mặt khum của nước: dâng sát thành, trũng ở giữa). Điểm đầu và cuối nằm trên trục để quay thành khối kín.
 */
export function fillProfile(k: VesselKind, y0: number, y1: number, dip = 0, shrink = 0.985): [number, number][] {
  const lo = Math.max(y0, floorY(k));
  const hi = Math.max(lo + 1e-4, y1);
  const out: [number, number][] = [[0, lo], [innerR(k, lo + 1e-5) * shrink, lo]];
  for (const [r, y] of INNER[k]) if (y > lo && y < hi) out.push([r * shrink, y]);
  const R = innerR(k, hi) * shrink;
  out.push([R, hi]);
  const d = Math.min(dip, (hi - lo) * 0.6);
  // mặt khum: đường cong dốc sát thành rồi phẳng dần về giữa
  for (let i = 1; i <= 6; i++) {
    const rho = R * (1 - i / 6);
    out.push([rho, hi - d * (1 - Math.pow(rho / Math.max(R, 1e-9), 5))]);
  }
  return out;
}

/** Thứ tự xếp lớp khi nhiều kết tủa cùng lắng: lắng nhanh (vón cục, nặng) nằm dưới, keo bông xốp nằm trên; keo lơ lửng không thành lớp. */
export function layerOrder(precips: {species: string; mol: number}[]): {species: string; look: SolidLook; mol: number}[] {
  return precips
    .map((p) => ({species: p.species, look: lookOf(p.species), mol: p.mol}))
    .filter((p) => p.mol > 0 && (p.look === 'gel' || p.look === 'curd' || p.look === 'fine'))
    .sort((a, b) => SETTLE[b.look as 'gel'].speed - SETTLE[a.look as 'gel'].speed || b.mol - a.mol);
}

/**
 * Tư thế chai khi rót: miệng chai (cao `mouth` trên đáy chai, đã nhân tỉ lệ) đặt ngay trên mép ống tại `lip`, chai nghiêng góc `tilt`
 * quanh trục z (thân chai ở bên phải, nghiêng sang trái). Trả về vị trí đáy chai (gốc của nhóm chai).
 */
export function pourBase(lip: {x: number; y: number}, tilt: number, mouth: number): {x: number; y: number} {
  return {x: lip.x + Math.sin(tilt) * mouth, y: lip.y - Math.cos(tilt) * mouth};
}
/** góc quay quanh trục đứng để nhãn (mặt trước +z của chai) hướng LÊN khi nghiêng rót — nhãn không bị hóa chất chảy dính */
export const labelUpTurn = (tilt: number): number => (Math.PI / 2) * Math.min(1, Math.max(0, tilt / 1.2));

/** chất rắn lấy bằng thìa (bột, tinh thể, viên nhỏ) hay bằng kẹp (mẩu kim loại, đinh, lá, sáp, nước đá) */
export const scoopKind = (look: SolidLook): 'spatula' | 'tongs' => (look === 'powder' || look === 'crystal' || look === 'pellet' ? 'spatula' : 'tongs');
