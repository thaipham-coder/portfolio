import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { SampleEducationSection } from '@/components/sample/page/education';
import { profile } from '@/data/profile';
import { CERTIFICATIONS } from '@/data/site';

afterEach(cleanup);

it('hiện học vấn thật và toàn bộ chứng chỉ, không còn placeholder', () => {
  render(<SampleEducationSection />);
  expect(screen.getByText('Học vấn')).toBeTruthy();
  expect(screen.getByText('Chứng chỉ')).toBeTruthy();
  expect(screen.getByText(profile.education)).toBeTruthy();
  expect(screen.queryByText('Coming soon')).toBeNull();
  expect(CERTIFICATIONS).toHaveLength(16);
  for (const cert of CERTIFICATIONS) {
    const link = screen.getByText(cert.title).closest('a');
    expect(link?.getAttribute('href')).toBe(cert.href);
  }
});

it('mỗi chứng chỉ có link mở bản PDF gốc', () => {
  render(<SampleEducationSection />);
  for (const cert of CERTIFICATIONS) {
    const link = screen.getByRole('link', { name: `Mở PDF: ${cert.title}` });
    expect(link.getAttribute('href')).toBe(cert.pdf);
  }
});

it('hiện ngày cấp theo định dạng tiếng Việt', () => {
  render(<SampleEducationSection />);
  expect(screen.getAllByText(/18 tháng 2, 2024/).length).toBeGreaterThan(0);
  expect(screen.getAllByText(/01 tháng 2, 2024/).length).toBeGreaterThan(0);
});
