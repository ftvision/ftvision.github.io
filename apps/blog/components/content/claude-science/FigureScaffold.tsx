"use client";

import * as React from "react";
import { useLanguage } from "@/lib/i18n";
import { cn } from "@/lib/utils";

interface FigureScaffoldProps {
  eyebrow: string;
  title: string;
  description: string;
  caption: React.ReactNode;
  captionZh?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export function FigureScaffold({
  eyebrow,
  title,
  description,
  caption,
  captionZh,
  children,
  className,
}: FigureScaffoldProps) {
  const { language } = useLanguage();

  return (
    <figure aria-label={title} className={cn("my-10 min-w-0", className)}>
      <div className="border-y border-border py-5 sm:py-6">
        <header className="grid gap-3 border-b border-border pb-5 md:grid-cols-[minmax(0,0.85fr)_minmax(18rem,1.15fr)] md:items-end md:gap-8">
          <div className="min-w-0">
            <p className="type-overline mb-2 text-action-primary">{eyebrow}</p>
            <h3 className="type-h3 text-figure-primary">{title}</h3>
          </div>
          <p className="type-body-sm m-0 max-w-2xl text-figure-secondary">
            {description}
          </p>
        </header>
        <div className="min-w-0 pt-5 sm:pt-6">{children}</div>
      </div>
      <figcaption className="type-caption mt-3 max-w-3xl text-figure-muted">
        {language === "zh" && captionZh ? captionZh : caption}
      </figcaption>
    </figure>
  );
}
