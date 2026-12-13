'use client';

import { useEffect, useRef, type CSSProperties } from 'react';

// Each pencil stroke has a start time, duration (ms), and SVG path.
const drawings = {
  curl: [
    [
      0,
      580,
      'M3 17.4C10.5 16.9 20 12 21.4 9.5C23.3 5.8 16 8.1 15.1 12.8C13.8 19.9 28.3 16.6 31.2 12.7C33.5 9.6 27.8 9.4 27.7 13.6C27.7 18.4 37.2 17 44.6 13.8',
    ],
    [540, 120, 'M36.1 18.3Q39.5 18.1 42.4 16.7'],
  ],
  star: [
    [
      0,
      440,
      'M20.4 3.8C20.3 10.2 22.4 12.6 28.9 13.6C22.1 14.5 20.5 16.2 19 23.1C18.7 16.9 17.1 14.7 10.8 13.4C17.9 12.2 18.6 10.1 20.4 4.2',
    ],
    [386, 114, 'M33.1 5.5Q33 9.3 32.3 11.3'],
    [488, 104, 'M29.6 8.3L35.8 8.8'],
    [570, 85, 'M36.9 17.8L37.4 17.3'],
  ],
  paw: [
    [
      0,
      225,
      'M21.2 14.2C19 15.7 16.2 17.8 16.9 20.2C17.9 23.7 21.6 21 24 21.6C27.1 22.3 30.4 24.6 31.1 21.2C31.6 18.7 28.9 16 27.6 14.4C26 12.2 23.3 12 21.2 14.2Z',
    ],
    [195, 114, 'M17.1 12.6C15.8 9.2 12.7 9.9 13.2 12.8C13.9 16.3 17.8 16 17.1 12.6Z'],
    [282, 119, 'M22.8 8.5C22.5 4.1 18.9 3.7 18.4 7.3C18.2 11.1 22.2 12.2 22.8 8.5Z'],
    [382, 118, 'M29.6 8.4C30.4 4.8 26.7 3.4 25.5 7.4C24.4 11.2 28.3 12.2 29.6 8.4Z'],
    [482, 121, 'M34.6 13.9C36.8 10.4 33.6 9.1 31.7 12C29.3 15.7 32.6 16.7 34.6 13.9Z'],
  ],
  wave: [
    [
      0,
      406,
      'M4.5 15.6C9 15.1 12.4 9.2 17.2 11.5C20.2 13 20.1 16.3 24.3 15.9C30.7 15.3 31.9 8.6 37.7 12.8Q40.6 15.3 43.1 14.7',
    ],
    [388, 152, 'M18.7 16.7Q22.9 21 29.3 16.2'],
  ],
} as const;

type Mark = keyof typeof drawings;
const marks: Partial<Record<string, Mark>> = {
  'ship-the-core-first': 'curl',
  'ten-commandments-for-product': 'paw',
  'dissecting-claude-science': 'star',
  'your-own-rejection-letter': 'star',
  'decision-game': 'wave',
  'job-search-reflection': 'paw',
  'the-power-of-multi-device-connection': 'curl',
};

function markFor(slug: string): Mark {
  const work = slug.replace(/-zh$/, '');
  const hash = Array.from(work).reduce((value, c) => (value * 31 + c.charCodeAt(0)) >>> 0, 0);
  return marks[work] ?? (['wave', 'curl', 'star'] as const)[hash % 3];
}

export function InkEndSign({ slug }: { slug: string }) {
  const stage = useRef<HTMLDivElement>(null);
  const mark = markFor(slug);

  useEffect(() => {
    const sign = stage.current;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!sign || reduced.matches || sign.closest('.still') || !('IntersectionObserver' in window))
      return;

    sign.classList.add('waiting');
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting && entry.intersectionRatio > 0.9)) return;
        observer.disconnect();
        sign.classList.remove('waiting');
        if (!reduced.matches && !sign.closest('.still')) sign.classList.add('drawing-in');
      },
      { threshold: 0.92 }
    );
    observer.observe(sign);
    return () => {
      observer.disconnect();
      sign.classList.remove('waiting', 'drawing-in');
    };
  }, [slug]);

  return (
    <div id="end" ref={stage} className="sign" data-mark={mark} aria-hidden="true">
      <svg viewBox="0 0 48 28">
        {drawings[mark].map(([delay, duration, d]) => (
          <path
            key={d}
            pathLength={1}
            d={d}
            style={
              {
                '--delay': `${delay}ms`,
                '--time': `${duration}ms`,
              } as CSSProperties
            }
          />
        ))}
      </svg>
    </div>
  );
}
