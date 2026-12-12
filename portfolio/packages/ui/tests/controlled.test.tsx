// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Input, Textarea } from '../src';

afterEach(cleanup);

describe('controlled inputs', () => {
  it('Input: parent giữ value thì giá trị hiển thị không tự đổi', () => {
    const onValueChange = vi.fn();
    render(<Input aria-label="Tên" value="A" onValueChange={onValueChange} />);
    fireEvent.change(screen.getByLabelText('Tên'), { target: { value: 'B' } });
    expect(onValueChange).toHaveBeenCalledWith('B', expect.anything());
    expect((screen.getByLabelText('Tên') as HTMLInputElement).value).toBe('A');
  });

  it('Textarea: nhận value từ ngoài', () => {
    render(<Textarea aria-label="Ghi chú" value="giữ" onChange={() => {}} />);
    expect((screen.getByLabelText('Ghi chú') as HTMLTextAreaElement).value).toBe('giữ');
  });
});
