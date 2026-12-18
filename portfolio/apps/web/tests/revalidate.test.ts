import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { revalidateTag, revalidatePath } = vi.hoisted(() => ({
  revalidateTag: vi.fn(),
  revalidatePath: vi.fn(),
}));

vi.mock("next/cache", () => ({ revalidateTag, revalidatePath }));

import { POST } from "@/app/api/revalidate/route";

const SECRET = "test-revalidate-secret";

function request(secret?: string) {
  return new Request("http://localhost/api/revalidate", {
    method: "POST",
    headers:
      secret === undefined ? undefined : { "x-revalidate-secret": secret },
  });
}

beforeEach(() => {
  vi.stubEnv("REVALIDATE_SECRET", SECRET);
  revalidateTag.mockClear();
  revalidatePath.mockClear();
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("POST /api/revalidate", () => {
  it("returns 401 when the secret header is wrong", async () => {
    const response = await POST(request("sai-secret"));

    expect(response.status).toBe(401);
    expect(revalidateTag).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("returns 401 when the secret is wrong but the same length", async () => {
    const response = await POST(request("x".repeat(SECRET.length)));

    expect(response.status).toBe(401);
    expect(revalidateTag).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("returns 401 when the secret header is missing", async () => {
    const response = await POST(request());

    expect(response.status).toBe(401);
    expect(revalidateTag).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("returns 401 when REVALIDATE_SECRET is not configured", async () => {
    vi.stubEnv("REVALIDATE_SECRET", "");

    const response = await POST(request(SECRET));

    expect(response.status).toBe(401);
    expect(revalidateTag).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("invalidates the posts tag and both ISR paths when the secret matches", async () => {
    const response = await POST(request(SECRET));

    expect(response.status).toBe(200);
    expect(revalidateTag).toHaveBeenCalledWith("posts", { expire: 0 });
    expect(revalidatePath).toHaveBeenCalledWith("/");
    expect(revalidatePath).toHaveBeenCalledWith("/llms.txt");
  });
});
