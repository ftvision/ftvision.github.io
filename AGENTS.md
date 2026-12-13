# AGENTS.md

Repository guidance for coding agents. Keep this file short; follow links for
details only when the task needs them.

## What This Repo Is

This is Feitong Yang's personal blog and writing system: a Next.js/MDX blog app
inside a pnpm/Turborepo monorepo, with a reusable design system and bilingual
English/Chinese content.

Start here:

- Human-facing overview: `README.md`
- Blog/dev details: `CLAUDE.md`
- Architecture docs: `plan/ARCHITECTURE.md`, `plan/docs/DEVELOPER_GUIDE.md`
- Writing workflow: `plan/writing-workflow/README.md`

## Key Commands

```bash
pnpm install
pnpm --filter @blog/tokens build
pnpm --filter @blog/blog dev
pnpm --filter @blog/storybook dev
pnpm build
npx playwright test --project=blog
```

Use the narrowest relevant validation command. Build tokens after token changes.
Follow the local Playwright webServer settings for Storybook.

## Project Map

- `apps/blog/` - Next.js blog app, routes, MDX content, blog components.
- `apps/blog/content/essays/` - essay MDX files.
- `apps/blog/content/periodics/` - digest/periodic MDX files.
- `apps/blog/content/series/` - series/resource MDX files.
- `packages/tokens/` - design tokens.
- `packages/ui/` - reusable UI components.
- `plan/` - planning, architecture, SEO, and writing workflow docs.

## Code Guidelines

- Follow existing patterns before creating new abstractions.
- Lower design-system layers must not import from higher layers.
- Use semantic token classes instead of hardcoded colors.
- For blog UI, use `type-*` typography classes for headings and body styles.
- Add or update tests when behavior changes; keep docs-only changes lightweight.

See `CLAUDE.md` and `plan/docs/DESIGN_SYSTEM.md` for detailed component,
theme, i18n, and testing guidance.

## Editorial Publication Design

For landing, Essays, Series, About, reading pages, bilingual typography, or
interactive publication surfaces, load
`.codex/skills/editorial-publication-design/SKILL.md` before editing. It routes
work through the canonical typography and responsive-composition contracts;
`design-qa.md` is visual-review history, not the current specification.

## Editorial work

For essay development and distribution, follow `plan/writing-workflow/README.md`. Use the provided GitHub issue or draft its body locally first. Track idea, thesis, strongest objection, reader, angle, outline, draft/PR, packaging, distribution and outcomes there. Avoid heavier processes unless asked. For a scoped edit, preserve the requested scope.

Preserve authorship. Prioritize thesis, structure and line feedback. Only overwrite authored prose on request. Check `type`, `topics`, `lang` and `draft`. Use a branch and linked PR for repository prose changes within authorization. Drafting alone does not authorize posting.
