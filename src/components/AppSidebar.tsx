import { useLocation, useNavigate } from "react-router-dom";
import {
  Home, MessageCircle, Calendar, Activity, FileText,
  LayoutDashboard, Users, ClipboardList, Settings, LogOut, Stethoscope
} from "lucide-react";
import {
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupLabel,
  SidebarGroupContent, SidebarMenu, SidebarMenuItem,
  SidebarMenuButton, SidebarHeader, SidebarFooter, useSidebar,
} from "@/components/ui/sidebar";
import { useAuth } from "@/contexts/AuthContext";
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

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="p-4">
        <div className="flex items-center gap-3">
          <img src={appLogo} alt="Logo" className="w-8 h-8 flex-shrink-0" />
          {!collapsed && (
            <div className="min-w-0">
              <p className="text-sm font-bold text-sidebar-foreground truncate">Global Diagnostic</p>
              <p className="text-[10px] text-sidebar-foreground/60">Saúde Inteligente</p>
            </div>
          )}
        </div>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>
            {role === "paciente" ? "Paciente" : role === "medico" ? "Médico" : "Admin"}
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
                      className="cursor-pointer"
                    >
                      <item.icon className="h-4 w-4" />
                      <span>{item.label}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="p-3">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 overflow-hidden">
            {avatarUrl ? (
              <img src={avatarUrl} alt={userName} className="w-full h-full object-cover" />
            ) : (
              <Stethoscope className="w-4 h-4 text-primary" />
            )}
          </div>
          {!collapsed && (
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-sidebar-foreground truncate">{userName}</p>
              <p className="text-[10px] text-sidebar-foreground/60 capitalize">{role}</p>
            </div>
          )}
          {!collapsed && (
            <button onClick={handleLogout} className="p-1.5 rounded-lg hover:bg-sidebar-accent transition-colors" title="Sair">
              <LogOut className="w-4 h-4 text-sidebar-foreground/60" />
            </button>
          )}
        </div>
      </SidebarFooter>
    </Sidebar>
  );
};

export default AppSidebar;
