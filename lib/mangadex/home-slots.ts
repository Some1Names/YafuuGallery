import { MD_PAGE_SIZE } from "./queries";

// How many cards the home page's Latest Manga grid holds per "Show more"
// step, both sources together. 20 fills its rows at 2 and 5 columns.
export const HOME_PAGE_SIZE = 20;

// The catalogue holds at most 100 titles (./catalogue.ts), so there is
// never a page past this one.
const MAX_MD_PAGES = Math.ceil(100 / MD_PAGE_SIZE);

// The site's own manga come first and MangaDex titles fill the rest of
// the grid: how many of them there is room for, and how many pages of
// MangaDex's list have to be asked for to get that many.
export function homeSlots(ownShown: number, pageCount: number): { slots: number; mdPages: number } {
  const slots = Math.max(0, pageCount * HOME_PAGE_SIZE - ownShown);
  return { slots, mdPages: Math.min(Math.max(1, Math.ceil(slots / MD_PAGE_SIZE)), MAX_MD_PAGES) };
}
