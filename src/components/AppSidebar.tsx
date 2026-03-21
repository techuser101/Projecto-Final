import { useLocation, useNavigate } from "react-router-dom";
import {
  Home, MessageCircle, Calendar, Activity, FileText,
  LayoutDashboard, Users, ClipboardList, Settings, LogOut, Stethoscope, User
} from "lucide-react";
import {
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupLabel,
  SidebarGroupContent, SidebarMenu, SidebarMenuItem,
  SidebarMenuButton, SidebarHeader, SidebarFooter, useSidebar,
} from "@/components/ui/sidebar";
import { useAuth } from "@/contexts/AuthContext";
import { motion } from "framer-motion";
import appLogo from "@/assets/app-logo.png";

const navItems = {
  paciente: [
    { path: "/paciente", icon: Home, label: "Início" },
    { path: "/paciente/consultas", icon: Calendar, label: "Consultas" },
    { path: "/paciente/triagem", icon: Activity, label: "Triagem IA" },
    { path: "/mensagens", icon: MessageCircle, label: "Mensagens" },
    { path: "/paciente/historico", icon: FileText, label: "Histórico" },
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

interface AppSidebarProps {
  role: "paciente" | "medico" | "admin";
}

const AppSidebar = ({ role }: AppSidebarProps) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { profile, signOut } = useAuth();
  const { state } = useSidebar();
  const collapsed = state === "collapsed";

  const items = navItems[role];
  const avatarUrl = profile?.avatar_url;
  const userName = profile?.name || "Usuário";

  const handleLogout = async () => {
    await signOut();
    navigate("/");
  };

  const roleLabel = role === "paciente" ? "Paciente" : role === "medico" ? "Médico" : "Administrador";

  return (
    <Sidebar collapsible="icon" className="border-r-0">
      <SidebarHeader className="p-4 pb-6">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 gradient-primary rounded-xl flex items-center justify-center shadow-button flex-shrink-0">
            <img src={appLogo} alt="Logo" className="w-6 h-6" />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <p className="text-sm font-extrabold text-sidebar-foreground truncate tracking-tight">Global Diagnostic</p>
              <p className="text-[10px] text-sidebar-foreground/50 font-medium">Saúde Inteligente</p>
            </div>
          )}
        </div>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel className="text-sidebar-foreground/40 uppercase text-[10px] tracking-widest font-bold">
            {roleLabel}
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {items.map((item) => {
                const isActive = location.pathname === item.path;
                return (
                  <SidebarMenuItem key={item.path}>
                    <SidebarMenuButton
                      isActive={isActive}
                      tooltip={item.label}
                      onClick={() => navigate(item.path)}
                      className={`cursor-pointer transition-all duration-200 rounded-xl mx-1 ${
                        isActive ? "bg-sidebar-primary/15 text-sidebar-primary font-bold" : "hover:bg-sidebar-accent"
                      }`}
                    >
                      <item.icon className={`h-4 w-4 ${isActive ? "text-sidebar-primary" : ""}`} />
                      <span>{item.label}</span>
                      {isActive && (
                        <div className="ml-auto w-1.5 h-1.5 rounded-full bg-sidebar-primary" />
                      )}
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="p-3">
        <div className={`flex items-center gap-3 p-2 rounded-xl ${!collapsed ? "bg-sidebar-accent/50" : ""}`}>
          <div className="w-9 h-9 rounded-full bg-sidebar-primary/20 flex items-center justify-center flex-shrink-0 overflow-hidden ring-2 ring-sidebar-primary/30">
            {avatarUrl ? (
              <img src={avatarUrl} alt={userName} className="w-full h-full object-cover" />
            ) : (
              <User className="w-4 h-4 text-sidebar-primary" />
            )}
          </div>
          {!collapsed && (
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-sidebar-foreground truncate">{userName}</p>
              <p className="text-[10px] text-sidebar-foreground/50 capitalize font-medium">{roleLabel}</p>
            </div>
          )}
          {!collapsed && (
            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={handleLogout}
              className="p-1.5 rounded-lg hover:bg-sidebar-accent transition-colors"
              title="Sair"
            >
              <LogOut className="w-4 h-4 text-sidebar-foreground/50" />
            </motion.button>
          )}
        </div>
      </SidebarFooter>
    </Sidebar>
  );
};

export default AppSidebar;
