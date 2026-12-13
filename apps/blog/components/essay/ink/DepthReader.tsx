'use client';

import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import type { ReadingPass } from '@/components/content/ReadingDepth';
import type { EssayReadingDepth } from '@/lib/essay-reading';
import type { Language, TocItem } from '@/types/content';

const modes: ReadingPass[] = ['spine', 'argument', 'full'];
type Selection = { pass: ReadingPass; overrides: Record<number, ReadingPass>; marked?: number };
type Chapter = { id: string; title: string; full: ReactNode; argument: ReactNode };
const DepthContext = createContext<{
  selection: Selection;
  select: (pass: ReadingPass, index?: number, fromEnd?: boolean) => void;
} | null>(null);

const entries = () => Array.from(document.querySelectorAll<HTMLElement>('#body .entry'));
const top = (el: Element) => el.getBoundingClientRect().top;

function readSelection(defaultPass: ReadingPass): Selection {
  const query = new URLSearchParams(location.search);
  const pass = modes.find((mode) => mode === query.get('depth')) ?? defaultPass;
  const overrides: Selection['overrides'] = {};
  const count = entries().length;
  for (const item of query.get('open')?.split(',') ?? []) {
    const match = /^(\d+)-([012])$/.exec(item);
    if (!match) continue;
    const i = Number(match[1]) - 1;
    const level = modes[Number(match[2])];
    if (i >= 0 && i < count && level !== pass) overrides[i] = level;
  }
  const marked = Object.keys(overrides)
    .map(Number)
    .find((i) => overrides[i] !== 'spine');
  return { pass, overrides, marked };
}

function storeSelection({ pass, overrides }: Selection, anchor?: string) {
  const url = new URL(location.href);
  url.searchParams.set('depth', pass);
  const changes = Object.entries(overrides).map(
    ([i, mode]) => Number(i) + 1 + '-' + modes.indexOf(mode)
  );
  if (changes.length) url.searchParams.set('open', changes.join(','));
  else url.searchParams.delete('open');
  url.hash = anchor ?? '';
  history.replaceState(history.state, '', url);
}

export function DepthProvider({
  defaultPass,
  children,
}: {
  defaultPass: ReadingPass;
  children: ReactNode;
}) {
  // The exported HTML must be readable in its entirety before hydration.
  const [selection, setSelection] = useState<Selection>({ pass: 'full', overrides: {} });
  const pin = useRef<{ node: HTMLElement; y: number; reveal: boolean }>();
  const restoring = useRef(false);

  useEffect(() => {
    const load = () => {
      restoring.current = true;
      setSelection(readSelection(defaultPass));
    };
    const reader = document.querySelector<HTMLElement>('.ink-reader');
    function releaseSpace() {
      if (!reader) return;
      const reserved = parseFloat(reader.style.getPropertyValue('--reserved'));
      if (reserved && window.scrollY + innerHeight < document.documentElement.scrollHeight - reserved) {
        reader.style.removeProperty('--reserved');
      }
    }
    load();
    window.addEventListener('popstate', load);
    window.addEventListener('scroll', releaseSpace, { passive: true });
    return () => {
      window.removeEventListener('popstate', load);
      window.removeEventListener('scroll', releaseSpace);
      reader?.style.removeProperty('--reserved');
    };
  }, [defaultPass]);

  function select(mode: ReadingPass, index?: number, fromEnd = false) {
    const items = entries();
    const i = index ?? (window.scrollY < 44 ? -1 : items.filter((item) => top(item) <= 54).length - 1);
    const node = items[i];
    if (node) {
      const y = top(node);
      pin.current = {
        node,
        y: (fromEnd || index == null) && y < 18 ? 48 : y,
        reveal: index != null && !fromEnd && mode !== 'spine',
      };
      if (fromEnd) node.querySelector('button')?.focus({ preventScroll: true });
    }
    const overrides = index == null ? {} : { ...selection.overrides };
    const pass = index == null ? mode : selection.pass;
    if (index != null) {
      if (mode === pass) delete overrides[index];
      else overrides[index] = mode;
    }
    const next = { pass, overrides, marked: mode === 'spine' ? undefined : i };
    storeSelection(next, node?.id);
    setSelection(next);
  }

  useLayoutEffect(() => {
    const target = pin.current;
    pin.current = undefined;
    if (target) {
      const { node, y, reveal } = target;
      const reader = node.closest<HTMLElement>('.ink-reader')!;
      const destination = window.scrollY + top(node) - y;
      // Avoid jumping up when the last chapter shrinks near the page bottom.
      reader.style.removeProperty('--reserved');
      const shortage = destination + innerHeight - document.documentElement.scrollHeight;
      if (shortage > 0) reader.style.setProperty('--reserved', Math.ceil(shortage) + 'px');
      window.scrollTo(0, destination);
      if (reveal) {
        const offset = node.querySelector('.row')!.getBoundingClientRect().bottom + 160 - innerHeight;
        if (offset > 0)
          window.scrollBy({
            top: offset,
            behavior: reader.classList.contains('still') ? 'auto' : 'smooth',
          });
      }
    } else if (restoring.current && location.hash) {
      // Match encoded IDs without decoding a possibly malformed inbound hash.
      const item = entries().find((el) => '#' + encodeURIComponent(el.id) === location.hash);
      item?.scrollIntoView({ block: 'start' });
    }
    restoring.current = false;
    document.dispatchEvent(new Event('ink:change'));
  }, [selection]);

  return <DepthContext.Provider value={{ selection, select }}>{children}</DepthContext.Provider>;
}

