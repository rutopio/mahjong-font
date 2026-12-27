import { cn } from "@/lib/utils";

/** Marks where two frame lines meet. */
export function FrameDot({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "border-border bg-background md:not-short:block pointer-events-none absolute z-10 hidden size-2 rounded-full border",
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
      className="md:not-short:block pointer-events-none absolute inset-0 z-10 hidden"
    >
      <div className="bg-border absolute inset-y-0 left-14 w-px" />
      <div className="bg-border absolute inset-y-0 right-14 w-px" />
      <div className="bg-border absolute inset-x-0 top-14 h-px" />
      <div className="bg-border absolute inset-x-0 bottom-14 h-px" />
      <FrameDot className="top-13 left-13" />
      <FrameDot className="top-13 right-13" />
      <FrameDot className="bottom-13 left-13" />
      <FrameDot className="right-13 bottom-13" />
    </div>
  );
}
