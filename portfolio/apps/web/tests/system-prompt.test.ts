import { describe, expect, it } from "vitest";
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

  it("does not include the full bio or the quote", () => {
    expect(prompt).not.toContain(profile.bio);
    expect(prompt).not.toContain(profile.quote);
  });
});