export function DepthMenu({ copy, lang }: { copy: EssayReadingDepth['passCopy']; lang: Language }) {
  const {
    selection: { pass, overrides },
    select,
  } = useContext(DepthContext)!;
  const zh = lang === 'zh';
  const labels = zh ? ['提纲', '论证', '全文'] : ['Outline', 'Argument', 'Full essay'];
  const reset = zh
    ? ['全部收起', '恢复论证', '恢复全文']
    : ['Collapse all', 'Reset sections', 'Expand all'];
  const active = modes.indexOf(pass);
  return (
    <nav
      id="depth"
      aria-label={zh ? '阅读层次' : 'Reading depth'}
      data-mode={pass}
      style={{ '--which': active } as CSSProperties}
    >
      {modes.map((mode, i) => (
        <button
          key={mode}
          className="mode"
          data-pass={mode}
          aria-pressed={mode === pass}
          aria-label={[labels[i], copy[mode]?.time].filter(Boolean).join(' ')}
          aria-describedby={'depth-' + mode}
          onClick={() => select(mode)}
        >
          <span>{labels[i]}</span>
          <span className="minute">{copy[mode]?.time}</span>
          <span className="sr" id={'depth-' + mode}>
            {copy[mode]?.summary}
          </span>
        </button>
      ))}
      <span className="cursor" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      <button className="restore" hidden={!Object.keys(overrides).length} onClick={() => select(pass)}>
        <span aria-hidden="true">↺ </span>
        <span>{reset[active]}</span>
      </button>
    </nav>
  );
}

export function DepthBody({
  lang,
  index,
  openings,
  sections,
  closing,
}: {
  lang: Language;
  index?: TocItem;
  openings: Record<ReadingPass, ReactNode>;
  sections?: Chapter[];
  closing?: ReactNode;
}) {
  const {
    selection: { pass },
  } = useContext(DepthContext)!;
  return (
    <>
      <div id="opening" className="writing">
        {openings[pass]}
      </div>
      {index && (
        <div id="body">
          <h2 className="type-h2 indexTitle sr" id={index.id}>
            {index.title}
          </h2>
          {sections?.map((chapter, i) => (
            <Entry key={chapter.id} chapter={chapter} i={i} lang={lang} />
          ))}
        </div>
      )}
      {pass === 'full' && closing && (
        <div id="closing" className="writing">
          {closing}
        </div>
      )}
    </>
  );
}

