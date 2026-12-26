// Cuộn vẽ vòng xoắn là cuộn dây (bài nam châm điện, có hay chưa có lõi); cuộn vẽ các cung liền nhau là kí hiệu cuộn cảm (mạch điện).
import {expect, it} from 'vitest';
import {recognizeCircuit} from '../utils/circuit/sketchCircuit';
import {recognizeDrawn} from '../utils/drawn';
import {sketchPad} from './drawnInk.fixture';
import {USER_LOOPS} from './userCircuitInk.fixture';
import type {Ink} from './circuitInk.fixture';
const drawings = (s: number): Record<string, Ink[]> => {
  const q = sketchPad(s);
  const wires = [q.line([300, 300], [220, 300], [220, 470], [388, 470]), q.line([528, 300], [610, 300], [610, 470], [412, 470])];
  const pin = [q.line([388, 440], [388, 500]), q.line([412, 455], [412, 485])];
  const down = [q.line([300, 300], [300, 470], [388, 470]), q.line([528, 300], [528, 470], [412, 470])];
  const c = (n = 6, a = 40) => q.loopCoil(300, 300, 520, 300, n, a);
  const one = (n = 6, a = 40) => ({points: [...wires[0].points.slice().reverse(), ...c(n, a).points, ...wires[1].points]});
  const arcs = q.curve(...Array.from({length: 61}, (_, k): [number, number] => { const i = Math.min(4, Math.floor(k / 12)); const t = ((k - i * 12) / 12) * Math.PI; return [300 + 45.6 * i + 22.8 - 22.8 * Math.cos(t), 300 - 26 * Math.sin(t)]; }));
  const rod = q.box(410, 300, 330, 30), rodIn = q.box(410, 300, 200, 26), rodOut = q.box(150, 300, 120, 30), ax = q.line([250, 300], [575, 300]);
  const two = [q.line([255, 288], [570, 288]), q.line([255, 312], [570, 312])], over = [q.line([305, 245], [515, 245]), q.line([305, 235], [515, 235])];
  return {
    'CẢM cung + pin': [arcs, ...wires, ...pin],
    'DÂY xoắn + pin': [c(), ...wires, ...pin],
    'DÂY xoắn cao + pin': [c(5, 70), ...wires, ...pin],
    'DÂY xoắn, dây thẳng xuống + pin': [c(), ...down, ...pin],
    'DÂY một nét + pin': [one(), ...pin],
    'DÂY xoắn, vạch lõi (vạch trên) + pin': [c(6, 30), ...over, ...wires, ...pin],
    'CẢM cung lõi vạch trên + pin': [arcs, ...over, ...wires, ...pin],
    'DÂY xoắn hở hai đầu': [c(), q.line([300, 300], [180, 300]), q.line([528, 300], [650, 300])],
    'CẢM cung hở hai đầu': [arcs, q.line([300, 300], [180, 300]), q.line([528, 300], [650, 300])],
    'DÂY xoắn, hai dây xuống': [c(), q.line([300, 300], [300, 440]), q.line([528, 300], [528, 440])],
    'MẠCH xoắn + đèn, không pin': [c(), ...wires, ...[q.ring(400, 470, 24), q.line([384, 454], [416, 486]), q.line([384, 486], [416, 454])]],
    'DÂY lõi hộp xuyên ống': [c(), ...rod],
    'DÂY lõi hộp xuyên + pin': [c(), ...rod, ...wires, ...pin],
    'DÂY lõi hộp xuyên + pin, dây xuống': [c(), ...rod, ...down, ...pin],
    'DÂY lõi trong ống + pin': [c(), ...rodIn, ...down, ...pin],
    'DÂY lõi hộp xuyên, ống liền dây + pin': [one(), ...rod, ...pin],
    'DÂY lõi ngoài + pin': [c(), ...rodOut, ...down, ...pin],
    'DÂY lõi hai vạch xuyên + pin': [c(), ...two, ...down, ...pin],
    'DÂY lõi một vạch xuyên + pin': [c(), ax, ...down, ...pin],
    'DÂY lõi hai vạch xuyên': [c(), ...two],
    'DÂY lõi cung + hộp xuyên + pin': [arcs, ...rod, ...down, ...pin],
  };
};
const said = (ink: Ink[]) => recognizeDrawn(ink).map((h) => h.fig.kind + h.sure).join() || (recognizeCircuit(ink)?.circuit.parts.map((p) => p.kind) ?? []).sort().join(' ');
it('vòng xoắn là cuộn dây, các cung liền nhau là cuộn cảm', () => {
  const bad: string[] = [];
  for (const s of [1, 2, 3, 4])
    for (const [name, ink] of Object.entries(drawings(s))) {
      const got = said(ink);
      if (name.startsWith('DÂY') ? got !== 'solenoidtrue' : !/inductor/.test(got)) bad.push(`${name} ${s}: ${got}`);
    }
  expect(bad).toEqual([]);
}, 60_000);

it('hình thầy vẽ kèm lời "đây là cuộn dây": nhấc phấn chỗ nào cũng ra cuộn dây, nắn xong còn đủ dây và pin, đọc lại vẫn thế', () => {
  for (const [name, ink] of Object.entries(USER_LOOPS)) {
    const hit = recognizeDrawn(ink)[0];
    expect([hit?.fig.kind, hit?.sure, hit?.used.size], name).toEqual(['solenoid', true, ink.length]);
    const neat = hit.tidy.map((points) => ({points}));
    expect(said(neat), name).toBe('solenoidtrue');
    expect(recognizeCircuit(neat)?.circuit.parts.map((p) => p.kind).sort(), name).toEqual(['battery', 'inductor']);
    // dây chỉ đi ngang hoặc dọc
    for (const ps of hit.tidy) if (ps.length < 20) for (let i = 1; i < ps.length; i++) expect(Math.min(Math.abs(ps[i].x - ps[i - 1].x), Math.abs(ps[i].y - ps[i - 1].y)), `${name} ${JSON.stringify(ps)}`).toBeLessThan(0.6);
  }
}, 60000);
