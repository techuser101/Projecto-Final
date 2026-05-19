import { useLocation, useNavigate } from "react-router-dom";
import { MenuContainer, MenuItem } from "@/components/ui/fluid-menu";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faBars,
  faCalendarDays,
  faChartLine,
  faComments,
  faHeartbeat,
  faHouse,
  faStethoscope,
  faUserCircle,
  faUsers,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";

type AppRole = "paciente" | "medico" | "admin" | "familia";

interface FluidNavigationProps {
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

const FluidNavigation = ({ role }: FluidNavigationProps) => {
  const location = useLocation();
  const navigate = useNavigate();
  const items = navItems[role];

  const findActiveIndex = () => {
    const idx = items.findIndex(
      (item) =>
        location.pathname === item.path ||
        (item.path !== `/${role}` && location.pathname.startsWith(`${item.path}/`))
    );
    return idx >= 0 ? idx : 0;
  };

  const activeIndex = findActiveIndex();

  return (
    <nav className="fixed inset-x-0 bottom-6 z-50 flex justify-center lg:hidden">
      <div className="relative flex flex-col items-center">
        <div className="absolute bottom-0">
          <MenuContainer direction="up">
            <MenuItem
              icon={
                <div className="relative h-6 w-6">
                  <div className="absolute inset-0 origin-center transition-all duration-300 ease-in-out opacity-100 scale-100 rotate-0 [[data-expanded=true]_&]:opacity-0 [[data-expanded=true]_&]:scale-0 [[data-expanded=true]_&]:rotate-180">
                    <FontAwesomeIcon icon={faBars} className="h-6 w-6 text-gray-500 dark:text-gray-400" />
                  </div>
                  <div className="absolute inset-0 origin-center transition-all duration-300 ease-in-out opacity-0 scale-0 -rotate-180 [[data-expanded=true]_&]:opacity-100 [[data-expanded=true]_&]:scale-100 [[data-expanded=true]_&]:rotate-0">
                    <FontAwesomeIcon icon={faXmark} className="h-6 w-6 text-gray-500 dark:text-gray-400" />
                  </div>
                </div>
              }
            />
            {items.map((item, index) => (
              <MenuItem
                key={item.path}
                icon={<FontAwesomeIcon icon={item.icon} className="h-5 w-5" />}
                isActive={index === activeIndex}
                onClick={() => navigate(item.path)}
              />
            ))}
          </MenuContainer>
        </div>
      </div>
    </nav>
  );
};

export default FluidNavigation;
