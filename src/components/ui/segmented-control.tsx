import { Tabs } from "@base-ui/react/tabs";
import { FluidHoverHighlight } from "@rutopio/ui/fluid-hover-highlight";
import { useFluidHover } from "@rutopio/ui/use-fluid-hover";
import { useId, useLayoutEffect, useRef } from "react";

import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { cn } from "@/lib/utils";

interface SegmentedOption<T extends string> {
  value: T;
  label: React.ReactNode;
  className?: string;
  /** Shown above the label on phones, where tabs form a bar. */
  icon?: React.ReactNode;
}

interface SegmentedProps<T extends string> {
  "aria-label": string;
  options: readonly SegmentedOption<T>[];
  value: T;
  /** Prefix of the stable action names that early clicks are replayed by. */
  earlyAction?: string;
  itemClassName?: string;
}

interface SegmentedControlProps<T extends string> extends SegmentedProps<T> {
  onValueChange: (value: T) => void;
  className?: string;
}

const trackClass = "bg-muted inline-flex h-9 shrink-0 rounded-lg p-[3px]";
const listClass =
  "group/segmented relative inline-grid auto-cols-fr grid-flow-col gap-0";
const itemClass =
  "text-muted-foreground hover:text-foreground data-active:text-foreground relative z-10 inline-flex h-full items-center justify-center px-3 text-base font-semibold whitespace-nowrap transition-colors outline-none select-none";

/** The background that slides to the selected option. */
function Thumb<T extends string>({
  options,
  value,
  className,
}: Pick<SegmentedProps<T>, "options" | "value"> & { className?: string }) {
  const index = options.findIndex((option) => option.value === value);
  return (
    <span
      aria-hidden="true"
      className={cn(
        "bg-background group-has-focus-visible/segmented:ring-ring/50 absolute inset-y-0 left-0 rounded-md shadow-sm transition-[translate] duration-200 ease-out group-has-focus-visible/segmented:ring-[3px] motion-reduce:transition-none",
        className
      )}
      style={{
        width: `${100 / options.length}%`,
        translate: `${index * 100}%`,
      }}
    />
  );
}

/** Picks one setting; looks like tabs. */
export function SegmentedControl<T extends string>({
  "aria-label": ariaLabel,
  options,
  value,
  onValueChange,
  earlyAction,
  className,
  itemClassName,
}: SegmentedControlProps<T>) {
  const id = useId();
  return (
    <div className={cn(trackClass, className)}>
      <RadioGroup
        aria-label={ariaLabel}
        className={listClass}
        onValueChange={(next) => onValueChange(next as T)}
        value={value}
      >
        <Thumb options={options} value={value} />
        {options.map((option) => (
          <label
            key={option.value}
            data-active={value === option.value ? "" : undefined}
            data-early-action={earlyAction && `${earlyAction}-${option.value}`}
            htmlFor={`${id}-${option.value}`}
            className={cn(itemClass, itemClassName)}
          >
            {option.label}
            <RadioGroupItem
              className="sr-only"
              id={`${id}-${option.value}`}
              value={option.value}
            />
          </label>
        ))}
      </RadioGroup>
    </div>
  );
}

/**
 * Switches panels; render inside a `Tabs.Root` controlled by the same value.
 * It looks like the navbar; on phones it is a bar of icons with labels.
 */
export function SegmentedTabs<T extends string>({
  "aria-label": ariaLabel,
  options,
  earlyAction,
  itemClassName,
}: Omit<SegmentedProps<T>, "value">) {
  const listRef = useRef<HTMLDivElement>(null);
  const hover = useFluidHover(listRef, {
    axis: "x",
    nearest: true,
    gapClick: false,
  });
  const { registerItem } = hover;
  const count = options.length;
  useLayoutEffect(() => {
    const tabs = listRef.current?.querySelectorAll<HTMLElement>("[role=tab]");
    for (let index = 0; index < count; index++) {
      registerItem(index, tabs?.[index] ?? null);
    }
    return () => {
      for (let index = 0; index < count; index++) registerItem(index, null);
    };
  }, [count, registerItem]);

  return (
    <div className="phone:flex phone:h-full inline-flex h-9 shrink-0">
      <Tabs.List
        ref={listRef}
        aria-label={ariaLabel}
        className="phone:w-full md:not-short:auto-cols-auto md:not-short:gap-2 relative inline-grid auto-cols-fr grid-flow-col"
        {...hover.handlers}
      >
        <FluidHoverHighlight
          className="phone:hidden rounded-lg"
          hover={hover}
        />
        {options.map((option) => (
          <Tabs.Tab
            key={option.value}
            value={option.value}
            data-early-action={earlyAction && `${earlyAction}-${option.value}`}
            className={cn(
              "text-muted-foreground data-active:text-foreground relative z-10 inline-flex h-full items-center justify-center px-3 text-base font-semibold whitespace-nowrap transition-colors outline-none select-none",
              "phone:focus-visible:ring-ring/50 phone:data-active:bg-foreground/6 phone:m-1 phone:h-auto phone:flex-col phone:gap-0.5 phone:rounded-lg phone:text-sm phone:focus-visible:ring-[3px] phone:focus-visible:ring-inset",
              // Translucent, so the sliding highlight still shows on the current tab.
              "md:not-short:text-foreground md:not-short:data-active:bg-foreground/6 md:not-short:focus-visible:outline-ring md:not-short:rounded-lg md:not-short:focus-visible:outline-2",
              itemClassName,
              option.className
            )}
          >
            {option.icon}
            {option.label}
          </Tabs.Tab>
        ))}
      </Tabs.List>
    </div>
  );
}
