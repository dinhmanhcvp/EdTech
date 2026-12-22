/**
 * Cổng máy cho tiến trình dựng (tools/lab-models/model_worker.py): chạy đúng bộ kiểm và bộ định tuyến của bảng trên một tệp.
 * `MODEL_SPEC=<tệp.json> npx vitest run src/__tests__/userModelGate.test.ts` → ghi `<tệp.json>.gate.json` = {errors}.
 * Tệp chỉ có {keyword} thì chỉ hỏi: bảng đã có mô phỏng cho câu này chưa. Không đặt MODEL_SPEC thì bỏ qua.
 */
import {readFileSync, writeFileSync} from 'node:fs';
import {it} from 'vitest';
import {matchInstantStemBlueprint} from '../components/canvas/SmartboardCanvas';
import {checkModel, presetIdOf} from '../utils/userModels/compile';
import {registerUserModel} from '../utils/userModels';
import type {UserModelSpec} from '../utils/userModels/types';

const file = process.env.MODEL_SPEC;

export function gate(data: UserModelSpec & {keyword?: string}): string[] {
  if (data.keyword) {
    const hit = matchInstantStemBlueprint(data.keyword)?.templateId;
    return hit ? [`bảng đã có mô phỏng ${hit} cho "${data.keyword}"`] : [];
  }
  try {
    const errors = checkModel(data);
    if (errors.length) return errors;
    registerUserModel(data);
    return data.examples.flatMap((q) => {
      const hit = matchInstantStemBlueprint(q)?.templateId;
      return hit === presetIdOf(data) ? [] : [`gõ "${q}" trên bảng mở ${hit ?? 'không gì cả'}`];
    });
  } catch (e) {
    return [`dữ liệu mô hình hỏng: ${e instanceof Error ? e.message : String(e)}`];
  }
}

it.skipIf(!file)('cổng máy', () => {
  writeFileSync(`${file}.gate.json`, JSON.stringify({errors: gate(JSON.parse(readFileSync(file!, 'utf-8')))}));
});
