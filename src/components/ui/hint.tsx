import * as React from "react";
import * as PopoverPrimitive from "@radix-ui/react-popover";
import { Slot } from "@radix-ui/react-slot";
import "@/styles/app/hint.css";

/**
 * A small plain-language note on a label, tab or button: what it is and what it is for.
 *
 * - Mouse: shows after a short rest on the element, hides when the pointer leaves.
 * - Keyboard: shows while the element has keyboard focus.
 * - Touch: a label that does nothing else opens on a tap ("tap"). A control whose tap
 *   already does something (a tab, a button, a link) opens on a long press instead
 *   ("press"), so the tap keeps doing its job. The default is chosen from the child.
 *
 * Wrap exactly one element. Copy lives in `src/lib/hints.ts`.
 */
export type HintCopy = { title?: string; text: React.ReactNode };

type Props = HintCopy & {
  children: React.ReactElement;
  side?: "top" | "bottom" | "left" | "right";
  align?: "start" | "center" | "end";
  touch?: "tap" | "press" | "none";
  disabled?: boolean;
};

const INTERACTIVE = new Set(["button", "a", "input", "select", "textarea", "label", "summary"]);
const OPEN_DELAY = 350;
const PRESS_DELAY = 450;

function guessTouch(child: React.ReactElement): "tap" | "press" {
  const props = child.props as Record<string, unknown>;
  if (typeof child.type !== "string") return "press";
  if (INTERACTIVE.has(child.type) || typeof props.onClick === "function" || props.role === "button" || props.role === "tab") return "press";
  return "tap";
}

export function Hint({ children, title, text, side = "top", align = "center", touch, disabled }: Props) {
  const [open, setOpen] = React.useState(false);
  const anchorRef = React.useRef<HTMLElement | null>(null);
  const hoverTimer = React.useRef<number>();
  const pressTimer = React.useRef<number>();
  const pressStart = React.useRef<{ x: number; y: number } | null>(null);
  const pressedAt = React.useRef(0);
  const lastPointer = React.useRef<string>("mouse");
  const id = React.useId();
  const mode = touch ?? guessTouch(children);

  React.useEffect(() => () => { window.clearTimeout(hoverTimer.current); window.clearTimeout(pressTimer.current); }, []);

  if (disabled || !text) return children;

  const clearTimers = () => { window.clearTimeout(hoverTimer.current); window.clearTimeout(pressTimer.current); };
  const justPressed = () => Date.now() - pressedAt.current < 800;

  const handlers = {
    onPointerEnter: (e: React.PointerEvent) => {
      if (e.pointerType !== "mouse" && e.pointerType !== "pen") return;
      window.clearTimeout(hoverTimer.current);
      hoverTimer.current = window.setTimeout(() => setOpen(true), OPEN_DELAY);
    },
    onPointerLeave: (e: React.PointerEvent) => {
      if (e.pointerType !== "mouse" && e.pointerType !== "pen") return;
      window.clearTimeout(hoverTimer.current);
      setOpen(false);
    },
    onPointerDown: (e: React.PointerEvent) => {
      lastPointer.current = e.pointerType;
      if (e.pointerType === "mouse") { window.clearTimeout(hoverTimer.current); setOpen(false); return; }
      if (mode !== "press") return;
      pressStart.current = { x: e.clientX, y: e.clientY };
      window.clearTimeout(pressTimer.current);
      pressTimer.current = window.setTimeout(() => { pressedAt.current = Date.now(); setOpen(true); }, PRESS_DELAY);
    },
    onPointerMove: (e: React.PointerEvent) => {
      const s = pressStart.current;
      if (s && Math.hypot(e.clientX - s.x, e.clientY - s.y) > 10) { window.clearTimeout(pressTimer.current); pressStart.current = null; }
    },
    onPointerUp: () => { window.clearTimeout(pressTimer.current); pressStart.current = null; },
    onPointerCancel: () => { window.clearTimeout(pressTimer.current); pressStart.current = null; },
    onContextMenu: (e: React.MouseEvent) => { if (mode === "press" && (justPressed() || pressStart.current)) e.preventDefault(); },
    // A long press shows the hint and nothing else: swallow the click (and the tab's mousedown) it may leave behind.
    onMouseDownCapture: (e: React.MouseEvent) => { if (justPressed()) { e.preventDefault(); e.stopPropagation(); } },
    onClickCapture: (e: React.MouseEvent) => {
      if (justPressed()) { e.preventDefault(); e.stopPropagation(); return; }
      if (lastPointer.current === "mouse" || lastPointer.current === "pen") { clearTimers(); setOpen(false); return; }
      if (mode === "tap") setOpen((o) => !o);
      else setOpen(false);
    },
    onFocus: (e: React.FocusEvent) => {
      const el = e.currentTarget as HTMLElement;
      try { if (el.matches(":focus-visible")) setOpen(true); } catch { /* old browsers: no keyboard hint */ }
    },
    onBlur: () => setOpen(false),
  };

  return (
    <PopoverPrimitive.Root open={open} onOpenChange={setOpen}>
      <PopoverPrimitive.Anchor asChild>
        <Slot
          ref={anchorRef as React.Ref<HTMLElement>}
          {...handlers}
          aria-describedby={open ? id : undefined}
          data-hint={mode}
        >
          {children}
        </Slot>
      </PopoverPrimitive.Anchor>
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          id={id}
          role="tooltip"
          side={side}
          align={align}
          sideOffset={8}
          collisionPadding={10}
          className="mos-hint"
          onOpenAutoFocus={(e) => e.preventDefault()}
          onCloseAutoFocus={(e) => e.preventDefault()}
          onInteractOutside={(e) => {
            // A tap on the element itself is handled by its own click (toggle), not as "outside".
            if (anchorRef.current && e.target instanceof Node && anchorRef.current.contains(e.target)) e.preventDefault();
          }}
        >
          {title && <strong className="mos-hint-t">{title}</strong>}
          <span className="mos-hint-x">{text}</span>
          <PopoverPrimitive.Arrow className="mos-hint-arrow" width={12} height={6} />
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
}
