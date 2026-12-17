import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { SampleContactSection, SamplePageFooter } from '@/components/sample/page/contact';

afterEach(cleanup);

it('contact có card và link mạng xã hội, không có mailto', () => {
  render(<SampleContactSection />);
  expect(screen.getByText('Want to chat?')).toBeTruthy();
  expect(document.querySelector('a[href^="mailto:"]')).toBeNull();
  expect(screen.getByRole('link', { name: /GitHub/ })).toBeTruthy();
});

it('footer chỉ chuyển tab agent khi bấm', () => {
  const onAskAgent = vi.fn();
  render(<SamplePageFooter onAskAgent={onAskAgent} />);
  fireEvent.click(screen.getByRole('button', { name: /Chat with Bloom/ }));
  expect(onAskAgent).toHaveBeenCalledOnce();
});
