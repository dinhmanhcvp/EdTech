import React from 'react';
import {afterEach, beforeEach, expect, it, vi} from 'vitest';
import {cleanup, fireEvent, render, screen, waitFor} from '@testing-library/react';
import curve from '../utils/userModels/mauDoThi.json';
import {ModelReport} from '../components/canvas/ModelReport';
import {PRESETS} from '../utils/presets';
import {registerUserModel} from '../utils/userModels';
import {loadPreview} from '../utils/userModels/remote';
import {hubModels, sentJobs} from '../utils/userModels/request';
import type {AnyUserModel} from '../utils/userModels/types';

const reply = (status: number, body: unknown) => ({ok: status < 300, status, json: async () => body}) as unknown as Response;
const spec = (assumptions: string[]) => ({...curve, assumptions}) as unknown as AnyUserModel;
beforeEach(() => localStorage.clear());
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  hubModels.clear();
  for (const k of Object.keys(PRESETS)) if (k.startsWith('USER_')) delete PRESETS[k];
});

it('mô hình làm tay hoặc không do AI dựng thì không có nút', async () => {
  const hand = registerUserModel(spec(['AI dựng – người duyệt cần kiểm kiến thức.']));
  render(<ModelReport templateId={hand} />);
  expect(screen.queryByTestId('model-report-btn')).toBeNull();
  cleanup();
  const p = await loadPreview(curve.id, '1', 'k', vi.fn(async () => reply(200, {version: 1, state: 'draft', spec: spec([])})));
  render(<ModelReport templateId={p!.id} />);
  expect(screen.queryByTestId('model-report-btn')).toBeNull();
});

it('báo sai và nhờ sửa đúng phiên bản, kèm khóa bản nháp; việc sửa vào thẻ theo dõi', async () => {
  const p = await loadPreview(curve.id, '2', 'khoa', vi.fn(async () => reply(200, {version: 2, state: 'draft', spec: spec(['AI dựng – cần kiểm.'])})));
  let status = 200;
  const fetched = vi.fn(async (_url: string, _init?: RequestInit) => reply(status, {id: 'j9'}));
  vi.stubGlobal('fetch', fetched);
  render(<ModelReport templateId={p!.id} />);
  fireEvent.click(screen.getByTestId('model-report-btn'));
  fireEvent.change(screen.getByTestId('report-kind'), {target: {value: 'text'}});
  fireEvent.change(screen.getByTestId('report-note'), {target: {value: 'sai đơn vị'}});
  fireEvent.click(screen.getByTestId('report-send'));
  await waitFor(() => expect(screen.getByTestId('report-notice').textContent).toContain('Đã gửi báo cáo'));
  expect(fetched.mock.calls[0][0]).toContain(`/models/${curve.id}/2/reports`);
  expect(JSON.parse(String(fetched.mock.calls[0][1]!.body))).toEqual({kind: 'text', note: 'sai đơn vị', key: 'khoa'});

  expect((screen.getByTestId('revise-send') as HTMLButtonElement).disabled).toBe(true);
  fireEvent.change(screen.getByTestId('revise-say'), {target: {value: 'ghi đơn vị trên trục'}});
  status = 429;
  fireEvent.click(screen.getByTestId('revise-send'));
  await waitFor(() => expect(screen.getByTestId('report-notice').textContent).toContain('hết lượt'));
  expect(sentJobs()).toEqual([]);
  status = 200;
  fireEvent.click(screen.getByTestId('revise-send'));
  await waitFor(() => expect(sentJobs().map((j) => j.id)).toEqual(['j9']));
});
