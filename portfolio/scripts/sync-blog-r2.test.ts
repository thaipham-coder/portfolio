import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { Post } from '../packages/blog/src/types.ts';

import { mirrorPostImages, syncBlogToR2 } from './sync-blog-r2.ts';

const CDN = 'https://cdn.phamhongthai.cv';

const sample: Post = {
  slug: 'hello-world',
  title: 'Xin chào thế giới',
  status: 'Published',
  tags: ['blog'],
  publishedAt: '2026-12-18T00:00:00.000Z',
  excerpt: 'Bài mở đầu',
  coverR2Url: 'https://images.unsplash.com/photo-1',
  blocks: [{ type: 'image', src: 'https://images.unsplash.com/photo-1', alt: 'Minh hoạ' }],
};

test('mirrorPostImages rewrites cover and inline src to CDN URLs', async () => {
  const uploaded: string[] = [];
  const out = await mirrorPostImages([sample], async (_url, slug, filename) => {
    uploaded.push(`${slug}/${filename}`);
    return `${CDN}/blog/${slug}/${filename}`;
  });

  assert.deepEqual(uploaded, ['hello-world/cover.jpg', 'hello-world/hello-world-1.jpg']);
  assert.equal(out[0].coverR2Url, `${CDN}/blog/hello-world/cover.jpg`);
  assert.deepEqual(out[0].blocks[0], {
    type: 'image',
    src: `${CDN}/blog/hello-world/hello-world-1.jpg`,
    alt: 'Minh hoạ',
  });
  assert.equal(sample.coverR2Url, 'https://images.unsplash.com/photo-1');
});

test('a failed cover download still publishes the post', async () => {
  const warn: string[] = [];
  const out = await mirrorPostImages(
    [sample],
    async () => {
      throw new Error('download failed');
    },
    (message) => warn.push(message),
  );

  assert.equal(out[0].coverR2Url, null);
  assert.deepEqual(out[0].blocks[0], { type: 'paragraph', text: 'Minh hoạ' });
  assert.ok(warn.length > 0);
});

test('mirrorPostImages keeps a known image extension from the source URL', async () => {
  const uploaded: string[] = [];
  const post: Post = { ...sample, coverR2Url: 'https://example.com/photo.WEBP', blocks: [] };

  await mirrorPostImages([post], async (_url, slug, filename) => {
    uploaded.push(`${slug}/${filename}`);
    return `${CDN}/blog/${slug}/${filename}`;
  });

  assert.deepEqual(uploaded, ['hello-world/cover.webp']);
});

test('mirrorPostImages leaves URLs that already point at the CDN untouched', async () => {
  const uploaded: string[] = [];
  const post: Post = {
    ...sample,
    coverR2Url: `${CDN}/blog/hello-world/cover.jpg`,
    blocks: [{ type: 'image', src: `${CDN}/blog/hello-world/hello-world-1.jpg`, alt: 'Minh hoạ' }],
  };

  const out = await mirrorPostImages([post], async (_url, slug, filename) => {
    uploaded.push(`${slug}/${filename}`);
    return `${CDN}/blog/${slug}/${filename}`;
  });

  assert.deepEqual(uploaded, []);
  assert.deepEqual(out[0], post);
});

test('syncBlogToR2 mirrors images and publishes blog/posts.json', async () => {
  const fetched: boolean[] = [];
  const uploads: Array<{ key: string; body: string; contentType: string; cacheControl: string }> =
    [];

  const out = await syncBlogToR2(
    {
      fetchPosts: async (includeBlocks) => {
        fetched.push(includeBlocks);
        return [sample];
      },
      uploadImage: async (_url, slug, filename) => `${CDN}/blog/${slug}/${filename}`,
      uploadIndex: async (key, body, contentType, cacheControl) => {
        uploads.push({ key, body, contentType, cacheControl });
      },
    },
    { token: 'secret', databaseId: 'database' },
  );

  assert.deepEqual(fetched, [true]);
  assert.equal(uploads.length, 1);
  assert.equal(uploads[0].key, 'blog/posts.json');
  assert.equal(uploads[0].contentType, 'application/json');
  assert.equal(uploads[0].cacheControl, 'no-cache');

  const body = JSON.parse(uploads[0].body) as Post[];
  assert.equal(body[0].coverR2Url, `${CDN}/blog/hello-world/cover.jpg`);
  assert.deepEqual(out, body);
});
