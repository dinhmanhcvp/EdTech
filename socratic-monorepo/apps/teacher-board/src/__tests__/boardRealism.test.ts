import {describe, it, expect} from 'vitest';
import {PRESETS} from '../utils/presets';
import {frameAt} from '../engines/families/ProcessSteps';
import type {ProcessData, ProcessItem, Shape} from '../utils/presets/types';
import {halogenResult, testTubeResult} from '../utils/presets/hoaScene1';
import {CELLS, cuFade, molElectrons} from '../utils/presets/hoaScene2';
import {SPECIES} from '../utils/lab/chem/species';
import {c3} from '../utils/presets/hoaFlowArt';
import {chromosome, shift} from '../utils/presets/bioKit';

const proc = (id: string): ProcessData => {
  const s = PRESETS[id];
  if (s.family !== 'PROCESS_STEPS') throw new Error(id);
  return s.data;
};
const item = (d: ProcessData, id: string): ProcessItem => d.items.find((i) => i.id === id)!;

describe('chuỗi bước vẽ hình thật: đúng sinh học', () => {
  it('mọi chuỗi bước Sinh / Hóa dùng hình vẽ (vật "shapes"), không còn chỉ hộp và viên thuốc', () => {
    for (const id of ['BIO_MITOSIS', 'BIO_MEIOSIS', 'BIO_VIRUS_CYCLE', 'BIO_DNA_FORK', 'BIO_GENE_ENGINEERING', 'BIO_METABOLISM_PATHWAYS', 'BIO_REFLEX_ARC', 'BIO_ANIMAL_DEVELOPMENT', 'BIO_ORIGIN_OF_LIFE', 'BIO_SUCCESSION_CYCLES', 'CHEM_INDUSTRIAL_PROCESS', 'CHEM_ORGANIC_REACTIONS', 'CHEM_SCIENCE_PROCESS']) {
      const d = proc(id);
      const drawn = d.items.filter((i) => i.kind === 'shapes').length;
      expect(drawn, id).toBeGreaterThanOrEqual(Math.ceil(d.items.length / 2));
      expect(d.items.filter((i) => i.kind === 'rect').length, `${id}: còn hộp chữ nhật`).toBe(0);
    }
  });

  it('chạc sao chép: chạc tiến sang trái; mồi của mạch liên tục ở xa chạc, mạch liên tục kéo dài VỀ chạc; Okazaki cũ ở xa, mới ở gần chạc', () => {
    const d = proc('BIO_DNA_FORK');
    const at = (id: string, step: number) => frameAt(item(d, id), step)!;
    const FORK = at('s1R', 1).x;
    expect(at('s1L', 0).x).toBeLessThan(FORK); // DNA chưa tháo xoắn ở bên trái
    expect(at('primer1', 2).x).toBeGreaterThan(at('n1a', 3).x); // mồi ở đầu 5′ xa chạc
    expect(at('n1b', 4).x).toBeLessThan(at('n1a', 3).x); // đoạn sau gần chạc hơn
    const ok = ['o1', 'o2', 'o3'].map((id) => at(id, 4).x);
    expect(ok[0]).toBeGreaterThan(ok[1]);
    expect(ok[1]).toBeGreaterThan(ok[2]);
    expect(ok[2]).toBeGreaterThan(FORK);
    // đoạn Okazaki đầu tiên xuất hiện trước (bước 3) và là đoạn xa nhất
    expect(frameAt(item(d, 'o1'), 3)?.o).toBe(1);
    expect(frameAt(item(d, 'o3'), 3)).toBeNull();
  });

  it('nguyên phân: kì giữa mọi NST kép ở mặt phẳng xích đạo; kì sau mỗi cực nhận đủ 4 chromatid (2n = 4)', () => {
    const d = proc('BIO_MITOSIS');
    const ids = d.items.filter((i) => /^[ck]\d[ab]$/.test(i.id));
    expect(ids).toHaveLength(8);
    for (const it of ids) expect(Math.abs(frameAt(it, 3)!.x - 320), it.id).toBeLessThanOrEqual(6);
    const left = ids.filter((it) => frameAt(it, 4)!.x < 320).map((i) => i.id).sort();
    expect(left).toEqual(['c1a', 'c2a', 'k1a', 'k2a']);
  });

  it('giảm phân: trao đổi chéo chỉ giữa hai chromatid KHÔNG chị em; 4 giao tử mỗi tế bào một chromatid', () => {
    const d = proc('BIO_MEIOSIS');
    const hasColor = (id: string, color: string) => (frameAt(item(d, id), 5)!.shapes ?? []).some((s) => 'fill' in s && s.fill === color);
    expect(hasColor('rb', '#3B6FD0')).toBe(true);
    expect(hasColor('ba', '#D9483B')).toBe(true);
    expect(hasColor('ra', '#3B6FD0')).toBe(false);
    expect(hasColor('bb', '#D9483B')).toBe(false);
    const gx = [0, 1, 2, 3].map((i) => frameAt(item(d, `g${i}`), 5)!.x);
    expect(['ra', 'rb', 'ba', 'bb'].map((id) => frameAt(item(d, id), 5)!.x)).toEqual(gx);
  });

  it('virus: virus mới hiện ở bước lắp ráp và bước cuối nằm ngoài tế bào chủ', () => {
    const d = proc('BIO_VIRUS_CYCLE');
    for (const id of ['n1', 'n2', 'n3', 'n4', 'n5']) {
      const f = frameAt(item(d, id), 4)!;
      expect(f.x < 290 || f.x > 560 || f.y < 110 || f.y > 260, id).toBe(true);
    }
  });

  it('cộng HBr: đúng hóa trị (C có 4 liên kết, carbocation 3) và sản phẩm chính Br ở C2', () => {
    // đếm H nối tới từng C qua số nguyên tử H trong hình (mỗi H là một vòng tròn bán kính 5,2)
    const hCount = (k: Parameters<typeof c3>[0]) => c3(k).filter((s) => s.t === 'circle' && s.r === 5.2).length;
    expect(hCount('propene')).toBe(6); // C₃H₆
    expect(hCount('cat2')).toBe(7); // C₃H₇⁺
    expect(hCount('cat1')).toBe(7);
    expect(hCount('br2')).toBe(7); // C₃H₇Br
    expect(hCount('br1')).toBe(7);
    const brAt = (k: 'br2' | 'br1') => (c3(k).find((s) => s.t === 'circle' && s.r === 10) as Extract<Shape, {t: 'circle'}>).cx;
    expect(brAt('br2')).toBe(0); // C2 ở x = 0
    expect(brAt('br1')).toBeGreaterThan(30);
  });

  it('sản xuất H₂SO₄: bước pha loãng oleum ra acid đặc, không phải "loãng"', () => {
    const g = item(proc('CHEM_INDUSTRIAL_PROCESS'), 'gas');
    expect(frameAt(g, 3)!.label).toBe('H₂SO₄ đặc');
    expect(frameAt(g, 4)!.label).toBe('H₂SO₄ 98 %');
  });
});

