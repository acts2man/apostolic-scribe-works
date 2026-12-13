import type { ReactNode } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** What a screen reader calls the sheet. */
  label: string;
  /** The small caps line above the title. */
  eyebrow?: ReactNode;
  title?: ReactNode;
  /** Replaces the eyebrow and title when a sheet needs its own heading (the word study). */
  head?: ReactNode;
  /** Buttons that sit beside the close button. */
  actions?: ReactNode;
  wide?: boolean;
  className?: string;
  children: ReactNode;
}

/**
 * The Reader's sheet: rises from the bottom on a phone, sits in the middle of
 * the screen on a wide one. The dialog behaviour (focus, Escape, tap outside)
 * is Radix's; the look is the design's `sheet`.
 */
export function ReaderSheet({ open, onOpenChange, label, eyebrow, title, head, actions, wide, className, children }: Props) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <div className="mx mos-reader-layer">
          <DialogPrimitive.Overlay className="mx-scrim mx-enter" />
          <DialogPrimitive.Content
            className={`mx-sheet mx-enter mos-reader-sheet${wide ? " mx-wide" : ""}${className ? ` ${className}` : ""}`}
            aria-describedby={undefined}
          >
            <span className="mx-grip" />
            <div className="mx-sheet-head">
              {head ? (
                <div>
                  <DialogPrimitive.Title className="sr-only">{label}</DialogPrimitive.Title>
                  {head}
                </div>
              ) : (
                <div>
                  {eyebrow && <p className="mx-label">{eyebrow}</p>}
                  <DialogPrimitive.Title asChild><h3>{title ?? label}</h3></DialogPrimitive.Title>
                </div>
              )}
              {actions}
              <DialogPrimitive.Close className="mx-x" aria-label="Close"><X /></DialogPrimitive.Close>
            </div>
            {children}
          </DialogPrimitive.Content>
        </div>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
