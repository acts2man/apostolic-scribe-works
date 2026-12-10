import { AlertTriangle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

type Props = {
  /** What failed to load, in the user's words: "your sermons", "your walk". */
  what: string;
  error?: unknown;
  onRetry?: () => void;
  /** `inline` sits inside a panel; `block` stands alone on a page. */
  variant?: "inline" | "block";
};

function messageFor(error: unknown): string | null {
  if (!error) return null;
  const raw = error instanceof Error ? error.message : String(error);
  if (!raw) return null;
  // Postgres/PostgREST internals mean nothing to a preacher. Keep the detail
  // available in the console, but do not put a relation name on screen.
  if (/relation|column|syntax error|JWT|PGRST|violates/i.test(raw)) return null;
  return raw.length > 160 ? `${raw.slice(0, 157)}…` : raw;
}

/**
 * Shown when a read fails. Its whole job is to stop a failed load from looking
 * like an empty one — "No sermons yet" when the sermons are fine but the fetch
 * broke reads as lost work, which is far more alarming than an error.
 */
export default function LoadFailed({ what, error, onRetry, variant = "block" }: Props) {
  const detail = messageFor(error);

  return (
    <div
      role="alert"
      className={
        variant === "inline"
          ? "rounded-md border border-destructive/30 bg-destructive/5 p-4"
          : "rounded-lg border border-destructive/30 bg-destructive/5 p-6 text-center"
      }
    >
      <div
        className={
          variant === "inline"
            ? "flex items-start gap-3"
            : "flex flex-col items-center gap-3"
        }
      >
        <AlertTriangle className="h-5 w-5 shrink-0 text-destructive mt-0.5" />
        <div className={variant === "inline" ? "min-w-0" : ""}>
          <p className="text-sm font-medium">Couldn’t load {what}</p>
          <p className="text-sm text-muted-foreground mt-1">
            Nothing has been lost — this is a problem reading the data, not with
            your saved work.
            {detail ? ` (${detail})` : ""}
          </p>
          {onRetry && (
            <Button variant="outline" size="sm" className="mt-3" onClick={onRetry}>
              <RefreshCw className="h-3.5 w-3.5" />
              Try again
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
