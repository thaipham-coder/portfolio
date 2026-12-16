import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, test, type Page } from '@playwright/test';

/**
 * Live browser suite for the agent chat: the real app talking to the real
 * model configured in `apps/web/.env.local`.
 *
 * Unlike the mock suite, `/api/agent-chat` is never intercepted here, so every
 * reply comes from the model. Assertions on model prose stay soft; part states
 * (`Hoàn tất`, the status row), DOM effects (the theme class) and the number of
 * confirmations for a guarded action stay strict. This suite needs the model,
 * so it never runs in CI.
 *
 * The Playwright process does not load Next's `.env.local`, so this file loads
 * it itself before the skip guard below.
 */

/**
 * Loads `KEY=VALUE` pairs from a dotenv-style file into `process.env`.
 *
 * Only sets variables that are not already set (a real shell value wins) and
 * never logs the file or its values: it holds the model key.
 */
function loadEnvFile(file: string): void {
  let content: string;
  try {
    content = readFileSync(file, 'utf8');
  } catch {
    return; // Missing file: the skip guard reports the missing config.
  }

  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const separator = line.indexOf('=');
    if (separator === -1) continue;
    const key = line.slice(0, separator).trim();
    if (!key || process.env[key] !== undefined) continue;
    let value = line.slice(separator + 1).trim();
    const quoted =
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"));
    if (quoted) value = value.slice(1, -1);
    process.env[key] = value;
  }
}

// apps/web/e2e -> apps/web/.env.local
loadEnvFile(resolve(__dirname, '..', '.env.local'));

test.skip(
  !process.env.OPENROUTER_API_KEY || !process.env.AGENT_MODEL_PROVIDER,
  'Live suite needs OPENROUTER_API_KEY and AGENT_MODEL_PROVIDER (apps/web/.env.local)',
);

/** The free model is slow; stay under the config's 90 s test timeout. */
const MODEL_TIMEOUT = 60_000;

/** Opens the app and waits until the console prompt is ready. */
async function openConsole(page: Page): Promise<void> {
  await page.goto('/');
  await expect(page.getByRole('textbox', { name: 'Lệnh' })).toBeVisible();
}

/** Types a prompt into the console input and submits it. */
async function sendPrompt(page: Page, text: string): Promise<void> {
  const input = page.getByRole('textbox', { name: 'Lệnh' });
  await input.fill(text);
  await input.press('Enter');
}

test('1. a normal prompt streams an assistant reply rendered as markdown', async ({ page }) => {
  await openConsole(page);
  await sendPrompt(
    page,
    'Chào bạn, trả lời ngắn gọn bằng tiếng Việt: dùng markdown với tiêu đề "## Xin chào" và in đậm từ "agent".',
  );

  const thread = page.getByLabel('Hội thoại');
  // Soft text assertion: the prompt itself is echoed in the thread.
  await expect(thread).toContainText('Chào bạn');

  // Firm assertion: the assistant text part rendered through Streamdown.
  const markdown = thread.locator('[data-streamdown]').first();
  await expect(markdown).toBeVisible({ timeout: MODEL_TIMEOUT });
  await expect(markdown).toContainText(/\S/);
});

test('2. a tool call runs on the client and its card renders in the answer', async ({ page }) => {
  await openConsole(page);
  await sendPrompt(page, 'Kinh nghiệm làm việc của bạn?');

  const thread = page.getByLabel('Hội thoại');
  // Firm assertion: the tool part reached `output-available` ("Hoàn tất").
  const trace = thread.getByRole('button', { name: /Hoàn tất/ }).first();
  await expect(trace).toBeVisible({ timeout: MODEL_TIMEOUT });

  // The experience card renders the education block from the tool output.
  await expect(thread.getByRole('heading', { name: 'Học vấn' })).toBeVisible();
});

test('3. asking about projects renders a project card', async ({ page }) => {
  await openConsole(page);
  await sendPrompt(page, 'Dự án nổi bật nhất?');

  const thread = page.getByLabel('Hội thoại');
  // Firm assertion: `get_projects` ran and its output reached the widget.
  await expect(thread.getByRole('button', { name: /Hoàn tất/ }).first()).toBeVisible({
    timeout: MODEL_TIMEOUT,
  });
  await expect(thread.getByRole('article').first()).toBeVisible({ timeout: MODEL_TIMEOUT });
});

test('4. /help stays local and never calls the model', async ({ page }) => {
  let requests = 0;
  page.on('request', (request) => {
    if (request.url().includes('/api/agent-chat')) requests += 1;
  });

  await openConsole(page);
  await sendPrompt(page, '/help');

  await expect(page.getByText('/help — danh sách lệnh')).toBeVisible();
  expect(requests).toBe(0);
});

test('5. Stop while streaming hides the status row', async ({ page }) => {
  await openConsole(page);
  await sendPrompt(
    page,
    'Viết một bài luận thật dài (khoảng 1000 từ) bằng tiếng Việt về lịch sử Hà Nội.',
  );

  const status = page.getByRole('status');
  await expect(status).toBeVisible({ timeout: MODEL_TIMEOUT });

  await page.getByRole('button', { name: 'Dừng' }).click();

  await expect(status).toBeHidden();
});
