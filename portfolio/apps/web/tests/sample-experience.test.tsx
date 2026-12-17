import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { SampleExperienceSection } from '@/components/sample/page/experience';
import { profile } from '@/data/profile';

afterEach(cleanup);

it('hiện 3 công việc thật với nhãn loại và không còn Events', () => {
  render(<SampleExperienceSection />);
  expect(screen.getByText('Công việc')).toBeTruthy();
  for (const experience of profile.experiences) {
    expect(screen.getByText(experience.company)).toBeTruthy();
  }
  expect(screen.getAllByText('Toàn thời gian')).toHaveLength(2);
  expect(screen.getByText('Từ xa')).toBeTruthy();
  expect(screen.queryByText('Events')).toBeNull();
});
