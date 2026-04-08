import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const statuses = [
  { value: "idea", label: "Idea", color: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400" },
  { value: "in_progress", label: "In Progress", color: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400" },
  { value: "ready", label: "Ready to Preach", color: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" },
  { value: "archived", label: "Archived", color: "bg-muted text-muted-foreground" },
];

interface SermonStatusBadgeProps {
  status: string;
  onStatusChange?: (status: string) => void;
  editable?: boolean;
}

export default function SermonStatusBadge({ status, onStatusChange, editable = false }: SermonStatusBadgeProps) {
  const current = statuses.find(s => s.value === status) || statuses[0];

  if (!editable) {
    return (
      <span className={`text-xs font-medium px-3 py-1 rounded-full ${current.color}`}>
        {current.label}
      </span>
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
            <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${s.color}`}>{s.label}</span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export { statuses };
