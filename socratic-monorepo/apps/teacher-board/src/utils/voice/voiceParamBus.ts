/**
 * Cầu nối: giọng nói → thanh trượt của cảnh đang mở (SceneLab), không đi qua props nhiều tầng.
 *
 * - `publish(id, params)` ghi giá trị đang chờ cho bài `id` và báo người nghe;
 * - cảnh vừa mở xong nhận NGAY giá trị đang chờ (mở bài và đặt số xảy ra gần như cùng lúc, thứ tự không được làm mất số);
 * - `reset()` xóa giá trị chờ: gọi khi bắt đầu một lần nghe mới hoặc khi thầy cô đóng mô hình.
 */
type Params = Record<string, number>;
/** `epoch` tăng mỗi lần `reset()` (mỗi lần bật mic mới): bên nhận lệnh tương đối ("bước tiếp") lấy mốc lại khi epoch đổi */
type Listener = (p: Params, epoch: number) => void;

const pending = new Map<string, Params>();
let epoch = 0;
const listeners = new Map<string, Set<Listener>>();

export const voiceParamBus = {
  publish(id: string, params: Params) {
    if (!Object.keys(params).length) return;
    pending.set(id, {...(pending.get(id) ?? {}), ...params});
    listeners.get(id)?.forEach((fn) => fn(params, epoch));
  },
  /** trả hàm hủy đăng ký; nhận ngay giá trị đang chờ nếu có */
  subscribe(id: string, fn: Listener): () => void {
    const set = listeners.get(id) ?? new Set<Listener>();
    set.add(fn);
    listeners.set(id, set);
    const p = pending.get(id);
    if (p) fn({...p}, epoch);
    return () => {
      set.delete(fn);
      if (!set.size) listeners.delete(id);
    };
  },
  reset(id?: string) {
    if (id) pending.delete(id);
    else {
      pending.clear();
      epoch++;
    }
  },
};
