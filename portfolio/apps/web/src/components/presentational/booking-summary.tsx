import type { Slot } from "@thaipham-coder/scheduling";
import { formatDay } from "@/lib/format-day";

export interface BookingSummaryProps {
  date: string;
  slots: Slot[];
  timezone: string;
  error?: string;
  slotsLoading?: boolean;
  /** Start of the slot currently chosen in the draft, if any. */
  selectedStart?: string;
  /**
   * Makes the available slots selectable chips. Omitted on read-only cards
   * (the agent answer), which render the slots as plain text.
   */
  onSelectSlot?: (start: string) => void;
  onOpenBooking?: () => void;
}

function formatTime(iso: string, timezone: string): string {
  return new Intl.DateTimeFormat("vi-VN", {
    timeZone: timezone,
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

function chipClassName(isSelected: boolean, available: boolean): string {
  return [
    "rounded-full border px-4 py-2 text-sm",
    isSelected
      ? "border-primary bg-primary text-primary-foreground"
      : "border-input text-foreground",
    available ? "" : "border-border text-muted-foreground line-through",
  ].join(" ");
}

/**
 * Read-only booking summary: the chosen day, the free slots and the loading or
 * error line. It never submits a booking; its button only asks the page to
 * open the booking form, and its slots are only selectable when the parent
 * passes `onSelectSlot`.
 */
export function BookingSummary({
  date,
  slots,
  timezone,
  error,
  slotsLoading = false,
  selectedStart,
  onSelectSlot,
  onOpenBooking,
}: BookingSummaryProps) {
  return (
    <div className="flex flex-col gap-8">
      <dl className="grid gap-4 text-sm sm:grid-cols-2">
        <div className="flex flex-col gap-1">
          <dt className="font-medium text-foreground">Ngày</dt>
          <dd className="text-muted-foreground">
            {date ? formatDay(date) : "Chưa chọn"}
          </dd>
        </div>
      </dl>

      <section className="flex flex-col gap-4">
        <span className="text-sm font-medium text-foreground">
          Khung giờ trống ({timezone})
        </span>

        {slotsLoading ? (
          <p className="text-sm text-muted-foreground">Đang tải khung giờ trống…</p>
        ) : null}
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}

        {!slotsLoading && !error && slots.length > 0 ? (
          <ul className="flex flex-wrap gap-2">
            {slots.map((slot) => {
              const isSelected = selectedStart === slot.start;
              const className = chipClassName(isSelected, slot.available);
              const label = formatTime(slot.start, timezone);

              return (
                <li key={slot.start}>
                  {onSelectSlot && slot.available ? (
                    <button
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => onSelectSlot(slot.start)}
                      className={className}
                    >
                      {label}
                    </button>
                  ) : (
                    <span className={className}>{label}</span>
                  )}
                </li>
              );
            })}
          </ul>
        ) : null}

        {!slotsLoading && !error && slots.length === 0 ? (
          <p className="text-sm text-muted-foreground">Ngày này chưa có khung giờ trống.</p>
        ) : null}
      </section>

      {onOpenBooking ? (
        <button
          type="button"
          onClick={onOpenBooking}
          className="self-start rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          Mở form đặt lịch
        </button>
      ) : null}
    </div>
  );
}
