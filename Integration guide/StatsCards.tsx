import { ReactNode } from "react";
import { motion } from "framer-motion";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowTrendUp, faArrowTrendDown } from "@fortawesome/free-solid-svg-icons";
import { IconDefinition } from "@fortawesome/fontawesome-svg-core";

export interface StatItem {
  label: string;
  value: number | string;
  icon: IconDefinition;
  iconColor?: string;       // e.g. "text-emerald-600"
  iconBg?: string;          // e.g. "bg-emerald-50"
  trend?: {
    value: string;          // e.g. "+12%"
    positive: boolean;
  };
  subtitle?: string;        // e.g. "vs. mês anterior"
}

interface StatsCardsProps {
  stats: StatItem[];
  className?: string;
}

const cardVariants = {
  hidden: { opacity: 0, y: 16, scale: 0.97 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      delay: i * 0.07,
      duration: 0.45,
      ease: [0.16, 1, 0.3, 1],
    },
  }),
};

const StatsCards = ({ stats, className = "" }: StatsCardsProps) => {
  return (
    <div
      className={`grid gap-4 sm:grid-cols-2 lg:grid-cols-4 ${className}`}
    >
      {stats.map((stat, i) => (
        <motion.div
          key={stat.label}
          custom={i}
          variants={cardVariants}
          initial="hidden"
          animate="visible"
          className="group rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-md)] transition-shadow duration-300 hover:shadow-[var(--shadow-lg,_0_8px_24px_rgba(0,0,0,0.09))]"
        >
          <div className="flex items-start justify-between gap-3">
            {/* Icon badge */}
            <div
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${
                stat.iconBg || "bg-[var(--color-primary-light)]"
              }`}
            >
              <FontAwesomeIcon
                icon={stat.icon}
                className={`h-5 w-5 ${stat.iconColor || "text-[var(--color-primary)]"}`}
              />
            </div>

            {/* Trend badge */}
            {stat.trend && (
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${
                  stat.trend.positive
                    ? "bg-[var(--color-success-light)] text-[var(--color-success)]"
                    : "bg-red-50 text-red-600"
                }`}
              >
                <FontAwesomeIcon
                  icon={stat.trend.positive ? faArrowTrendUp : faArrowTrendDown}
                  className="h-3 w-3"
                />
                {stat.trend.value}
              </span>
            )}
          </div>

          <div className="mt-4">
            <p className="text-xs font-medium uppercase tracking-wide text-[var(--color-text-2)]">
              {stat.label}
            </p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-[var(--color-text-1,_hsl(220_9%_15%))]">
              {stat.value}
            </p>
            {stat.subtitle && (
              <p className="mt-1 text-xs text-[var(--color-text-2)]">{stat.subtitle}</p>
            )}
          </div>
        </motion.div>
      ))}
    </div>
  );
};

export default StatsCards;
