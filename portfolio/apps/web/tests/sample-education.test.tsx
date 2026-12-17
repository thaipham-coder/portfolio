import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { SampleEducationSection } from '@/components/sample/page/education';
import { profile } from '@/data/profile';

afterEach(cleanup);

it('hiện học vấn thật, placeholder chứng chỉ và không còn fan reference', () => {
  render(<SampleEducationSection />);
  expect(screen.getByText('Học vấn')).toBeTruthy();
  expect(screen.getByText('Chứng chỉ')).toBeTruthy();
  expect(screen.getByText(profile.education)).toBeTruthy();
  expect(screen.getByText('Coming soon')).toBeTruthy();
  expect(screen.queryByRole('img', { name: /Blurred previews/ })).toBeNull();
});
