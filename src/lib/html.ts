import { Platform } from 'react-native';

import { type Article, formatDate } from './feeds';
import type { Palette } from './theme';
import { EMBED, isShortUrl, leadEmbed, youtubeIdFromUrl } from './video';

const escape = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

type Options = { c: Palette; scale: number };

const YOUTUBE_API = 'https://www.youtube.com/iframe_api';

// Bez internetu ramka z YouTube pokazuje systemowy ekran błędu WebView (na Androidzie zepsuty obrazek), dlatego adres
// filmu trafia do ramki dopiero wtedy, gdy YouTube odpowiada. Gdy nie odpowiada, w miejscu filmu jest komunikat.
// Tuż po zerwaniu sieci zapytanie nie kończy się błędem, tylko wisi, więc komunikat pojawia się też po 8 sekundach.
// Jeśli odpowiedź przyjdzie później (bardzo wolna sieć), film wczyta się sam.
const LOAD_PLAYERS = `(function(){
  var root=document.documentElement,run=0,started=false,timer;
  var frames=[].slice.call(document.querySelectorAll('iframe[data-src]'));
  if(!frames.length)return;
  function ok(){
    if(started)return;started=true;clearTimeout(timer);root.classList.remove('no-net');
    frames.forEach(function(f){f.onload=function(){f.classList.add('loaded')};f.src=f.getAttribute('data-src')});
    if(window.onPlayers)window.onPlayers()}
  function fail(n){
    if(started||n!==run)return;clearTimeout(timer);root.classList.add('no-net');
    if(window.onPlayersFailed)window.onPlayersFailed()}
  function check(){
    var n=++run;clearTimeout(timer);root.classList.remove('no-net');
    timer=setTimeout(function(){fail(n)},8000);
    fetch('${YOUTUBE_API}?'+Date.now(),{mode:'no-cors',cache:'no-store'}).then(ok,function(){fail(n)});
  }
  [].forEach.call(document.querySelectorAll('.note button'),function(b){b.addEventListener('click',check)});
  window.addEventListener('online',function(){if(root.classList.contains('no-net'))check()});
  check();
})()`;

const OFFLINE_NOTE = `<div class="note"><span>Film wymaga połączenia z internetem.</span><button type="button">Spróbuj ponownie</button></div>`;

const NOTE_CSS = `.note { display: none; position: absolute; inset: 0; flex-direction: column; align-items: center;
          justify-content: center; gap: 12px; padding: 16px; text-align: center; color: #fff !important;
          background: #000 !important; }
  .no-net .note { display: flex; }
  .note button { font: inherit; font-weight: 600; color: #fff !important; background: transparent;
                 border: 1px solid rgba(255,255,255,.6); border-radius: 10px; padding: 9px 18px; }`;

