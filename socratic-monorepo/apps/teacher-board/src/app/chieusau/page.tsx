'use client';

import React, {useEffect, useRef, useState} from 'react';
import {colorize, makeDepthReader, median, nearestBlob, patchMedian, std, type DepthReader} from '../../utils/depthCam';

const MODES: [number, number][] = [[1280, 720], [848, 480], [640, 480], [640, 360], [480, 270], [424, 240]];
const FPS = [6, 15, 30, 60, 90];
const btn = 'rounded-full border border-[#1D1B16] px-3 py-1.5 text-sm font-medium hover:bg-[#1D1B16] hover:text-[#F3EFE6]';
const isDepth = (d: MediaDeviceInfo) => /depth/i.test(d.label);
const isRgb = (d: MediaDeviceInfo) => /realsense/i.test(d.label) && /rgb/i.test(d.label);

type Sample = {t: number; near: number; count: number; valid: number; cur: number};
type Live = {fps: number; lat: number; near: number; count: number; valid: number; cur: number; bits: string; size: string};
type Noise = {at: number; x: number; y: number; frames: number; meanMm: number; temporalStdMm: number; holeRate: number; centerStdMm: number};

/**
 * Thử nhanh camera chiều sâu USB: ảnh màu + bản đồ độ sâu tô màu + khoảng cách tại điểm chuột / ngón chạm.
 * Mở bằng Chrome thật (khung trình duyệt nhúng không có camera). Số đo gửi về `/api/chieusau-log` mỗi 2 giây.
 */
