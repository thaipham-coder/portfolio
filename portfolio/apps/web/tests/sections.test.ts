import { describe, expect, it } from 'vitest';
import { SECTIONS, isSectionId, makeDetailKey, parseDetailKey } from '@/lib/sections';

describe('SECTIONS', () => {
  it('có đúng 6 section theo thứ tự cố định', () => {
    expect(SECTIONS.map((s) => s.id)).toEqual([
      'about', 'experience', 'projects', 'blog', 'book', 'how-it-works',
    ]);
  });
  it('xác thực id, chấp nhận alias không phải id', () => {
    expect(isSectionId('blog')).toBe(true);
    expect(isSectionId('unknown')).toBe(false);
    expect(isSectionId('constructor')).toBe(false);
  });
});

describe('detail key', () => {
  it('tạo và parse slug hợp lệ', () => {
    expect(makeDetailKey('post', 'hello-world')).toBe('post:hello-world');
    expect(parseDetailKey('project:llm-hinh-anh')).toBe('project:llm-hinh-anh');
  });
  it('từ chối slug/path độc hại', () => {
    expect(makeDetailKey('post', '../etc')).toBeNull();
    expect(parseDetailKey('post:../etc')).toBeNull();
    expect(parseDetailKey('evil:x')).toBeNull();
    expect(parseDetailKey(undefined)).toBeNull();
  });
});
