import { Platform } from 'react-native';

import { type Article, formatDate } from './feeds';
import type { Palette } from './theme';
import { EMBED, isShortUrl, leadEmbed, youtubeIdFromUrl } from './video';

const escape = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

type Options = { c: Palette; scale: number };

function youtubePlayer(id: string, className: string, autoplay: boolean) {
  let params = 'playsinline=1&rel=0';
  // W aplikacji WebView pozwala odtwarzać od razu z dźwiękiem. Przeglądarki blokują to (zwłaszcza Safari),
  // a wyciszony film startują zawsze, więc w wersji web film rusza bez dźwięku i widz włącza go jednym dotknięciem.
  if (autoplay) params += Platform.OS === 'web' ? '&autoplay=1&mute=1' : '&autoplay=1';
  return `<div class="${className}"><iframe src="https://www.youtube.com/embed/${id}?${escape(params)}"
  allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen
  referrerpolicy="strict-origin-when-cross-origin"></iframe></div>`;
}

// Główny film trafia na górę artykułu (zamiast zdjęcia) i startuje od razu, pozostałe zostają w tekście
// w miejscach, w które wstawiła je redakcja (zasady wyboru w leadEmbed). Shorts dostają pionową ramkę 9:16.
export function extractVideos(html: string) {
  const lead = leadEmbed(html);
  let leadTaken = false;
  const content = html.replace(EMBED, (match, oembedUrl?: string, iframeSrc?: string, offset?: number) => {
    const url = (oembedUrl ?? iframeSrc ?? '').replace(/&amp;/g, '&');
    const id = youtubeIdFromUrl(url);
    if (!id) return oembedUrl ? `<p><a href="${escape(url)}">${escape(url)}</a></p>` : match;
    if (lead && !leadTaken && offset === lead.start) {
      leadTaken = true;
      return '';
    }
    return youtubePlayer(id, isShortUrl(url) ? 'embed short' : 'embed', false);
  });
  return { content, leadVideo: lead?.id ?? null, leadShort: lead?.short ?? false };
}

