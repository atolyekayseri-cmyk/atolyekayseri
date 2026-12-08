// Statik siteyi dist/ klasörüne kopyalar (_kaynak gibi yayına gitmeyecek klasörler hariç).
import { cpSync, rmSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });
cpSync(join(root, 'site'), dist, {
  recursive: true,
  filter: (src) => !/[\\/]_kaynak([\\/]|$)/.test(src),
});
console.log('Site dist/ klasörüne kopyalandı.');
