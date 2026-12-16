import { readdirSync, readFileSync } from "node:fs";
import { extname, join, relative, sep } from "node:path";
import { describe, expect, it } from "vitest";

const SRC = join(process.cwd(), "src");

/** Only code can be bundled into the client; docs may name env vars and modules. */
const CODE_EXTENSIONS = new Set([".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs"]);

function walk(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    return entry.isDirectory() ? walk(path) : [path];
  });
}

const files = walk(SRC).filter((file) => CODE_EXTENSIONS.has(extname(file)));
const toRelative = (file: string) => relative(SRC, file).split(sep).join("/");
const read = (file: string) => readFileSync(file, "utf8");

const API_DIRECTORY = "app/api/";
const PROVIDER_MODULE = "agent/model/provider.ts";
const AGENT_CHAT_ROUTE = "app/api/agent-chat/route.ts";

describe("model constraints", () => {
  it("keeps process.env and API_KEY out of modules that are not server routes", () => {
    expect(files.map(toRelative)).toContain(PROVIDER_MODULE);

    const scanned = files.filter(
      (file) => !toRelative(file).startsWith(API_DIRECTORY) && toRelative(file) !== PROVIDER_MODULE,
    );

    const offenders = scanned
      .filter((file) => /process\.env|API_KEY/.test(read(file)))
      .map(toRelative);

    expect(offenders).toEqual([]);
  });

  it("only the agent-chat route imports getModel", () => {
    const importers = files
      .filter((file) => toRelative(file) !== PROVIDER_MODULE)
      .filter((file) => /\bgetModel\b/.test(read(file)))
      .map(toRelative);

    expect(importers).toEqual([AGENT_CHAT_ROUTE]);
  });

  it("uses the Sandbase OpenAI-compatible provider instead of the AI Gateway", () => {
    const provider = read(join(SRC, PROVIDER_MODULE));

    expect(provider).toContain("@ai-sdk/openai-compatible");
    expect(provider).toContain("SANDBASE_API_KEY");
    expect(provider).not.toContain("createGateway");
    expect(provider).not.toContain("AGENT_API_KEY");
  });

  it("keeps the provider module out of client components", () => {
    const clientFiles = files.filter((file) => /^\s*["']use client["']/.test(read(file)));
    expect(clientFiles.length).toBeGreaterThan(0);

    const offenders = clientFiles
      .filter((file) =>
        /from\s+["'][^"']*(?:model\/provider|\.{1,2}\/provider)["']/.test(read(file)),
      )
      .map(toRelative);

    expect(offenders).toEqual([]);
  });
});
