import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { BookingForm } from "@/components/BookingForm";
import { BookingSection } from "@/components/booking-section";
import { BookingSummary } from "@/components/presentational/booking-summary";
import { getMeetingUrl, setMeetingUrl } from "@/lib/meeting-url";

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

describe("BookingSummary", () => {
  it("never calls /api/book", () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    render(<BookingSummary date="2026-12-17" slots={[SLOT]} timezone="Asia/Ho_Chi_Minh" />);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("chỉ gọi onOpenBooking khi bấm nút, không gọi /api/book", () => {
    const onOpenBooking = vi.fn();
    render(
      <BookingSummary
        date="2026-12-17"
        slots={[SLOT]}
        timezone="Asia/Ho_Chi_Minh"
        onOpenBooking={onOpenBooking}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /mở form đặt lịch/i }));

    expect(onOpenBooking).toHaveBeenCalledTimes(1);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("không render nút khi không có onOpenBooking", () => {
    render(<BookingSummary date="2026-12-17" slots={[]} timezone="Asia/Ho_Chi_Minh" />);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("đánh dấu khung giờ đang chọn bằng style của chip gốc", () => {
    const other = {
      ...SLOT,
      start: "2026-12-14T12:30:00.000Z",
      end: "2026-12-14T13:00:00.000Z",
    };
    render(
      <BookingSummary
        date="2026-12-17"
        slots={[SLOT, other]}
        timezone="Asia/Ho_Chi_Minh"
        selectedStart={SLOT.start}
      />,
    );

    const selected = screen.getByText("19:00");
    expect(selected.className).toContain("bg-primary");
    expect(selected.className).toContain("text-primary-foreground");
    expect(screen.getByText("19:30").className).not.toContain("bg-primary");
  });

  it("chọn được khung giờ trống qua onSelectSlot, khung đã kín thì không", () => {
    const onSelectSlot = vi.fn();
    const busy = {
      ...SLOT,
      start: "2026-12-14T12:30:00.000Z",
      end: "2026-12-14T13:00:00.000Z",
      available: false,
    };
    render(
      <BookingSummary
        date="2026-12-17"
        slots={[SLOT, busy]}
        timezone="Asia/Ho_Chi_Minh"
        onSelectSlot={onSelectSlot}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "19:00" }));

    expect(onSelectSlot).toHaveBeenCalledWith(SLOT.start);
    expect(screen.queryByRole("button", { name: "19:30" })).toBeNull();
  });

  it("hiện dòng đang tải và dòng lỗi giống BookingForm", () => {
    const { rerender } = render(
      <BookingSummary date="2026-12-17" slots={[]} timezone="Asia/Ho_Chi_Minh" slotsLoading />,
    );
    expect(screen.getByText("Đang tải khung giờ trống…")).toBeTruthy();

    rerender(
      <BookingSummary
        date="2026-12-17"
        slots={[]}
        timezone="Asia/Ho_Chi_Minh"
        error="Không tải được khung giờ trống. Vui lòng thử lại."
      />,
    );
    expect(screen.getByRole("alert").textContent).toBe(
      "Không tải được khung giờ trống. Vui lòng thử lại.",
    );
  });
});

describe("BookingForm", () => {
  it("hiển thị draft từ ngoài trong các input và báo thay đổi lên cha", () => {
    const onValueChange = vi.fn();
    render(
      <BookingForm
        value={{ date: "2026-12-14", slotStart: null, name: "A", email: "a@example.com", notes: "Ghi chú" }}
        onValueChange={onValueChange}
      />,
    );

    expect((screen.getByLabelText("Tên") as HTMLInputElement).value).toBe("A");
    expect((screen.getByLabelText("Email") as HTMLInputElement).value).toBe("a@example.com");
    expect((screen.getByLabelText("Ghi chú") as HTMLTextAreaElement).value).toBe("Ghi chú");

    fireEvent.change(screen.getByLabelText("Tên"), { target: { value: "B" } });
    expect(onValueChange).toHaveBeenCalledWith(expect.objectContaining({ name: "B" }));

    fireEvent.change(screen.getByLabelText("Chọn ngày"), { target: { value: "2026-12-15" } });
    expect(onValueChange).toHaveBeenCalledWith(
      expect.objectContaining({ date: "2026-12-15", slotStart: null }),
    );
  });

  it("shows the conflict message when the slot was just booked", async () => {
    const { container } = render(
      <BookingForm
        value={{ date: "2026-12-14", slotStart: SLOT.start, name: "A", email: "a@example.com", notes: "" }}
        onValueChange={vi.fn()}
        slots={[SLOT]}
      />,
    );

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

  it("lưu link cuộc họp sau khi đặt lịch thành công", async () => {
    const MEETING_URL = "https://meet.example/x";

    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        jsonResponse({
          booking: { start: SLOT.start, end: SLOT.end, meetingUrl: MEETING_URL },
          ics: "BEGIN:VCALENDAR",
        }),
      ),
    );

    const { container } = render(
      <BookingForm
        value={{ date: "2026-12-14", slotStart: SLOT.start, name: "A", email: "a@example.com", notes: "" }}
        onValueChange={vi.fn()}
        slots={[SLOT]}
      />,
    );

    fireEvent.submit(container.querySelector("form") as HTMLFormElement);

    expect(await screen.findByText("Đã đặt lịch thành công")).toBeTruthy();
    expect(screen.getByText(MEETING_URL)).toBeTruthy();
    expect(getMeetingUrl()).toBe(MEETING_URL);
  });
});

describe("BookingSection", () => {
  it("tải khung giờ trống và hiện slot", async () => {
    render(<BookingSection />);
    expect(await screen.findByText("19:00")).toBeTruthy();
  });

  it("đặt lịch được từ draft rỗng: chọn slot, nhập tên/email rồi gửi", async () => {
    let bookBody: unknown;
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);

      if (url.startsWith("/api/availability")) return jsonResponse({ slots: [SLOT] });

      if (url === "/api/book") {
        bookBody = JSON.parse(String(init?.body));
        return jsonResponse({
          booking: { start: SLOT.start, end: SLOT.end },
          ics: "BEGIN:VCALENDAR",
        });
      }

      throw new Error(`Unexpected fetch: ${url}`);
    });
    vi.stubGlobal("fetch", fetchMock);

    const { container } = render(<BookingSection />);

    fireEvent.click(await screen.findByRole("button", { name: "19:00" }));
    fireEvent.change(screen.getByLabelText("Tên"), { target: { value: "Nguyễn Văn A" } });
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "a@example.com" } });
    fireEvent.submit(container.querySelector("form") as HTMLFormElement);

    expect(await screen.findByText("Đã đặt lịch thành công")).toBeTruthy();
    expect(bookBody).toMatchObject({
      slotStart: SLOT.start,
      slotEnd: SLOT.end,
      name: "Nguyễn Văn A",
      email: "a@example.com",
    });
  });
});
