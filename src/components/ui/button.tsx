import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[1.15rem] text-sm font-semibold tracking-[-0.02em] transition-all duration-500 ease-luxe focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[hsl(var(--primary)/0.12)] disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98]",
  {
    variants: {
      variant: {
        default:
          "bg-[hsl(var(--primary-strong))] text-white shadow-[0_20px_42px_-30px_rgba(56,88,80,0.62)] hover:-translate-y-[1px] hover:bg-[hsl(var(--primary))]",
        outline:
          "border border-[hsl(var(--border)/0.92)] bg-white/90 text-[hsl(var(--foreground))] shadow-[0_16px_32px_-30px_rgba(41,58,54,0.18)] hover:-translate-y-[1px] hover:border-[hsl(var(--primary)/0.26)] hover:bg-white",
        secondary:
          "bg-[hsl(var(--panel))] text-[hsl(var(--foreground))] hover:-translate-y-[1px] hover:bg-[hsl(var(--panel-strong))]",
        ghost:
          "bg-transparent text-[hsl(var(--foreground))] hover:bg-[hsl(var(--panel)/0.88)] hover:text-[hsl(var(--primary-strong))]",
        destructive:
          "bg-[hsl(var(--destructive))] text-white shadow-[0_18px_38px_-30px_hsl(var(--destructive)/0.62)] hover:-translate-y-[1px] hover:bg-[hsl(var(--destructive)/0.92)]",
      },
      size: {
        default: "h-11 px-4.5",
        sm: "h-10 px-4 text-xs",
        lg: "h-13 px-6 text-base",
        icon: "h-10 w-10 rounded-[1rem]",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";

    return <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />;
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
