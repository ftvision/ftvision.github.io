'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { XEmbed } from '@/components/content/XEmbed';

interface InkVideoProps {
  id: string;
  title: string;
  start?: number;
  zh: boolean;
}

export function InkVideo({ id, title, start, zh }: InkVideoProps) {
  const [playing, setPlaying] = useState(false);
  const [quality, setQuality] = useState('maxresdefault');
  const poster = useRef<HTMLButtonElement>(null);
  // A cached thumbnail can fail before hydration attaches onError.
  useEffect(() => {
    const img = poster.current?.querySelector('img');
    if (img?.complete && !img.naturalWidth) {
      setQuality(quality === 'maxresdefault' ? 'hqdefault' : '');
    }
  }, [quality]);
  const url = `https://www.youtube.com/watch?v=${id}`;
  const player = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0${start ? '&start=' + start : ''}`;

  return (
    <figure>
      <div className="frame">
        <button
          ref={poster}
          type="button"
          className="poster"
          hidden={playing}
          aria-label={(zh ? '播放视频，' : 'Play video, ') + title}
          onClick={() => setPlaying(true)}
        >
          {quality && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={quality}
              alt=""
              decoding="async"
              referrerPolicy="no-referrer"
              src={`https://i.ytimg.com/vi/${id}/${quality}.jpg`}
              onError={() => setQuality(quality === 'maxresdefault' ? 'hqdefault' : '')}
            />
          )}
          <span className="play" aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <path
                fill="currentColor"
                stroke="none"
                d="M7 5.75Q7 4 8.65 4.9L19 11.2q1.2.8 0 1.6L8.65 19Q7 20 7 18.2Z"
              />
            </svg>
          </span>
          <span className="fallback">{title}</span>
        </button>
        {playing && (
          <iframe
            className="player"
            title={title}
            src={player}
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            onLoad={(event) => event.currentTarget.focus({ preventScroll: true })}
          />
        )}
      </div>
      <figcaption hidden={!playing && !!quality}>
        <button
          type="button"
          className="stop"
          hidden={!playing}
          onClick={() => {
            setPlaying(false);
            requestAnimationFrame(() => poster.current?.focus({ preventScroll: true }));
          }}
        >
          {zh ? '关闭视频' : 'Close video'}
        </button>
        <a href={url} target="_blank" rel="noopener noreferrer">
          {zh ? '前往 YouTube ↗' : 'Open on YouTube ↗'}
        </a>
      </figcaption>
      <noscript>
        <a href={url}>{title}</a>
      </noscript>
    </figure>
  );
}

export function InkImage({
  src,
  alt,
  caption,
  zh,
}: {
  src: string;
  alt: string;
  caption?: string;
  zh: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  // eslint-disable-next-line @next/next/no-img-element
  const image = <img src={src} alt={alt} decoding="async" />;
  return (
    <figure className="illustration">
      <button
        type="button"
        className="zoom"
        aria-label={(zh ? '放大图片 · ' : 'Enlarge · ') + alt}
        onClick={() => dialog.current?.showModal()}
      >
        {image}
      </button>
      <dialog className="viewer" ref={dialog} aria-label={alt} onClick={() => dialog.current?.close()}>
        {image}
        <button type="button" className="dismiss" aria-label={zh ? '关闭' : 'Close'}>
          ×
        </button>
      </dialog>
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  );
}

export function CopyBlock({ zh, children }: { zh: boolean; children: ReactNode }) {
  const block = useRef<HTMLPreElement>(null);
  const [status, setStatus] = useState('');
  useEffect(() => {
    if (!status) return;
    const timer = setTimeout(() => setStatus(''), 1300);
    return () => clearTimeout(timer);
  }, [status]);
  async function copy() {
    if (!block.current) return;
    try {
      await navigator.clipboard.writeText(block.current.textContent ?? '');
      setStatus(zh ? '已复制' : 'Copied');
    } catch {
      window.getSelection()?.selectAllChildren(block.current);
      setStatus(zh ? '已选中' : 'Selected');
    }
  }
  return (
    <>
      <div className="copy-bar">
        <button type="button" onClick={copy}>
          {status || (zh ? '复制' : 'Copy')}
        </button>
      </div>
      <pre ref={block}>{children}</pre>
    </>
  );
}

export function Comparison({ width, children }: { width?: string; children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const [labels, setLabels] = useState<string[]>([]);
  const [selected, setSelected] = useState(0);
  const switchable = width === 'wide';
  useEffect(() => {
    if (!switchable || !root.current) return;
    const captions = Array.from(root.current.querySelectorAll<HTMLElement>('.side-label'));
    setLabels(captions.map((caption) => caption.textContent ?? ''));
    captions.forEach((caption) => {
      caption.hidden = true;
    });
  }, [switchable]);
  useEffect(() => {
    if (!switchable) return;
    root.current?.querySelectorAll<HTMLElement>('.comparison-part').forEach((part, i) => {
      part.hidden = i !== selected;
    });
    document.dispatchEvent(new Event('ink:change'));
  }, [selected, switchable]);
  return (
    <div className={`comparison ${switchable ? 'switchable' : 'paired'}`} ref={root}>
      {!!labels.length && (
        <div className="pair-switch">
          {labels.map((label, i) => (
            <button type="button" key={i} aria-pressed={selected === i} onClick={() => setSelected(i)}>
              {label}
            </button>
          ))}
        </div>
      )}
      {children}
    </div>
  );
}

export function InkPost({ tweetId, zh }: { tweetId: string; zh: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!root.current) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        setVisible(true);
      },
      { rootMargin: '320px' }
    );
    observer.observe(root.current);
    return () => observer.disconnect();
  }, []);
  return (
    <div className="social" data-post={tweetId} ref={root}>
      <a href={`https://x.com/i/status/${tweetId}`} target="_blank" rel="noreferrer">
        {zh ? '在 X 上阅读原帖 ↗' : 'Read the post on X ↗'}
      </a>
      {visible && <XEmbed tweetId={tweetId} className="post" />}
    </div>
  );
}
