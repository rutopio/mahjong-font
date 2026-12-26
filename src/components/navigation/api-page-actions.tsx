import { ArrowBendRightUpIcon, ArrowLeftIcon } from "@phosphor-icons/react";
import { ActionMenu } from "@rutopio/ui/action-menu";
import { Button } from "@rutopio/ui/button";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@rutopio/ui/drawer";
import { OutlineList, type OutlineListItem } from "@rutopio/ui/outline-list";
import { ReadingProgressRing } from "@rutopio/ui/outline-menu";
import { PageActionRail } from "@rutopio/ui/page-action-rail";
import { scrollToSection } from "@rutopio/ui/section-navigation";
import { useMountEffect } from "@rutopio/ui/use-mount-effect";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ApiShareButton } from "@/components/navigation/api-share-button";
import { getMainScroll } from "@/lib/main-scroll";

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function ApiPageActions({
  items,
  pageTitle,
  actionsLabel,
}: {
  items: OutlineListItem[];
  pageTitle?: string;
  actionsLabel?: string;
}) {
  const { t } = useTranslation();
  const label = actionsLabel ?? t("apiActions.label");
  const [activeId, setActiveId] = useState("");
  const [progress, setProgress] = useState(0);
  const [outlineOpen, setOutlineOpen] = useState(false);
  const selectedId = activeId || items[0]?.id || "";
  const drawerScrollRef = useRef<HTMLElement>(null);

  useMountEffect(() => {
    const scroller = getMainScroll();
    if (!scroller) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      if (document.body.style.position === "fixed") return;
      const { scrollTop, scrollHeight, clientHeight } = scroller;
      const scrollable = scrollHeight - clientHeight;
      setProgress(
        scrollable > 0 ? Math.min(1, Math.max(0, scrollTop / scrollable)) : 1
      );
      const line =
        scroller.getBoundingClientRect().top +
        Math.max(120, Math.round(clientHeight / 3));
      let current = "";
      for (const item of items) {
        const heading = document.getElementById(item.id);
        if (heading && heading.getBoundingClientRect().top <= line)
          current = item.id;
      }
      if (scrollTop >= scrollable - 2) current = items.at(-1)?.id ?? current;
      setActiveId(current);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    scroller.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
    const observer = new ResizeObserver(schedule);
    observer.observe(scroller);
    for (const child of scroller.children) observer.observe(child);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      scroller.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      observer.disconnect();
    };
  });

  const centerActiveInDrawer = () => {
    requestAnimationFrame(() => {
      const viewport = drawerScrollRef.current;
      const active = viewport?.querySelector<HTMLElement>("[data-active]");
      if (!viewport || !active) return;
      const viewportRect = viewport.getBoundingClientRect();
      const activeRect = active.getBoundingClientRect();
      viewport.scrollTop +=
        activeRect.top -
        viewportRect.top -
        viewport.clientHeight / 2 +
        activeRect.height / 2;
    });
  };

  const handleOutlineOpenChange = (open: boolean) => {
    setOutlineOpen(open);
    if (open) centerActiveInDrawer();
  };

  const navigateToHeading = (id: string) => {
    scrollToSection(id, () => setOutlineOpen(false));
  };

  const utilities = (
    <>
      <ApiShareButton size="icon-lg" />
      <Button
        variant="outline"
        size="icon-lg"
        aria-label={t("apiActions.scrollToTop")}
        onClick={() =>
          getMainScroll()?.scrollTo({
            top: 0,
            behavior: prefersReducedMotion() ? "auto" : "smooth",
          })
        }
      >
        <ArrowBendRightUpIcon className="size-4" aria-hidden="true" />
      </Button>
    </>
  );

  return (
    // Between 48 and 50rem the corner actions would sit on the frame margin.
    <div className="contents md:max-[50rem]:[&>.fixed]:right-14 md:max-[50rem]:[&>.fixed]:bottom-14">
      <PageActionRail
        label={label}
        mobileOutline={
          items.length > 0 && (
            <Drawer open={outlineOpen} onOpenChange={handleOutlineOpenChange}>
              <DrawerTrigger
                render={
                  <Button
                    variant="outline"
                    size="icon-lg"
                    aria-label={`${Math.round(progress * 100)}% · ${t("apiActions.outline")}`}
                  />
                }
              >
                <ReadingProgressRing progress={progress} />
              </DrawerTrigger>
              <DrawerContent>
                <DrawerHeader className="border-border border-b pb-4">
                  <DrawerTitle>{pageTitle ?? t("imgApi.title")}</DrawerTitle>
                </DrawerHeader>
                <nav
                  ref={drawerScrollRef}
                  aria-label={t("apiActions.outline")}
                  className="min-h-0 flex-1 overflow-y-auto px-4 pt-4 pb-6"
                >
                  <OutlineList
                    items={items}
                    activeId={selectedId}
                    onNavigate={navigateToHeading}
                    indicator={<ArrowLeftIcon className="size-4" />}
                  />
                </nav>
              </DrawerContent>
            </Drawer>
          )
        }
        desktopOutline={
          items.length > 0 && (
            <ActionMenu
              label={t("apiActions.outline")}
              triggerLabel={`${Math.round(progress * 100)}% · ${t("apiActions.outline")}`}
              trigger={<ReadingProgressRing progress={progress} />}
              side="left"
              indicator={<ArrowLeftIcon className="size-4" />}
              items={items.map((item) => ({
                ...item,
                active: item.id === selectedId,
                ariaCurrent:
                  item.id === selectedId ? ("location" as const) : undefined,
                href: `#${encodeURIComponent(item.id)}`,
                onSelect: (event) => {
                  event.preventDefault();
                  navigateToHeading(item.id);
                },
              }))}
            />
          )
        }
        actions={utilities}
      />
    </div>
  );
}
