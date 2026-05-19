import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faEye,
  faEyeSlash,
  faSpinner,
  faStethoscope,
  faUser,
  faUsers,
} from "@fortawesome/free-solid-svg-icons";
import { toast } from "sonner";

import HeroOrb from "@/components/HeroOrb";
import BrandMark from "@/components/BrandMark";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/AuthContext";

type LoginRole = "paciente" | "familia" | "medico";

const roleIcons = {
  paciente: faUser,
  familia: faUsers,
  medico: faStethoscope,
} as const;

const roleContent: Record<LoginRole, { title: string; helper: string; email: string; password: string }> = {
  paciente: {
    title: "Paciente",
    helper: "Consultas, triagem assistida e seguimento clínico no seu espaço pessoal.",
    email: "demopaciente@gmail.com",
    password: "demopaciente",
  },
  familia: {
    title: "Família",
    helper: "Gerir dependentes, consultas e mensagens a partir de uma conta familiar.",
    email: "demopaciente@gmail.com",
    password: "demopaciente",
  },
  medico: {
    title: "Médico",
    helper: "Agenda, teleconsulta e leitura clínica com vista operacional.",
    email: "demo.medico@gmail.com",
    password: "demo.medico",
  },
};

const Login = () => {
  const navigate = useNavigate();
  const { signIn, session, role: userRole, loading } = useAuth();
  const [selectedRole, setSelectedRole] = useState<LoginRole>("paciente");
  const [email, setEmail] = useState<string>(roleContent.paciente.email);
  const [password, setPassword] = useState<string>(roleContent.paciente.password);
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!loading && session) {
      navigate(`/${userRole}`, { replace: true });
    }
  }, [loading, navigate, session, userRole]);

  useEffect(() => {
    const next = roleContent[selectedRole];
    setEmail(next.email);
    setPassword(next.password);
  }, [selectedRole]);

  const activeRole = useMemo(() => roleContent[selectedRole], [selectedRole]);

  const handleLogin = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!email || !password) {
      toast.error("Preencha o email e a palavra-passe.");
      return;
    }

    setIsLoading(true);
    const { error } = await signIn(email, password);
    setIsLoading(false);

    if (error) {
      toast.error(
        error.message === "Invalid login credentials"
          ? "Email ou palavra-passe incorrectos."
          : error.message,
      );
      return;
    }

    toast.success("Sessão iniciada.");
  };

  const roleOrder: LoginRole[] = ["paciente", "familia", "medico"];

  return (
    <div className="relative flex min-h-[100dvh] w-full overflow-hidden bg-white">

      {/* LEFT PANEL — DNA Helix, dark background */}
      <div className="relative hidden w-1/2 flex-col items-center justify-center overflow-hidden bg-[#0a0f1e] lg:flex">
        <div className="w-full flex-1 flex items-center justify-center">
          <HeroOrb />
        </div>
        <div className="absolute bottom-10 left-10 right-10">
          <p className="text-2xl font-bold text-white leading-snug">
            Cuidados de saúde<br />mais inteligentes.
          </p>
          <p className="mt-2 text-sm text-white/50">
            Clínica Global Diagnostic — Portal Clínico
          </p>
        </div>
      </div>

      {/* RIGHT PANEL — login form */}
      <div className="flex w-full flex-col items-center justify-center px-6 py-12 lg:w-1/2">
        <div className="w-full max-w-md">
          <header className="mb-8 flex flex-col items-center text-center">
            <BrandMark variant="full" size="md" className="mb-6" />
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Bem-vindo de volta!
            </h1>
            <p className="mt-2 text-sm text-slate-500">
              Seleccione o seu perfil para continuar.
            </p>
          </header>

          <div className="space-y-6">
            {/* Role cards */}
            <div className="grid grid-cols-3 gap-3">
              {roleOrder.map((role, index) => {
                const isActive = selectedRole === role;
                const { title } = roleContent[role];
                const Icon = roleIcons[role];
                return (
                  <button
                    key={role}
                    type="button"
                    onClick={() => setSelectedRole(role)}
                    style={{ animationDelay: `${index * 80}ms` }}
                    className={`login-role-card-animate flex flex-col items-center gap-2 rounded-xl border p-4 text-center transition-all duration-200 ${
                      isActive
                        ? "border-slate-900 bg-slate-900 shadow-lg"
                        : "border-slate-200 bg-white shadow-sm hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md"
                    }`}
                  >
                    <span className={`inline-flex h-10 w-10 items-center justify-center rounded-full ${
                      isActive ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"
                    }`}>
                      <FontAwesomeIcon icon={Icon} className="h-5 w-5" />
                    </span>
                    <span className={`text-sm font-semibold ${isActive ? "text-white" : "text-slate-700"}`}>
                      {title}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Form card */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <p className="mb-5 text-sm text-slate-500">{activeRole.helper}</p>
              <form onSubmit={handleLogin} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-slate-700">Email</label>
                  <Input
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    type="email"
                    autoComplete="email"
                    placeholder="nome@exemplo.co.ao"
                    className="h-11 rounded-xl border-slate-200 bg-slate-50 text-sm placeholder:text-slate-400 focus-visible:border-slate-900 focus-visible:ring-slate-900/10"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-slate-700">Palavra-passe</label>
                  <div className="relative">
                    <Input
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      placeholder="A sua palavra-passe"
                      className="h-11 rounded-xl border-slate-200 bg-slate-50 pr-12 text-sm placeholder:text-slate-400 focus-visible:border-slate-900 focus-visible:ring-slate-900/10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((c) => !c)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      <FontAwesomeIcon icon={showPassword ? faEyeSlash : faEye} className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <label className="inline-flex cursor-pointer items-center gap-2 text-slate-500">
                    <input type="checkbox" className="h-4 w-4 rounded border-slate-300 accent-slate-900" />
                    Manter sessão activa
                  </label>
                  <button type="button" className="font-medium text-slate-900 hover:underline">
                    Esqueceu a palavra-passe?
                  </button>
                </div>
                <Button
                  type="submit"
                  disabled={isLoading || loading}
                  className="h-11 w-full rounded-xl bg-slate-900 text-sm font-semibold text-white hover:bg-slate-800 active:scale-[0.98] disabled:opacity-50"
                >
                  {isLoading ? (
                    <FontAwesomeIcon icon={faSpinner} className="h-5 w-5 animate-spin" />
                  ) : "Entrar"}
                </Button>
              </form>
              {import.meta.env.DEV && (
                <p className="mt-4 border-t border-slate-100 pt-4 text-xs text-slate-400">
                  Demo: <span className="font-medium text-slate-500">{activeRole.email}</span>
                </p>
              )}
            </div>

            {/* Register link */}
            <p className="text-center text-sm text-slate-500">
              Não tem conta?{" "}
              <Link
                to={
                  selectedRole === "familia" ? "/registro/familia"
                  : selectedRole === "medico" ? "/registro/medico"
                  : "/registro/individual"
                }
                className="font-semibold text-slate-900 hover:underline"
              >
                Registar-se como {activeRole.title.toLowerCase()}
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
