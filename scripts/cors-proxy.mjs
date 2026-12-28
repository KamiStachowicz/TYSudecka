// Proxy tylko do testów wersji przeglądarkowej (npm run web): kanały RSS nie wysyłają nagłówków CORS.
// Aplikacje na iPhone i Androida nie korzystają z niego.
import http from 'node:http';
import { createRequire } from 'node:module';

// Ta sama lista dozwolonych adresów co w wersji na Vercelu.
const { isAllowed } = createRequire(import.meta.url)('../api/proxy.js');

http
  .createServer(async (req, res) => {
    const target = new URL(req.url ?? '/', 'http://localhost').searchParams.get('url') ?? '';
    res.setHeader('Access-Control-Allow-Origin', '*');
    if (!isAllowed(target)) {
      res.writeHead(403).end('Niedozwolony adres');
      return;
    }
    try {
      const upstream = await fetch(target, { headers: { 'User-Agent': 'Mozilla/5.0 TVSudeckaApp' } });
      res.writeHead(upstream.status, { 'Content-Type': upstream.headers.get('content-type') ?? 'text/xml' });
      res.end(Buffer.from(await upstream.arrayBuffer()));
    } catch (e) {
      res.writeHead(502).end(String(e));
    }
  })
  // Tylko ten komputer: inne urządzenia w sieci Wi-Fi nie mogą korzystać z proxy.
  .listen(8787, 'localhost', () => console.log('CORS proxy: http://localhost:8787'));
