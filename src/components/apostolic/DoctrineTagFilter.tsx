import { doctrineTags, type DoctrineTag } from "@/data/apostolicDoctrine";
import { Button } from "@/components/ui/button";

interface Props {
  selected: DoctrineTag[];
  onChange: (tags: DoctrineTag[]) => void;
}

export default function DoctrineTagFilter({ selected, onChange }: Props) {
  const toggle = (tag: DoctrineTag) => {
    if (selected.includes(tag)) {
      onChange(selected.filter((t) => t !== tag));
    } else {
      onChange([...selected, tag]);
    }
  };

  return (
    <div className="flex flex-wrap gap-1.5">
      {doctrineTags.map((tag) => (
        <Button
          key={tag}
          variant={selected.includes(tag) ? "default" : "outline"}
          size="sm"
          onClick={() => toggle(tag)}
          className={`text-xs h-7 ${
            selected.includes(tag)
              ? "bg-accent text-accent-foreground hover:bg-accent/90"
              : ""
          }`}
        >
          {tag}
        </Button>
      ))}
    </div>
  );
}
