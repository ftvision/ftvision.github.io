import type { Language } from '@/types/content';

// Two subjects from each issue, shared by the home drum and the archive.
// Original issue titles and dates stay in the MDX frontmatter.
const subjects: Record<string, Record<Language, string>> = {
  '017': { en: 'Clang & text editors', zh: 'Clang 与文本编辑器' },
  '016': { en: 'DALL·E & Rust', zh: 'DALL·E 与 Rust' },
  '015': { en: 'SLOs & microservices', zh: 'SLO 与微服务' },
  '014': { en: 'Stock options & puzzle design', zh: '股票期权与谜题设计' },
  '013': { en: 'Spacecraft CPUs & UNIX', zh: '航天器处理器与 UNIX' },
  '012': { en: 'Compilers & Raft', zh: '编译器与 Raft' },
  '011': { en: 'AlphaFold & FFT', zh: 'AlphaFold 与快速傅里叶变换' },
  '010': { en: 'Roblox & color palettes', zh: 'Roblox 与配色' },
  '009': { en: 'IPO filings & Rust performance', zh: '招股书与 Rust 性能' },
  '008': { en: 'Color contrast & video cards', zh: '色彩对比度与显卡' },
  '007': { en: 'QUIC & text layout', zh: 'QUIC 与文本排版' },
  '006': { en: 'CRDTs & Cloud Spanner', zh: 'CRDT 与 Cloud Spanner' },
  '005': { en: 'Abstraction & Stripe APIs', zh: '抽象层次与 Stripe API' },
  '004': { en: 'Startup failures & web history', zh: '创业失败与万维网史' },
  '003': { en: 'Salary negotiation & Git', zh: '薪资谈判与 Git' },
  '002': { en: 'Fusion energy & C++', zh: '核聚变与 C++' },
  '001': { en: 'Bird brains & linguistics', zh: '鸟类大脑与语言学' },
};

export function digestCaption(slug: string, language: Language) {
  const issue = /^digest-(\d+)$/.exec(slug)?.[1];
  const topic = issue && subjects[issue]?.[language];
  return topic ? { issue, topic } : null;
}
