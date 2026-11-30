import { useEffect } from "react";
import Lenis from "lenis";
import "lenis/dist/lenis.css";

let activeLenis: Lenis | null = null;

// The running Lenis instance, if smooth scrolling is on for the current page
export const getLenis = () => activeLenis;

// Smooth, eased page scrolling (Lenis) while the calling page is mounted.
// Skipped for visitors who prefer reduced motion.
export const useSmoothScroll = () => {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const lenis = new Lenis({
      lerp: 0.1,
      // Let carousels, dropdowns and modals with their own scroll areas scroll normally
      allowNestedScroll: true,
      // Smoothly scroll to same-page #anchor links (e.g. footer "How It Works")
      anchors: { offset: -80 },
    });
    activeLenis = lenis;

    let frame = requestAnimationFrame(function raf(time: number) {
      lenis.raf(time);
      frame = requestAnimationFrame(raf);
    });

    return () => {
      cancelAnimationFrame(frame);
      lenis.destroy();
      activeLenis = null;
    };
  }, []);
};
