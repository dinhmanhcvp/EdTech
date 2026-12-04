import {readFileSync} from 'fs';
import {resolve} from 'path';
import React from 'react';
import {describe, expect, it} from 'vitest';
import {fireEvent, render, screen} from '@testing-library/react';
import {matchInstantStemBlueprint} from '../components/canvas/SmartboardCanvas';
import {AnatomyFlow} from '../engines/families/AnatomyFlow';
import {BODY_PRESETS} from '../utils/presets/body';
import type {AnatomyData} from '../utils/presets/types';

/** tên các nút trong một tệp GLB (đọc khối JSON, không cần giải nén Draco) */
function glbNodes(file: string): string[] {
  const buf = readFileSync(resolve(__dirname, '../../public', file.replace(/^\//, '')));
  const len = buf.readUInt32LE(12);
  const json = JSON.parse(buf.subarray(20, 20 + len).toString('utf-8')) as {nodes: {name?: string}[]};
  return json.nodes.map((n) => n.name ?? '');
}
const ATLASES = Object.entries(BODY_PRESETS).map(([id, spec]) => [id, spec.data as AnatomyData] as const);

describe('tập bản đồ giải phẫu 3D (bộ xương, não, cơ thể người)', () => {
  it('có ít nhất ba mô hình cơ thể người, mỗi mô hình ≥ 14 bộ phận nhỏ chạm chọn được', () => {
    expect(ATLASES.length).toBeGreaterThanOrEqual(3);
    for (const [id, d] of ATLASES) expect(d.parts.length, id).toBeGreaterThanOrEqual(14);
  });

  it('mọi bộ phận khai báo đều có nút trong GLB và ngược lại (không bộ phận nào chạm vào mà không có tên)', () => {
    for (const [id, d] of ATLASES) {
      const a = d.atlas!;
      const nodes = glbNodes(a.model).filter((n) => n.startsWith(a.prefix + '_'));
      const inGlb = new Set(nodes.map((n) => n.slice(a.prefix.length + 1).split('__')[0]));
      const declared = new Set(d.parts.map((p) => p.id));
      expect([...declared].filter((x) => !inGlb.has(x)), `${id}: thiếu nút GLB`).toEqual([]);
      expect([...inGlb].filter((x) => !declared.has(x)), `${id}: nút GLB chưa có mô tả`).toEqual([]);
      expect(new Set(a.groups.flatMap((g) => g.ids)), id).toEqual(declared);
      // chế độ xem ẩn theo hậu tố: phải có nút mang hậu tố đó
      for (const m of a.modes ?? []) if (m.hideSuffix) expect(nodes.some((n) => n.endsWith('__' + m.hideSuffix)), `${id} ${m.id}`).toBe(true);
    }
  });

  it('mỗi bộ phận có tên, mô tả đủ dài và đường bao 2D thật (không phải chấm dự phòng)', () => {
    for (const [id, d] of ATLASES)
      for (const p of d.parts) {
        expect(p.label.length, `${id}.${p.id}`).toBeGreaterThan(1);
        expect(p.body.length, `${id}.${p.id}`).toBeGreaterThan(40);
        expect(p.d, `${id}.${p.id}`).toMatch(/^M[-\d.]+ [-\d.]+ L/);
        expect(p.d).not.toMatch(/NaN/);
      }
  });

  it('viết tên cơ quan là mở đúng mô hình', () => {
    const want: [string, string][] = [
      ['xương', 'BIO_SKELETON'], ['bộ xương người', 'BIO_SKELETON'], ['cột sống', 'BIO_SKELETON'], ['xương sườn', 'BIO_SKELETON'], ['não', 'BIO_BRAIN'], ['tiểu não', 'BIO_BRAIN'], ['não bộ', 'BIO_BRAIN'],
      ['cơ thể người', 'BIO_HUMAN_BODY'], ['nội tạng', 'BIO_HUMAN_BODY'], ['tim', 'BIO_HEART_CIRCULATION'], ['phổi', 'BIO_RESPIRATORY_SYSTEM'], ['dạ dày', 'BIO_DIGESTIVE_SYSTEM'], ['gan', 'BIO_DIGESTIVE_SYSTEM'],
      ['mắt', 'BIO_SENSE_ORGANS'], ['tai', 'BIO_EAR_HEARING'], ['quả thận', 'BIO_NEPHRON'],
    ];
    for (const [text, id] of want) expect(matchInstantStemBlueprint(text)?.templateId, text).toBe(id);
    // chữ thường gặp không bị cướp
    for (const text of ['tìm x', 'x = 2', 'tại sao', 'mặt phẳng nghiêng', 'gần đúng']) expect(['BIO_HEART_CIRCULATION', 'BIO_EAR_HEARING', 'BIO_SENSE_ORGANS', 'BIO_DIGESTIVE_SYSTEM']).not.toContain(matchInstantStemBlueprint(text)?.templateId);
  });

  it('giao diện: chọn từ danh sách, tìm tên, ẩn nhóm, trò "chỉ đúng bộ phận" chấm đúng / sai', () => {
    const d = BODY_PRESETS.BIO_SKELETON.data as AnatomyData;
    render(<AnatomyFlow id="BIO_SKELETON" data={d} />);
    fireEvent.click(screen.getByTestId('atlas-item-femur'));
    expect(screen.getByTestId('anatomy-info').textContent).toContain('Xương đùi');
    fireEvent.change(screen.getByTestId('atlas-find'), {target: {value: 'sườn'}});
    expect(screen.queryByTestId('atlas-item-femur')).toBeNull();
    expect(screen.getByTestId('atlas-item-ribs_true')).toBeTruthy();
    fireEvent.change(screen.getByTestId('atlas-find'), {target: {value: ''}});
    fireEvent.click(screen.getByTestId('atlas-group-skull'));
    expect(screen.queryByTestId('atlas-item-frontal')).toBeNull();
    // đố: chạm sai rồi chạm đúng (bản 2D dự phòng trong jsdom dùng cùng bộ xử lí với bản 3D)
    fireEvent.click(screen.getByTestId('atlas-quiz'));
    const ask = screen.getByTestId('atlas-quiz-ask').getAttribute('data-ask')!;
    expect(ask).not.toBe('');
    expect(d.atlas!.groups.find((g) => g.id === 'skull')!.ids).not.toContain(ask); // nhóm đang ẩn không bị hỏi
    const wrong = d.parts.find((p) => p.id !== ask && !d.atlas!.groups[0].ids.includes(p.id))!.id;
    fireEvent.click(screen.getByTestId(`anatomy-part-${wrong}`));
    expect(screen.getByTestId('atlas-quiz-box').textContent).toContain('Sai 1');
    fireEvent.click(screen.getByTestId(`anatomy-part-${ask}`));
    expect(screen.getByTestId('atlas-quiz-box').textContent).toContain('Đúng 1');
    expect(screen.getByTestId('atlas-quiz-ask').getAttribute('data-ask')).not.toBe(ask);
  });
});