describe('cảnh Hóa: màu chất thật, số liệu điện phân', () => {
  it('kết tủa trên bảng cùng màu với phòng thí nghiệm ảo (/lab)', () => {
    expect(testTubeResult('Cu', 'naoh', false).precip).toBe(SPECIES['Cu(OH)2'].color);
    expect(testTubeResult('Fe2', 'naoh', false).precip).toBe(SPECIES['Fe(OH)2'].color);
    expect(testTubeResult('Fe3', 'naoh', false).precip).toBe(SPECIES['Fe(OH)3'].color);
    expect(halogenResult('Br', 'ag').precip).toBe(SPECIES.AgBr.color);
    expect(halogenResult('I', 'ag').precip).toBe(SPECIES.AgI.color);
    expect(halogenResult('Cl', 'ag').kind).toBe('curd');
    expect(testTubeResult('SO4', 'bacl2', false).kind).toBe('fine');
  });

  it('điện phân CuSO₄: dung dịch nhạt theo phần Cu²⁺ bị khử, n = It/F', () => {
    expect(molElectrons(2, 30)).toBeCloseTo(3600 / 96485, 6);
    expect(cuFade(2, 30)).toBeCloseTo(3600 / 96485 / 2 / 0.25, 6);
    expect(cuFade(10, 120)).toBe(1);
    expect(CELLS.cuso4.cMol).toBe(0.5);
  });
});

describe('bộ hình bioKit', () => {
  it('NST kép có hai chromatid và tâm động; dời hình giữ kích thước', () => {
    const k = chromosome({color: '#D9483B', sister: true});
    expect(k.filter((s) => s.t === 'poly' && s.close).length).toBe(2);
    const c = k.find((s) => s.t === 'circle') as Extract<Shape, {t: 'circle'}>;
    expect([c.cx, c.cy]).toEqual([0, 0]);
    const moved = shift({t: 'path', d: 'M0 0 H10 V5 a2 2 0 1 0 4 0'}, 3, 4);
    expect(moved.t === 'path' && moved.d).toBe('M3 4H13V9a2 2 0 1 0 4 0');
  });
});
