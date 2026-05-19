import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import { motion } from "framer-motion";

import { Button } from "@/components/ui/button";

interface EmptyStateProps {
  icon: IconDefinition;
  title: string;
  description?: string;
  actionLabel?: string;
  actionHref?: string;
  onAction?: () => void;
}

const EmptyState = ({ icon, title, description, actionLabel, actionHref, onAction }: EmptyStateProps) => {
  const actionButton = actionHref ? (
    <Button asChild data-hover-button className="group mt-2 rounded-full px-1 pl-5">
      <a href={actionHref}>
        <span>{actionLabel}</span>
        <span
          className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/18 transition-all duration-700 ease-luxe group-hover:rotate-45 group-hover:scale-110"
          data-button-island
        >
          <FontAwesomeIcon icon={icon} className="h-4 w-4" />
        </span>
      </a>
    </Button>
  ) : (
    <Button onClick={onAction} data-hover-button className="group mt-2 rounded-full px-1 pl-5">
      <span>{actionLabel}</span>
      <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/18 transition-all duration-700 ease-luxe group-hover:rotate-45 group-hover:scale-110" data-button-island>
        <FontAwesomeIcon icon={icon} className="h-4 w-4" />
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
        <div className="mb-6 inline-flex h-12 w-12 items-center justify-center rounded-full bg-[var(--color-surface-2)] text-[var(--color-text-3)]">
          <FontAwesomeIcon icon={icon} className="h-6 w-6" />
        </div>
        <h3 className="text-lg font-medium tracking-[-0.02em] text-[var(--color-text)]">{title}</h3>
        {description ? (
          <p className="mt-2 max-w-[34rem] text-sm leading-6 text-[var(--color-text-2)]">
            {description}
          </p>
        ) : null}
        {actionLabel && (actionHref || onAction) ? actionButton : null}
      </div>
    </motion.div>
  );
};

export default EmptyState;
