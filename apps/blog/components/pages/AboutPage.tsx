import { socialLinks } from '@/components/about/aboutData';
import { FailureLetters } from '@/components/about/FailureLetters';
import { ResearchTrail } from '@/components/about/ResearchTrail';
import { InkArchiveHeader } from '@/components/essay/ink/InkArchiveHeader';
import type { Language } from '@/lib/i18n/language';
import './about.css';

export interface AboutPageProps {
  language?: Language;
}

function ResearchHistory({ language }: { language: Language }) {
  const zh = language === 'zh';
  return (
    <section id="academia" className="research-history" aria-labelledby="research-heading">
      <h2 className="type-h2" id="research-heading">
        {zh ? '做研究的那些年' : 'My past life as a researcher'}
      </h2>
      <p className="writing">
        {zh
          ? '我以前在北大和约翰霍普金斯做认知心理学研究。我关心注意和记忆怎样影响视觉，人能否在不经意间学到规律，又怎样在不确定时做判断。'
          : 'I used to be a cognitive psychologist. At Peking University and Johns Hopkins, I studied how attention and memory shape what we see, whether we can pick up patterns without realizing it, and how we make decisions under uncertainty.'}
        &nbsp;
        <a href={socialLinks.googleScholar} target="_blank" rel="noopener noreferrer">
          Google Scholar
        </a>
      </p>
      <ResearchTrail language={language} />
    </section>
  );
}

export function AboutPage({ language = 'en' }: AboutPageProps) {
  return (
    <div className="archive ink-about">
      <InkArchiveHeader language={language} section="about" />
      <p className="writing">
        {language === 'zh' ? (
          <>
            我一直觉得，理解人的心智<span className="phrase">和构建机器智能，</span>其实是同一件事。
          </>
        ) : (
          'To me, understanding a mind and building one are the same project.'
        )}
      </p>
      <FailureLetters language={language} />
      <ResearchHistory language={language} />
    </div>
  );
}
