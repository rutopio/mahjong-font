import { Switch as SwitchPrimitive } from "@base-ui/react/switch";
import type * as React from "react";

import { cn } from "@/lib/utils";

function Switch({
  className,
  size = "default",
  ...props
}: React.ComponentProps<typeof SwitchPrimitive.Root> & {
  size?: "default" | "xs";
}) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      className={cn(
        "border-input bg-input focus-visible:ring-ring/50 data-checked:border-primary data-checked:bg-primary inline-flex shrink-0 items-center rounded-full border transition-colors duration-150 outline-none focus-visible:ring-[3px] data-disabled:cursor-not-allowed data-disabled:opacity-50 motion-reduce:transition-none",
        size === "xs" ? "h-4 w-6" : "h-5 w-9",
        className
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        className={cn(
          "bg-background translate-x-0.5 rounded-full shadow-xs transition-transform duration-150 motion-reduce:transition-none",
          size === "xs"
            ? "size-3 data-checked:translate-x-2"
            : "size-4 data-checked:translate-x-4.5"
        )}
      />
    </SwitchPrimitive.Root>
  );
}

export { Switch };
