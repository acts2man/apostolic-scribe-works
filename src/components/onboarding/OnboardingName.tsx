import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { TitleField } from "@/components/profile/TitleField";
import { greetingName } from "@/lib/ministerName";

interface Props {
  name: string;
  title: string | null;
  onName: (v: string) => void;
  onTitle: (v: string | null) => void;
  onNext: () => void;
}

const field = "w-full h-11 rounded-xl border border-border bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-accent/40";

/** Full name and ministerial title. The Overview greets them by title + last name. */
export default function OnboardingName({ name, title, onName, onTitle, onNext }: Props) {
  const greet = greetingName(name, title);
  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="space-y-6 max-w-md mx-auto">
      <div className="text-center">
        <h2 className="font-display text-2xl font-bold text-foreground">What should we call you?</h2>
        <p className="text-muted-foreground text-sm mt-1.5">Your full name, and your ministerial title if you have one.</p>
      </div>
      <div className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="onb-name" className="text-sm font-medium text-foreground">Full name</label>
          <input id="onb-name" className={field} value={name} onChange={(e) => onName(e.target.value)} placeholder="First and last name" autoComplete="name" />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="onb-title" className="text-sm font-medium text-foreground">Ministerial title</label>
          <div className="space-y-2">
            <TitleField id="onb-title" value={title} onChange={onTitle} selectClassName={field} inputClassName={field} />
          </div>
        </div>
        {greet && <p className="text-sm text-muted-foreground text-center">We'll greet you as <strong className="text-foreground">{greet}</strong>.</p>}
      </div>
      <Button onClick={onNext} disabled={!name.trim()} size="lg"
        className="w-full bg-accent text-accent-foreground hover:bg-accent/90 rounded-xl h-12 text-base font-semibold">
        Continue
      </Button>
    </motion.div>
  );
}
