import { describe, expect, it } from 'vitest';
import { postBlockImage, postBlockText } from '@/lib/post-blocks';
import { PIPELINES } from '@/data/pipelines';

describe('postBlockText', () => {
  it('đọc block chuỗi và block có text', () => {
    expect(postBlockText('Xin chào')).toBe('Xin chào');
    expect(postBlockText({ text: 'Nội dung' })).toBe('Nội dung');
  });
  it('bỏ block không có text', () => {
    expect(postBlockText(null)).toBeNull();
    expect(postBlockText({ foo: 1 })).toBeNull();
  });
  it('trả caption cho block ảnh', () => {
    expect(
      postBlockText({
        type: 'image',
        src: 'https://cdn.phamhongthai.cv/blog/hello-world/x.jpg',
        alt: 'caption',
      }),
    ).toBe('caption');
  });
});

describe('postBlockImage', () => {
  it('trả src và alt cho block ảnh', () => {
    expect(
      postBlockImage({
        type: 'image',
        src: 'https://cdn.phamhongthai.cv/blog/hello-world/x.jpg',
        alt: 'caption',
      }),
    ).toEqual({
      src: 'https://cdn.phamhongthai.cv/blog/hello-world/x.jpg',
      alt: 'caption',
    });
  });
  it('bỏ block không phải ảnh', () => {
    expect(postBlockImage({ text: 'x' })).toBeNull();
    expect(postBlockImage({ type: 'image' })).toBeNull();
    expect(postBlockImage(null)).toBeNull();
  });
});

describe('PIPELINES', () => {
  it('giữ đúng 4 pipeline', () => {
    expect(PIPELINES.map((p) => p.title)).toEqual([
      '1. Workspace code', '2. Notion → blog', '3. R2 asset', '4. CI/CD → Vercel',
    ]);
  });
});
