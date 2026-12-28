/// <reference types="jest" />
import { fetchSchedule, fetchVideos, getArticle, hasSchedule, searchArticles } from '@/lib/feeds';

const { isAllowed } = require('../api/proxy.js');

const respond = (body: string, ok = true) => {
  const mock = jest.fn(async (_url: string, _init?: RequestInit) => ({
    ok,
    status: ok ? 200 : 500,
    text: async () => body,
  }));
  globalThis.fetch = mock as unknown as typeof fetch;
  return mock;
};

test('wyszukiwarka wysyła nagłówek przeglądarki (bez niego strona oddaje pustą listę) i czyta wyniki', async () => {
  const mock = respond(`<img src="https://s.pl/a.webp" alt="x" class="i"> </picture></div>
    <a href="/artykul/33900,abc" class="h5">
      Tytu&#322; &amp; reszta </a> <span><i></i> 28.12.2026 10:00 </span><a rel="next" href="?p=2">2</a>`);
  const page = await searchArticles('Świdnica basen', 2);
  const [url, init] = mock.mock.calls[0];
  expect(url).toContain('word=%C5%9Awidnica%20basen');
  expect(url).toContain('&p=2');
  expect((init!.headers as Record<string, string>)['User-Agent']).toMatch(/^Mozilla/);
  expect(page.results).toHaveLength(1);
  expect(page.results[0]).toMatchObject({ id: '33900', title: 'Tytuł & reszta', image: 'https://s.pl/a.webp' });
  expect(page.hasMore).toBe(true);
});

test('pusta ramówka ukrywa „Program TV”, wypełniona go pokazuje', async () => {
  const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
  const html = (text: string) => days.map((d) => `<div class="tab" id="schedule-${d}"><p>${text}</p></div>`).join('');
  respond(html('18:00 Wiadomości</p><p>18.30 – Sport'));
  expect((await fetchSchedule())[0].items).toEqual([
    { time: '18:00', title: 'Wiadomości' },
    { time: '18:30', title: 'Sport' },
  ]);
  respond(html('Brak ramówki dla wybranego dnia'));
  expect((await fetchSchedule()).every((d) => d.items.length === 0)).toBe(true);
  expect(await hasSchedule()).toBe(false);
});

test('filmy: rozpoznanie Shorts i tytuł bez hasztagu', async () => {
  respond(`<feed><entry><yt:videoId>12e45678901</yt:videoId><title>Kolizja #shorts</title>
    <link rel="alternate" href="https://www.youtube.com/shorts/12e45678901"/><published>2026-12-28T09:00:00+00:00</published></entry></feed>`);
  expect((await fetchVideos())[0]).toMatchObject({ id: '12e45678901', title: 'Kolizja', short: true });
});

test('link z obcym adresem zamiast numeru artykułu nie wysyła żadnego zapytania', async () => {
  const mock = respond('');
  expect(await getArticle('../admin')).toBeNull();
  expect(await getArticle('1?x=2')).toBeNull();
  expect(mock).not.toHaveBeenCalled();
});

test('brak internetu: artykuł zwraca null, a nie błąd', async () => {
  globalThis.fetch = jest.fn(async () => {
    throw new TypeError('Network request failed');
  }) as unknown as typeof fetch;
  expect(await getArticle('123')).toBeNull();
});

describe('proxy wersji web przepuszcza tylko potrzebne adresy', () => {
  test.each([
    'https://www.tvsudecka.pl/rss/articles/pl',
    'https://www.tvsudecka.pl/rss/articles/pl/214',
    'https://www.tvsudecka.pl/artykul/33900',
    'https://www.tvsudecka.pl/szukaj?word=a&module=articles&p=2',
    'https://www.tvsudecka.pl/ramowka',
    'https://www.youtube.com/feeds/videos.xml?channel_id=UC2',
  ])('tak: %s', (u) => expect(isAllowed(u)).toBe(true));
  test.each([
    '',
    'http://www.tvsudecka.pl/ramowka',
    'https://www.tvsudecka.pl/admin',
    'https://www.tvsudecka.pl.zly.com/ramowka',
    'https://www.tvsudecka.pl@zly.com/ramowka',
    'https://www.tvsudecka.pl:8443/ramowka',
    'https://www.tvsudecka.pl/rss/articles/pl/../../../admin',
    'https://169.254.169.254/ramowka',
    'file:///etc/passwd',
  ])('nie: %s', (u) => expect(isAllowed(u)).toBe(false));
});
