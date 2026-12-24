/**
 * NGÂN HÀNG CÂU HỎI của từng mô hình trực quan, soạn sẵn theo chương trình GDPT 2018. Bài kiểm tra cuối tiết lấy từ đây, không gọi AI.
 * Mỗi mô hình một khối, đúng thứ tự:
 *
 *   # MÃ_MÔ_HÌNH [MÃ_KHÁC …]
 *   @ Lớp · chủ đề trong chương trình ("Mở rộng" khi mô hình vượt chương trình; khi đó câu hỏi vẫn bám phần kiến thức trong chương trình)
 *   ? lý thuyết và công thức cần nhớ, đưa cho học sinh khi vẫn chưa ra (mỗi câu một dòng trên màn hình)
 *   = tình huống của câu đúng/sai | điều cần nghĩ lại khi xét sai
 *   + ý đúng | vì sao đúng          (bốn ý như dạng câu đúng/sai của đề thi tốt nghiệp THPT từ 2025)
 *   - ý sai | vì sao sai
 *   ~ câu phản biện: lời nói, quảng cáo, phép thử… cần đánh giá | gợi mở | ý cốt lõi
 *   > ba câu hỏi dẫn dắt từng bước | … | …   (không bước nào nói ra kết quả)
 *   * phương án đúng
 *   . phương án sai (hai)
 *   ! câu sâu, chỉ dùng khi thầy cô khoanh trọng tâm | gợi mở | ý cốt lõi
 *   > ba câu hỏi dẫn dắt từng bước
 *   * phương án đúng
 *   . phương án sai (ba)
 *
 * Thứ tự ý và phương án trong tệp không quan trọng: lúc ra đề đều được xáo lại (utils/lessonQuiz.ts).
 */
import {byModel} from '../story';
import {TOAN} from './toan';
import {LY} from './ly';
import {HOA} from './hoa';
import {SINH} from './sinh';
import {MAY} from './may';
import {VE_TAY} from './veTay';

export interface BankChoice {
  q: string;
  hint: string;
  key: string;
  steps: string[];
  /** phương án đúng đứng đầu */
  options: string[];
}
export interface BankEntry {
  topic: string;
  theory: string[];
  tf: {q: string; hint: string; items: {text: string; right: boolean; why: string}[]};
  critical: BankChoice;
  deep: BankChoice;
}

const cut = (l: string) => l.slice(2).split(' | ').map((x) => x.trim());
export function parseBank(text: string): Record<string, BankEntry> {
  const out: Record<string, BankEntry> = {};
  for (const block of text.split(/^# /m).slice(1)) {
    const [head, ...lines] = block.split('\n').map((l) => l.trim()).filter(Boolean);
    const e: BankEntry = {topic: '', theory: [], tf: {q: '', hint: '', items: []}, critical: {q: '', hint: '', key: '', steps: [], options: []}, deep: {q: '', hint: '', key: '', steps: [], options: []}};
    let at = e.critical;
    for (const l of lines) {
      const [a, b = '', c = ''] = cut(l);
      if (l[0] === '@') e.topic = a;
      else if (l[0] === '?') e.theory = l.slice(2).split(/(?<=\.) (?=\S)/);
      else if (l[0] === '>') at.steps = cut(l);
      else if (l[0] === '=') Object.assign(e.tf, {q: a, hint: b});
      else if (l[0] === '+' || l[0] === '-') e.tf.items.push({text: a, right: l[0] === '+', why: b});
      else if (l[0] === '~' || l[0] === '!') Object.assign((at = l[0] === '~' ? e.critical : e.deep), {q: a, hint: b, key: c});
      else at.options.push(a);
    }
    for (const id of head.split(/\s+/)) out[id] = e;
  }
  return out;
}

export const BANK: Record<string, BankEntry> = Object.assign({}, ...[TOAN, LY, HOA, SINH, MAY, VE_TAY].map(parseBank));
export const bankOf = (id: string): BankEntry | null => byModel(BANK, id);
