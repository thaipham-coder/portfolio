export function postBlockText(block: unknown): string | null {
  if (typeof block === 'string') return block;
  if (block && typeof block === 'object') {
    if ('text' in block && typeof block.text === 'string') {
      return block.text;
    }
    if (
      'type' in block &&
      block.type === 'image' &&
      'alt' in block &&
      typeof block.alt === 'string'
    ) {
      return block.alt;
    }
  }
  return null;
}

/** The CDN image of a Notion image block, ready for an `<img>`. */
export function postBlockImage(block: unknown): { src: string; alt: string } | null {
  if (
    block &&
    typeof block === 'object' &&
    'type' in block &&
    block.type === 'image' &&
    'src' in block &&
    typeof block.src === 'string'
  ) {
    const alt = 'alt' in block && typeof block.alt === 'string' ? block.alt : '';
    return { src: block.src, alt };
  }
  return null;
}
