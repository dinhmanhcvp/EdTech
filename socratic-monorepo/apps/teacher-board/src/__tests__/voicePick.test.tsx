import React from 'react';
import {afterEach, beforeEach, describe, expect, it} from 'vitest';
import {act, cleanup, render} from '@testing-library/react';
import {SimulationWidget} from '../components/canvas/SimulationWidget';
import {makePresetBlueprint, PRESETS} from '../utils/presets';
import {interpretSpeech} from '../utils/voice/speechModels';
import {anatomyOf, tableOf} from '../utils/voice/speechPick';
import {voiceParamBus} from '../utils/voice/voiceParamBus';
import {voiceCapable, voiceHint} from '../utils/voice/voiceHints';

const say = (t: string, assume?: string) => interpretSpeech(t, assume);
const ANAT = Object.keys(PRESETS).filter((id) => anatomyOf(id));
const TABLE = Object.keys(PRESETS).filter((id) => tableOf(id));

describe('giải phẫu: nói tên bộ phận', () => {
  it('đủ mô hình, đều nghe được lệnh và có gợi ý', () => {
    expect(ANAT.length).toBeGreaterThanOrEqual(15);
    for (const id of [...ANAT, ...TABLE]) {
      expect(voiceCapable(id)).toBe(true);
      expect(voiceHint(id)).toMatch(/^nói tên/);
    }
  });

  // mô hình đang mở: đọc nhãn TỪNG bộ phận → chọn đúng bộ phận đó
  it.each(ANAT)('%s', (id) => {
    anatomyOf(id)!.parts.forEach((p, i) => {
      // "chọn …" luôn được; tên ngắn/trùng từ thường ("Lá" = "là") cần từ dẫn nên chỉ kiểm dạng có "chọn"
      const name = (p.label || p.title).toLowerCase();
      const r = say(`chọn ${name}`, id);
      expect(r?.templateId, `${id} “${name}”`).toBe(id);
      expect(r?.params.part, `${id} “${name}”`).toBe(i + 1);
      if (name.split(/\s+/).some((w) => w.length >= 4)) expect(say(name, id)?.params.part, `${id} “${name}” (không từ dẫn)`).toBe(i + 1);
    });
  });

  const H = 'BIO_HEART_CIRCULATION';
  it('nói tên mô hình rồi tên bộ phận; câu dẫn tự nhiên; phân biệt trái/phải', () => {
    const parts = anatomyOf(H)!.parts;
    const idx = (label: string) => parts.findIndex((p) => p.label === label) + 1;
    const r = say(`${PRESETS[H].examples[0]} cho xem tâm nhĩ phải`);
    expect(r?.templateId).toBe(H);
    expect(r?.params.part).toBe(idx('Tâm nhĩ phải'));
    if (parts.some((p) => p.label === 'Tâm thất trái')) expect(say('chỉ tâm thất trái', H)?.params.part).toBe(idx('Tâm thất trái'));
    expect(say('tâm nhĩ phải rồi bỏ chọn', H)?.params).toMatchObject({part: 0, partN: 2});
  });
  it('đi theo, bộ phận tiếp, lệnh sau thắng', () => {
    expect(say('đi theo', H)?.params).toMatchObject({tourN: 1});
    expect(say('đi theo, bộ phận tiếp, tiếp theo', H)?.params).toMatchObject({tourN: 1, tourNext: 2});
    const p = say('tâm nhĩ phải, đi theo', H)!.params;
    expect(p.tourAt).toBeGreaterThan(p.partAt);
  });
  it('tập bản đồ: ẩn/hiện nhóm, tách rời', () => {
    const S = 'BIO_SKELETON';
    const g = anatomyOf(S)!.atlas!.groups;
    const k = g.findIndex((x) => x.label === 'Cột sống');
    expect(say('ẩn cột sống', S)?.params).toMatchObject({[`g${k}`]: 0});
    expect(say('ẩn cột sống rồi hiện cột sống', S)?.params).toMatchObject({[`g${k}`]: 1});
    expect(say('tách rời', S)?.params).toMatchObject({explode: 1});
    expect(say('ghép lại', S)?.params).toMatchObject({explode: 0});
  });
  it('không giành câu hỏi và lời không có tên bộ phận', () => {
    expect(say('gan nằm ở đâu, tại sao', 'BIO_DIGESTIVE_SYSTEM')).toBeNull();
    expect(say('hôm nay chúng ta học bài mới', 'BIO_DIGESTIVE_SYSTEM')).toBeNull();
  });
});

