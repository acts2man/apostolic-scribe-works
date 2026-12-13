import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import HubHero from "@/components/victory/HubHero";
import { BackButton } from "@/components/shared/BackButton";
import TeachingsList from "@/components/victory/TeachingsList";
import VictoryKnowledgeBase from "./VictoryKnowledgeBase";
import SpiritualProfile from "./SpiritualProfile";

/**
 * My Foundation — what Michael reads before he answers you.
 *
 * This was three tabs (My Story, Spiritual Profile, Profile Depth) plus a
 * separate My Resources hub, all of them answering the same question in
 * different words. It holds one row in the live database, and nothing on the
 * page ever said what it was for or why it mattered.
 *
 * One page now, leading with the reason. What he knows about you is the body;
 * the structured profile and the teaching he has given you fold in underneath,
 * closed until you want them.
 */
export default function MyFoundation() {
  return (
    <div className="max-w-[1200px] mx-auto space-y-8">
      <BackButton className="mb-2" />
      <div className="pt-4">
        <HubHero
          label="Victory Assistant"
          title="My Foundation"
          subtitle="What Michael reads before he answers you. The more he knows, the less general his help is."
        />
      </div>

      <VictoryKnowledgeBase />

      <Fold
        title="Your spiritual profile"
        hint="The short version — what you're governing, where you're strong, which disciplines you keep."
      >
        <SpiritualProfile />
      </Fold>

      <Fold
        title="Teaching you've received"
        hint="Everything Michael has taught you, with the scripture it stood on."
      >
        <TeachingsList />
      </Fold>
    </div>
  );
}

/** A closed section. Open it when you want it; it isn't a door you have to pass. */
function Fold({
  title,
  hint,
  children,
}: {
  title: string;
  hint: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <section className="rounded-2xl border border-accent/15 bg-charcoal-black overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="w-full flex items-center gap-4 px-6 py-5 text-left transition-colors hover:bg-warm-white/[0.03]"
      >
        <div className="min-w-0 flex-1">
          <p className="text-[11px] uppercase tracking-[0.16em] text-accent font-semibold">
            {title}
          </p>
          <p className="mt-1.5 text-[13px] text-warm-white/55">{hint}</p>
        </div>
        {open ? (
          <ChevronUp className="h-4 w-4 text-accent/70 shrink-0" />
        ) : (
          <ChevronDown className="h-4 w-4 text-accent/70 shrink-0" />
        )}
      </button>
      {open && <div className="border-t border-warm-white/5 px-6 py-6">{children}</div>}
    </section>
  );
}
