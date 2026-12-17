import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import { Hint } from "@/components/ui/hint";

// jsdom has no ResizeObserver (Radix measures the arrow with it).
globalThis.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} } as unknown as typeof ResizeObserver;

// jsdom has no PointerEvent; fireEvent.pointerX makes a plain Event, so set pointerType by hand.
function pointer(el: Element, type: string, pointerType: string) {
  const ev = new Event(type, { bubbles: true, cancelable: true });
  Object.assign(ev, { pointerType, clientX: 0, clientY: 0, button: 0 });
  fireEvent(el, ev);
}

describe("Hint", () => {
  it("opens on a mouse rest and closes when the pointer leaves", () => {
    vi.useFakeTimers();
    render(<Hint title="Strong’s number" text="A reference number for the original word."><span>G2098</span></Hint>);
    const el = screen.getByText("G2098");
    pointer(el, "pointerover", "mouse");
    pointer(el, "pointerenter", "mouse");
    act(() => { vi.advanceTimersByTime(400); });
    expect(screen.getByRole("tooltip").textContent).toContain("A reference number");
    pointer(el, "pointerout", "mouse");
    pointer(el, "pointerleave", "mouse");
    act(() => { vi.advanceTimersByTime(50); });
    expect(screen.queryByRole("tooltip")).toBeNull();
    vi.useRealTimers();
  });

  it("opens on a tap for a plain label, and a second tap closes it", () => {
    render(<Hint text="Looked up, not written."><span>From your reference tables</span></Hint>);
    const el = screen.getByText("From your reference tables");
    pointer(el, "pointerdown", "touch");
    fireEvent.click(el);
    expect(screen.getByRole("tooltip").textContent).toContain("Looked up");
    pointer(el, "pointerdown", "touch");
    fireEvent.click(el);
    expect(screen.queryByRole("tooltip")).toBeNull();
  });

  it("leaves a button's tap alone and opens on a long press instead", () => {
    vi.useFakeTimers();
    const onClick = vi.fn();
    render(<Hint text="Save the tabs as a PDF."><button type="button" onClick={onClick}>Export</button></Hint>);
    const btn = screen.getByRole("button", { name: "Export" });
    pointer(btn, "pointerdown", "touch");
    pointer(btn, "pointerup", "touch");
    fireEvent.click(btn);
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("tooltip")).toBeNull();

    pointer(btn, "pointerdown", "touch");
    act(() => { vi.advanceTimersByTime(500); });
    expect(screen.getByRole("tooltip").textContent).toContain("PDF");
    pointer(btn, "pointerup", "touch");
    fireEvent.click(btn); // the click a long press can leave behind is swallowed
    expect(onClick).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });
});
