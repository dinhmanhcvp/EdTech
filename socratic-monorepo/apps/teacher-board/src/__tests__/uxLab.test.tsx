import React from 'react';
import {afterEach, describe, expect, it} from 'vitest';
import {cleanup, fireEvent, render} from '@testing-library/react';
import LabPage from '../app/lab/page';

afterEach(() => {
  cleanup();
  window.history.pushState({}, '', '/');
});

describe('B29 Phòng thực hành ảo /lab', () => {
  it('tìm bài không bó trong một môn: đang ở Kĩ thuật gõ "con lac" vẫn thấy bài Vật lí, chạm là mở', () => {
    const r = render(<LabPage />);
    fireEvent.click(r.getByTestId('lab-menu'));
    fireEvent.click(r.getByTestId('lab-subject-kt'));
    fireEvent.change(r.getByTestId('lab-search'), {target: {value: 'con lac'}});
    const other = r.getByTestId('lab-elsewhere');
    expect(other.textContent).toContain('Con lắc đơn');
    expect(other.textContent).toContain('Vật lí');
    fireEvent.click(r.getByTestId('lab-tab-PHYS_LAB_PENDULUM_G'));
    expect(window.location.search).toBe('?bai=PHYS_LAB_PENDULUM_G');
    expect(r.queryByTestId('lab-picker')).toBeNull();
  });

  it('không môn nào có thì nói rõ là "ở môn nào"', () => {
    const r = render(<LabPage />);
    fireEvent.click(r.getByTestId('lab-menu'));
    fireEvent.change(r.getByTestId('lab-search'), {target: {value: 'zzzz'}});
    expect(r.getByTestId('lab-empty').textContent).toContain('ở môn nào');
    expect(r.queryByTestId('lab-elsewhere')).toBeNull();
  });
});
