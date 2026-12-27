import { useTranslations } from "next-intl";

const LICENSE_URL = "https://creativecommons.org/licenses/by-nc-sa/4.0/";

// Credit for the anime guide data. Its licence (CC BY-NC-SA 4.0) requires
// this wherever the data shows: the source, the licence, and that we
// changed it (we show its text as seasons and chapters).
export default function GuideCredit({ href, className = "" }: { href: string; className?: string }) {
  const t = useTranslations("AfterAnime");
  const link = (url: string) =>
    function CreditLink(chunks: React.ReactNode) {
      return (
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="underline underline-offset-2 hover:text-fg transition-colors duration-200"
        >
          {chunks}
        </a>
      );
    };
  return (
    <p className={"text-xs text-fg-muted " + className}>
      {t.rich("credit", { source: link(href), license: link(LICENSE_URL) })}
    </p>
  );
}
