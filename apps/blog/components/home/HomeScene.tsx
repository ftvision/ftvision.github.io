'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { InkIcon } from '@/components/essay/ink/InkIcon';
import { localizePathname, type Language } from '@/lib/i18n/language';
import { mountHome } from './wedge';

function WedgeItem({
  href,
  label,
  children,
}: {
  href: string;
  label: string;
  children: ReactNode;
}) {
  return (
    <a className="item" href={href}>
      <span className="bloom">
        <svg className="leaf" viewBox="-55 -112 110 112" aria-hidden="true">
          <use href="#leaf" />
          <use className="ticks" href="#attention" />
        </svg>
        <span className="icon-group">
          {children}
          <span className="label">{label}</span>
        </span>
      </span>
    </a>
  );
}

function WedgeMenu({ language }: { language: Language }) {
  const zh = language === 'zh';
  return (
    <>
      <div className="meter" aria-hidden="true">
        <svg viewBox="0 0 32 32">
          <path
            d="M16 1.9C24.2 2 30.2 8.1 30 16.5S23.6 30.3 15.7 30.1C7.2 30 1.5 23.3 1.9 15.4S8 1.7 16 1.9Z"
            fill="#fffaf3"
            stroke="#e2d4c5"
            strokeWidth="1.3"
          />
          <g fill="#5c3c32">
            <ellipse cx="8.5" cy="14.9" rx="1.9" ry="2.8" transform="rotate(-30 8.5 14.9)" />
            <ellipse cx="12.9" cy="10.9" rx="2" ry="3.1" transform="rotate(-14 12.9 10.9)" />
            <ellipse cx="19.1" cy="10.9" rx="2" ry="3.1" transform="rotate(14 19.1 10.9)" />
            <ellipse cx="23.5" cy="14.9" rx="1.9" ry="2.8" transform="rotate(30 23.5 14.9)" />
            <path d="M9.7 21.6C9.7 19.7 13.8 15 16 15S22.3 19.3 22.3 21.7C22.1 25.1 18.6 23.1 16 23.1S9.8 25.1 9.7 21.6Z" />
          </g>
          <path
            className="arc"
            pathLength="100"
            d="M16 1.9C24.2 2 30.2 8.1 30 16.5S23.6 30.3 15.7 30.1C7.2 30 1.5 23.3 1.9 15.4S8 1.7 16 1.9Z"
          />
        </svg>
      </div>
      <nav id="navigation" aria-label={zh ? '主导航' : 'Main'} data-layout="wedge">
        <svg width="0" height="0" className="definitions" aria-hidden="true">
          <defs>
            {/* Every leaf shares a slightly uneven curve, with a soft inside corner. */}
            <g id="leaf">
              <path
                stroke="currentColor"
                strokeWidth="1.36"
                strokeLinejoin="round"
                strokeLinecap="round"
                d="M-37.8-89C-14.6-100.6 13.8-100.9 37.8-89.5Q44.1-86.6 40.7-80C32.2-63.5 21.4-43.6 12-26.2Q10.2-22.9 6.6-24.4C2.7-25.9-2.7-25.8-7.3-24.1Q-10.4-23.1-12.2-26.5C-21.8-45.1-30.8-61.3-41-80.5Q-44.1-86-37.8-89Z"
              />
              <path
                fill="currentColor"
                d="M-37-89.5C-28-94.4-12-97.7 3-97.1C-12-97.4-28.7-93.6-37-89.5Z"
              />
            </g>
            <g id="attention" fill="currentColor">
              <path d="M-7.8-101.7Q-12.8-106.4-10.9-107.1Q-9.3-107.7-7.8-101.7M-.3-102C-1.4-105.1-1.4-110.8.2-110.5Q1.9-110.5-.3-102M6.9-101.4Q9.7-108.8 11.1-107.5Q12.3-106.8 6.9-101.4" />
            </g>
          </defs>
        </svg>
        <WedgeItem href={localizePathname('/essays/', language)} label={zh ? '文章' : 'Essays'}>
          <svg className="drawing essay" viewBox="0 0 34 28" aria-hidden="true">
            <g transform="rotate(-9 14.5 14)">
              <path
                fill="#fffefd"
                d="M5.6 3Q11.3 2.3 18.4 2.9L23.3 8.3Q23.9 15.6 23.2 24.3Q14.7 25 5.9 24.3Q5.1 15 5.6 3Z"
              />
              <path fill="#ffbeab" d="M18.4 3L18.2 8.5L23.2 8.2Z" />
              <path
                d="M9 10.8Q12.2 10.3 15.3 10.7M9.2 14.7Q13.6 14.2 17.6 14.6M9.4 18.4L13.9 18.2"
                strokeWidth="1.15"
              />
            </g>
            <g className="pencil">
              <path
                fill="#f2bd7b"
                d="M17.8 16.7L27.8 4.4Q29.3 3.2 31.5 5.9Q32 6.6 31.4 7.6L21.4 19.8L15.8 22Z"
              />
              <path
                fill="#ffb9a6"
                d="M25.9 6.8L27.8 4.4Q29.5 3 31.5 6Q31.9 6.7 31.4 7.6L29.6 9.8Z"
              />
              <path fill="#fff2de" d="M17.8 16.7Q19.5 17.1 21.4 19.8L15.8 22Z" />
              <path fill="#362321" stroke="none" d="M17 18.8L19 20.6L15.6 22.3Z" />
            </g>
          </svg>
        </WedgeItem>
        <WedgeItem href={localizePathname('/series/', language)} label={zh ? '系列' : 'Series'}>
          <svg className="drawing books" viewBox="0 0 34 28" aria-hidden="true">
            <path
              fill="#f0bb79"
              d="M29 18.5Q27.6 21.3 28.8 24.5Q17 25.3 6.3 24.6C3.1 24.5 2.7 18.9 6.2 18.3Z"
            />
            <path
              d="M7.8 18.6Q6.6 21.5 8 24.2M10.1 18.7Q9.2 21.9 10.1 24.3M23.9 19.1L23.8 24.1"
              strokeWidth="1"
            />
            <path
              fill="#fffaf3"
              d="M6.1 12.1L28.4 11.3Q31.1 11.4 30.6 15.6Q30.4 18.4 28.9 18.6L5.4 18.4Q7.1 15.4 6.1 12.1Z"
            />
            <path
              fill="#7eacca"
              d="M25.7 11.8Q27.3 15.1 25.4 18.5L28.9 18.6Q30.9 18 30.7 14Q30.6 11.1 28.4 11.3Z"
            />
            <path d="M6.8 15.2L12.7 15M20.7 14.9L25.8 14.9" strokeWidth=".88" />
            <path
              fill="#ffad97"
              d="M14 14.6L18.8 14.5L18.7 21.3L16.5 19.5L14.1 21.7Z"
              strokeWidth="1.08"
            />
            <g className="top-book">
              <path
                fill="#ffcab1"
                d="M27.4 2.7Q17.8 2.8 6.2 5C3.4 5.8 3.7 11.9 7.2 11.9L28.1 9.5Q26.7 6.7 27.4 2.7Z"
              />
              <path
                d="M8.8 5.1Q7.8 8.1 9.6 11.2M22.7 3.7Q22.5 7.3 23.5 9.9M14.1 7.6L18.1 7.1"
                strokeWidth="1.05"
              />
            </g>
          </svg>
        </WedgeItem>
        <WedgeItem href={localizePathname('/about/', language)} label={zh ? '关于' : 'About'}>
          <canvas className="drawing portrait" width="136" height="112" aria-hidden="true"></canvas>
        </WedgeItem>
        <button type="button" aria-label={zh ? '关闭导航' : 'Close navigation'} className="close">
          <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
            <path
              className="hub"
              d="M14.6 2.2C21.3 2.5 25.8 7.8 25.6 14.2C25.4 21.2 20.7 26.1 13.5 25.9C6.9 25.8 2 20.8 2.3 13.6C2.4 7.6 7.7 1.7 14.6 2.2Z"
            />
            <path
              fill="currentColor"
              d="M10.2 9.7C11.4 9.1 17.3 16 18.2 17.1Q18.9 18.9 17.1 18.1C14.8 16.2 8.7 10.6 10.2 9.7M9.9 18.1Q8.5 17 17.4 9.9Q19.1 9.3 18.2 11Q11.3 19.2 9.9 18.1"
            />
          </svg>
        </button>
      </nav>
    </>
  );
}

