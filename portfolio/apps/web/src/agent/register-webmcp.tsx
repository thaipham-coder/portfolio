'use client';

import { useEffect } from 'react';
import { registerTools } from '@ui-sdk/react/agent';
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

    return () => {
      unregisterBuiltins();
    };
  }, []);

  return null;
}
