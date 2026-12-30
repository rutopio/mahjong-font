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
      <div className="bg-border left-margin absolute inset-y-0 w-px" />
      <div className="bg-border right-margin absolute inset-y-0 w-px" />
      <div className="bg-border top-margin absolute inset-x-0 h-px" />
      <div className="bg-border bottom-margin absolute inset-x-0 h-px" />
      <FrameDot className="top-13 left-13" />
      <FrameDot className="top-13 right-13" />
      <FrameDot className="bottom-13 left-13" />
      <FrameDot className="right-13 bottom-13" />
    </div>
  );
}
