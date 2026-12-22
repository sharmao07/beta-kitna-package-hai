/**
 * Local dev + production server.
 *
 *   npm run dev     → Vite middleware + /api/aunty on http://localhost:5173
 *   npm run build   → builds the browser game into dist/
 *   npm start       → serves dist/ + /api/aunty on http://localhost:4173
 *
 * On Vercel, api/aunty.js is deployed as a serverless function and Vite's
 * static build is served from dist/; this file is only for local use.
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { generateAuntyResponse, getProviderConfig } from './api/aunty.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const isProd = process.argv.includes('--prod') || process.env.NODE_ENV === 'production';
const port = Number(process.env.PORT) || (isProd ? 4173 : 5173);

/* Load .env for local development (no dotenv dependency needed). */
function loadDotEnv() {
  const envPath = path.join(__dirname, '.env');
  if (!fs.existsSync(envPath)) return;
  const text = fs.readFileSync(envPath, 'utf8');
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    if (key && process.env[key] === undefined) process.env[key] = value;
  }
}
loadDotEnv();

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.map': 'application/json',
  '.txt': 'text/plain; charset=utf-8',
};

function readJsonBody(req, limit = 32_768) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > limit) {
        reject(Object.assign(new Error('Payload too large'), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(Object.assign(new Error('Invalid JSON'), { status: 400 }));
      }
    });
    req.on('error', reject);
  });
}

async function handleApi(req, res) {
  if (req.method === 'OPTIONS') {
    res.writeHead(204).end();
    return;
  }
  if (req.method === 'GET') {
    const cfg = getProviderConfig();
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(
      JSON.stringify({
        ok: true,
        live: Boolean(cfg),
        engine: cfg ? cfg.type : 'offline',
        model: cfg ? cfg.model : null,
      }),
    );
    return;
  }
  if (req.method !== 'POST') {
    res.writeHead(405, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Use POST' }));
    return;
  }
  try {
    const body = await readJsonBody(req);
    const result = await generateAuntyResponse(body);
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify(result));
  } catch (error) {
    const status = error?.status || 500;
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ error: error?.message || 'Server error' }));
  }
}

/* --------------------------- Production --------------------------- */

function serveStatic(req, res) {
  const distDir = path.join(__dirname, 'dist');
  if (!fs.existsSync(path.join(distDir, 'index.html'))) {
    res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('dist/ not found. Run "npm run build" first.');
    return;
  }
  const urlPath = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  const safeRelative = path.normalize(urlPath).replace(/^(\.\.[/\\])+/, '');
  let filePath = path.join(distDir, safeRelative);
  if (urlPath === '/' || !path.extname(filePath)) filePath = path.join(distDir, 'index.html');
  if (!filePath.startsWith(distDir)) {
    res.writeHead(403).end('Forbidden');
    return;
  }
  fs.readFile(filePath, (err, data) => {
    if (err) {
      // SPA fallback for non-file routes.
      fs.readFile(path.join(distDir, 'index.html'), (fallbackErr, html) => {
        if (fallbackErr) {
          res.writeHead(404).end('Not found');
          return;
        }
        res.writeHead(200, { 'Content-Type': MIME['.html'] });
        res.end(html);
      });
      return;
    }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream' });
    res.end(data);
  });
}

/* ------------------------------ Dev ------------------------------- */

async function start() {
  /* Note: the dev server's Vite import is dynamic so production never needs Vite. */
  let vite = null;
  if (!isProd) {
    const { createServer } = await import('vite');
    vite = await createServer({
      root: __dirname,
      server: { middlewareMode: true },
      appType: 'spa',
    });
  }

  const server = http.createServer(async (req, res) => {
    const pathname = new URL(req.url, 'http://localhost').pathname;
    if (pathname === '/api/aunty' || pathname === '/api/aunty/') {
      await handleApi(req, res);
      return;
    }
    if (isProd) {
      serveStatic(req, res);
      return;
    }
    vite.middlewares(req, res, (err) => {
      if (err) {
        res.writeHead(500, { 'Content-Type': 'text/plain' });
        res.end(String(err));
      }
    });
  });

  server.listen(port, '0.0.0.0', () => {
    const cfg = getProviderConfig();
    const aiLine = cfg
      ? `AI relatives: LIVE (${cfg.type} / ${cfg.model})`
      : 'AI relatives: offline comedy engine (set GEMINI_API_KEY, OPENAI_API_KEY or GROQ_API_KEY for live LLM)';
    console.log(`\n  💅 Beta, Kitna Package Hai?`);
    console.log(`  ➜  Local:   http://localhost:${port}`);
    console.log(`  ➜  Mode:    ${isProd ? 'production build' : 'dev'}`);
    console.log(`  ➜  ${aiLine}\n`);
  });
}

start().catch((error) => {
  console.error(error);
  process.exit(1);
});
