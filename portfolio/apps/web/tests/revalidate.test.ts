import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { revalidatePath } = vi.hoisted(() => ({ revalidatePath: vi.fn() }));

vi.mock("next/cache", () => ({ revalidatePath }));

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
  revalidatePath.mockClear();
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("POST /api/revalidate", () => {
  it("returns 401 when the secret header is wrong", async () => {
    const response = await POST(request("sai-secret"));

    expect(response.status).toBe(401);
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("returns 401 when the secret is wrong but the same length", async () => {
    const response = await POST(request("x".repeat(SECRET.length)));

    expect(response.status).toBe(401);
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("returns 401 when the secret header is missing", async () => {
    const response = await POST(request());

    expect(response.status).toBe(401);
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("returns 401 when REVALIDATE_SECRET is not configured", async () => {
    vi.stubEnv("REVALIDATE_SECRET", "");

    const response = await POST(request(SECRET));

    expect(response.status).toBe(401);
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("revalidates /blog and returns 200 when the secret matches", async () => {
    const response = await POST(request(SECRET));

    expect(response.status).toBe(200);
    expect(revalidatePath).toHaveBeenCalledWith("/blog");
  });
});
