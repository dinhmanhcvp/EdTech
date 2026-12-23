import {readFileSync, statSync} from 'node:fs';
import path from 'node:path';
import {expect, it} from 'vitest';
import {HAND_SOURCES} from '../utils/lab/hands/handTracker';

it('bộ nhận tay có sẵn trong public và khớp phiên bản gói đang cài', () => {
  const pub = path.resolve(__dirname, '../../public');
  const pkg = path.resolve(__dirname, '../../../../node_modules/@mediapipe/tasks-vision');
  expect(statSync(path.join(pub, HAND_SOURCES[0].model)).size).toBeGreaterThan(5e6);
  for (const f of ['vision_wasm_internal.js', 'vision_wasm_internal.wasm']) expect(readFileSync(path.join(pub, 'hands', f)).equals(readFileSync(path.join(pkg, 'wasm', f))), f).toBe(true);
  expect(HAND_SOURCES[1].wasm).toContain(`@${JSON.parse(readFileSync(path.join(pkg, 'package.json'), 'utf8')).version}/`);
});
