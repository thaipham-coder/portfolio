// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitForElementToBeRemoved } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const reduced = vi.hoisted(() => ({ current: true }));

vi.mock('motion/react', async (importOriginal) => {
  const actual = await importOriginal<typeof import('motion/react')>();
  return { ...actual, useReducedMotion: () => reduced.current };
});

import { Dialog, DialogContent, DialogTitle } from '../src';

afterEach(() => {
  cleanup();
  reduced.current = true;
});

function dialog(open: boolean) {
  return (
    <Dialog open={open}>
      <DialogContent aria-describedby={undefined}>
        <DialogTitle>Xác nhận</DialogTitle>
      </DialogContent>
    </Dialog>
  );
}

const content = () => document.querySelector('[data-slot="dialog-content"]');

describe('Dialog với Motion', () => {
  it('mở thì hiện nội dung', () => {
    render(dialog(true));
    expect(screen.getByRole('dialog', { name: 'Xác nhận' })).toBeTruthy();
  });

  it('giữ content trong DOM trong lúc chạy exit animation', async () => {
    reduced.current = false;
    const { rerender } = render(dialog(true));
    rerender(dialog(false));
    expect(content()).not.toBeNull();
    await waitForElementToBeRemoved(content, { timeout: 3000 });
  });

  it('reduced motion: đóng là gỡ ngay', async () => {
    const { rerender } = render(dialog(true));
    rerender(dialog(false));
    await waitForElementToBeRemoved(content);
  });

  it('defaultOpen: mở sẵn và vẫn đóng được', async () => {
    render(
      <Dialog defaultOpen>
        <DialogContent aria-describedby={undefined}>
          <DialogTitle>Mặc định mở</DialogTitle>
          <Dialog.Close>Đóng thử</Dialog.Close>
        </DialogContent>
      </Dialog>,
    );
    expect(screen.getByRole('dialog', { name: 'Mặc định mở' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Đóng thử' }));
    await waitForElementToBeRemoved(content);
  });

  it('nested: dialog con không làm mất dialog cha', () => {
    render(
      <Dialog open>
        <DialogContent aria-describedby={undefined}>
          <DialogTitle>Cha</DialogTitle>
          <Dialog open>
            <DialogContent aria-describedby={undefined}>
              <DialogTitle>Con</DialogTitle>
            </DialogContent>
          </Dialog>
        </DialogContent>
      </Dialog>,
    );
    // Base UI aria-hidden dialog cha khi dialog con modal mở, nên kiểm tra DOM thay vì role.
    expect(document.querySelectorAll('[data-slot="dialog-content"]')).toHaveLength(2);
    expect(screen.getByRole('dialog', { name: 'Con' })).toBeTruthy();
  });

  it('uncontrolled: details.cancel() trong onOpenChange chặn đóng', async () => {
    render(
      <Dialog defaultOpen onOpenChange={(_open, details) => details.cancel()}>
        <DialogContent aria-describedby={undefined}>
          <DialogTitle>Chặn đóng</DialogTitle>
          <Dialog.Close>Đóng thử</Dialog.Close>
        </DialogContent>
      </Dialog>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Đóng thử' }));
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(content()).not.toBeNull();
  });

  it('mở lại giữa lúc exit: content không bị gỡ oan', async () => {
    reduced.current = false;
    const { rerender } = render(dialog(true));
    rerender(dialog(false));
    rerender(dialog(true));
    expect(content()).not.toBeNull();
    rerender(dialog(false));
    await waitForElementToBeRemoved(content, { timeout: 3000 });
  });
});
