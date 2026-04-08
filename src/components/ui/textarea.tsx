import * as React from "react";

import { cn } from "@/lib/utils";

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {}

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(({ className, ...props }, ref) => {
  return (
    <textarea
      className={cn(
        "flex min-h-[120px] w-full rounded-[1.3rem] border border-[hsl(var(--border)/0.92)] bg-white/96 px-4 py-3 text-sm text-[hsl(var(--foreground))] shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] transition-all duration-500 ease-luxe placeholder:text-[hsl(var(--muted-foreground)/0.88)] focus-visible:border-[hsl(var(--primary)/0.35)] focus-visible:bg-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[hsl(var(--primary)/0.08)] disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      ref={ref}
      {...props}
    />
  );
});
Textarea.displayName = "Textarea";

export { Textarea };
