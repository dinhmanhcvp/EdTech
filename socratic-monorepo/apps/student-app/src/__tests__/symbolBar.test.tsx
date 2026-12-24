// @vitest-environment jsdom
import React, {useState} from 'react';
import {afterEach, describe, expect, it} from 'vitest';
import {cleanup, fireEvent, render, screen} from '@testing-library/react';
import {SymbolBar} from '../components/ui/SymbolBar';

afterEach(cleanup);
function Page() {
  const [v, setV] = useState('');
  return <><textarea aria-label="trả lời" data-symbols="hoa" value={v} onChange={(e) => setV(e.target.value)} /><input aria-label="mã" type="text" data-no-symbols /><output>{v}</output><SymbolBar /></>;
}
const key = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', {name}));

describe('hàng phím kí hiệu', () => {
  it('hiện khi chạm ô trả lời, mở sẵn nhóm của môn, chèn đúng chỗ con trỏ và ô React nhận được', () => {
    render(<Page />);
    expect(screen.queryByTestId('symbol-bar')).toBeNull();
    const box = screen.getByLabelText('trả lời') as HTMLTextAreaElement;
    box.focus();
    fireEvent.change(box, {target: {value: 'HO'}});
    box.setSelectionRange(1, 1);
    key('₂');
    expect(document.querySelector('output')!.textContent).toBe('H₂O');
    key('Toán');
    box.setSelectionRange(3, 3);
    key('căn bậc hai');
    expect(box.value).toBe('H₂O√()');
    expect(box.selectionStart).toBe(5); // con trỏ nằm trong ngoặc, gõ tiếp được ngay
  });
  it('ô mã đăng nhập, ô tìm kiếm thì không hiện', () => {
    render(<Page />);
    screen.getByLabelText('mã').focus();
    expect(screen.queryByTestId('symbol-bar')).toBeNull();
  });
});
