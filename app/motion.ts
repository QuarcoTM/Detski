import { useLayoutEffect, useRef } from "react";

const sections = [
  ".portal",
  ".visit-feature",
  ".zone",
  ".package",
  ".photo",
  ".page-menu .cards>.panel",
  ".tariff",
  ".page-faq details",
  ".page-contacts article",
  ".valley",
  ".foot-main>div",
  ".foot .fine",
].join(",");

export function useEntrances(route: string, pending?: string) {
  const root = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const page = root.current;
    if (!page || pending || !("IntersectionObserver" in window)) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const waiting = new Set<HTMLElement>();
    const finish = (el: HTMLElement, animate: boolean, delay = 0) => {
      if (!waiting.delete(el)) return;
      observer.unobserve(el);
      el.classList.remove("awaiting");
      if (animate && !reduced.matches && !el.matches(":focus-within")) {
        el.style.setProperty("--enter-delay", delay + "ms");
        el.classList.add("entered");
      }
    };
    const observer = new IntersectionObserver(
      (entries) => {
        let lastTop = -Infinity,
          delay = 0;
        for (const entry of entries) {
          const el = entry.target as HTMLElement;
          const { top, bottom } = entry.boundingClientRect;
          // A fast jump can skip a whole section. It must still be readable on return.
          if (bottom <= 0) finish(el, false);
          if (!entry.isIntersecting) continue;
          // Only stagger neighbours on the same row, never successive mobile rows.
          delay = Math.abs(top - lastTop) < 4 ? Math.min(delay + 95, 190) : 0;
          lastTop = top;
          finish(el, top >= 0, delay);
        }
      },
      { rootMargin: "0px 0px -18px 0px" },
    );

    // Measure before painting or changing styles. The first screen stays untouched.
    const prepare = (container: Element) => {
      const blocks = Array.from(
        container.querySelectorAll<HTMLElement>(sections),
      ).filter(
        (el) =>
          !el.matches(".entered,.awaiting,:focus-within") &&
          el.getBoundingClientRect().top >= window.innerHeight,
      );
      for (const el of blocks) {
        el.classList.add("awaiting");
        waiting.add(el);
        observer.observe(el);
      }
    };
    prepare(page);

    // Category changes can insert new menu cards without a route change.
    const cards = page.querySelector(".page-menu .cards");
    const changes = new MutationObserver(() => {
      for (const el of waiting) if (!page.contains(el)) finish(el, false);
      if (cards) prepare(cards);
    });
    if (cards) changes.observe(cards, { childList: true });

    const focus = (event: FocusEvent) => {
      if (!(event.target instanceof Element)) return;
      const el = event.target.closest<HTMLElement>(".awaiting,.entered");
      if (!el || !event.target.matches(":focus-visible")) return;
      finish(el, false);
      el.classList.remove("entered");
    };
    const clearAnimations = () => {
      page
        .querySelectorAll(".entered")
        .forEach((el) => el.classList.remove("entered"));
    };
    page.addEventListener("focusin", focus);
    reduced.addEventListener("change", clearAnimations);
    return () => {
      page.removeEventListener("focusin", focus);
      reduced.removeEventListener("change", clearAnimations);
      observer.disconnect();
      changes.disconnect();
      for (const el of waiting) el.classList.remove("awaiting");
      clearAnimations();
    };
  }, [route, pending]);
  return root;
}
