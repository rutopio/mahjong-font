import { Switch as SwitchPrimitive } from "@base-ui/react/switch";
import type * as React from "react";

import { cn } from "@/lib/utils";

function Switch({
  className,
  ...props
}: React.ComponentProps<typeof SwitchPrimitive.Root>) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      className={cn(
        "border-input bg-input focus-visible:ring-ring/50 data-checked:border-primary data-checked:bg-primary inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors duration-150 outline-none focus-visible:ring-[3px] data-disabled:cursor-not-allowed data-disabled:opacity-50 motion-reduce:transition-none",
        className
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb className="bg-background size-4 translate-x-0.5 rounded-full shadow-xs transition-transform duration-150 data-checked:translate-x-4.5 motion-reduce:transition-none" />
    </SwitchPrimitive.Root>
  );
}

export { Switch };
