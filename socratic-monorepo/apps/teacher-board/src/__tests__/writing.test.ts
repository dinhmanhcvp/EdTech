import {describe, expect, it} from 'vitest';
import {CASES, pen} from './circuitInk.fixture';
import {COILS, MECH, OPTICS} from './drawnInk.fixture';
import {USER_COIL, USER_LOOPS} from './userCircuitInk.fixture';
import {WORDS, inkOf} from './wordInk.fixture';
import {recognizeDrawn} from '../utils/drawn';
import {looksLikeHandwriting} from '../utils/sketchSolid';
import {isWriting} from '../utils/writing';

describe('chữ viết hay hình vẽ', () => {
  it('chữ viết liền tay ("Đẳng cấp", "Chời ơi"…) không bị coi là hình', () => {
    expect(WORDS.filter(([, q]) => !isWriting(inkOf(q))).map(([w]) => w)).toEqual([]);
    expect(WORDS.every(([, q]) => looksLikeHandwriting(inkOf(q)))).toBe(true);
  });
  it('đã biết là chữ thì không đọc ra cuộn dây', () => {
    expect(WORDS.flatMap(([w, q]) => recognizeDrawn(inkOf(q), {words: true}).filter((h) => h.sure).map((h) => `${w}: ${h.label}`))).toEqual([]);
  }, 120000);
  it('hình vẽ vẫn là hình: cuộn dây, mạch điện, cơ học, quang học', () => {
    const S = [1, 2, 3];
    const ink = [
      ...Object.entries({...MECH, ...COILS, ...OPTICS}).flatMap(([n, f]) => S.map((s) => [n, f(s)] as const)),
      ...Object.entries(CASES).flatMap(([n, c]) => S.map((s) => [n, c[0](pen(s))] as const)),
      ...Object.entries({...USER_COIL, ...USER_LOOPS}),
    ];
    const wrong = ink.filter(([, q]) => isWriting(q)).map(([n]) => n);
    expect(wrong.length / ink.length, wrong.join(', ')).toBeLessThan(0.05);
  });
  it('một nét, một chấm, nét rỗng: không vỡ', () => {
    expect(isWriting([])).toBe(false);
    expect(isWriting([{points: []}, {points: [{x: 1, y: 1}]}])).toBe(false);
    expect(isWriting([{points: [{x: 0, y: 0}, {x: 300, y: 4}]}])).toBe(false);
  });
});
