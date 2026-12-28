# Capsule machine

Approved 2026-12-28. The owner asked for a gimmick; this one also helps readers who can't decide.

**What.** `/capsule`: turn the crank, a capsule drops, shakes and opens on a random manga, with "Start
reading" and "Draw again". A strip on the home page opens it.

**Rules.**
- Inside: the site's own manga and the MangaDex catalogue, by chapter language (starts on the interface
  language) and optionally by genre.
- The site's own manga come in a gold capsule, about 1 draw in 10, with a sparkle.
- A title doesn't come back until many others have been drawn (remembered in the browser).
- No coins, limits, sign-in, sound or database change. Reduced motion shows the result at once. Pressing
  again while it runs skips to the result.
- If MangaDex is down, the machine holds the site's own manga only.

**How.** The page sends the whole list (about 200 small entries) and the browser draws from it
(`lib/capsule/pick.ts`), so a draw needs no request. A MangaDex title's first chapter isn't in the list;
`/capsule/[id]` looks it up and redirects to the reader.

**Set aside.** Guess the cover (stops people who don't know the titles); reader ranks (signed-in only).
