/** Chấm một lần nói của trang so sánh nhà cung cấp: câu mẫu + số cần hiểu được → đúng/sai từng tham số. */
import {interpretSpeech} from './speechModels';

export interface BenchSentence {
  text: string;
  /** khóa thanh trượt → giá trị đúng (đơn vị của mô hình) */
  expect: Record<string, number>;
}

/** 20 câu đòn bẩy đủ kiểu đọc: chữ số, số bằng chữ, đơn vị đọc dài, có từ chỉ bên, số lẻ */
export const BENCH_SENTENCES: BenchSentence[] = [
  {text: 'Đòn bẩy có cánh tay đòn là 50 cm và 80 cm với hai vật lần lượt là 10 kg và 50 kg', expect: {d1: 0.5, d2: 0.8, m1: 10, m2: 50}},
  {text: 'Đòn bẩy, vật bên trái nặng 20 kg cách điểm tựa 40 cm, vật bên phải nặng 10 kg cách điểm tựa 80 cm', expect: {m1: 20, d1: 0.4, m2: 10, d2: 0.8}},
  {text: 'Cho đòn bẩy có hai cánh tay đòn năm mươi xăng-ti-mét và một mét, hai vật mười ki-lô-gam và năm ki-lô-gam', expect: {d1: 0.5, d2: 1, m1: 10, m2: 5}},
  {text: 'Đòn bẩy cân bằng với vật thứ nhất ba ki-lô-gam cách điểm tựa hai mét, vật thứ hai sáu ki-lô-gam', expect: {m1: 3, d1: 2, m2: 6}},
  {text: 'Một đòn bẩy có cánh tay đòn 1,5 m và 0,5 m, treo hai vật 4 kg và 12 kg', expect: {d1: 1.5, d2: 0.5, m1: 4, m2: 12}},
  {text: 'Đòn bẩy có cánh tay đòn hai mươi lăm xen-ti-mét và bảy mươi lăm xen-ti-mét, vật hai mươi ki-lô-gam và tám ki-lô-gam', expect: {d1: 0.25, d2: 0.75, m1: 20, m2: 8}},
  {text: 'Đòn bẩy hai mét rưỡi và một mét, vật 6 kg và 15 kg', expect: {d1: 2.5, d2: 1, m1: 6, m2: 15}},
  {text: 'Đòn bẩy có vật 30 kg ở cánh tay đòn 60 cm và vật 90 kg', expect: {m1: 30, d1: 0.6, m2: 90}},
  {text: 'Đòn bẩy cánh tay đòn 100 cm và 200 cm, vật 8 kg và 4 kg', expect: {d1: 1, d2: 2, m1: 8, m2: 4}},
  {text: 'Đòn bẩy có hai vật năm ki-lô-gam và mười lăm ki-lô-gam, cánh tay đòn ba mét và một mét', expect: {m1: 5, m2: 15, d1: 3, d2: 1}},
  {text: 'Đòn bẩy cánh tay đòn bên phải 80 cm vật 50 kg, bên trái 50 cm vật 10 kg', expect: {d2: 0.8, m2: 50, d1: 0.5, m1: 10}},
  {text: 'Đòn bẩy vật 12 kg và 18 kg, cánh tay đòn 90 cm và 60 cm', expect: {m1: 12, m2: 18, d1: 0.9, d2: 0.6}},
  {text: 'Cho đòn bẩy có điểm tựa, hai cánh tay đòn 30 cm và 70 cm, hai vật 7 kg và 3 kg', expect: {d1: 0.3, d2: 0.7, m1: 7, m2: 3}},
  {text: 'Đòn bẩy một trăm xăng-ti-mét và năm mươi xăng-ti-mét với vật hai ki-lô-gam và bốn ki-lô-gam', expect: {d1: 1, d2: 0.5, m1: 2, m2: 4}},
  {text: 'Đòn bẩy có vật 2,5 kg và 5 kg cách điểm tựa 2 m và 1 m', expect: {m1: 2.5, m2: 5, d1: 2, d2: 1}},
  {text: 'Đòn bẩy cánh tay đòn bốn mươi xăng-ti-mét và sáu mươi xăng-ti-mét vật mười lăm ki-lô-gam và mười ki-lô-gam', expect: {d1: 0.4, d2: 0.6, m1: 15, m2: 10}},
  {text: 'Đòn bẩy vật 40 kg và 25 kg, cánh tay đòn 50 cm và 80 cm', expect: {m1: 40, m2: 25, d1: 0.5, d2: 0.8}},
  {text: 'Một đòn bẩy có hai cánh tay đòn 1 m và 3 m, vật 9 kg và 3 kg', expect: {d1: 1, d2: 3, m1: 9, m2: 3}},
  {text: 'Đòn bẩy vật bên trái 6 kg cánh tay đòn 2 m, vật bên phải 4 kg', expect: {m1: 6, d1: 2, m2: 4}},
  {text: 'Đòn bẩy cánh tay đòn 70 cm và 35 cm, vật 5 kg và 10 kg', expect: {d1: 0.7, d2: 0.35, m1: 5, m2: 10}},
];

export interface BenchScore {
  ok: boolean;
  wrong: string[];
  missing: string[];
}

export function scoreSpeech(text: string, expect: Record<string, number>): BenchScore {
  const r = interpretSpeech(text);
  const got = r?.params ?? {};
  const wrong: string[] = [];
  const missing: string[] = [];
  for (const [k, v] of Object.entries(expect)) {
    if (!(k in got)) missing.push(k);
    else if (Math.abs(got[k] - v) > 1e-9) wrong.push(`${k}: nghe ${got[k]} ≠ ${v}`);
  }
  for (const k of Object.keys(got)) if (!(k in expect)) wrong.push(`${k}: thừa`);
  return {ok: !wrong.length && !missing.length, wrong, missing};
}
