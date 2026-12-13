import { InkIcon } from '@/components/essay/ink/InkIcon';
import {
  failedEducation,
  failedJobs,
  failedPublications,
  sectionLabels,
  type Locale,
} from './aboutData';
import './failure-letters.css';

type Attempt = {
  name: string;
  year: string;
  detail: string;
  result: string;
  note?: string;
  story?: boolean;
  decision?: 'declined' | 'silent';
  subject?: 'school' | 'research';
};

// A record can be an offer I turned down, a rejection or no reply at all.
// Keep the original order within each year, including repeat submissions.
function attempts(language: Locale): Attempt[] {
  const zh = language === 'zh';
  const records: Attempt[] = [
    ...failedJobs[language].map(({ company, role, location, year, result, decision }) => ({
      name: company,
      year,
      detail: [role, location].join(' · '),
      decision,
      result: outcome(result, decision, zh),
      note: later(company, year, zh),
      story: company === 'Cursor' && year === '2026',
    })),
    ...failedEducation[language].map(({ school, program, location, year, result, decision }) => ({
      name: school,
      subject: 'school' as const,
      year,
      detail: [program, location].join(' · '),
      decision,
      result: outcome(result, decision, zh),
    })),
    ...failedPublications[language].map(({ journal, title, authors, year, result }) => ({
      name: journal || title,
      subject: 'research' as const,
      year,
      detail: [journal && title, authors].filter(Boolean).join(' · '),
      result,
    })),
  ];
  return records.sort((a, b) => Number(b.year) - Number(a.year));
}

// Clarify who made the decision when a short label stands on its own.
function outcome(result: string, decision: Attempt['decision'], zh: boolean) {
  if (decision === 'declined') return zh ? '我没有接受这份 offer。' : 'I turned down the offer.';
  if (decision === 'silent')
    return zh ? '招聘人员联系我之后，就没了下文。' : 'A recruiter reached out. I never heard back.';
  switch (result) {
    case '系统设计第一轮面试后被拒':
      return '第一轮系统设计面试后，我被拒了。';
    case 'Rejected after first-round system design interview':
      return 'I didn’t make it past the first system design interview.';
    default:
      return result;
  }
}

function later(company: string, year: string, zh: boolean) {
  switch (company + year) {
    case 'OpenAI2024':
      return zh ? '2026 年，我加入了 OpenAI。' : 'In 2026, I joined OpenAI.';
    case 'Google2015':
    case 'Google2017':
      return zh
        ? '2018 年，我去了 Google 做软件工程师。'
        : 'In 2018, I joined Google as a software engineer.';
    case 'Akuna Capital2016':
      return zh
        ? '第二年，我在这里做了量化交易实习生。'
        : 'The next summer, I interned here in quantitative trading.';
  }
}

// A note slips out of the pocket only after the flap clears the fold.
function Envelope({ record }: { record: Attempt }) {
  return (
    <svg viewBox="0 0 36 32" aria-hidden="true" className="mail">
      <path className="back" d="M3 8.7Q18 8 32.7 8.8L33 28Q17 28.6 3.2 28Z" />
      <path className="flap" d="M3 8.7Q10 14.3 16.4 18.6Q18 19.8 19.7 18.5L32.7 8.8Q20 8 3 8.7Z" />
      <g className="letter">
        <path fill="white" d="M6.3 23 6 7Q16 6.3 29.4 7L30 23Z" />
        <path d="M10.3 11.3Q16 11 24 11.3M10.3 14.9l9-.1" />
      </g>
      <path
        className="pocket"
        d="M3 8.7Q10 14.3 16.4 18.6Q18 19.8 19.7 18.5L32.7 8.8 33 28Q17 28.6 3.2 28Z"
      />
      <path className="seam" d="M3.5 27.5Q8.1 22.7 14.4 17.8M21.8 17.5Q28 22.5 32.5 27.6" />
      {record.decision === 'declined' && (
        <g className="address">
          <path fill="white" d="M3 8.7Q18 8 32.7 8.8L33 28Q17 28.6 3.2 28Z" />
          <path className="stamp" d="M24.1 11.2l5.1.2-.2 5.3-5-.2Z" />
          <path d="M8 18.6q4.8-.5 10.3-.2M8 22.2q6-.3 14.2-.1" />
        </g>
      )}
      {record.subject === 'research' && (
        <path
          className="clip"
          d="M7.3 12.2 7.1 6.7C7 3 12.2 2.8 12.3 6.5l.2 8.8c0 2.6-3.5 2.8-3.5.3L8.9 8"
        />
      )}
      {record.subject === 'school' && (
        <path
          className="airmail"
          d="m5.7 23.4-.1 3m3.6-2.9-.1 3m3.5-2.9-.1 3"
          transform="skewX(-24) translate(11 -1)"
        />
      )}
      {(record.note || record.story) && <circle className="seal" cx="18" cy="18.4" r="2.4" />}
    </svg>
  );
}