export default function ChieuSauPage() {
  const depthVid = useRef<HTMLVideoElement>(null);
  const rgbVid = useRef<HTMLVideoElement>(null);
  const view = useRef<HTMLCanvasElement>(null);
  const [devices, setDevices] = useState<{label: string; id: string}[]>([]);
  const [mode, setMode] = useState('848x480@30');
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const [range, setRange] = useState<[number, number]>([200, 1500]);
  const rangeRef = useRef(range);
  rangeRef.current = range;
  const [live, setLive] = useState<Live | null>(null);
  const [msg, setMsg] = useState('');
  const [noise, setNoise] = useState<Noise[]>([]);
  const [scan, setScan] = useState<{mode: string; ok: boolean; got?: string}[]>([]);
  const st = useRef({
    reader: null as DepthReader | null,
    streams: [] as MediaStream[],
    cursor: null as [number, number] | null,
    frames: [] as number[],
    lats: [] as number[],
    samples: [] as Sample[],
    lastSample: 0,
    measure: null as null | {x: number; y: number; vals: number[][]; centers: number[]},
    auto: null as null | {x: number; y: number; vals: number[][]; centers: number[]; near0: number},
    autoNoise: [] as Noise[],
    info: {} as Record<string, unknown>,
    stop: false,
    last: null as null | Live,
  });

  const stopAll = () => {
    const s = st.current;
    s.stop = true;
    s.streams.forEach((m) => m.getTracks().forEach((t) => t.stop()));
    s.streams = [];
    s.reader?.dispose();
    s.reader = null;
  };

  const list = async () => {
    let ds = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'videoinput');
    if (ds.some((d) => !d.label)) {
      (await navigator.mediaDevices.getUserMedia({video: true})).getTracks().forEach((t) => t.stop());
      ds = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'videoinput');
    }
    setDevices(ds.map((d) => ({label: d.label, id: d.deviceId})));
    return ds;
  };

  // đọc chế độ qua ref: lúc quay lại tab, hàm cũ trong sự kiện vẫn mở đúng chế độ đang chọn
  const start = async (m = modeRef.current) => {
    stopAll();
    const s = st.current;
    s.stop = false;
    s.frames = [];
    s.lats = [];
    setMsg('Đang mở camera…');
    try {
      const ds = await list();
      const dd = ds.find(isDepth);
      if (!dd) return setMsg('Không thấy camera nào có tên chứa "Depth". Cắm camera vào cổng USB 3 rồi bấm lại.');
      const [wh, fps] = m.split('@');
      const [w, h] = wh.split('x').map(Number);
      const ds2 = await navigator.mediaDevices.getUserMedia({video: {deviceId: {exact: dd.deviceId}, width: {exact: w}, height: {exact: h}, frameRate: {ideal: Number(fps)}}});
      s.streams.push(ds2);
      const tr = ds2.getVideoTracks()[0];
      s.info = {depthLabel: dd.label, settings: tr.getSettings(), capabilities: tr.getCapabilities?.()};
      const rd = ds.find(isRgb);
      if (rd) {
        try {
          const rs = await navigator.mediaDevices.getUserMedia({video: {deviceId: {exact: rd.deviceId}, width: {ideal: 640}, height: {ideal: 480}, frameRate: {ideal: 30}}});
          s.streams.push(rs);
          rgbVid.current!.srcObject = rs;
          await rgbVid.current!.play();
          s.info.rgb = {label: rd.label, settings: rs.getVideoTracks()[0].getSettings(), capabilities: rs.getVideoTracks()[0].getCapabilities?.()};
        } catch (e) {
          s.info.rgb = {label: rd.label, error: String(e)};
        }
      }
      const v = depthVid.current!;
      v.srcObject = ds2;
      await v.play();
      const W = v.videoWidth;
      const H = v.videoHeight;
      s.reader = makeDepthReader(W, H);
      const cv = view.current!;
      cv.width = W;
      cv.height = H;
      const ctx = cv.getContext('2d')!;
      const img = ctx.createImageData(W, H);
      setMsg('');
      const onFrame = (now: number, meta: VideoFrameCallbackMetadata) => {
        if (s.stop || !s.reader) return;
        const d = s.reader.read(v);
        s.frames.push(now);
        while (s.frames.length && now - s.frames[0] > 1000) s.frames.shift();
        // captureTime của camera USB là lúc trình duyệt nhận khung (không phải lúc phơi sáng): chỉ là cận dưới của độ trễ
        if (meta.captureTime) s.lats.push(performance.now() - meta.captureTime);
        if (s.lats.length > 120) s.lats.shift();
        const blob = nearestBlob(d, W, H);
        const cur = s.cursor ? patchMedian(d, W, H, s.cursor[0], s.cursor[1]) : 0;
        // nửa trên byte thấp toàn 0 nghĩa là trình duyệt đã cắt còn 8 bit
        let low = 0;
        let nz = 0;
        for (let i = 0; i < d.length; i += 97) if (d[i]) { nz++; if (d[i] & 0xff) low++; }
        colorize(d, img.data, rangeRef.current[0], rangeRef.current[1]);
        ctx.putImageData(img, 0, 0);
        if (blob) {
          ctx.strokeStyle = '#fff';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(blob.x, blob.y, 10, 0, 7);
          ctx.stroke();
        }
        if (s.cursor) {
          ctx.strokeStyle = '#000';
          ctx.strokeRect(s.cursor[0] - 4, s.cursor[1] - 4, 9, 9);
        }
        /** cộng một khung hình vào cửa sổ đo nhiễu (ô 11×11 cố định); đủ `n` khung → kết quả */
        const feed = (mm: NonNullable<typeof s.measure>, n: number): Noise | null => {
          const vals: number[] = [];
          for (let y = mm.y - 5; y <= mm.y + 5; y++) for (let x = mm.x - 5; x <= mm.x + 5; x++) vals.push(x >= 0 && y >= 0 && x < W && y < H ? d[y * W + x] : 0);
          mm.vals.push(vals);
          mm.centers.push(d[mm.y * W + mm.x]);
          if (mm.vals.length < n) return null;
          const per = vals.map((_, k) => mm.vals.map((f) => f[k]).filter(Boolean));
          const stds = per.filter((p) => p.length > n / 2).map(std);
          const all = per.flat();
          return {
            at: Date.now(),
            x: mm.x,
            y: mm.y,
            frames: mm.vals.length,
            meanMm: Math.round(all.reduce((a, b) => a + b, 0) / (all.length || 1)),
            temporalStdMm: Math.round(median(stds) * 10) / 10,
            holeRate: Math.round((1 - all.length / (mm.vals.length * vals.length)) * 1000) / 1000,
            centerStdMm: Math.round(std(mm.centers.filter(Boolean)) * 10) / 10,
          };
        };
        if (s.measure) {
          const n = feed(s.measure, 90);
          if (n) {
            s.measure = null;
            setNoise((ns) => [...ns, n]);
          }
        }
        // tự đo: mỗi 30 khung hình lấy ô tại vật gần nhất; chỉ ghi khi tay đứng yên (mặt gần đổi ≤ 15 mm)
        if (!s.auto && blob) s.auto = {x: blob.x, y: blob.y, vals: [], centers: [], near0: blob.mm};
        if (s.auto) {
          const n = feed(s.auto, 30);
          if (n) {
            if (blob && Math.abs(blob.mm - s.auto.near0) <= 15 && n.holeRate < 0.9) s.autoNoise = [...s.autoNoise.slice(-199), n];
            s.auto = null;
          }
        }
        if (now - s.lastSample > 100) {
          s.lastSample = now;
          s.samples.push({t: Math.round(performance.now()), near: blob?.mm ?? 0, count: blob?.count ?? 0, valid: Math.round((blob?.valid ?? 0) * 1000) / 1000, cur});
          if (s.samples.length > 900) s.samples.shift();
          s.last = {fps: s.frames.length, lat: Math.round(median(s.lats) * 10) / 10, near: blob?.mm ?? 0, count: blob?.count ?? 0, valid: blob?.valid ?? 0, cur, bits: nz ? (low ? '16 bit' : 'chỉ 8 bit') : '?', size: `${W}×${H}`};
        }
        v.requestVideoFrameCallback(onFrame);
      };
      v.requestVideoFrameCallback(onFrame);
    } catch (e) {
      setMsg(`Không mở được: ${e instanceof Error ? `${e.name}: ${e.message}` : String(e)}`);
    }
  };

  /** thử lần lượt mọi cỡ × nhịp: chế độ nào camera thật sự cho (để biết có đang cắm USB 3 không) */
  const scanModes = async () => {
    stopAll();
    const ds = await list();
    const dd = ds.find(isDepth);
    if (!dd) return setMsg('Không thấy camera độ sâu.');
    const out: {mode: string; ok: boolean; got?: string}[] = [];
    for (const [w, h] of MODES)
      for (const f of FPS) {
        setMsg(`Đang thử ${w}×${h}@${f}…`);
        try {
          const m = await navigator.mediaDevices.getUserMedia({video: {deviceId: {exact: dd.deviceId}, width: {exact: w}, height: {exact: h}, frameRate: {exact: f}, resizeMode: {exact: 'none'}} as MediaTrackConstraints});
          const g = m.getVideoTracks()[0].getSettings();
          out.push({mode: `${w}x${h}@${f}`, ok: true, got: `${g.width}x${g.height}@${g.frameRate}`});
          m.getTracks().forEach((t) => t.stop());
        } catch {
          out.push({mode: `${w}x${h}@${f}`, ok: false});
        }
        setScan([...out]);
      }
    st.current.info.scan = out;
    setMsg('Đã thử xong các chế độ.');
    void start();
  };

  useEffect(() => {
    const t = setInterval(() => {
      const s = st.current;
      if (s.last) setLive({...s.last});
    }, 200);
    const r = setInterval(() => {
      const s = st.current;
      if (!s.last || document.hidden) return;
      const body = {ua: navigator.userAgent, devices, info: s.info, live: s.last, noise, autoNoise: s.autoNoise, scan, samples: s.samples};
      void fetch('/api/chieusau-log', {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify(body)}).catch(() => {});
    }, 2000);
    return () => {
      clearInterval(t);
      clearInterval(r);
    };
  }, [devices, noise, scan]);

  useEffect(() => {
    if (new URLSearchParams(location.search).has('thu-che-do')) void scanModes();
    else void start();
    // tab ẩn thì nhả camera (Windows chỉ cho một chế độ mỗi lúc), quay lại thì mở lại
    const vis = () => (document.hidden ? stopAll() : void start());
    document.addEventListener('visibilitychange', vis);
    return () => {
      document.removeEventListener('visibilitychange', vis);
      stopAll();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pick = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = e.currentTarget;
    const r = c.getBoundingClientRect();
    st.current.cursor = [Math.round(((e.clientX - r.left) / r.width) * c.width), Math.round(((e.clientY - r.top) / r.height) * c.height)];
  };
  const measureNoise = () => {
    const s = st.current;
    setMsg('Giữ tay yên… bắt đầu đo sau 2 giây.');
    setTimeout(() => {
      const target = s.cursor ?? [view.current!.width >> 1, view.current!.height >> 1];
      s.measure = {x: target[0], y: target[1], vals: [], centers: []};
      setMsg('Đang đo 90 khung hình…');
      setTimeout(() => setMsg(''), 3500);
    }, 2000);
  };

  const cm = (mm: number) => (mm ? `${(mm / 10).toFixed(1)} cm` : '— (không đo được)');

  return (
    <main className="min-h-screen bg-[#1D1B16] p-4 text-[#F3EFE6]">
      <div className="grid gap-3 lg:grid-cols-2">
        <figure>
          <video ref={rgbVid} muted playsInline className="w-full rounded-xl bg-black" />
          <figcaption className="mt-1 text-xs opacity-70">Ảnh màu</figcaption>
        </figure>
        <figure>
          <canvas ref={view} className="w-full cursor-crosshair rounded-xl bg-black" onPointerMove={pick} onPointerDown={pick} data-testid="chieusau-depth" />
          <figcaption className="mt-1 text-xs opacity-70">
            Độ sâu: đỏ = gần ({range[0] / 10} cm) → tím = xa ({range[1] / 10} cm), đen = không đo được. Vòng trắng = vật gần nhất. Rê chuột / chạm để đọc khoảng cách.
          </figcaption>
        </figure>
      </div>
      <video ref={depthVid} muted playsInline className="hidden" />

      <section className="mt-4 rounded-2xl bg-[#F3EFE6] p-4 text-[#1D1B16]">
        <h1 className="text-lg font-semibold">Thử camera chiều sâu</h1>
        {msg && <p className="mt-1 text-sm text-[#A8481C]">{msg}</p>}
        <div className="mt-2 grid grid-cols-2 gap-2 text-sm sm:grid-cols-4" data-testid="chieusau-live">
          <p>Tại điểm chuột: <b className="text-xl">{live ? cm(live.cur) : '…'}</b></p>
          <p>Vật gần nhất: <b className="text-xl">{live ? cm(live.near) : '…'}</b></p>
          <p>Khung hình: <b>{live?.size}</b> · <b>{live?.fps}</b> hình/giây</p>
          <p>Trễ từ lúc chụp: <b>{live && Number.isFinite(live.lat) ? `${live.lat} ms` : '—'}</b> · <b>{live?.bits}</b> · đo được <b>{live ? Math.round(live.valid * 100) : 0}%</b> ảnh</p>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <select className="rounded-full border border-[#1D1B16] bg-transparent px-3 py-1.5 text-sm" value={mode} onChange={(e) => { setMode(e.target.value); void start(e.target.value); }}>
            {MODES.flatMap(([w, h]) => [15, 30, 60, 90].map((f) => `${w}x${h}@${f}`)).map((m) => <option key={m}>{m}</option>)}
          </select>
          <button type="button" className={btn} onClick={() => void start()}>Mở lại</button>
          <button type="button" className={btn} onClick={measureNoise}>Đo nhiễu (giữ tay yên tại điểm chuột)</button>
          <button type="button" className={btn} onClick={() => void scanModes()}>Thử mọi chế độ</button>
          <label className="text-sm">Gần <input type="number" step={50} className="w-20 rounded border px-1" value={range[0]} onChange={(e) => setRange([Number(e.target.value), range[1]])} /> mm</label>
          <label className="text-sm">Xa <input type="number" step={100} className="w-20 rounded border px-1" value={range[1]} onChange={(e) => setRange([range[0], Number(e.target.value)])} /> mm</label>
        </div>
        <p className="mt-3 text-xs text-[#4B473D]">
          Cách thử: (1) đưa bàn tay từ xa lại gần camera thật chậm, xem số &ldquo;Vật gần nhất&rdquo; và lúc bàn tay hóa đen; (2) giữ tay ở ~40 cm, đặt chuột lên lòng bàn tay, bấm &ldquo;Đo nhiễu&rdquo;; (3) đặt thước: so số trên màn với khoảng cách thật.
        </p>
        {noise.length > 0 && (
          <table className="mt-2 text-xs" data-testid="chieusau-noise">
            <thead><tr><th className="pr-3 text-left">Cách</th><th className="pr-3 text-left">Nhiễu theo thời gian (độ lệch chuẩn)</th><th className="pr-3 text-left">Lỗ</th></tr></thead>
            <tbody>{noise.map((n) => <tr key={n.at}><td className="pr-3">{cm(n.meanMm)}</td><td className="pr-3">{n.temporalStdMm} mm</td><td className="pr-3">{Math.round(n.holeRate * 100)}%</td></tr>)}</tbody>
          </table>
        )}
        {scan.length > 0 && <p className="mt-2 text-xs">Chế độ mở được: {scan.filter((s) => s.ok).map((s) => s.mode).join(', ') || 'không'}</p>}
        <p className="mt-2 text-xs text-[#4B473D]">Camera thấy: {devices.map((d) => d.label || '(chưa cấp quyền)').join(' · ')}</p>
      </section>
    </main>
  );
}
