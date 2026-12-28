import {useEffect, useRef} from 'react';
import {rememberValues} from '../liveModel';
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
        rememberValues(vals); // để "hoàn tác" được cả số đặt thẳng theo lời
        for (const [k, v] of Object.entries(vals)) {
          const c = ctl.current?.find((q) => q.key === k);
          if (ctl.current && !c) continue; // khóa không có trên mô hình này
          setRef.current(k, c ? snapToControl(c, v) : v);
        }
      }),
    [id],
  );
}
