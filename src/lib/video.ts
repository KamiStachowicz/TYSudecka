import type { Article } from './feeds';

// Identyfikator filmu z adresów youtu.be/…, youtube.com/watch?v=…, /embed/…, /shorts/… i /live/….
export const YOUTUBE_ID =
  /(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^"'\s>]*?&(?:amp;)?)?v=|embed\/|shorts\/|live\/))([\w-]{11})/;

// Redakcja wstawia wideo przez edytor jako <figure class="media"><oembed url="https://youtu.be/…"></oembed></figure>.
// Przeglądarka nie wyświetla znacznika <oembed>, więc zamieniamy go na odtwarzacz YouTube.
// Ten sam wzorzec łapie też gotowe <iframe> z YouTube.
export const EMBED =
  /(?:<figure\b[^>]*>\s*)?(?:<oembed\b[^>]*\burl="([^"]+)"[^>]*>\s*<\/oembed>|<iframe\b[^>]*\bsrc="([^"]*youtu[^"]*)"[^>]*>\s*<\/iframe>)(?:\s*<\/figure>)?/gi;

export function youtubeIdFromUrl(url: string) {
  return url.replace(/&amp;/g, '&').match(YOUTUBE_ID)?.[1] ?? null;
}

// Shorts to pionowe filmy (9:16). Rozpoznajemy je po adresie youtube.com/shorts/….
export const isShortUrl = (url: string) => /youtube(?:-nocookie)?\.com\/shorts\//i.test(url);

export type Embed = { id: string; short: boolean; start: number; end: number };

// Wszystkie filmy z YouTube w treści artykułu, w kolejności, z pozycją w HTML.
export function findEmbeds(html: string): Embed[] {
  const out: Embed[] = [];
  const re = new RegExp(EMBED.source, 'gi');
  for (let m = re.exec(html); m; m = re.exec(html)) {
    const url = (m[1] ?? m[2] ?? '').replace(/&amp;/g, '&');
    const id = youtubeIdFromUrl(url);
    if (id) out.push({ id, short: isShortUrl(url), start: m.index, end: m.index + m[0].length });
  }
  return out;
}

// Film na górę artykułu (zamiast zdjęcia) przenosimy tylko wtedy, gdy to główny materiał: jedyny film w tekście
// albo film przed pierwszym akapitem. Gdy filmów jest kilka i każdy ma swój opis (np. pięć zespołów, pod każdym
// reportaż), wszystkie zostają na swoich miejscach, żeby żaden nagłówek nie został bez filmu.
export function leadEmbed(html: string): Embed | null {
  const embeds = findEmbeds(html);
  if (!embeds.length) return null;
  const textBefore = html
    .slice(0, embeds[0].start)
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;|\s+/g, ' ')
    .trim();
  return embeds.length === 1 || textBefore.length < 20 ? embeds[0] : null;
}

export const youtubeThumbnail = (id: string) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;

// Film, który artykuł pokazuje na górze (ten sam, który odtwarza się na liście artykułów).
// Lista sprawdza to przy każdym przewinięciu, więc wynik zapamiętujemy.
const cache = new Map<string, string | null>();

export function articleVideo(a: Article): string | null {
  const key = `${a.id}:${a.html.length}`;
  if (cache.has(key)) return cache.get(key)!;
  const lead = leadEmbed(a.html);
  const id = lead && !lead.short ? lead.id : null;
  cache.set(key, id);
  return id;
}
