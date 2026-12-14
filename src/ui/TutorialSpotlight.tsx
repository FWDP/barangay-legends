// The tutorial points: a pulsing ring around exactly what to tap (tutorialTarget.ts), an arrow
// above it, and the rest of the screen dimmed slightly. It never blocks taps.
import { useEffect, useState } from "react";

interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** Follows the element matching `selector` (it may move, scroll or appear later). */
function useBox(selector: string | null): Box | null {
  const [box, setBox] = useState<Box | null>(null);
  useEffect(() => {
    if (!selector) {
      setBox(null);
      return;
    }
    let frame = 0;
    const find = () => {
      const el = document.querySelector(selector);
      const r = el?.getBoundingClientRect();
      const next = r && r.width > 0 && r.height > 0 ? { left: r.left, top: r.top, width: r.width, height: r.height } : null;
      setBox((b) => (b && next && b.left === next.left && b.top === next.top && b.width === next.width && b.height === next.height ? b : next));
    };
    find();
    const id = setInterval(find, 250);
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(find);
    };
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", onScroll);
    return () => {
      clearInterval(id);
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", onScroll);
    };
  }, [selector]);
  return box;
}

export function TutorialSpotlight({ selector }: { selector: string | null }) {
  const box = useBox(selector);
  if (!box) return null;
  const pad = 6;
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-40">
      <div
        data-tutorial-ring
        className="absolute rounded-xl border-4 border-amber-300 motion-safe:animate-pulse"
        style={{
          left: box.left - pad,
          top: box.top - pad,
          width: box.width + pad * 2,
          height: box.height + pad * 2,
          // Dims the rest of the screen slightly, leaving the target bright.
          boxShadow: "0 0 0 200vmax rgb(0 0 0 / 0.35), 0 0 18px 6px rgb(252 211 77 / 0.8)",
        }}
      />
      <div className="absolute text-3xl drop-shadow motion-safe:animate-bounce" style={{ left: box.left + box.width / 2 - 14, top: box.top - pad - 38 }}>
        👇
      </div>
    </div>
  );
}
