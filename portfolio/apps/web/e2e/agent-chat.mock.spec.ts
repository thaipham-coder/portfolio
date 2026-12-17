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

  await expect(page.getByText(/Đã xong · .* công cụ/)).toBeVisible();
});

test('2. a tool part with output renders a Trace row with its output', async ({ page }) => {
  await page.route('**/api/agent-chat', (route) =>
    fulfillStream(route, [
      { type: 'start' },
      { type: 'start-step' },
      {
        type: 'tool-input-available',
        toolCallId: 'call-profile',
        toolName: 'get_profile',
        input: {},
        // The server ran it: the console must not execute it a second time.
        providerExecuted: true,
      },
      {
        type: 'tool-output-available',
        toolCallId: 'call-profile',
        output: { kind: 'profile', name: 'Phạm Hồng Thái' },
      },
      { type: 'finish-step' },
      { type: 'finish' },
    ]),
  );

  await openConsole(page);
  await sendPrompt(page, 'Giới thiệu về bạn');

  const trace = page.getByRole('button', { name: /Hoàn tất/ });
  await expect(trace).toBeVisible();

  await trace.click();
  await expect(page.locator('[data-slot="code-block-content"]')).toContainText('"kind"');
});

test('3. asking about projects renders a project card and three follow-up chips', async ({
  page,
}) => {
  const project = {
    slug: 'alpha',
    title: 'Alpha',
    description: 'Một dự án thử của Hồng Thái.',
    tags: ['web'],
    body: 'Chi tiết dự án Alpha.',
  };

  await page.route('**/api/agent-chat', (route) =>
    fulfillStream(route, [
      { type: 'start' },
      { type: 'start-step' },
      {
        type: 'tool-input-available',
        toolCallId: 'call-projects',
        toolName: 'get_projects',
        input: {},
        // The server ran it: the console must not execute it a second time.
        providerExecuted: true,
      },
      {
        type: 'tool-output-available',
        toolCallId: 'call-projects',
        output: { kind: 'projects', items: [project] },
      },
      { type: 'text-start', id: 'text-projects' },
      {
        type: 'text-delta',
        id: 'text-projects',
        delta: 'Đây là dự án nổi bật của Hồng Thái.',
      },
      { type: 'text-end', id: 'text-projects' },
      { type: 'finish-step' },
      { type: 'finish' },
    ]),
  );

  await openConsole(page);
  await sendPrompt(page, 'Dự án nổi bật nhất?');

  const thread = page.getByLabel('Hội thoại');
  // The card comes from the tool output, after the answer text.
  await expect(thread.getByRole('article')).toHaveCount(1);
  await expect(thread.getByText(project.title)).toBeVisible();

  // Three chips, derived from the last tool that ran (`get_projects`).
  for (const chip of ['Kinh nghiệm của bạn?', 'Có bài blog nào mới?', 'Cách đặt lịch?']) {
    await expect(thread.getByRole('button', { name: chip })).toBeVisible();
  }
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

test('6. thread and pinned composer stay within a readable column', async ({ page }) => {
  await page.route('**/api/agent-chat', (route) =>
    fulfillStream(route, textResponse('Câu trả lời để đo chiều rộng.')),
  );

  await openConsole(page);
  await sendPrompt(page, 'Chào agent');
  await expect(page.getByText('Câu trả lời để đo chiều rộng.')).toBeVisible();

  const MAX_COLUMN = 673; // max-w-2xl (672px) + 1px rounding
  const thread = await page.locator('[data-slot="message-scroller-content"]').boundingBox();
  expect(thread?.width).toBeLessThanOrEqual(MAX_COLUMN);

  const composer = await page.getByRole('form', { name: 'Console lệnh' }).boundingBox();
  expect(composer?.width).toBeLessThanOrEqual(MAX_COLUMN);
});

test('7. scroll-to-bottom button returns a scrolled-up thread to the end', async ({ page }) => {
  const line = 'Dòng nội dung dài để cuộn.';
  await page.route('**/api/agent-chat', (route) =>
    fulfillStream(route, textResponse(Array.from({ length: 200 }, () => line).join('\n\n'))),
  );

  await openConsole(page);
  await sendPrompt(page, 'Chào agent');
  await expect(page.getByText(line).first()).toBeVisible();

  const viewport = page.getByLabel('Hội thoại');
  await viewport.hover();
  await page.mouse.wheel(0, -4000);

  const button = page.getByRole('button', { name: 'Cuộn xuống dưới cùng' });
  await expect(button).toHaveAttribute('data-active', 'true');
  await button.click();

  await expect
    .poll(() => viewport.evaluate((el) => el.scrollHeight - el.scrollTop - el.clientHeight))
    .toBeLessThan(96);
});
