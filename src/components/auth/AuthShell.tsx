import { ReactNode, useRef } from "react";
import { Link } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowLeft, faWandMagicSparkles } from "@fortawesome/free-solid-svg-icons";

import BrandMark from "@/components/BrandMark";
import { clinicIdentity } from "@/content/clinic";
import { useLuxuryMotion } from "@/hooks/useLuxuryMotion";

interface AuthShellProps {
  eyebrow?: string;
  title?: string;
  subtitle?: string;
  /** Quando true, o painel direito mostra só o conteúdo (título/intro vêm nos children). */
  contentOnly?: boolean;
  imageSrc?: string;
  videoSrc?: string;
  imageAlt?: string;
  children: ReactNode;
  backTo?: string;
  backLabel?: string;
}

const AuthShell = ({
  eyebrow,
  title,
  subtitle,
  contentOnly = false,
  imageSrc,
  videoSrc,
  imageAlt = "",
  children,
  backTo,
  backLabel = "Voltar ao acesso",
}: AuthShellProps) => {
  const shellRef = useRef<HTMLDivElement>(null);

  useLuxuryMotion(shellRef);

  return (
    <div ref={shellRef} className="medical-backdrop h-[100dvh] overflow-hidden px-4 md:px-6 py-4 md:py-6">
      <div className="mx-auto flex h-full max-w-[92rem] flex-col gap-4 lg:grid lg:grid-cols-[1.05fr_0.95fr]">
        <section
          className="relative hidden overflow-hidden rounded-[2.5rem] bg-[hsl(var(--sidebar-background))] p-4 text-white lg:flex"
          data-animate
        >
          {videoSrc ? (
            <video
              src={videoSrc}
              autoPlay
              loop
              muted
              playsInline
              aria-hidden="true"
              className="absolute inset-0 h-full w-full object-cover"
            />
          ) : imageSrc ? (
            <img src={imageSrc} alt={imageAlt} className="absolute inset-0 h-full w-full object-cover" />
          ) : null}

          {/* Semi-transparent overlay to ensure text readability without ruining video clarity */}
          <div className="absolute inset-0 bg-black/20" />
          
          <div className="relative flex h-full w-full flex-col justify-between rounded-[2rem] border border-white/10 px-8 py-8">
            <div className="flex items-center justify-between">
              <BrandMark variant="full" theme="dark" size="md" />
              {/* Removed the 'acesso verificado' button here */}
            </div>

            {/* Removed the middle Hero Text blocks as requested */}
            <div className="flex-1" />

            <div className="max-w-md rounded-[1.7rem] border border-white/10 bg-[linear-gradient(180deg,rgba(0,0,0,0.6),rgba(0,0,0,0.4))] px-5 py-5 backdrop-blur-md">
              <p className="text-[0.68rem] uppercase tracking-[0.2em] text-white/70">referência clínica</p>
              <div className="mt-3 space-y-2 text-sm leading-6 text-white">
                <p>{clinicIdentity.address}</p>
                <p>{clinicIdentity.supportEmail}</p>
                <p>{clinicIdentity.supportPhonesDisplay} · {clinicIdentity.availability}</p>
              </div>
            </div>
          </div>
        </section>

        <section className="relative flex min-h-full flex-col justify-center overflow-y-auto styled-scrollbar" data-animate>
          {backTo && (
            <div className="floating-pill mb-4 inline-flex w-fit items-center gap-3 rounded-[1.2rem] px-4 py-3">
              <Link
                to={backTo}
                className="inline-flex items-center gap-2 text-sm font-medium text-foreground/76 transition-colors hover:text-primary-strong"
              >
                <FontAwesomeIcon icon={faArrowLeft} className="h-4 w-4" />
                {backLabel}
              </Link>
            </div>
          )}

          <div className="lg:hidden" data-animate>
            <div className="surface-shell mb-5">
              <div className="surface-core-soft overflow-hidden p-4">
                <div className="relative overflow-hidden rounded-[1.6rem]">
                  {videoSrc ? (
                    <video
                      src={videoSrc}
                      autoPlay
                      loop
                      muted
                      playsInline
                      aria-hidden="true"
                      className="h-56 w-full object-cover"
                    />
                  ) : imageSrc ? (
                    <img src={imageSrc} alt={imageAlt} className="h-56 w-full object-cover" />
                  ) : null}
                  {/* Subtle dark gradient for readability on mobile */}
                  <div className="absolute inset-0 bg-[linear-gradient(180deg,transparent,rgba(0,0,0,0.6)_100%)]" />
                  <div className="absolute left-5 top-5">
                    <BrandMark variant="compact" theme="dark" size="sm" />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="liquid-glass-surface rounded-[2rem] p-6 sm:p-8" data-hover-card={contentOnly ? undefined : true}>
            {!contentOnly && (
              <div className="mb-8 flex items-start justify-between gap-4">
                <div>
                  <BrandMark variant="full" size="md" className="mb-6 lg:hidden" />
                  {eyebrow ? <span className="eyebrow-tag">{eyebrow}</span> : null}
                  {title ? (
                    <h2 className="mt-5 text-3xl font-semibold tracking-[-0.06em] text-foreground sm:text-4xl">
                      {title}
                    </h2>
                  ) : null}
                  {subtitle ? (
                    <p className="mt-3 max-w-[32rem] text-sm leading-6 text-muted-foreground sm:text-base">{subtitle}</p>
                  ) : null}
                </div>
                <div className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white/70 text-[hsl(var(--primary-strong))] ring-1 ring-slate-200/50 sm:flex">
                  <FontAwesomeIcon icon={faWandMagicSparkles} className="h-5 w-5 shrink-0" />
                </div>
              </div>
            )}
            {children}
          </div>
        </section>
      </div>
    </div>
  );
};

export default AuthShell;
