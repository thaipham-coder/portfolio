import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { SampleHero } from '@/components/sample/page/hero';
import { SampleSection } from '@/components/sample/page/section';

afterEach(cleanup);

it('hero hiện tên, vai trò và bio đã bỏ markup term', () => {
  render(<SampleHero onAskAgent={() => {}} />);
  expect(screen.getByRole('heading', { level: 1 }).textContent).toContain("Hi, I'm Aayan");
  expect(screen.getByText(/Robotics/)).toBeTruthy();
  expect(screen.getByText(/Sydney, Australia/)).toBeTruthy();
  expect(screen.queryByText(/\[\[/)).toBeNull();
});

it('bấm Ask Bloom gọi onAskAgent', () => {
  const onAskAgent = vi.fn();
  render(<SampleHero onAskAgent={onAskAgent} />);
  fireEvent.click(screen.getByRole('button', { name: /Ask Bloom/ }));
  expect(onAskAgent).toHaveBeenCalledOnce();
});

it('không nhét khoảng trắng vào cuối span inline-block (bị trim khi render)', () => {
  render(<SampleHero onAskAgent={() => {}} />);
  const heading = screen.getByRole('heading', { level: 1 });
  const words = [...heading.querySelectorAll('span[aria-hidden]')];
  expect(words.length).toBeGreaterThan(1);
  for (const word of words) {
    expect(word.textContent).toBe(word.textContent?.trim());
  }
  expect(heading.textContent).toContain("Hi, I'm Aayan");
});

it('section đánh số 2 chữ số và render children', () => {
  render(
    <SampleSection id="experience" index={1} title="Experience & events">
      <p>nội dung section</p>
    </SampleSection>,
  );
  expect(document.getElementById('experience')).toBeTruthy();
  expect(screen.getByText('01')).toBeTruthy();
  expect(screen.getByText('Experience & events')).toBeTruthy();
  expect(screen.getByText('nội dung section')).toBeTruthy();
});
