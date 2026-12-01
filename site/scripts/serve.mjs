#!/usr/bin/env node
/**
 * `yarn serve [--port 4173]`: the static export in `out/` (run `yarn build` first), served the way
 * Vercel serves it from the repository's `vercel.json`: its redirects (the old `/guide/…` pages),
 * a trailing slash added to a path without an extension, `index.html` for a folder, `404.html`
 * for a missing page, and byte ranges, which a video player asks for (Safari's will not play a
 * file served without them). Node built-ins only.
 */
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname, extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(SITE, 'out');
const VERCEL = JSON.parse(readFileSync(join(SITE, '../vercel.json'), 'utf8'));
const args = process.argv.slice(2);
const at = args.indexOf('--port');
const PORT = at >= 0 ? Number(args[at + 1]) : 4173;

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.mp4': 'video/mp4',
  '.wasm': 'application/wasm',
  '.pf_meta': 'application/octet-stream',
};

// A vercel.json source (`/guide/:page.html`) as a pattern: each `:name` takes one path segment.
function matcher(source) {
  const names = [];
  const pattern = source
    .replace(/[.+?^${}()|[\]\\]/g, '\\$&')
    .replace(/:(\w+)/g, (_, name) => {
      names.push(name);
      return '([^/]+?)';
    });
  const re = new RegExp(`^${pattern}$`);
  return (path) => {
    const m = re.exec(path);
    return m && Object.fromEntries(names.map((name, i) => [name, m[i + 1]]));
  };
}
const REDIRECTS = (VERCEL.redirects ?? []).map((r) => ({ ...r, match: matcher(r.source) }));

function redirect(res, status, location) {
  res.writeHead(status, { location, 'content-type': 'text/plain' }).end(`${status} ${location}`);
}

createServer((req, res) => {
  let path;
  let query;
  try {
    const url = new URL(req.url, 'http://x');
    path = decodeURIComponent(url.pathname);
    query = url.search;
  } catch {
    res.writeHead(400).end();
    return;
  }
  for (const r of REDIRECTS) {
    const params = r.match(path);
    if (params) {
      const to = r.destination.replace(/:(\w+)/g, (_, name) => params[name]);
      redirect(res, r.statusCode ?? (r.permanent === false ? 307 : 308), to + query);
      return;
    }
  }
  if (VERCEL.trailingSlash && !path.endsWith('/') && !extname(path)) {
    redirect(res, 308, `${path}/${query}`);
    return;
  }
  let file = normalize(join(OUT, path));
  if (file !== OUT && !file.startsWith(OUT + sep)) {
    res.writeHead(403).end();
    return;
  }
  if (existsSync(file) && statSync(file).isDirectory()) {
    file = join(file, 'index.html');
  }
  let status = 200;
  if (!existsSync(file)) {
    status = 404;
    file = join(OUT, '404.html');
  }
  const head = {
    'content-type': TYPES[extname(file)] || 'application/octet-stream',
    'cache-control': 'no-cache',
    'accept-ranges': 'bytes',
  };
  const size = statSync(file).size;
  const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
  if (status === 200 && range && (range[1] || range[2])) {
    const start = range[1] ? +range[1] : Math.max(0, size - +range[2]);
    const end = range[1] && range[2] ? Math.min(+range[2], size - 1) : size - 1;
    if (start > end || start >= size) {
      res.writeHead(416, { 'content-range': `bytes */${size}` }).end();
      return;
    }
    res.writeHead(206, { ...head, 'content-range': `bytes ${start}-${end}/${size}`, 'content-length': end - start + 1 });
    createReadStream(file, { start, end }).pipe(res);
    return;
  }
  res.writeHead(status, { ...head, 'content-length': size });
  createReadStream(file).pipe(res);
}).listen(PORT, () => console.log(`http://localhost:${PORT}/  (${OUT})`));
