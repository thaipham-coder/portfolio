import { Badge } from '@thaipham-coder/ui/components/badge';
import { Card, CardContent } from '@thaipham-coder/ui/components/card';
import { Item, ItemContent, ItemTitle } from '@thaipham-coder/ui/components/item';
import type { ChatPartLike } from './types';

/** Tools with something worth summarising; anything else stays a bare Trace line. */
const CARD_TOOLS = new Set([
  'snapshot',
  'query',
  'go',
  'open',
  'theme',
  'filter',
  'book',
  'book_submit',
]);

type CardLine = { label: string; detail?: string };

/** One string field of a tool input, or '' when the model sent another shape. */
function field(input: unknown, key: string): string {
  if (typeof input !== 'object' || input === null) return '';
  const value = (input as Record<string, unknown>)[key];
  return typeof value === 'string' ? value : '';
}

/**
 * The one-line summary of a tool call: what it did, plus the input that says
 * where or with what. Outputs are formatted strings/JSON, so they are not
 * parsed here; the Trace below the card keeps the full output.
 */
function cardLine(toolName: string, input: unknown): CardLine {
  switch (toolName) {
    case 'snapshot':
      return { label: 'Trang hiện tại', detail: 'Đã chụp' };
    case 'query':
      return { label: 'Tìm component', detail: field(input, 'text') || undefined };
    case 'go':
      return { label: 'Mở trang', detail: field(input, 'destination') || undefined };
    case 'open':
      return { label: 'Mở liên kết', detail: field(input, 'name') || undefined };
    case 'theme':
      return { label: 'Giao diện', detail: field(input, 'value') || undefined };
    case 'filter':
      return { label: 'Lọc dự án', detail: field(input, 'tag') || undefined };
    case 'book': {
      const detail = [field(input, 'action'), field(input, 'value')].filter(Boolean).join(' ');
      return { label: 'Đặt lịch', detail: detail || undefined };
    }
    case 'book_submit':
      return { label: 'Gửi đặt lịch', detail: 'Đã gửi' };
    default:
      return { label: toolName };
  }
}

/**
 * A compact summary under an executed tool: one Card row for the tools that
 * have a card, nothing for the rest. Approval requests stay an Item without
 * Approve/Deny buttons; the AlertDialog is the only gate.
 */
export function ToolCard({ part }: { part: ChatPartLike }) {
  if (part.state === 'approval-requested') {
    return (
      <Item variant="muted" size="sm">
        <ItemContent>
          <ItemTitle>Chờ xác nhận</ItemTitle>
        </ItemContent>
      </Item>
    );
  }

  if (part.state !== 'output-available' || !part.toolName || !CARD_TOOLS.has(part.toolName)) {
    return null;
  }

  const line = cardLine(part.toolName, part.input);

  return (
    <Card size="sm">
      <CardContent className="flex items-center gap-2">
        <Badge variant="outline" className="shrink-0">
          {line.label}
        </Badge>
        {line.detail ? (
          <span className="truncate text-xs text-muted-foreground">{line.detail}</span>
        ) : null}
      </CardContent>
    </Card>
  );
}
