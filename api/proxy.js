// Proxy dla wersji przeglądarkowej na Vercel: kanały RSS tvsudecka.pl i YouTube nie wysyłają nagłówków CORS,
// więc przeglądarka pobiera je przez tę funkcję (ta sama domena). Aplikacje na iPhone i Androida z niej nie korzystają.
// Dozwolone są tylko strony, które aplikacja naprawdę czyta, żeby proxy nie dało się użyć do czegoś innego.

const ALLOWED = [
  { host: 'www.tvsudecka.pl', path: /^\/(rss\/articles\/pl(\/\d+)?|artykul\/\d+[^/]*|szukaj|ramowka)$/ },
  { host: 'www.youtube.com', path: /^\/feeds\/videos\.xml$/ },
];
const TIMEOUT_MS = 12000;
const MAX_BYTES = 5 * 1024 * 1024;

function isAllowed(raw) {
  let url;
  try {
    url = new URL(raw);
  } catch {
    return false;
  }
  return (
    url.protocol === 'https:' &&
    !url.port &&
    !url.username &&
    ALLOWED.some((a) => url.hostname === a.host && a.path.test(url.pathname))
  );
}

module.exports = async (req, res) => {
  // Odpowiedź to dane dla aplikacji, a nie strona do oglądania. „sandbox” nie pozwala uruchomić z niej skryptów na naszej
  // domenie, gdy ktoś otworzy adres proxy bezpośrednio.
  res.setHeader('Content-Security-Policy', "sandbox; default-src 'none'");
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Robots-Tag', 'noindex');
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.status(405).send('Niedozwolona metoda');
    return;
  }
  const target = String(req.query.url ?? '');
  if (!isAllowed(target)) {
    res.status(403).send('Niedozwolony adres');
    return;
  }
  try {
    const upstream = await fetch(target, {
      headers: { 'User-Agent': 'Mozilla/5.0 TVSudeckaApp', Accept: 'text/html, application/xml, text/xml' },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    // Przekierowanie nie może wyprowadzić proxy poza dozwolone adresy.
    if (!isAllowed(upstream.url)) {
      res.status(502).send('Niedozwolone przekierowanie');
      return;
    }
    const body = Buffer.from(await upstream.arrayBuffer());
    if (body.length > MAX_BYTES) {
      res.status(502).send('Za duża odpowiedź');
      return;
    }
    res.setHeader('Content-Type', upstream.headers.get('content-type') ?? 'text/xml; charset=utf-8');
    // Krótki cache na brzegu Vercela, żeby nie obciążać serwera stacji przy wielu czytelnikach.
    if (upstream.ok) res.setHeader('Cache-Control', 's-maxage=120, stale-while-revalidate=600');
    res.status(upstream.status).send(body);
  } catch (e) {
    console.error('proxy', target, e);
    res.status(502).send('Nie udało się pobrać danych');
  }
};

module.exports.isAllowed = isAllowed;
