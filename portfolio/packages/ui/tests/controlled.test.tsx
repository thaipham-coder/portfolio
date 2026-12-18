// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Dialog, HoverCard, HoverCardContent, HoverCardTrigger, Input, Sheet, SheetClose, SheetContent, Switch, Tabs, TabsContent, TabsList, TabsTrigger, Textarea, ToggleGroup, ToggleGroupItem } from '../src';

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

  it('Switch: controlled checked + onCheckedChange', () => {
    const onCheckedChange = vi.fn();
    render(<Switch aria-label="Tối" checked={false} onCheckedChange={onCheckedChange} />);
    fireEvent.click(screen.getByRole('switch'));
    expect(onCheckedChange).toHaveBeenCalledWith(true, expect.anything());
    expect(screen.getByRole('switch').getAttribute('aria-checked')).toBe('false');
  });

  it('Dialog: controlled open, đóng không tự đổi khi parent giữ open', () => {
    const onOpenChange = vi.fn();
    render(
      <Dialog open onOpenChange={onOpenChange}>
        <Dialog.Content aria-describedby={undefined}>
          <Dialog.Title>Xác nhận</Dialog.Title>
          <Dialog.Close>Đóng thử</Dialog.Close>
        </Dialog.Content>
      </Dialog>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Đóng thử' }));
    expect(onOpenChange).toHaveBeenCalledWith(false, expect.anything());
    expect(screen.getByRole('dialog')).toBeTruthy();
  });

  it('Sheet: controlled open, nội dung chỉ hiện khi mở và đóng gọi onOpenChange', () => {
    const onOpenChange = vi.fn();
    const sheet = (open: boolean) => (
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent>
          Nội dung
          <SheetClose>Đóng thử</SheetClose>
        </SheetContent>
      </Sheet>
    );
    const { rerender } = render(sheet(false));
    expect(screen.queryByText('Nội dung')).toBeNull();
    rerender(sheet(true));
    expect(screen.getByText('Nội dung')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Đóng thử' }));
    expect(onOpenChange).toHaveBeenCalledWith(false, expect.anything());
  });

  it('Tabs: controlled value', () => {
    const onValueChange = vi.fn();
    render(
      <Tabs value="a" onValueChange={onValueChange}>
        <TabsList><TabsTrigger value="a">A</TabsTrigger><TabsTrigger value="b">B</TabsTrigger></TabsList>
        <TabsContent value="a">Nội dung A</TabsContent>
      </Tabs>,
    );
    fireEvent.click(screen.getByRole('tab', { name: 'B' }));
    expect(onValueChange).toHaveBeenCalledWith('b', expect.anything());
    expect(screen.getByText('Nội dung A')).toBeTruthy();
  });

  it('ToggleGroup: single-select controlled + onValueChange', () => {
    const onValueChange = vi.fn();
    render(
      <ToggleGroup aria-label="Chế độ" value={['agent']} onValueChange={onValueChange}>
        <ToggleGroupItem value="agent">Agent</ToggleGroupItem>
        <ToggleGroupItem value="page">Trang</ToggleGroupItem>
      </ToggleGroup>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Trang' }));
    expect(onValueChange).toHaveBeenCalledWith(['page'], expect.anything());
    expect(screen.getByRole('button', { name: 'Agent' }).getAttribute('aria-pressed')).toBe('true');
  });

  it('HoverCard: controlled open, nội dung chỉ hiện khi mở', () => {
    const card = (open: boolean) => (
      <HoverCard open={open}>
        <HoverCardTrigger>Chứng chỉ</HoverCardTrigger>
        <HoverCardContent>Ảnh chứng chỉ</HoverCardContent>
      </HoverCard>
    );
    const { rerender } = render(card(false));
    expect(screen.queryByText('Ảnh chứng chỉ')).toBeNull();
    rerender(card(true));
    expect(screen.getByText('Ảnh chứng chỉ')).toBeTruthy();
  });
});
