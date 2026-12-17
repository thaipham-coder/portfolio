import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { SampleEducationSection } from '@/components/sample/page/education';
import { educationGroups } from '@/data/sample/portfolio';

afterEach(cleanup);

it('hiện 2 cột, chứng chỉ, placeholder giáo dục và fan reference', () => {
  render(<SampleEducationSection />);
  expect(screen.getByText('Education')).toBeTruthy();
  expect(screen.getByText('Certificates')).toBeTruthy();
  expect(screen.getByText('Coming soon')).toBeTruthy();
  for (const item of educationGroups.find((g) => g.label === 'Certificates')!.items) {
    expect(screen.getByText(item.title)).toBeTruthy();
  }
  expect(screen.getByRole('img', { name: /Blurred previews/ })).toBeTruthy();
});
