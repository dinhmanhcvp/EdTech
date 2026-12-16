import {useEffect, useRef} from 'react';
import {voiceParamBus} from './voiceParamBus';

interface Range {
  key: string;
  min: number;
  max: number;
  step: number;
}

/** kẹp vào thang và làm tròn theo bước của thanh trượt cùng khóa (như khi kéo tay) */
export const snapToControl = (c: Range, v: number): number => Number(Math.min(c.max, Math.max(c.min, Math.round((v - c.min) / c.step) * c.step + c.min)).toFixed(6));

/**
 * Cho một mô hình nhận số do giọng nói đặt: đăng ký với `voiceParamBus` theo mã bài, mỗi số đi qua `set(key, giá trị đã kẹp thang)`.
 * `controls` để kẹp thang; bỏ trống nếu `set` đã tự kẹp. Số đang chờ (nói trước khi mô hình mở xong) được nhận ngay khi đăng ký.
 */
export function useVoiceParams(id: string, controls: Range[] | undefined, set: (key: string, v: number) => void): void {
  const ctl = useRef(controls);
  const setRef = useRef(set);
  ctl.current = controls;
  setRef.current = set;
  useEffect(
    () =>
      voiceParamBus.subscribe(id, (vals) => {
        for (const [k, v] of Object.entries(vals)) {
          const c = ctl.current?.find((q) => q.key === k);
          if (ctl.current && !c) continue; // khóa không có trên mô hình này
          setRef.current(k, c ? snapToControl(c, v) : v);
        }
      }),
    [id],
  );
}

/**
 * Mô hình chuỗi bước nghe lệnh giọng nói (speechSteps.ts): `step` tuyệt đối, `stepRel` tương đối so với mốc, `play` 1/0.
 * Mốc = bước đang hiện lúc nhận lệnh đầu tiên của một lần bật mic (epoch của cầu nối đổi thì lấy mốc lại).
 */
export function useVoiceSteps(id: string, step: number, last: number, setStep: (s: number) => void, setPlaying: (on: boolean) => void): void {
  const cur = useRef(step);
  cur.current = step;
  const fns = useRef({setStep, setPlaying, last});
  fns.current = {setStep, setPlaying, last};
  useEffect(() => {
    let seen = -1;
    let base = 0;
    let merged: Record<string, number> = {};
    return voiceParamBus.subscribe(id, (vals, epoch) => {
      if (epoch !== seen) {
        seen = epoch;
        base = cur.current;
        merged = {};
      }
      merged = {...merged, ...vals};
      const {setStep: ss, setPlaying: sp, last: n} = fns.current;
      if ('step' in vals || 'stepRel' in vals) {
        ss(Math.min(n, Math.max(0, (merged.step ?? base) + (merged.stepRel ?? 0))));
        if (!('play' in vals)) sp(false); // đi tới bước cụ thể thì thôi tự chạy
      }
      if ('play' in vals) {
        if (vals.play === 1 && cur.current >= n && !('step' in vals || 'stepRel' in vals)) ss(0); // như nút "Tự chạy": đang ở cuối thì chạy lại từ đầu
        sp(vals.play === 1);
      }
    });
  }, [id]);
}

/**
 * Mô hình nghe LỆNH (giải phẫu, bảng tra — speechPick.ts): mỗi nhịp nhận phần ĐỔI (`vals`) và trạng thái gộp của lần bật mic này
 * (`merged`, xóa khi epoch đổi). Bên dùng làm theo các bộ đếm `…N` đổi trong `vals`.
 */
export function useVoiceCommands(id: string, on: (vals: Record<string, number>, merged: Record<string, number>, fresh: boolean) => void): void {
  const fn = useRef(on);
  fn.current = on;
  useEffect(() => {
    let seen = -1;
    let merged: Record<string, number> = {};
    return voiceParamBus.subscribe(id, (vals, epoch) => {
      const fresh = epoch !== seen;
      if (fresh) {
        seen = epoch;
        merged = {};
      }
      merged = {...merged, ...vals};
      fn.current(vals, merged, fresh);
    });
  }, [id]);
}
