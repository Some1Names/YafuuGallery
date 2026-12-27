# After the anime Implementation Plan

**Goal:** Tell a reader which manga chapter follows the anime season they finished, and open it.

**Architecture:** A script stores MangaBaka's start/end texts for catalogue titles. Pure functions in `lib/anime/` turn a text into seasons and a season plus a chapter list into the chapter to open. A list page, a redirect page and a box on title pages use them.

**Tech Stack:** Next.js 16 App Router, next-intl, Prisma 7, vitest, bun.

**Spec:** ../specs/2026-12-27-after-the-anime-design.md

## Global Constraints

- Credit wherever guide data shows: "adapted from MangaBaka", linked, CC BY-NC-SA 4.0.
- Every text in both `messages/en.json` and `messages/th.json`.
- Original site design; no new dependencies.
- The build doesn't run migrations: code needing the new column goes live only after `prisma migrate deploy`.

## Review Focus

- Season ends mid-chapter -> resume at that chapter, not the next (Task 1).
- Chapter missing in the shown language -> say so, offer the next (Task 1, 3).
- End is newer than anything here -> say so, no dead button (Task 1, 3).
- Hand-edited `?watched=` -> falls back to the latest season (Task 1).
- Mislabelled volumes shuffle the chapter list -> go by chapter number (Task 1). Series that restart numbering every volume aren't handled; no title with a guide does that today (checked 2026-12-27).
- Chapter only here in the other language -> offer it there (Task 3).

### Task 1: Guide data and rules

Files: `lib/anime/guide.ts`, `guide.test.ts`, `guides.ts`, `guides.test.ts`, `guides.json`; `scripts/build-anime-guides.ts`

- `parseGuide(start: string | null, end: string | null): { stops: AnimeStop[]; notes: string[] }`, `AnimeStop = { label: string | null; chapter: number; partway: boolean }`
- `resumeNumber(stop): number`
- `findResume<T extends { number: string | null }>(chapters: T[], stop): { status: "ready" | "later"; chapter: T } | { status: "none" }`
- `pickStop(raw: string | string[] | undefined, count: number): number`
- `getAnimeGuide(mangadexId): AnimeGuide | null`, `guideIds(): string[]`
- [ ] Tests from real texts, fail, implement, build the file, pass, commit

### Task 2: /after-anime

Files: `app/(main)/after-anime/page.tsx`, `app/(main)/after-anime/[id]/page.tsx` (redirect only), `component/anime/AfterAnimeCard.tsx`, navbar, footer, sitemap, messages

- `/after-anime/[id]?watched=<index>` -> `/read/<chapter>` when ready, else `/browse/[id]?watched=<index>#after-anime`
- [ ] Build, check in the browser, commit

### Task 3: Box on MangaDex title pages

Files: `component/anime/AfterAnimeBox.tsx`, `app/(main)/browse/[id]/page.tsx`

- [ ] Build, check ready / later / none, commit

### Task 4: Own manga (needs the database change)

Files: `prisma/schema.prisma` + migration (`Manga.anime_end_chapter Int?`), `lib/anime/own.ts` + test, `component/manga/AnimeEndField.tsx`, both forms, both API routes, /admin, /manage, own title page, /after-anime

- `parseAnimeEnd(value: unknown): { value: number | null } | { error: string }` (blank = null; whole number 1-9999)
- [ ] Test, implement, commit; publish only after the migration has run
