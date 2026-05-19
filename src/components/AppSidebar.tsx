import type { ReactNode } from "react";
import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faCalendarDays,
  faComments,
  faFileLines,
  faHeartbeat,
  faHouse,
  faRightFromBracket,
  faStethoscope,
  faUser,
  faUserCircle,
  faUsers,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";

import BrandMark from "@/components/BrandMark";
import { SidebarProvider } from "@/components/ui/sidebar-with-submenu";
import { useAuth } from "@/contexts/AuthContext";
import { useLuxuryMotion } from "@/hooks/useLuxuryMotion";
import { supabase } from "@/integrations/supabase/client";

type AppRole = "paciente" | "medico" | "admin" | "familia";

interface SidebarItem {
  icon: ReactNode;
  label: string;
  onClick?: () => void;
  path?: string;
  badge?: number;
  submenu?: SidebarItem[];
}

interface AppSidebarProps {
  role: AppRole;
  onClose?: () => void;
}

const AppSidebar = ({ role, onClose }: AppSidebarProps) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { profile, user, signOut } = useAuth();
  const sidebarRef = useRef<HTMLDivElement>(null);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!user) return;
    const fetchUnread = async () => {
      const { count } = await supabase
        .from("messages")
        .select("*", { count: "exact", head: true })
        .eq("receiver_id", user.id)
        .eq("is_read", false);
      setUnreadCount(count || 0);
    };
    fetchUnread();
    const interval = setInterval(fetchUnread, 30000);
    return () => clearInterval(interval);
  }, [user]);

  useLuxuryMotion(sidebarRef, [location.pathname]);

  const handleNavigate = (path: string) => {
    navigate(path);
    onClose?.();
  };

  const handleLogout = async () => {
    await signOut();
    onClose?.();
    navigate("/login");
  };

  const isActive = (path: string) =>
    location.pathname === path ||
    (path !== `/${role}` && !path.includes("?") && location.pathname.startsWith(`${path}/`)) ||
    (path.includes("?") && location.pathname + location.search === path);

  const link = (path: string, label: string, icon: IconDefinition) => ({
    icon: <FontAwesomeIcon icon={icon} className="h-4 w-4" />,
    label,
    onClick: () => handleNavigate(path),
  });

  const menuByRole: Record<AppRole, SidebarItem[]> = {
    paciente: [
      link("/paciente", "Início", faHouse),
      link("/paciente/triagem", "Triagem IA", faHeartbeat),
      {
        icon: <FontAwesomeIcon icon={faCalendarDays} className="h-4 w-4" />,
        label: "Consultas",
        submenu: [
          link("/paciente/consultas", "Marcar consulta", faCalendarDays),
          link("/paciente/consultas?tab=historico", "Histórico", faFileLines),
        ],
      },
      { ...link("/mensagens", "Mensagens", faComments), badge: unreadCount },
      link("/paciente/historico", "Perfil", faUserCircle),
    ],
    medico: [
      link("/medico", "Início", faHouse),
      link("/medico/agenda", "Agenda", faCalendarDays),
      link("/medico/pacientes", "Pacientes", faUsers),
      { ...link("/mensagens", "Mensagens", faComments), badge: unreadCount },
    ],
    admin: [
      link("/admin", "Início", faHouse),
      {
        icon: <FontAwesomeIcon icon={faCalendarDays} className="h-4 w-4" />,
        label: "Consultas",
        submenu: [
          link("/admin?tab=consultas", "Agendamentos", faCalendarDays),
          link("/admin?tab=estatisticas", "Estatísticas", faFileLines),
        ],
      },
      {
        icon: <FontAwesomeIcon icon={faUsers} className="h-4 w-4" />,
        label: "Utilizadores",
        submenu: [
          link("/admin?tab=utilizadores", "Pacientes", faUser),
          link("/admin?tab=medicos", "Médicos", faStethoscope),
        ],
      },
    ],
    familia: [
      link("/familia", "Início", faHouse),
      link("/familia/dependentes", "Dependentes", faUsers),
      link("/familia/consultas", "Consultas", faCalendarDays),
      { ...link("/mensagens", "Mensagens", faComments), badge: unreadCount },
    ],
  };

  return (
    <SidebarProvider>
      <div
        ref={sidebarRef}
        className="flex h-full flex-col bg-[var(--color-surface)]"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--color-border)] px-4 py-4">
          <BrandMark variant="compact" size="sm" />
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--color-text-2)] hover:bg-[var(--color-surface-2)] lg:hidden"
            >
              <FontAwesomeIcon icon={faXmark} className="h-5 w-5" />
            </button>
          )}
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto px-3 py-4">
          <ul className="space-y-1">
            {menuByRole[role].map((item: SidebarItem) => (
              <li key={item.label}>
                {item.submenu ? (
                  <SidebarSubmenu item={item} />
                ) : (
                  <button
                    type="button"
                    onClick={item.onClick}
                    className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                      isActive(item.path || "")
                        ? "bg-[var(--color-primary-light)] text-[var(--color-primary)]"
                        : "text-[var(--color-text-2)] hover:bg-[var(--color-surface-2)] hover:text-[var(--color-text)]"
                    }`}
                  >
                    <span className="flex h-5 w-5 items-center justify-center">
                      {item.icon}
                    </span>
                    <span className="flex-1 text-left">{item.label}</span>
                    {item.badge ? (
                      <span className="inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-red-500 px-1 text-[0.65rem] font-bold text-white">
                        {item.badge > 99 ? "99+" : item.badge}
                      </span>
                    ) : null}
                  </button>
                )}
              </li>
            ))}
          </ul>
        </nav>

        {/* Footer */}
        <div className="border-t border-[var(--color-border)] px-3 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[var(--color-surface-2)]">
              {profile?.avatar_url ? (
                <img src={profile.avatar_url} alt={profile?.name || "Perfil"} className="h-full w-full object-cover" />
              ) : (
                <FontAwesomeIcon icon={faUserCircle} className="h-5 w-5 text-[var(--color-text-3)]" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-[var(--color-text)]">
                {profile?.name || "Utilizador"}
              </p>
              <p className="truncate text-xs text-[var(--color-text-3)] capitalize">{role}</p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--color-text-3)] transition-colors hover:bg-[var(--color-surface-2)] hover:text-[var(--color-text)]"
              title="Terminar sessão"
            >
              <FontAwesomeIcon icon={faRightFromBracket} className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </SidebarProvider>
  );
};

function SidebarSubmenu({ item }: { item: SidebarItem }) {
  const [open, setOpen] = useState(false);
  const location = useLocation();

  const isSubActive = item.submenu?.some(
    (sub: SidebarItem) =>
      location.pathname === sub.path ||
      (sub.path?.includes("?") && location.pathname + location.search === sub.path),
  );

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
          isSubActive
            ? "bg-[var(--color-primary-light)] text-[var(--color-primary)]"
            : "text-[var(--color-text-2)] hover:bg-[var(--color-surface-2)] hover:text-[var(--color-text)]"
        }`}
      >
        <span className="flex h-5 w-5 items-center justify-center">{item.icon}</span>
        <span className="flex-1 text-left">{item.label}</span>
        <svg
          className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`}
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth={2}
          stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      <div
        className={`grid transition-all duration-300 ${
          open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
        }`}
      >
        <ul className="mt-1 space-y-1 overflow-hidden pl-10">
          {item.submenu.map((sub: SidebarItem) => (
            <li key={sub.label}>
              <button
                type="button"
                onClick={sub.onClick}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${
                  isActive(sub.path || "")
                    ? "text-[var(--color-primary)]"
                    : "text-[var(--color-text-3)] hover:bg-[var(--color-surface-2)] hover:text-[var(--color-text)]"
                }`}
              >
                {sub.icon && (
                  <span className="flex h-4 w-4 items-center justify-center">{sub.icon}</span>
                )}
                <span>{sub.label}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function isActive(path: string) {
  const locationPath = window.location.pathname;
  const locationSearch = window.location.search;
  return (
    locationPath === path ||
    (path !== "/" && !path.includes("?") && locationPath.startsWith(`${path}/`)) ||
    (path.includes("?") && locationPath + locationSearch === path)
  );
}

export default AppSidebar;
