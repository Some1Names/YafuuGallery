import Image from "@/component/ShimmerImage"; // next/image + loading shimmer

// A cover that fills its box, for lists that hold the site's own manga and
// MangaDex titles together (history, Continue reading).
export default function SavedCover({
  src,
  alt,
  sizes,
  className,
}: {
  src: string;
  alt: string;
  sizes: string;
  className: string;
}) {
  if (src.startsWith("/api/mangadex/")) {
    // Already a small file from our own cached route: the image optimizer
    // would only fetch and re-encode it a second time.
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={src} alt={alt} loading="lazy" decoding="async" className={"absolute inset-0 w-full h-full " + className} />
    );
  }
  return <Image src={src} alt={alt} fill sizes={sizes} className={className} />;
}
