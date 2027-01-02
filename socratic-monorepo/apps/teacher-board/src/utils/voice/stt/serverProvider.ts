import {apiBase} from '../../apiBase';
import {captureMic, MicError, type CaptureFn, type MicCapture} from './micCapture';
import type {SttErrorCode, SttHandlers, SttProvider, SttSession} from './types';

/**
 * Nhận giọng nói qua cầu nối của AI Engine (`/ws/stt`): bảng gửi PCM16 16 kHz, máy chủ chuyển tiếp tới nhà cung cấp STT
 * (khóa API ở lại máy chủ) và trả `{type:'partial'|'final', text}`. `partial` là TOÀN BỘ chữ từ lúc bắt đầu nghe (chữ chốt + chữ tạm).
 * Giao thức máy chủ → bảng: ready | partial | final | error{code} | end. Bảng → máy chủ: nhị phân (âm thanh), `{"type":"stop"}`.
 */
export interface SttStatus {
  available: boolean;
  provider?: string;
}

const STATUS_TTL_MS = 60_000;
let statusCache: {at: number; base: string; value: SttStatus} | null = null;

/** hỏi máy chủ có nhận giọng nói chuyên dụng không; nhớ 60 giây; quá 2,5 giây coi như không (không để thầy cô chờ) */
export async function fetchSttStatus(base = apiBase(), now = Date.now(), fetchFn: typeof fetch | undefined = typeof fetch !== 'undefined' ? fetch : undefined): Promise<SttStatus> {
  if (statusCache && statusCache.base === base && now - statusCache.at < STATUS_TTL_MS) return statusCache.value;
  let value: SttStatus = {available: false};
  if (fetchFn && base) {
    try {
      const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timer = setTimeout(() => ctl?.abort(), 2500);
      try {
        const res = await fetchFn(`${base}/api/v1/stt/status`, {signal: ctl?.signal});
        if (res.ok) {
          const j = await res.json();
          value = {available: j?.available === true, provider: typeof j?.provider === 'string' ? j.provider : undefined};
        }
      } finally {
        clearTimeout(timer);
      }
    } catch {
      /* mạng chập chờn: dùng đường lui */
    }
  }
  statusCache = {at: Date.now(), base, value};
  return value;
}
export const resetSttStatusCache = () => {
  statusCache = null;
};
/** kết quả lần hỏi gần nhất (mọi tuổi), không chờ mạng — để quyết định đồng bộ khi chạm mic */
export const peekSttStatus = (): SttStatus | null => statusCache?.value ?? null;

const SERVER_CODES: Record<string, SttErrorCode> = {not_configured: 'server-unavailable', busy: 'server-unavailable', quota: 'server-unavailable', upstream: 'server-unavailable', too_long: 'server-unavailable'};

export interface ServerDeps {
  base?: string;
  WebSocketCtor?: typeof WebSocket;
  capture?: CaptureFn;
  status?: () => Promise<SttStatus>;
  readyTimeoutMs?: number;
  /** chạm dừng: chờ máy chủ trả chữ chốt cuối tối đa chừng này */
  finishWaitMs?: number;
}

const wsUrl = (base: string) => base.replace(/^http/i, 'ws') + '/ws/stt';
/** micro mở rồi mà chừng này chưa có mẫu nào khác 0 (iPhone: micro còn bị phiên khác giữ): báo `silent` để đổi bộ nhận giọng */
export const MIC_SILENT_MS = 4000;
const MAX_QUEUE = 40; // 4 giây âm thanh chờ máy chủ sẵn sàng; quá thì bỏ khung cũ nhất

