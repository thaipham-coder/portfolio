import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createAgent } from '@ui-sdk/react/agent';
import { afterEach, describe, expect, it, vi } from 'vitest';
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

  it('vẫn hiện dự án đang mở khi bộ lọc ẩn nó', async () => {
    const agent = createAgent();
    const project = profile.projects[0];
    expect(project.tags).not.toContain('SEO');
    render(
      <ProjectsSection
        projects={profile.projects}
        expandedSlug={project.slug}
        onExpand={vi.fn()}
      />,
    );

    const result = await agent.act({
      steps: [{ ref: 'Lọc dự án', action: 'setValue', args: ['SEO'] }],
    });

    expect(result.ok).toBe(true);
    expect(screen.getByText('Filter: SEO')).toBeTruthy();
    expect(screen.getByText(project.body)).toBeTruthy();
  });

  it('mở body dự án theo expandedSlug và báo onExpand(null)', () => {
    const onExpand = vi.fn();
    const project = profile.projects[0];
    render(
      <ProjectsSection
        projects={profile.projects}
        expandedSlug={project.slug}
        onExpand={onExpand}
      />,
    );
    expect(screen.getByText(project.body)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: `Xem chi tiết ${project.title}` }));
    expect(onExpand).toHaveBeenCalledWith(null);
  });
});
