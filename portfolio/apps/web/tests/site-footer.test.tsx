import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { SiteFooter } from '@/components/site-footer';

afterEach(cleanup);

it('hiện copyright và báo onAskAgent khi bấm', () => {
  const onAskAgent = vi.fn();
  render(<SiteFooter onAskAgent={onAskAgent} />);
  expect(screen.getByText(new RegExp(`© ${new Date().getFullYear()}`))).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: /Chat với agent/ }));
  expect(onAskAgent).toHaveBeenCalled();
});
