// Tiny static server for local play: bun serve.ts, then open the printed URL.
import { join, normalize } from 'node:path';

const root = join(import.meta.dir, 'game');
const types: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
};

const server = Bun.serve({
  port: 8080,
  async fetch(req) {
    const url = new URL(req.url);
    const path = normalize(url.pathname === '/' ? '/index.html' : url.pathname);
    if (path.includes('..')) return new Response('Forbidden', { status: 403 });
    const file = Bun.file(join(root, path));
    if (!(await file.exists())) return new Response('Not found', { status: 404 });
    const ext = path.slice(path.lastIndexOf('.'));
    return new Response(file, {
      headers: { 'content-type': types[ext] || 'application/octet-stream' },
    });
  },
});

console.log(`EMBERWICK serving game/ at http://localhost:${server.port}/ (Ctrl+C to stop)`);
