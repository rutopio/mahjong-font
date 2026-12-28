import { MagnifyingGlassIcon } from "@phosphor-icons/react";
import { InputGroup, InputGroupAddon } from "@rutopio/ui/input-group";
import { useMountEffect } from "@rutopio/ui/use-mount-effect";
import {
  type KeyboardEvent,
  type ReactNode,
  useId,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import { commandScore } from "@/lib/command-score";
import { foldKanji } from "@/lib/kanji-variants";
import { cn } from "@/lib/utils";

interface SearchItem {
  id: string;
  label: string;
}

interface SearchGroup {
  id: string;
  heading: string;
  items: SearchItem[];
}

/** The groups with only the items that match, the best match first. */
export function searchGroups(groups: SearchGroup[], query: string) {
  if (!query) return groups;
  const foldedQuery = foldKanji(query);
  return groups.map((group) => ({
    ...group,
    items: group.items
      .map((item) => ({
        item,
        score: commandScore(foldKanji(item.label), foldedQuery),
      }))
      .filter(({ score }) => score > 0)
      .sort((a, b) => b.score - a.score)
      .map(({ item }) => item),
  }));
}

/** How far a key moves the highlight; infinite for the first or last item. */
function highlightStep(event: KeyboardEvent) {
  switch (event.key) {
    case "ArrowDown":
      return event.metaKey ? Number.POSITIVE_INFINITY : 1;
    case "ArrowUp":
      return event.metaKey ? Number.NEGATIVE_INFINITY : -1;
    case "Home":
      return Number.NEGATIVE_INFINITY;
    case "End":
      return Number.POSITIVE_INFINITY;
    case "n":
    case "j":
      return event.ctrlKey ? 1 : 0;
    case "p":
    case "k":
      return event.ctrlKey ? -1 : 0;
    default:
      return 0;
  }
}

interface SearchListProps {
  groups: SearchGroup[];
  label: string;
  placeholder: string;
  emptyText: string;
  renderItem: (item: SearchItem) => ReactNode;
  onSelect: (id: string) => void;
  /** Puts the list in a scroll area of its own. */
  wrapList?: (list: ReactNode) => ReactNode;
  className?: string;
}

/** A search field over grouped options; the field keeps the focus. */
export function SearchList({
  groups,
  label,
  placeholder,
  emptyText,
  renderItem,
  onSelect,
  wrapList,
  className,
}: SearchListProps) {
  const id = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const activeRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  const [activeId, setActiveId] = useState(groups[0]?.items[0]?.id);

  const visibleGroups = searchGroups(groups, query);
  const visibleItems = visibleGroups.flatMap((group) => group.items);
  const optionId = (item: string) => `${id}-${item}`;

  const showActive = () => {
    const option = activeRef.current;
    if (!option) return;
    // The first option of a group brings its heading along.
    if (!option.previousElementSibling) {
      option.parentElement?.previousElementSibling?.scrollIntoView({
        block: "nearest",
      });
    }
    option.scrollIntoView({ block: "nearest" });
  };
  useMountEffect(showActive);

  const search = (next: string) => {
    flushSync(() => {
      setQuery(next);
      setActiveId(
        searchGroups(groups, next).find((group) => group.items.length > 0)
          ?.items[0]?.id
      );
    });
    showActive();
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.nativeEvent.isComposing || event.keyCode === 229) return;
    if (event.key === "Enter") {
      event.preventDefault();
      if (activeId !== undefined) onSelect(activeId);
      return;
    }
    const step = highlightStep(event);
    if (step === 0) return;
    event.preventDefault();
    const from = visibleItems.findIndex((item) => item.id === activeId);
    const last = visibleItems.length - 1;
    const next = visibleItems[Math.min(Math.max(from + step, 0), last)];
    if (!next) return;
    flushSync(() => setActiveId(next.id));
    if (document.activeElement === rootRef.current) inputRef.current?.focus();
    showActive();
  };

  const list = (
    <div
      role="listbox"
      id={`${id}-list`}
      aria-label={label}
      tabIndex={-1}
      className={cn(
        "outline-none",
        !wrapList && "no-scrollbar overflow-x-hidden overflow-y-auto"
      )}
    >
      {visibleItems.length === 0 && (
        <div className="py-6 text-center text-base">{emptyText}</div>
      )}
      {visibleGroups.map((group, index) => (
        <div key={group.id}>
          {index > 0 && !query && <hr className="bg-border h-px border-0" />}
          <div
            className="text-foreground overflow-hidden p-2"
            hidden={group.items.length === 0}
          >
            <div
              id={optionId(group.id)}
              aria-hidden="true"
              className="text-muted-foreground px-3 pt-3 pb-2 text-sm font-semibold"
            >
              {group.heading}
            </div>
            {/* biome-ignore lint/a11y/useSemanticElements: a group of options, not a fieldset */}
            <div
              role="group"
              aria-labelledby={optionId(group.id)}
              className="flex flex-col gap-1"
            >
              {group.items.map((item) => {
                const isActive = item.id === activeId;
                return (
                  // biome-ignore lint/a11y/useKeyWithClickEvents: the search field handles the keys
                  <div
                    key={item.id}
                    ref={isActive ? activeRef : undefined}
                    id={optionId(item.id)}
                    role="option"
                    tabIndex={undefined}
                    aria-selected={isActive}
                    className="aria-selected:bg-muted aria-selected:text-foreground relative flex flex-col items-start gap-2.5 rounded-sm px-3 py-3 text-base outline-hidden select-none in-data-[slot=dialog-content]:rounded-lg! [&_svg]:pointer-events-none"
                    onPointerMove={() => setActiveId(item.id)}
                    onClick={() => onSelect(item.id)}
                  >
                    {renderItem(item)}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ))}
    </div>
  );

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: keys reach the list from anywhere inside
    <div
      ref={rootRef}
      tabIndex={-1}
      className={cn(
        "bg-popover text-popover-foreground flex size-full flex-col overflow-hidden rounded-xl! p-1",
        className
      )}
      onKeyDown={onKeyDown}
    >
      <div className="p-2 pb-0">
        <InputGroup className="border-input/30 bg-input/30 h-8! rounded-lg! shadow-none! *:data-[slot=input-group-addon]:pl-2!">
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-autocomplete="list"
            aria-expanded="true"
            aria-controls={`${id}-list`}
            aria-activedescendant={
              activeId === undefined ? undefined : optionId(activeId)
            }
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            placeholder={placeholder}
            value={query}
            onChange={(event) => search(event.target.value)}
            className="w-full text-base outline-hidden"
          />
          <InputGroupAddon>
            <MagnifyingGlassIcon className="size-4 shrink-0 opacity-50" />
          </InputGroupAddon>
        </InputGroup>
      </div>
      {wrapList ? wrapList(list) : list}
    </div>
  );
}
