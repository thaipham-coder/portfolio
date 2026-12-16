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

const PROVIDER_MODULE = "agent/model/provider.ts";

describe("provider isolation", () => {
  it("keeps process.env and getModel out of client modules", () => {
    const clientFiles = files.filter((file) => /^\s*["']use client["']/.test(read(file)));
    expect(clientFiles.length).toBeGreaterThan(0);

    const offenders = clientFiles
      .filter((file) => /process\.env|\bgetModel\b/.test(read(file)))
      .map(toRelative);

    expect(offenders).toEqual([]);
  });

  it("gives the OpenRouter provider no API key of its own", () => {
    const provider = read(join(SRC, PROVIDER_MODULE));

    expect(provider).toContain("@openrouter/ai-sdk-provider");
    // The key is read from the server environment, never written in source.
    expect(provider).toContain("process.env.OPENROUTER_API_KEY");
    expect(provider).not.toMatch(/apiKey:\s*["'`]/);
    expect(provider).not.toMatch(/sk-[A-Za-z0-9_-]{8,}/);
    expect(provider).not.toContain("AGENT_API_KEY");
    expect(provider).not.toContain("createGateway");
  });
});
