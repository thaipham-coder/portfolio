import { describe, expect, it, vi } from "vitest";

// Seven fixed posts, newest first like the real `getAllPosts`, so the prompt's
// content block and its bound can be checked without touching real content.
vi.mock("@/lib/posts", () => {
  const post = (index: number) => ({
    slug: `bai-${index}`,
    title: `Bài viết số ${index}`,
    status: "Published",
    tags: ["blog"],
    publishedAt: `2026-12-${String(index).padStart(2, "0")}T00:00:00.000Z`,
    excerpt: "",
    coverR2Url: null,
    blocks: [],
  });
  return { getAllPosts: () => Array.from({ length: 7 }, (_, index) => post(index + 1)) };
});

import { agentTools } from "@/agent/model/tools";
import { buildSystemPrompt } from "@/agent/model/system-prompt";
import { availability } from "@/config/availability";
import { profile } from "@/data/profile";

describe("buildSystemPrompt", () => {
  const prompt = buildSystemPrompt();

  it("does not list navigable sections", () => {
    expect(prompt).not.toContain("Các section có thể điều hướng");
  });

  it("mentions every agent tool name", () => {
    for (const name of Object.keys(agentTools)) {
      expect(prompt).toContain(name);
    }
  });

  it("includes the profile name", () => {
    expect(prompt).toContain(profile.name);
  });

  it("includes the availability window", () => {
    expect(prompt).toContain(availability.timezone);
    expect(prompt).toContain(`${availability.startHour}:00`);
    expect(prompt).toContain(`${availability.endHour}:00`);
  });

  it("asks for brief Vietnamese answers", () => {
    expect(prompt).toContain("tiếng Việt");
  });

  it("asks the model to reason in Vietnamese", () => {
    expect(prompt).toContain("Suy nghĩ bằng tiếng Việt");
  });

  it("forbids booking before the review is confirmed", () => {
    expect(prompt).toContain(
      "Không gọi book/book_submit trước khi book_review được khách đồng ý",
    );
  });

  it("does not include the full bio or the quote", () => {
    expect(prompt).not.toContain(profile.bio);
    expect(prompt).not.toContain(profile.quote);
  });

  it("includes every project from profile.projects", () => {
    for (const project of profile.projects) {
      expect(prompt).toContain(project.title);
    }
  });

  it("includes the newest published posts", () => {
    expect(prompt).toContain("Bài viết số 1");
  });

  it("bounds the number of posts it includes", () => {
    expect(prompt).toContain("Bài viết số 5");
    expect(prompt).not.toContain("Bài viết số 6");
    expect(prompt).not.toContain("Bài viết số 7");
  });
});
