import { rmSync, mkdirSync, cpSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';

const root = fileURLToPath(new URL('..', import.meta.url));
const site = fileURLToPath(new URL('../site', import.meta.url));
const dist = fileURLToPath(new URL('../dist', import.meta.url));

rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });
cpSync(site, dist, { recursive: true, filter: (src) => !/[\\/]_kaynak([\\/]|$)/.test(src) });

// Yönetim paneli (React + Vite) → dist/yonetim
execSync('npx vite build --config panel/vite.config.js', { cwd: root, stdio: 'inherit' });
console.log('Derleme tamam: dist/');
