import { useLocation, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faCalendarDays,
  faChartLine,
  faComments,
  faHeartbeat,
  faHouse,
  faStethoscope,
  faUserCircle,
  faUsers,
} from "@fortawesome/free-solid-svg-icons";

type AppRole = "paciente" | "medico" | "admin" | "familia";

interface BottomNavigationProps {
  role: AppRole;
}

const navItems = {
  paciente: [
    { path: "/paciente", icon: faHouse, label: "Início" },
    { path: "/paciente/triagem", icon: faHeartbeat, label: "Triagem" },
    { path: "/paciente/consultas", icon: faCalendarDays, label: "Consultas" },
    { path: "/mensagens", icon: faComments, label: "Mensagens" },
    { path: "/paciente/historico", icon: faUserCircle, label: "Perfil" },
  ],
  medico: [
    { path: "/medico", icon: faHouse, label: "Início" },
    { path: "/medico/agenda", icon: faCalendarDays, label: "Agenda" },
    { path: "/medico/pacientes", icon: faUsers, label: "Pacientes" },
    { path: "/mensagens", icon: faComments, label: "Mensagens" },
    { path: "/medico", icon: faUserCircle, label: "Perfil" },
  ],
  admin: [
    { path: "/admin", icon: faHouse, label: "Início" },
    { path: "/admin?tab=consultas", icon: faCalendarDays, label: "Consultas" },
    { path: "/admin?tab=utilizadores", icon: faUsers, label: "Utilizadores" },
    { path: "/admin?tab=medicos", icon: faStethoscope, label: "Médicos" },
    { path: "/admin?tab=estatisticas", icon: faChartLine, label: "Stats" },
  ],
  familia: [
    { path: "/familia", icon: faHouse, label: "Início" },
    { path: "/familia/dependentes", icon: faUsers, label: "Dependentes" },
    { path: "/familia/consultas", icon: faCalendarDays, label: "Consultas" },
    { path: "/mensagens", icon: faComments, label: "Mensagens" },
  ],
} as const;

const BottomNavigation = ({ role }: BottomNavigationProps) => {
  const location = useLocation();
  const navigate = useNavigate();
  const items = navItems[role];

  return (
    <nav
      className="fixed inset-x-0 z-40 px-4 lg:hidden"
      style={{ bottom: "calc(1rem + env(safe-area-inset-bottom, 0px))" }}
    >
      <div
        className="mx-auto flex max-w-md items-center justify-between rounded-[1.75rem] px-2 py-2"
        style={{
          background: "rgba(255, 255, 255, 0.72)",
          backdropFilter: "blur(20px) saturate(180%)",
          WebkitBackdropFilter: "blur(20px) saturate(180%)",
          border: "1px solid rgba(255, 255, 255, 0.55)",
          boxShadow:
            "0 8px 32px rgba(0, 0, 0, 0.08), 0 2px 8px rgba(0, 0, 0, 0.04), inset 0 1px 0 rgba(255, 255, 255, 0.8)",
        }}
      >
        {items.map((item) => {
          const isActive =
            location.pathname === item.path ||
            (item.path !== `/${role}` &&
              location.pathname.startsWith(`${item.path}/`));

          return (
            <button
              key={`${item.path}-${item.label}`}
              type="button"
              onClick={() => navigate(item.path)}
              className="relative flex min-w-[60px] flex-col items-center gap-1 rounded-[1.25rem] px-2 py-2 text-[0.65rem] font-medium transition-colors duration-300"
              style={{
                color: isActive
                  ? "hsl(var(--primary-strong, 160 50% 25%))"
                  : "hsl(var(--muted-foreground, 220 9% 55%))",
              }}
            >
              {/* Glowing background blob behind active icon */}
              <AnimatePresence>
                {isActive && (
                  <motion.div
                    layoutId={`nav-glow-${role}`}
                    className="absolute inset-0 rounded-[1.25rem]"
                    initial={{ opacity: 0, scale: 0.85 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.85 }}
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                    style={{
                      background:
                        "linear-gradient(135deg, hsl(var(--primary-soft, 160 45% 92%)), hsl(var(--primary-soft, 160 45% 88%)))",
                    }}
                  />
                )}
              </AnimatePresence>

              {/* Icon */}
              <motion.div
                className="relative z-10 flex h-8 w-8 items-center justify-center"
                animate={
                  isActive
                    ? { scale: 1.18, y: -1 }
                    : { scale: 1, y: 0 }
                }
                transition={{ type: "spring", stiffness: 400, damping: 25 }}
              >
                <FontAwesomeIcon icon={item.icon} className="h-[1.1rem] w-[1.1rem]" />
              </motion.div>

              {/* Label */}
              <span className="relative z-10 leading-none">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};

export default BottomNavigation;
