import { cleanup, render, screen } from '@testing-library/react';
import { createAgent } from '@ui-sdk/react/agent';
import { afterEach, describe, expect, it } from 'vitest';
import { ProjectsSection } from '@/components/projects-section';
import { profile } from '@/data/profile';

afterEach(cleanup);

describe('ProjectsSection', () => {
  it('renders every project without mouse controls', () => {
    render(<ProjectsSection projects={profile.projects} />);

    expect(screen.getAllByRole('article')).toHaveLength(profile.projects.length);
    expect(screen.queryByRole('combobox')).toBeNull();
    expect(screen.queryAllByRole('link')).toHaveLength(0);
  });

  it('lọc dự án qua agent bridge', async () => {
    const agent = createAgent();
    render(<ProjectsSection projects={profile.projects} />);

    const result = await agent.act({
      steps: [{ ref: 'Lọc dự án', action: 'setValue', args: ['SEO'] }],
    });

    expect(result.error).toBeUndefined();
    expect(result.ok).toBe(true);
    const seoProjects = profile.projects.filter((project) => project.tags.includes('SEO'));
    expect(screen.getAllByRole('article')).toHaveLength(seoProjects.length);
    expect(screen.getByText('Filter: SEO')).toBeTruthy();
  });
});
