import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import HowItWorksPage from "@/app/how-it-works/page";

const REPO_URL = "https://github.com/thaipham-coder/portfolio";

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

  it("links every pipeline to the repository and exposes the public Notion view", () => {
    render(<HowItWorksPage />);

    expect(document.body.textContent ?? "").not.toContain("TBD");

    const links = screen.getAllByRole("link");

    expect(links.length).toBeGreaterThanOrEqual(5);

    const repoLinks = links.filter((link) =>
      (link.getAttribute("href") ?? "").startsWith(REPO_URL),
    );
    expect(repoLinks.length).toBeGreaterThanOrEqual(4);

    expect(
      screen.getByRole("link", { name: /Xem blog trên Notion/i }).getAttribute("href"),
    ).toContain("app.notion.com/p/");
  });
});
