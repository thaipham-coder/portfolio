import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { SampleResearchSection } from '@/components/sample/page/research';
import { SampleSkillsSection } from '@/components/sample/page/skills';
import { SKILL_GROUPS } from '@/data/site';

afterEach(cleanup);

it('research giữ chỗ Coming soon', () => {
  render(<SampleResearchSection />);
  expect(screen.getByText('Nghiên cứu')).toBeTruthy();
  expect(screen.getByText('Coming soon')).toBeTruthy();
});

it('skills hiện nhóm thật và mỗi skill là một hover card', () => {
  render(<SampleSkillsSection />);
  for (const group of SKILL_GROUPS) {
    expect(screen.getByText(group.group)).toBeTruthy();
    for (const skill of group.skills) expect(screen.getAllByText(skill).length).toBeGreaterThan(0);
  }
  expect(document.querySelectorAll('[data-slot="hover-card-trigger"]')).toHaveLength(
    SKILL_GROUPS.reduce((sum, group) => sum + group.skills.length, 0),
  );
  expect(screen.queryByText(/Used in my projects/i)).toBeNull();
});
