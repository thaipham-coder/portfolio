import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { SampleResearchSection } from '@/components/sample/page/research';
import { SampleSkillsSection } from '@/components/sample/page/skills';
import { publications, skills } from '@/data/sample/portfolio';

afterEach(cleanup);

it('research hiện tiêu đề và trạng thái của từng publication', () => {
  render(<SampleResearchSection />);
  for (const p of publications) {
    expect(screen.getByText(p.title)).toBeTruthy();
    expect(screen.getByText(p.status)).toBeTruthy();
  }
});

it('skills hiện nhóm và từng skill', () => {
  render(<SampleSkillsSection />);
  for (const [group, list] of Object.entries(skills)) {
    expect(screen.getByText(group)).toBeTruthy();
    for (const s of list) expect(screen.getAllByText(s).length).toBeGreaterThan(0);
  }
});

it('mỗi skill là một hover card, không có "Used in my projects"', () => {
  render(<SampleSkillsSection />);
  expect(document.querySelectorAll('[data-slot="hover-card-trigger"]')).toHaveLength(
    Object.values(skills).flat().length,
  );
  expect(screen.queryByText(/Used in my projects/i)).toBeNull();
});
