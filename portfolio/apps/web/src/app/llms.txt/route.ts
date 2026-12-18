import { profile } from "@/data/profile";
import { PIPELINES } from "@/data/pipelines";
import { getAllPosts } from "@/lib/posts";
import { buildLlmsTxt } from "@/lib/llms-txt";

export async function GET() {
  const posts = await getAllPosts();
  const body = buildLlmsTxt({ profile, posts, pipelines: PIPELINES });
  return new Response(body, {
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
}
