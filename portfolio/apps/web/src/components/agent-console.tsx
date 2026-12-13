'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Badge } from '@thaipham-coder/ui/components/badge';
import { Button } from '@thaipham-coder/ui/components/button';
import { Card, CardContent } from '@thaipham-coder/ui/components/card';
import { Field } from '@thaipham-coder/ui/components/field';
import { Input } from '@thaipham-coder/ui/components/input';
import { Label } from '@thaipham-coder/ui/components/label';
import { ScrollArea } from '@thaipham-coder/ui/components/scroll-area';
import { Separator } from '@thaipham-coder/ui/components/separator';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@thaipham-coder/ui/components/sheet';
import { createActivityLog, planForCommand, type ActivityEvent } from '@/agent/activity';
import { getAgent } from '@/agent/agent';
import { parseConsoleCommand } from '@/agent/console-parser';
import { highlightAgentTarget } from '@/agent/highlight';
import { ActivityTimeline } from '@/components/activity-timeline';

/**
 * The part of the agent bridge the console uses. Tests pass a fake; the real
 * `getAgent()` satisfies it in the browser.
 */
export type AgentLike = {
  snapshot(): unknown;
  query(input: unknown): Promise<unknown>;
  act(input: unknown): Promise<unknown>;
};

interface ConsoleEntry {
  id: number;
  command: string;
  events: readonly ActivityEvent[];
}

const HELP = [
  '/snapshot — liệt kê component trên trang',
  '/query <text> — tìm component theo tên',
  '/go home|experience|blog|book|how-it-works - open page',
  '/go post <slug> - open blog post',
  '/go project <slug> - open project',
  '/open github|notion|meeting - open external link',
  '/act theme light|dark|system',
  '/act filter <tag>',
  '/act book date YYYY-MM-DD',
  '/act book time HH:mm',
  '/act book open|close|reset',
  '/act book name|email|notes <text>',
  '/act book submit',
  '/help — danh sách lệnh',
  '/clear — xóa log',
].join('\n');

/** JSON for anything the agent returns, with plain strings kept readable. */
function format(value: unknown): string {
  if (typeof value === 'string') return value;
  try {
    return JSON.stringify(value, null, 2) ?? String(value);
  } catch {
    return String(value);
  }
}

/** Errors are shown as JSON in the log instead of escaping the console. */
function formatError(error: unknown): string {
  if (error instanceof Error) {
    return JSON.stringify({ name: error.name, message: error.message }, null, 2);
  }
  return format(error);
}

/** `act` reports a refused change as `{ ok: false }`; only real changes deserve a highlight. */
function actRefused(result: unknown): boolean {
  return typeof result === 'object' && result !== null && 'ok' in result && result.ok === false;
}

export function AgentConsole({
  agent,
  defaultOpen = false,
}: {
  agent?: AgentLike;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const [entries, setEntries] = useState<ConsoleEntry[]>([]);
  const [value, setValue] = useState('');
  const nextEntryId = useRef(0);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      const pressedA = event.code === 'KeyA' || event.key.toLowerCase() === 'a';
      if (!pressedA || !event.shiftKey || !(event.ctrlKey || event.metaKey)) return;
      event.preventDefault();
      setOpen(true);
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const raw = value;
    setValue('');

    const command = parseConsoleCommand(raw);

    if (command.kind === 'clear') {
      setEntries([]);
      return;
    }

    const id = nextEntryId.current;
    nextEntryId.current += 1;
    setEntries((current) => [...current, { id, command: raw, events: [] }]);

    const log = createActivityLog();
    const unsubscribe = log.subscribe((events) => {
      setEntries((current) =>
        current.map((entry) => (entry.id === id ? { ...entry, events } : entry)),
      );
    });

    try {
      if (command.kind === 'help') {
        log.push('done', HELP);
        return;
      }
      if (command.kind === 'error') {
        log.push('error', command.message);
        return;
      }

      const stages = planForCommand(command);
      log.push(stages[0]);

      const active = agent ?? getAgent();
      let result: unknown;
      if (command.kind === 'snapshot') {
        result = active.snapshot();
      } else if (command.kind === 'query') {
        result = await active.query({ text: command.text });
      } else {
        result = await active.act({ steps: command.steps });
      }

      for (const stage of stages.slice(1, -1)) log.push(stage);
      log.push(stages[stages.length - 1], format(result));

      if (command.kind === 'act' && !actRefused(result)) {
        highlightAgentTarget(command.steps[0].ref);
      }
    } catch (error) {
      log.push('error', formatError(error));
    } finally {
      unsubscribe();
    }
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetContent className="gap-3">
        <SheetHeader className="pr-8">
          <SheetTitle className="flex items-center gap-2">
            Agent console
            <Badge variant="secondary">{entries.length}</Badge>
          </SheetTitle>
          <SheetDescription>Gõ /help để xem các lệnh.</SheetDescription>
        </SheetHeader>
        <Card size="sm" className="flex min-h-0 flex-1 flex-col">
          <CardContent className="flex min-h-0 flex-1 flex-col gap-2">
            <ScrollArea className="min-h-0 flex-1">
              <ol aria-label="Log console" className="flex flex-col gap-2 p-2 text-xs">
                {entries.length === 0 ? (
                  <li className="text-muted-foreground">Gõ /help để xem các lệnh.</li>
                ) : (
                  entries.map((entry) => (
                    <li key={entry.id} className="flex flex-col gap-1">
                      <Badge variant="outline" className="w-fit font-mono">
                        {entry.command}
                      </Badge>
                      <ActivityTimeline events={entry.events} />
                    </li>
                  ))
                )}
              </ol>
            </ScrollArea>
            <Separator />
            <form
              aria-label="Console lệnh"
              onSubmit={handleSubmit}
              className="flex flex-col gap-1.5"
            >
              <Field aria-label="Console lenh">
                <Label htmlFor="agent-console-command">Lệnh</Label>
                <div className="flex gap-2">
                  <Input
                    id="agent-console-command"
                    value={value}
                    onValueChange={setValue}
                    placeholder="/snapshot"
                    autoComplete="off"
                  />
                  <Button type="submit">Chạy</Button>
                </div>
              </Field>
            </form>
          </CardContent>
        </Card>
      </SheetContent>
    </Sheet>
  );
}
