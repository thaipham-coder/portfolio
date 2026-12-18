import { describe, expect, it } from 'vitest';
import { BLOB_ASSETS_BASE } from '@/data/assets';
import { CERTIFICATIONS, SITE, SITE_SECTIONS, SKILL_GROUPS, SKILL_INFO } from '@/data/site';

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

  it('avatar, QR và chứng chỉ trỏ Blob store bất biến', () => {
    expect(BLOB_ASSETS_BASE).toMatch(
      /^https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\/images\/v1$/,
    );
    expect(SITE.avatar).toBe(`${BLOB_ASSETS_BASE}/avatar.png`);
    expect(SITE.zaloQr.src).toBe(`${BLOB_ASSETS_BASE}/zalo-qr.jpg`);
    expect(typeof SITE.zaloQr.width).toBe('number');
    for (const cert of CERTIFICATIONS) {
      expect(cert.pdf.startsWith(`${BLOB_ASSETS_BASE}/certificates/`)).toBe(true);
      expect(cert.preview.startsWith(`${BLOB_ASSETS_BASE}/certificates/previews/`)).toBe(true);
    }
    expect(SITE.socials.map((s) => s.icon)).toEqual(['github', 'x', 'linkedin', 'facebook']);
    expect(SITE.roles.length).toBeGreaterThan(1);
  });

  it('mọi skill có nhóm đều có mô tả hover', () => {
    for (const group of SKILL_GROUPS) {
      for (const skill of group.skills) expect(SKILL_INFO[skill]).toBeTruthy();
    }
  });
});
