import React from 'react';
import {describe, expect, it} from 'vitest';
import '@testing-library/jest-dom';
import {render, screen} from '@testing-library/react';
import {CodeSlips} from '../components/StudentsPanel';

describe('phiếu mã học sinh', () => {
  it('mỗi em một ô có tên, lớp, mã và cách vào app', () => {
    render(<CodeSlips className="10A1" onClose={() => {}} students={[{id: 's1', name: 'An', loginCode: 'Q7ZQ4R'}, {id: 's2', name: 'Bình', loginCode: 'G2C94X'}] as never} />);
    const slips = screen.getAllByTestId('code-slip');
    expect(slips).toHaveLength(2);
    expect(slips[1]).toHaveTextContent('Bình · 10A1');
    expect(slips[1]).toHaveTextContent('G2C94X');
    expect(slips[0]).toHaveTextContent('Vào lớp');
  });
});
