// @vitest-environment jsdom
import React from 'react';
import {afterEach, describe, expect, it} from 'vitest';
import {act, cleanup, render, screen} from '@testing-library/react';
import {SimulationWidget} from '../components/canvas/SimulationWidget';
import {trialBlueprint} from '../utils/trialModel';

afterEach(() => {
  cleanup();
  window.history.replaceState(null, '', '/');
});
const open = async (id: string, url: string) => {
  window.history.replaceState(null, '', url);
  render(<SimulationWidget blueprint={trialBlueprint(id)!} onClose={() => {}} />);
  await act(async () => { await new Promise((r) => setTimeout(r, 80)); });
};
const TELLS = ['observe-bar', 'socratic-cue-btn', 'sim-more-btn', 'scene-note-toggle', 'theory-toggle', 'dynamic-socratic-cue'];

describe('mô hình mở trong lúc làm bài kiểm tra (&thu=1)', () => {
  it('còn hình, thanh kéo, số đo; không còn gợi ý, lý thuyết, kết luận, điều sẽ thấy', async () => {
    await open('PHYS_FREE_FALL', '/xem?id=PHYS_FREE_FALL&hoc=1&thu=1');
    expect(TELLS.filter((t) => screen.queryByTestId(t))).toEqual([]);
    expect(screen.queryByText('Em sẽ thấy')).toBeNull();
    expect(document.querySelectorAll('input[type=range]').length).toBeGreaterThan(1);
    expect(document.querySelectorAll('canvas').length).toBe(0);
  });
  it('mở bình thường thì vẫn đủ như cũ', async () => {
    await open('PHYS_FREE_FALL', '/xem?id=PHYS_FREE_FALL&hoc=1');
    expect(screen.queryByTestId('observe-bar')).toBeTruthy();
    expect(screen.queryByText('Em sẽ thấy')).toBeTruthy();
    expect(screen.queryByTestId('scene-note-toggle')).toBeTruthy();
  });
});
