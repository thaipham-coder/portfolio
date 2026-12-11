import { timingSafeEqual } from "node:crypto";
import { revalidatePath } from "next/cache";

/**
 * On-demand revalidation for the blog. The GitHub sync workflow (or any
 * operator) calls this after new posts are deployed; the shared secret proves
 * the caller is allowed to flush the cache.
 */
export async function POST(request: Request) {
  const secret = process.env.REVALIDATE_SECRET ?? "";
  const provided = request.headers.get("x-revalidate-secret") ?? "";

  const secretBuffer = Buffer.from(secret);
  const providedBuffer = Buffer.from(provided);

  const authorized =
    secretBuffer.length > 0 &&
    providedBuffer.length === secretBuffer.length &&
    timingSafeEqual(providedBuffer, secretBuffer);

  if (!authorized) {
    return Response.json({ revalidated: false }, { status: 401 });
  }

  revalidatePath("/blog");
  return Response.json({ revalidated: true });
}
