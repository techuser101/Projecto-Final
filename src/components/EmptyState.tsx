import { ComponentType } from "react";
import { motion } from "framer-motion";

import { Button } from "@/components/ui/button";

interface EmptyStateProps {
  icon: ComponentType<any>;
  title: string;
  description?: string;
  actionLabel?: string;
  actionHref?: string;
  onAction?: () => void;
}

const EmptyState = ({ icon: Icon, title, description, actionLabel, actionHref, onAction }: EmptyStateProps) => {
  const actionButton = actionHref ? (
    <Button asChild data-hover-button className="mt-2 rounded-full">
      <a href={actionHref}>
        <span>{actionLabel}</span>
        <span
          className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/18"
          data-button-island
        >
          <Icon className="h-4 w-4" weight="bold" />
        </span>
      </a>
    </Button>
  ) : (
    <Button onClick={onAction} data-hover-button className="mt-2 rounded-full">
      <span>{actionLabel}</span>
      <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/18" data-button-island>
        <Icon className="h-4 w-4" weight="bold" />
      </span>
    </Button>
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.32, 0.72, 0, 1] }}
      className="surface-shell mx-auto w-full max-w-2xl"
      data-hover-card
    >
      <div className="surface-core flex flex-col items-center px-6 py-14 text-center sm:px-10">
        <div className="mb-5 inline-flex h-16 w-16 items-center justify-center rounded-[1.25rem] bg-[hsl(var(--primary-soft))] text-[hsl(var(--primary-strong))] shadow-[inset_0_1px_0_rgba(255,255,255,0.8)]">
          <Icon className="h-7 w-7" weight="duotone" />
        </div>
        <p className="panel-kicker">estado vazio</p>
        <h3 className="text-2xl font-semibold tracking-[-0.05em] text-foreground">{title}</h3>
        {description ? (
          <p className="mt-3 max-w-[34rem] text-sm leading-7 text-muted-foreground sm:text-base">
            {description}
          </p>
        ) : null}
        {actionLabel && (actionHref || onAction) ? actionButton : null}
      </div>
    </motion.div>
  );
};

export default EmptyState;
