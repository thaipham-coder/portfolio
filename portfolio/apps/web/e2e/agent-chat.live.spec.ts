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
  !process.env.SANDBASE_API_KEY || !process.env.AGENT_MODEL_PROVIDER,
  'Live suite needs SANDBASE_API_KEY and AGENT_MODEL_PROVIDER (apps/web/.env.local)',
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

/** Switches the shell between the agent console and the page view. */
async function setMode(page: Page, mode: 'Agent' | 'Trang'): Promise<void> {
  await page.getByRole('group', { name: 'Chế độ xem' }).getByRole('button', { name: mode }).click();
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

test('2. a tool call runs on the client and its output renders in the Trace row', async ({
  page,
}) => {
  await openConsole(page);
  await sendPrompt(page, 'Đổi giao diện sang chế độ tối (dark) giúp mình.');

  const thread = page.getByLabel('Hội thoại');
  // Firm assertion: the tool part reached `output-available` ("Hoàn tất").
  await expect(thread.getByText('Hoàn tất', { exact: true }).first()).toBeVisible({
    timeout: MODEL_TIMEOUT,
  });

  // Firm DOM effect: next-themes puts the theme on <html> as a class, and the
  // theme surface the agent controls reports the new value.
  await expect(page.locator('html')).toHaveClass(/dark/);
  await expect(page.getByText('Theme: dark', { exact: true })).toHaveText('Theme: dark');

  // The output summary is rendered on the Trace row itself (raw payload moved
  // behind the technical-details toggle, which only exists when there is one).
  await expect(thread.locator('[data-slot="trace"]').first()).toContainText(/\S/);
});

test('3. booking asks for a review, then submits behind two approvals', async ({
  page,
}) => {
  // A deterministic availability window: bookable slots every half hour,
  // 19:00-22:30 local, for whatever date the form asks about.
  await page.route('**/api/availability*', (route) => {
    const date = new URL(route.request().url()).searchParams.get('date') ?? '';
    if (!date) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ slots: [] }),
      });
    }
    const first = new Date(`${date}T12:00:00.000Z`).getTime();
    const slots = Array.from({ length: 8 }, (_, index) => {
      const start = first + index * 30 * 60_000;
      return {
        start: new Date(start).toISOString(),
        end: new Date(start + 30 * 60_000).toISOString(),
        available: true,
      };
    });
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ slots }),
    });
  });

  // Never create a real booking: the approved submit presses the form, and
  // the request it makes is counted instead.
  let bookings = 0;
  await page.route('**/api/book', (route) => {
    bookings += 1;
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        booking: {
          start: new Date().toISOString(),
          end: new Date(Date.now() + 30 * 60_000).toISOString(),
          meetingUrl: null,
        },
        ics: 'BEGIN:VCALENDAR\r\nEND:VCALENDAR\r\n',
      }),
    });
  });

  await openConsole(page);
  await sendPrompt(
    page,
    "Đặt lịch giúp mình hôm nay lúc 19:00, tên 'Kiểm thử', email test@example.com. Trước khi điền form, gọi book_review để mình xem lại thông tin; sau khi mình bấm Đồng ý, dùng book để điền giờ, tên và email rồi gọi book_submit để gửi. Mình xác nhận gửi luôn.",
  );

  // The review card is the first phase: nothing is filled or submitted until
  // the person agrees to the details the model collected.
  await expect(page.getByText('Xem lại thông tin đặt lịch')).toBeVisible({
    timeout: MODEL_TIMEOUT,
  });
  expect(bookings).toBe(0);
  await page.getByRole('button', { name: 'Đồng ý' }).first().click();

  // The page controls only reach the agent when the content is not hidden
  // and inert, so show the page right away (the model takes seconds).
  await setMode(page, 'Trang');

  const dialog = page.getByRole('alertdialog');
  const approve = dialog.getByRole('button', { name: 'Cho phép' });

  // The submit asks twice: the native tool approval first, then the page
  // policy gate on the run the approval unlocked. Both asks share the one
  // AlertDialog. Nothing may be booked while either ask is open: approving
  // the first ask must not send the booking before the second one.
  await expect(dialog).toBeVisible({ timeout: MODEL_TIMEOUT });
  expect(bookings).toBe(0);
  await approve.click();

  await expect(dialog).toBeVisible({ timeout: MODEL_TIMEOUT });
  // The gate-distinguishing assertion: in the inverted order the booking is
  // already on the wire while this second dialog is open.
  expect(bookings).toBe(0);
  await approve.click();
  await expect(dialog).toBeHidden();
  await expect.poll(() => bookings, { timeout: MODEL_TIMEOUT }).toBeGreaterThan(0);

  // Back to the console: after the model wraps up the dialog is still closed,
  // so the flow asked exactly twice, never a third time.
  await setMode(page, 'Agent');
  await expect(page.getByRole('button', { name: 'Dừng' })).toBeHidden({ timeout: MODEL_TIMEOUT });
  await expect(dialog).toBeHidden();

  // The dialog is the only approval surface: the thread has no Approve/Deny.
  const thread = page.getByLabel('Hội thoại');
  await expect(
    thread.getByRole('button', { name: /cho phép|từ chối|approve|deny/i }),
  ).toHaveCount(0);
});

test('4. /help stays local, lists no navigation commands and never calls the model', async ({
  page,
}) => {
  let requests = 0;
  page.on('request', (request) => {
    if (request.url().includes('/api/agent-chat')) requests += 1;
  });

  await openConsole(page);
  await sendPrompt(page, '/help');

  await expect(page.getByText('/help — danh sách lệnh')).toBeVisible();
  // The removed navigation commands are gone from the help text.
  await expect(page.getByText('/go', { exact: false })).toHaveCount(0);
  await expect(page.getByText('/open', { exact: false })).toHaveCount(0);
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
