import { describe, expect, it } from "vitest";
import { parseConsoleCommand } from "@/agent/console-parser";
import { agentTools, toConsoleCommand } from "@/agent/model/tools";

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

  it("returns an error command for an unknown tool", () => {
    expect(toConsoleCommand("unknown", {})).toMatchObject({ kind: "error" });
  });
});

describe("agentTools", () => {
  it("defines every console tool without a server-side execute", () => {
    expect(Object.keys(agentTools).sort()).toEqual([
      "book",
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
});
