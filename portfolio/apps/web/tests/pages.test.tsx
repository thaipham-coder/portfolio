import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import HomePage from "@/app/page";
import ExperiencePage from "@/app/experience/page";
import ProjectPage, { generateStaticParams } from "@/app/projects/[slug]/page";
import { SkillDemo } from "@/components/SkillDemo";
import { profile } from "@/data/profile";

const REPO_URL = "https://github.com/thaipham-coder/portfolio";

afterEach(cleanup);

describe("SkillDemo", () => {
  it("renders the UI demo command and the source link", () => {
    const sourceHref = `${REPO_URL}/tree/main/portfolio/packages/ui`;

    render(
      <SkillDemo
        command="pnpm dlx @hongthaidotdev/ui demo"
        label="UI kit"
        sourceHref={sourceHref}
      />,
    );

    expect(screen.getByText("pnpm dlx @hongthaidotdev/ui demo")).toBeTruthy();
    expect(
      screen.getByRole("link", { name: /source/i }).getAttribute("href"),
    ).toBe(sourceHref);
  });
});

describe("HomePage", () => {
  it("renders the hero from profile", () => {
    render(<HomePage />);

    expect(
      screen.getByRole("heading", { level: 1, name: profile.name }),
    ).toBeTruthy();
    expect(screen.getByText(profile.bio)).toBeTruthy();
  });

  it("renders every project", () => {
    render(<HomePage />);

    for (const project of profile.projects) {
      expect(screen.getByText(project.title)).toBeTruthy();
    }
  });

  it("renders the three runnable demo commands", () => {
    render(<HomePage />);

    expect(screen.getByText("pnpm dlx @hongthaidotdev/ui demo")).toBeTruthy();
    expect(screen.getByText("pnpm dlx @hongthaidotdev/blog init")).toBeTruthy();
    expect(
      screen.getByText("pnpm dlx @hongthaidotdev/scheduling demo"),
    ).toBeTruthy();
  });
});

describe("ExperiencePage", () => {
  it("renders every experience", () => {
    render(<ExperiencePage />);

    for (const experience of profile.experiences) {
      expect(screen.getByText(experience.company)).toBeTruthy();
      expect(screen.getAllByText(experience.role).length).toBeGreaterThan(0);
    }
  });
});

describe("ProjectPage", () => {
  it("returns 404 for an unknown slug", async () => {
    await expect(
      ProjectPage({ params: Promise.resolve({ slug: "khong-ton-tai" }) }),
    ).rejects.toThrow("NEXT_HTTP_ERROR_FALLBACK;404");
  });

  it("renders a known project", async () => {
    const project = profile.projects[0];

    render(
      await ProjectPage({ params: Promise.resolve({ slug: project.slug }) }),
    );

    expect(
      screen.getByRole("heading", { level: 1, name: project.title }),
    ).toBeTruthy();
    expect(screen.getByText(project.body)).toBeTruthy();
  });

  it("statically generates every project slug", () => {
    expect(generateStaticParams()).toEqual(
      profile.projects.map((project) => ({ slug: project.slug })),
    );
  });
});
