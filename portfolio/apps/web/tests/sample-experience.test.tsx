import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { SampleExperienceSection } from '@/components/sample/page/experience';
import { events, experience } from '@/data/sample/portfolio';

afterEach(cleanup);

it('hiện mọi nơi làm việc và event của nội dung mẫu', () => {
  render(<SampleExperienceSection />);
  expect(screen.getByText('Work')).toBeTruthy();
  for (const e of experience) expect(screen.getByText(e.company)).toBeTruthy();
  expect(screen.getByText('Events')).toBeTruthy();
  for (const ev of events) expect(screen.getByText(ev.title)).toBeTruthy();
});
