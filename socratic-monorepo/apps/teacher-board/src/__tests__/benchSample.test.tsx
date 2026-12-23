// @vitest-environment jsdom
import React from 'react';
import {fireEvent, render, screen} from '@testing-library/react';
import {expect, it, vi} from 'vitest';
import {PhysBench, type BenchLive} from '../engines/families/PhysBench';

it('thao tác mẫu dựng sẵn dụng cụ; xóa số liệu mẫu thì bày lại từ đầu, xóa số liệu của em thì giữ nguyên', () => {
  const live = {arrange: vi.fn(), restart: vi.fn()} as unknown as BenchLive;
  render(<PhysBench id="PHYS_LAB_OHM_LAW" experiment="OHM_LAW" compact live={live} />);
  fireEvent.click(screen.getByTestId('phys-measure'));
  fireEvent.click(screen.getByTestId('phys-clear'));
  expect(live.restart).not.toHaveBeenCalled();
  fireEvent.click(screen.getByTestId('phys-sample'));
  expect(live.arrange).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByTestId('phys-clear'));
  expect(live.restart).toHaveBeenCalledTimes(1);
});
