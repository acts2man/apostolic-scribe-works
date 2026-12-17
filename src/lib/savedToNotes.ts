import { toast } from "sonner";

/** The Notes page with one note opened. NotesWorkspace reads `open` and then drops it from the address. */
export function noteLink(id: string): string {
  return `/notes?open=${encodeURIComponent(id)}`;
}

/**
 * Tells the member where their words went, with a button that takes them there.
 * Used everywhere something is added to a note on the Notes page.
 */
export function toastSavedToNotes(
  navigate: (to: string) => void,
  opts: { id?: string | null; title?: string | null; headline?: string },
) {
  const title = opts.title?.trim();
  toast.success(opts.headline ?? "Saved to Notes", {
    description: title ? `In the note “${title}” on your Notes page.` : "On your Notes page.",
    duration: 6000,
    action: { label: "Open", onClick: () => navigate(opts.id ? noteLink(opts.id) : "/notes") },
  });
}
