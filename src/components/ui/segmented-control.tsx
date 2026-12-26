import { Tabs } from "@base-ui/react/tabs";
import { type ReactNode, useId } from "react";

import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { cn } from "@/lib/utils";

interface SegmentedOption<T extends string> {
  value: T;
  /** Visible text, or the accessible name and tooltip when `icon` is set. */
  label: string;
  icon?: ReactNode;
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
}

const trackClass = "bg-muted inline-flex h-9 shrink-0 rounded-lg p-[3px]";
const listClass =
  "group/segmented relative inline-grid auto-cols-fr grid-flow-col gap-0";
const itemClass =
  "text-muted-foreground data-active:text-foreground relative z-10 inline-flex h-full items-center justify-center px-3 text-base font-semibold whitespace-nowrap transition-colors outline-none select-none";

/** The background that slides to the selected option. */
function Thumb<T extends string>({
  options,
  value,
}: Pick<SegmentedProps<T>, "options" | "value">) {
  const index = options.findIndex((option) => option.value === value);
  return (
    <span
      aria-hidden="true"
      className="bg-background group-has-focus-visible/segmented:ring-ring/50 absolute inset-y-0 left-0 rounded-md shadow-sm transition-[translate] duration-200 ease-out group-has-focus-visible/segmented:ring-[3px] motion-reduce:transition-none"
      style={{
        width: `${100 / options.length}%`,
        translate: `${index * 100}%`,
      }}
    />
  );
}

/** Picks one setting. */
export function SegmentedControl<T extends string>({
  "aria-label": ariaLabel,
  options,
  value,
  onValueChange,
  earlyAction,
  itemClassName,
}: SegmentedControlProps<T>) {
  const id = useId();
  return (
    <div className={trackClass}>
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
            title={option.icon ? option.label : undefined}
            className={cn(itemClass, itemClassName)}
          >
            {option.icon ?? option.label}
            <RadioGroupItem
              aria-label={option.icon ? option.label : undefined}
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

/** Switches panels; render inside a `Tabs.Root` controlled by the same value. */
export function SegmentedTabs<T extends string>({
  "aria-label": ariaLabel,
  options,
  value,
  earlyAction,
  itemClassName,
}: SegmentedProps<T>) {
  return (
    <div className={trackClass}>
      <Tabs.List aria-label={ariaLabel} className={listClass}>
        <Thumb options={options} value={value} />
        {options.map((option) => (
          <Tabs.Tab
            key={option.value}
            value={option.value}
            data-early-action={earlyAction && `${earlyAction}-${option.value}`}
            aria-label={option.icon ? option.label : undefined}
            title={option.icon ? option.label : undefined}
            className={cn(itemClass, itemClassName)}
          >
            {option.icon ?? option.label}
          </Tabs.Tab>
        ))}
      </Tabs.List>
    </div>
  );
}
