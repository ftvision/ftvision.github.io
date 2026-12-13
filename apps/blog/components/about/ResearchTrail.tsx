import type { Language } from '@/lib/i18n/language';
import { translate } from '@/lib/i18n/translations';

const topics = ['perception', 'memory'] as const;

const milestones = [
  { year: 2008, name: 'pku' },
  { year: 2013, name: 'hopkins' },
  { year: 2018, name: 'spatial' },
] as const;

// The monitor and the thought bubble sit halfway between the three campus landmarks.
function CampusSketch() {
  return (
    <svg viewBox="0 0 500 61" aria-hidden="true">
      <path
        opacity=".46"
        d="M5 54q31-2 68-.5t69-.3q21 .3 49 .6t51-.7q30-.7 57 .6t60-.2q18-.9 48 .2t86-.6"
      />
      <path opacity=".34" d="M31 56h23m69-.5 28 .7m72 0 23-.6m103 .4 13-.3m76 .3 29 .4" />

      {/* Peking University, west gate */}
      <g>
        <path
          fill="var(--sage)"
          d="M12 53q-2-7 4-7-3-9 4-11 5-1 6 7 6-1 5 11m37 0q0-7 5-6-1-6 5-6 5 0 4 7 6-1 5 5"
        />
        <path d="M19 52v-9m0 5-3-3m62 8v-5" />
        <path fill="var(--clay)" d="M26 32h48v21H26z" />
        <path fill="var(--paper)" d="M30 53V38h8v15m5 0V36h14v17m5 0V38h8v15" />
        <path d="M24 34q24 1 52 0M40.5 34v18m19-18v18M24 52h52" />
        <path fill="var(--sage)" d="M18 24q8 3 13-9 17 1 37-.3 5 12 14 9-4 6-10 6H29q-7 0-11-6Z" />
        <path d="M29 15q-3-1-2-3m43 3 3-3M23 27q31 1 54-.6M38 18l-3 6m12-6-1 6m15-6 3 6" />
        <path fill="var(--paper)" d="M41 27h18v6H41z" />
        <path d="M45 30h.7m2.6 0h.6m2.7 0h.6m2.4 0h.6" />
      </g>

      {/* Paired dots recall the Glass patterns used in the perceptual decision studies. */}
      <g transform="rotate(-2 150 36)">
        <path fill="var(--paper)" d="M145 44l-1 8h-5q-2 0-2 2h27q0-2-3-2h-5l-1-8" />
        <path
          fill="var(--clay)"
          d="M127 13q21 .6 46 0 3 0 3 3l-.6 27q0 3-3 3l-45 .3q-3-.2-3-3l-.2-27Q124 13 127 13Z"
        />
        <path fill="var(--paper)" d="M128 17h44l-.3 24-43.7.2Z" />
        <path
          strokeWidth="2"
          d="M133 24h.1m3-2h.1m5 0h.1m3-2h.1m9 0h.1m3 1h.1m6 2h.1m3 2h.1M133 31h.1m2 3h.1m6-7h.1m2-2h.1m7-1h.1m3 1h.1m6 2h.1m1 3h.1m6 1h.1m-2 3h.1m-25-3h.1m2 2h.1m4 2h.1m3 1h.1m7 0h.1m3-2h.1"
        />
        <path stroke="var(--pencil)" strokeWidth="2.5" d="M148 30h.1m4-1h.1" />
        <path d="M149 43.5h2m24-4c11 2 2 16 11 13m-4 1.5q.7-6 5-6 5 0 6 6Z" />
      </g>

      {/* Johns Hopkins, Gilman Hall */}
      <g>
        <path d="M207 17q4-1 5 3 2-5 6-5m-19 9q3-1 4 2 1-3 4-3" />
        <path fill="var(--clay)" d="M218 53V36l7-7h49l8 7v17Z" />
        <path fill="var(--paper)" d="M243 31V19l3-3q-1-5 4-8 5 2 4 8l3 3v12" />
        <path d="M250 8V4m-5 12h10m-14 4 18-.3m-13 4v5m8-5v5m-4-5v4m-33 8h65" />
        <path fill="var(--paper)" d="M235 53V36h30v17m-32-17 17-9 17 9Z" />
        <path d="M239 39v12m5-12v12m12-12v12m5-12v12M234 52h32m-42-12v3m5-3v3m-5 4v2m5-2v2m42-9v3m5-3v3m-5 4v2m5-2v2" />
        <path
          fill="var(--sage)"
          d="M247 52v-8a3 3 0 0 1 6 0v8m-44 1q-2-8 4-6 2-9 8-6 3 2 2 7 5-1 5 5m47 0q0-6 6-5-2-9 5-10 6 0 5 8 5 0 4 7"
        />
        <circle cx="250" cy="32.5" r="1.4" />
      </g>

      {/* A remembered pair of converging lines, from the work on visual memory. */}
      <g>
        <path
          fill="var(--paper)"
          d="M340 11q7-10 17-2 12-3 15 8 13 3 7 15 0 10-12 10-6 7-16 3-9 6-17-1-12 1-13-9-9-9 1-16 2-10 18-8Z"
        />
        <path d="m334 38 11-22m21 22-11-22" />
        <path stroke="var(--pencil)" strokeWidth="2.1" d="M342 21h16m-16 12h16" />
        <ellipse cx="328" cy="49" rx="3.4" ry="2.6" fill="var(--sage)" />
        <circle cx="320" cy="52" r="1.25" fill="currentColor" />
      </g>

      {/* The cap button is the origin of a small polar coordinate sketch. */}
      <g transform="rotate(-10 450 34)">
        <path fill="var(--sage)" d="M433 29v13q16-8 34 .4V29" />
        <path fill="var(--paper)" d="m419 26 31-11 31 12-31 10Z" />
        <path stroke="var(--pencil)" d="m450 26 21 3q4 1 3 13" />
        <path stroke="var(--pencil)" fill="var(--clay)" d="M474 40q-3 4-2 9l5-1Z" />
        <circle cx="450" cy="26" r="1.4" fill="currentColor" />
      </g>
      <g stroke="var(--pencil)">
        <path strokeDasharray="2 2.5" d="M452 23 474 5" />
        <path d="M460 17a14 14 0 0 1 3 9" />
        <circle cx="474" cy="5" r="2" fill="var(--pencil)" />
      </g>
    </svg>
  );
}

export function ResearchTrail({ language }: { language: Language }) {
  return (
    <div className="research-trail">
      <div className="research-topics">
        {topics.map((name) => (
          <span key={name} title={translate(language, `about.research.${name}.detail`)}>
            {translate(language, `about.research.${name}`)}
          </span>
        ))}
      </div>
      <CampusSketch />
      <ol role="list" aria-label={translate(language, 'about.research.timeline')}>
        {milestones.map(({ year, name }) => (
          <li key={name} title={translate(language, `about.research.${name}.detail`)}>
            <span>{translate(language, `about.research.${name}`)}</span>
            <span className="milestone-date">
              {name === 'spatial' && <>{translate(language, 'about.research.phd')} · </>}
              <time>{year}</time>
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
