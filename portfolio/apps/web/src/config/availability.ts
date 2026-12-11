import type { Availability } from "@thaipham-coder/scheduling";

/**
 * Working hours rendered on the site and used to configure the Cal.com
 * event type: every day of the week, 19:00-23:00 Asia/Ho_Chi_Minh.
 */
export const availability: Availability = {
  timezone: "Asia/Ho_Chi_Minh",
  workdays: [0, 1, 2, 3, 4, 5, 6],
  startHour: 19,
  endHour: 23,
  slotMinutes: 30,
  bufferMinutes: 15,
};
