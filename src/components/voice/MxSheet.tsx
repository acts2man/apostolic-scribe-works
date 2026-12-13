import type { ReactNode } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import * as AlertDialog from "@radix-ui/react-alert-dialog";
import { X } from "lucide-react";

/**
 * The design's sheet: rises from the bottom on a phone, sits centred on a wider
 * screen. Built on the same Radix primitives as the shadcn Dialog it replaces on
 * these screens, so focus trapping, Escape and click-away behave as before — only
 * the markup is the design's (`mx-scrim` / `mx-sheet`).
 *
 * A sheet renders in a portal, outside the page's `.mx` root, so the content
 * element carries `mx` itself.
 */
interface SheetProps {
  open: boolean;
  onClose: () => void;
  /** Small label above the title. */
  eyebrow?: ReactNode;
  title: ReactNode;
  children?: ReactNode;
}

export function MxSheet({ open, onClose, eyebrow, title, children }: SheetProps) {
  return (
    <Dialog.Root open={open} onOpenChange={(next) => { if (!next) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="mx-scrim mx-enter" />
        <Dialog.Content className="mx mx-sheet mx-enter mos-sheet" aria-describedby={undefined}>
          <span className="mx-grip" />
          <div className="mx-sheet-head">
            <div>
              {eyebrow && <p className="mx-label">{eyebrow}</p>}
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

interface ConfirmProps {
  open: boolean;
  onCancel: () => void;
  onConfirm: () => void;
  eyebrow?: ReactNode;
  title: ReactNode;
  body: ReactNode;
  cancelLabel: string;
  confirmLabel: string;
}

/** A yes/no sheet for something that cannot be undone. Clicking away does not dismiss it. */
export function MxConfirm({ open, onCancel, onConfirm, eyebrow, title, body, cancelLabel, confirmLabel }: ConfirmProps) {
  return (
    <AlertDialog.Root open={open} onOpenChange={(next) => { if (!next) onCancel(); }}>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="mx-scrim mx-enter" />
        <AlertDialog.Content className="mx mx-sheet mx-enter mos-sheet">
          <span className="mx-grip" />
          <div className="mx-sheet-head">
            <div>
              {eyebrow && <p className="mx-label">{eyebrow}</p>}
              <AlertDialog.Title asChild><h3>{title}</h3></AlertDialog.Title>
            </div>
            <AlertDialog.Cancel className="mx-x" aria-label="Close"><X /></AlertDialog.Cancel>
          </div>
          <AlertDialog.Description asChild><p className="mx-lede">{body}</p></AlertDialog.Description>
          <div className="mx-two">
            <AlertDialog.Cancel className="mx-btn mx-ghost">{cancelLabel}</AlertDialog.Cancel>
            <AlertDialog.Action className="mx-btn mx-danger" onClick={onConfirm}>{confirmLabel}</AlertDialog.Action>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
