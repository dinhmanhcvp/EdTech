import {describe, it, expect} from 'vitest';
import {compactJournal, type BoardJournalData} from '../utils/vectorJournal';
import {UNDO_DEPTH} from '../components/canvas/SmartboardCanvas';

/** UX hoàn tác + tua lại (B04). */
describe('hoàn tác và tua lại', () => {
  it('hoàn tác đủ sâu cho một đoạn giảng', () => {
    expect(UNDO_DEPTH).toBeGreaterThanOrEqual(200);
  });

  it('tua lại bỏ đoạn trắng đầu, rút khoảng nghỉ dài, giữ nhịp trong nét', () => {
    const ev = (t: number, type = 'STROKE_MOVE') => ({t, type, pointerId: 1, x: 0, y: 0}) as never;
    const data: BoardJournalData = {header: {version: '1', createdAt: 0, durationMs: 30000, eventCount: 5},
      events: [ev(5000, 'STROKE_START'), ev(5100), ev(5300), ev(25000, 'STROKE_START'), ev(25200)]};
    const c = compactJournal(data, 1500);
    expect(c.events.map((e) => e.t)).toEqual([0, 100, 300, 1800, 2000]);
    expect(c.header.durationMs).toBe(2000);
    expect(compactJournal({...data, events: []}).events).toEqual([]);
  });
});
