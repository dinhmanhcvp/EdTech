/** Sửa hình đã vẽ bằng lời: tự sửa, nghe nhầm tên điểm, lệnh có lời đệm, lời không được phản ứng. */
import {writeFileSync} from 'node:fs';
import {expect, it} from 'vitest';
import type {GeoScene} from '../utils/geometryProblem';
import {geoSpeech, type GeoHeard} from '../utils/voice/geoSpeech';
import {CASES} from './voiceFixFigure.cases';

it('sửa hình bằng lời: mọi ca đều đạt', () => {
  const lines: string[] = [];
  for (const [set, list] of Object.entries(CASES)) {
    let ok = 0;
    const bad: string[] = [];
    for (const [setup, say, check] of list) {
      let sc: GeoScene | null = null;
      for (const s of setup) sc = geoSpeech(s, sc)!.scene;
      let h: GeoHeard | null = null;
      let pass = false;
      try {
        h = geoSpeech(say, sc);
        pass = check(h, sc!);
      } catch (e) {
        bad.push(`ERR ${say}: ${(e as Error).message}`);
        continue;
      }
      if (pass) ok++;
      else bad.push(`${setup.join(' | ')} >> ${say} => ${h ? JSON.stringify({done: h.done, missed: h.missed, act: h.act, t: h.scene.title, p: h.scene.order, aux: h.scene.aux.map((x) => x.join(''))}) : 'null'}`);
    }
    lines.push(`## ${set}: ${ok}/${list.length}`, ...bad);
  }
  if (process.env.FIX_OUT) writeFileSync(process.env.FIX_OUT, lines.join('\n'));
  // mức sàn: lần đo 28/12/2026 đạt đủ mọi ca, tụt ca nào là báo
  expect(lines.filter((l) => !/^## .*: (\d+)\/\1$/.test(l))).toEqual([]);
});
