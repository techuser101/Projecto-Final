import { Heartbeat } from "@phosphor-icons/react";
import { Navigate } from "react-router-dom";

import { useAuth } from "@/contexts/AuthContext";

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: ("paciente" | "medico" | "admin")[];
}

const ProtectedRoute = ({ children, allowedRoles }: ProtectedRouteProps) => {
  const { session, role, loading } = useAuth();

  if (loading) {
    return (
      <div className="medical-backdrop flex min-h-[100dvh] items-center justify-center">
        <div className="surface-shell w-full max-w-sm">
          <div className="surface-core flex flex-col items-center px-8 py-10 text-center">
            <div className="mb-4 inline-flex h-14 w-14 items-center justify-center rounded-full bg-[hsl(var(--primary-soft))] text-[hsl(var(--primary-strong))]">
              <Heartbeat className="h-6 w-6 animate-pulse-soft" weight="duotone" />
            </div>
            <p className="text-sm font-medium uppercase tracking-[0.18em] text-[hsl(var(--primary-strong))]">secure handoff</p>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">Estamos preparando o seu ambiente clínico.</p>
          </div>
        </div>
      </div>
    );
  }

  if (!session) {
    return <Navigate to="/" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(role)) {
    return <Navigate to={`/${role}`} replace />;
  }

  return <>{children}</>;
};

export default ProtectedRoute;
