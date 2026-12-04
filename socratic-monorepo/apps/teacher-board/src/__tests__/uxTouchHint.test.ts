// D1 — câu gợi ý trong cảnh 3D đổi theo loại con trỏ: màn cảm ứng không có bánh xe chuột
import {describe, expect, it} from 'vitest';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {stageHint} from '../engines/families/Stage3D';

describe('Gợi ý thao tác cảnh 3D theo loại con trỏ', () => {
  it('cảm ứng: vuốt / chụm hai ngón, không nói tới lăn chuột', () => {
    const t = stageHint(true);
    expect(t).toMatch(/Vuốt để xoay/);
    expect(t).toMatch(/chụm hai ngón để phóng/);
    expect(t).not.toMatch(/lăn/);
  });
  it('chuột: kéo nền / lăn chuột', () => {
    const t = stageHint(false);
    expect(t).toMatch(/Kéo nền để xoay/);
    expect(t).toMatch(/lăn chuột để phóng/);
  });
  it('Stage3D dùng hàm gợi ý, phát hiện pointer coarse và pointerType', () => {
    const src = readFileSync(resolve(__dirname, '../engines/families/Stage3D.tsx'), 'utf8');
    expect(src).toContain('data-testid="stage-hint"');
    expect(src).toContain("(pointer: coarse)");
    expect(src).toContain("e.pointerType === 'touch'");
    expect(src).not.toContain('lăn để phóng ·');
  });
});
