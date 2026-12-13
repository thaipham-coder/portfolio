import type { Metadata } from "next";
import { SectionHeading } from "@thaipham-coder/ui/components/SectionHeading";
import { BookingSection } from "@/components/booking-section";
import { availability } from "@/config/availability";

export const metadata: Metadata = {
  title: "Đặt lịch",
  description:
    "Đặt lịch trò chuyện với Phạm Hồng Thái: chọn khung giờ trống theo lịch làm việc và nhận file .ics sau khi xác nhận.",
};

export default function BookPage() {
  return (
    <div className="flex flex-col gap-10 py-16">
      <SectionHeading
        eyebrow="Đặt lịch"
        title="Chọn giờ trò chuyện"
        description={`Mỗi ngày ${availability.startHour}:00–${availability.endHour}:00 (${availability.timezone}), khung ${availability.slotMinutes} phút. Khung giờ trống được đồng bộ trực tiếp từ Cal.com; sau khi xác nhận bạn nhận được file .ics để thêm vào lịch.`}
      />
      <BookingSection />
    </div>
  );
}