export function articleHtml(a: Article, { c, scale }: Options) {
  const { content: withVideos, leadVideo, leadShort } = extractVideos(a.html);
  // Strona używa "text-align: justify", co na wąskim ekranie daje duże odstępy między słowami.
  // Usuwamy też sztywne kolory z treści, żeby tekst był czytelny w trybie ciemnym.
  const content = withVideos
    .replace(/text-align:\s*justify;?/gi, '')
    .replace(/([;"\s])(?:background-)?color:\s*[^;"]+;?/gi, '$1');
  const size = (px: number) => `${Math.round(px * scale)}px`;
  return `<!doctype html><html lang="pl"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<style>
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; background: ${c.card}; overflow-x: hidden; }
  body { font: ${size(17)}/1.6 -apple-system, BlinkMacSystemFont, 'Roboto', 'Segoe UI', sans-serif; color: ${c.text};
         -webkit-text-size-adjust: 100%; overflow-wrap: break-word; }
  a { color: ${c.primary}; }
  .hero { width: 100%; aspect-ratio: 16/9; object-fit: cover; display: block; background: ${c.border}; }
  .video, .embed { position: relative; width: 100%; aspect-ratio: 16/9; background: #000; }
  .embed { margin: 16px 0; border-radius: 8px; overflow: hidden; }
  .video.short { aspect-ratio: auto; height: min(72vh, calc(100vw * 16 / 9)); }
  .video.short iframe { left: 50%; right: auto; width: min(100%, calc(72vh * 9 / 16)); transform: translateX(-50%); }
  .embed.short { aspect-ratio: 9/16; width: min(100%, calc(70vh * 9 / 16)); margin-left: auto; margin-right: auto; }
  .video iframe, .content .embed iframe { position: absolute; inset: 0; width: 100%; height: 100%; border: 0; }
  .wrap { padding: 18px 18px 40px; }
  .date { font-size: ${size(13)}; color: ${c.muted}; font-weight: 500; margin-bottom: 8px; }
  h1 { font-size: ${size(25)}; line-height: 1.25; margin: 0 0 14px; }
  .lead { font-weight: 600; font-size: ${size(18)}; margin: 0 0 18px; }
  .content { max-width: 100%; }
  .content img, .content video { max-width: 100% !important; height: auto !important; border-radius: 8px; }
  .content iframe { width: 100%; aspect-ratio: 16/9; height: auto; border: 0; border-radius: 8px; }
  /* Edytor strony wstawia zdjęcia w tabelach (np. 3 obok siebie) i w <figure> z marginesem 40 px.
     Stały układ tabeli dzieli szerokość ekranu na kolumny, więc nic nie wychodzi w bok. */
  .content figure { margin: 16px 0; max-width: 100%; }
  .content figure.table { overflow-x: auto; }
  .content table { width: 100% !important; max-width: 100%; table-layout: fixed; border-collapse: collapse; }
  .content td, .content th { border: 1px solid ${c.border}; padding: 6px; vertical-align: top; overflow-wrap: anywhere; }
  .content td figure { margin: 0; }
  .content td img { width: 100% !important; }
  .content figcaption { font-size: ${size(13)}; line-height: 1.35; color: ${c.muted}; margin-top: 4px; }
  .content pre { white-space: pre-wrap; }
  .source { display: block; margin-top: 28px; padding: 14px; text-align: center; border: 1px solid ${c.primary};
            border-radius: 12px; text-decoration: none; font-weight: 600; font-size: 15px; }
</style></head><body>
${
  leadVideo
    ? youtubePlayer(leadVideo, leadShort ? 'video short' : 'video', true)
    : a.image
      ? `<img class="hero" src="${escape(a.image)}" alt="">`
      : ''
}
<div class="wrap">
  <div class="date">${escape(formatDate(a.date))}</div>
  <h1>${escape(a.title)}</h1>
  ${a.summary ? `<p class="lead">${escape(a.summary)}</p>` : ''}
  <div class="content">${content}</div>
  <a class="source" href="${escape(a.link)}">Zobacz na tvsudecka.pl</a>
</div>
</body></html>`;
}

// Podgląd na liście artykułów: wyciszony, bez przycisków, w pętli. Dotknięcie kafelka otwiera artykuł z dźwiękiem.
export function youtubePreviewHtml(id: string) {
  return youtubeHtml(
    `https://www.youtube.com/embed/${id}?autoplay=1&mute=1&controls=0&loop=1&playlist=${id}` +
      '&modestbranding=1&disablekb=1&fs=0&iv_load_policy=3',
  );
}

export function youtubeHtml(embedUrl: string) {
  const src = embedUrl + (embedUrl.includes('?') ? '&' : '?') + 'playsinline=1&rel=0';
  return `<!doctype html><html><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<style>html,body{margin:0;height:100%;background:#000;overflow:hidden}iframe{position:absolute;inset:0;width:100%;height:100%;border:0}</style>
</head><body>
<iframe src="${escape(src)}" allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
  allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>
</body></html>`;
}

export const LIVE_ON = 'live-on';
export const LIVE_OFF = 'live-off';

// Odtwarzacz transmisji, który mówi aplikacji (przez onMessage w HtmlView), czy kanał teraz nadaje.
// Gdy transmisji nie ma, YouTube zgłasza błąd 100, 101 albo 150 zaraz po załadowaniu, a przy trwającej nie zgłasza nic.
// Inne błędy (np. 153, brak nagłówka Referer) nic nie mówią o transmisji, więc wtedy zostaje zwykły odtwarzacz.
export function youtubeLiveHtml(embedUrl: string, origin: string) {
  const url = `${embedUrl}&enablejsapi=1&origin=${encodeURIComponent(origin)}`;
  return youtubeHtml(url)
    .replace('<iframe ', '<iframe id="player" ')
    .replace(
      '</body>',
      `<script>
var timer;
function send(m){window.ReactNativeWebView?window.ReactNativeWebView.postMessage(m):parent.postMessage(m,'*')}
function onYouTubeIframeAPIReady(){new YT.Player('player',{events:{
  onReady:function(){timer=setTimeout(function(){send('${LIVE_ON}')},1500)},
  onError:function(e){clearTimeout(timer);if([100,101,150].indexOf(e.data)>=0)send('${LIVE_OFF}')}
}})}
</script><script src="https://www.youtube.com/iframe_api"></script></body>`,
    );
}
