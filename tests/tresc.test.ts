/// <reference types="jest" />
import { decodeEntities, formatDate, parseArticlePage, parseDate, type Article } from '@/lib/feeds';
import { articleHtml, extractVideos, youtubeLiveHtml, youtubePreviewHtml } from '@/lib/html';
import { palettes } from '@/lib/theme';
import { articleVideo, youtubeIdFromUrl } from '@/lib/video';

const article = (html: string, extra: Partial<Article> = {}): Article => ({
  id: '1',
  title: 'Tytuł "w cudzysłowie" <b>',
  link: 'https://www.tvsudecka.pl/artykul/1',
  date: new Date('2026-12-28T10:00:00+01:00'),
  image: 'https://x.pl/a.jpg',
  summary: 'Lead',
  html,
  ...extra,
});
const render = (html: string, extra?: Partial<Article>) =>
  articleHtml(article(html, extra), { c: palettes.dark, scale: 1 });

describe('daty', () => {
  test('RSS z polską strefą czasową', () => {
    expect(parseDate('Mon, 28 Dec 2026 10:00:15 +0100')?.toISOString()).toBe('2026-12-28T09:00:15.000Z');
  });
  test('YouTube (ISO 8601)', () => {
    expect(parseDate('2026-12-26T08:00:00+00:00')?.toISOString()).toBe('2026-12-26T08:00:00.000Z');
  });
  test('śmieci nie wywracają aplikacji', () => {
    expect(parseDate('')).toBeNull();
    expect(parseDate('wczoraj')).toBeNull();
    expect(formatDate(null)).toBe('');
  });
  test('opis względny', () => {
    const ago = (min: number) => formatDate(new Date(Date.now() - min * 60000));
    expect(ago(0)).toBe('przed chwilą');
    expect(ago(12)).toBe('12 min temu');
    expect(ago(125)).toBe('2 godz. temu');
    expect(ago(60 * 30)).toMatch(/^\d{1,2} \S{3} \d{4}, \d{2}:\d{2}$/);
  });
});

test('polskie znaki i encje', () => {
  expect(decodeEntities('Dw&oacute;r &amp; &#8222;Zamek&#8221; &#x17C;')).toBe('Dwór & „Zamek” ż');
});

describe('filmy', () => {
  test.each([
    ['https://youtu.be/RjE-_t0mp3w', 'RjE-_t0mp3w'],
    ['https://www.youtube.com/watch?v=lPxJdvyzpu8', 'lPxJdvyzpu8'],
    ['https://youtube.com/watch?v=m-a6mKeZKt8&amp;feature=youtu.be', 'm-a6mKeZKt8'],
    ['https://www.youtube.com/watch?feature=share&v=m-a6mKeZKt8', 'm-a6mKeZKt8'],
    ['https://www.youtube.com/shorts/abcdefghijk', 'abcdefghijk'],
    ['https://www.youtube.com/live/abcdefghijk?si=1', 'abcdefghijk'],
  ])('%s', (url, id) => expect(youtubeIdFromUrl(url)).toBe(id));

  test('playlista i Facebook to nie film z YouTube', () => {
    expect(youtubeIdFromUrl('https://www.youtube.com/playlist?list=PLGokwYtW')).toBeNull();
    expect(youtubeIdFromUrl('https://www.facebook.com/plugins/video.php?href=x')).toBeNull();
  });

  const film = (id: string) => `<figure class="media"><oembed url="https://youtu.be/${id}"></oembed></figure>`;
  test('jedyny film idzie na górę, a kilka filmów zostaje przy swoich opisach', () => {
    expect(extractVideos(`<p>Tekst</p>${film('aaaaaaaaaaa')}`).leadVideo).toBe('aaaaaaaaaaa');
    const many = extractVideos(
      `<h3>Pierwszy zespół, opis</h3>${film('aaaaaaaaaaa')}<h3>Drugi</h3>${film('bbbbbbbbbbb')}`,
    );
    expect(many.leadVideo).toBeNull();
    expect(many.content.match(/data-src=/g)).toHaveLength(2);
  });
  test('Shorts nie odtwarza się na liście', () => {
    const html = '<figure><oembed url="https://www.youtube.com/shorts/ccccccccccc"></oembed></figure>';
    expect(articleVideo(article(html, { id: '77' }))).toBeNull();
  });
  test('adres filmu trafia do ramki dopiero po sprawdzeniu internetu', () => {
    for (const html of [
      render(film('aaaaaaaaaaa')),
      youtubePreviewHtml('aaaaaaaaaaa'),
      youtubeLiveHtml('https://www.youtube.com/embed/live_stream?channel=x', 'https://a.pl'),
    ]) {
      expect(html).not.toMatch(/<iframe[^>]*\ssrc=/);
      expect(html).toMatch(/<iframe[^>]*data-src="https:\/\/www\.youtube\.com\/embed\//);
    }
  });
});

describe('strona artykułu', () => {
  test('skrypty z treści są zablokowane, działa tylko nasz z losowym kluczem', () => {
    const a = render('<script>alert(1)</script>');
    const nonce = a.match(/script-src 'nonce-([^']+)'/)![1];
    expect(nonce.length).toBeGreaterThan(12);
    expect(a.match(new RegExp(`<script nonce="${nonce}">`, 'g'))).toHaveLength(1);
    expect(a).not.toMatch(/unsafe-inline/);
    expect(render('')).not.toContain(nonce);
  });
  test('tytuł i lead są zamieniane na zwykły tekst', () => {
    const a = render('', { summary: '<img src=x onerror=alert(1)>' });
    expect(a).toContain('Tytuł &quot;w cudzysłowie&quot; &lt;b&gt;');
    expect(a).not.toContain('<img src=x');
  });
  test('kolory z treści nie psują trybu ciemnego', () => {
    expect(render('<p style="color:black">x</p>')).toMatch(/\.content \* \{ color: inherit !important/);
  });
  test('zdjęcia http są pobierane przez https', () => {
    expect(render('<img alt="a" src="http://www.regalowisko.pl/a.jpg">')).toContain(
      'src="https://www.regalowisko.pl/a.jpg"',
    );
  });
});

test('starszy artykuł ze strony: tytuł z nagłówka, data, lead i pełna treść', () => {
  const page = `<meta property="og:title" content="STARY TYTUŁ"><meta property="og:image" content="https://x.pl/i.jpg">
    <h1 class="h2 text-title">Nowy tytu&#322;</h1><div class="article-date"><i></i> 24.12.2026 13:28</div>
    <div class="text-lead"><p>Lead</p></div>
    <div class="a" id="article-content"><div><p>Jeden</p></div><p>Dwa</p></div><div>stopka</div>`;
  const a = parseArticlePage('5', page)!;
  expect(a.title).toBe('Nowy tytuł');
  expect(a.summary).toBe('Lead');
  expect(a.image).toBe('https://x.pl/i.jpg');
  expect(a.date?.getDate()).toBe(24);
  expect(a.html).toContain('<p>Dwa</p>');
  expect(a.html).not.toContain('stopka');
});
