import { ReactNode } from "react";
import AppSidebar from "./AppSidebar";
import {
  SidebarProvider, SidebarTrigger, SidebarInset,
} from "@/components/ui/sidebar";

interface MobileLayoutProps {
  children: ReactNode;
  role: "paciente" | "medico" | "admin";
  title?: string;
  hideNav?: boolean;
}

const MobileLayout = ({ children, role, title, hideNav }: MobileLayoutProps) => {
  if (hideNav) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        {children}
      </div>
    );
  }

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full">
        <AppSidebar role={role} />
        <SidebarInset>
          <header className="sticky top-0 z-30 bg-background/80 backdrop-blur-md border-b border-border px-4 py-3 flex items-center gap-3">
            <SidebarTrigger />
            {title && <h1 className="text-sm font-display font-bold text-foreground">{title}</h1>}
          </header>
          <main className="flex-1">
            {children}
          </main>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
};

export default MobileLayout;