function Outcome({ record, zh }: { record: Attempt; zh: boolean }) {
  const { name, year, detail, result, note, story } = record;
  return (
    <div className="attempt">
      <div className="attempt-title">
        <h3 className="type-h3">{name}</h3>
        <time dateTime={year}>{year}</time>
      </div>
      {detail && <p className="attempt-detail">{detail}</p>}
      <p className="writing">{result}</p>
      {(note || story) && (
        <p className="postscript">
          <svg width="23" height="15" viewBox="0 0 23 15" aria-hidden="true">
            <path pathLength="1" d="M2 1C3.6 9.4 9 12 20.3 9.1M15.7 6.2L21 9 16.8 13.4" />
          </svg>
          {story ? (
            <a
              href={
                zh
                  ? '/zh/essays/your-own-rejection-letter-zh/'
                  : '/essays/your-own-rejection-letter/'
              }
            >
              {zh
                ? '两年前，我先给自己写了封拒信。'
                : 'Two years earlier, I wrote my own rejection letter.'}
            </a>
          ) : (
            note
          )}
        </p>
      )}
    </div>
  );
}

export function FailureLetters({ language }: { language: Locale }) {
  const zh = language === 'zh';
  const records = attempts(language);
  const first = records.find((r) => r.name === 'OpenAI' && r.year === '2024') ?? records[0];
  const title = sectionLabels[language].resumeOfFailures;
  return (
    <section id="failures" aria-labelledby="failures-heading" className="failure-letters">
      <div className="mail-top">
        <h2 className="type-h2" id="failures-heading">
          {title}
        </h2>
        <label
          className="mail-switch"
          title={zh ? '切换信封与列表' : 'Switch between letters and list'}
        >
          <input
            type="checkbox"
            aria-label={zh ? '以列表显示全部记录' : 'Show all entries as a list'}
          />
          <span className="to-list">
            {zh ? '全部 ' + records.length + ' 条' : 'All ' + records.length}
          </span>
          <InkIcon name="contents" />
          <span className="to-mail">{zh ? '回到信封' : 'Letters'}</span>
          <svg className="to-mail" viewBox="0 0 22 22" width="21" height="21" aria-hidden="true">
            <path d="M2 5.2Q10.8 4.8 20 5.3L20.2 17.2Q12 17.7 2 17Z M2 5.2 11 12.5 20 5.3 M2 17l6.6-6.2 M13.4 10.8 20.2 17.2" />
          </svg>
        </label>
      </div>
      <p className="writing mail-intro">
        {zh ? (
          <>
            有时<span className="received">对方说不</span>，有时
            <span className="declined">我说不</span>，有时<span className="silent">没有回音</span>。
          </>
        ) : (
          <>
            Sometimes <span className="received">they said no</span>. Sometimes{' '}
            <span className="declined">I did</span>. Sometimes I{' '}
            <span className="silent">never heard back</span>.
          </>
        )}
      </p>
      <div className="mail-grid">
        {records.map((record, i) => {
          const label = [record.year, record.name, record.detail].filter(Boolean).join(' · ');
          return (
            <div className="mail-entry" key={label} data-decision={record.decision ?? 'received'}>
              <label
                className="letter-pick"
                title={[
                  record.name,
                  record.year,
                  record.subject === 'school' && (zh ? '求学' : 'Education'),
                  record.subject === 'research' && (zh ? '投稿与基金' : 'Papers and grants'),
                  (record.note || record.story) && (zh ? '有后续' : 'With a postscript'),
                ]
                  .filter(Boolean)
                  .join(' · ')}
              >
                <input
                  type="radio"
                  name="attempt"
                  defaultChecked={record === first}
                  aria-label={label}
                  aria-describedby={'result-' + i}
                />
                <Envelope record={record} />
              </label>
              <div className="letter-body" id={'result-' + i}>
                <Outcome record={record} zh={zh} />
              </div>
            </div>
          );
        })}
      </div>
      <p className="credit">
        {zh
          ? '这份失败简历的灵感来自 Johannes Haushofer 教授。'
          : 'Inspired by Johannes Haushofer’s CV of Failures.'}
      </p>
    </section>
  );
}
