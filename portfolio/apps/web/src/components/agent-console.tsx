'use client';

import { useState, type FormEvent } from 'react';
import { Badge } from '@thaipham-coder/ui/components/badge';
import { Button } from '@thaipham-coder/ui/components/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@thaipham-coder/ui/components/card';
import { Field } from '@thaipham-coder/ui/components/field';
import { Input } from '@thaipham-coder/ui/components/input';
import { Label } from '@thaipham-coder/ui/components/label';
import { ScrollArea } from '@thaipham-coder/ui/components/scroll-area';
import { Separator } from '@thaipham-coder/ui/components/separator';
import { getAgent } from '@/agent/agent';
import { parseConsoleCommand } from '@/agent/console-parser';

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
  command: string;
  result: string;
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

export function AgentConsole({ agent }: { agent?: AgentLike }) {
  const [entries, setEntries] = useState<ConsoleEntry[]>([]);
  const [value, setValue] = useState('');

  function append(command: string, result: string) {
    setEntries((current) => [...current, { command, result }]);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const raw = value;
    setValue('');

    const command = parseConsoleCommand(raw);

    if (command.kind === 'clear') {
      setEntries([]);
      return;
    }
    if (command.kind === 'help') {
      append(raw, HELP);
      return;
    }
    if (command.kind === 'error') {
      append(raw, command.message);
      return;
    }

    try {
      const active = agent ?? getAgent();
      if (command.kind === 'snapshot') {
        append(raw, format(active.snapshot()));
      } else if (command.kind === 'query') {
        append(raw, format(await active.query({ text: command.text })));
      } else {
        append(raw, format(await active.act({ steps: command.steps })));
      }
    } catch (error) {
      append(raw, formatError(error));
    }
  }

  return (
    <div className="fixed right-4 bottom-4 z-50 w-[min(28rem,calc(100vw-2rem))]">
      <Card size="sm" className="shadow-lg">
        <CardHeader className="border-b">
          <CardTitle className="flex items-center gap-2">
            Agent console
            <Badge variant="secondary">{entries.length}</Badge>
          </CardTitle>
          <CardDescription>Gõ /help để xem các lệnh.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-2">
          <ScrollArea className="h-48 rounded-lg border border-border">
            <ol aria-label="Log console" className="flex flex-col gap-2 p-2 text-xs">
              {entries.length === 0 ? (
                <li className="text-muted-foreground">Gõ /help để xem các lệnh.</li>
              ) : (
                entries.map((entry, index) => (
                  <li key={index} className="flex flex-col gap-1">
                    <Badge variant="outline" className="w-fit font-mono">
                      {entry.command}
                    </Badge>
                    <pre className="whitespace-pre-wrap text-muted-foreground">
                      {entry.result}
                    </pre>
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
    </div>
  );
}
