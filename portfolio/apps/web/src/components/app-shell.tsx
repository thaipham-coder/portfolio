import type { Post } from '@thaipham-coder/blog';
import type { Profile } from '@/data/profile';
import { SampleAppShell } from './sample/app-shell';

export interface AppShellProps {
  profile: Profile;
  posts: Post[];
}

/** The site's one interface: sample layout, real content, the app's own agent. */
export function AppShell({ profile, posts }: AppShellProps) {
  return <SampleAppShell profile={profile} posts={posts} />;
}
