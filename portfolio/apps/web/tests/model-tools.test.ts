import { describe, expect, it } from "vitest";
import { parseConsoleCommand } from "@/agent/console-parser";
import { agentTools, toConsoleCommand } from "@/agent/model/tools";

describe("toConsoleCommand", () => {
  it("maps go to the same command as typing /go", () => {
    expect(toConsoleCommand("go", { destination: "blog" })).toEqual(
      parseConsoleCommand("/go blog"),
    );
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
      "go",
      "open",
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
