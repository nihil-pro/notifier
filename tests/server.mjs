import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const types = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
};

createServer(async (req, res) => {
  const pathname = normalize(decodeURIComponent(new URL(req.url, 'http://localhost').pathname))
    .replace(/^(\.\.[/\\])+/, '');
  try {
    const data = await readFile(join(root, pathname));
    res.writeHead(200, { 'content-type': types[extname(pathname)] ?? 'application/octet-stream' });
    res.end(data);
  } catch {
    res.writeHead(404);
    res.end('not found');
  }
}).listen(4173);
