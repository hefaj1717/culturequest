#!/usr/bin/env node
// Rotating entrance QR on a laptop, until the organizer panel exists (stage 9).
//
//   pnpm qr:test                                   # apps/mobile/.env (local Supabase)
//   pnpm qr:test -- --env apps/mobile/.env.cloud   # the dev project in the cloud
//
// Serves scripts/qr-test.html on http://localhost:5174 (this computer only). The page signs in
// as an organizer or admin and asks Postgres for the current code every 30 s; this server only
// turns the code into an SVG. It reads public values only (Supabase URL, anon key, Turnstile
// site key) – never a service_role key.

import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 5174;
// Cloudflare's always-passing test key, as in the app's development builds.
const TURNSTILE_TEST_SITE_KEY = '1x00000000000000000000AA';

const envFlag = process.argv.indexOf('--env');
const envPath = resolve(root, envFlag > -1 ? process.argv[envFlag + 1] : 'apps/mobile/.env');

function readEnv(path) {
  const values = {};
  for (const line of readFileSync(path, 'utf8').split('\n')) {
    const match = /^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/.exec(line);
    if (match) values[match[1]] = match[2].replace(/^["']|["']$/g, '');
  }
  return values;
}

const env = readEnv(envPath);
const config = {
  supabaseUrl: env.EXPO_PUBLIC_SUPABASE_URL ?? '',
  anonKey: env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '',
  turnstileSiteKey: env.EXPO_PUBLIC_TURNSTILE_SITE_KEY || TURNSTILE_TEST_SITE_KEY,
};
if (!config.supabaseUrl || !config.anonKey) {
  console.error(`Missing EXPO_PUBLIC_SUPABASE_URL or EXPO_PUBLIC_SUPABASE_ANON_KEY in ${envPath}`);
  process.exit(1);
}

// `qrcode` comes with react-native-qrcode-svg (apps/mobile).
const QRCode = createRequire(resolve(root, 'apps/mobile/package.json'))('qrcode');
const page = readFileSync(resolve(root, 'scripts/qr-test.html'), 'utf8').replace(
  '/*CONFIG*/ null',
  // `<` escaped so nothing in the values can close the script tag.
  JSON.stringify(config).replace(/</g, '\\u003c'),
);

const server = createServer(async (request, response) => {
  const url = new URL(request.url ?? '/', `http://localhost:${PORT}`);
  if (url.pathname === '/') {
    response.writeHead(200, {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'no-store',
      'referrer-policy': 'no-referrer',
    });
    response.end(page);
    return;
  }
  if (url.pathname === '/qr.svg') {
    const text = url.searchParams.get('text') ?? '';
    if (!text || text.length > 200) {
      response.writeHead(400).end();
      return;
    }
    const svg = await QRCode.toString(text, {
      type: 'svg',
      errorCorrectionLevel: 'M',
      margin: 2,
      color: { dark: '#000000', light: '#FFFFFF' },
    });
    response.writeHead(200, { 'content-type': 'image/svg+xml', 'cache-control': 'no-store' });
    response.end(svg);
    return;
  }
  response.writeHead(404).end();
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`QR test page: http://localhost:${PORT}  (Supabase: ${config.supabaseUrl})`);
  console.log('Stop with Ctrl+C.');
});
