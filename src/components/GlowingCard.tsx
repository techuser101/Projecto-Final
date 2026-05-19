import { type ElementType, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { GlowingEffect } from "@/components/ui/glowing-effect";

interface GlowingCardProps {
  children: ReactNode;
  className?: string;
  as?: ElementType;
}

const GlowingCard = ({
  children,
  className,
  as: Component = "div",
}: GlowingCardProps) => {
  return (
    <Component
      className={cn(
        "relative rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-[1.5px] shadow-[var(--shadow-md)]",
        className,
      )}
    >
      <GlowingEffect
        spread={40}
        glow={true}
        disabled={false}
        proximity={64}
        inactiveZone={0.01}
        borderWidth={1.5}
      />
      <div className="relative flex h-full flex-col overflow-hidden rounded-[calc(1.5rem-1.5px)] p-5">
        {children}
      </div>
    </Component>
  );
};

export default GlowingCard;
