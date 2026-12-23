import React from 'react';
import {fireEvent, render} from '@testing-library/react';
import {afterEach, describe, expect, it, vi} from 'vitest';
import {HandsLab} from '../engines/families/HandsLab';
import {REPORT_MAX, keepNotes, reportText, setReportSource} from '../utils/lab/hands/report';

afterEach(() => window.history.replaceState(null, '', '/'));

describe('phiếu thực hành của /lab', () => {
  it('bài SGK: có bảng số liệu vừa đo, kết quả tính và dự đoán; thao tác mẫu ghi rõ là mẫu', () => {
    const r = render(<HandsLab experiment="PHYS_LAB_BOYLE" />);
    fireEvent.click(r.getByTestId('lab-panel-guide'));
    fireEvent.change(r.getByTestId('lab-step-guess'), {target: {value: 'nén khí thì p tăng'}});
    fireEvent.click(r.getByTestId('phys-sample'));
    fireEvent.click(r.getByTestId('lab-report-show'));
    const text = r.getByTestId('lab-report-text').textContent!;
    expect(text).toContain('Em đoán: nén khí thì p tăng');
    expect(text).toContain('thao tác mẫu');
    expect(text).toMatch(/\n1 \| /);
    expect(text).toContain('KẾT QUẢ TÍNH ĐƯỢC');
    // mở thẳng /lab thì không có nút nộp
    expect(r.queryByTestId('lab-report-send')).toBeNull();
    // qua bài khác: phiếu là của bài đó, không lẫn số liệu bài trước
    r.unmount();
    const c = render(<HandsLab experiment="CHEM_LAB_CATION_NAOH" />);
    fireEvent.change(c.getByTestId('lab-guess'), {target: {value: 'có kết tủa xanh'}});
    fireEvent.click(c.getByTestId('lab-report-show'));
    const chem = c.getByTestId('lab-report-text').textContent!;
    expect(chem).toContain('có kết tủa xanh');
    expect(chem).not.toContain('nén khí');
  });

  it('nhúng trong app học sinh: bấm nộp thì gửi đúng mã bài cho trang chứa, chỉ báo đã ghi khi trang chứa trả lời', () => {
    window.history.replaceState(null, '', '/lab?bai=PHYS_LAB_COLLISION_MOMENTUM&nhung=1');
    const parent = {postMessage: vi.fn()} as unknown as Window;
    const real = Object.getOwnPropertyDescriptor(window, 'parent')!;
    Object.defineProperty(window, 'parent', {configurable: true, value: parent});
    try {
      const r = render(<HandsLab experiment="collision" />);
      fireEvent.click(r.getByTestId('lab-report-send'));
      expect(vi.mocked(parent.postMessage).mock.calls[0][0]).toMatchObject({type: 'lab-report', id: 'PHYS_LAB_COLLISION_MOMENTUM'});
      expect(r.getByTestId('lab-report').textContent).toContain('Đang nộp');
      // jsdom chỉ nhận source là window thật: gắn tay vào sự kiện
      const e = new MessageEvent('message', {data: {type: 'lab-report-saved'}});
      Object.defineProperty(e, 'source', {value: parent});
      fireEvent(window, e);
      expect(r.getByTestId('lab-report').textContent).toContain('Đã ghi vào vở');
    } finally {
      Object.defineProperty(window, 'parent', real);
    }
  });

  it('phiếu dài bị cắt vừa ô của vở ghi; dự đoán nằm trong bộ nhớ của tab', () => {
    const off = setReportSource('Bài thử', () => ['x'.repeat(9000)]);
    expect(reportText('a', '', []).length).toBeLessThanOrEqual(REPORT_MAX);
    off();
    expect(reportText('a', 'Tên', [])).toBe('Bài: Tên');
    keepNotes('a', {at: 1, guess: {1: 'g'}, open: {}});
    expect(JSON.parse(sessionStorage.getItem('hands-lab-notes')!).a.guess[1]).toBe('g');
  });
});
