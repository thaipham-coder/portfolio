import { expect, test, type Page, type Route } from '@playwright/test';

/**
 * Deterministic browser suite for the agent chat.
 *
 * Every model response is a hand-written AI SDK UI message stream served by
 * `page.route`, so the suite never needs OPENROUTER_API_KEY and never depends
 * on what a model would say.
 */

/** One UI message stream chunk, in the JSON shape the AI SDK parses. */
type Chunk = { type: string } & Record<string, unknown>;

declare global {
  interface Window {
    /** Alert-dialog openings, counted by `countDialogOpens`. */
    __alertOpens?: number;
  }
}

/** Encodes chunks as the SSE body `DefaultChatTransport` reads. */
function sse(chunks: Chunk[]): string {
  return chunks.map((chunk) => `data: ${JSON.stringify(chunk)}\n\n`).join('') + 'data: [DONE]\n\n';
}

/** Fulfils an intercepted `/api/agent-chat` request with a UI message stream. */
async function fulfillStream(route: Route, chunks: Chunk[]): Promise<void> {
  await route.fulfill({
    status: 200,
    headers: { 'content-type': 'text/event-stream', 'cache-control': 'no-cache' },
    body: sse(chunks),
  });
}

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

const OPEN_DIALOG = '[data-slot="alert-dialog-content"][data-open]';

/**
 * Counts alert-dialog openings from now on. The dialog is the only approval
 * surface, so counting openings is how a test proves how many times it asked.
 */
async function countDialogOpens(page: Page): Promise<void> {
  await page.evaluate((selector) => {
    window.__alertOpens = 0;
    let wasOpen = false;
    const observer = new MutationObserver(() => {
      const isOpen = document.querySelector(selector) !== null;
      if (isOpen && !wasOpen) window.__alertOpens = (window.__alertOpens ?? 0) + 1;
      wasOpen = isOpen;
    });
    observer.observe(document.documentElement, {
      attributes: true,
      childList: true,
      subtree: true,
    });
  }, OPEN_DIALOG);
}

/** How many alert dialogs have opened since `countDialogOpens` ran. */
async function dialogOpens(page: Page): Promise<number> {
  return page.evaluate(() => window.__alertOpens ?? 0);
}

/** A final assistant text response, closing the current step. */
function textResponse(text: string): Chunk[] {
  return [
    { type: 'start' },
    { type: 'start-step' },
    { type: 'text-start', id: 'text-final' },
    { type: 'text-delta', id: 'text-final', delta: text },
    { type: 'text-end', id: 'text-final' },
    { type: 'finish-step' },
    { type: 'finish' },
  ];
}

test('1. a normal prompt renders the assistant markdown', async ({ page }) => {
  await page.route('**/api/agent-chat', (route) =>
    fulfillStream(route, [
      { type: 'start' },
      { type: 'start-step' },
      { type: 'text-start', id: 'text-1' },
      {
        type: 'text-delta',
        id: 'text-1',
        delta: '## Xin chào\n\nMình là **agent** của Hồng Thái và đây là câu trả lời thử.',
      },
      { type: 'text-end', id: 'text-1' },
      { type: 'finish-step' },
      { type: 'finish' },
    ]),
  );

  await openConsole(page);
  await sendPrompt(page, 'Chào agent');

  await expect(page.getByRole('heading', { name: 'Xin chào' })).toBeVisible();
  // Streamdown renders bold as a styled span, not a <strong>.
  await expect(
    page.locator('[data-streamdown="strong"]').filter({ hasText: 'agent' }),
  ).toBeVisible();
});

test('2. a tool part with output renders a Trace row with its output', async ({ page }) => {
  await page.route('**/api/agent-chat', (route) =>
    fulfillStream(route, [
      { type: 'start' },
      { type: 'start-step' },
      {
        type: 'tool-input-available',
        toolCallId: 'call-snapshot',
        toolName: 'snapshot',
        input: {},
        // The server ran it: the console must not execute it a second time.
        providerExecuted: true,
      },
      {
        type: 'tool-output-available',
        toolCallId: 'call-snapshot',
        output: { components: ['about', 'booking'] },
      },
      { type: 'finish-step' },
      { type: 'finish' },
    ]),
  );

  await openConsole(page);
  await sendPrompt(page, 'Chụp trang hiện tại');

  const trace = page.getByRole('button', { name: /Hoàn tất/ });
  await expect(trace).toBeVisible();

  await trace.click();
  await expect(page.locator('[data-slot="code-block-content"]')).toContainText('"components"');
});