describe('bảng tra: nói tên ô', () => {
  // đọc nhãn hoặc tiêu đề TỪNG ô → chọn đúng ô đó (nhãn là kí hiệu ngắn thì nói kèm từ dẫn "ô")
  it.each(TABLE)('%s', (id) => {
    const cells = tableOf(id)!.cells;
    cells.forEach((c, i) => {
      const r = say(`ô ${c.label}`, id);
      const got = r?.params.cell;
      // ô trùng nhãn (amino acid lặp lại…) thì chấp nhận ô đầu cùng nhãn
      const first = cells.findIndex((x) => x.label === c.label) + 1;
      expect(got, `${id} “${c.label}”`).toBe(first);
      expect(r?.templateId).toBe(id);
      expect(say(c.title, id)?.params.cell, `${id} “${c.title}”`).toBe(i + 1);
    });
  });

  const P = 'CHEM_PERIODIC_TABLE';
  const cellIdx = (id: string, cid: string) => tableOf(id)!.cells.findIndex((c) => c.id === cid) + 1;
  it('bảng tuần hoàn: tên Việt, tên IUPAC, kí hiệu có từ dẫn, số hiệu', () => {
    expect(say('natri', P)?.params.cell).toBe(cellIdx(P, 'Na'));
    expect(say('sodium', P)?.params.cell).toBe(cellIdx(P, 'Na'));
    expect(say('nguyên tố Fe', P)?.params.cell).toBe(cellIdx(P, 'Fe'));
    expect(say('cho xem sắt', P)?.params.cell).toBe(cellIdx(P, 'Fe'));
    expect(say('số hiệu 26', P)?.params.cell).toBe(cellIdx(P, 'Fe'));
    expect(say('Z bằng 11', P)?.params.cell).toBe(cellIdx(P, 'Na'));
    expect(say('lưu huỳnh', P)?.params.cell).toBe(cellIdx(P, 'S'));
    expect(say('số hiệu 99', P)?.warnings.join(' ')).toMatch(/chưa có/);
  });
  it('kí hiệu ngắn không có từ dẫn không bị nhận nhầm ("có", "ba")', () => {
    expect(say('có ba bạn chưa làm bài', P)).toBeNull();
  });
  it('tô màu theo thuộc tính / theo nhóm', () => {
    const num = tableOf(P)!.propDefs.filter((d) => d.numeric);
    expect(say('tô màu theo độ âm điện', P)?.params).toMatchObject({color: num.findIndex((d) => d.key === 'en') + 1, colorN: 1});
    expect(say('tô theo bán kính nguyên tử', P)?.params.color).toBe(num.findIndex((d) => d.key === 'r') + 1);
    expect(say('tô theo nhóm', P)?.params.color).toBe(0);
  });
  it('bảng mã di truyền: bộ ba đọc rời từng chữ, amino acid', () => {
    const G = 'BIO_GENETIC_CODE_TABLE';
    expect(say('bộ ba U G G', G)?.params.cell).toBe(cellIdx(G, 'UGG'));
    const r = say('phenylalanine', G)!;
    expect(r.params.cell).toBe(cellIdx(G, 'UUU'));
    expect(r.heard.join(' ')).toMatch(/2 bộ ba/);
  });
  it('dãy điện hóa, phức chất, thang sóng điện từ', () => {
    expect(say('cặp kẽm', 'CHEM_ELECTROCHEM_SERIES')?.params.cell).toBe(cellIdx('CHEM_ELECTROCHEM_SERIES', 'Zn'));
    expect(say('ion sắt ba', 'CHEM_TRANSITION_COMPLEX')?.params.cell).toBe(cellIdx('CHEM_TRANSITION_COMPLEX', 'i4'));
    expect(say('sắt 2', 'CHEM_TRANSITION_COMPLEX')?.params.cell).toBe(cellIdx('CHEM_TRANSITION_COMPLEX', 'i5'));
    expect(say('tia X', 'PHYS_EM_SPECTRUM')?.params.cell).toBe(cellIdx('PHYS_EM_SPECTRUM', 'x'));
    expect(say('hồng ngoại', 'PHYS_EM_SPECTRUM')?.params.cell).toBe(cellIdx('PHYS_EM_SPECTRUM', 'ir'));
  });
});

describe('bên nhận: TableLab và AnatomyFlow làm theo lệnh qua cầu nối', () => {
  beforeEach(() => voiceParamBus.reset());
  afterEach(cleanup);

  it('TableLab: chọn ô, chọn lại cùng ô sau khi đổi, tô màu', () => {
    const P = 'CHEM_PERIODIC_TABLE';
    const r = render(<SimulationWidget blueprint={makePresetBlueprint(P)} />);
    const lab = () => r.getByTestId('table-lab');
    act(() => voiceParamBus.publish(P, say('natri', P)!.params));
    expect(lab().getAttribute('data-selected')).toBe('Na');
    act(() => voiceParamBus.publish(P, {colorN: 1, color: 2}));
    expect(lab().getAttribute('data-colorby')).toBe(tableOf(P)!.propDefs.filter((d) => d.numeric)[1].key);
    // thầy chạm tay ô khác rồi nói lại "natri" ở lần bật mic sau: vẫn chọn lại được
    act(() => r.getByTestId('table-cell-Fe').click());
    act(() => {
      voiceParamBus.reset();
      voiceParamBus.publish(P, say('natri', P)!.params);
    });
    expect(lab().getAttribute('data-selected')).toBe('Na');
  });

  it('AnatomyFlow (2D): chọn bộ phận, đi theo, tiếp', () => {
    const D = 'BIO_DIGESTIVE_SYSTEM';
    const d = anatomyOf(D)!;
    const r = render(<SimulationWidget blueprint={makePresetBlueprint(D)} />);
    const selected = () => r.getByTestId('anatomy-flow').getAttribute('data-selected');
    act(() => voiceParamBus.publish(D, say('gan', D)!.params));
    expect(selected()).toBe('liver');
    act(() => {
      voiceParamBus.reset();
      voiceParamBus.publish(D, say('đi theo', D)!.params);
    });
    expect(selected()).toBe(d.tour![0]);
    act(() => voiceParamBus.publish(D, say('đi theo, bộ phận tiếp', D)!.params));
    expect(selected()).toBe(d.tour![1]);
    act(() => voiceParamBus.publish(D, say('đi theo, bộ phận tiếp, bỏ chọn', D)!.params));
    expect(selected()).toBe('');
  });
});