function Entry({ chapter, i, lang }: { chapter: Chapter; i: number; lang: Language }) {
  const {
    selection: { pass, overrides, marked },
    select,
  } = useContext(DepthContext)!;
  const level = overrides[i] ?? pass;
  const open = level !== 'spine';
  const full = level === 'full';
  const zh = lang === 'zh';
  const detail = useRef<HTMLDivElement>(null);
  const before = useRef<number>();
  const [previous, setPrevious] = useState<ReadingPass>('spine');
  // Keep the previous content mounted only until the closing fold completes.
  const visible = open ? level : previous;

  function toggle(next: ReadingPass, fromEnd = false) {
    const el = detail.current!;
    if (!el.closest('.still') && (!fromEnd || top(el.parentElement!) >= 48)) {
      before.current = el.getBoundingClientRect().height;
    }
    setPrevious(before.current != null && next === 'spine' ? level : 'spine');
    select(next, i, fromEnd);
  }

  useLayoutEffect(() => {
    const el = detail.current!;
    const start = before.current;
    before.current = undefined;
    if (start == null) {
      if (open && previous !== 'spine') setPrevious('spine');
      return;
    }
    // Animate only the portion visible on paper, even for very long chapters.
    const limit = Math.max(150, innerHeight - top(el) + 32);
    const from = Math.min(start, limit);
    const to = open ? Math.min(el.scrollHeight, limit) : 0;
    el.inert = !open;
    el.classList.add('folding');
    const anim = el.animate(
      [
        { height: from + 'px', opacity: open ? 0.45 : 1 },
        { height: to + 'px', opacity: open ? 1 : 0.3 },
      ],
      {
        duration: 145 + Math.min(160, Math.sqrt(Math.abs(to - from)) * 7),
        easing: 'cubic-bezier(.29,.05,.18,1)',
      }
    );
    const finish = () => {
      el.classList.remove('folding');
      el.inert = false;
      anim.cancel();
    };
    anim.onfinish = () => {
      finish();
      setPrevious('spine');
      requestAnimationFrame(() => document.dispatchEvent(new Event('ink:change')));
    };
    return finish;
  }, [level, open, previous]);

  const id = 'reading-' + (i + 1);
  return (
    <section
      className={marked === i ? 'entry marked' : 'entry'}
      data-section={i}
      id={chapter.id}
      data-level={modes.indexOf(level)}
    >
      <h3 className="type-h3 row">
        <button
          aria-expanded={open}
          aria-controls={id}
          onClick={() => toggle(open ? 'spine' : pass === 'full' ? 'full' : 'argument')}
        >
          <span className="number">
            {String(i + 1).padStart(2, '0')}
            <svg className="loop" viewBox="0 0 35 26" aria-hidden="true">
              <path
                className="round"
                pathLength="1"
                d="M23.6 2.8C14.5 1.5 2.4 6.2 2.5 14.6C2.6 21.7 13 24.9 23.4 21.8C30.1 19.8 34.6 14.4 32 8.5C29.6 3.1 20.9 2.2 14.5 4.5"
              />
              <path className="dash" pathLength="1" d="M19.9 24.1Q26.6 23.6 30.7 20.4" />
            </svg>
          </span>
          <span className="statement">{chapter.title}</span>
          <span className="fold" aria-hidden="true" />
        </button>
      </h3>
      <div className="detail" ref={detail} id={id} hidden={visible === 'spine'}>
        {visible !== 'spine' && (
          <>
            <div className="writing">{chapter[visible]}</div>
            <div className="actions">
              <button className="change" onClick={() => toggle(full ? 'argument' : 'full', true)}>
                {full
                  ? zh
                    ? '只读本节论证'
                    : 'Read the argument'
                  : zh
                    ? '读本节全文'
                    : 'Read full section'}
              </button>
              <button className="collapse" onClick={() => toggle('spine', true)}>
                {zh ? '收起' : 'Collapse'}
              </button>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
