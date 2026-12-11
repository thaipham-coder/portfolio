import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("node:fs", async (importOriginal) => {
  const actual = await importOriginal<typeof import("node:fs")>();
  return { ...actual, readdirSync: vi.fn(), readFileSync: vi.fn() };
});

import { getAllPosts, getPostBySlug } from "@/lib/posts";

const CONTENT_DIR = path.resolve(process.cwd(), "../../content/blog");

const published = {
  slug: "hello-world",
  title: "Xin chào thế giới",
  status: "Published",
  tags: ["blog"],
  publishedAt: "2026-12-11T00:00:00.000Z",
  excerpt: "Bài viết đầu tiên",
  coverR2Url: null,
  blocks: [],
};

const draft = {
  ...published,
  slug: "ban-nhap",
  title: "Bản nháp",
  status: "Draft",
};

beforeEach(() => {
  vi.mocked(readdirSync).mockReset();
  vi.mocked(readFileSync).mockReset();
});

describe("getAllPosts", () => {
  it("reads the content directory relative to the web app (cwd = apps/web)", () => {
    vi.mocked(readdirSync).mockReturnValue([]);

    getAllPosts();

    expect(readdirSync).toHaveBeenCalledWith(CONTENT_DIR);
    expect(CONTENT_DIR).toBe(
      path.join(process.cwd(), "..", "..", "content", "blog"),
    );
  });

  it("skips non-json files and keeps only Published posts", () => {
    vi.mocked(readdirSync).mockReturnValue([
      "hello-world.json",
      "ban-nhap.json",
      "notes.txt",
    ] as never);
    vi.mocked(readFileSync).mockImplementation((file) => {
      const name = path.basename(String(file));
      return name === "hello-world.json"
        ? JSON.stringify(published)
        : JSON.stringify(draft);
    });

    expect(getAllPosts()).toEqual([published]);
  });

  it("returns the newest post first", () => {
    const older = {
      ...published,
      slug: "cu-hon",
      publishedAt: "2026-01-01T00:00:00.000Z",
    };
    const newer = {
      ...published,
      slug: "moi-hon",
      publishedAt: "2026-06-01T00:00:00.000Z",
    };
    vi.mocked(readdirSync).mockReturnValue([
      "cu-hon.json",
      "moi-hon.json",
    ] as never);
    vi.mocked(readFileSync).mockImplementation((file) =>
      JSON.stringify(
        path.basename(String(file)) === "cu-hon.json" ? older : newer,
      ),
    );

    expect(getAllPosts().map((post) => post.slug)).toEqual([
      "moi-hon",
      "cu-hon",
    ]);
  });

  it("returns an empty list when there are no json files", () => {
    vi.mocked(readdirSync).mockReturnValue(["README.md"] as never);

    expect(getAllPosts()).toEqual([]);
    expect(readFileSync).not.toHaveBeenCalled();
  });
});

describe("getPostBySlug", () => {
  it("returns undefined for an unknown slug", () => {
    vi.mocked(readdirSync).mockReturnValue(["hello-world.json"] as never);
    vi.mocked(readFileSync).mockReturnValue(JSON.stringify(published));

    expect(getPostBySlug("khong-co")).toBeUndefined();
  });

  it("returns the matching Published post", () => {
    vi.mocked(readdirSync).mockReturnValue(["hello-world.json"] as never);
    vi.mocked(readFileSync).mockReturnValue(JSON.stringify(published));

    expect(getPostBySlug("hello-world")).toEqual(published);
  });
});
