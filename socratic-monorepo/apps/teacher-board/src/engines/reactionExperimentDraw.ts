/**
 * Vẽ thí nghiệm mô phỏng của một phản ứng (canvas 2D, kích thước logic W×H) theo thời gian t (giây kể từ lúc bắt đầu):
 * ống nghiệm / cốc / đốt trong bình khí / nung ống nghiệm trên đèn cồn / điện phân / bình khí.
 * Giai đoạn: 0–1 s cho chất vào (nhỏ giọt, thả chất rắn, sục khí, châm lửa); 1–5,5 s phản ứng diễn ra (màu đổi dần, kết tủa lắng,
 * bọt khí, kim loại bám, nhiệt kế tăng/giảm); sau đó giữ trạng thái cuối.
 */
import type {Visual} from '../utils/chemReact/visual';
import {pretty} from '../utils/chemReact/visual';

export const EXP_DURATION = 5.5;
const INK = '#2B2823';
const MUTED = '#78716C';
const GLASS = 'rgba(120,113,108,0.55)';
const WATER = 'rgba(186,220,240,0.35)';

/** tiến độ phản ứng 0..1 (đã làm mượt) */
export const progressAt = (t: number) => {
  const x = Math.max(0, Math.min(1, (t - 1) / (EXP_DURATION - 1)));
  return x * x * (3 - 2 * x);
};

