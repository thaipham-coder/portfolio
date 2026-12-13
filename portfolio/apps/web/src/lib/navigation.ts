export interface NavItem {
  href: string;
  label: string;
}

export const NAV_ITEMS: readonly NavItem[] = [
  { href: '/', label: 'Trang chu' },
  { href: '/experience', label: 'Kinh nghiem' },
  { href: '/blog', label: 'Blog' },
  { href: '/book', label: 'Dat lich' },
  { href: '/how-it-works', label: 'Cach hoat dong' },
];

export const SITE_NAV_REF = 'Dieu huong trang';

export const NAV_ALIASES: Readonly<Record<string, string>> = {
  home: '/',
  'trang-chu': '/',
  experience: '/experience',
  'kinh-nghiem': '/experience',
  blog: '/blog',
  book: '/book',
  'dat-lich': '/book',
  'how-it-works': '/how-it-works',
  'huong-dan': '/how-it-works',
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

const STATIC_HREFS: ReadonlySet<string> = new Set(NAV_ITEMS.map((item) => item.href));

const SLUG = /^[a-z0-9-]+$/;

const DETAIL_HREF = /^\/(?:blog|projects)\/([^/]+)$/;

function lookup(map: Readonly<Record<string, string>>, key: string): string | null {
  return Object.prototype.hasOwnProperty.call(map, key) ? map[key] : null;
}

export function resolveDestination(input: string): string | null {
  return lookup(NAV_ALIASES, input);
}

export function isRouteHref(href: string): boolean {
  if (STATIC_HREFS.has(href)) {
    return true;
  }
  const match = DETAIL_HREF.exec(href);
  return match !== null && SLUG.test(match[1]);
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
