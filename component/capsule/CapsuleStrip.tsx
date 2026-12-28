import Link from "next/link";
import { useTranslations } from "next-intl";
import MachineArt from "@/component/capsule/MachineArt";

// The home page's way into the capsule machine.
export default function CapsuleStrip() {
  const t = useTranslations("Capsule");
  return (
    <section className="px-6 md:px-8 pt-8 sm:pt-10">
      <Link
        href="/capsule"
        className="group max-w-350 mx-auto flex items-center gap-4 sm:gap-6 rounded-md border border-border bg-surface/60 px-4 sm:px-6 py-3 hover:bg-surface hover:border-fg-secondary/60 transition-colors duration-200"
      >
        <MachineArt className="h-20 w-auto shrink-0 transition-transform duration-300 group-hover:-rotate-6" />
        <span className="min-w-0 flex-1">
          <span className="block text-lg sm:text-xl text-fg font-(family-name:--font-display)">{t("stripTitle")}</span>
          <span className="block mt-0.5 text-sm text-fg-secondary">{t("stripBody")}</span>
        </span>
        <span aria-hidden="true" className="text-xl text-fg-secondary group-hover:text-fg transition-colors duration-200">
          →
        </span>
      </Link>
    </section>
  );
}
