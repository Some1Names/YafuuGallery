// Two lists that are each newest first, as one list that is too, cut to
// `limit`. For pages that show the site's own manga and MangaDex titles
// together: they live in different tables, so the database can't sort them
// as one. Each list must hold its own newest `limit` (or all it has).
export function mergeNewest<A, B>(a: A[], b: B[], limit: number, at: (item: A | B) => Date): (A | B)[] {
  const merged: (A | B)[] = [];
  let i = 0;
  let j = 0;
  while (merged.length < limit && (i < a.length || j < b.length)) {
    const takeA = j >= b.length || (i < a.length && at(a[i]) >= at(b[j]));
    merged.push(takeA ? a[i++] : b[j++]);
  }
  return merged;
}
