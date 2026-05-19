import { ReactNode, useMemo, useRef, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCalendarDays, faList, faShield } from "@fortawesome/free-solid-svg-icons";

import FlowerSidebar from "./FlowerSidebar";
import BrandMark from "./BrandMark";
import BottomNavigation from "./BottomNavigation";
import { clinicIdentity } from "@/content/clinic";
import { useAuth } from "@/contexts/AuthContext";
import NotificationsDropdown from "./NotificationsDropdown";
import UserMenuDropdown from "./UserMenuDropdown";
import { useLuxuryMotion } from "@/hooks/useLuxuryMotion";

interface MobileLayoutProps {
  children: ReactNode;
  role: "paciente" | "medico" | "admin" | "familia";
  title?: string;
  hideNav?: boolean;
}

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
      <div className="relative min-h-[100dvh] bg-transparent">
        <div className="relative z-10">{children}</div>
      </div>
    );
  }

  return (
    <div ref={shellRef} className="relative min-h-[100dvh] bg-transparent">
      <header className="fixed left-0 right-0 top-0 z-50 h-16 border-b border-slate-200 bg-white/80 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-[100rem] items-center gap-4 px-4 sm:px-6">
          <button
            type="button"
            onClick={() => setNavOpen(true)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-slate-100 lg:hidden"
          >
            <FontAwesomeIcon icon={faList} className="h-5 w-5" />
          </button>

          <BrandMark variant="symbol" size="sm" />

          <div className="min-w-0 flex-1">
            <h1 className="truncate text-lg font-semibold text-slate-900">
              {title || profile?.name || clinicIdentity.name}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <NotificationsDropdown />
            <div className="hidden items-center gap-3 md:flex">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-600">
                <FontAwesomeIcon icon={faCalendarDays} className="h-3.5 w-3.5 text-slate-500" />
                {dateLabel}
              </div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-600">
                <FontAwesomeIcon icon={faShield} className="h-3.5 w-3.5 text-slate-500" />
                acesso protegido
              </div>
            </div>
            <UserMenuDropdown />
          </div>
        </div>
      </header>

      <div className="hidden lg:fixed lg:left-28 lg:top-1/2 lg:-translate-y-1/2 lg:block lg:z-40">
        <FlowerSidebar role={role} />
      </div>

      <div className="relative z-10 mx-auto max-w-[100rem] pt-16 lg:pl-40">
        <main className="flex-1 pb-28 pt-6 lg:pb-8">
          <div className="px-4 sm:px-6">{children}</div>
        </main>
      </div>

      {navOpen ? (
        <div className="fixed inset-0 z-50 flex bg-[rgba(0,0,0,0.54)] backdrop-blur-xl lg:hidden">
          <div className="flex h-full items-center p-4">
            <FlowerSidebar role={role} onClose={() => setNavOpen(false)} />
          </div>
          <button type="button" className="flex-1" onClick={() => setNavOpen(false)} aria-label="Fechar navegação" />
        </div>
      ) : null}

      <BottomNavigation role={role} />
    </div>
  );
};

export default MobileLayout;