export function serverProvider(deps: ServerDeps = {}): SttProvider {
  return {
    id: 'server',
    start(h: SttHandlers): SttSession {
      const base = deps.base ?? apiBase();
      const WS = deps.WebSocketCtor ?? (typeof WebSocket !== 'undefined' ? WebSocket : undefined);
      const capture = deps.capture ?? captureMic;
      let stopped = false;
      let ws: WebSocket | null = null;
      let cap: MicCapture | null = null;
      let ready = false;
      let readyTimer: ReturnType<typeof setTimeout> | null = null;
      let finishing = false;
      let finishTimer: ReturnType<typeof setTimeout> | null = null;
      const queue: ArrayBuffer[] = [];
      let sound = false;
      let soundTimer: ReturnType<typeof setTimeout> | null = null;

      const cleanup = (graceful: boolean) => {
        if (soundTimer) clearTimeout(soundTimer);
        soundTimer = null;
        if (readyTimer) clearTimeout(readyTimer);
        readyTimer = null;
        if (finishTimer) clearTimeout(finishTimer);
        finishTimer = null;
        try {
          cap?.stop();
        } catch {
          /* đã dừng */
        }
        cap = null;
        const w = ws;
        ws = null;
        if (w) {
          try {
            if (graceful && w.readyState === 1) w.send(JSON.stringify({type: 'stop'}));
            w.close();
          } catch {
            /* đã đóng */
          }
        }
      };
      const fail = (code: SttErrorCode) => {
        if (stopped) return;
        stopped = true;
        cleanup(false);
        // đang chốt (thầy cô đã chạm dừng) mà đường truyền đóng/lỗi: kết thúc êm với chữ đã có, không báo lỗi
        if (finishing) h.onEnd();
        else h.onError(code);
      };
      const endOk = () => {
        if (stopped) return;
        stopped = true;
        cleanup(false);
        h.onEnd();
      };

      const send = (pcm: Int16Array) => {
        if (stopped || finishing) return;
        if (!sound && pcm.some((v) => v !== 0)) {
          sound = true;
          h.onTrace?.('có tiếng');
        }
        const buf = pcm.buffer.slice(pcm.byteOffset, pcm.byteOffset + pcm.byteLength) as ArrayBuffer;
        if (ready && ws && ws.readyState === 1) ws.send(buf);
        else {
          queue.push(buf);
          if (queue.length > MAX_QUEUE) queue.shift();
        }
      };

      void (async () => {
        if (!WS || !base) return fail('server-unavailable');
        const st = await (deps.status ?? (() => fetchSttStatus(base)))();
        if (stopped) return;
        if (!st.available) return fail('server-unavailable');
        try {
          ws = new WS(wsUrl(base));
        } catch {
          return fail('server-unavailable');
        }
        ws.binaryType = 'arraybuffer';
        readyTimer = setTimeout(() => fail('server-unavailable'), deps.readyTimeoutMs ?? 6000);
        ws.onmessage = (ev: MessageEvent) => {
          if (stopped || typeof ev.data !== 'string') return;
          let m: any;
          try {
            m = JSON.parse(ev.data);
          } catch {
            return;
          }
          if (m.type === 'ready') {
            ready = true;
            h.onTrace?.('ready');
            if (readyTimer) clearTimeout(readyTimer);
            readyTimer = null;
            for (const b of queue.splice(0)) ws?.send(b);
          } else if (m.type === 'partial') h.onPartial(String(m.text ?? ''));
          else if (m.type === 'final') h.onFinal(String(m.text ?? ''));
          else if (m.type === 'error') {
            h.onTrace?.(`error ${m.code}`);
            fail(SERVER_CODES[String(m.code)] ?? 'server-unavailable');
          } else if (m.type === 'end') endOk();
        };
        ws.onerror = () => fail(ready ? 'network' : 'server-unavailable');
        ws.onclose = () => fail(ready ? 'network' : 'server-unavailable');
        try {
          const c = await capture(send);
          if (stopped || finishing) {
            c.stop();
            return;
          }
          cap = c;
          h.onTrace?.('mic');
          if (!sound) soundTimer = setTimeout(() => !sound && !finishing && fail('silent'), MIC_SILENT_MS);
        } catch (e) {
          h.onTrace?.(`mic lỗi ${e instanceof MicError ? e.code : 'other'}`);
          fail(e instanceof MicError ? e.code : 'other');
        }
      })();

      return {
        stop() {
          if (stopped) return;
          stopped = true;
          cleanup(true);
        },
        finish() {
          if (stopped || finishing) return;
          finishing = true;
          // ngừng thu ngay rồi xin máy chủ chốt nốt chữ (máy chủ trả `final` + `end`)
          try {
            cap?.stop();
          } catch {
            /* đã dừng */
          }
          cap = null;
          if (!ws || !ready || ws.readyState !== 1) return endOk(); // chưa nối xong: không còn gì để chốt
          try {
            ws.send(JSON.stringify({type: 'stop'}));
          } catch {
            return endOk();
          }
          finishTimer = setTimeout(endOk, deps.finishWaitMs ?? 3500);
        },
      };
    },
  };
}
