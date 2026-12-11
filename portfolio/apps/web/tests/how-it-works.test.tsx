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

  it("links every pipeline to the repository and leaves no placeholder", () => {
    render(<HowItWorksPage />);

    expect(document.body.textContent ?? "").not.toContain("TBD");

    const links = screen.getAllByRole("link");

    expect(links.length).toBeGreaterThanOrEqual(4);
    for (const link of links) {
      expect(link.getAttribute("href")).toMatch(
        new RegExp(`^${REPO_URL.replaceAll(".", "\\.")}`),
      );
    }
  });
});
