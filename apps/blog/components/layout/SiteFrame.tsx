'use client';

import { usePathname } from 'next/navigation';
import {
  LanguageToggle,
  ModeToggle,
  SiteFooter,
  SiteHeader,
  ThemeSelector,
} from '@/components/layout';

// The profile, collections and readers supply their own navigation. The shared layout
// persists when readers follow a link or return via browser history.
export function SiteFrame({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const standalone =
    /^\/(?:zh\/?)?$/.test(path) ||
    /^\/(?:zh\/)?(?:essays|series|periodics|about)(?:\/|$)/.test(path);
  return (
    <>
      {!standalone && (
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
      {!standalone && <SiteFooter />}
    </>
  );
}
