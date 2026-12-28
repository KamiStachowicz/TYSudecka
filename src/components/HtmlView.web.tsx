import { useEffect, useRef } from 'react';

type Props = { html: string; onMessage?: (data: string) => void };

// W przeglądarce react-native-webview nie działa, więc używamy zwykłego iframe.
export function HtmlView({ html, onMessage }: Props) {
  const frame = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    if (!onMessage) return;
    const listener = (e: MessageEvent) => {
      if (e.source === frame.current?.contentWindow && typeof e.data === 'string') onMessage(e.data);
    };
    window.addEventListener('message', listener);
    return () => window.removeEventListener('message', listener);
  }, [onMessage]);

  return (
    <iframe
      ref={frame}
      srcDoc={html.replace('<head>', '<head><base target="_blank">')}
      style={{ border: 0, width: '100%', height: '100%', flex: 1 }}
      allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
      allowFullScreen
      referrerPolicy="strict-origin-when-cross-origin"
    />
  );
}
