import { cn } from "@/lib/utils";

/** Marks where two frame lines meet. */
export function FrameDot({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "border-border bg-background pointer-events-none absolute z-10 hidden size-2 rounded-full border md:block",
        className
      )}
    />
  );
}

/** Lines that separate the page margins from the content, edge to edge. */
export function Frame() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-10 hidden md:block"
    >
      <div className="bg-border absolute inset-y-0 left-12 w-px" />
      <div className="bg-border absolute inset-y-0 right-12 w-px" />
      <div className="bg-border absolute inset-x-0 top-12 h-px" />
      <div className="bg-border absolute inset-x-0 bottom-12 h-px" />
      <FrameDot className="top-11 left-11" />
      <FrameDot className="top-11 right-11" />
      <FrameDot className="bottom-11 left-11" />
      <FrameDot className="right-11 bottom-11" />
    </div>
  );
}
