// Copies the hub's code from the repo root into public/hub/, so the Worker serves the same hub as the static boilerplate.
// Runs before every `wrangler dev` and `wrangler deploy` (see build.command in wrangler.jsonc).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const app = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const root = path.dirname(app), out = path.join(app, 'public', 'hub');
const files = ['index.html', 'app.js', 'guide.js', 'guide.css', 'messaging.js', 'vendor/jszip.min.js', 'vendor/JSZip-LICENSE.md'];
fs.rmSync(out, { recursive: true, force: true });
for (const f of files) { fs.mkdirSync(path.dirname(path.join(out, f)), { recursive: true }); fs.copyFileSync(path.join(root, f), path.join(out, f)); }
console.log('Copied the hub (' + files.join(', ') + ') into public/hub/');
