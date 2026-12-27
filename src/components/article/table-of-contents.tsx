import { ScrollArea } from "@rutopio/ui/scroll-area";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { getMainScroll } from "@/lib/main-scroll";

export interface TocItem {
  /** The id of the heading it links to. */
  id: string;
  label: string;
  depth: 2 | 3;
  lang?: string;
}

/** A heading counts as reached this far below the top of the panel. */
const REACHED = 96;

function findCurrent(scroller: HTMLElement, ids: string[]) {
  const { scrollTop, scrollHeight, clientHeight } = scroller;
  // The last headings cannot reach the top.
  if (scrollTop > 0 && scrollTop + clientHeight >= scrollHeight - 2)
    return ids.at(-1);
  const limit = scroller.getBoundingClientRect().top + REACHED;
  let current = ids[0];
  for (const id of ids) {
    const heading = document.getElementById(id);
    if (heading && heading.getBoundingClientRect().top <= limit) current = id;
  }
  return current;
}

/** Beside the article, where there is room; its parent has to be `relative`. */
export function TableOfContents({ items }: { items: TocItem[] }) {
  const { t } = useTranslation();
  const listRef = useRef<HTMLUListElement>(null);
  // The link that was followed stays current until the page scrolls on, even
  // if its heading is too near the end to reach the top.
  const followed = useRef<{ id: string; scrollTop?: number }>(null);
  const ids = items.map(({ id }) => id).join(" ");
  const [current, setCurrent] = useState(items[0]?.id);

  useEffect(() => {
    const scroller = getMainScroll();
    if (!scroller) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const link = followed.current;
      if (link) link.scrollTop ??= scroller.scrollTop;
      if (link?.scrollTop !== scroller.scrollTop) followed.current = null;
      const id = followed.current?.id ?? findCurrent(scroller, ids.split(" "));
      setCurrent(id);
      // Keep the link in sight without moving the page itself.
      const anchor = listRef.current?.querySelector(`[href="#${id}"]`);
      const list = anchor?.closest<HTMLElement>(
        '[data-slot="scroll-area-viewport"]'
      );
      if (!anchor || !list) return;
      const { top, bottom } = anchor.getBoundingClientRect();
      const box = list.getBoundingClientRect();
      if (top < box.top + 48 || bottom > box.bottom - 48)
        list.scrollTop += top - box.top - box.height / 2;
    };
    const schedule = () => {
      frame ||= requestAnimationFrame(update);
    };
    schedule();
    scroller.addEventListener("scroll", schedule, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      scroller.removeEventListener("scroll", schedule);
    };
  }, [ids]);

  return (
    <div className="xl:not-short:block absolute inset-y-0 left-full ml-8 hidden w-48">
      <nav
        aria-label={t("ui.onThisPage")}
        className="sticky top-0 flex h-[calc(100dvh-7rem)] flex-col pt-12"
      >
        <ScrollArea
          className="min-h-0 flex-1 [&>[data-slot=scroll-area-scrollbar]]:hidden"
          scrollFade
        >
          {/* The space below is not part of the line. */}
          <div className="pb-6">
            <ul
              ref={listRef}
              className="border-border ml-px flex flex-col border-l"
            >
              {items.map(({ id, label, depth, lang }) => (
                <li key={id}>
                  <a
                    href={`#${id}`}
                    onClick={() => {
                      followed.current = { id };
                      setCurrent(id);
                    }}
                    lang={lang}
                    data-depth={depth}
                    aria-current={id === current ? "location" : undefined}
                    className="text-quiet hover:text-foreground focus-visible:outline-ring aria-[current]:text-foreground aria-[current]:border-foreground -ml-px block border-l-2 border-transparent py-1 pr-3 pl-3 text-sm leading-5 wrap-anywhere transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 data-[depth=3]:pl-6"
                  >
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </ScrollArea>
      </nav>
    </div>
  );
}
