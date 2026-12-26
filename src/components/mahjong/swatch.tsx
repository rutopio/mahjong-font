/** The button around a color swatch, larger than the dot it shows. */
export const swatchButtonClass =
  "hover:bg-foreground/6 focus-visible:ring-ring/50 inline-flex size-8 shrink-0 items-center justify-center rounded-lg transition-colors outline-none focus-visible:ring-[3px] has-focus-visible:ring-[3px]";

export function Swatch({ color }: { color: string }) {
  return (
    <span
      aria-hidden="true"
      className="border-foreground/15 size-4.5 rounded-full border"
      style={{ backgroundColor: color }}
    />
  );
}
