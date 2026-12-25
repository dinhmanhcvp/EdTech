/** Kho hình 2D cho mô hình khai báo bằng dữ liệu. `ART_SHEET=<tệp.html>` thì ghi cả kho ra một trang để xem bằng mắt. */
import {readFileSync, writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {cleanup, render} from '@testing-library/react';
import {createElement} from 'react';
import {expect, it} from 'vitest';
import {SceneShapes, StageBackdrop} from '../engines/families/SceneLab';
import {ART, artCatalogue, artErrors, drawArt, expandArt} from '../utils/userModels/art';
import type {Shape} from '../utils/presets/types';

const numbers = (shapes: Shape[]) => JSON.stringify(shapes).match(/NaN|null|undefined|Infinity/);

it('mọi hình vẽ được ở mặc định và ở hai đầu mỗi tham số, không ra số hỏng', () => {
  for (const [art, piece] of Object.entries(ART)) {
    const base = {t: 'art', art, x: 100, y: 100};
    expect(artErrors(base), art).toEqual([]);
    expect(drawArt(base).length, art).toBeGreaterThan(0);
    for (const [k, [, lo, hi]] of Object.entries(piece.args)) for (const v of [lo, hi]) expect(numbers(drawArt({...base, [k]: v})), `${art}.${k} = ${v}`).toBeNull();
  }
});

it('đặt đúng chỗ, co giãn quanh gốc, mờ đi; khai sai thì báo rõ', () => {
  const ball = (o: object) => drawArt({t: 'art', art: 'sun', x: 50, y: 60, r: 10, ...o}).pop() as Extract<Shape, {t: 'circle'}>;
  expect(ball({scale: 2})).toMatchObject({cx: 50, cy: 60, r: 20});
  expect(ball({o: 0.5}).o).toBe(0.5);
  expect(drawArt({t: 'art', art: 'sun', x: 0, y: 0, o: 0})).toEqual([]);
  // đường cong có lệnh tương đối và cung tròn cũng dời, giãn đúng
  const [glass] = drawArt({t: 'art', art: 'lens', x: 10, y: 20, h: 100, bulge: 0, scale: 0.5}) as Extract<Shape, {t: 'path'}>[];
  expect(glass.d.startsWith('M9 -5H11')).toBe(true);
  expect(artErrors({t: 'art', art: 'rồng', x: 0, y: 0})[0]).toContain('không có hình');
  expect(artErrors({t: 'art', art: 'sun', size: 3}).join()).toContain('size');
  expect(expandArt([{t: 'line', x1: 0, y1: 0, x2: 1, y2: 1}, {t: 'art', art: 'sun', x: 0, y: 0}]).length).toBeGreaterThan(2);
});

it('danh mục cho agent khớp kho hình (UPDATE_PRESET_CATALOG=1 để ghi lại)', () => {
  const file = resolve(__dirname, '../../../../services/ai-engine/data/art_catalog.txt');
  if (process.env.UPDATE_PRESET_CATALOG === '1') writeFileSync(file, `${artCatalogue()}\n`, 'utf-8');
  expect(readFileSync(file, 'utf-8').replace(/\r\n/g, '\n')).toBe(`${artCatalogue()}\n`);
});

it.skipIf(!process.env.ART_SHEET)('ghi trang xem cả kho', () => {
  const cards = Object.entries(ART).map(([art, piece], i) => {
    const back = ['sky', 'hill', 'sea', 'soil', 'shore'].includes(art);
    const top = ['beaker', 'testTube', 'dropper', 'mass', 'forceMeter', 'rain', 'spring', 'rope'].includes(art);
    const mid = !/đáy|chân|đáy bánh/.test(piece.note.split('gốc').pop()!) && !back && !top;
    const left = /đầu trái|từ gốc tới|cuống|vạch 0|tâm thân|bản lề|chốt quay/.test(piece.note);
    const at = back ? {x: 10, y: 20, w: 240, h: 130} : {x: left ? 40 : 130, y: top ? 24 : mid ? 90 : 165};
    const shapes = drawArt({t: 'art', art, ...at});
    const svg = createElement('svg', {viewBox: '0 0 260 190', width: 260, xmlns: 'http://www.w3.org/2000/svg'}, createElement(StageBackdrop, {vw: 260, vh: 190, night: false, id: `b${i}`}), createElement(SceneShapes, {shapes, id: `s${i}`, vw: 260, vh: 190}));
    const html = render(svg).container.innerHTML;
    cleanup();
    return `<figure>${html}<figcaption>${art}</figcaption></figure>`;
  });
  writeFileSync(process.env.ART_SHEET!, `<!doctype html><meta charset="utf-8"><style>body{margin:0;display:grid;grid-template-columns:repeat(6,260px);gap:6px;font:12px sans-serif}figure{margin:0;border:1px solid #ddd}</style>${cards.join('')}`);
});
