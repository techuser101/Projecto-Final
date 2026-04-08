import { useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  CalendarDots,
  ChatsCircle,
  Files,
  Heartbeat,
  HouseLine,
  SignOut,
  Stethoscope,
  UserCircle,
  UsersThree,
  X,
} from "@phosphor-icons/react";

import BrandMark from "@/components/BrandMark";
import { clinicIdentity } from "@/content/clinic";
import { useAuth } from "@/contexts/AuthContext";
import { useLuxuryMotion } from "@/hooks/useLuxuryMotion";

type AppRole = "paciente" | "medico" | "admin";

interface AppSidebarProps {
  role: AppRole;
  onClose?: () => void;
}

interface NavItem {
  path: string;
  label: string;
  detail: string;
  icon: typeof HouseLine;
}

const navItems: Record<AppRole, NavItem[]> = {
  paciente: [
    { path: "/paciente", label: "Visão geral", detail: "Próximos passos do cuidado", icon: HouseLine },
    { path: "/paciente/consultas", label: "Consultas", detail: "Agenda e confirmações", icon: CalendarDots },
    { path: "/paciente/triagem", label: "Triagem", detail: "Assistente clínico", icon: Heartbeat },
    { path: "/mensagens", label: "Mensagens", detail: "Canal com especialistas", icon: ChatsCircle },
    { path: "/paciente/historico", label: "Histórico", detail: "Linha clínica do percurso", icon: Files },
  ],
  medico: [
    { path: "/medico", label: "Painel clínico", detail: "Situação do turno", icon: HouseLine },
    { path: "/medico/agenda", label: "Agenda", detail: "Consultas e fila", icon: CalendarDots },
    { path: "/medico/pacientes", label: "Pacientes", detail: "Perfis e dossier clínico", icon: UsersThree },
    { path: "/mensagens", label: "Mensagens", detail: "Chamadas e acompanhamento", icon: ChatsCircle },
  ],
  admin: [{ path: "/admin", label: "Panorama", detail: "Operação assistencial", icon: HouseLine }],
};

const roleMeta = {
  paciente: { label: "Área do paciente", detail: "Consultas, triagem e acompanhamento com a equipa da clínica" },
  medico: { label: "Área clínica", detail: "Turno, triagens e comunicação assistencial em curso" },
  admin: { label: "Área administrativa", detail: "Leitura operacional da Clínica Global Diagnostic" },
};

const AppSidebar = ({ role, onClose }: AppSidebarProps) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { profile, signOut } = useAuth();
  const sidebarRef = useRef<HTMLDivElement>(null);

  useLuxuryMotion(sidebarRef, [location.pathname]);

  const handleNavigate = (path: string) => {
    navigate(path);
    onClose?.();
  };

  const handleLogout = async () => {
    await signOut();
    onClose?.();
    navigate("/");
  };

  return (
    <aside
      ref={sidebarRef}
      className="flex h-full flex-col rounded-[2.35rem] border border-white/10 bg-[hsl(var(--sidebar-background))] px-4 py-4 text-[hsl(var(--sidebar-foreground))] shadow-[0_40px_90px_-56px_rgba(29,59,46,0.72)]"
    >
      <div className="space-y-5" data-animate>
        <div className="flex items-center justify-between">
          <button
            type="button"
            className="inline-flex items-center text-left text-white"
            onClick={() => handleNavigate(role === "admin" ? "/admin" : `/${role}`)}
          >
            <BrandMark variant="full" theme="dark" size="md" />
          </button>
          {onClose ? (
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-white/5 text-white/72 transition-colors hover:bg-white/10 hover:text-white"
            >
              <X className="h-5 w-5" weight="bold" />
            </button>
          ) : null}
        </div>

        <div className="rounded-[1.9rem] border border-white/10 bg-white/[0.045] px-5 py-5" data-hover-card>
          <p className="text-[0.68rem] uppercase tracking-[0.18em] text-white/42">{roleMeta[role].label}</p>
          <h2 className="mt-3 text-[1.6rem] font-semibold tracking-[-0.05em] text-white">
            {profile?.name || clinicIdentity.name}
          </h2>
          <p className="mt-2 max-w-[18rem] text-sm leading-6 text-white/62">{roleMeta[role].detail}</p>
        </div>

        <nav className="space-y-1.5">
          {navItems[role].map((item) => {
            const isActive =
              location.pathname === item.path ||
              (item.path !== `/${role}` && location.pathname.startsWith(`${item.path}/`));

            return (
              <button
                key={item.path}
                type="button"
                onClick={() => handleNavigate(item.path)}
                className={`w-full rounded-[1.6rem] border px-4 py-4 text-left transition-all duration-500 ease-luxe ${
                  isActive
                    ? "border-white/14 bg-white/10 text-white shadow-[0_18px_44px_-34px_rgba(0,0,0,0.4)]"
                    : "border-transparent bg-transparent text-white/72 hover:border-white/8 hover:bg-white/[0.06] hover:text-white"
                }`}
                data-hover-card
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-11 w-11 items-center justify-center rounded-[1rem] ${
                      isActive ? "bg-white/12" : "bg-white/7"
                    }`}
                  >
                    <item.icon className="h-5 w-5" weight={isActive ? "duotone" : "regular"} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold tracking-[-0.02em]">{item.label}</p>
                    <p className="text-xs text-white/52">{item.detail}</p>
                  </div>
                </div>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="mt-auto space-y-4" data-animate>
        <div className="rounded-[1.85rem] border border-white/10 bg-[linear-gradient(180deg,rgba(255,255,255,0.08),rgba(255,255,255,0.03))] px-4 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-[1rem] bg-white/12">
              {profile?.avatar_url ? (
                <img src={profile.avatar_url} alt={profile?.name || "Perfil"} className="h-full w-full object-cover" />
              ) : (
                <UserCircle className="h-6 w-6" weight="duotone" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold tracking-[-0.02em] text-white">{profile?.name || "Equipe clínica"}</p>
              <p className="text-[0.68rem] uppercase tracking-[0.18em] text-white/46">{roleMeta[role].label}</p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/6 text-white/72 transition-all duration-500 hover:bg-white/12 hover:text-white"
            >
              <SignOut className="h-4 w-4" weight="bold" />
            </button>
          </div>
        </div>

        <div className="rounded-[1.8rem] border border-white/10 bg-white/[0.04] px-4 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-[1rem] bg-white/8">
              <Stethoscope className="h-5 w-5" weight="duotone" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/48">contacto geral</p>
              <p className="mt-1 text-sm text-white/74">{clinicIdentity.supportEmail}</p>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
};

export default AppSidebar;
