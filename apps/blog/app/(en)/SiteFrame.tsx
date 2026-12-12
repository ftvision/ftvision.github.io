'use client';

import { usePathname } from 'next/navigation';
import {
  LanguageToggle,
  ModeToggle,
  SiteFooter,
  SiteHeader,
  ThemeSelector,
} from '@/components/layout';

// The personal homepage supplies its own navigation. The shared layout
// persists when readers follow a link or return via browser history.
export function SiteFrame({ children }: { children: React.ReactNode }) {
  const home = usePathname() === '/';
  return (
    <>
      {!home && (
        <SiteHeader
          actions={
            <div className="flex items-center gap-1">
              <LanguageToggle />
              <ThemeSelector />
              <ModeToggle />
            </div>
          }
        />
      )}
      <main className="flex-1">{children}</main>
      {!home && <SiteFooter />}
    </>
  );
}
