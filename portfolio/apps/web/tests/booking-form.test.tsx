import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createAgent } from "@ui-sdk/react/agent";
import { BookingForm } from "@/components/BookingForm";
import { BookingSection } from "@/components/booking-section";
import { getMeetingUrl, setMeetingUrl } from "@/lib/meeting-url";

// BookingSection uses the app router to navigate for an agent's `open` action;
// jsdom renders it without a router, so provide the one method it calls.
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

const SLOT = {
  start: "2026-12-14T12:00:00.000Z",
  end: "2026-12-14T12:30:00.000Z",
  available: true,
};

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

beforeEach(() => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);

      if (url.startsWith("/api/availability")) {
        return jsonResponse({
          slots: [
            SLOT,
            { ...SLOT, start: "2026-12-14T12:30:00.000Z", end: "2026-12-14T13:00:00.000Z", available: false },
          ],
        });
      }

      if (url === "/api/book") {
        return jsonResponse({ error: "Slot vừa được đặt, vui lòng chọn giờ khác" }, 409);
      }

      throw new Error(`Unexpected fetch: ${url}`);
    }),
  );
});

afterEach(() => {
  cleanup();
  setMeetingUrl(null);
  vi.unstubAllGlobals();
});

describe("BookingForm", () => {
  it("hiển thị draft prefill từ ngoài, không có control nhập", () => {
    render(
      <BookingForm
        value={{ date: "2026-12-14", slotStart: null, name: "A", email: "a@example.com", notes: "" }}
        onValueChange={vi.fn()}
      />,
    );

    expect(screen.getByText("A")).toBeTruthy();
    expect(screen.getByText("a@example.com")).toBeTruthy();
    expect(screen.queryAllByRole("textbox")).toHaveLength(0);
    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });

  it("shows the conflict message when the slot was just booked", async () => {
    const agent = createAgent();
    const { container } = render(<BookingSection />);

    expect(await screen.findByText("19:00")).toBeTruthy();

    const result = await agent.act({
      steps: [
        { ref: "Đặt lịch", action: "setTime", args: ["19:00"] },
        { ref: "Đặt lịch", action: "setName", args: ["Nguyễn Văn A"] },
        { ref: "Đặt lịch", action: "setEmail", args: ["a@example.com"] },
      ],
    });
    expect(result.ok).toBe(true);

    fireEvent.submit(container.querySelector("form") as HTMLFormElement);

    expect(await screen.findByText("Slot vừa được đặt, vui lòng chọn giờ khác")).toBeTruthy();
  });

  it("chặn submit khi email sai, không gọi fetch", () => {
    const fetchMock = vi.mocked(fetch);
    const { container } = render(
      <BookingForm
        value={{ date: "2026-12-14", slotStart: SLOT.start, name: "A", email: "not-an-email", notes: "" }}
        onValueChange={vi.fn()}
        slots={[SLOT]}
      />,
    );

    fireEvent.submit(container.querySelector("form") as HTMLFormElement);

    expect(screen.getByText("Invalid email.")).toBeTruthy();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("chỉ gửi một POST khi submit bị kích hoạt hai lần trong lúc đang gửi", async () => {
    let resolveBook: ((response: Response) => void) | undefined;
    const bookFetch = vi.fn(
      () =>
        new Promise<Response>((resolve) => {
          resolveBook = resolve;
        }),
    );

    vi.stubGlobal(
      "fetch",
      vi.fn((input: RequestInfo | URL) => {
        if (String(input) === "/api/book") return bookFetch();
        throw new Error(`Unexpected fetch: ${String(input)}`);
      }),
    );

    const { container } = render(
      <BookingForm
        value={{ date: "2026-12-14", slotStart: SLOT.start, name: "A", email: "a@example.com", notes: "" }}
        onValueChange={vi.fn()}
        slots={[SLOT]}
      />,
    );

    const form = container.querySelector("form");
    if (!form) throw new Error("form missing");

    // Submitting the form twice is what a double click or requestSubmit does.
    fireEvent.submit(form);
    fireEvent.submit(form);

    expect(bookFetch).toHaveBeenCalledTimes(1);

    resolveBook?.(jsonResponse({ booking: { start: SLOT.start, end: SLOT.end }, ics: "BEGIN:VCALENDAR" }));
    expect(await screen.findByText("Đã đặt lịch thành công")).toBeTruthy();
  });

  it("xóa ngày thì xóa luôn khung giờ cũ", async () => {
    const agent = createAgent();
    render(<BookingSection />);

    expect(await screen.findByText("19:00")).toBeTruthy();

    await agent.act({ steps: [{ ref: "Đặt lịch", action: "setDate", args: [""] }] });

    expect(screen.queryByText("19:00")).toBeNull();
    expect(screen.getByText("Ngày này chưa có khung giờ trống.")).toBeTruthy();
  });

  it("lưu link cuộc họp cho /open meeting, reset xóa draft lẫn link rồi đặt lại được", async () => {
    const MEETING_URL = "https://meet.example/x";

    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.startsWith("/api/availability")) return jsonResponse({ slots: [SLOT] });
        if (url === "/api/book") {
          return jsonResponse({
            booking: { start: SLOT.start, end: SLOT.end, meetingUrl: MEETING_URL },
            ics: "BEGIN:VCALENDAR",
          });
        }
        throw new Error(`Unexpected fetch: ${url}`);
      }),
    );

    const agent = createAgent();
    const { container } = render(<BookingSection />);

    expect(await screen.findByText("19:00")).toBeTruthy();

    async function book(name: string, email: string) {
      await agent.act({
        steps: [
          { ref: "Đặt lịch", action: "setTime", args: ["19:00"] },
          { ref: "Đặt lịch", action: "setName", args: [name] },
          { ref: "Đặt lịch", action: "setEmail", args: [email] },
        ],
      });
      fireEvent.submit(container.querySelector("form") as HTMLFormElement);
      expect(await screen.findByText("Đã đặt lịch thành công")).toBeTruthy();
    }

    await book("A", "a@example.com");
    expect(screen.getByText(MEETING_URL)).toBeTruthy();
    expect(screen.getByText("/open meeting")).toBeTruthy();
    expect(getMeetingUrl()).toBe(MEETING_URL);

    const reset = await agent.act({ steps: [{ ref: "Đặt lịch", action: "reset" }] });

    expect(reset.ok).toBe(true);
    expect(screen.queryByText("Đã đặt lịch thành công")).toBeNull();
    expect(getMeetingUrl()).toBeNull();
    // The parent draft is back to EMPTY_DRAFT: no date, no name, no email.
    expect(screen.getAllByText("Chưa chọn").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Chưa nhập").length).toBeGreaterThan(0);

    await agent.act({ steps: [{ ref: "Đặt lịch", action: "setDate", args: ["2026-12-14"] }] });
    expect(await screen.findByText("19:00")).toBeTruthy();
    await book("B", "b@example.com");
    expect(screen.getByText(MEETING_URL)).toBeTruthy();
  });

  it("reset đưa form trở lại sau khi đặt lịch thành công", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.startsWith("/api/availability")) return jsonResponse({ slots: [SLOT] });
        if (url === "/api/book") {
          return jsonResponse({
            booking: { start: SLOT.start, end: SLOT.end },
            ics: "BEGIN:VCALENDAR",
          });
        }
        throw new Error(`Unexpected fetch: ${url}`);
      }),
    );

    const agent = createAgent();
    const { container } = render(<BookingSection />);

    expect(await screen.findByText("19:00")).toBeTruthy();
    await agent.act({
      steps: [
        { ref: "Đặt lịch", action: "setTime", args: ["19:00"] },
        { ref: "Đặt lịch", action: "setName", args: ["A"] },
        { ref: "Đặt lịch", action: "setEmail", args: ["a@example.com"] },
      ],
    });

    fireEvent.submit(container.querySelector("form") as HTMLFormElement);
    expect(await screen.findByText("Đã đặt lịch thành công")).toBeTruthy();

    const result = await agent.act({ steps: [{ ref: "Đặt lịch", action: "reset" }] });

    expect(result.ok).toBe(true);
    expect(screen.queryByText("Đã đặt lịch thành công")).toBeNull();
    expect(container.querySelector("form")).not.toBeNull();
  });
});
