import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { BookingForm } from "@/components/BookingForm";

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
  it("shows the conflict message when the slot was just booked", async () => {
    render(<BookingForm />);

    fireEvent.click(await screen.findByRole("button", { name: "19:00" }));
    fireEvent.change(screen.getByLabelText("Tên"), { target: { value: "Nguyễn Văn A" } });
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "a@example.com" } });
    fireEvent.click(screen.getByRole("button", { name: "Xác nhận đặt lịch" }));

    expect(await screen.findByText("Slot vừa được đặt, vui lòng chọn giờ khác")).toBeTruthy();
  });
});
