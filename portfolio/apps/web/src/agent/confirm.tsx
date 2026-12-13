'use client';

import { useEffect, useReducer, type ReactNode } from 'react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@thaipham-coder/ui/components/alert-dialog';
import type { AgentStepView } from './policy';

export type ConfirmRequest = (step: AgentStepView) => Promise<boolean>;

interface PendingConfirmation {
  step: AgentStepView;
  resolve: (allowed: boolean) => void;
}

/**
 * Requests waiting for an answer, oldest first. The queue lives at module
 * scope so non-React code (the agent bridge) can ask for confirmation without
 * a hook; `ConfirmProvider` subscribes to it and renders the dialog.
 */
const queue: PendingConfirmation[] = [];
const listeners = new Set<() => void>();

function notify() {
  for (const listener of listeners) listener();
}

/**
 * Ask the person to confirm a guarded agent step.
 *
 * Resolves `false` when no `ConfirmProvider` is mounted, so a missing dialog
 * can never silently allow the action.
 */
export function requestConfirmation(step: AgentStepView): Promise<boolean> {
  if (listeners.size === 0) return Promise.resolve(false);

  return new Promise((resolve) => {
    queue.push({ step, resolve });
    notify();
  });
}

export function useConfirmRequest(): ConfirmRequest {
  return requestConfirmation;
}

function describeStep(step: AgentStepView | undefined): string {
  if (!step) return '';
  return step.component ? `${step.component}/${step.action}` : step.action;
}

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [, rerender] = useReducer((count: number) => count + 1, 0);

  useEffect(() => {
    listeners.add(rerender);
    rerender();

    return () => {
      listeners.delete(rerender);
      if (listeners.size === 0) {
        for (const request of queue.splice(0)) request.resolve(false);
      }
    };
  }, []);

  const current = queue[0];

  function settle(request: PendingConfirmation, allowed: boolean) {
    if (queue[0] !== request) return;
    queue.shift();
    request.resolve(allowed);
    notify();
  }

  return (
    <>
      {children}
      <AlertDialog
        open={current !== undefined}
        onOpenChange={(open) => {
          if (!open && current) settle(current, false);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {current?.step.confirm ?? 'Agent muốn thực hiện hành động'}
            </AlertDialogTitle>
            <AlertDialogDescription>{describeStep(current?.step)}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <AlertDialogAction onClick={() => current && settle(current, true)}>
              Cho phép
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
