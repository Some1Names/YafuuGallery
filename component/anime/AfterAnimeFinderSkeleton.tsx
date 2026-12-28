// AfterAnimeFinder while its titles load: the panel and the first cards,
// in the finder's own measurements.
export function FinderSkeleton() {
  return (
    <div aria-hidden="true">
      <div className="h-[34rem] max-[374px]:h-[36.7rem] sm:h-[33.2rem] md:h-[32rem] lg:h-[30rem] xl:h-[30.75rem] rounded-md bg-surface animate-pulse" />
      <div className="mt-42 sm:mt-23 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2 sm:gap-3">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="h-26 rounded-md bg-surface animate-pulse" />
        ))}
      </div>
    </div>
  );
}
