import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

interface OperationalPanelProps {
  title?: string;
  description?: string;
  eyebrow?: string;
  icon?: IconDefinition;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  contentClassName?: string;
  noDivider?: boolean;
}

const OperationalPanel = ({
  title,
  description,
  eyebrow,
  icon,
  actions,
  children,
  className,
  contentClassName,
  noDivider = false,
}: OperationalPanelProps) => {
  const hasHeader = eyebrow || title || description || icon || actions;

  return (
    <section className={cn("surface-shell h-full", className)} data-animate data-hover-card>
      <div className={cn("surface-core h-full px-5 py-5 md:px-6 md:py-6", contentClassName)}>
        {hasHeader ? (
          <div
            className={cn(
              "flex flex-wrap items-start justify-between gap-4",
              noDivider ? "" : "border-b border-[hsl(var(--border)/0.9)] pb-4",
            )}
          >
            <div className="flex min-w-0 items-start gap-3">
              {icon ? (
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[1rem] bg-[hsl(var(--primary-soft))] text-[hsl(var(--primary-strong))] shadow-[inset_0_1px_0_rgba(255,255,255,0.5)]">
                  <FontAwesomeIcon icon={icon} className="h-5 w-5" />
                </div>
              ) : null}
              <div className="min-w-0">
                {eyebrow ? <p className="panel-kicker">{eyebrow}</p> : null}
                {title ? (
                  <h2 className="text-lg font-semibold tracking-[-0.04em] text-foreground md:text-[1.35rem]">
                    {title}
                  </h2>
                ) : null}
                {description ? (
                  <p className="mt-2 max-w-[44rem] text-sm leading-6 text-muted-foreground">
                    {description}
                  </p>
                ) : null}
              </div>
            </div>
            {actions ? <div className="flex flex-wrap items-center gap-3">{actions}</div> : null}
          </div>
        ) : null}

        <div className={hasHeader && !noDivider ? "pt-5" : hasHeader ? "pt-4" : ""}>{children}</div>
      </div>
    </section>
  );
};

export default OperationalPanel;
