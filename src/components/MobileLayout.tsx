import { ReactNode, useMemo, useRef, useState } from "react";
import { CalendarDots, List, ShieldCheck } from "@phosphor-icons/react";

import AppSidebar from "./AppSidebar";
import BrandMark from "./BrandMark";
import BottomNavigation from "./BottomNavigation";
import { clinicIdentity } from "@/content/clinic";
import { useAuth } from "@/contexts/AuthContext";
import { useLuxuryMotion } from "@/hooks/useLuxuryMotion";

interface MobileLayoutProps {
  children: ReactNode;
  role: "paciente" | "medico" | "admin";
  title?: string;
  hideNav?: boolean;
}

const roleLabel = {
  paciente: "Área do paciente",
  medico: "Área clínica",
  admin: "Área administrativa",
};

const MobileLayout = ({ children, role, title, hideNav }: MobileLayoutProps) => {
  const shellRef = useRef<HTMLDivElement>(null);
  const [navOpen, setNavOpen] = useState(false);
  const { profile } = useAuth();

  useLuxuryMotion(shellRef, [navOpen, role, title]);

  const dateLabel = useMemo(
    () =>
      new Intl.DateTimeFormat("pt-PT", {
        day: "2-digit",
        month: "long",
      }).format(new Date()),
    [],
  );

  if (hideNav) {
    return (
      <div className="relative min-h-[100dvh]">
        <div className="pointer-events-none fixed inset-0 overflow-hidden">
          <div className="mesh-orb left-[-8%] top-[-8%] h-72 w-72 bg-[rgba(139,169,157,0.14)]" />
          <div className="mesh-orb bottom-[-12%] right-[-8%] h-80 w-80 bg-[rgba(171,176,166,0.12)]" />
        </div>
        <div className="relative z-10">{children}</div>
      </div>
    );
  }

  return (
    <div ref={shellRef} className="relative min-h-[100dvh]">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="mesh-orb left-[-8%] top-[-8%] h-72 w-72 bg-[rgba(139,169,157,0.14)]" />
        <div className="mesh-orb bottom-[-12%] right-[-8%] h-80 w-80 bg-[rgba(171,176,166,0.12)]" />
      </div>

      <div className="relative z-10 mx-auto flex max-w-[100rem] gap-6 px-4 py-4 md:px-6">
        <div className="hidden lg:block lg:w-[19.5rem] lg:flex-none">
          <div className="sticky top-4 h-[calc(100dvh-2rem)]">
            <AppSidebar role={role} />
          </div>
        </div>

        <div className="flex min-h-[calc(100dvh-2rem)] flex-1 flex-col">
          <header className="sticky top-4 z-30 mb-6" data-animate>
            <div className="floating-pill flex min-h-[5rem] items-center gap-4 rounded-[1.75rem] px-4 py-4 sm:px-5">
              <button
                type="button"
                onClick={() => setNavOpen(true)}
                className="inline-flex h-11 w-11 items-center justify-center rounded-[1rem] bg-white text-[hsl(var(--foreground))] shadow-[0_14px_28px_-24px_rgba(35,52,48,0.28)] transition-colors hover:bg-[hsl(var(--accent-soft))] lg:hidden"
              >
                <List className="h-5 w-5" weight="bold" />
              </button>

              <div className="hidden sm:block lg:hidden">
                <BrandMark variant="symbol" size="sm" />
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-[0.68rem] uppercase tracking-[0.18em] text-[hsl(var(--primary-strong))]">{roleLabel[role]}</p>
                <h1 className="truncate text-[1.15rem] font-semibold tracking-[-0.05em] text-foreground sm:text-[1.4rem]">
                  {title || profile?.name || clinicIdentity.name}
                </h1>
              </div>

              <div className="ml-auto hidden items-center gap-3 md:flex">
                <div className="meta-chip">
                    <CalendarDots className="h-4 w-4 text-[hsl(var(--primary-strong))]" weight="duotone" />
                    {dateLabel}
                </div>
                <div className="meta-chip text-[hsl(var(--primary-strong))]">
                    <ShieldCheck className="h-4 w-4" weight="duotone" />
                    acesso protegido
                </div>
              </div>
            </div>
          </header>

          <main className="flex-1 pb-28 lg:pb-8">{children}</main>
        </div>
      </div>

      {navOpen ? (
        <div className="fixed inset-0 z-50 flex bg-[rgba(19,27,25,0.54)] backdrop-blur-xl lg:hidden">
          <div className="h-full w-full max-w-[24rem] p-3">
            <AppSidebar role={role} onClose={() => setNavOpen(false)} />
          </div>
          <button type="button" className="flex-1" onClick={() => setNavOpen(false)} aria-label="Fechar navegação" />
        </div>
      ) : null}

      <BottomNavigation role={role} />
    </div>
  );
};

export default MobileLayout;
