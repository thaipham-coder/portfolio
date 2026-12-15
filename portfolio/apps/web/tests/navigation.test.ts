import { describe, expect, it } from 'vitest';
import {
  externalUrl,
  isExternalName,
  NOTION_PUBLIC_URL,
  REPO_URL,
  resolveSection,
} from '@/lib/navigation';

describe('resolveSection', () => {
  it.each([
    ['home', 'about'], ['trang-chu', 'about'], ['about', 'about'], ['ve-toi', 'about'],
    ['experience', 'experience'], ['kinh-nghiem', 'experience'],
    ['projects', 'projects'], ['du-an', 'projects'],
    ['blog', 'blog'], ['bai-viet', 'blog'],
    ['book', 'book'], ['dat-lich', 'book'],
    ['how-it-works', 'how-it-works'], ['huong-dan', 'how-it-works'],
  ])('%s -> %s', (alias, id) => expect(resolveSection(alias)).toBe(id));

  it('trả null cho tên không biết', () => {
    expect(resolveSection('unknown')).toBeNull();
    expect(resolveSection('constructor')).toBeNull();
  });
});

describe('externalUrl', () => {
  it('resolves known names', () => {
    expect(externalUrl('github')).toBe(REPO_URL);
    expect(externalUrl('notion')).toBe(NOTION_PUBLIC_URL);
  });

  it('returns null for unknown names', () => {
    expect(externalUrl('evil')).toBeNull();
  });
});

describe('isExternalName', () => {
  it.each(['github', 'notion', 'meeting'])('accepts %s', (name) => {
    expect(isExternalName(name)).toBe(true);
  });

  it.each(['constructor', '__proto__', 'evil'])('rejects %s', (name) => {
    expect(isExternalName(name)).toBe(false);
  });
});
