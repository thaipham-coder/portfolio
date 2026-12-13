import { describe, expect, it } from 'vitest';
import {
  externalUrl,
  isExternalName,
  isRouteHref,
  NOTION_PUBLIC_URL,
  REPO_URL,
  resolveDestination,
} from '@/lib/navigation';

describe('resolveDestination', () => {
  it('maps aliases to hrefs', () => {
    expect(resolveDestination('blog')).toBe('/blog');
    expect(resolveDestination('kinh-nghiem')).toBe('/experience');
  });

  it('returns null for unknown aliases', () => {
    expect(resolveDestination('unknown')).toBeNull();
  });
});

describe('isRouteHref', () => {
  it.each(['/', '/blog', '/blog/hello-world', '/projects/my-app'])('accepts %s', (href) => {
    expect(isRouteHref(href)).toBe(true);
  });

  it.each([
    '//evil.com',
    'https://evil.com',
    'javascript:alert(1)',
    '/blog/../x',
    '/blog/',
    '/nope',
  ])('rejects %s', (href) => {
    expect(isRouteHref(href)).toBe(false);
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
