import type { ReactNode } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";

/**
 * The design's sheet: rises from the bottom on a phone, sits in the middle of
 * the screen on a desktop. Radix carries the behaviour (focus is held inside,
 * Escape and a tap on the scrim close it, the page behind does not scroll).
 *
 * It renders in a portal, outside the page's `.mx` root, so the sheet carries
 * `mx` itself.
 */
export function Sheet({ open, onClose, label, eyebrow, title, wide, children }: {
  open: boolean;
  onClose: () => void;
  /** What a screen reader announces the sheet as. */
  label: string;
  eyebrow?: ReactNode;
  title: ReactNode;
  wide?: boolean;
  children?: ReactNode;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="mx-scrim mx-enter" />
        <Dialog.Content className={`mx mx-sheet mx-enter mos-pages-sheet${wide ? " mx-wide" : ""}`} aria-label={label} aria-describedby={undefined}>
          <span className="mx-grip" />
          <div className="mx-sheet-head">
            <div>
              {eyebrow ? <p className="mx-label">{eyebrow}</p> : null}
              <Dialog.Title asChild><h3>{title}</h3></Dialog.Title>
            </div>
            <Dialog.Close className="mx-x" aria-label="Close"><X /></Dialog.Close>
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
