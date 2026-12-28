/**
 * Đọc to, LUÔN bằng giọng tiếng Việt. Có giọng Việt của máy / trình duyệt thì dùng; không có (Chrome trên Windows chỉ có giọng Anh)
 * thì lấy giọng Việt qua máy chủ (`POST /api/v1/tts`, không cần khóa). Không giọng nào được thì im và báo `onViMissing`:
 * giọng nước ngoài đọc chữ Việt thành vô nghĩa.
 */
const MAX_CHARS = 180; // giới hạn một lần đọc của máy chủ là 200 kí tự
const VOICES_WAIT_MS = 800;

let turn = 0;
let queue: Promise<void> = Promise.resolve();
let skip: (() => void) | null = null;
let missing = false;
let now: HTMLAudioElement | null = null;
const watchers = new Set<(missing: boolean) => void>();
const setMissing = (v: boolean) => {
  if (v === missing) return;
  missing = v;
  watchers.forEach((f) => f(v));
};
/** gọi ngay với trạng thái hiện tại, rồi mỗi khi đổi: `true` = không có giọng Việt nào đọc được */
export function onViMissing(f: (missing: boolean) => void): () => void {
  watchers.add(f);
  f(missing);
  return () => void watchers.delete(f);
}

const RATE_KEY = 'socratic.narrate.rate';
let rate = 0;
/** Tốc độ đọc đã chọn trên máy này (1 = nguyên gốc). Giọng lấy về đọc khá chậm nên mặc định nhanh hơn một chút. */
export function viRate(): number {
  if (!rate) {
    try {
      rate = Number(localStorage.getItem(RATE_KEY));
    } catch {
      /* chế độ riêng tư */
    }
    if (!(rate >= 0.5 && rate <= 3)) rate = 1.25;
  }
  return rate;
}
/** đoạn đang phát đổi ngay; giọng có sẵn trong máy thì đổi từ lần đọc sau */
export function setViRate(r: number): number {
  rate = r;
  if (now) now.playbackRate = r;
  try {
    localStorage.setItem(RATE_KEY, String(r));
  } catch {
    /* chế độ riêng tư: chỉ giữ trong phiên */
  }
  return r;
}

const synth = () => (typeof speechSynthesis === 'undefined' || typeof SpeechSynthesisUtterance === 'undefined' ? undefined : speechSynthesis);
const viVoice = () => synth()?.getVoices().find((v) => /^vi(?:[-_]|$)/i.test(v.lang ?? ''));
/** danh sách giọng nạp muộn: lần đọc đầu tiên thường thấy danh sách rỗng */
const voicesReady = () => new Promise<void>((done) => {
  const s = synth();
  if (!s || s.getVoices().length) return done();
  const end = () => {
    clearTimeout(t);
    s.removeEventListener?.('voiceschanged', end);
    done();
  };
  const t = setTimeout(end, VOICES_WAIT_MS);
  s.addEventListener?.('voiceschanged', end);
});

/** lời dài → từng đoạn trọn câu, câu quá dài thì cắt ở dấu phẩy hoặc khoảng trắng */
export function speechPieces(text: string): string[] {
  const out: string[] = [];
  for (let s of text.split(/(?<=[.!?;…])\s+/)) {
    while (s.length > MAX_CHARS) {
      const head = s.slice(0, MAX_CHARS);
      const at = Math.max(head.lastIndexOf(', ') + 1, 0) || Math.max(head.lastIndexOf(' '), 0) || MAX_CHARS;
      out.push(s.slice(0, at).trim());
      s = s.slice(at).trim();
    }
    const last = out[out.length - 1];
    // đoạn đầu để ngắn cho tiếng ra sớm, các đoạn sau gộp lại cho liền mạch
    if (out.length > 1 && last.length + s.length < MAX_CHARS) out[out.length - 1] = `${last} ${s}`;
    else if (s) out.push(s);
  }
  return out.filter((s) => /[\p{L}\d]/u.test(s));
}

function sayLocal(voice: SpeechSynthesisVoice, parts: string[]): void {
  setMissing(false);
  for (const part of parts) {
    const u = new SpeechSynthesisUtterance(part);
    u.lang = 'vi-VN';
    u.voice = voice;
    u.rate = viRate();
    synth()!.speak(u);
  }
}
const fetchPart = async (text: string, base: string): Promise<Blob | null> => {
  try {
    const r = await fetch(`${base}/api/v1/tts`, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({text})});
    return r.ok ? await r.blob() : null;
  } catch {
    return null;
  }
};
/** false: trình duyệt không cho phát (chưa ai chạm vào trang) hoặc bị dừng */
const play = (blob: Blob) => new Promise<boolean>((done) => {
  const url = URL.createObjectURL(blob);
  const audio = new Audio(url);
  const end = (ok: boolean) => {
    skip = null;
    now = null;
    URL.revokeObjectURL(url);
    done(ok);
  };
  skip = () => {
    audio.pause();
    end(false);
  };
  audio.onended = () => end(true);
  audio.onerror = () => end(false);
  audio.playbackRate = viRate(); // trình duyệt giữ nguyên cao độ, chỉ đọc nhanh hơn
  now = audio;
  audio.play().catch(() => end(false));
});
async function sayRemote(parts: string[], base: string, mine: number): Promise<void> {
  await voicesReady();
  if (mine !== turn) return;
  const voice = viVoice();
  if (voice) return sayLocal(voice, parts);
  let next = fetchPart(parts[0], base);
  for (let i = 0; i < parts.length; i++) {
    const blob = await next;
    if (mine !== turn) return;
    setMissing(!blob);
    if (!blob) return;
    if (i + 1 < parts.length) next = fetchPart(parts[i + 1], base); // lấy trước đoạn sau để không bị ngắt quãng
    if (!(await play(blob))) return;
  }
}

/** im ngay, bỏ mọi câu đang chờ */
export function stopVi(): void {
  turn++;
  queue = Promise.resolve();
  synth()?.cancel();
  skip?.();
}
/** Đọc `text` (đã qua `speechText`). cut = bỏ câu đang đọc dở. `base`: địa chỉ máy chủ AI. */
export function sayVi(text: string, base: string, cut = false): void {
  if (cut) stopVi();
  const parts = speechPieces(text);
  if (!parts.length) return;
  const voice = viVoice();
  if (voice) return sayLocal(voice, parts);
  const mine = turn;
  queue = queue.then(() => sayRemote(parts, base, mine)).catch(() => undefined);
}
