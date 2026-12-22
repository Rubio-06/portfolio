import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PUBLIC_ASSETS_URL } from 'astro:env/client';

const cache = new Map<string, string>();

/**
 * Address of a file of public/assets. PUBLIC_ASSETS_URL points to the dedicated file server
 * (see cdn/); left empty, the site serves its own copy. The hash lets browsers keep files for a year.
 */
export const asset = (path: string): string => {
  const known = cache.get(path);
  if (known) return known;
  const content = readFileSync(join(process.cwd(), 'public/assets', path));
  const hash = createHash('sha256').update(content).digest('hex').slice(0, 10);
  const address = `${PUBLIC_ASSETS_URL.replace(/\/+$/, '')}/assets/${path}?v=${hash}`;
  cache.set(path, address);
  return address;
};
