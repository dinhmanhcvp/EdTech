import {describe, expect, it} from 'vitest';
import {compileNode, parseExpr} from '../utils/mathExpr';
import {PRESETS, fold, matchPresetId} from '../utils/presets';
import {DRAFT_MODELS, registerUserModel} from '../utils/userModels';
import {checkModel} from '../utils/userModels/compile';
import type {UserModelSpec} from '../utils/userModels/types';

const press = DRAFT_MODELS['may-ep-thuy-luc'];
const clone = (): UserModelSpec => JSON.parse(JSON.stringify(press));

describe('mô hình khai báo bằng dữ liệu', () => {
  it('biểu thức nhận tên nhiều kí tự khi được khai báo', () => {
    expect(compileNode(parseExpr('F1*S2/S1', ['F1', 'S1', 'S2']))({F1: 50, S1: 2, S2: 20})).toBe(500);
  });

  it('máy ép thủy lực qua mọi cổng máy', () => {
    expect(checkModel(press)).toEqual([]);
  });

  it('cổng máy bắt được: sai công thức, thanh trượt vô tác dụng, ra khỏi khung, nút 3D thiếu, cướp câu mẫu', () => {
    const wrong = clone();
    wrong.vars.F2 = 'F1*S1/S2';
    expect(checkModel(wrong).join()).toContain('phép thử "F2"');
    const dead = clone();
    dead.params.push({key: 'k', label: 'Thừa', min: 0, max: 1, step: 1, value: 0});
    expect(checkModel(dead).join()).toContain('thanh k không đổi gì');
    const far = clone();
    far.view2d.shapes.push({t: 'line', x1: 0, y1: 0, x2: '10*F1', y2: 0});
    expect(checkModel(far).join()).toContain('ra ngoài khung');
    const noNode = clone();
    noNode.view3d.bind.push({node: 'Ghost'});
    expect(checkModel(noNode).join()).toContain('Ghost');
    const steal = clone();
    const taken = Object.values(PRESETS)[0].examples[0];
    steal.keywords.push(fold(taken).replace(/[^a-z0-9 ]/g, ''));
    steal.examples.push(taken);
    expect(checkModel(steal).join()).toContain('đã thuộc mô phỏng');
  });

  it('đăng ký lúc chạy: từ khóa mở đúng mô hình, có cả 2D và 3D', () => {
    expect(matchPresetId('máy ép thủy lực')).toBeNull();
    const id = registerUserModel(press);
    expect(matchPresetId('máy ép thủy lực')).toBe(id);
    const spec = PRESETS[id];
    if (spec.family !== 'SCENE_LAB') throw new Error('sai họ');
    const p = {F1: 50, S1: 2, S2: 20, h1: 5};
    expect(spec.data.draw(p, 0, {}).some((s) => s.t === 'text' && s.s === 'F2 = 500 N')).toBe(true);
    expect(spec.data.view3d).toBe(press);
    delete PRESETS[id];
  });
});
