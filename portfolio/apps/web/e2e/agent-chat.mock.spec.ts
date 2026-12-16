import { expect, test, type Page, type Route } from '@playwright/test';

/**
 * Deterministic browser suite for the agent chat.
 *
 * Every model response is a hand-written AI SDK UI message stream served by
 * `page.route`, so the suite never needs SANDBASE_API_KEY and never depends
 * on what a model would say.
 */

/** One UI message stream chunk, in the JSON shape the AI SDK parses. */
type Chunk = { type: string } & Record<string, unknown>;

/** One tool call the model asks the client to run. */
type ToolCall = { id: string; name: string; input?: Record<string, unknown> };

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

/** A model step that only asks the client to run tool calls, no text. */
function toolTurn(calls: ToolCall[]): Chunk[] {
  return [
    { type: 'start' },
    { type: 'start-step' },
    ...calls.map((call) => ({
      type: 'tool-input-available',
      toolCallId: call.id,
      toolName: call.name,
      input: call.input ?? {},
    })),
    { type: 'finish-step' },
    { type: 'finish', finishReason: 'tool-calls' },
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

test('2. three tool calls in one message all settle before the follow-up request', async ({
  page,
}) => {
  const bodies: unknown[] = [];
  await page.route('**/api/agent-chat', (route) => {
    bodies.push(route.request().postDataJSON());
    if (bodies.length === 1) {
      return fulfillStream(
        route,
        toolTurn([
          { id: 'call-snapshot', name: 'snapshot' },
          { id: 'call-query', name: 'query', input: { text: 'đặt lịch' } },
          { id: 'call-theme', name: 'theme', input: { value: 'dark' } },
        ]),
      );
    }
    return fulfillStream(route, textResponse('Đã chạy xong ba công cụ.'));
  });

  await openConsole(page);
  await sendPrompt(page, 'Chạy ba công cụ giúp mình');
  await expect(page.getByText('Đã chạy xong ba công cụ.')).toBeVisible();

  // A DOM effect of the third call: the theme really changed, so it ran.
  await expect(page.locator('html')).toHaveClass(/dark/);

  const thread = page.getByLabel('Hội thoại');
  await expect(thread.getByText('Hoàn tất', { exact: true })).toHaveCount(3);

  // The follow-up went out only once: the second request carries every tool
  // part in `output-available`, so no call was left without a result.
  expect(bodies).toHaveLength(2);
  const followUp = bodies[1] as {
    messages: Array<{ parts?: Array<{ type: string; toolCallId?: string; state?: string }> }>;
  };
  const parts = followUp.messages.flatMap((message) => message.parts ?? []);
  for (const id of ['call-snapshot', 'call-query', 'call-theme']) {
    expect(parts.find((part) => part.toolCallId === id)?.state, id).toBe('output-available');
  }
});

test('3. booking waits for the review confirmation, then passes both gates', async ({
  page,
}) => {
  // One bookable slot at 19:00 local, for whatever date the form asks about.
  // The date the form picked is captured for the review card below.
  let date = '';
  await page.route('**/api/availability*', (route) => {
    const requested = new URL(route.request().url()).searchParams.get('date') ?? '';
    if (requested) date = requested;
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        slots: requested
          ? [
              {
                start: `${requested}T12:00:00.000Z`,
                end: `${requested}T12:30:00.000Z`,
                available: true,
              },
            ]
          : [],
      }),
    });
  });

  // Never create a real booking: the request the pressed form makes is counted.
  let bookings = 0;
  await page.route('**/api/book', (route) => {
    bookings += 1;
    const start = new Date();
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        booking: {
          start: start.toISOString(),
          end: new Date(start.getTime() + 30 * 60_000).toISOString(),
          meetingUrl: null,
        },
        ics: 'BEGIN:VCALENDAR\r\nEND:VCALENDAR\r\n',
      }),
    });
  });

  // Checkpoints the test raises once the previous step is really done: the
  // page view is visible before the form is driven, and every form tool has
  // settled before the submit is offered.
  let releasePage = () => {};
  const pageReady = new Promise<void>((resolve) => {
    releasePage = resolve;
  });
  let releaseForm = () => {};
  const formReady = new Promise<void>((resolve) => {
    releaseForm = resolve;
  });

  let requests = 0;
  await page.route('**/api/agent-chat', async (route) => {
    requests += 1;

    if (requests === 1) {
      // No review has been confirmed yet: the model tries to drive and
      // submit the booking anyway. Both calls must be refused untouched.
      return fulfillStream(
        route,
        toolTurn([
          { id: 'call-early-time', name: 'book', input: { action: 'time', value: '19:00' } },
          { id: 'call-early-submit', name: 'book_submit' },
        ]),
      );
    }

    if (requests === 2) {
      // The model shows the details it collected for the person to confirm.
      return fulfillStream(
        route,
        toolTurn([
          {
            id: 'call-review',
            name: 'book_review',
            input: {
              date,
              time: '19:00',
              name: 'Nguyễn An',
              email: 'an@example.com',
            },
          },
        ]),
      );
    }

    // Confirming the review sends that turn twice (the SDK's automatic
    // follow-up and the console's own confirm message), so the first of the
    // two fills the form and the second offers the submit.
    if (requests === 3) {
      await pageReady;
      return fulfillStream(
        route,
        toolTurn([
          { id: 'call-time', name: 'book', input: { action: 'time', value: '19:00' } },
          { id: 'call-name', name: 'book', input: { action: 'name', value: 'Nguyễn An' } },
          { id: 'call-email', name: 'book', input: { action: 'email', value: 'an@example.com' } },
        ]),
      );
    }

    if (requests === 4) {
      await formReady;
      // The model asks to submit; the server requires a native approval.
      // The shape is the one production emits: no `providerExecuted` flag on
      // an approval-gated client tool.
      return fulfillStream(route, [
        { type: 'start' },
        { type: 'start-step' },
        {
          type: 'tool-input-available',
          toolCallId: 'call-submit',
          toolName: 'book_submit',
          input: {},
        },
        {
          type: 'tool-approval-request',
          approvalId: 'approval-1',
          toolCallId: 'call-submit',
          reason: 'Gửi đặt lịch cần xác nhận',
        },
        { type: 'finish-step' },
        { type: 'finish', finishReason: 'tool-calls' },
      ]);
    }

    return fulfillStream(route, textResponse('Đã gửi yêu cầu đặt lịch.'));
  });

  const thread = page.getByLabel('Hội thoại');
  await openConsole(page);
  await countDialogOpens(page);
  // The day's slots must be loaded before the agent's setTime can resolve.
  await expect(page.locator('[data-agent-anchor="booking"] li').first()).toBeAttached();
  await sendPrompt(page, 'Đặt lịch giúp mình');

  // Before the review confirmation both calls are refused: no dialog opened
  // and the booking form was never pressed.
  const refusal = 'Mình chưa bắt đầu đặt lịch vì bạn chưa xác nhận thông tin.';
  await expect(page.getByText(refusal, { exact: true })).toHaveCount(2);
  expect(await dialogOpens(page)).toBe(0);
  expect(bookings).toBe(0);

  // The review card shows what the model collected; nothing runs yet.
  await expect(page.getByText('Xem lại thông tin đặt lịch')).toBeVisible();
  await expect(page.getByText('an@example.com')).toBeVisible();
  expect(bookings).toBe(0);

  await page.getByRole('button', { name: 'Đồng ý' }).click();
  await setMode(page, 'Trang');
  await expect(page.locator('[data-page-content]')).toBeVisible();
  releasePage();

  // The form tools settled once the form itself shows their values.
  const booking = page.locator('[data-agent-anchor="booking"]');
  await expect(booking).toContainText('Nguyễn An');
  await expect(booking).toContainText('an@example.com');
  releaseForm();

  const dialog = page.getByRole('alertdialog');
  // First opening: the native approval requested by the server.
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText('Xác nhận đặt lịch')).toBeVisible();
  await expect.poll(() => dialogOpens(page)).toBe(1);
  expect(bookings).toBe(0);
  await dialog.getByRole('button', { name: 'Cho phép' }).click();

  // Second opening: the page policy gate on the submit the approval
  // unlocked. The booking is still not on the wire while it is open.
  await expect.poll(() => dialogOpens(page)).toBe(2);
  await expect(dialog).toBeVisible();
  expect(bookings).toBe(0);
  await dialog.getByRole('button', { name: 'Cho phép' }).click();
  await expect(dialog).toBeHidden();

  await expect.poll(() => bookings).toBe(1);

  await setMode(page, 'Agent');
  // The submit part settled with an output of its own.
  await expect(thread.getByText('Hoàn tất', { exact: true })).toHaveCount(7);
  // Exactly two asks, never a third.
  expect(await dialogOpens(page)).toBe(2);
});

test('4. /help stays local, lists no navigation commands and never calls the model', async ({
  page,
}) => {
  let requests = 0;
  await page.route('**/api/agent-chat', (route) => {
    requests += 1;
    return fulfillStream(route, textResponse('không được gọi'));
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
