import { profile } from "../data/profile";
import { getAllPosts } from "@/lib/posts";
import { AppShell } from "../components/app-shell";

export default async function Home() {
  return <AppShell profile={profile} posts={await getAllPosts()} />;
}
