// E1 — nhãn 3D bị cắt "…" (khung hẹp) thì chạm vào để xem đủ chữ
import {describe, expect, it} from 'vitest';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {truncatedLabelAt, type LabelLike} from '../engines/families/Stage3D';

const lab = (text: string, r: [number, number, number, number], cut: boolean, opacity = '1'): LabelLike => ({
  textContent: text,
  scrollWidth: cut ? 300 : 100,
  clientWidth: 100,
  style: {opacity},
  getBoundingClientRect: () => ({left: r[0], top: r[1], right: r[2], bottom: r[3]}),
});

describe('chạm nhãn bị cắt thì hiện toàn văn', () => {
  const els = [lab('Khối bán trụ thủy tinh (chiết suất 1,50)', [10, 10, 110, 30], true), lab('Laser', [200, 10, 250, 30], false), lab('Ẩn nhưng bị cắt', [300, 10, 400, 30], true, '0')];
  it('trúng nhãn bị cắt → trả toàn văn (có dung sai 6 px cho ngón tay)', () => {
    expect(truncatedLabelAt(els, 50, 20)).toBe('Khối bán trụ thủy tinh (chiết suất 1,50)');
    expect(truncatedLabelAt(els, 114, 34)).toBe('Khối bán trụ thủy tinh (chiết suất 1,50)');
  });
  it('nhãn không bị cắt, nhãn đang ẩn, hoặc chạm ra ngoài → null', () => {
    expect(truncatedLabelAt(els, 220, 20)).toBeNull();
    expect(truncatedLabelAt(els, 350, 20)).toBeNull();
    expect(truncatedLabelAt(els, 150, 200)).toBeNull();
  });
  it('nhãn chồng nhau: nhãn tạo sau (vẽ trên) được ưu tiên', () => {
    expect(truncatedLabelAt([lab('dưới', [0, 0, 100, 20], true), lab('trên', [0, 0, 100, 20], true)], 10, 10)).toBe('trên');
  });
  it('Stage3D đánh dấu nhãn và hiện dải toàn văn khi chạm, không chặn kéo xoay cảnh', () => {
    const src = readFileSync(resolve(__dirname, '../engines/families/Stage3D.tsx'), 'utf8');
    expect(src).toContain('sp.dataset.label3d');
    expect(src).toContain('data-testid="stage-label-full"');
    expect(src).toMatch(/>= 6\) return;/); // kéo (xoay) thì không bật toàn văn
  });
});

import {nearestHiddenLabel} from '../engines/families/Stage3D';
describe('chạm chỗ có nhãn bị ẩn vì chật (điện thoại)', () => {
  const items = [{text: 'Laser', x: 40, y: 200}, {text: 'i = 30,0°', x: 120, y: 180}, {text: 'Khối bán trụ thủy tinh', x: 150, y: 150}];
  it('trả nhãn gần nhất trong 32 px', () => {
    expect(nearestHiddenLabel(items, 45, 205)).toBe('Laser');
    expect(nearestHiddenLabel(items, 130, 170)).toBe('i = 30,0°');
    expect(nearestHiddenLabel(items, 140, 158)).toBe('Khối bán trụ thủy tinh');
  });
  it('xa mọi điểm neo thì null', () => {
    expect(nearestHiddenLabel(items, 300, 400)).toBeNull();
    expect(nearestHiddenLabel([], 0, 0)).toBeNull();
  });
});

describe('bố cục cảnh 3D trên điện thoại (phòng thực hành)', () => {
  const src = readFileSync(resolve(__dirname, '../engines/families/Stage3D.tsx'), 'utf8');
  const lab = readFileSync(resolve(__dirname, '../engines/families/HandsLab.tsx'), 'utf8');
  it('câu gợi ý nằm cùng cột, ngay dưới khung chú thích, có nền riêng (không chồng chữ, đọc được trên sàn sáng)', () => {
    expect(src).toMatch(/flex-col items-start gap-1[\s\S]{0,260}?>\s*<div ref=\{cap\}/);
    expect(src).toMatch(/data-testid="stage-hint" className="rounded-lg bg-\[#11143A\]\/70/);
  });
  it('dải trạng thái của phòng: màn hẹp là dải ngang dưới thẻ tên bài, không dùng calc(100vw-520px) âm; điện thoại chỉ giữ dòng trạng thái', () => {
    expect(lab).toContain('data-testid="lab-hud-bar" className="pointer-events-none absolute left-2 right-2 top-[76px]');
    expect(lab).toContain('lg:left-[376px] lg:right-[180px]');
    expect(lab).toMatch(/data-hud-item className="hidden [^"]*sm:inline-block/);
  });
});
