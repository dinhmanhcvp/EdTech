/** Đề đọc dần từng chữ (chữ tạm của máy nghe): hình phải lớn dần, không chớp mất giữa chừng. Tách khỏi `geoExams` để hai tệp chạy song song. */
import {expect, it} from 'vitest';
import {geoSpeech} from '../utils/voice/geoSpeech';
import {fixHeard} from '../utils/voice/heardFix';
import {FRESH} from './geoExamsFresh.fixture';
import {FRESH2} from './geoExamsFresh2.fixture';
import {FRESH3} from './geoExamsFresh3.fixture';
import {FRESH4} from './geoExamsFresh4.fixture';
import {PLANE} from './geoExamsPlane.fixture';
import {SOLID} from './geoExamsSolid.fixture';

const SETS: Record<string, Record<string, {say: string}>> = {'đề không gian': SOLID, 'đề phẳng': PLANE, 'đề lạ 1': FRESH, 'đề lạ 2': FRESH2, 'đề lạ 3': FRESH3, 'đề lạ 4': FRESH4};

it.each(Object.entries(SETS))('đọc tới đâu vẽ tới đó: không lỗi, đã có hình thì không mất hình (%s)', (_, set) => {
  const lost: string[] = [];
  for (const [k, {say}] of Object.entries(set)) {
    const w = say.split(' ');
    let had = false;
    for (let i = 8; i < w.length; i += 4) {
      const h = geoSpeech(fixHeard(w.slice(0, i).join(' ')), null);
      if (had && !h) lost.push(`${k}: …${w.slice(i - 6, i).join(' ')}`);
      had = !!h;
    }
  }
  expect(lost).toEqual([]);
}, 60000);
