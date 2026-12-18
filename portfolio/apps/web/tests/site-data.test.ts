import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SITE, SITE_SECTIONS, SKILL_GROUPS, SKILL_INFO } from '@/data/site';

describe('dữ liệu trình bày', () => {
  it('có 8 section tiếng Việt đúng thứ tự', () => {
    expect(SITE_SECTIONS.map((s) => s.id)).toEqual([
      'about',
      'experience',
      'projects',
      'blog',
      'research',
      'education',
      'skills',
      'contact',
    ]);
    expect(SITE_SECTIONS[0].label).toBe('Giới thiệu');
  });

  it('avatar và socials trỏ nguồn thật, không email', () => {
    expect(SITE.avatar.startsWith('/images/')).toBe(true);
    expect(existsSync(join(process.cwd(), 'public', SITE.avatar))).toBe(true);
    expect(SITE.socials.map((s) => s.icon)).toEqual(['github', 'x', 'linkedin', 'facebook']);
    expect(SITE.roles.length).toBeGreaterThan(1);
  });

  it('mọi skill có nhóm đều có mô tả hover', () => {
    for (const group of SKILL_GROUPS) {
      for (const skill of group.skills) expect(SKILL_INFO[skill]).toBeTruthy();
    }
  });
});
