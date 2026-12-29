// Global maintenance mode (Vercel Routing Middleware).
// Fail-closed: the site is blocked unless MAINTENANCE_MODE is exactly "false".
// Set MAINTENANCE_MODE=false in the Vercel project environment variables and redeploy
// to restore the site; set it to true (or remove it) and redeploy to block it again.

export const config = { runtime: 'nodejs' };

const RETRY_AFTER_SECONDS = '3600';

// Only the files the maintenance page needs. Exact, case-sensitive match.
const ALLOWED_ASSETS = new Set([
  '/assets/pinkies-logo.png',
  '/assets/fonts/outfit-latin-700-normal.woff2',
  '/assets/fonts/dm-sans-latin-400-normal.woff2',
]);

const PAGE = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Pinkies</title>
<link rel="icon" href="/assets/pinkies-logo.png" type="image/png">
<style>
@font-face{font-family:'Outfit';font-style:normal;font-weight:700;font-display:swap;src:url('/assets/fonts/outfit-latin-700-normal.woff2') format('woff2')}
@font-face{font-family:'DM Sans';font-style:normal;font-weight:400;font-display:swap;src:url('/assets/fonts/dm-sans-latin-400-normal.woff2') format('woff2')}
*{box-sizing:border-box}
html,body{height:100%;margin:0;background:#fff}
body{display:flex;align-items:center;justify-content:center;min-height:100vh;min-height:100dvh;padding:24px;font-family:'DM Sans',system-ui,-apple-system,'Segoe UI',sans-serif;color:#1d1a1d;text-align:center;-webkit-font-smoothing:antialiased}
main{width:100%;max-width:560px}
img{display:block;width:min(280px,70vw);height:auto;margin:0 auto 40px}
h1{font-family:'Outfit',system-ui,-apple-system,'Segoe UI',sans-serif;font-weight:700;font-size:clamp(24px,5vw,34px);line-height:1.2;margin:0 0 12px}
p{font-size:clamp(16px,3.5vw,18px);line-height:1.6;margin:0;color:#5b555b}
</style>
</head>
<body>
<main>
<img src="/assets/pinkies-logo.png" alt="Pinkies" width="341" height="63">
<h1>Website temporarily unavailable</h1>
<p>Please check back later.</p>
</main>
</body>
</html>`;

const HEADERS = {
  'Content-Type': 'text/html; charset=utf-8',
  'Retry-After': RETRY_AFTER_SECONDS,
  'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
  'CDN-Cache-Control': 'no-store',
  'Vercel-CDN-Cache-Control': 'no-store',
  'X-Robots-Tag': 'noindex, nofollow',
  'Content-Security-Policy': "default-src 'none'; img-src 'self'; font-src 'self'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
};

// Equivalent to next() from @vercel/functions, without adding a dependency.
const pass = () => new Response(null, { headers: { 'x-middleware-next': '1' } });

export function isMaintenanceEnabled(env = process.env) {
  return String(env.MAINTENANCE_MODE ?? '').trim().toLowerCase() !== 'false';
}

export default function middleware(request) {
  if (!isMaintenanceEnabled()) return pass();

  const { pathname } = new URL(request.url);
  const readOnly = request.method === 'GET' || request.method === 'HEAD';
  if (readOnly && ALLOWED_ASSETS.has(pathname)) return pass();

  return new Response(request.method === 'HEAD' ? null : PAGE, { status: 503, headers: HEADERS });
}
