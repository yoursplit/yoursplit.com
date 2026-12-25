// A username is the first segment of a split's URL (/[username]/[slug]), so it shares the root
// with every top-level route. Keep this list ahead of the routes we have and might add.
const RESERVED = new Set([
  'about',
  'account',
  'admin',
  'api',
  'app',
  'assets',
  'auth',
  'blog',
  'browse',
  'dev',
  'docs',
  'edit',
  'explore',
  'help',
  'home',
  'login',
  'logout',
  'me',
  'new',
  'privacy',
  'search',
  'settings',
  'signin',
  'signup',
  'static',
  'support',
  'terms',
  'today',
  'user',
  'workout',
  'www',
]);

/** Names that lead to someone else's page, kept by hand, mostly against impersonation. Nobody can take one. */
export const REDIRECTS = new Map([['oleg', 'olegpolin']]);

/** 3 to 30 lowercase letters, digits or hyphens, starting and ending with a letter or digit. */
export const isUsername = (s: string) =>
  /^[a-z0-9][a-z0-9-]{1,28}[a-z0-9]$/.test(s) && !RESERVED.has(s) && !REDIRECTS.has(s);

/** "Zoë Okafor" -> "zoe-okafor", "Boden's Split" -> "bodens-split". Used for usernames and split slugs. */
export const slugify = (s: string, max = 60) =>
  s
    .normalize('NFKD')
    .replace(/[\p{M}'’]/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, max)
    .replace(/-+$/, '');
