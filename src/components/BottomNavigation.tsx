import { useLocation, useNavigate } from "react-router-dom";
import {
  CalendarDots,
  ChatsCircle,
  Heartbeat,
  HouseLine,
  UsersThree,
} from "@phosphor-icons/react";

type AppRole = "paciente" | "medico" | "admin";

interface BottomNavigationProps {
  role: AppRole;
}

const navItems = {
  paciente: [
    { path: "/paciente", icon: HouseLine, label: "Início" },
    { path: "/paciente/consultas", icon: CalendarDots, label: "Consultas" },
    { path: "/paciente/triagem", icon: Heartbeat, label: "Triagem" },
    { path: "/mensagens", icon: ChatsCircle, label: "Mensagens" },
  ],
  medico: [
    { path: "/medico", icon: HouseLine, label: "Início" },
    { path: "/medico/agenda", icon: CalendarDots, label: "Agenda" },
    { path: "/medico/pacientes", icon: UsersThree, label: "Pacientes" },
    { path: "/mensagens", icon: ChatsCircle, label: "Mensagens" },
  ],
  admin: [],
} as const;

const BottomNavigation = ({ role }: BottomNavigationProps) => {
  const location = useLocation();
  const navigate = useNavigate();

  if (role === "admin") {
    return null;
  }

  return (
    <nav className="fixed inset-x-0 bottom-4 z-40 px-4 lg:hidden">
      <div className="floating-pill mx-auto flex max-w-md items-center justify-between rounded-[1.4rem] px-2 py-2">
        {navItems[role].map((item) => {
          const isActive =
            location.pathname === item.path ||
            (item.path !== `/${role}` && location.pathname.startsWith(`${item.path}/`));

          return (
            <button
              key={`${item.path}-${item.label}`}
              type="button"
              onClick={() => navigate(item.path)}
              className={`flex min-w-[72px] flex-col items-center gap-1 rounded-[1rem] px-3 py-2 text-[0.68rem] font-medium transition-all duration-500 ease-luxe ${
                isActive
                  ? "bg-[hsl(var(--primary-soft))] text-[hsl(var(--primary-strong))]"
                  : "text-muted-foreground"
              }`}
            >
              <div
                className={`flex h-9 w-9 items-center justify-center rounded-[0.9rem] ${
                  isActive ? "bg-white shadow-[0_16px_28px_-24px_rgba(29,59,46,0.28)]" : "bg-transparent"
                }`}
              >
                <item.icon className="h-5 w-5" weight={isActive ? "duotone" : "regular"} />
              </div>
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};

export default BottomNavigation;
