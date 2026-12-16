import { describe, expect, it } from 'vitest';
import { buildLlmsTxt } from '@/lib/llms-txt';
import { profile } from '@/data/profile';
import { PIPELINES } from '@/data/pipelines';
import { getAllPosts } from '@/lib/posts';

const text = buildLlmsTxt({ profile, posts: getAllPosts(), pipelines: PIPELINES });

describe('buildLlmsTxt', () => {
  it('có tiêu đề và đủ 6 section', () => {
    expect(text.startsWith(`# ${profile.name}`)).toBe(true);
    for (const heading of ['## Về tôi', '## Kinh nghiệm', '## Dự án', '## Blog', '## Đặt lịch', '## Cách hoạt động']) {
      expect(text).toContain(heading);
    }
  });
  it('chứa mọi bài Published kể cả nội dung block', () => {
    for (const post of getAllPosts()) {
      expect(text).toContain(post.title);
      if (post.excerpt) expect(text).toContain(post.excerpt);
      for (const block of post.blocks) {
        const value = typeof block === 'string' ? block : (block as { text?: string }).text;
        if (value) expect(text).toContain(value);
      }
    }
  });
  it('không còn nhắc tool MCP navigate_section', () => {
    expect(text).not.toContain('navigate_section');
  });
  it('không lộ email/phone hay lệnh dlx', () => {
    expect(text).not.toMatch(/[\w.+-]+@[\w-]+\.[\w.]+/);
    expect(text).not.toContain('pnpm dlx');
  });
});
