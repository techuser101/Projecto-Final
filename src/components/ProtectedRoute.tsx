import { useEffect, useRef, useState } from "react";
import { Navigate } from "react-router-dom";

import { useAuth } from "@/contexts/AuthContext";
import LoadingScreen from "@/components/LoadingScreen";

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: ("paciente" | "medico" | "admin" | "familia")[];
}

const ProtectedRoute = ({ children, allowedRoles }: ProtectedRouteProps) => {
  const { session, role, loading } = useAuth();
  const startRef = useRef(Date.now());
  const [ready, setReady] = useState(!loading);

  useEffect(() => {
    if (loading) {
      startRef.current = Date.now();
      setReady(false);
    } else {
      const elapsed = Date.now() - startRef.current;
      const remaining = 2200 - elapsed;
      if (remaining > 0) {
        const timer = setTimeout(() => setReady(true), remaining);
        return () => clearTimeout(timer);
      }
      setReady(true);
    }
  }, [loading]);

  if (!ready || loading) {
    return <LoadingScreen />;
  }

  if (!session) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(role)) {
    return <Navigate to={`/${role}`} replace />;
  }

  return <>{children}</>;
};

export default ProtectedRoute;
