/**
 * Gom chữ của một lần nghe: các đoạn đã chốt + đoạn tạm đang nói. Thuần dữ liệu, dùng chung cho mọi nhà cung cấp.
 * Chrome trên Android có lỗi lặp: đoạn chốt sau chứa nguyên đoạn chốt trước ("đòn bẩy" → "đòn bẩy có…") — thay chứ không nối thêm.
 */
export class TranscriptBuffer {
  private finals: string[] = [];
  private interim = '';
  private at = 0;

  setInterim(text: string) {
    this.interim = text.trim();
  }

  addFinal(text: string) {
    const t = text.trim();
    this.interim = '';
    if (!t) return;
    const last = this.finals[this.finals.length - 1];
    // nói lại y câu cũ ("tăng góc nghiêng" hai lần) là hai lệnh; máy gửi lặp thì tới liền nhau
    const twice = t === last && Date.now() - this.at > 800;
    this.at = Date.now();
    if (last !== undefined && t.startsWith(last) && !twice) this.finals[this.finals.length - 1] = t;
    else this.finals.push(t);
  }

  /** toàn bộ chữ đang có (đã chốt + tạm). Chrome Android có khi gửi chữ tạm gồm cả đoạn vừa chốt ("đòn bẩy" + tạm "đòn bẩy có…"): không lặp. */
  text(): string {
    const last = this.finals[this.finals.length - 1];
    const finals = last !== undefined && this.interim && this.interim.startsWith(last) ? this.finals.slice(0, -1) : this.finals;
    return [...finals, this.interim].filter(Boolean).join(' ');
  }

  /** chỉ phần đã chốt */
  finalText(): string {
    return this.finals.join(' ');
  }

  clear() {
    this.finals = [];
    this.interim = '';
  }
}
