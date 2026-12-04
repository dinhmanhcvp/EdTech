import {describe, it, expect, beforeEach} from 'vitest';
import {stashBoard, readStash, clearStash, STASH_MAX_AGE_MS} from '../utils/prePairStash';

const page = [{id: 'a', color: '#000', width: 2, points: [{x: 1, y: 1}, {x: 5, y: 5}]}];

describe('B20 ghép bảng: cất bảng cũ', () => {
  beforeEach(() => clearStash());
  it('bảng trống thì không cất; có nội dung thì cất và đọc lại đúng', () => {
    expect(stashBoard([[]])).toBe(false);
    expect(readStash()).toBeNull();
    expect(stashBoard([page, []], 1000)).toBe(true);
    expect(readStash(2000)?.pages[0][0].id).toBe('a');
  });
  it('quá 12 giờ thì bỏ; khôi phục xong xóa', () => {
    stashBoard([page], 0);
    expect(readStash(STASH_MAX_AGE_MS + 1)).toBeNull();
    stashBoard([page], 0);
    clearStash();
    expect(readStash(1)).toBeNull();
  });
});
