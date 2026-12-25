import React from 'react';
import {afterEach, beforeEach, expect, it, vi} from 'vitest';
import {act, cleanup, fireEvent, render, screen, waitFor} from '@testing-library/react';
import curve from '../utils/userModels/mauDoThi.json';
import {ModelJobsChip} from '../components/canvas/ModelJobsChip';
import {RoutePickChip} from '../components/canvas/RoutePickChip';
import {PRESETS} from '../utils/presets';

const reply = (body: unknown) => ({ok: true, status: 200, json: async () => body}) as unknown as Response;
beforeEach(() => localStorage.clear());
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it('nhờ dựng một chạm → theo dõi → mở thử bản nháp trên chính bảng này → bỏ thẻ', async () => {
  const state = {job: 'building'};
  vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => {
    if (init?.method === 'POST') return reply({id: 'j1', state: 'queued'});
    if (url.includes('/requests/j1')) return reply({id: 'j1', keyword: 'con lắc xoắn', state: state.job, model: state.job === 'submitted' ? {id: curve.id, version: 1, state: 'draft', key: 'k'} : null});
    return reply({version: 1, state: 'draft', spec: curve});
  }));
  const opened = vi.fn();
  render(<><RoutePickChip query="con lắc xoắn" from="PHYS_PENDULUM" onPick={() => {}} onDismiss={() => {}} /><ModelJobsChip onOpen={opened} /></>);
  fireEvent.click(screen.getByTestId('model-ask-direct'));
  await waitFor(() => expect(screen.getByTestId('model-job').dataset.state).toBe('building'));
  expect(screen.queryByTestId('model-job-open')).toBeNull();
  state.job = 'submitted';
  await act(async () => { window.dispatchEvent(new Event('svb-model-jobs')); });
  fireEvent.click(await screen.findByTestId('model-job-open'));
  await waitFor(() => expect(opened).toHaveBeenCalledTimes(1));
  const id = opened.mock.calls[0][0] as string;
  expect(PRESETS[id].title).toContain('chưa duyệt');
  delete PRESETS[id];
  fireEvent.click(screen.getByLabelText('Bỏ thẻ con lắc xoắn'));
  await waitFor(() => expect(screen.queryByTestId('model-jobs')).toBeNull());
});

it('mô hình đang mở đúng tên, hoặc câu là công thức, thì không mời nhờ dựng', () => {
  for (const [query, from] of [['con lắc đơn', 'PHYS_PENDULUM'], ['y = x^2 - 4', 'MATH_FUNC_2D']]) {
    render(<RoutePickChip query={query} from={from} onPick={() => {}} onDismiss={() => {}} />);
    expect(screen.queryByTestId('model-ask-direct')).toBeNull();
    cleanup();
  }
});
