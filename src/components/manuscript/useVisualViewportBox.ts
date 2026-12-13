import { useEffect, type RefObject } from "react";

/**
 * Keeps a full-screen (position: fixed) layer inside the part of the screen that is
 * actually visible while the on-screen keyboard is up.
 *
 * A fixed layer is laid out against the layout viewport, which on phones does not
 * shrink when the keyboard opens — so the bottom of the page, and sometimes the top
 * bar, end up behind the keys or scrolled off. The Visual Viewport API reports the
 * visible box; we hand it to CSS as two custom properties and a class:
 *
 *   --mos-preach-vvt  top of the visible box, in px
 *   --mos-preach-vvh  height of the visible box, in px
 *   .mos-preach-kb    present only while a keyboard-sized strip is covered
 *
 * Presentation only: it reads the viewport and writes style. Pinch-zoom also changes
 * the visual viewport, so anything other than scale 1 is ignored.
 */
export function useVisualViewportBox(ref: RefObject<HTMLElement>, enabled = true) {
  useEffect(() => {
    const el = ref.current;
    const vv = typeof window !== "undefined" ? window.visualViewport : null;
    if (!enabled || !el || !vv) return;

    const apply = () => {
      const covered = window.innerHeight - vv.height;
      const keyboardUp = Math.abs(vv.scale - 1) < 0.01 && covered > 120;
      if (keyboardUp) {
        el.style.setProperty("--mos-preach-vvt", `${Math.max(0, vv.offsetTop)}px`);
        el.style.setProperty("--mos-preach-vvh", `${vv.height}px`);
        el.classList.add("mos-preach-kb");
      } else {
        el.classList.remove("mos-preach-kb");
        el.style.removeProperty("--mos-preach-vvt");
        el.style.removeProperty("--mos-preach-vvh");
      }
    };

    apply();
    vv.addEventListener("resize", apply);
    vv.addEventListener("scroll", apply);
    return () => {
      vv.removeEventListener("resize", apply);
      vv.removeEventListener("scroll", apply);
      el.classList.remove("mos-preach-kb");
      el.style.removeProperty("--mos-preach-vvt");
      el.style.removeProperty("--mos-preach-vvh");
    };
  }, [ref, enabled]);
}
