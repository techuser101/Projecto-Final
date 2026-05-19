import { Component as FlowerMenu } from "@/components/ui/flower-menu";
import {
  CalendarDays,
  Heart,
  House,
  MessageCircle,
  Stethoscope,
  UserCircle,
  Users,
} from "lucide-react";

type AppRole = "paciente" | "medico" | "admin" | "familia";

interface FlowerSidebarProps {
  role: AppRole;
  onClose?: () => void;
}

const roleItems: Record<AppRole, { icon: React.ComponentType<React.SVGProps<SVGSVGElement>>; href: string }[]> = {
  paciente: [
    { icon: House, href: "/paciente" },
    { icon: Heart, href: "/paciente/triagem" },
    { icon: CalendarDays, href: "/paciente/consultas" },
    { icon: MessageCircle, href: "/mensagens" },
    { icon: UserCircle, href: "/paciente/historico" },
  ],
  medico: [
    { icon: House, href: "/medico" },
    { icon: CalendarDays, href: "/medico/agenda" },
    { icon: Users, href: "/medico/pacientes" },
    { icon: MessageCircle, href: "/mensagens" },
  ],
  admin: [
    { icon: House, href: "/admin" },
    { icon: CalendarDays, href: "/admin?tab=consultas" },
    { icon: Users, href: "/admin?tab=utilizadores" },
    { icon: Stethoscope, href: "/admin?tab=medicos" },
  ],
  familia: [
    { icon: House, href: "/familia" },
    { icon: Users, href: "/familia/dependentes" },
    { icon: CalendarDays, href: "/familia/consultas" },
    { icon: MessageCircle, href: "/mensagens" },
  ],
};

const FlowerSidebar = ({ role, onClose }: FlowerSidebarProps) => {
  const items = roleItems[role];

  return (
    <FlowerMenu
      menuItems={items}
      iconColor="#fff"
      backgroundColor="rgba(15,23,42,0.8)"
      animationDuration={400}
      togglerSize={40}
    />
  );
};

export default FlowerSidebar;
