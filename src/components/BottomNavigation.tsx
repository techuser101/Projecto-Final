import { useLocation, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Home, MessageCircle, Calendar, Activity, Settings,
  LayoutDashboard, Users, ClipboardList
} from "lucide-react";

interface BottomNavigationProps {
  role: "paciente" | "medico" | "admin";
}

const navItems = {
  paciente: [
    { path: "/paciente", icon: Home, label: "Início" },
    { path: "/paciente/consultas", icon: Calendar, label: "Consultas" },
    { path: "/paciente/triagem", icon: Activity, label: "Triagem" },
    { path: "/mensagens", icon: MessageCircle, label: "Mensagens" },
  ],
  medico: [
    { path: "/medico", icon: Home, label: "Início" },
    { path: "/medico/agenda", icon: Calendar, label: "Agenda" },
    { path: "/medico/pacientes", icon: Users, label: "Pacientes" },
    { path: "/mensagens", icon: MessageCircle, label: "Mensagens" },
  ],
  admin: [
    { path: "/admin", icon: LayoutDashboard, label: "Painel" },
    { path: "/admin/consultas", icon: ClipboardList, label: "Consultas" },
    { path: "/admin/medicos", icon: Users, label: "Médicos" },
    { path: "/admin/config", icon: Settings, label: "Config" },
  ],
};

const BottomNavigation = ({ role }: BottomNavigationProps) => {
  const location = useLocation();
  const navigate = useNavigate();
  const items = navItems[role];

  return (
    <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-lg bg-card/95 backdrop-blur-lg border-t border-border z-50 safe-area-bottom">
      <div className="flex items-center justify-around py-2 px-2">
        {items.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <motion.button
              key={item.path}
              whileTap={{ scale: 0.9 }}
              onClick={() => navigate(item.path)}
              className={`flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-xl transition-all min-w-[60px] ${
                isActive ? "text-primary" : "text-muted-foreground"
              }`}
            >
              <div className={`p-1.5 rounded-xl transition-all ${isActive ? "bg-secondary" : ""}`}>
                <item.icon className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-semibold">{item.label}</span>
            </motion.button>
          );
        })}
      </div>
    </nav>
  );
};

export default BottomNavigation;
