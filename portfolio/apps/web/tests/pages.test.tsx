import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import HomePage from "@/app/page";
import ExperiencePage from "@/app/experience/page";
import ProjectPage, { generateStaticParams } from "@/app/projects/[slug]/page";
import { profile } from "@/data/profile";

afterEach(cleanup);

describe("HomePage", () => {
  it("renders the hero from profile", () => {
    render(<HomePage />);

    expect(
      screen.getByRole("heading", { level: 1, name: profile.name }),
    ).toBeTruthy();
    expect(screen.getByText(profile.bio)).toBeTruthy();
    expect(screen.queryAllByRole("link")).toHaveLength(0);
  });

  it("renders every project", () => {
    render(<HomePage />);

    for (const project of profile.projects) {
      expect(screen.getByText(project.title)).toBeTruthy();
    }
  });

  it("does not advertise unpublished npm packages", () => {
    render(<HomePage />);

    expect(document.body.textContent ?? "").not.toContain("pnpm dlx");
  });

  it("không hiển thị gợi ý lệnh", () => {
    render(<HomePage />);

    expect(document.body.textContent ?? "").not.toContain("/go ");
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
    expect(document.body.textContent ?? "").not.toMatch(/\/go |\/open /);
  });

  it("statically generates every project slug", () => {
    expect(generateStaticParams()).toEqual(
      profile.projects.map((project) => ({ slug: project.slug })),
    );
  });
});
