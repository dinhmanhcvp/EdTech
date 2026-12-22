import {describe, expect, it, vi} from 'vitest';
import press from '../utils/userModels/mayEpThuyLuc.json';
import {PRESETS, matchPresetId} from '../utils/presets';
import {loadPreview, loadUserModels} from '../utils/userModels/remote';

const json = (body: unknown) => ({ok: true, json: async () => body}) as unknown as Response;

describe('mô hình từ hub', () => {
  it('chỉ đăng ký bản qua cổng máy, rồi gõ từ khóa là mở được', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const broken = {...press, id: 'hong', checks: [{set: {}, expect: 'F2', equals: 1}]};
    const fetchImpl = vi.fn(async () => json({models: [{id: 'hong', version: 1, spec: broken}, {id: 'rac', version: 1, spec: {id: 'rac'}}, {id: press.id, version: 3, spec: press}]}));
    const added = await loadUserModels(fetchImpl as unknown as typeof fetch);
    expect(added).toEqual(['USER_MAY_EP_THUY_LUC']);
    expect(PRESETS.USER_HONG).toBeUndefined();
    expect(matchPresetId(press.examples[0])).toBe('USER_MAY_EP_THUY_LUC');
    expect((PRESETS.USER_MAY_EP_THUY_LUC.data as {view3d: {glb: string}}).view3d.glb).toContain('/api/v1/hub/models/may-ep-thuy-luc/3/model.glb');
  });

  it('xem thử: sai khóa trả null, bản lỗi kèm danh sách lỗi', async () => {
    const no = vi.fn(async () => ({ok: false}) as Response);
    expect(await loadPreview('a', '1', 'x', no as unknown as typeof fetch)).toBeNull();
    const bad = vi.fn(async () => json({version: 2, state: 'draft', spec: {id: 'rac'}}));
    const r = await loadPreview('rac', '2', 'k', bad as unknown as typeof fetch);
    expect(r?.errors.length).toBeGreaterThan(0);
    expect(r?.id).toBe('');
  });
});
