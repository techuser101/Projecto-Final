import { ReactNode, useRef } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ShieldCheck, Sparkle } from "@phosphor-icons/react";

import BrandMark from "@/components/BrandMark";
import { clinicIdentity } from "@/content/clinic";
import { useLuxuryMotion } from "@/hooks/useLuxuryMotion";

interface AuthShellProps {
  eyebrow: string;
  title: string;
  subtitle: string;
  heroTitle: ReactNode;
  heroCopy: string;
  imageSrc: string;
  imageAlt: string;
  children: ReactNode;
  backTo?: string;
  backLabel?: string;
}

const AuthShell = ({
  eyebrow,
  title,
  subtitle,
  heroTitle,
  heroCopy,
  imageSrc,
  imageAlt,
  children,
  backTo = "/",
  backLabel = "Voltar ao acesso",
}: AuthShellProps) => {
  const shellRef = useRef<HTMLDivElement>(null);

  useLuxuryMotion(shellRef);

  return (
    <div ref={shellRef} className="medical-backdrop min-h-[100dvh] px-4 py-4 md:px-6 md:py-6">
      <div className="mx-auto flex min-h-[calc(100dvh-2rem)] max-w-[92rem] flex-col gap-6 lg:grid lg:grid-cols-[1.05fr_0.95fr]">
        <section
          className="relative hidden overflow-hidden rounded-[2.5rem] bg-[hsl(var(--sidebar-background))] p-4 text-white lg:flex"
          data-animate
        >
          <img src={imageSrc} alt={imageAlt} className="absolute inset-0 h-full w-full object-cover opacity-[0.84]" />
          <div className="absolute inset-0 bg-[linear-gradient(96deg,rgba(29,59,46,0.72)_0%,rgba(29,59,46,0.28)_44%,rgba(29,59,46,0.08)_100%)]" />
          <div className="absolute inset-y-0 left-0 w-[64%] bg-[radial-gradient(circle_at_top_left,rgba(255,249,240,0.16),transparent_58%)]" />
          <div className="mesh-orb left-[-10%] top-[-8%] h-72 w-72 bg-[rgba(255,249,240,0.12)]" />
          <div className="relative flex h-full w-full flex-col justify-between rounded-[2rem] border border-white/10 px-8 py-8">
            <div className="flex items-center justify-between">
              <BrandMark variant="full" theme="dark" size="md" />
              <div className="glass-outline inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs uppercase tracking-[0.18em] text-white/72">
                <ShieldCheck className="h-4 w-4" weight="duotone" />
                acesso verificado
              </div>
            </div>

            <div className="max-w-[32rem] rounded-[1.9rem] border border-white/12 bg-[linear-gradient(180deg,rgba(29,59,46,0.32),rgba(29,59,46,0.14))] px-6 py-6 backdrop-blur-[2px]">
              <span className="eyebrow-tag bg-white/12 text-white before:bg-white">{eyebrow}</span>
              <h1 className="mt-6 text-5xl font-semibold leading-[0.95] tracking-[-0.07em] xl:text-[4.65rem]">
                {heroTitle}
              </h1>
              <p className="mt-6 max-w-[34rem] text-base leading-7 text-white/80">{heroCopy}</p>
            </div>

            <div className="max-w-md rounded-[1.7rem] border border-white/10 bg-[linear-gradient(180deg,rgba(255,255,255,0.12),rgba(255,255,255,0.06))] px-5 py-5 backdrop-blur-md">
              <p className="text-[0.68rem] uppercase tracking-[0.2em] text-white/58">referência clínica</p>
              <div className="mt-3 space-y-2 text-sm leading-6 text-white/76">
                <p>{clinicIdentity.address}</p>
                <p>{clinicIdentity.supportEmail}</p>
                <p>{clinicIdentity.supportPhonesDisplay} · {clinicIdentity.availability}</p>
              </div>
            </div>
          </div>
        </section>

        <section className="relative flex min-h-full flex-col justify-center" data-animate>
          <div className="floating-pill mb-4 inline-flex w-fit items-center gap-3 rounded-[1.2rem] px-4 py-3">
            <Link
              to={backTo}
              className="inline-flex items-center gap-2 text-sm font-medium text-foreground/76 transition-colors hover:text-primary-strong"
            >
              <ArrowLeft className="h-4 w-4" weight="bold" />
              {backLabel}
            </Link>
          </div>

          <div className="lg:hidden" data-animate>
            <div className="surface-shell mb-5">
              <div className="surface-core-soft overflow-hidden p-4">
                <div className="relative overflow-hidden rounded-[1.6rem]">
                  <img src={imageSrc} alt={imageAlt} className="h-56 w-full object-cover" />
                  <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(29,59,46,0.04),rgba(29,59,46,0.14)_56%,rgba(29,59,46,0.42)_100%)]" />
                  <div className="absolute left-5 top-5">
                    <BrandMark variant="compact" theme="dark" size="sm" />
                  </div>
                  <div className="absolute inset-x-0 bottom-0 p-5 text-white">
                    <p className="text-[0.7rem] uppercase tracking-[0.18em] text-white/62">{eyebrow}</p>
                    <p className="mt-2 text-2xl font-semibold leading-tight tracking-[-0.04em]">{heroTitle}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="surface-shell" data-hover-card>
            <div className="surface-core px-5 py-6 sm:px-8 sm:py-8">
              <div className="mb-8 flex items-start justify-between gap-4">
                <div>
                  <BrandMark variant="full" size="md" className="mb-6 lg:hidden" />
                  <span className="eyebrow-tag">{eyebrow}</span>
                  <h2 className="mt-5 text-3xl font-semibold tracking-[-0.06em] text-foreground sm:text-4xl">
                    {title}
                  </h2>
                  <p className="mt-3 max-w-[32rem] text-sm leading-6 text-muted-foreground sm:text-base">{subtitle}</p>
                </div>
                <div className="hidden h-12 w-12 items-center justify-center rounded-full bg-[hsl(var(--primary-soft))] text-[hsl(var(--primary-strong))] sm:flex">
                  <Sparkle className="h-5 w-5" weight="duotone" />
                </div>
              </div>
              {children}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

export default AuthShell;
