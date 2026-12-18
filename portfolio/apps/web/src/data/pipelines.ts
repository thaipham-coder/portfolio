import { REPO_URL } from '@/lib/navigation';

export interface Pipeline {
  title: string;
  diagram: string;
  description: string;
  href: string;
  linkLabel: string;
}

export const PIPELINES: Pipeline[] = [
  {
    title: '1. Workspace code',
    diagram:
      'packages/*/src → tsc build → dist/ → apps/web import trực tiếp',
    description:
      'UI, blog và scheduling được giữ trong các workspace TypeScript riêng. Web import trực tiếp từ source khi build — không cần cài từ registry — nên dễ đọc, dễ sửa và vẫn dùng chung một hệ thống component và logic.',
    href: `${REPO_URL}/tree/main/portfolio/packages`,
    linkLabel: 'Source các workspace',
  },
  {
    title: '2. Notion → blog',
    diagram:
      'Notion database → GitHub Actions sync → R2 blog/posts.json + ảnh → CDN → Next.js /',
    description:
      'Notion là nguồn chân lý cho nội dung. GitHub Actions đồng bộ bài viết và ảnh lên Cloudflare R2 (blog/posts.json + ảnh), web đọc từ CDN lúc runtime với cache ngắn, và endpoint revalidate làm mới trang sau mỗi lần đồng bộ.',
    href: `${REPO_URL}/tree/main/portfolio/packages/blog`,
    linkLabel: 'Notion sync & blog workspace',
  },
  {
    title: '3. R2 asset',
    diagram:
      'Ảnh gốc → Cloudflare R2 bucket → CDN cdn.phamhongthai.cv → next/image',
    description:
      'Hình ảnh và file tĩnh nằm trên Cloudflare R2, phục vụ qua CDN riêng; Next.js tối ưu kích thước và cache tại edge trước khi giao cho trình duyệt.',
    href: `${REPO_URL}/blob/main/portfolio/apps/web/next.config.ts`,
    linkLabel: 'Cấu hình CDN trong next.config.ts',
  },
  {
    title: '4. CI/CD → Vercel',
    diagram:
      'git push → GitHub Actions (lint + test + build) → Vercel deploy → production',
    description:
      'Mỗi push chạy lint, test và build trên GitHub Actions. Vercel nhận bản build sạch, tạo preview cho từng nhánh và deploy production khi merge.',
    href: REPO_URL,
    linkLabel: 'Repository & lịch sử CI',
  },
];
