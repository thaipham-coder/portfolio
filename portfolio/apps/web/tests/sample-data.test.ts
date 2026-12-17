import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  certificatePreviews,
  experience,
  profile,
  projects,
  referenceCards,
} from '@/data/sample/portfolio';
import { SAMPLE_SECTIONS } from '@/data/sample/sections';
import { skillInfo } from '@/data/sample/skill-info';

describe('dữ liệu mẫu', () => {
  it('có đủ 7 section và 8 dự án slug duy nhất', () => {
    expect(SAMPLE_SECTIONS.map((s) => s.id)).toEqual([
      'about',
      'experience',
      'projects',
      'research',
      'education',
      'skills',
      'contact',
    ]);
    expect(projects).toHaveLength(8);
    expect(new Set(projects.map((p) => p.slug)).size).toBe(8);
  });

  it('mọi ảnh cục bộ trỏ vào /sample và tồn tại trong public', () => {
    const paths = [
      profile.avatar,
      ...experience.map((e) => e.logo),
      ...projects.map((p) => p.image),
      ...Object.values(certificatePreviews).map((c) => c.src),
      ...referenceCards.map((c) => c.src),
    ];
    for (const path of paths) {
      expect(path.startsWith('/sample/')).toBe(true);
      expect(existsSync(join(process.cwd(), 'public', path))).toBe(true);
    }
  });

  it('không mang email/phone sang nội dung tạm', () => {
    expect(Object.keys(profile.links)).not.toContain('email');
    expect(JSON.stringify(profile)).not.toMatch(/mailto:|@\w+\.\w+/);
  });

  it('skill info không mang dữ liệu dự án', () => {
    expect(Object.keys(skillInfo)).toHaveLength(22);
    for (const info of Object.values(skillInfo)) {
      expect(info).not.toHaveProperty('projects');
      expect(info).not.toHaveProperty('alsoIn');
    }
  });
});
