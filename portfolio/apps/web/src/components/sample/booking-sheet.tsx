'use client';

import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@thaipham-coder/ui/components/sheet';
import { BookingSection } from '@/components/booking-section';

/**
 * Đặt lịch mở trong sheet khi bề mặt mẫu không có section `#book`: agent vẫn
 * giữ khả năng đặt lịch, trang mẫu vẫn sạch.
 */
export function SampleBookingSheet({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
        <SheetHeader>
          <SheetTitle>Đặt lịch</SheetTitle>
        </SheetHeader>
        <BookingSection />
      </SheetContent>
    </Sheet>
  );
}
