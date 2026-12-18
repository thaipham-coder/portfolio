import { cacheLife, cacheTag } from "next/cache";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({ cacheTag: vi.fn(), cacheLife: vi.fn() }));

import { getAllPosts, getPostBySlug } from "@/lib/posts";

const DEFAULT_URL = "https://cdn.phamhongthai.cv/blog/posts.json";

const fetchMock = vi.fn();
vi.stubGlobal("fetch", fetchMock);

/** The approved Hello World sample from the design spec (§11). */
const helloWorld = {
  slug: "hello-world",
  title: "Xin chào thế giới",
  status: "Published",
  tags: ["blog", "gioi-thieu", "nextjs"],
  publishedAt: "2026-12-18T00:00:00.000Z",
  excerpt:
    "Bài mở đầu của blog: cách mình viết trên Notion và phát hành lên web mà không cần deploy lại.",
  coverR2Url: "https://cdn.phamhongthai.cv/blog/hello-world/cover.jpg",
  blocks: [
    { type: "heading_2", text: "Chào mừng bạn đến với blog" },
    {
      type: "image",
      src: "https://cdn.phamhongthai.cv/blog/hello-world/hello-world-1.jpg",
      alt: "Minh hoạ: bàn làm việc với code",
    },
  ],
};

beforeEach(() => {
  fetchMock.mockReset();
  vi.mocked(cacheTag).mockClear();
  vi.mocked(cacheLife).mockClear();
  vi.unstubAllEnvs();
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("getAllPosts", () => {
  it("fetches the CDN URL by default and honors BLOG_CONTENT_URL", async () => {
    fetchMock.mockImplementation(
      async () => new Response(JSON.stringify([])),
    );

    await getAllPosts();
    expect(fetchMock).toHaveBeenCalledWith(DEFAULT_URL);

    vi.stubEnv("BLOG_CONTENT_URL", "https://cdn.example.com/posts.json");
    await getAllPosts();
    expect(fetchMock).toHaveBeenLastCalledWith(
      "https://cdn.example.com/posts.json",
    );
  });

  it("keeps Published posts newest-first and skips malformed entries", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const older = {
      ...helloWorld,
      slug: "cu-hon",
      publishedAt: "2026-01-01T00:00:00.000Z",
    };
    const newer = {
      ...helloWorld,
      slug: "moi-hon",
      publishedAt: "2026-06-01T00:00:00.000Z",
    };
    const draft = { ...helloWorld, slug: "ban-nhap", status: "Draft" };
    fetchMock.mockResolvedValue(
      new Response(
        JSON.stringify([older, { title: "" }, newer, draft]),
      ),
    );

    const posts = await getAllPosts();

    expect(posts.map((post) => post.slug)).toEqual(["moi-hon", "cu-hon"]);
    expect(warn).toHaveBeenCalled();
  });

  it("warns and returns [] for non-ok responses, including 403 from CI egress", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    fetchMock.mockResolvedValueOnce(new Response("boom", { status: 500 }));
    fetchMock.mockResolvedValueOnce(new Response("forbidden", { status: 403 }));

    await expect(getAllPosts()).resolves.toEqual([]);
    await expect(getAllPosts()).resolves.toEqual([]);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("500"));
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("403"));
  });

  it("warns and returns [] when the CDN fetch itself fails", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    fetchMock.mockRejectedValueOnce(new Error("network down"));

    await expect(getAllPosts()).resolves.toEqual([]);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("network down"));
  });

  it("throws when the CDN returns a non-array payload", async () => {
    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({})));

    await expect(getAllPosts()).rejects.toThrow(/posts\.json/);
  });

  it("returns an empty list when the CDN object is not published yet", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    fetchMock.mockResolvedValueOnce(new Response("not found", { status: 404 }));

    await expect(getAllPosts()).resolves.toEqual([]);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("404"));
  });

  it("tags the cache as posts and sets a short remote lifetime", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify([])));

    await getAllPosts();

    expect(cacheTag).toHaveBeenCalledWith("posts");
    expect(cacheLife).toHaveBeenCalledWith({
      stale: 60,
      revalidate: 60,
      expire: 3600,
    });
  });
});

describe("getPostBySlug", () => {
  it("returns undefined for an unknown slug", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify([helloWorld])));

    await expect(getPostBySlug("khong-co")).resolves.toBeUndefined();
  });

  it("returns the matching Published post", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify([helloWorld])));

    await expect(getPostBySlug("hello-world")).resolves.toEqual(helloWorld);
  });
});
