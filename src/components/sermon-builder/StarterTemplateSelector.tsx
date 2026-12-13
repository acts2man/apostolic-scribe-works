import { useState } from "react";
import { STARTER_TEMPLATES, type StarterTemplate } from "@/data/starterTemplates";
import { BookOpen, HandHeart, GraduationCap, ChevronsUp, GitFork, BookMarked } from "lucide-react";

const ICONS: Record<string, React.ElementType> = {
  doctrinal_revelatory: BookOpen,
  pastoral_encouraging: HandHeart,
  teaching_expository: GraduationCap,
  evangelistic_direct: ChevronsUp,
  prophetic_high_intensity: GitFork,
  narrative_story_driven: BookMarked,
};

interface Props {
  onSelect: (template: StarterTemplate) => void;
  onSkip: () => void;
}

/** Shown before a first message when there is no voice profile yet: a starting style until the system has learned the preacher's own. */
export default function StarterTemplateSelector({ onSelect, onSkip }: Props) {
  const [selected, setSelected] = useState<string | null>(null);

  const handleContinue = () => {
    const template = STARTER_TEMPLATES.find(t => t.key === selected);
    if (template) onSelect(template);
  };

  return (
    <section className="mx-bstarter">
      <p className="mx-label">Before your first message</p>
      <h2>What kind of preacher are you?</h2>
      <p className="mx-lede">
        Choose the style that best fits how you naturally preach. This gives the system a starting point until it learns your voice from your uploaded content.
      </p>

      <div className="mx-bst-grid">
        {STARTER_TEMPLATES.map((t) => {
          const Icon = ICONS[t.key] || BookOpen;
          return (
            <button key={t.key} type="button" className="mx-bst" aria-pressed={selected === t.key} onClick={() => setSelected(t.key)}>
              <strong><Icon />{t.label}</strong>
              <small>{t.description}</small>
            </button>
          );
        })}
      </div>

      <div className="mx-row">
        <button type="button" className="mx-btn" onClick={handleContinue} disabled={!selected}>Continue</button>
        <button type="button" className="mx-link" onClick={onSkip}>Skip — I'll upload sermons first</button>
      </div>
    </section>
  );
}
