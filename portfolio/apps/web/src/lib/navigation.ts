export const SITE_NAV_REF = 'Dieu huong trang';

export const SECTION_ALIASES: Readonly<Record<string, string>> = {
  home: 'about',
  'trang-chu': 'about',
  about: 'about',
  've-toi': 'about',
  experience: 'experience',
  'kinh-nghiem': 'experience',
  projects: 'projects',
  'du-an': 'projects',
  blog: 'blog',
  'bai-viet': 'blog',
  book: 'book',
  'dat-lich': 'book',
  'how-it-works': 'how-it-works',
  'huong-dan': 'how-it-works',
};

export const REPO_URL = 'https://github.com/thaipham-coder/portfolio';

export const NOTION_PUBLIC_URL =
  'https://app.notion.com/p/43338221278480cc85e3f14ed71df28c?v=43338221278480ab9253000cb2f958c7&source=copy_link';

export const EXTERNAL_LINKS: Readonly<Record<string, string>> = {
  github: REPO_URL,
  notion: NOTION_PUBLIC_URL,
};

/** External names whose URL is only known at runtime, not in `EXTERNAL_LINKS`. */
export const DYNAMIC_EXTERNAL_NAMES: readonly string[] = ['meeting'];

function lookup(map: Readonly<Record<string, string>>, key: string): string | null {
  return Object.prototype.hasOwnProperty.call(map, key) ? map[key] : null;
}

export function resolveSection(input: string): string | null {
  return lookup(SECTION_ALIASES, input);
}

export function externalUrl(name: string): string | null {
  return lookup(EXTERNAL_LINKS, name);
}

/**
 * Whether `name` is a name `/open` may accept: a static link or a dynamic one.
 * `hasOwnProperty` keeps `constructor` and `__proto__` out of the allow-list.
 */
export function isExternalName(name: string): boolean {
  return (
    Object.prototype.hasOwnProperty.call(EXTERNAL_LINKS, name) ||
    DYNAMIC_EXTERNAL_NAMES.includes(name)
  );
}
