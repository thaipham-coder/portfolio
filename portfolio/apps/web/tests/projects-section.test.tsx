import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ProjectsSection } from '@/components/projects-section';
import { profile } from '@/data/profile';

/**
 * Base UI Select không phải <select> native: trigger là button (role combobox),
 * option là div role="option" và chỉ commit khi có pointerdown + click như chuột thật.
 */
function selectTag(name: string) {
  fireEvent.click(screen.getByLabelText('Lọc dự án'));
  const option = screen.getByRole('option', { name });
  fireEvent.pointerDown(option);
  fireEvent.click(option);
}

describe('ProjectsSection', () => {
  it('lọc dự án theo tag', () => {
    render(<ProjectsSection projects={profile.projects} />);
    expect(screen.getAllByRole('article')).toHaveLength(profile.projects.length);
    expect(screen.getByLabelText('Lọc dự án').textContent).toContain('Tất cả');

    selectTag('SEO');

    const seoProjects = profile.projects.filter((project) => project.tags.includes('SEO'));
    expect(seoProjects.length).toBeGreaterThan(0);
    expect(seoProjects.length).toBeLessThan(profile.projects.length);
    expect(screen.getAllByRole('article')).toHaveLength(seoProjects.length);
    expect(screen.getByLabelText('Lọc dự án').textContent).toContain('SEO');
    for (const card of screen.getAllByRole('article')) {
      expect(card.textContent).toContain('SEO');
    }
    const nonSeoProject = profile.projects.find((project) => !project.tags.includes('SEO'));
    if (nonSeoProject) {
      expect(screen.queryByText(nonSeoProject.title)).toBeNull();
    }

    selectTag('Tất cả');
    expect(screen.getAllByRole('article')).toHaveLength(profile.projects.length);
  });
});
