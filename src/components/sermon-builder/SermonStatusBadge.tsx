import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

// Status of a message, in the product's own palette.
//
// Two things were wrong here. The colours were raw Tailwind blue / amber /
// green, which read as a traffic light against the warm off-white page. And
// "draft" — the status 70 of the owner's 99 messages actually carry — was not
// in this list at all, so every one of them fell through to statuses[0] and was
// labelled "Idea" in blue. The dashboard looked like a wall of ideas when most
// of it was real work in progress.
const statuses = [
  { value: "draft", label: "Draft", color: "mos-ui-rank is-off" },
  { value: "idea", label: "Idea", color: "mos-ui-rank is-off" },
  { value: "in_progress", label: "In progress", color: "mos-ui-rank" },
  { value: "ready", label: "Ready to preach", color: "mos-ui-rank" },
  { value: "complete", label: "Finished", color: "mos-ui-rank" },
  { value: "archived", label: "Archived", color: "mos-ui-rank is-off" },
];

interface SermonStatusBadgeProps {
  status: string;
  onStatusChange?: (status: string) => void;
  editable?: boolean;
}

export default function SermonStatusBadge({ status, onStatusChange, editable = false }: SermonStatusBadgeProps) {
  const current = statuses.find(s => s.value === status)
    ?? { value: status, label: "Draft", color: "mos-ui-rank is-off" };

  if (!editable) {
    return (
      <span className={current.color}>{current.label}</span>
    );
  }

  return (
    <Select value={status} onValueChange={onStatusChange}>
      <SelectTrigger className="w-[150px] h-8 text-xs">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {statuses.map(s => (
          <SelectItem key={s.value} value={s.value}>
            <span className={s.color}>{s.label}</span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export { statuses };
