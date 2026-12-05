import React from 'react';
import {describe, expect, it} from 'vitest';
import {fireEvent, render, screen} from '@testing-library/react';
import {AnatomyFlow, ANATOMY_3D, openTarget} from '../engines/families/AnatomyFlow';
import {ALL_ORGAN_SCENES} from '../engines/families/Scenes3DOrgans2';
import {matchInstantStemBlueprint} from '../components/canvas/SmartboardCanvas';
import {PRESETS, matchPreset} from '../utils/presets';
import {DETAIL_OF, SYSTEM_OF, matchOrgan} from '../utils/presets/organAtlas';
import {ORGAN_DETAIL} from '../utils/presets/organDetail';
import {matchViName} from '../utils/viKeywords';
import type {AnatomyData} from '../utils/presets/types';

const data = (id: string) => PRESETS[id].data as AnatomyData;

describe('H atlas cơ thể người: viết tên một cơ quan → trực quan cả hệ, cơ quan tô nổi', () => {
  it.each([
    ['gan', 'BIO_DIGESTIVE_SYSTEM', 'liver'],
    ['ruột', 'BIO_DIGESTIVE_SYSTEM', 'small'],
    ['ruột non', 'BIO_DIGESTIVE_SYSTEM', 'small'],
    ['ruột già', 'BIO_DIGESTIVE_SYSTEM', 'large'],
    ['dạ dày', 'BIO_DIGESTIVE_SYSTEM', 'stomach'],
    ['túi mật', 'BIO_DIGESTIVE_SYSTEM', 'gallbladder'],
    ['tuyến tụy', 'BIO_DIGESTIVE_SYSTEM', 'pancreas'],
    ['phổi', 'BIO_RESPIRATORY_SYSTEM', 'lungs'],
    ['khí quản', 'BIO_RESPIRATORY_SYSTEM', 'trachea'],
    ['hạch thần kinh', 'BIO_NERVOUS_SYSTEM', 'ganglia'],
    ['chất xám', 'BIO_NERVOUS_SYSTEM', 'spinal'],
  ])('"%s" → %s, bộ phận %s được chọn sẵn', (text, preset, part) => {
    const bp = matchInstantStemBlueprint(text);
    expect(bp?.templateId).toBe(preset);
    expect(bp?.meta?.focus?.part).toBe(part);
  });

  it('câu chung về cơ thể / não / thần kinh / xương mở tập bản đồ 3D; câu "sơ đồ hệ…" mở sơ đồ hệ có khung chi tiết; "hệ thần kinh" không bị sửa thành "thấu kính"', () => {
    for (const [t, id] of [['hệ thần kinh', 'BIO_NERVOUS_BODY'], ['dây thần kinh', 'BIO_NERVOUS_BODY'], ['não', 'BIO_BRAIN'], ['tủy sống', 'BIO_BRAIN'], ['tiểu não', 'BIO_BRAIN'], ['cơ thể người', 'BIO_HUMAN_BODY'], ['bộ xương người', 'BIO_SKELETON'], ['sơ đồ hệ thần kinh', 'BIO_NERVOUS_SYSTEM'], ['hệ cơ quan ở người', 'BIO_BODY_SYSTEMS'], ['sơ đồ các hệ cơ quan', 'BIO_BODY_SYSTEMS']])
      expect(matchInstantStemBlueprint(t)?.templateId, t).toBe(id);
    expect(matchViName('hệ thần kinh')).toBeNull();
    expect(matchViName('thấu kính hội tụ')?.canon).toBe('thấu kính');
  });

  it('tên phần nhỏ của cơ quan (môn vị, dịch dạ dày, thượng vị, thùy trán, chất xám) mở thẳng khung chi tiết, phần đó được chọn', () => {
    expect(matchOrgan('môn vị')).toEqual({preset: 'BIO_DIGESTIVE_SYSTEM', part: 'stomach', detail: 'stomach', sub: 'pylorus'});
    expect(matchOrgan('dịch dạ dày')?.sub).toBe('juice');
    expect(matchOrgan('vùng thượng vị')?.sub).toBe('fundus');
    expect(matchOrgan('hạ vị')?.sub).toBe('antrum');
    expect(matchOrgan('thùy trán')).toMatchObject({detail: 'brain', sub: 'frontal'});
    expect(matchOrgan('chất xám tủy sống')).toMatchObject({detail: 'spinal', sub: 'gray'});
    expect(matchOrgan('thận')).toMatchObject({preset: 'BIO_NEPHRON', detail: 'kidney'});
    expect(matchPreset('môn vị')?.meta?.focus).toEqual({part: 'stomach', detail: 'stomach', sub: 'pylorus'});
  });

  it('so khớp có dấu khi chữ có dấu: "gần đúng", "phơi nắng", "tại sao" không thành gan, phổi, tai; chữ không dấu vẫn nhận', () => {
    for (const t of ['gần đúng', 'phơi nắng', 'tại sao', 'phôi thai', 'than đá', 'tim đường đi']) expect(matchOrgan(t)).toBeNull();
    expect(matchOrgan('gan')?.part).toBe('liver');
    expect(matchOrgan('da day')?.part).toBe('stomach');
    expect(matchOrgan('ruot non')?.part).toBe('small');
    expect(matchOrgan('he than kinh')?.preset).toBe('BIO_NERVOUS_SYSTEM');
  });

  it('mọi đích của atlas có thật: khung chi tiết, phần nhỏ, cảnh 3D, preset của hệ', () => {
    for (const [preset, map] of Object.entries(DETAIL_OF)) {
      expect(PRESETS[preset]?.family).toBe('ANATOMY_FLOW');
      const ids = new Set(data(preset).parts.map((p) => p.id));
      for (const [part, organ] of Object.entries(map)) {
        expect(ids.has(part)).toBe(true);
        expect(ORGAN_DETAIL[organ]).toBeDefined();
      }
    }
    for (const [organ, d] of Object.entries(ORGAN_DETAIL)) {
      expect(ALL_ORGAN_SCENES[`DETAIL_${organ}`]).toBeDefined();
      const ids = d.parts.map((p) => p.id);
      expect(new Set(ids).size).toBe(ids.length);
      for (const t of d.tour) expect(ids).toContain(t);
      expect(d.parts.length).toBeGreaterThanOrEqual(6);
    }
    for (const t of Object.values(SYSTEM_OF)) expect(PRESETS[t.preset!]).toBeDefined();
    const body = data('BIO_BODY_SYSTEMS').parts.map((p) => p.id);
    for (const sys of Object.keys(SYSTEM_OF)) expect(body).toContain(sys);
    expect(ANATOMY_3D.has('BIO_NERVOUS_SYSTEM') && ANATOMY_3D.has('BIO_BODY_SYSTEMS')).toBe(true);
    // các phần nhỏ được nhắc trong chỉ mục đều có trong khung chi tiết
    for (const t of ['môn vị', 'tâm vị', 'dịch vị', 'tiểu thùy gan', 'tá tràng', 'ruột thừa', 'bàng quang', 'thùy chẩm', 'rễ sau']) {
      const f = matchOrgan(t)!;
      expect(ORGAN_DETAIL[f.detail!].parts.map((p) => p.id)).toContain(f.sub);
    }
  });

  it('dạ dày có đủ các phần: tâm vị, đáy vị (thượng vị), thân vị, hang vị (hạ vị), môn vị, niêm mạc, lớp cơ, dịch vị', () => {
    const ids = ORGAN_DETAIL.stomach.parts.map((p) => p.id);
    expect(ids).toEqual(expect.arrayContaining(['cardia', 'fundus', 'body', 'antrum', 'pylorus', 'mucosa', 'muscle', 'juice']));
    expect(ORGAN_DETAIL.stomach.parts.find((p) => p.id === 'fundus')!.title).toMatch(/thượng vị/);
    expect(ORGAN_DETAIL.stomach.parts.find((p) => p.id === 'antrum')!.title).toMatch(/hạ vị/);
    expect(ORGAN_DETAIL.stomach.parts.find((p) => p.id === 'juice')!.facts!.map((f) => f[0])).toEqual(expect.arrayContaining(['pH', 'Thành phần']));
  });

  it('chạm (lần nữa) vào cơ quan mở đúng khung: hệ → chi tiết cơ quan; cơ thể người → sơ đồ của hệ', () => {
    expect(openTarget('BIO_DIGESTIVE_SYSTEM', 'stomach')?.views).toEqual([{kind: 'detail', organ: 'stomach', sub: undefined}]);
    expect(openTarget('BIO_DIGESTIVE_SYSTEM', 'gallbladder')?.views).toEqual([{kind: 'detail', organ: 'liver', sub: 'gall'}]);
    expect(openTarget('BIO_DIGESTIVE_SYSTEM', 'mouth')).toBeNull();
    expect(openTarget('BIO_BODY_SYSTEMS', 'digestive')?.views).toEqual([{kind: 'sys', id: 'BIO_DIGESTIVE_SYSTEM'}]);
    expect(openTarget('BIO_BODY_SYSTEMS', 'excretory')?.views.map((v) => v.kind)).toEqual(['sys', 'detail']);
    expect(openTarget('BIO_BODY_SYSTEMS', 'skeletal')).toBeNull();
    // tập bản đồ 3D (mô hình Blender): chạm lại dạ dày, thùy trán, tủy sống cũng mở khung chi tiết
    expect(openTarget('BIO_HUMAN_BODY', 'stomach')?.views).toEqual([{kind: 'detail', organ: 'stomach', sub: undefined}]);
    expect(openTarget('BIO_BRAIN', 'frontal')?.views).toEqual([{kind: 'detail', organ: 'brain', sub: 'frontal'}]);
    expect(openTarget('BIO_NERVOUS_BODY', 'spinal_cord')?.views[0]).toMatchObject({kind: 'detail', organ: 'spinal'});
  });
});

