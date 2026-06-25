import { createContext, useContext, useEffect, useState, useRef, ReactNode } from "react";
import { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";

type AppRole = "paciente" | "medico" | "admin" | "familia";

interface AuthContextType {
  session: Session | null;
  user: User | null;
  profile: Record<string, unknown> | null;
  role: AppRole;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: unknown }>;
  signUp: (email: string, password: string, metadata?: Record<string, unknown>) => Promise<{ error: unknown; data?: { session: Session | null } }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be inside AuthProvider");
  return ctx;
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Record<string, unknown> | null>(null);
  const [role, setRole] = useState<AppRole>("paciente");
  const [loading, setLoading] = useState(true);
  const mountedRef = useRef(true);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        setSession(session);
        setUser(session?.user ?? null);

        if (session?.user) {
          timersRef.current.forEach(clearTimeout);
          timersRef.current = [];

          // Defer data fetching to avoid deadlock
          const timer = setTimeout(async () => {
            const { data: profileData } = await supabase
              .from("profiles")
              .select("*")
              .eq("id", session.user.id)
              .single();
            if (mountedRef.current) setProfile(profileData);

            const { data: roles } = await supabase
              .from("user_roles")
              .select("role")
              .eq("user_id", session.user.id);

            if (!mountedRef.current) return;
            if (roles && roles.length > 0) {
              // Priority: admin > medico > paciente
              if (roles.some((r: { role: string }) => r.role === "admin")) setRole("admin");
              else if (roles.some((r: { role: string }) => r.role === "medico")) setRole("medico");
              else if (roles.some((r: { role: string }) => r.role === "familia")) setRole("familia");
              else setRole("paciente");
            }
            setLoading(false);
          }, 0);
          timersRef.current.push(timer);
        } else {
          setProfile(null);
          setRole("paciente");
          setLoading(false);
        }
      }
    );

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) setLoading(false);
    });

    return () => {
      subscription.unsubscribe();
      timersRef.current.forEach(clearTimeout);
      timersRef.current = [];
    };
  }, []);

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error };
  };

  const signUp = async (email: string, password: string, metadata?: Record<string, unknown>) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: metadata,
        emailRedirectTo: window.location.origin,
      },
    });
    return { error, data: { session: data?.session ?? null } };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  return (
    <AuthContext.Provider value={{ session, user, profile, role, loading, signIn, signUp, signOut }}>
      {children}
    </AuthContext.Provider>
  );
};
