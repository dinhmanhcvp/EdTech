import React from 'react';
import {describe, expect, it, vi} from 'vitest';
import '@testing-library/jest-dom';
import {render, screen} from '@testing-library/react';

vi.mock('next/navigation', () => ({usePathname: () => '/bank', useRouter: () => ({push: vi.fn(), replace: vi.fn()})}));

import {SECTIONS, SectionTabs} from '../components/Shell';

describe('Gộp kho', () => {
  it('trang con của "Học liệu & đề" thành tab, tab đang mở được đánh dấu', () => {
    render(<SectionTabs section="content" />);
    const links = screen.getAllByRole('link');
    expect(links.map((l) => l.textContent)).toEqual(SECTIONS.content.map((t) => t.label));
    expect(screen.getByRole('link', {name: 'Kho bài tập & đề'})).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', {name: 'Thư viện học liệu'})).not.toHaveAttribute('aria-current');
  });
});