describe('H điều hướng atlas (bản 2D khi máy không có WebGL)', () => {
  it('cơ quan được nhắc tô nổi sẵn; nút "Xem chi tiết" → khung chỉ còn cơ quan; chọn phần nhỏ; quay lại giữ cơ quan đang chọn', () => {
    render(<AnatomyFlow id="BIO_DIGESTIVE_SYSTEM" data={data('BIO_DIGESTIVE_SYSTEM')} focus={{part: 'stomach'}} />);
    expect(screen.getByTestId('anatomy-flow').getAttribute('data-selected')).toBe('stomach');
    fireEvent.click(screen.getByTestId('anatomy-open-detail'));
    const det = screen.getByTestId('organ-detail');
    expect(det.getAttribute('data-organ')).toBe('stomach');
    expect(screen.getByTestId('anatomy-crumbs').textContent).toMatch(/Hệ tiêu hóa.*Dạ dày/);
    fireEvent.click(screen.getByTestId('organ-chip-juice'));
    expect(screen.getByTestId('organ-info').textContent).toMatch(/Dịch vị.*pH/);
    fireEvent.click(screen.getByTestId('organ-tour-next'));
    expect(screen.getByTestId('organ-detail').getAttribute('data-selected')).toBe('cardia');
    fireEvent.click(screen.getByTestId('anatomy-back'));
    expect(screen.queryByTestId('organ-detail')).toBeNull();
    expect(screen.getByTestId('anatomy-flow').getAttribute('data-selected')).toBe('stomach');
  });

  it('chạm lại đúng cơ quan đang chọn cũng mở khung chi tiết; cơ quan không có khung riêng thì bỏ chọn', () => {
    render(<AnatomyFlow id="BIO_DIGESTIVE_SYSTEM" data={data('BIO_DIGESTIVE_SYSTEM')} />);
    fireEvent.click(screen.getByTestId('anatomy-part-liver'));
    expect(screen.getByTestId('anatomy-flow').getAttribute('data-selected')).toBe('liver');
    fireEvent.click(screen.getByTestId('anatomy-part-liver'));
    expect(screen.getByTestId('organ-detail').getAttribute('data-organ')).toBe('liver');
    fireEvent.click(screen.getByTestId('anatomy-back'));
    fireEvent.click(screen.getByTestId('anatomy-part-mouth'));
    fireEvent.click(screen.getByTestId('anatomy-part-mouth'));
    expect(screen.getByTestId('anatomy-flow').getAttribute('data-selected')).toBe('');
  });

  it('khung chi tiết mở sẵn theo tên phần nhỏ (môn vị), đường dẫn quay về hệ', () => {
    render(<AnatomyFlow id="BIO_DIGESTIVE_SYSTEM" data={data('BIO_DIGESTIVE_SYSTEM')} focus={{part: 'stomach', detail: 'stomach', sub: 'pylorus'}} />);
    expect(screen.getByTestId('organ-detail').getAttribute('data-selected')).toBe('pylorus');
    fireEvent.click(screen.getByTestId('anatomy-crumb-0'));
    expect(screen.getByTestId('anatomy-flow').getAttribute('data-preset')).toBe('BIO_DIGESTIVE_SYSTEM');
  });

  it('cơ thể người → chạm hệ thần kinh hai lần → sơ đồ hệ thần kinh → não → khung chi tiết bộ não', () => {
    render(<AnatomyFlow id="BIO_BODY_SYSTEMS" data={data('BIO_BODY_SYSTEMS')} />);
    fireEvent.click(screen.getByTestId('anatomy-part-nervous'));
    fireEvent.click(screen.getByTestId('anatomy-part-nervous'));
    expect(screen.getByTestId('anatomy-flow').getAttribute('data-preset')).toBe('BIO_NERVOUS_SYSTEM');
    fireEvent.click(screen.getByTestId('anatomy-part-brain'));
    fireEvent.click(screen.getByTestId('anatomy-open-detail'));
    expect(screen.getByTestId('organ-detail').getAttribute('data-organ')).toBe('brain');
    expect(screen.getByTestId('anatomy-crumbs').textContent).toMatch(/Cơ thể người.*Hệ thần kinh.*Bộ não/);
    fireEvent.click(screen.getByTestId('anatomy-crumb-0'));
    expect(screen.getByTestId('anatomy-flow').getAttribute('data-preset')).toBe('BIO_BODY_SYSTEMS');
    expect(screen.queryByTestId('anatomy-crumbs')).toBeNull();
  });
});

