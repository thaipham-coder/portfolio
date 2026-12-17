import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { SampleHero } from '@/components/sample/page/hero';
import { SampleSection } from '@/components/sample/page/section';
import { profile } from '@/data/profile';

afterEach(cleanup);

it('hero hiện tên thật, vai trò và bio', () => {
  render(<SampleHero onAskAgent={() => {}} />);
  expect(screen.getByRole('heading', { level: 1 }).textContent).toContain('Chào, mình là Thái');
  const header = screen.getByRole('heading', { level: 1 }).closest('header');
  expect(header?.textContent).toContain('Phát triển web');
  expect(header?.textContent).toContain(profile.bio);
});

it('bấm Hỏi trợ lý gọi onAskAgent', () => {
  const onAskAgent = vi.fn();
  render(<SampleHero onAskAgent={onAskAgent} />);
  fireEvent.click(screen.getByRole('button', { name: /Hỏi trợ lý/ }));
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
  expect(heading.textContent).toContain('Chào, mình là Thái');
});

it('section đánh số 2 chữ số và render children', () => {
  render(
    <SampleSection id="experience" index={1} title="Kinh nghiệm">
      <p>nội dung section</p>
    </SampleSection>,
  );
  expect(document.getElementById('experience')).toBeTruthy();
  expect(screen.getByText('01')).toBeTruthy();
  expect(screen.getByText('Kinh nghiệm')).toBeTruthy();
  expect(screen.getByText('nội dung section')).toBeTruthy();
});
