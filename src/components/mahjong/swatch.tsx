import { TRANSPARENT } from "@/lib/image-background";
import { cn } from "@/lib/utils";

/** The button around a color swatch. */
export const swatchButtonClass =
  "focus-visible:ring-ring/50 inline-flex size-7.5 shrink-0 rounded-md transition-opacity outline-none hover:opacity-85 focus-visible:ring-[3px] has-focus-visible:ring-[3px]";

/** A hex color, or a checkerboard for `transparent`. */
export function Swatch({ color }: { color: string }) {
  const isTransparent = color === TRANSPARENT;
  return (
    <span
      aria-hidden="true"
      className={cn(
        "border-foreground/15 size-full rounded-[inherit] border",
        isTransparent && "bg-checker"
      )}
      style={isTransparent ? undefined : { backgroundColor: color }}
    />
  );
}