test('3. approval opens the native dialog, then the policy dialog, exactly twice', async ({
  page,
}) => {
  // One bookable slot, so the booking submit control is enabled. The date
  // comes from the request, so the slot is always "today at 19:00".
  await page.route('**/api/availability*', (route) => {
    const date = new URL(route.request().url()).searchParams.get('date') ?? '';
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        slots: [
          { start: `${date}T12:00:00.000Z`, end: `${date}T12:30:00.000Z`, available: true },
        ],
      }),
    });
  });

  // The first response is held until the page view is visible: the booking
  // controls only reach the agent when the content is not hidden and inert.
  let releaseFirst = () => {};
  const firstGate = new Promise<void>((resolve) => {
    releaseFirst = resolve;
  });

  let requests = 0;
  await page.route('**/api/agent-chat', async (route) => {
    requests += 1;
    if (requests === 1) {
      await firstGate;
      return fulfillStream(route, [
        { type: 'start' },
        { type: 'start-step' },
        {
          type: 'tool-input-available',
          toolCallId: 'call-book',
          toolName: 'book',
          input: { action: 'time', value: '19:00' },
        },
        { type: 'finish-step' },
        { type: 'finish', finishReason: 'tool-calls' },
      ]);
    }
    if (requests === 2) {
      // The model asks to submit the booking; the server requires approval.
      // `providerExecuted` keeps the console from running the call before the
      // person has approved it.
      return fulfillStream(route, [
        { type: 'start' },
        { type: 'start-step' },
        {
          type: 'tool-input-available',
          toolCallId: 'call-approval',
          toolName: 'book_submit',
          input: {},
          providerExecuted: true,
        },
        {
          type: 'tool-approval-request',
          approvalId: 'approval-1',
          toolCallId: 'call-approval',
          reason: 'Gửi đặt lịch cần xác nhận',
        },
        { type: 'finish-step' },
        { type: 'finish', finishReason: 'tool-calls' },
      ]);
    }
    if (requests === 3) {
      // The approved call is replayed; the client runs it and the page policy
      // asks a second time before the booking is submitted.
      return fulfillStream(route, [
        { type: 'start' },
        { type: 'start-step' },
        {
          type: 'tool-input-available',
          toolCallId: 'call-replay',
          toolName: 'book_submit',
          input: {},
        },
        { type: 'finish-step' },
        { type: 'finish', finishReason: 'tool-calls' },
      ]);
    }
    // The tool output was reported; the model wraps up.
    return fulfillStream(route, textResponse('Đã gửi yêu cầu đặt lịch.'));
  });

  await openConsole(page);
  await countDialogOpens(page);
  await sendPrompt(page, 'Đặt lịch giúp mình');
  await setMode(page, 'Trang');
  await expect(page.locator('[data-page-content]')).toBeVisible();
  releaseFirst();

  const dialog = page.getByRole('alertdialog');
  // First opening: the native approval requested by the server.
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText('Xác nhận đặt lịch')).toBeVisible();
  await expect.poll(() => dialogOpens(page)).toBe(1);
  await dialog.getByRole('button', { name: 'Cho phép' }).click();

  // Second opening: the policy gate on the replayed tool call.
  await expect.poll(() => dialogOpens(page)).toBe(2);
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Cho phép' }).click();
  await expect(dialog).toBeHidden();

  await setMode(page, 'Agent');
  await expect(page.getByText('Đã gửi yêu cầu đặt lịch.')).toBeVisible();
  const submitTurn = page.locator('[data-message-id^="cmd:"]').filter({ hasText: 'book_submit' });
  await expect(submitTurn).toContainText('"ok": true');
  expect(await dialogOpens(page)).toBe(2);
  expect(requests).toBe(4);

  // The dialog is the only approval surface: the thread has no Approve/Deny.
  const thread = page.getByLabel('Hội thoại');
  await expect(
    thread.getByRole('button', { name: /cho phép|từ chối|approve|deny/i }),
  ).toHaveCount(0);
});

test('4. /help stays local and never calls the model', async ({ page }) => {
  let requests = 0;
  await page.route('**/api/agent-chat', (route) => {
    requests += 1;
    return fulfillStream(route, textResponse('không được gọi'));
  });

  await openConsole(page);
  await sendPrompt(page, '/help');

  await expect(page.getByText('/help — danh sách lệnh')).toBeVisible();
  expect(requests).toBe(0);
});

test('5. Stop while streaming hides the status row', async ({ page }) => {
  // A route body cannot stay open, so the stream is mocked at the fetch level:
  // it sends a delta and never finishes until the request is aborted.
  await page.addInitScript(() => {
    const originalFetch = window.fetch.bind(window);
    window.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
      const url =
        typeof input === 'string' ? input : input instanceof Request ? input.url : input.href;
      if (!url.includes('/api/agent-chat')) return originalFetch(input, init);

      const encoder = new TextEncoder();
      const body = new ReadableStream<Uint8Array>({
        start(controller) {
          const send = (chunk: unknown) => {
            controller.enqueue(encoder.encode(`data: ${JSON.stringify(chunk)}\n\n`));
          };
          send({ type: 'start' });
          send({ type: 'start-step' });
          send({ type: 'text-start', id: 'text-slow' });
          send({ type: 'text-delta', id: 'text-slow', delta: 'Đang viết câu trả lời dài' });
          // No finish chunk: the stream stays open until the request aborts.
        },
      });
      return Promise.resolve(
        new Response(body, {
          status: 200,
          headers: { 'content-type': 'text/event-stream' },
        }),
      );
    };
  });

  await openConsole(page);
  await sendPrompt(page, 'Viết gì đó dài');

  const status = page.getByRole('status');
  await expect(status).toBeVisible();
  await expect(status).toContainText('Đang viết…');

  await page.getByRole('button', { name: 'Dừng' }).click();

  await expect(status).toBeHidden();
});
