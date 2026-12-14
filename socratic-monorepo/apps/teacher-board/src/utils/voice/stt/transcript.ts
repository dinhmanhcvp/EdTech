/**
 * Gom chữ của một lần nghe: các đoạn đã chốt + đoạn tạm đang nói. Thuần dữ liệu, dùng chung cho mọi nhà cung cấp.
 * Chrome trên Android có lỗi lặp: đoạn chốt sau chứa nguyên đoạn chốt trước ("đòn bẩy" → "đòn bẩy có…") — thay chứ không nối thêm.
 */
export class TranscriptBuffer {
  private finals: string[] = [];
  private interim = '';

  setInterim(text: string) {
    this.interim = text.trim();
  }

  addFinal(text: string) {
    const t = text.trim();
    this.interim = '';
    if (!t) return;
    const last = this.finals[this.finals.length - 1];
    if (last !== undefined && t.startsWith(last)) this.finals[this.finals.length - 1] = t;
    else this.finals.push(t);
  }

  /** toàn bộ chữ đang có (đã chốt + tạm) */
  text(): string {
    return [...this.finals, this.interim].filter(Boolean).join(' ');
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
