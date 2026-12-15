'use client';

import { useEffect } from 'react';
import { registerTools } from '@ui-sdk/react/agent';
import { SITE_NAV_REF } from '@/lib/navigation';
import { SECTIONS, isSectionId, parseDetailKey } from '@/lib/sections';
import { getAgent } from './agent';
import { webmcpAllow } from './policy';

/**
 * The part of the WebMCP `document.modelContext` API the page uses. The DOM
 * lib doesn't ship it yet, so it's declared here instead of `any`.
 */
interface ModelContext {
  registerTool(tool: unknown, options?: { signal?: AbortSignal }): Promise<unknown>;
}

type DocumentWithModelContext = Document & { modelContext?: ModelContext };

function getModelContext(): ModelContext | undefined {
  return (document as DocumentWithModelContext).modelContext;
}

/**
 * Hands the page agent's tools to the browser's own agent through WebMCP,
 * where the browser has `document.modelContext`, and takes them back down on
 * unmount. Renders nothing.
 */
export function WebMcpRegistrar() {
  useEffect(() => {
    const agent = getAgent();
    const context = getModelContext();
    if (!context) return;

    const unregisterBuiltins = registerTools(agent, { allow: (step) => webmcpAllow(step) });

    const controller = new AbortController();
    const navigateTool = {
      name: 'navigate_section',
      description:
        'Cuộn view Trang tới một section. section là một trong: ' +
        SECTIONS.map((s) => s.id).join(', ') +
        '. detail (tuỳ chọn) là detail key dạng post:<slug> hoặc project:<slug>.',
      inputSchema: {
        type: 'object',
        properties: {
          section: { type: 'string', enum: SECTIONS.map((s) => s.id) },
          detail: { type: 'string' },
        },
        required: ['section'],
        additionalProperties: false,
      },
      annotations: { readOnlyHint: false, untrustedContentHint: true, consequentialHint: false },
      execute: async (input: unknown) => {
        const value = input as { section?: unknown; detail?: unknown } | null;
        const section = typeof value?.section === 'string' ? value.section : '';
        if (!isSectionId(section)) return { ok: false, error: `Invalid section: ${section}` };
        const detail = typeof value?.detail === 'string' ? value.detail : undefined;
        if (detail !== undefined && parseDetailKey(detail) === null) {
          return { ok: false, error: `Invalid detail key: ${detail}` };
        }
        const args = detail === undefined ? [section] : [section, detail];
        // The SDK's `act` takes `{ signal }` as its second argument, not an
        // allow; the brief still routes this call through `webmcpAllow`, which
        // is a no-op there (the agent's own `allow` applies the policy).
        const result = await agent.act(
          { steps: [{ ref: SITE_NAV_REF, action: 'navigate', args }] },
          webmcpAllow as unknown as { signal?: AbortSignal },
        );
        return result.ok === true
          ? { ok: true, section }
          : { ok: false, error: 'Navigation refused' };
      },
    };
    // A rejected registration just means the tool is unavailable; don't let it
    // surface as an unhandled rejection.
    void context.registerTool(navigateTool, { signal: controller.signal }).catch(() => {});

    return () => {
      unregisterBuiltins();
      controller.abort();
    };
  }, []);

  return null;
}