function youtubePlayer(id: string, className: string, autoplay: boolean) {
  let params = 'playsinline=1&rel=0';
  // W aplikacji WebView pozwala odtwarzać od razu z dźwiękiem. Przeglądarki blokują to (zwłaszcza Safari),
  // a wyciszony film startują zawsze, więc w wersji web film rusza bez dźwięku i widz włącza go jednym dotknięciem.
  if (autoplay) params += Platform.OS === 'web' ? '&autoplay=1&mute=1' : '&autoplay=1';
  return `<div class="${className}"><iframe data-src="https://www.youtube.com/embed/${id}?${escape(params)}"
  allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen
  referrerpolicy="strict-origin-when-cross-origin"></iframe>${OFFLINE_NOTE}</div>`;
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
  // Zdjęć z adresem http:// telefon nie pobierze (iOS i Android blokują połączenia bez szyfrowania).
  const content = withVideos
    .replace(/text-align:\s*justify;?/gi, '')
    .replace(/(<img\b[^>]*\bsrc=")http:\/\//gi, '$1https://');
  // Treść pochodzi z zewnątrz (RSS), więc nie może uruchamiać skryptów ani ładować ramek z nieznanych stron.
  // Działa tylko nasz skrypt, oznaczony losowym kluczem.
  const nonce = Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);
  const csp =
    `script-src 'nonce-${nonce}'; object-src 'none'; form-action 'none'; ` +
    'frame-src https://www.youtube.com https://www.youtube-nocookie.com https://www.facebook.com https://www.tvsudecka.pl';
  const size = (px: number) => `${Math.round(px * scale)}px`;
  return `<!doctype html><html lang="pl"><head>
<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${csp}">
<meta name="viewport" content="width=device-width, initial-scale=1">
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
  .wrap { padding: 18px 18px 40px; max-width: 760px; margin: 0 auto; }
  /* Telefon w poziomie: zdjęcie i film mieszczą się na ekranie razem z początkiem tekstu. */
  @media (orientation: landscape) {
    .hero { height: 72vh; aspect-ratio: auto; object-fit: contain; }
    .video, .video.short { height: 88vh; aspect-ratio: auto; }
    .content .embed.short { max-width: calc(80vh * 9 / 16) !important; }
    .video.short iframe { width: min(100%, calc(88vh * 9 / 16)); }
    .content .embed { max-width: calc(80vh * 16 / 9) !important; margin-left: auto; margin-right: auto; }
  }
  .date { font-size: ${size(13)}; color: ${c.muted}; font-weight: 500; margin-bottom: 8px; }
  h1 { font-size: ${size(25)}; line-height: 1.25; margin: 0 0 14px; }
  .lead { font-weight: 600; font-size: ${size(18)}; margin: 0 0 18px; }
  .content { max-width: 100%; }
  /* Artykuły mają zaszyte kolory, czcionki i szerokości (wklejone z Worda, Facebooka itp.). Nadpisujemy je, bo ciemny
     tekst ginie w trybie ciemnym, a stałe rozmiary psują układ na telefonie i ustawienie „Rozmiar tekstu”. */
  .content * { color: inherit !important; background: transparent !important; font-family: inherit !important;
               max-width: 100% !important; min-width: 0 !important; white-space: normal !important; }
  .content p, .content div, .content span, .content font, .content li, .content td, .content th, .content a,
  .content strong, .content b, .content em, .content i, .content u, .content big, .content small
    { font-size: inherit !important; line-height: inherit !important; }
  .content a, .content a * { color: ${c.primary} !important; }
  .content h1, .content h2 { font-size: ${size(21)} !important; line-height: 1.3 !important; }
  .content h3, .content h4 { font-size: ${size(19)} !important; line-height: 1.35 !important; }
  .content h5, .content h6 { font-size: ${size(17)} !important; line-height: 1.4 !important; }
  .content .embed { background: #000 !important; }
  ${NOTE_CSS}
  .content img, .content video { max-width: 100% !important; height: auto !important; border-radius: 8px; }
  .content iframe { width: 100%; aspect-ratio: 16/9; height: auto; border: 0; border-radius: 8px; }
  /* Edytor strony wstawia zdjęcia w tabelach (np. 3 obok siebie) i w <figure> z marginesem 40 px.
     Stały układ tabeli dzieli szerokość ekranu na kolumny, więc nic nie wychodzi w bok. */
  .content figure { margin: 16px 0; max-width: 100%; }
  .content figure.table { overflow-x: auto; }
  .content table { width: 100% !important; max-width: 100%; table-layout: fixed; border-collapse: collapse; }
  .content td, .content th { border: 1px solid ${c.border}; padding: 6px; vertical-align: top; overflow-wrap: anywhere; }
  .content td, .content th, .content col { width: auto !important; }
  .content td figure { margin: 0; }
  .content td img { width: 100% !important; }
  .content figcaption { font-size: ${size(13)}; line-height: 1.35; color: ${c.muted} !important; margin-top: 4px; }
  .content pre { white-space: pre-wrap !important; }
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
<script nonce="${nonce}">${LOAD_PLAYERS}</script>
</body></html>`;
}

// Podgląd na liście artykułów: wyciszony, bez przycisków, w pętli. Dotknięcie kafelka otwiera artykuł z dźwiękiem.
// Tło jest przezroczyste, a film pojawia się dopiero po załadowaniu, więc do tego czasu (i bez internetu) widać zdjęcie.
export function youtubePreviewHtml(id: string) {
  return playerPage(
    `https://www.youtube.com/embed/${id}?autoplay=1&mute=1&controls=0&loop=1&playlist=${id}` +
      '&modestbranding=1&disablekb=1&fs=0&iv_load_policy=3',
    { preview: true },
  );
}

export function youtubeHtml(embedUrl: string) {
  return playerPage(embedUrl, {});
}

export const LIVE_ON = 'live-on';
export const LIVE_OFF = 'live-off';
export const LIVE_ERROR = 'live-error';

// Odtwarzacz transmisji, który mówi aplikacji (przez onMessage w HtmlView), czy kanał teraz nadaje.
// Gdy transmisji nie ma, YouTube zgłasza błąd 100, 101 albo 150 zaraz po załadowaniu, a przy trwającej nie zgłasza nic.
// Inne błędy (np. 153, brak nagłówka Referer) nic nie mówią o transmisji, więc wtedy zostaje zwykły odtwarzacz.
export function youtubeLiveHtml(embedUrl: string, origin: string) {
  return playerPage(`${embedUrl}&enablejsapi=1&origin=${encodeURIComponent(origin)}`, {
    script: `
var timer;
function send(m){window.ReactNativeWebView?window.ReactNativeWebView.postMessage(m):parent.postMessage(m,'*')}
function onYouTubeIframeAPIReady(){new YT.Player('player',{events:{
  onReady:function(){timer=setTimeout(function(){send('${LIVE_ON}')},1500)},
  onError:function(e){clearTimeout(timer);if([100,101,150].indexOf(e.data)>=0)send('${LIVE_OFF}')}
}})}
window.onPlayers=function(){var s=document.createElement('script');s.src='${YOUTUBE_API}';document.body.appendChild(s)};
window.onPlayersFailed=function(){send('${LIVE_ERROR}')};`,
  });
}

function playerPage(embedUrl: string, { preview, script = '' }: { preview?: boolean; script?: string }) {
  const src = embedUrl + (embedUrl.includes('?') ? '&' : '?') + 'playsinline=1&rel=0';
  return `<!doctype html><html lang="pl"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<style>
  html, body { margin: 0; height: 100%; background: ${preview ? 'transparent' : '#000'}; overflow: hidden;
               font: 15px/1.4 -apple-system, BlinkMacSystemFont, 'Roboto', sans-serif; }
  iframe { position: absolute; inset: 0; width: 100%; height: 100%; border: 0; ${preview ? 'opacity: 0; transition: opacity .3s;' : ''} }
  iframe.loaded { opacity: 1; }
  ${NOTE_CSS}
</style></head><body>
<iframe id="player" data-src="${escape(src)}" allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
  allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>
${preview ? '' : OFFLINE_NOTE}
<script>${script}
${LOAD_PLAYERS}</script>
</body></html>`;
}
