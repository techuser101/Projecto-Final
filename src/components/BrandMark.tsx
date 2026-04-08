import appLogo from "@/assets/app-logo.jpg";
import { clinicIdentity } from "@/content/clinic";
import { cn } from "@/lib/utils";

type BrandMarkVariant = "full" | "compact" | "symbol";
type BrandMarkTheme = "light" | "dark";
type BrandMarkSize = "sm" | "md" | "lg";

interface BrandMarkProps {
  className?: string;
  variant?: BrandMarkVariant;
  theme?: BrandMarkTheme;
  size?: BrandMarkSize;
}

const shellSizeMap: Record<BrandMarkSize, string> = {
  sm: "h-11 w-11 rounded-[1rem] p-0.5",
  md: "h-14 w-14 rounded-[1.2rem] p-0.5",
  lg: "h-16 w-16 rounded-[1.35rem] p-0.5",
};

const imageRadiusMap: Record<BrandMarkSize, string> = {
  sm: "rounded-[0.82rem]",
  md: "rounded-[0.9rem]",
  lg: "rounded-[1rem]",
};

const titleSizeMap: Record<BrandMarkSize, string> = {
  sm: "text-sm",
  md: "text-base",
  lg: "text-lg",
};

const subtitleSizeMap: Record<BrandMarkSize, string> = {
  sm: "text-[0.65rem]",
  md: "text-[0.68rem]",
  lg: "text-[0.7rem]",
};

const themeMap: Record<BrandMarkTheme, { shell: string; title: string; subtitle: string }> = {
  light: {
    shell: "border-[hsl(var(--border)/0.7)] bg-white/88 shadow-[0_18px_40px_-34px_rgba(29,59,46,0.22)]",
    title: "text-foreground",
    subtitle: "text-muted-foreground",
  },
  dark: {
    shell: "border-white/10 bg-white/8 shadow-[0_22px_42px_-32px_rgba(0,0,0,0.42)]",
    title: "text-white",
    subtitle: "text-white/58",
  },
};

const BrandMark = ({
  className,
  variant = "full",
  theme = "light",
  size = "md",
}: BrandMarkProps) => {
  const palette = themeMap[theme];

  return (
    <div className={cn("inline-flex items-center gap-3", className)}>
      <div
        className={cn(
          "relative flex shrink-0 items-center justify-center overflow-hidden border",
          shellSizeMap[size],
          palette.shell,
        )}
      >
        <img
          src={appLogo}
          alt={`Logótipo da ${clinicIdentity.name}`}
          className={cn("h-full w-full object-cover", imageRadiusMap[size])}
        />
      </div>

      {variant === "symbol" ? null : (
        <div className="min-w-0">
          <p
            className={cn(
              "truncate font-semibold tracking-[-0.05em]",
              titleSizeMap[size],
              palette.title,
            )}
          >
            {clinicIdentity.name}
          </p>
          {variant === "full" ? (
            <p
              className={cn(
                "truncate uppercase tracking-[0.18em]",
                subtitleSizeMap[size],
                palette.subtitle,
              )}
            >
              {clinicIdentity.descriptor}
            </p>
          ) : null}
        </div>
      )}
    </div>
  );
};

export default BrandMark;
