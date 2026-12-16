/**
 * Mô hình nào nghe được giọng nói và nên gợi ý thầy cô nói gì — để nút micro trên thanh mô hình chỉ hiện khi nói được,
 * và dải "Đang nghe…" nói đúng lệnh của mô hình đang mở (lấy từ chính nhãn thanh trượt / tiêu đề bước, không viết tay).
 */
import {PRESETS} from '../presets';
import {controlsOf} from './speechGeneric';
import {stepsOf} from './speechSteps';
import {anatomyOf, tableOf} from './speechPick';

/** mô hình mẫu có thanh trượt (kể cả đòn bẩy), chuỗi bước, giải phẫu hoặc bảng tra */
export const voiceCapable = (id: string | undefined): boolean => !!id && !!PRESETS[id] && (controlsOf(id).length > 0 || !!stepsOf(id) || !!anatomyOf(id) || !!tableOf(id));

const fmt = (n: number) => String(Number(n.toPrecision(4))).replace('.', ',');
const short = (label: string) => label.replace(/\([^)]*\)/g, '').trim().replace(/\s+/g, ' ');

/** câu gợi ý ngắn: 'nói "bước 3", "bước tiếp", "quay lại", "tự chạy"' hoặc 'nói "Biên độ 4 cm, Chu kì 2 s"' */
export function voiceHint(id: string): string {
  const steps = stepsOf(id);
  if (steps) {
    const name = steps[Math.min(1, steps.length - 1)].title.replace(/[₀-₉]/g, (c) => String(c.charCodeAt(0) - 0x2080));
    return `nói “bước 3”, “bước tiếp”, “quay lại”, “tự chạy” hoặc tên bước (vd “${name}”)`;
  }
  const an = anatomyOf(id);
  if (an) {
    const eg = an.parts.slice(1, 3).map((p) => `“${p.label}”`).join(', ');
    return `nói tên bộ phận (vd ${eg}), “bỏ chọn”${an.tour?.length ? ', “đi theo”, “bộ phận tiếp”' : ''}${an.atlas ? `, “ẩn ${an.atlas.groups[0].label.replace(/\s*\(.*\)/, '').toLowerCase()}”, “tách rời”` : ''}`;
  }
  const tb = tableOf(id);
  if (tb) {
    const chem = tb.propDefs.some((p) => p.key === 'z');
    const eg = chem ? '“natri”, “nguyên tố Fe”, “số hiệu 26”' : tb.cells.slice(0, 2).map((c) => `“${c.label}”`).join(', ');
    const num = tb.propDefs.find((p) => p.numeric);
    return `nói tên ô (vd ${eg}), “bỏ chọn”${num ? `, “tô theo ${num.label.replace(/\s*\(.*\)/, '').toLowerCase()}”` : ''}`;
  }
  const cs = controlsOf(id).slice(0, 2);
  if (!cs.length) return '';
  const ex = cs.map((c) => {
    const v = c.min + c.step * Math.round(((c.max - c.min) / c.step) * 0.4);
    return `${short(c.label)} ${fmt(v)}${c.unit ? ' ' + c.unit : ''}`;
  });
  return `đọc tên đại lượng kèm số, vd “${ex.join(', ')}”; nói nhầm thì “à nhầm, …”`;
}
