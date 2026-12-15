import { profile } from "@/data/profile";
import { PIPELINES } from "@/data/pipelines";
import { getAllPosts } from "@/lib/posts";
import { buildLlmsTxt } from "@/lib/llms-txt";

export function GET() {
  const body = buildLlmsTxt({ profile, posts: getAllPosts(), pipelines: PIPELINES });
  return new Response(body, {
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
}
