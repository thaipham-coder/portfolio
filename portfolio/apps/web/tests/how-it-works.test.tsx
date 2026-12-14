import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import HowItWorksPage from "@/app/how-it-works/page";
import { NOTION_PUBLIC_URL, REPO_URL } from "@/lib/navigation";

afterEach(cleanup);

describe("HowItWorksPage", () => {
  it("describes the pipelines without advertising npm publishing", () => {
    render(<HowItWorksPage />);

    const text = document.body.textContent ?? "";
    expect(text).not.toContain("pnpm dlx");
    expect(text).not.toContain("publish lên npm");
    expect(text).toContain("Workspace code");
  });

  it("names the services behind the four pipelines", () => {
    render(<HowItWorksPage />);

    const text = document.body.textContent ?? "";

    for (const service of [
      "Notion",
      "Cloudflare R2",
      "GitHub Actions",
      "Vercel",
    ]) {
      expect(text).toContain(service);
    }
  });

  it("shows every destination as text without command hints", () => {
    render(<HowItWorksPage />);

    const text = document.body.textContent ?? "";
    expect(text).not.toContain("TBD");
    expect(text.split(REPO_URL).length - 1).toBeGreaterThanOrEqual(4);
    expect(text).toContain(NOTION_PUBLIC_URL);
    expect(text).not.toContain("/open github");
    expect(text).not.toContain("/open notion");
    expect(screen.queryAllByRole("link")).toHaveLength(0);
  });
});
