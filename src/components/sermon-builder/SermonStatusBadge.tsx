import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

// Status of a message, in the product's own palette.
//
// Two things were wrong here. The colours were raw Tailwind blue / amber /
// green, which read as a traffic light against the warm off-white page. And
// "draft" — the status 70 of the owner's 99 messages actually carry — was not
// in this list at all, so every one of them fell through to statuses[0] and was
// labelled "Idea" in blue. The dashboard looked like a wall of ideas when most
// of it was real work in progress.
//
// `mark` is the design's status mark (`mx-status`): the state is drawn in the
// form of the dot — hollow, half, filled, ringed, ticked — rather than in a
// colour. `color` is still what the editable picker's options use.
const statuses = [
  { value: "draft", label: "Draft", color: "mos-ui-rank is-off", mark: "draft" },
  { value: "idea", label: "Idea", color: "mos-ui-rank is-off", mark: "idea" },
  { value: "in_progress", label: "In progress", color: "mos-ui-rank", mark: "progress" },
  { value: "ready", label: "Ready to preach", color: "mos-ui-rank", mark: "ready" },
  { value: "complete", label: "Finished", color: "mos-ui-rank", mark: "complete" },
  { value: "archived", label: "Archived", color: "mos-ui-rank is-off", mark: "idea" },
];

interface SermonStatusBadgeProps {
  status: string;
  onStatusChange?: (status: string) => void;
  editable?: boolean;
}

export default function SermonStatusBadge({ status, onStatusChange, editable = false }: SermonStatusBadgeProps) {
  // A status the list does not know reads as a draft.
  const current = statuses.find(s => s.value === status)
    ?? { value: status, label: "Draft", color: "mos-ui-rank is-off", mark: "draft" };

  if (!editable) {
    return (
      <span className="mx-status" data-s={current.mark}><i />{current.label}</span>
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