export function HomeScene({
  language,
  name,
  children,
}: {
  language: Language;
  name: string;
  children: ReactNode;
}) {
  const zh = language === 'zh';
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (root.current) return mountHome(root.current);
  }, [language]);

  return (
    <div ref={root} className="personal-home" lang={zh ? 'zh-Hans' : 'en'}>
      <header>
        <h1>
          <span>{name}</span>
        </h1>
        <a
          className="home-language"
          href={zh ? '/' : '/zh/'}
          hrefLang={zh ? 'en' : 'zh'}
          lang={zh ? 'en' : 'zh-Hans'}
          aria-label={zh ? 'Switch to English' : '切换到中文'}
        >
          <InkIcon name="translate" />
        </a>
      </header>
      <div className="pet-layer">
        <span className="period" aria-hidden="true"></span>
        <button
          type="button"
          className="cat"
          data-cat="mochi"
          aria-label={zh ? '打开导航' : 'Open navigation'}
          aria-describedby="mochi-name"
          aria-controls="navigation"
          aria-expanded="false"
        >
          <canvas id="mochi" width="504" height="300" aria-hidden="true"></canvas>
          <span className="hint" aria-hidden="true">
            {zh ? '长按' : 'Press and hold'}
          </span>
          <span id="mochi-name" className="name" lang="zh-Hans">
            麻球
          </span>
        </button>
      </div>

      {children}
      <WedgeMenu language={language} />
    </div>
  );
}
