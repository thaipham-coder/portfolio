/**
 * A line typed into the agent console, parsed but not run.
 *
 * `error` is returned instead of throwing on bad input.
 */
export type ConsoleCommand =
  | { kind: 'help' }
  | { kind: 'clear' }
  | { kind: 'error'; message: string };

function fail(message: string): ConsoleCommand {
  return { kind: 'error', message };
}

/**
 * Parses one console line into a command. Pure: no DOM, no React, no state,
 * and bad input comes back as `{ kind: 'error' }` instead of a throw.
 */
export function parseConsoleCommand(input: string): ConsoleCommand {
  const trimmed = input.trim();
  if (!trimmed) return fail('Lệnh trống. Gõ /help để xem các lệnh.');

  const [head, ...words] = trimmed.split(/\s+/);

  switch (head) {
    case '/help':
      return words.length === 0 ? { kind: 'help' } : fail('/help không nhận tham số');
    case '/clear':
      return words.length === 0 ? { kind: 'clear' } : fail('/clear không nhận tham số');
    default:
      return fail(`Lệnh không hợp lệ: ${head}. Gõ /help để xem các lệnh.`);
  }
}
