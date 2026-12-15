export function postBlockText(block: unknown): string | null {
  if (typeof block === 'string') return block;
  if (block && typeof block === 'object' && 'text' in block && typeof block.text === 'string') {
    return block.text;
  }
  return null;
}