describe('H2 hệ thần kinh toàn thân: nhánh nhỏ mọc thêm trên mô hình dây lớn', () => {
  it('mỗi bộ phận có nhánh đều là bộ phận thật của mô hình; lưới đối xứng hai bên, mang màu đỉnh của dây gốc', async () => {
    const {NERVE_TWIG_IDS, nerveTwigGeometry} = await import('../engines/families/nerveTwigs');
    const {NERVE_GROUPS} = await import('../utils/presets/bodyAtlas');
    const ids = new Set(NERVE_GROUPS.flatMap((g) => g.rows.map((r) => r[0])));
    expect(NERVE_TWIG_IDS.length).toBeGreaterThanOrEqual(12);
    for (const id of NERVE_TWIG_IDS) {
      expect(ids.has(id), id).toBe(true);
      const g = nerveTwigGeometry(id, [1, 0.8, 0.2])!;
      g.computeBoundingBox();
      const b = g.boundingBox!;
      // hai bên trái – phải như nhau
      expect(Math.abs(b.max.x + b.min.x)).toBeLessThan(1e-6);
      expect(g.attributes.color.count).toBe(g.attributes.position.count);
      expect(g.index!.count).toBeGreaterThan(0);
    }
    // dây thần kinh ngón: nhánh dây giữa xuống tới đầu ngón (thấp hơn cổ tay y = 3.05); nhánh chày ra tới ngón chân (z ≈ 0.6)
    const med = nerveTwigGeometry('median_n')!;
    med.computeBoundingBox();
    expect(med.boundingBox!.min.y).toBeLessThan(2.8);
    const tib = nerveTwigGeometry('tibial_n')!;
    tib.computeBoundingBox();
    expect(tib.boundingBox!.max.z).toBeGreaterThan(0.55);
    expect(nerveTwigGeometry('skin')).toBeNull();
  });
});
