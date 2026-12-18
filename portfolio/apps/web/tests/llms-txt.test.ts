import { describe, expect, it } from 'vitest';
import type { Post } from '@thaipham-coder/blog';
import { buildLlmsTxt } from '@/lib/llms-txt';
import { profile } from '@/data/profile';
import { PIPELINES } from '@/data/pipelines';

// Spec §11: the Hello World post as it appears in blog/posts.json after sync.
const samplePosts: Post[] = [
  {
    slug: 'hello-world',
    title: 'Xin chào thế giới',
    status: 'Published',
    tags: ['blog', 'gioi-thieu', 'nextjs'],
    publishedAt: '2026-12-18T00:00:00.000Z',
    excerpt:
      'Bài mở đầu của blog: cách mình viết trên Notion và phát hành lên web mà không cần deploy lại.',
    coverR2Url: 'https://cdn.phamhongthai.cv/blog/hello-world/cover.jpg',
    blocks: [
      { type: 'heading_2', text: 'Chào mừng bạn đến với blog' },
      {
        type: 'paragraph',
        text: 'Đây là bài đầu tiên. Mình viết trực tiếp trên Notion; hệ thống sẽ đồng bộ nội dung và ảnh xuống website trong vài phút.',
      },
      {
        type: 'quote',
        text: 'Không sửa code, không tạo PR, không deploy lại — đó là tiêu chí của luồng blog mới.',
      },
      {
        type: 'image',
        src: 'https://cdn.phamhongthai.cv/blog/hello-world/hello-world-1.jpg',
        alt: 'Minh hoạ: bàn làm việc với code',
      },
      { type: 'heading_2', text: 'Bài đi qua những bước nào?' },
      { type: 'bulleted_list_item', text: 'Notion → fetchPublishedPosts() (kể cả blocks).' },
      { type: 'bulleted_list_item', text: 'Orchestrator mirror ảnh lên R2, ghi blog/posts.json.' },
      {
        type: 'bulleted_list_item',
        text: 'Web fetch CDN, cache bằng use cache: remote; revalidateTag làm mới sau mỗi sync.',
      },
      { type: 'paragraph', text: 'Bạn đọc đến đây là luồng đã chạy xong. Hẹn gặp ở bài sau.' },
    ],
  },
];

const text = buildLlmsTxt({ profile, posts: samplePosts, pipelines: PIPELINES });

describe('buildLlmsTxt', () => {
  it('có tiêu đề và đủ 6 section', () => {
    expect(text.startsWith(`# ${profile.name}`)).toBe(true);
    for (const heading of ['## Về tôi', '## Kinh nghiệm', '## Dự án', '## Blog', '## Đặt lịch', '## Cách hoạt động']) {
      expect(text).toContain(heading);
    }
  });
  it('chứa mọi bài Published kể cả nội dung block', () => {
    for (const post of samplePosts) {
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
