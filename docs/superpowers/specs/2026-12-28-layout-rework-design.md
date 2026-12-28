# Layout rework

Approved 2026-12-28: rework the layout and flow, keep the current colours and fonts.

**Why.** Most titles now come from MangaDex, but home is one long list, title pages put the chapters
below the first screen, Browse on a phone is mostly filters, every main page on a phone is behind the
menu, and MangaDex titles can't be favorited or resumed.

**Not changing.** Colours, fonts, the reader, admin/manage pages.

## Part 1: layout (no database change)

- **Home**: shorter banner, then rows that scroll sideways: Continue reading, Popular (MangaDex, most
  followed), Just updated (MangaDex), From YafuuGallery (own, latest first), Genres. Each has "See all".
  The sign-up card moves below Popular. If MangaDex is down its rows give way to one short note.
- **Title pages**, one layout for both kinds (`component/titles/TitleLayout.tsx`). Phone: cover beside
  the title, actions, tags, folded description, chapters. From `sm`: cover and actions in a left column
  that stays in view, everything else on the right. The wide banner (own) or blurred cover (MangaDex)
  becomes a faded backdrop.
- **Browse, phones**: search box, then "Filters (n)" and sort on one line. Filters open in place
  (`<details>`, so they still work without JavaScript). Unchanged from `sm`.
- **Bottom bar, below `md`**: Home, Browse, After the anime, Favorites. Not in the reader. The menu
  keeps theme, language and account.

## Part 2: saving MangaDex titles

Favorites, history and Continue for signed-in readers. Needs new tables in the live database: ask the
owner before running the migration.

## Approaches considered

Restyle everything (set aside: the owner wants functions, not a new style); patch single pages (leaves
two different title pages); **layout rework on the current look (chosen)**.
