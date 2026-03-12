import { ReactNode } from "react";
import BottomNavigation from "./BottomNavigation";

interface MobileLayoutProps {
  children: ReactNode;
  role: "paciente" | "medico" | "admin";
  title?: string;
  showBack?: boolean;
  onBack?: () => void;
  hideNav?: boolean;
}

const MobileLayout = ({ children, role, title, hideNav }: MobileLayoutProps) => {
  return (
    <div className="min-h-screen bg-background flex flex-col max-w-lg mx-auto">
      {title && (
        <header className="sticky top-0 z-30 bg-card/80 backdrop-blur-lg border-b border-border px-4 py-3">
          <h1 className="text-lg font-bold text-foreground">{title}</h1>
        </header>
      )}
      <main className="flex-1 overflow-y-auto pb-20">
        {children}
      </main>
      {!hideNav && <BottomNavigation role={role} />}
    </div>
  );
};

export default MobileLayout;
