import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ProjectCards } from '@/components/presentational/project-cards';
import { ProjectsSection } from '@/components/projects-section';
import { profile } from '@/data/profile';

afterEach(cleanup);

describe('ProjectCards', () => {
  it('renders every project without mouse controls', () => {
    render(<ProjectCards projects={profile.projects} />);

    expect(screen.getAllByRole('article')).toHaveLength(profile.projects.length);
    expect(screen.queryByRole('combobox')).toBeNull();
    expect(screen.queryAllByRole('link')).toHaveLength(0);
    expect(screen.queryAllByRole('button')).toHaveLength(0);
  });

  it('mở body dự án theo expandedSlug và báo onExpand(null)', () => {
    const onExpand = vi.fn();
    const project = profile.projects[0];
    render(
      <ProjectCards
        projects={profile.projects}
        expandedSlug={project.slug}
        onExpand={onExpand}
      />,
    );
    expect(screen.getByText(project.body)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: `Xem chi tiết ${project.title}` }));
    expect(onExpand).toHaveBeenCalledWith(null);
  });

  it('báo slug khi mở một dự án chưa mở', () => {
    const onExpand = vi.fn();
    const project = profile.projects[0];
    render(<ProjectCards projects={[project]} expandedSlug={null} onExpand={onExpand} />);
    fireEvent.click(screen.getByRole('button', { name: `Xem chi tiết ${project.title}` }));
    expect(onExpand).toHaveBeenCalledWith(project.slug);
  });
});

describe('ProjectsSection', () => {
  it('giữ filter UI và render mọi dự án', () => {
    render(<ProjectsSection projects={profile.projects} />);

    expect(screen.getByText('Filter: all')).toBeTruthy();
    expect(screen.getAllByRole('article')).toHaveLength(profile.projects.length);
  });
});
