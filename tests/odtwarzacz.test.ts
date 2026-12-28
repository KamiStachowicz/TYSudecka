/// <reference types="jest" />
import { youtubeHtml, youtubeLiveHtml } from '@/lib/html';

// Uruchamia skrypt ze strony odtwarzacza na atrapie przeglądarki, żeby sprawdzić zachowanie bez internetu.
function run(html: string) {
  const classes = new Set<string>();
  const frame = {
    src: '',
    classList: { add: jest.fn() },
    getAttribute: () => 'https://www.youtube.com/embed/x',
  };
  const button = { click: () => {}, addEventListener: (_: string, f: () => void) => (button.click = f) };
  const document = {
    documentElement: {
      classList: {
        add: (n: string) => classes.add(n),
        remove: (n: string) => classes.delete(n),
        contains: (n: string) => classes.has(n),
      },
    },
    querySelectorAll: (q: string) => (q.startsWith('iframe') ? [frame] : [button]),
    createElement: () => ({}),
    body: { appendChild: jest.fn() },
  };
  const postMessage = jest.fn();
  const window = { addEventListener: jest.fn(), ReactNativeWebView: { postMessage } };
  const requests: { ok: () => void; fail: () => void }[] = [];
  const fetch = () => new Promise<void>((ok, fail) => requests.push({ ok, fail: () => fail(new Error('offline')) }));
  const script = html.match(/<script[^>]*>([\s\S]*)<\/script>/)![1];
  new Function('document', 'window', 'fetch', 'parent', script)(document, window, fetch, {});
  return { frame, requests, postMessage, button, note: () => classes.has('no-net') };
}

const tick = () => Promise.resolve().then(() => Promise.resolve());

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

const page = youtubeHtml('https://www.youtube.com/embed/x');

test('z internetem film ładuje się od razu, bez komunikatu', async () => {
  const p = run(page);
  p.requests[0].ok();
  await tick();
  expect(p.frame.src).toContain('youtube.com/embed');
  jest.advanceTimersByTime(20000);
  expect(p.note()).toBe(false);
});

test('bez internetu jest komunikat, a przycisk próbuje jeszcze raz', async () => {
  const p = run(page);
  p.requests[0].fail();
  await tick();
  expect(p.note()).toBe(true);
  expect(p.frame.src).toBe('');
  p.button.click();
  expect(p.note()).toBe(false);
  p.requests[1].ok();
  await tick();
  expect(p.frame.src).not.toBe('');
});

test('sieć, która wisi: po 8 s komunikat zamiast strony błędu, a spóźniona odpowiedź wczytuje film', async () => {
  const p = run(page);
  jest.advanceTimersByTime(8000);
  expect(p.note()).toBe(true);
  expect(p.frame.src).toBe('');
  p.requests[0].ok();
  await tick();
  expect(p.note()).toBe(false);
  expect(p.frame.src).not.toBe('');
});

test('„Na żywo” bez internetu mówi aplikacji, że nie wie, czy trwa transmisja', async () => {
  const p = run(youtubeLiveHtml('https://www.youtube.com/embed/live_stream?channel=x', 'https://a.pl'));
  p.requests[0].fail();
  await tick();
  expect(p.postMessage.mock.calls).toEqual([['live-error']]);
});
