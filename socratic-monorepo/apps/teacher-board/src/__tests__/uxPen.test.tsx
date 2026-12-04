import React from 'react';
import {describe, it, expect, vi} from 'vitest';
import {render, screen, fireEvent} from '@testing-library/react';
import {SmartboardDock, type SmartboardDockProps} from '../components/canvas/SmartboardDock';
import {isPalmContact, PALM_CONTACT_PX} from '../components/canvas/SmartboardCanvas';

/** UX bút viết (B01): chống tì tay khi viết bằng ngón, chạm ra ngoài để đóng bảng chọn không vẽ chấm, chọn độ dày thì đóng. */
const base = (over: Partial<SmartboardDockProps> = {}) => ({
  tool: 'PEN', onTool: vi.fn(), selectedShape: 'CIRCLE', onShape: vi.fn(), strokeColor: '#18181B', onColor: vi.fn(), strokeWidth: 5, onWidth: vi.fn(),
  palette: [{name: 'Mực than', value: '#18181B'}, {name: 'Đỏ', value: '#E11D48'}], widths: [{label: 'Thanh', value: 2.5}, {label: 'Vừa', value: 5}],
  canUndo: false, canRedo: false, onUndo: vi.fn(), onRedo: vi.fn(), gridPattern: 'DOTS', onCycleGrid: vi.fn(), onClear: vi.fn(), onInsertImage: vi.fn(),
  eraserKind: 'round', onEraserKind: vi.fn(), eraserR: 14, onEraserR: vi.fn(), onExport: vi.fn(), isSplitView: false, onToggleSplit: vi.fn(), onOpenQr: vi.fn(),
  isRecorderOpen: false, onToggleRecorder: vi.fn(), customSlotCount: 0, scenes: [], onScene: vi.fn(), busyLabel: null, onOpenClassroom: vi.fn(), classroomStudents: null,
  ...over,
}) as unknown as SmartboardDockProps;

describe('bút viết', () => {
  it('chạm rộng của lòng bàn tay không viết; đầu ngón, chuột, bút thì viết', () => {
    expect(isPalmContact({pointerType: 'touch', width: 60, height: 70})).toBe(true);
    expect(isPalmContact({pointerType: 'touch', width: 18, height: 22})).toBe(false);
    expect(isPalmContact({pointerType: 'touch', width: 1, height: 1})).toBe(false); // bảng không báo kích thước chạm
    expect(isPalmContact({pointerType: 'pen', width: 90, height: 90})).toBe(false);
    expect(PALM_CONTACT_PX).toBeGreaterThan(30);
  });

  it('chạm ra ngoài khi đang mở bảng màu chỉ đóng bảng màu, cú chạm không tới bảng', () => {
    const onBoard = vi.fn();
    render(<div><div data-testid="board" onPointerDown={onBoard} /><SmartboardDock {...base()} /></div>);
    fireEvent.click(screen.getByTestId('tool-pen'));
    expect(screen.getByTestId('pen-popover').className).toContain('flex');
    fireEvent.pointerDown(screen.getByTestId('board'));
    expect(screen.getByTestId('pen-popover').className).toContain('hidden');
    expect(onBoard).not.toHaveBeenCalled();
    fireEvent.pointerDown(screen.getByTestId('board')); // bảng chọn đã đóng: chạm sau đó viết bình thường
    expect(onBoard).toHaveBeenCalledTimes(1);
  });

  it('chọn độ dày thì bảng chọn tự đóng, chọn màu thì còn mở để chọn tiếp độ dày', () => {
    const onWidth = vi.fn(); const onColor = vi.fn();
    render(<SmartboardDock {...base({onWidth, onColor})} />);
    fireEvent.click(screen.getByTestId('tool-pen'));
    fireEvent.click(screen.getByTitle('Đỏ'));
    expect(onColor).toHaveBeenCalledWith('#E11D48');
    expect(screen.getByTestId('pen-popover').className).toContain('flex');
    fireEvent.click(screen.getByText('Thanh'));
    expect(onWidth).toHaveBeenCalledWith(2.5);
    expect(screen.getByTestId('pen-popover').className).toContain('hidden');
  });
});

describe('tẩy', () => {
  it('chạm Tẩy lần đầu là tẩy được ngay (không tự mở bảng chọn chặn cú tẩy đầu); chạm lần nữa mới mở kiểu/cỡ', () => {
    const onTool = vi.fn(); const onBoard = vi.fn();
    const {rerender} = render(<div><div data-testid="board" onPointerDown={onBoard} /><SmartboardDock {...base({onTool})} /></div>);
    fireEvent.click(screen.getByTestId('tool-eraser'));
    expect(onTool).toHaveBeenCalledWith('ERASER');
    expect(screen.getByTestId('eraser-popover').className).toContain('hidden');
    fireEvent.pointerDown(screen.getByTestId('board'));
    expect(onBoard).toHaveBeenCalledTimes(1);
    rerender(<div><div data-testid="board" onPointerDown={onBoard} /><SmartboardDock {...base({onTool, tool: 'ERASER'})} /></div>);
    fireEvent.click(screen.getByTestId('tool-eraser'));
    expect(screen.getByTestId('eraser-popover').className).toContain('flex');
  });

  it('chọn cỡ tẩy thì bảng chọn đóng', () => {
    const onEraserR = vi.fn();
    render(<SmartboardDock {...base({tool: 'ERASER', onEraserR})} />);
    fireEvent.click(screen.getByTestId('tool-eraser'));
    fireEvent.click(screen.getByTestId('eraser-size-28'));
    expect(onEraserR).toHaveBeenCalledWith(28);
    expect(screen.getByTestId('eraser-popover').className).toContain('hidden');
  });
});
