import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { BookingForm } from "@/components/BookingForm";
import { BookingSection } from "@/components/booking-section";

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
  vi.unstubAllGlobals();
});

describe("BookingForm", () => {
  it("prefill từ ngoài và báo thay đổi qua onValueChange", () => {
    const onValueChange = vi.fn();
    render(
      <BookingForm
        value={{ date: "2026-12-14", slotStart: null, name: "A", email: "a@example.com", notes: "" }}
        onValueChange={onValueChange}
      />,
    );
    expect((screen.getByLabelText("Tên") as HTMLInputElement).value).toBe("A");
    fireEvent.change(screen.getByLabelText("Tên"), { target: { value: "B" } });
    expect(onValueChange).toHaveBeenCalledWith(expect.objectContaining({ name: "B" }));
  });

  it("shows the conflict message when the slot was just booked", async () => {
    render(<BookingSection />);

    fireEvent.click(await screen.findByRole("button", { name: "19:00" }));
    fireEvent.change(screen.getByLabelText("Tên"), { target: { value: "Nguyễn Văn A" } });
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "a@example.com" } });
    fireEvent.click(screen.getByRole("button", { name: "Xác nhận đặt lịch" }));

    expect(await screen.findByText("Slot vừa được đặt, vui lòng chọn giờ khác")).toBeTruthy();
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
    render(<BookingSection />);

    expect(await screen.findByRole("button", { name: "19:00" })).toBeTruthy();

    fireEvent.change(screen.getByLabelText("Chọn ngày"), { target: { value: "" } });

    expect(screen.queryByRole("button", { name: "19:00" })).toBeNull();
    expect(screen.getByText("Ngày này chưa có khung giờ trống.")).toBeTruthy();
  });
});
