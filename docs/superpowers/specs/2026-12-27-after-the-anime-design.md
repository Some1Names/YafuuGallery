# After the anime: where to continue in the manga

Date: 2026-12-27
Status: approved in chat ("Yes, build it")

## Goal

Someone finishes a season of an anime and wants to read on. They pick the
title and the season, see "Continue from chapter 44", and open that chapter
here. The idea comes from mnim.app's "Anime to Manga"; the site keeps its own
design, and none of mnim.app's compiled data is used.

## What the reader sees

1. **/after-anime** ("After the anime" in the menu): the titles that have an
   anime guide, with search. Each card has the cover, a season choice (the
   latest finished season is preselected) and a button that opens the chapter.
2. **On the title page**: a "Watched the anime?" box with the same choice.
3. **Chapter not here**: if the chapter isn't available in the chapter language
   being shown, the box says so and offers it in the other language if it's
   there, else the next chapter that is.
4. **Notes** ("Skips chapters 14-15") are shown, in English as the source wrote
   them.
5. **Own manga**: the author can enter the last chapter the anime covers; the
   title page and /after-anime then work the same way.
6. English and Thai.

## Data

MangaBaka's `anime.start` / `anime.end` texts, e.g.
`Vol 5, Chap 43 (S1) / Vol 11, Chap 94 (S2)`. Licence CC BY-NC-SA 4.0: visible
credit, non-commercial use only.

- Browse only lists catalogue titles, so guides are fetched ahead of time for
  those (`scripts/build-anime-guides.ts` -> `lib/anime/guides.json`), like the
  catalogue itself. No page depends on MangaBaka being up.
- The original texts are stored and parsed when used, so a parser fix needs no
  refetch. Titles are matched by AniList id, else MyAnimeList id.

## Rules

- Continue at the chapter after the season's last one: 43 -> 44, 69.5 -> 70.
- If the season stops inside a chapter (a page number is given, or the next
  season starts at the same chapter), continue at that same chapter.
- A split chapter counts: 44.1 is "chapter 44" when there is no 44.
- An end without a chapter number ("TBA", "Vol 8") gives no season. A title
  with no usable season has no box and isn't listed.

## Approaches considered

- **Guide file built ahead (chosen):** fast, no new thing that can be down;
  needs a re-run now and then for new seasons.
- Ask MangaBaka on every page: always fresh, but slower, and another outage to
  handle.
- Its full database download (262 MB) for under 200 titles: far too much.

## Not in this version

Episode-by-episode answers; Match, Finder, Wrapped and My Library.
