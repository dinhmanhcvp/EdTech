import React from 'react';
import {describe, expect, it} from 'vitest';
import {fireEvent, render, screen} from '@testing-library/react';
import Home from '../app/page';

describe('B26 phím tắt toàn trang', () => {
  it('bấm V / R / số khi đang ở bảng không rời bảng, không phát kịch bản demo', () => {
    render(<Home />);
    for (const key of ['v', 'V', 'r', '2']) fireEvent.keyDown(window, {key});
    // bảng vẫn là chế độ đang hiện, không bật màn hình gia sư demo
    expect(screen.getByTestId('chalkboard-canvas').closest('.hidden')).toBeNull();
    expect(screen.queryByTestId('studio-recorder-console')).toBeNull();
  });
});
