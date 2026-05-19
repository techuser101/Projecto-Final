import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

const springTransition = { type: "spring", stiffness: 120, damping: 18, mass: 0.8 };
const springTap = { scale: 0.96 };

const BentoOuter = ({
  children,
  className,
  onClick,
}: {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
}) => (
  <motion.button
    whileHover={{ y: -5 }}
    whileTap={springTap}
    transition={springTransition}
    onClick={onClick}
    className={cn(
      "group relative w-full overflow-hidden rounded-[2rem] bg-gradient-to-b from-[hsl(var(--primary-soft))] to-[hsl(var(--accent-soft))] p-[1.5px] text-left shadow-[0_24px_48px_-20px_rgba(0,0,0,0.06)]",
      "transition-all duration-700 ease-luxe hover:shadow-[0_32px_64px_-24px_rgba(66,99,90,0.12)]",
      className
    )}
  >
    <div className="relative h-full rounded-[calc(2rem-1.5px)] bg-white p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]">
      <div className="absolute inset-0 rounded-[calc(2rem-1.5px)] bg-[radial-gradient(circle_at_50%_0%,rgba(119,157,143,0.04),transparent_70%)] opacity-0 transition-opacity duration-700 group-hover:opacity-100" />
      <div className="relative z-10">{children}</div>
    </div>
  </motion.button>
);

const BentoCard = ({
  children,
  className,
  onClick,
  label,
  description,
}: {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  label?: string;
  description?: string;
}) => (
  <div className="group flex flex-col gap-3">
    <BentoOuter className={className} onClick={onClick}>
      {children}
    </BentoOuter>
    {(label || description) && (
      <div className="px-5">
        {label && <p className="text-sm font-bold tracking-tight text-foreground/80">{label}</p>}
        {description && <p className="mt-1 text-xs text-muted-foreground/60 leading-relaxed">{description}</p>}
      </div>
    )}
  </div>
);

const BentoInner = ({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) => (
  <div className={cn("relative h-full rounded-[calc(2rem-1.5px)] bg-white p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]", className)}>
    <div className="relative z-10">{children}</div>
  </div>
);

export default BentoOuter;
export { BentoCard, BentoInner };
