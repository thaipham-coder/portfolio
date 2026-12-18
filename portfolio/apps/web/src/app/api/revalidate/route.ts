import { timingSafeEqual } from "node:crypto";
import { revalidatePath, revalidateTag } from "next/cache";

/**
 * On-demand revalidation for the blog. Called after each R2 sync (the sync
 * workflow or any operator) so the CDN content is picked up; the shared secret
 * proves the caller is allowed to flush the cache.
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

  revalidateTag("posts", { expire: 0 });
  revalidatePath("/");
  revalidatePath("/llms.txt");
  return Response.json({ revalidated: true });
}