function hexToRgb(h: string): [number, number, number] {
  const m = /^#?([0-9a-f]{6})$/i.exec(h);
  if (!m) return [200, 200, 200];
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const rgba = (h: string, a: number) => {
  const [r, g, b] = hexToRgb(h);
  return `rgba(${r},${g},${b},${a})`;
};
/** màu dung dịch: null = không màu (nước trong) */
export function mixLiquid(from: string | null, to: string | null, p: number): string {
  const A = from ? hexToRgb(from) : null;
  const B = to ? hexToRgb(to) : null;
  if (!A && !B) return WATER;
  const a0 = A ? 0.55 : 0.18;
  const a1 = B ? 0.55 : 0.18;
  const ca = A ?? [186, 220, 240];
  const cb = B ?? [186, 220, 240];
  const c = ca.map((v, i) => Math.round(v + (cb[i] - v) * p));
  return `rgba(${c[0]},${c[1]},${c[2]},${(a0 + (a1 - a0) * p).toFixed(3)})`;
}

// số giả ngẫu nhiên ổn định theo chỉ số (hạt kết tủa, bọt khí không nhảy lung tung giữa các khung hình)
const rnd = (i: number, k = 1) => {
  const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

function label(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, color = INK, align: CanvasTextAlign = 'left', bold = false) {
  ctx.save();
  ctx.font = `${bold ? '600 ' : ''}12px ui-sans-serif, system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.restore();
}

function thermometer(ctx: CanvasRenderingContext2D, x: number, y: number, h: number, delta: number, p: number) {
  const T = 25 + delta * p;
  const frac = Math.max(0.05, Math.min(1, (T + 10) / 110));
  ctx.save();
  ctx.strokeStyle = GLASS;
  ctx.lineWidth = 1.5;
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.beginPath();
  ctx.roundRect(x - 6, y, 12, h, 6);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y + h + 8, 10, 0, Math.PI * 2);
  ctx.fillStyle = delta >= 0 ? '#DC2626' : '#2563EB';
  ctx.fill();
  ctx.fillRect(x - 3, y + h - (h - 6) * frac, 6, (h - 6) * frac + 4);
  ctx.restore();
  label(ctx, `${T.toFixed(0)} °C`, x, y - 8, delta > 0 ? '#B91C1C' : delta < 0 ? '#1D4ED8' : MUTED, 'center', true);
  if (Math.abs(delta) > 0 && p > 0.3) label(ctx, delta > 0 ? 'tỏa nhiệt' : 'thu nhiệt', x, y + h + 34, delta > 0 ? '#B91C1C' : '#1D4ED8', 'center');
}

function flame(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, color: string, t: number) {
  const fl = 1 + 0.12 * Math.sin(t * 23) + 0.08 * Math.sin(t * 37);
  ctx.save();
  const g = ctx.createRadialGradient(x, y - size * 0.4, 1, x, y - size * 0.5, size * 1.1 * fl);
  g.addColorStop(0, 'rgba(255,255,240,0.95)');
  g.addColorStop(0.35, rgba(color, 0.85));
  g.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(x - size * 0.45, y);
  ctx.quadraticCurveTo(x - size * 0.55, y - size * 0.8 * fl, x, y - size * 1.6 * fl);
  ctx.quadraticCurveTo(x + size * 0.55, y - size * 0.8 * fl, x + size * 0.45, y);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function smokeCloud(ctx: CanvasRenderingContext2D, x: number, y: number, color: string, t: number, amount: number) {
  if (amount <= 0) return;
  for (let i = 0; i < 14; i++) {
    const life = (t * 0.6 + rnd(i)) % 1;
    const px = x + (rnd(i, 2) - 0.5) * 40 + Math.sin(t + i) * 6 * life;
    const py = y - life * 90;
    ctx.fillStyle = rgba(color, 0.35 * (1 - life) * amount);
    ctx.beginPath();
    ctx.arc(px, py, 7 + life * 16, 0, Math.PI * 2);
    ctx.fill();
  }
}

function bubbles(ctx: CanvasRenderingContext2D, x0: number, x1: number, yBottom: number, yTop: number, t: number, rate: number, color: string | null, seed = 0) {
  if (rate <= 0) return;
  const n = Math.round(22 * rate);
  ctx.save();
  for (let i = 0; i < n; i++) {
    const speed = 0.5 + rnd(i + seed, 3) * 0.8;
    const life = (t * speed + rnd(i + seed)) % 1;
    const x = x0 + rnd(i + seed, 5) * (x1 - x0) + Math.sin(t * 6 + i) * 2;
    const y = yBottom - life * (yBottom - yTop);
    const r = 1.5 + rnd(i + seed, 7) * 2.5 + life * 1.5;
    ctx.strokeStyle = color ? rgba(color, 0.9) : 'rgba(255,255,255,0.95)';
    ctx.fillStyle = color ? rgba(color, 0.35) : 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function gasAbove(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, color: string | null, amount: number, t: number) {
  if (!color || amount <= 0) return;
  for (let i = 0; i < 10; i++) {
    const life = (t * 0.35 + rnd(i, 9)) % 1;
    ctx.fillStyle = rgba(color, 0.28 * amount * (1 - life * 0.7));
    ctx.beginPath();
    ctx.ellipse(x + (rnd(i, 4) - 0.5) * w, y - life * 55, 10 + life * 20, 7 + life * 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function precipitate(ctx: CanvasRenderingContext2D, x0: number, x1: number, yTop: number, yBottom: number, color: string, p: number, t: number, round = 0) {
  if (p <= 0) return;
  // lớp lắng ở đáy dày dần
  const layer = 4 + 16 * p;
  const [cr, cg, cb] = hexToRgb(color);
  const pale = cr + cg + cb > 690; // kết tủa trắng: viền xám cho thấy được trên nền sáng
  ctx.strokeStyle = 'rgba(120,113,108,0.55)';
  ctx.lineWidth = 1;
  ctx.fillStyle = rgba(color, 0.92);
  ctx.beginPath();
  if (round > 0) {
    ctx.ellipse((x0 + x1) / 2, yBottom - layer / 2, (x1 - x0) / 2 - 2, layer / 2 + 2, 0, 0, Math.PI * 2);
  } else ctx.rect(x0 + 2, yBottom - layer, x1 - x0 - 4, layer);
  ctx.fill();
  if (pale) ctx.stroke();
  // hạt lơ lửng đang lắng
  const n = Math.round(60 * Math.min(1, p * 1.6));
  for (let i = 0; i < n; i++) {
    const fall = (t * (0.08 + rnd(i, 2) * 0.12) + rnd(i)) % 1;
    const x = x0 + 4 + rnd(i, 6) * (x1 - x0 - 8);
    const y = yTop + 6 + fall * (yBottom - layer - yTop - 6);
    ctx.fillStyle = rgba(color, 0.85);
    ctx.fillRect(x, y, 2.4, 2.4);
    if (pale) ctx.strokeRect(x, y, 2.4, 2.4);
  }
}

/** ống nghiệm thẳng đứng: trả về khung bên trong */
function testTube(ctx: CanvasRenderingContext2D, cx: number, top: number, bottom: number, w: number, liquidTop: number, liquid: string | null) {
  const x0 = cx - w / 2;
  const x1 = cx + w / 2;
  if (liquid) {
    ctx.fillStyle = liquid;
    ctx.beginPath();
    ctx.moveTo(x0, liquidTop);
    ctx.lineTo(x0, bottom - w / 2);
    ctx.arc(cx, bottom - w / 2, w / 2, Math.PI, 0, true);
    ctx.lineTo(x1, liquidTop);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.beginPath();
    ctx.moveTo(x0 + 2, liquidTop);
    ctx.lineTo(x1 - 2, liquidTop);
    ctx.stroke();
  }
  ctx.strokeStyle = GLASS;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x0, top);
  ctx.lineTo(x0, bottom - w / 2);
  ctx.arc(cx, bottom - w / 2, w / 2, Math.PI, 0, true);
  ctx.lineTo(x1, top);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(cx, top, w / 2 + 3, 3, 0, 0, Math.PI * 2);
  ctx.stroke();
  // ánh phản quang
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x0 + 6, top + 10);
  ctx.lineTo(x0 + 6, bottom - w / 2 - 6);
  ctx.stroke();
  return {x0, x1};
}

function rack(ctx: CanvasRenderingContext2D, W: number, y: number) {
  ctx.fillStyle = '#E7E2D8';
  ctx.fillRect(16, y, W - 32, 6);
  ctx.fillStyle = '#D6D0C4';
  ctx.fillRect(16, y + 6, W - 32, 2);
}

function solidChunk(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, color: string, deposit?: {color: string; a: number}) {
  if (size <= 0.5) return;
  ctx.save();
  ctx.fillStyle = color;
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  const n = 7;
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    const r = size * (0.8 + rnd(i, 11) * 0.3);
    const x = cx + Math.cos(a) * r * 1.2;
    const y = cy + Math.sin(a) * r * 0.7;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  if (deposit && deposit.a > 0) {
    ctx.globalAlpha = deposit.a;
    ctx.fillStyle = deposit.color;
    ctx.fill();
    ctx.globalAlpha = 1;
    for (let i = 0; i < 10 * deposit.a; i++) {
      ctx.fillStyle = deposit.color;
      ctx.fillRect(cx + (rnd(i, 13) - 0.5) * size * 2.6, cy - size * 0.8 - rnd(i, 14) * 6, 3, 3);
    }
  }
  ctx.restore();
}

/** Đinh/dây kim loại nhúng trong dung dịch (dùng khi có kim loại bám). */
function nail(ctx: CanvasRenderingContext2D, cx: number, top: number, bottom: number, color: string, deposit: {color: string; a: number} | undefined, liquidTop: number) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.fillRect(cx - 4, top, 8, bottom - top);
  ctx.beginPath();
  ctx.ellipse(cx, top, 9, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  if (deposit && deposit.a > 0) {
    ctx.globalAlpha = deposit.a;
    ctx.fillStyle = deposit.color;
    ctx.fillRect(cx - 5, liquidTop, 10, bottom - liquidTop);
    ctx.globalAlpha = 1;
    for (let i = 0; i < 18 * deposit.a; i++) {
      ctx.fillStyle = deposit.color;
      ctx.fillRect(cx - 7 + rnd(i, 21) * 14, liquidTop + rnd(i, 22) * (bottom - liquidTop), 2.5, 2.5);
    }
  }
  ctx.restore();
}

function dropper(ctx: CanvasRenderingContext2D, cx: number, y: number, color: string | null, t: number) {
  if (t > 1.6) return;
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.strokeStyle = GLASS;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(cx - 5, y - 70, 10, 52, 3);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#57534E';
  ctx.beginPath();
  ctx.ellipse(cx, y - 74, 8, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  if (color) {
    ctx.fillStyle = rgba(color, 0.7);
    ctx.fillRect(cx - 3, y - 50, 6, 30);
  }
  for (let k = 0; k < 3; k++) {
    const life = (t * 2 - k * 0.35) % 1;
    if (life < 0 || t * 2 - k * 0.35 < 0) continue;
    ctx.fillStyle = color ? rgba(color, 0.8) : 'rgba(186,220,240,0.9)';
    ctx.beginPath();
    ctx.arc(cx, y - 16 + life * 70, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function deliveryTube(ctx: CanvasRenderingContext2D, fromX: number, fromY: number, toX: number, toY: number, gasLabel?: string) {
  ctx.save();
  ctx.strokeStyle = GLASS;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(fromX, fromY);
  ctx.lineTo(toX, fromY);
  ctx.lineTo(toX, toY);
  ctx.stroke();
  ctx.restore();
  if (gasLabel) label(ctx, gasLabel, fromX + 4, fromY - 8, MUTED);
}

function spiritLamp(ctx: CanvasRenderingContext2D, cx: number, base: number, t: number, lit: boolean) {
  ctx.save();
  ctx.fillStyle = 'rgba(200,225,240,0.6)';
  ctx.strokeStyle = GLASS;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(cx, base - 18, 26, 18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#A8A29E';
  ctx.fillRect(cx - 5, base - 44, 10, 10);
  ctx.restore();
  if (lit) flame(ctx, cx, base - 44, 16, '#3B82F6', t);
}

export interface DrawLabels {
  /** nhãn dung dịch/chất ban đầu */
  start: string;
  /** chất lỏng/dung dịch thêm vào hoặc khí sục vào */
  added?: string;
}

/** Vẽ một khung hình của thí nghiệm. */
export function drawExperiment(ctx: CanvasRenderingContext2D, W: number, H: number, v: Visual, t: number, labels: DrawLabels, none = false): void {
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#FCFBF9';
  ctx.fillRect(0, 0, W, H);
  const p = none ? 0 : progressAt(t);
  const bench = H - 34;
  rack(ctx, W, bench);
  const showThermo = !none && v.tempDelta !== 0 && v.setup !== 'burn' && v.setup !== 'heat';
  if (showThermo) thermometer(ctx, W - 60, 60, bench - 110, v.tempDelta, p);

  if (v.setup === 'poly') drawPoly(ctx, W, bench, v, t, p);
  else if (v.setup === 'tube' || v.setup === 'beaker') drawVessel(ctx, W, bench, v, t, p, labels, none);
  else if (v.setup === 'burn') drawBurn(ctx, W, bench, v, t, p, labels, none);
  else if (v.setup === 'heat') drawHeat(ctx, W, bench, v, t, p, labels, none);
  else if (v.setup === 'electro') drawElectro(ctx, W, bench, v, t, p, labels, none);
  else drawGas(ctx, W, bench, v, t, p, labels, none);

  // thanh tiến độ
  ctx.fillStyle = '#E7E5E4';
  ctx.fillRect(16, H - 14, W - 32, 4);
  ctx.fillStyle = none ? '#A8A29E' : '#C2410C';
  ctx.fillRect(16, H - 14, (W - 32) * Math.min(1, t / EXP_DURATION), 4);
}

function drawVessel(ctx: CanvasRenderingContext2D, W: number, bench: number, v: Visual, t: number, p: number, labels: DrawLabels, none: boolean) {
  const beaker = v.setup === 'beaker';
  const cx = beaker ? W * 0.4 : W * 0.38;
  const w = beaker ? 150 : 58;
  const top = beaker ? bench - 170 : 96;
  const bottom = bench - 4;
  const liquidTop = beaker ? bottom - 100 : bottom - 96;
  const liquid = v.liquid || v.liquidFrom || v.liquidTo ? mixLiquid(v.liquidFrom, v.liquidTo, p) : null;
  let x0: number;
  let x1: number;
  if (beaker) {
    x0 = cx - w / 2;
    x1 = cx + w / 2;
    if (liquid) {
      ctx.fillStyle = liquid;
      ctx.fillRect(x0, liquidTop, w, bottom - liquidTop);
    }
    ctx.strokeStyle = GLASS;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x0 - 4, top);
    ctx.lineTo(x0, bottom);
    ctx.lineTo(x1, bottom);
    ctx.lineTo(x1 + 4, top);
    ctx.stroke();
    for (let k = 1; k <= 3; k++) {
      ctx.beginPath();
      ctx.moveTo(x1 - 14, bottom - k * 30);
      ctx.lineTo(x1 - 2, bottom - k * 30);
      ctx.stroke();
    }
  } else {
    ({x0, x1} = testTube(ctx, cx, top, bottom, w, liquidTop, liquid));
  }
  label(ctx, labels.start, cx, bottom + 22, INK, 'center', true);

  // khí sục vào bằng ống dẫn
  if (v.gasIn) {
    const tipY = bottom - 18;
    deliveryTube(ctx, cx - 150, top - 14, cx - 6, tipY, `khí ${pretty(v.gasIn.formula)}`);
    if (!none || t < 2) bubbles(ctx, cx - 12, cx, tipY, liquidTop + 4, t, t > 0.3 ? 0.9 : 0, v.gasIn.color, 50);
  }
  if (v.drop) dropper(ctx, cx + (beaker ? 20 : 0), top - 6, v.drop.color, t);

  // chất rắn ban đầu (kim loại bám thì vẽ dạng đinh/dây)
  const dep = v.deposit ? {color: v.deposit.color, a: Math.min(1, p * 1.3)} : undefined;
  if (v.solid) {
    const floats = beaker && ['Na', 'K', 'Li', 'Ca', 'Ba'].includes(v.solid.formula);
    const shrink = v.solid.consumed ? 1 - (v.solid.excess ? 0.3 : 0.85) * p : 1;
    const enter = Math.min(1, t / 0.8);
    if (v.deposit && !floats) {
      nail(ctx, cx - (beaker ? 0 : 6), top - 18 + (1 - enter) * -30, bottom - 10, v.solid.color, dep, liquidTop);
    } else if (floats) {
      const sx = cx + Math.sin(t * 2.3) * (w / 2 - 22) * (none ? 0 : 1);
      const sy = liquidTop - 4;
      const size = 9 * shrink;
      solidChunk(ctx, sx, sy, size, v.solid.color);
      if (!none && p < 0.98) {
        bubbles(ctx, sx - 10, sx + 10, sy + 6, sy - 30, t, 0.6 * (1 - p), null, 7);
        if (v.flame) flame(ctx, sx, sy - 4, 12 * (1 - p), v.flame, t);
        // tia xèo xèo
        ctx.strokeStyle = 'rgba(250,204,21,0.7)';
        for (let i = 0; i < 5; i++) {
          const a = t * 9 + i * 1.3;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx + Math.cos(a) * 16, sy + Math.sin(a) * 8 - 6);
          ctx.stroke();
        }
      }
    } else {
      const y0 = top - 20;
      const y = y0 + (bottom - 12 - y0) * enter;
      solidChunk(ctx, cx, y, (beaker ? 16 : 11) * shrink, v.solid.color, dep);
    }
    label(ctx, pretty(v.solid.formula), x1 + 10, bottom - 14, MUTED);
  }

  // bọt khí sinh ra
  if (v.gas && !none) {
    const rate = t < 1 ? 0 : Math.max(0.15, 1 - p * 0.75);
    const srcX0 = v.solid ? cx - 12 : x0 + 6;
    const srcX1 = v.solid ? cx + 12 : x1 - 6;
    bubbles(ctx, srcX0, srcX1, bottom - 10, liquidTop + 2, t, rate * (beaker ? 1.2 : 1), v.gas.color, 3);
    // NO không màu gặp O₂ không khí hóa nâu đỏ (NO₂) ở miệng ống
    gasAbove(ctx, cx, top - 6, w * 0.6, v.gas.formula === 'NO' ? '#9A3412' : v.gas.color, Math.min(1, p * 2) * (v.gas.formula === 'NO' ? 0.7 : 1), t);
    if (p > 0.15) label(ctx, `↑ ${pretty(v.gas.formula)}`, cx + w / 2 + 12, top + 18, '#0369A1', 'left', true);
  }
  // kết tủa
  if (v.ppt && !none) {
    precipitate(ctx, x0, x1, liquidTop, beaker ? bottom : bottom - 4, v.ppt.color, p, t, beaker ? 0 : 1);
    if (p > 0.2) label(ctx, `↓ ${pretty(v.ppt.formula)}`, x1 + 10, bottom - 34, '#92400E', 'left', true);
  }
  if (v.deposit && !none && p > 0.3) label(ctx, `${pretty(v.deposit.formula)} bám vào`, x1 + 10, liquidTop + 26, '#92400E');
  if (labels.added && !v.gasIn) label(ctx, `+ ${labels.added}`, cx, top - (v.drop ? 86 : 26), MUTED, 'center');
}

function drawBurn(ctx: CanvasRenderingContext2D, W: number, bench: number, v: Visual, t: number, p: number, labels: DrawLabels, none: boolean) {
  const cx = W * 0.4;
  const jarTop = bench - 190;
  const jw = 120;
  // bình khí
  ctx.fillStyle = 'rgba(230,240,245,0.35)';
  ctx.fillRect(cx - jw / 2, jarTop, jw, bench - jarTop);
  ctx.strokeStyle = GLASS;
  ctx.lineWidth = 2;
  ctx.strokeRect(cx - jw / 2, jarTop, jw, bench - jarTop);
  ctx.fillStyle = 'rgba(186,220,240,0.35)';
  ctx.fillRect(cx - jw / 2 + 1, bench - 16, jw - 2, 15);
  label(ctx, labels.added ?? 'bình khí O₂', cx, jarTop - 10, MUTED, 'center');
  // muỗng đốt
  const sy = bench - 100;
  ctx.strokeStyle = '#57534E';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx, jarTop - 40);
  ctx.lineTo(cx, sy);
  ctx.stroke();
  ctx.fillStyle = '#57534E';
  ctx.beginPath();
  ctx.ellipse(cx, sy, 14, 5, 0, 0, Math.PI);
  ctx.fill();
  const solidColor = v.solidTo && p > 0.6 ? v.solidTo.color : (v.solid?.color ?? '#A8A29E');
  if (v.solid) solidChunk(ctx, cx, sy - 3, 7 * (v.solid.consumed ? 1 - (v.solid.excess ? 0.2 : 0.6) * p : 1), solidColor);
  if (!none && t > 0.8 && p < 0.985) {
    const amt = Math.sin(Math.min(1, p * 1.2) * Math.PI) * 0.7 + 0.3;
    if (v.light) {
      // ánh sáng chói: quầng vàng trắng lan rộng, nhấp nháy
      const R = (110 + 25 * Math.sin(t * 31)) * amt;
      const g = ctx.createRadialGradient(cx, sy - 10, 2, cx, sy - 10, R);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(0.25, 'rgba(255,247,200,0.95)');
      g.addColorStop(0.6, 'rgba(253,224,71,0.45)');
      g.addColorStop(1, 'rgba(253,224,71,0)');
      ctx.fillStyle = g;
      ctx.fillRect(cx - 150, sy - 160, 300, 300);
    }
    flame(ctx, cx, sy - 4, 26 * amt, v.flame && v.flame !== '#F5F5F4' ? v.flame : '#FBBF24', t);
    if (v.light || v.solid?.formula === 'Fe') {
      ctx.fillStyle = 'rgba(250,204,21,0.9)';
      for (let i = 0; i < 16; i++) {
        const life = (t * 1.4 + rnd(i, 31)) % 1;
        const a = rnd(i, 32) * Math.PI * 2;
        ctx.fillRect(cx + Math.cos(a) * life * 55, sy - 8 + Math.sin(a) * life * 40 + life * life * 30, 2, 2);
      }
    }
  }
  if (v.smoke && !none) smokeCloud(ctx, cx, sy - 30, v.smoke, t, Math.min(1, p * 1.5));
  if (v.solidTo && !none && p > 0.6) {
    ctx.fillStyle = rgba(v.solidTo.color, 0.85 * (p - 0.6) / 0.4);
    ctx.fillRect(cx - jw / 2 + 6, bench - 22, jw - 12, 5);
  }
  if (v.solid) label(ctx, pretty(v.solid.formula), cx + 24, sy + 4, INK, 'left', true);
  if (v.solidTo && p > 0.6) label(ctx, `→ ${pretty(v.solidTo.formula)}`, cx + jw / 2 + 10, bench - 18, '#92400E', 'left', true);
  else if (v.gas && p > 0.4) label(ctx, `→ ${pretty(v.gas.formula)}`, cx + jw / 2 + 10, jarTop + 30, '#0369A1', 'left', true);
}

function drawHeat(ctx: CanvasRenderingContext2D, W: number, bench: number, v: Visual, t: number, p: number, _labels: DrawLabels, none: boolean) {
  const lampX = W * 0.36;
  spiritLamp(ctx, lampX, bench, t, !none || t > 0.5);
  // ống nghiệm nằm nghiêng, miệng hơi chúc xuống
  ctx.save();
  ctx.translate(lampX, bench - 92);
  ctx.rotate(-0.12);
  const L = 190;
  const w = 34;
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.strokeStyle = GLASS;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-60, -w / 2);
  ctx.lineTo(L - 60, -w / 2);
  ctx.moveTo(-60, w / 2);
  ctx.lineTo(L - 60, w / 2);
  ctx.arc(-60, 0, w / 2, Math.PI / 2, (3 * Math.PI) / 2);
  ctx.stroke();
  // chất rắn trong ống đổi màu dần
  const c0 = v.solid?.color ?? '#A8A29E';
  const c1 = v.solidTo?.color ?? c0;
  const k = v.solid?.consumed && !v.solidTo ? 1 - (v.solid.excess ? 0.3 : 0.9) * p : 1;
  ctx.fillStyle = mixLiquid(c0, c1, p).replace(/,[0-9.]+\)$/, ',0.95)');
  ctx.beginPath();
  ctx.ellipse(-30, w / 2 - 7, 34 * k, 6 * Math.max(0.3, k), 0, 0, Math.PI * 2);
  ctx.fill();
  // giọt nước đọng ở miệng ống khi có H₂O
  ctx.restore();
  // giá kẹp
  ctx.strokeStyle = '#78716C';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(lampX + 160, bench);
  ctx.lineTo(lampX + 160, bench - 130);
  ctx.lineTo(lampX + 90, bench - 110);
  ctx.stroke();
  if (v.solid) label(ctx, pretty(v.solid.formula), lampX - 40, bench - 125, INK, 'center', true);
  if (v.solidTo && p > 0.5) label(ctx, `→ ${pretty(v.solidTo.formula)}`, lampX + 10, bench - 125, '#92400E', 'left', true);
  const mouthX = lampX + 128;
  const mouthY = bench - 116;
  if (v.gas && !none) {
    gasAbove(ctx, mouthX + 20, mouthY + 6, 30, v.gas.color ?? '#D6D3D1', Math.min(1, p * 2) * (v.gas.color ? 1 : 0.6), t);
    if (p > 0.15) label(ctx, `↑ ${pretty(v.gas.formula)}${v.gas.formula === 'O2' ? ' (que đóm bùng cháy)' : ''}`, mouthX + 30, mouthY - 50, '#0369A1', 'left', true);
    if (v.gas.formula === 'O2' && p > 0.2) flame(ctx, mouthX + 46, mouthY - 10, 10, '#F97316', t);
  }
  if (v.smoke && !none) smokeCloud(ctx, mouthX + 10, mouthY, v.smoke, t, Math.min(1, p * 1.5));
  if (v.light && !none && p > 0.1 && p < 0.9) {
    const g = ctx.createRadialGradient(lampX - 30, bench - 92, 2, lampX - 30, bench - 92, 90);
    g.addColorStop(0, 'rgba(255,240,200,0.9)');
    g.addColorStop(1, 'rgba(255,240,200,0)');
    ctx.fillStyle = g;
    ctx.fillRect(lampX - 130, bench - 190, 200, 200);
  }
}

function drawElectro(ctx: CanvasRenderingContext2D, W: number, bench: number, v: Visual, t: number, p: number, labels: DrawLabels, none: boolean) {
  const cx = W * 0.4;
  const w = 200;
  const top = bench - 160;
  const liquidTop = bench - 120;
  const liquid = mixLiquid(v.liquidFrom, v.liquidTo, p);
  ctx.fillStyle = liquid;
  ctx.fillRect(cx - w / 2, liquidTop, w, bench - liquidTop);
  ctx.strokeStyle = GLASS;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - w / 2, top);
  ctx.lineTo(cx - w / 2, bench);
  ctx.lineTo(cx + w / 2, bench);
  ctx.lineTo(cx + w / 2, top);
  ctx.stroke();
  // điện cực + nguồn
  const ex = [cx - 50, cx + 50];
  ex.forEach((x, i) => {
    ctx.fillStyle = '#44403C';
    ctx.fillRect(x - 5, top - 30, 10, bench - top + 10);
    if (i === 0 && v.deposit && !none) {
      ctx.fillStyle = rgba(v.deposit.color, Math.min(1, p * 1.3));
      ctx.fillRect(x - 7, liquidTop, 14, bench - 20 - liquidTop);
    }
  });
  ctx.strokeStyle = '#57534E';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(ex[0], top - 30);
  ctx.lineTo(ex[0], top - 60);
  ctx.lineTo(cx - 16, top - 60);
  ctx.moveTo(cx + 16, top - 60);
  ctx.lineTo(ex[1], top - 60);
  ctx.lineTo(ex[1], top - 30);
  ctx.stroke();
  ctx.fillStyle = '#FBBF24';
  ctx.fillRect(cx - 16, top - 70, 32, 20);
  label(ctx, '−   +', cx, top - 55, INK, 'center', true);
  label(ctx, 'cathode (−)', ex[0], top - 38, MUTED, 'center');
  label(ctx, 'anode (+)', ex[1], top - 38, MUTED, 'center');
  label(ctx, labels.start, cx, bench + 22, INK, 'center', true);
  if (!none && t > 0.8) {
    const cathodeGas = v.gases.find((g) => g.formula === 'H2');
    const anodeGas = v.gases.find((g) => g.formula !== 'H2');
    bubbles(ctx, ex[0] - 6, ex[0] + 6, bench - 14, liquidTop + 2, t, cathodeGas ? 0.9 : 0, null, 61);
    bubbles(ctx, ex[1] - 6, ex[1] + 6, bench - 14, liquidTop + 2, t, anodeGas ? 0.7 : 0, anodeGas?.color ?? null, 71);
    if (anodeGas?.color) gasAbove(ctx, ex[1], liquidTop - 10, 20, anodeGas.color, p, t);
    if (cathodeGas && p > 0.2) label(ctx, '↑ H₂', ex[0] - 14, liquidTop - 8, '#0369A1', 'right', true);
    if (anodeGas && p > 0.2) label(ctx, `↑ ${pretty(anodeGas.formula)}`, ex[1] + 14, liquidTop - 8, '#0369A1', 'left', true);
    if (v.deposit && p > 0.3) label(ctx, `${pretty(v.deposit.formula)} bám cathode`, ex[0] - 14, bench - 30, '#92400E', 'right');
  }
}

function drawGas(ctx: CanvasRenderingContext2D, W: number, bench: number, v: Visual, t: number, p: number, labels: DrawLabels, none: boolean) {
  const cx = W * 0.4;
  const r = 80;
  const cy = bench - r - 30;
  // bình cầu
  ctx.fillStyle = 'rgba(230,240,245,0.35)';
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  const tint = mixLiquid(v.liquidFrom, v.liquidTo, p);
  if (v.liquidFrom || v.liquidTo) {
    ctx.fillStyle = tint;
    ctx.beginPath();
    ctx.arc(cx, cy, r - 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = GLASS;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, r, -Math.PI / 2 + 0.2, (3 * Math.PI) / 2 - 0.2);
  ctx.stroke();
  ctx.strokeRect(cx - 14, cy - r - 40, 28, 40);
  ctx.strokeStyle = '#A8A29E';
  ctx.beginPath();
  ctx.moveTo(cx - 40, bench);
  ctx.lineTo(cx - 20, cy + r - 4);
  ctx.moveTo(cx + 40, bench);
  ctx.lineTo(cx + 20, cy + r - 4);
  ctx.stroke();
  label(ctx, labels.start, cx, bench + 22, INK, 'center', true);
  if (none) return;
  if (v.light && p > 0.05 && p < 0.6) {
    const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, r * 1.6);
    g.addColorStop(0, 'rgba(255,255,230,0.95)');
    g.addColorStop(1, 'rgba(255,255,230,0)');
    ctx.fillStyle = g;
    ctx.fillRect(cx - 2 * r, cy - 2 * r, 4 * r, 4 * r);
  }
  if (v.flame && t > 0.8) flame(ctx, cx, cy - r - 40, 22 * (1 - p * 0.5), v.flame, t);
  if (v.smoke) {
    for (let i = 0; i < 70 * Math.min(1, p * 1.4); i++) {
      const a = rnd(i, 41) * Math.PI * 2;
      const d = Math.sqrt(rnd(i, 42)) * (r - 8);
      ctx.fillStyle = rgba(v.smoke, 0.55);
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * d + Math.sin(t + i) * 2, cy + Math.sin(a) * d, 3 + rnd(i, 43) * 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (v.ppt) {
    ctx.fillStyle = rgba(v.ppt.color, 0.9 * p);
    for (let i = 0; i < 40; i++) {
      const a = rnd(i, 51) * Math.PI * 2;
      ctx.fillRect(cx + Math.cos(a) * (r - 6), cy + Math.sin(a) * (r - 6), 3, 3);
    }
    if (p > 0.3) label(ctx, pretty(v.ppt.formula), cx + r + 10, cy + 30, '#92400E', 'left', true);
  }
  if (v.heat === 'exo' && v.flame) label(ctx, 'tỏa nhiệt', cx, cy - r - 70, '#B91C1C', 'center');
}

const MONO_COLORS = ['#2563EB', '#C2410C', '#059669', '#7C3AED'];
/**
 * Trùng hợp / trùng ngưng / tạo peptide: các mắt xích (hạt màu theo loại monomer) từ chỗ rải rác trôi vào hàng và nối thành mạch;
 * trùng ngưng thì mỗi lần nối có một phân tử nước nhỏ tách ra bay đi.
 */
function drawPoly(ctx: CanvasRenderingContext2D, W: number, bench: number, v: Visual, t: number, p: number) {
  const info = v.poly!;
  const N = info.monomers.length > 1 || info.byproduct === undefined ? 12 : 12;
  const peptide = info.monomers.length <= 2 && !/n$/.test(info.product) && !!info.byproduct;
  const count = peptide ? Math.max(2, info.monomers.length === 1 ? 2 : info.monomers.length) : N;
  const cy = bench / 2 + 6;
  const step = peptide ? 70 : (W * 0.62) / (count - 1);
  const x0 = peptide ? W * 0.4 - (step * (count - 1)) / 2 : W * 0.12;
  const joined = Math.floor(p * (count - 1) + 1e-6); // số liên kết đã hình thành
  // nét liên kết
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#57534E';
  for (let i = 0; i < count - 1; i++) {
    if (i >= joined) break;
    const a = i * step + x0;
    const y = cy + Math.sin(i * 0.9) * 14;
    const y2 = cy + Math.sin((i + 1) * 0.9) * 14;
    ctx.beginPath();
    ctx.moveTo(a, y);
    ctx.lineTo(a + step, y2);
    ctx.stroke();
  }
  for (let i = 0; i < count; i++) {
    const type = info.monomers.length > 1 ? i % info.monomers.length : 0;
    const tx = x0 + i * step;
    const ty = cy + Math.sin(i * 0.9) * 14;
    // vị trí ban đầu rải rác
    const sx = 40 + rnd(i, 61) * (W - 200);
    const sy = 40 + rnd(i, 62) * (bench - 80);
    const k = Math.max(0, Math.min(1, p * (count - 1) - (i - 1)));
    const e = k * k * (3 - 2 * k);
    const wob = (1 - e) * 6;
    const x = sx + (tx - sx) * e + Math.sin(t * 2 + i) * wob;
    const y = sy + (ty - sy) * e + Math.cos(t * 1.7 + i) * wob;
    ctx.fillStyle = MONO_COLORS[type % MONO_COLORS.length];
    ctx.beginPath();
    ctx.arc(x, y, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '600 10px ui-sans-serif, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(peptide ? shortName(info.monomers[type]) : String(type + 1), x, y + 3.5);
    // phân tử nước tách ra khi nối (trùng ngưng)
    if (info.byproduct && i > 0 && i <= joined) {
      const age = Math.max(0, Math.min(1, p * (count - 1) - (i - 1)));
      const wx = tx - step / 2 + age * 30;
      const wy = ty - 24 - age * 70;
      ctx.globalAlpha = Math.max(0, 1 - age * 0.9);
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.arc(wx, wy, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0369A1';
      ctx.font = '10px ui-sans-serif, system-ui, sans-serif';
      ctx.fillText('H₂O', wx, wy - 9);
      ctx.globalAlpha = 1;
    }
  }
  ctx.textAlign = 'left';
  // chú giải
  info.monomers.forEach((m, i) => {
    ctx.fillStyle = MONO_COLORS[i % MONO_COLORS.length];
    ctx.beginPath();
    ctx.arc(28, 24 + i * 20, 7, 0, Math.PI * 2);
    ctx.fill();
    label(ctx, `${peptide ? shortName(m) + ' = ' : 'mắt xích từ '}${pretty(m)}`, 42, 28 + i * 20, INK);
  });
  if (p > 0.95) label(ctx, `→ ${peptide ? shortName(info.product) : pretty(info.product)}${info.byproduct ? ` + ${pretty(info.byproduct)}` : ''}`, x0, bench - 12, '#92400E', 'left', true);
  else label(ctx, peptide ? 'nhóm –COOH nối với nhóm –NH₂ (liên kết peptide –CO–NH–)' : info.byproduct ? 'mỗi lần nối hai mắt xích tách ra một phân tử nước' : 'liên kết đôi mở ra, các mắt xích nối thành mạch dài', x0, bench - 12, MUTED);
}

const AA: Record<string, string> = {H2NCH2COOH: 'Gly', 'CH3CH(NH2)COOH': 'Ala', '(CH3)2CHCH(NH2)COOH': 'Val', H2NCH2CONHCH2COOH: 'Gly-Gly', 'H2NCH2CONHCH(CH3)COOH': 'Gly-Ala', 'CH3CH(NH2)CONHCH2COOH': 'Ala-Gly'};
const shortName = (f: string) => AA[f] ?? pretty(f);
