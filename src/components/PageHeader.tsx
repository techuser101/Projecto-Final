import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

interface PageHeaderProps {
  eyebrow?: string;
  title: string;
  description?: string;
  meta?: ReactNode;
  actions?: ReactNode;
  className?: string;
}

const PageHeader = ({
  eyebrow,
  title,
  description,
  meta,
  actions,
  className,
}: PageHeaderProps) => {
  return (
    <section className={cn("surface-shell", className)} data-animate>
      <div className="surface-core px-6 py-6 md:px-8 md:py-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-4">
            {eyebrow ? <span className="eyebrow-tag">{eyebrow}</span> : null}
            <div>
              <h1 className="max-w-[15ch] text-3xl font-semibold tracking-[-0.07em] text-foreground sm:text-4xl md:text-[2.8rem] md:leading-[1.02]">
                {title}
              </h1>
              {description ? (
                <p className="mt-3 max-w-[46rem] text-sm leading-7 text-muted-foreground md:text-base">
                  {description}
                </p>
              ) : null}
            </div>
            {meta ? <div className="flex flex-wrap gap-2">{meta}</div> : null}
          </div>

          {actions ? (
            <div className="flex flex-wrap items-center gap-3 lg:justify-end">{actions}</div>
          ) : null}
        </div>
      </div>
    </section>
  );
};

export default PageHeader;
