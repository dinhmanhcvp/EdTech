'use client';

import React, {useEffect, useRef, useState} from 'react';
import {applyMap, BUTTON_R, HAND_WAIT_MS, loadChalkStats, type ChalkStats, CHALK_CMD_LABEL, CHALK_CMDS, contactPx, cornerFromHold, DEFAULT_HAND_PX, HAND_STALE_MS, handSpan, homography, loadChalkFrame, poseLimits, poseOf, saveChalkFrame, thresholdBetween, type ChalkCmd, type ChalkFrameConfig} from '../../utils/chalkFrame';

type Live = {id: number; type: string; x: number; y: number; w: number; h: number; p: number};
type Phase = 'idle' | 'chalk' | 'hand' | 'fist' | 'open';
/** đo dáng tay: bỏ lúc các ngón mới chạm dần (ms) */
const SETTLE_MS = 250;
interface Stats {
  types: Record<string, number>;
  maxPoints: number;
  minPx: number;
  maxPx: number;
  pressure: boolean;
  moves: number;
  t0: number;
}
const fresh = (): Stats => ({types: {}, maxPoints: 0, minPx: Infinity, maxPx: 0, pressure: false, moves: 0, t0: performance.now()});
const CORNER = 90;
const CORNER_NAMES = ['TRÊN-TRÁI', 'TRÊN-PHẢI', 'DƯỚI-PHẢI', 'DƯỚI-TRÁI'];
const SCREEN: [number, number][] = [[0, 0], [1, 0], [1, 1], [0, 1]];
/** nhỏ nhất · trung vị · lớn nhất của các cỡ vết đã đo */
const spread = (xs: number[]) => {
  if (!xs.length) return null;
  const ys = [...xs].sort((a, b) => a - b);
  return [ys[0], ys[ys.length >> 1], ys[ys.length - 1]];
};

/**
 * Kiểm tín hiệu khung cảm ứng hồng ngoại trên bảng phấn và hiệu chỉnh ngưỡng "phấn / tay".
 * Mở trang này toàn màn hình trên màn chiếu (màn hình Windows đã gán cho khung), chạm bốn góc bảng, viết vài nét phấn, áp bàn tay / vật.
 */
