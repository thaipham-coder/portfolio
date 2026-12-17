import { cleanup, render } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { SamplePageView } from '@/components/sample/page-view';
import { SAMPLE_SECTIONS } from '@/data/sample/sections';

afterEach(cleanup);

it('render hero, đủ 7 section và footer trong vùng cuộn riêng', () => {
  const { container } = render(<SamplePageView onSectionChange={() => {}} onAskAgent={() => {}} />);
  for (const section of SAMPLE_SECTIONS) {
    expect(container.ownerDocument.getElementById(section.id)).toBeTruthy();
  }
  expect(container.querySelector('[data-sample-progress]')).toBeTruthy();
  expect(container.querySelector('[data-sample-scroll]')).toBeTruthy();
});
