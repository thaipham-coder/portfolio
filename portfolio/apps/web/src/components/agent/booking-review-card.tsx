import { Button } from '@thaipham-coder/ui/components/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@thaipham-coder/ui/components/card';
import type { BookingReviewFields } from '@/agent/console-parser';

/** One labelled row of the review; long values wrap instead of clipping. */
function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="break-words">{value}</dd>
    </div>
  );
}

/**
 * The booking details the model collected, shown for the person to confirm
 * before anything is filled into the form or submitted. "Đồng ý" is the only
 * way to set the session's booking flag; "Chỉnh sửa" sends the model back to
 * ask for the missing or wrong fields.
 */
export function BookingReviewCard({
  fields,
  onConfirm,
  onEdit,
}: {
  fields: BookingReviewFields;
  onConfirm: () => void;
  onEdit: () => void;
}) {
  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle>Xem lại thông tin đặt lịch</CardTitle>
        <CardDescription>Kiểm tra trước khi mình điền vào form đặt lịch.</CardDescription>
      </CardHeader>
      <CardContent>
        <dl className="grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
          <Field label="Ngày" value={fields.date} />
          <Field label="Giờ" value={fields.time} />
          <Field label="Tên" value={fields.name} />
          <Field label="Email" value={fields.email} />
          {fields.notes ? <Field label="Ghi chú" value={fields.notes} /> : null}
        </dl>
      </CardContent>
      <CardFooter className="justify-end gap-2 border-t-0 bg-transparent">
        <Button type="button" variant="outline" size="sm" onClick={onEdit}>
          Chỉnh sửa
        </Button>
        <Button type="button" size="sm" onClick={onConfirm}>
          Đồng ý
        </Button>
      </CardFooter>
    </Card>
  );
}