export default function KhungPage() {
  const [cfg, setCfg] = useState<ChalkFrameConfig>({on: false, handPx: DEFAULT_HAND_PX});
  const [live, setLive] = useState<Live[]>([]);
  const [trail, setTrail] = useState<{id: number; x: number; y: number; hand: boolean}[]>([]);
  /** sự kiện thô gần nhất: "ms loại mã x,y rộng×cao" (d = chạm, m = di, u = nhấc, c = hủy) */
  const rawRef = useRef<string[]>([]);
  const [phase, setPhase] = useState<Phase>('idle');
  const [chalk, setChalk] = useState<number[]>([]);
  const [hand, setHand] = useState<number[]>([]);
  /** bề rộng cả bàn tay (px) lúc nắm và lúc xòe */
  const [fist, setFist] = useState<number[]>([]);
  const [open, setOpen] = useState<number[]>([]);
  const [corners, setCorners] = useState([false, false, false, false]);
  const [stats, setStats] = useState<Stats>(fresh);
  const [saved, setSaved] = useState('');
  const [recent, setRecent] = useState<string[]>([]);
  const [gestures, setGestures] = useState<string[]>([]);
  /** hiệu chỉnh 4 góc: bước đang chờ (0..3) và toạ độ khung báo (chia cửa sổ) ở các góc đã chạm */
  const [calib, setCalib] = useState<{step: number; pts: [number, number][]} | null>(null);
  const calibRef = useRef(calib);
  calibRef.current = calib;
  /** đang chờ chạm giữ để đặt nút Trực quan */
  /** đang chờ chạm giữ để đặt ô nào của dải nút (đặt lần lượt theo CHALK_CMDS) */
  const [placing, setPlacing] = useState<ChalkCmd | null>(null);
  const placingRef = useRef(placing);
  placingRef.current = placing;
  const liveRef = useRef(new Map<number, Live>());
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const cfgRef = useRef(cfg);
  cfgRef.current = cfg;

  // đọc sau khi gắn: máy chủ không có màn hình (tránh lệch HTML)
  const [env, setEnv] = useState({maxTouchPoints: 0, screen: '', window: '', w: 0, h: 0});
  const [restStats, setRestStats] = useState<ChalkStats>({restDelayMs: [], restPx: []});
  useEffect(() => {
    setCfg(loadChalkFrame());
    setRestStats(loadChalkStats());
    // bấm F11 / phóng trang sau khi mở: vòng ô nút và dáng tay tính theo cỡ cửa sổ hiện tại
    const read = () => setEnv({maxTouchPoints: navigator.maxTouchPoints, screen: `${screen.width}×${screen.height} @${devicePixelRatio}`, window: `${innerWidth}×${innerHeight}`, w: innerWidth, h: innerHeight});
    read();
    window.addEventListener('resize', read);
    return () => window.removeEventListener('resize', read);
  }, []);

  useEffect(() => {
    const map = liveRef.current;
    const raw = (e: PointerEvent) => {
      const r = rawRef.current;
      r.push(`${Math.round(e.timeStamp)} ${e.type[7]} ${e.pointerId} ${Math.round(e.clientX)},${Math.round(e.clientY)} ${Math.round(e.width)}x${Math.round(e.height)}`);
      if (r.length > 1500) r.splice(0, r.length - 1500);
    };
    const sample = (e: PointerEvent) => {
      const px = contactPx(e);
      const n = map.size; // đọc ngay: hàm cập nhật chạy muộn, lúc đó điểm có thể đã nhấc
      if (phaseRef.current === 'chalk') setChalk((xs) => (xs.length < 2000 ? [...xs, px] : xs));
      if (phaseRef.current === 'hand') setHand((xs) => (xs.length < 2000 ? [...xs, px] : xs));
      if ((phaseRef.current === 'fist' || phaseRef.current === 'open') && g && performance.now() - g.t0 > SETTLE_MS) {
        const w = handSpan([...map.values()].map((q) => ({x: q.x, y: q.y, r: Math.max(q.w, q.h) / 2})));
        (phaseRef.current === 'fist' ? setFist : setOpen)((xs) => (xs.length < 2000 ? [...xs, w] : xs));
      }
      setStats((s) => ({
        ...s,
        types: {...s.types, [e.pointerType]: (s.types[e.pointerType] ?? 0) + 1},
        maxPoints: Math.max(s.maxPoints, n),
        minPx: Math.min(s.minPx, px),
        maxPx: Math.max(s.maxPx, px),
        pressure: s.pressure || (e.pressure > 0 && e.pressure !== 0.5),
        moves: s.moves + (e.type === 'pointermove' ? 1 : 0),
      }));
    };
    // vị trí trên màn chiếu sau hiệu chỉnh (chưa hiệu chỉnh: đúng chỗ khung báo)
    const fix = (e: PointerEvent): [number, number] => {
      const m = cfgRef.current.map;
      if (!m || e.pointerType !== 'touch') return [e.clientX, e.clientY];
      const [u, v] = applyMap(m, e.clientX / innerWidth, e.clientY / innerHeight);
      return [u * innerWidth, v * innerHeight];
    };
    const put = (e: PointerEvent) => {
      const [fx, fy] = fix(e);
      map.set(e.pointerId, {id: e.pointerId, type: e.pointerType, x: fx, y: fy, w: e.width, h: e.height, p: e.pressure});
      setLive([...map.values()]);
    };
    // một "lần chạm" = từ điểm đầu tiên tới khi nhấc hết: phấn ~ 1 điểm nhỏ, bàn tay / vật ~ nhiều điểm hoặc một vết to
    let hold: {id: number; t0: number; pts: [number, number][]} | null = null;
    let holdEnd = -1e9;
    let g: {t0: number; pts: number; px: number; x0: number; x1: number; y0: number; y1: number} | null = null;
    const grow = (e: PointerEvent) => {
      if (!g) return;
      g.pts = Math.max(g.pts, map.size);
      g.px = Math.max(g.px, contactPx(e));
      g.x0 = Math.min(g.x0, e.clientX);
      g.x1 = Math.max(g.x1, e.clientX);
      g.y0 = Math.min(g.y0, e.clientY);
      g.y1 = Math.max(g.y1, e.clientY);
    };
    const onDown = (e: PointerEvent) => {
      e.preventDefault();
      raw(e);
      // hiệu chỉnh: chỉ một lần giữ mỗi góc; bỏ chạm trong 0,8 s sau khi vừa chốt góc (khung báo chạm dồn khi đặt tay)
      if ((calibRef.current || placingRef.current) && e.pointerType === 'touch') {
        // khung quên báo nhấc: chạm cũ quá lâu thì thay, không kẹt hiệu chỉnh
        if ((!hold || e.timeStamp - hold.t0 > HAND_STALE_MS) && e.timeStamp - holdEnd > 800) hold = {id: e.pointerId, t0: e.timeStamp, pts: [[e.clientX / innerWidth, e.clientY / innerHeight]]};
        return;
      }
      if (!map.size) g = {t0: performance.now(), pts: 0, px: 0, x0: e.clientX, x1: e.clientX, y0: e.clientY, y1: e.clientY};
      put(e);
      grow(e);
      setRecent((r) => [...r.slice(-19), `${e.pointerType} #${e.pointerId} ${Math.round(e.width)}×${Math.round(e.height)} @${Math.round(e.clientX)},${Math.round(e.clientY)} p=${e.pressure}`]);
      sample(e);
      const W = window.innerWidth;
      const H = window.innerHeight;
      const hit = [e.clientX < CORNER && e.clientY < CORNER, e.clientX > W - CORNER && e.clientY < CORNER, e.clientX < CORNER && e.clientY > H - CORNER, e.clientX > W - CORNER && e.clientY > H - CORNER];
      if (hit.some(Boolean)) setCorners((c) => c.map((v, i) => v || hit[i]));
    };
    const onMove = (e: PointerEvent) => {
      if (hold && hold.id === e.pointerId) hold.pts.push([e.clientX / innerWidth, e.clientY / innerHeight]);
      if (!map.has(e.pointerId)) return;
      raw(e);
      put(e);
      grow(e);
      sample(e);
      setTrail((t) => [...t.slice(-1500), {id: e.pointerId, x: fix(e)[0], y: fix(e)[1], hand: contactPx(e) > cfgRef.current.handPx}]);
    };
    const onUp = (e: PointerEvent) => {
      raw(e);
      if (placingRef.current && hold && hold.id === e.pointerId) {
        const r = cornerFromHold([], hold.pts, e.timeStamp - hold.t0);
        hold = null;
        holdEnd = e.timeStamp;
        if ('err' in r) return setSaved(r.err);
        const m = cfgRef.current.map;
        const at = (m ? applyMap(m, r.ok[0], r.ok[1]) : r.ok).map((v) => Math.min(1, Math.max(0, v))) as [number, number];
        const cmd = placingRef.current!;
        // chạm luôn rơi vào ô gần nhất, nên chỉ chặn hai ô gần như trùng chỗ (chạm giữ nhầm ô cũ)
        const ar = innerHeight / innerWidth;
        const clash = CHALK_CMDS.find((c) => c !== cmd && cfgRef.current.buttons?.[c] && Math.hypot(cfgRef.current.buttons[c]![0] - at[0], (cfgRef.current.buttons[c]![1] - at[1]) * ar) < BUTTON_R);
        if (clash) return setSaved(`Ô này quá sát ô ${CHALK_CMD_LABEL[clash]} — dán cách nhau một bàn tay rồi chạm giữ lại.`);
        const next = {...cfgRef.current, buttons: {...cfgRef.current.buttons, [cmd]: at}};
        setCfg(next);
        saveChalkFrame(next);
        const nx = CHALK_CMDS[CHALK_CMDS.indexOf(cmd) + 1] ?? null;
        setPlacing((placingRef.current = nx));
        return setSaved(nx ? `Đã đặt ô ${CHALK_CMD_LABEL[cmd]}. Tiếp: chạm và GIỮ nửa giây vào ô ${CHALK_CMD_LABEL[nx]}.` : 'Đã đặt xong dải nút. Trên bảng: chạm nhanh vào ô = lệnh của ô.');
      }
      const c = calibRef.current;
      if (c && hold && hold.id === e.pointerId) {
        const r = cornerFromHold(c.pts, hold.pts, e.timeStamp - hold.t0);
        hold = null;
        holdEnd = e.timeStamp;
        if ('err' in r) return setSaved(r.err);
        setSaved('');
        const pts = [...c.pts, r.ok];
        // ghi ngay vào ref: chạm kế tiếp có thể tới trước lần vẽ lại
        if (pts.length < 4) return setCalib((calibRef.current = {step: pts.length, pts}));
        setCalib((calibRef.current = null));
        const h = homography(pts, SCREEN);
        if (!h) return setSaved('Bốn góc thẳng hàng hoặc sai thứ tự — làm lại hiệu chỉnh.');
        const next = {...cfgRef.current, map: h};
        setCfg(next);
        saveChalkFrame(next);
        setTrail([]);
        return setSaved('Đã hiệu chỉnh 4 góc và lưu. Viết thử: nét phải ra đúng hướng, đúng chỗ.');
      }
      if (!map.delete(e.pointerId)) return;
      setLive([...map.values()]);
      if (!map.size && g) {
        const s = g;
        setGestures((xs) => [...xs.slice(-39), `${new Date().toLocaleTimeString('vi-VN')} ${Math.round(performance.now() - s.t0)}ms điểm=${s.pts} vết=${Math.round(s.px)}px khung=${Math.round(s.x1 - s.x0)}×${Math.round(s.y1 - s.y0)}`]);
        g = null;
      }
    };
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, []);

  const suggested = thresholdBetween(chalk, hand);
  // đầu phấn dày nhất đã đo (bỏ 10% to nhất do nhiễu): vết tới cỡ này luôn là phấn
  const tipPx = suggested !== null ? Math.min(suggested, Math.ceil([...chalk].sort((a, b) => a - b)[Math.floor(0.9 * (chalk.length - 1))])) : cfg.tipPx;
  const pose = poseLimits(fist, open);
  const nowPose = live.length ? poseOf(handSpan(live.map((q) => ({x: q.x, y: q.y, r: Math.max(q.w, q.h) / 2}))), {...cfg, ...pose}, env.w || 1) : undefined;
  const secs = (performance.now() - stats.t0) / 1000;
  const report = {
    ...env,
    pointerTypes: stats.types,
    maxSimultaneous: stats.maxPoints,
    contactPx: stats.maxPx ? [stats.minPx, stats.maxPx] : null,
    reportsPressure: stats.pressure,
    moveRateHz: secs > 0 ? Math.round(stats.moves / secs) : 0,
    corners,
    chalkSamples: chalk.length,
    handSamples: hand.length,
    chalkPx: spread(chalk),
    handPx: spread(hand),
    fistSpan: spread(fist),
    openSpan: spread(open),
    suggestedPose: pose,
    recent,
    gestures,
    raw: rawRef.current.slice(-1500),
    suggestedHandPx: suggested,
    config: cfg,
  };
  const sizeless = stats.maxPx > 0 && stats.maxPx <= 2;
  // gửi báo cáo về máy chủ bảng (đọc ở /api/khung-log) để kiểm khung từ xa khi thầy cô đang đứng ở bảng
  const reportJson = JSON.stringify(report);
  const reportRef = useRef(reportJson);
  reportRef.current = reportJson;
  useEffect(() => {
    let sent = '';
    const id = window.setInterval(() => {
      if (reportRef.current === sent) return;
      sent = reportRef.current;
      void fetch('/api/khung-log', {method: 'POST', body: sent}).catch(() => {});
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const save = (next: ChalkFrameConfig) => {
    setCfg(next);
    saveChalkFrame(next);
    setSaved(next.on ? 'Đã lưu, chế độ bảng phấn BẬT. Mở lại bảng để áp dụng.' : 'Đã lưu, chế độ bảng phấn TẮT.');
  };

  const btn = 'min-h-[40px] rounded-full border border-[#1D1B16]/25 bg-white px-4 text-sm font-medium text-[#1D1B16]';
  return (
    <main className="fixed inset-0 select-none overflow-hidden bg-[#1F2A24] text-[#F3EFE6]" style={{touchAction: 'none'}} data-testid="khung-page">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className={`absolute h-[90px] w-[90px] border-2 ${corners[i] ? 'border-emerald-400 bg-emerald-400/20' : 'border-dashed border-white/40'}`} style={{[i % 2 ? 'right' : 'left']: 0, [i < 2 ? 'top' : 'bottom']: 0}} />
      ))}
      <svg className="pointer-events-none absolute inset-0 h-full w-full">
        {/* mỗi mã điểm một đường liền: đường đứt ở đây là khung mất dấu (đổi mã), không phải do cách vẽ */}
        {[...trail.reduce((m, p) => m.set(p.id, [...(m.get(p.id) ?? []), p]), new Map<number, typeof trail>())].map(([id, ps]) => (
          <polyline key={id} points={ps.map((p) => `${p.x},${p.y}`).join(' ')} fill="none" stroke={ps.some((p) => p.hand) ? '#F59E0B' : '#F3EFE6'} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
        ))}
        {CHALK_CMDS.map((c) => {
          const b = cfg.buttons?.[c];
          return b ? (
            <g key={c} data-testid={`khung-button-${c}`}>
              <circle cx={b[0] * env.w} cy={b[1] * env.h} r={BUTTON_R * env.w} fill="#F59E0B33" stroke="#F59E0B" strokeWidth={2} />
              <text x={b[0] * env.w} y={b[1] * env.h + 5} textAnchor="middle" fill="#F59E0B" fontSize={13}>{CHALK_CMD_LABEL[c]}</text>
            </g>
          ) : null;
        })}
        {live.map((c) => {
          const isHand = c.type === 'touch' && Math.max(c.w, c.h) > cfg.handPx;
          return (
            <g key={c.id}>
              <ellipse cx={c.x} cy={c.y} rx={Math.max(6, c.w / 2)} ry={Math.max(6, c.h / 2)} fill="none" stroke={isHand ? '#F59E0B' : '#F3EFE6'} strokeWidth={2} />
              <text x={c.x + Math.max(10, c.w / 2) + 6} y={c.y - 6} fill={isHand ? '#F59E0B' : '#F3EFE6'} fontSize={14}>
                {`#${c.id} ${c.type} ${Math.round(c.w)}×${Math.round(c.h)} ${isHand ? 'TAY' : 'PHẤN'}`}
              </text>
            </g>
          );
        })}
      </svg>

      {calib && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center" data-testid="khung-calib">
          <div className="absolute h-16 w-16 rounded-full border-4 border-[#F59E0B]" style={{left: SCREEN[calib.step][0] ? 'auto' : 8, right: SCREEN[calib.step][0] ? 8 : 'auto', top: SCREEN[calib.step][1] ? 'auto' : 8, bottom: SCREEN[calib.step][1] ? 8 : 'auto'}} />
          <p className="mt-40 rounded-2xl bg-[#F59E0B] px-6 py-4 text-center text-2xl font-semibold text-[#1D1B16]">
            Chạm và GIỮ nửa giây ở góc {CORNER_NAMES[calib.step]} của vùng viết trên bảng phấn ({calib.step + 1}/4)
            {saved && <span className="mt-2 block text-base font-medium">{saved}</span>}
          </p>
        </div>
      )}

      <section className="absolute left-1/2 top-6 w-[min(680px,92vw)] -translate-x-1/2 rounded-2xl bg-[#F3EFE6] p-4 text-[#1D1B16] shadow-xl" onPointerDown={(e) => e.stopPropagation()}>
        <h1 className="text-lg font-semibold">Khung cảm ứng trên bảng phấn</h1>
        <p className="mt-1 text-xs text-[#4B473D]">Bấm các nút bằng chuột / bàn di của máy. Làm lần lượt; bước xong có dấu ✓.</p>
        <ol className="mt-2 grid gap-1 text-xs" data-testid="khung-checklist">
          {[
            [gestures.length > 0, 'Khung nhận chạm: chạm thử lên bảng, màn hiện vết.'],
            [!!cfg.map, '“Hiệu chỉnh 4 góc”: chạm giữ lần lượt bốn góc vùng viết. Viết thử: nét phải ra đúng hướng.'],
            [chalk.length > 0 && hand.length > 0, '“Đo vết phấn” rồi viết vài nét; “Đo vết tay / vật” rồi áp bàn tay.'],
            [!!cfg.openPx || !!pose, '“Đo nắm tay” rồi nắm tay áp lên bảng, rê vài lần; “Đo xòe tay” rồi xòe tay xoa vài lần. Chưa đo thì dùng mức ước lượng.'],
            [!!cfg.buttons?.visualize, '“Đặt dải nút”: in dải nút, dán mép dưới vùng viết, chạm giữ lần lượt từng ô (ít nhất ô Trực quan).'],
            [cfg.on, '“Lưu và bật chế độ bảng phấn”.'],
          ].map(([ok, text], i) => (
            <li key={i} className={`flex gap-2 ${ok ? 'text-[#1F7A4D]' : 'text-[#1D1B16]'}`}>
              <b className="w-4 shrink-0">{ok ? '✓' : `${i + 1}.`}</b>
              {text as string}
            </li>
          ))}
          <li className="flex flex-wrap gap-x-3 gap-y-1" data-testid="khung-rest">
            <b className="w-4 shrink-0">·</b>
            {(() => {
              const st = restStats;
              const n = st.restDelayMs.length;
              if (!n) return `Tay tì khi viết: chưa có số đo. Viết trên bảng (tì tay như thường) rồi mở lại trang này. Thời gian chờ hiện tại ${HAND_WAIT_MS} ms.`;
              const avg = Math.round(st.restDelayMs.reduce((a, b) => a + b, 0) / n);
              return `Tay tì khi viết (${n} lần): phấn chạm sau tay trung bình ${avg} ms, lâu nhất ${Math.max(...st.restDelayMs)} ms; cỡ vết tay tì ${Math.min(...st.restPx)}–${Math.max(...st.restPx)} px. Thời gian chờ hiện tại ${HAND_WAIT_MS} ms${Math.max(...st.restDelayMs) > HAND_WAIT_MS ? ' — NGẮN HƠN số đo, cần tăng' : ''}.`;
            })()}
          </li>
          <li className="flex gap-2">
            <b className="w-4 shrink-0">·</b>
            <span>Trên bảng: phấn luôn là viết; đặt tay lên hình đã vẽ rồi kéo là mở mô hình và cầm vật; tì tay yên thì không đổi gì. <b>Nắm tay là tương tác</b> với mô hình, <b>xòe tay rồi xoa là xóa bảng</b>, đưa khăn qua lại cũng là xóa; nét trên màn chiếu xóa theo.</span>
          </li>
          <li className="flex flex-wrap gap-x-3 gap-y-1">
            <b className="w-4 shrink-0">7.</b>
            Thử:
            <a className="underline" href="/">bảng (viết đề → chạm nút Trực quan)</a>
            <a className="underline" href="/xem?id=PHYS_ELECTROMAGNET">nam châm điện (tay rê ngang kéo lõi sắt)</a>
            <a className="underline" href="/xem?q=con%20l%E1%BA%AFc%20%C4%91%C6%A1n">con lắc (chạm một thanh, tay kéo thanh đó)</a>
          </li>
        </ol>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button type="button" className={`${btn} !border-[#A8481C] !text-[#A8481C]`} onClick={() => { setCalib({step: 0, pts: []}); setSaved(''); }}>
            Hiệu chỉnh 4 góc
          </button>
          {cfg.map && (
            <button type="button" className={btn} onClick={() => { const {map: _m, ...rest} = cfg; void _m; setCfg(rest); saveChalkFrame(rest); setTrail([]); setSaved('Đã bỏ hiệu chỉnh 4 góc.'); }}>
              Bỏ hiệu chỉnh
            </button>
          )}
          <button type="button" className={btn} aria-pressed={!!placing} onClick={() => { const v = placing ? null : CHALK_CMDS[0]; setPlacing(v); setSaved(v ? `Chạm và GIỮ nửa giây vào ô ${CHALK_CMD_LABEL[v]} trên bảng phấn (1/${CHALK_CMDS.length}).` : ''); }}>
            {placing ? `Đang chờ ô ${CHALK_CMD_LABEL[placing]} (${CHALK_CMDS.indexOf(placing) + 1}/${CHALK_CMDS.length}) — bấm để dừng` : cfg.buttons ? 'Đặt lại dải nút' : 'Đặt dải nút'}
          </button>
          {placing && (
            <button type="button" className={btn} onClick={() => { const nx = CHALK_CMDS[CHALK_CMDS.indexOf(placing) + 1] ?? null; const rest = {...cfg.buttons}; delete rest[placing]; const next = {...cfg, buttons: rest}; setCfg(next); saveChalkFrame(next); setPlacing(nx); setSaved(nx ? `Bỏ ô ${CHALK_CMD_LABEL[placing]}. Tiếp: ô ${CHALK_CMD_LABEL[nx]}.` : 'Đã đặt xong dải nút.'); }}>
              Bỏ qua ô này
            </button>
          )}
          <a className={`${btn} inline-flex items-center`} href="/khung/in" target="_blank" rel="noreferrer">
            In dải nút
          </a>
          <span className="text-xs text-[#4B473D]">{cfg.map ? 'Đã hiệu chỉnh 4 góc' : 'Chưa hiệu chỉnh 4 góc'}</span>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" className={btn} aria-pressed={phase === 'chalk'} onClick={() => setPhase(phase === 'chalk' ? 'idle' : 'chalk')}>
            {phase === 'chalk' ? 'Đang đo phấn… bấm để dừng' : `Đo vết phấn (${chalk.length})`}
          </button>
          <button type="button" className={btn} aria-pressed={phase === 'hand'} onClick={() => setPhase(phase === 'hand' ? 'idle' : 'hand')}>
            {phase === 'hand' ? 'Đang đo tay… bấm để dừng' : `Đo vết tay / vật (${hand.length})`}
          </button>
          <button type="button" className={btn} aria-pressed={phase === 'fist'} onClick={() => setPhase(phase === 'fist' ? 'idle' : 'fist')}>
            {phase === 'fist' ? 'Đang đo nắm tay… bấm để dừng' : `Đo nắm tay (${fist.length})`}
          </button>
          <button type="button" className={btn} aria-pressed={phase === 'open'} onClick={() => setPhase(phase === 'open' ? 'idle' : 'open')}>
            {phase === 'open' ? 'Đang đo xòe tay… bấm để dừng' : `Đo xòe tay (${open.length})`}
          </button>
          <button type="button" className={btn} onClick={() => { setChalk([]); setHand([]); setFist([]); setOpen([]); setStats(fresh()); setTrail([]); setCorners([false, false, false, false]); }}>
            Đo lại
          </button>
        </div>
        <p className="mt-3 text-sm">
          Ngưỡng hiện dùng: <b>{cfg.handPx} px</b>
          {tipPx ? <> · đầu phấn tới <b>{tipPx} px</b></> : null}
          {suggested !== null && <> · đề xuất từ số đo: <b>{suggested} px</b></>}
          {chalk.length > 0 && hand.length > 0 && suggested === null && <span className="text-[#A8481C]"> · vết phấn và vết tay cùng cỡ: khung này không phân biệt được theo cỡ.</span>}
          {nowPose !== undefined && <> · đang chạm: <b data-testid="khung-pose">{nowPose === 'fist' ? 'nắm tay (tương tác)' : nowPose === 'open' ? 'xòe tay (xóa bảng)' : 'chưa rõ dáng tay'}</b></>}
          {pose && <> · nắm tay tới <b>{pose.fistPx} px</b>, xòe tay từ <b>{pose.openPx} px</b></>}
          {fist.length > 0 && open.length > 0 && !pose && <span className="text-[#A8481C]"> · nắm tay và xòe tay báo rộng gần như nhau: xòe rộng ngón hơn rồi đo lại.</span>}
          {sizeless && <span className="text-[#A8481C]"> · khung không báo cỡ vết chạm (mọi vết ≤ 2 px).</span>}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" className={`${btn} !bg-[#1D1B16] !text-[#F3EFE6]`} onClick={() => save({...cfg, on: true, handPx: suggested ?? cfg.handPx, ...(tipPx ? {tipPx} : {}), ...pose})}>
            Lưu và bật chế độ bảng phấn
          </button>
          <button type="button" className={btn} onClick={() => save({...cfg, on: false})}>
            Tắt
          </button>
          <a className={`${btn} inline-flex items-center`} href="/">
            Về bảng
          </a>
        </div>
        {saved && <p className="mt-2 text-xs text-[#1F7A4D]">{saved}</p>}
        <pre className="mt-3 max-h-48 overflow-auto rounded-xl bg-white p-2 text-[11px] leading-snug" data-testid="khung-report">
          {JSON.stringify(report, null, 1)}
        </pre>
      </section>
    </main>
  );
}
