import { beforeEach, describe, expect, it, vi } from "vitest";

const chat = vi.fn(() => ({ specificationVersion: "v4" }));

vi.mock("@openrouter/ai-sdk-provider", () => ({
  createOpenRouter: vi.fn(() => ({ chat })),
}));

import { createOpenRouter } from "@openrouter/ai-sdk-provider";
import { getModel } from "@/agent/model/provider";

describe("getModel", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    delete process.env.AGENT_MODEL_PROVIDER;
    delete process.env.OPENROUTER_API_KEY;
  });

  it("throws when env is missing", () => {
    expect(() => getModel()).toThrow("Agent model chưa được cấu hình");
    expect(createOpenRouter).not.toHaveBeenCalled();
  });

  it("throws when only the model id is set", () => {
    process.env.AGENT_MODEL_PROVIDER = "openai/gpt-5-mini";

    expect(() => getModel()).toThrow("Agent model chưa được cấu hình");
    expect(createOpenRouter).not.toHaveBeenCalled();
  });

  it("throws when only the API key is set", () => {
    process.env.OPENROUTER_API_KEY = "sk-test";

    expect(() => getModel()).toThrow("Agent model chưa được cấu hình");
    expect(createOpenRouter).not.toHaveBeenCalled();
  });

  it("builds an OpenRouter chat model from env", () => {
    process.env.AGENT_MODEL_PROVIDER = "openai/gpt-5-mini";
    process.env.OPENROUTER_API_KEY = "sk-test";

    const model = getModel();

    expect(createOpenRouter).toHaveBeenCalledWith({
      apiKey: "sk-test",
      appName: "Portfolio Agent",
      appUrl: "https://www.phamhongthai.cv",
    });
    expect(chat).toHaveBeenCalledWith("openai/gpt-5-mini");
    expect(model).toEqual({ specificationVersion: "v4" });
  });
});
