import * as React from "react";

import { cn } from "@/lib/utils";

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          "flex h-12 w-full rounded-[1.2rem] border border-[hsl(var(--border)/0.88)] bg-[rgba(255,252,248,0.96)] px-4 py-3 text-sm text-[hsl(var(--foreground))] shadow-[inset_0_1px_0_rgba(255,255,255,0.92)] transition-all duration-500 ease-luxe placeholder:text-[hsl(var(--muted-foreground)/0.84)] focus-visible:border-[hsl(var(--primary)/0.40)] focus-visible:bg-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[hsl(var(--primary)/0.10)] disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
          className,
        )}
        ref={ref}
        {...props}
      />
    );
  },
);
Input.displayName = "Input";

export { Input };
