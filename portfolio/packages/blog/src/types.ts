export type PostStatus = 'Idea' | 'Draft' | 'Published';

export interface Post {
  slug: string;
  title: string;
  status: PostStatus;
  tags: string[];
  publishedAt: string | null;
  excerpt: string;
  coverR2Url: string | null;
  blocks: unknown[];
}
