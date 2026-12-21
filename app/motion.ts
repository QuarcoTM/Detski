import { useEffect, useRef } from "react";

// Leave everything visible until a visitor scrolls a new item into view.
// Never replay entrances on a background catalog refresh.
export function useEntrances(route: string, pending?: string) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const page = root.current;
    if (!page || pending || !("IntersectionObserver" in window)) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const observer = new IntersectionObserver((entries) => {
      let delay = 0;
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const el = entry.target as HTMLElement;
        observer.unobserve(el);
        if (
          reduced.matches ||
          el.matches(":focus-within") ||
          entry.boundingClientRect.top < 0
        )
          continue;
        el.style.setProperty("--enter-delay", delay + "ms");
        el.classList.add("entered");
        delay = Math.min(delay + 65, 195);
      }
    });
    const blocks = page.querySelectorAll<HTMLElement>(
      ".portal,.zone,.package,.photo,.page-menu .cards>.panel,.tariff,.foot-inner,.valley",
    );
    for (const block of blocks) {
      if (block.getBoundingClientRect().top >= window.innerHeight)
        observer.observe(block);
    }
    return () => observer.disconnect();
  }, [route, pending]);
  return root;
}
