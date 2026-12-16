import { describe, expect, it } from "vitest";
import { parseConsoleCommand } from "@/agent/console-parser";
import { agentTools, matchingProjects, toConsoleCommand } from "@/agent/model/tools";

describe("toConsoleCommand", () => {
  it("returns an error command for the removed go tool", () => {
    expect(toConsoleCommand("go", {})).toMatchObject({ kind: "error" });
  });

  it("maps theme to the theme step", () => {
    expect(toConsoleCommand("theme", { value: "dark" })).toEqual(
      parseConsoleCommand("/act theme dark"),
    );
  });

  it("maps book_submit to the submit step", () => {
    expect(toConsoleCommand("book_submit", {})).toEqual(
      parseConsoleCommand("/act book submit"),
    );
  });

  it("maps book_review to the bookReview command with its fields", () => {
    expect(
      toConsoleCommand("book_review", {
        date: "2026-12-20",
        time: "09:30",
        name: "Nguyễn An",
        email: "an@example.com",
        notes: "Gọi trước khi tới",
      }),
    ).toEqual({
      kind: "bookReview",
      fields: {
        date: "2026-12-20",
        time: "09:30",
        name: "Nguyễn An",
        email: "an@example.com",
        notes: "Gọi trước khi tới",
      },
    });
  });

  it("bỏ notes khỏi book_review khi không có ghi chú", () => {
    expect(
      toConsoleCommand("book_review", {
        date: "2026-12-20",
        time: "09:30",
        name: "Nguyễn An",
        email: "an@example.com",
      }),
    ).toEqual({
      kind: "bookReview",
      fields: {
        date: "2026-12-20",
        time: "09:30",
        name: "Nguyễn An",
        email: "an@example.com",
      },
    });
  });

  it("returns an error command for an unknown tool", () => {
    expect(toConsoleCommand("unknown", {})).toMatchObject({ kind: "error" });
  });
});

describe("agentTools", () => {
  it("defines every console tool without a server-side execute", () => {
    expect(Object.keys(agentTools).sort()).toEqual([
      "book",
      "book_review",
      "book_submit",
      "filter",
      "query",
      "snapshot",
      "theme",
    ]);

    expect(
      Object.values(agentTools).every(
        (tool) => (tool as { execute?: unknown }).execute === undefined,
      ),
    ).toBe(true);
  });

  it("mô tả filter là công cụ tìm câu trả lời, không phải điều hướng", () => {
    expect(agentTools.filter.description).toContain("câu trả lời");
    expect(agentTools.filter.description).toContain("điều hướng");
  });
});

describe("matchingProjects", () => {
  // A fixed catalog shaped like `profile.projects`, so the test never depends
  // on the live profile content.
  const projects = [
    {
      slug: "llm-hinh-anh",
      title: "LLM Hình ảnh",
      description: "Mô tả LLM",
      tags: ["AI", "LLM", "BI"],
      body: "Thân bài LLM",
    },
    {
      slug: "frontend-performance-seo",
      title: "Front-end Performance & SEO",
      description: "Mô tả SEO",
      tags: ["Front-end", "SEO"],
      body: "Thân bài SEO",
    },
  ];

  it("chỉ giữ dự án khớp tag, gọn còn title, tags và slug", () => {
    expect(matchingProjects({ tag: "AI" }, projects)).toEqual([
      { title: "LLM Hình ảnh", tags: ["AI", "LLM", "BI"], slug: "llm-hinh-anh" },
    ]);
  });

  it("trả mảng rỗng khi không có dự án nào khớp", () => {
    expect(matchingProjects({ tag: "không-có" }, projects)).toEqual([]);
  });

  it("tag 'all' khớp mọi dự án như bộ lọc của trang", () => {
    expect(matchingProjects({ tag: "all" }, projects)).toEqual([
      { title: "LLM Hình ảnh", tags: ["AI", "LLM", "BI"], slug: "llm-hinh-anh" },
      {
        title: "Front-end Performance & SEO",
        tags: ["Front-end", "SEO"],
        slug: "frontend-performance-seo",
      },
    ]);
  });
});
