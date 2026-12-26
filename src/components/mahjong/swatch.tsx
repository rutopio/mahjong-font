/** The button around a color swatch. */
export const swatchButtonClass =
  "focus-visible:ring-ring/50 inline-flex size-7.5 shrink-0 rounded-md transition-opacity outline-none hover:opacity-85 focus-visible:ring-[3px] has-focus-visible:ring-[3px]";

export function Swatch({ color }: { color: string }) {
  return (
    <span
      aria-hidden="true"
      className="border-foreground/15 size-full rounded-[inherit] border"
      style={{ backgroundColor: color }}
    />
  );
}
