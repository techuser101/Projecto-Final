import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Eye,
  EyeSlash,
  Heartbeat,
  ShieldCheck,
  SpinnerGap,
  Stethoscope,
  User,
  UsersThree,
} from "@phosphor-icons/react";
import { toast } from "sonner";

import AuthShell from "@/components/auth/AuthShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { clinicIdentity, clinicServiceReferences } from "@/content/clinic";
import { useAuth } from "@/contexts/AuthContext";
import { useLuxuryMotion } from "@/hooks/useLuxuryMotion";
import backgroundImage from "@/assets/estrutura-clinica.jpg";

type Role = "paciente" | "medico";

const roleContent = {
  paciente: {
    title: "Paciente",
    helper: "Consultas, triagem assistida, exames e seguimento clínico num só portal.",
    email: "demopaciente@gmail.com",
    password: "demopaciente",
  },
  medico: {
    title: "Médico",
    helper: "Agenda, triagens, teleconsulta e comunicação clínica com leitura operacional.",
    email: "demo.medico@gmail.com",
    password: "demo.medico",
  },
} as const;

const registerCards = [
  {
    title: "Conta individual",
    copy: "Acesso pessoal para consultas, triagem, histórico clínico e acompanhamento.",
    path: "/registro/individual",
    icon: User,
  },
  {
    title: "Conta familiar",
    copy: "Entrada central para gerir o seguimento clínico do agregado familiar.",
    path: "/registro/familia",
    icon: UsersThree,
  },
  {
    title: "Conta médica",
    copy: "Acesso profissional para agenda clínica, teleconsulta e continuidade assistencial.",
    path: "/registro/medico",
    icon: Stethoscope,
  },
] as const;

const Login = () => {
  const navigate = useNavigate();
  const { signIn, session, role: userRole, loading } = useAuth();
  const pageRef = useRef<HTMLDivElement>(null);
  const [selectedRole, setSelectedRole] = useState<Role>("paciente");
  const [email, setEmail] = useState(roleContent.paciente.email);
  const [password, setPassword] = useState(roleContent.paciente.password);
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  useLuxuryMotion(pageRef, [selectedRole, isLoading]);

  useEffect(() => {
    if (!loading && session) {
      navigate(`/${userRole}`, { replace: true });
    }
  }, [loading, navigate, session, userRole]);

  useEffect(() => {
    setEmail(roleContent[selectedRole].email);
    setPassword(roleContent[selectedRole].password);
  }, [selectedRole]);

  const activeRole = useMemo(() => roleContent[selectedRole], [selectedRole]);

  const handleLogin = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!email || !password) {
      toast.error("Preencha email e senha.");
      return;
    }

    setIsLoading(true);
    const { error } = await signIn(email, password);
    setIsLoading(false);

    if (error) {
      toast.error(error.message === "Invalid login credentials" ? "Email ou senha incorretos." : error.message);
      return;
    }

    toast.success("Sessão iniciada.");
  };

  return (
    <AuthShell
      eyebrow="acesso clínico"
      title={`Entrar na ${clinicIdentity.name}`}
      subtitle="Entre no portal clínico da unidade para acompanhar consultas, triagem assistida, exames e comunicação clínica sem sair do mesmo ambiente."
      heroTitle={
        <>
          Clínica Global
          <br />
          Diagnostic,
          <br />
          cuidado contínuo.
        </>
      }
      heroCopy="O acesso digital da clínica reúne triagem assistida, agenda, teleconsulta e seguimento com a mesma linguagem de cuidado, conforto e experiência da unidade em Luanda."
      imageSrc={backgroundImage}
      imageAlt="Instalações da Clínica Global Diagnostic"
    >
      <div ref={pageRef} className="space-y-6">
        <div className="surface-shell" data-animate data-hover-card>
          <div className="surface-core p-2">
            <div className="grid grid-cols-2 gap-2">
              {(["paciente", "medico"] as const).map((role) => {
                const isActive = selectedRole === role;
                const Icon = role === "paciente" ? User : Stethoscope;

                return (
                  <button
                    key={role}
                    type="button"
                    onClick={() => setSelectedRole(role)}
                    className={`rounded-[1.3rem] px-4 py-4 text-left transition-all duration-500 ease-luxe ${
                      isActive
                        ? "bg-[hsl(var(--primary-strong))] text-white shadow-[0_20px_36px_-28px_rgba(29,59,46,0.52)]"
                        : "bg-transparent text-muted-foreground hover:bg-[hsl(var(--panel))]"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`flex h-10 w-10 items-center justify-center rounded-[1rem] ${
                          isActive ? "bg-white/12" : "bg-[hsl(var(--primary-soft))]"
                        }`}
                      >
                        <Icon
                          className={`h-5 w-5 ${isActive ? "text-white" : "text-[hsl(var(--primary-strong))]"}`}
                          weight={isActive ? "duotone" : "regular"}
                        />
                      </div>
                      <div>
                        <p className={`text-sm font-semibold tracking-[-0.02em] ${isActive ? "text-white" : "text-foreground"}`}>
                          {roleContent[role].title}
                        </p>
                        <p className={`text-xs ${isActive ? "text-white/68" : "text-muted-foreground"}`}>
                          {role === "paciente" ? "Portal do paciente" : "Acesso médico"}
                        </p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="surface-shell" data-animate data-hover-card>
          <div className="surface-core px-5 py-5">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-[1rem] bg-[hsl(var(--primary-soft))] text-[hsl(var(--primary-strong))]">
                <ShieldCheck className="h-5 w-5" weight="duotone" />
              </div>
              <div>
                <p className="text-sm font-semibold tracking-[-0.02em] text-foreground">Ambiente seleccionado</p>
                <p className="mt-1 text-sm leading-6 text-muted-foreground">{activeRole.helper}</p>
                <p className="mt-3 text-xs uppercase tracking-[0.16em] text-[hsl(var(--primary-strong))]">
                  Acesso de demonstração: {activeRole.email}
                </p>
              </div>
            </div>
          </div>
        </div>

        <form onSubmit={handleLogin} className="space-y-5" data-animate>
          <div className="grid gap-4">
            <label className="grid gap-2">
              <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[hsl(var(--primary-strong))]">Email</span>
              <Input value={email} onChange={(event) => setEmail(event.target.value)} type="email" placeholder="geral@clinicaglobaldiagnostic.co.ao" />
            </label>

            <label className="grid gap-2">
              <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[hsl(var(--primary-strong))]">Senha</span>
              <div className="relative">
                <Input
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  type={showPassword ? "text" : "password"}
                  placeholder="Insira a sua senha"
                  className="pr-12"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((current) => !current)}
                  className="absolute right-2 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-[hsl(var(--panel))] hover:text-[hsl(var(--primary-strong))]"
                >
                  {showPassword ? <EyeSlash className="h-4 w-4" weight="bold" /> : <Eye className="h-4 w-4" weight="bold" />}
                </button>
              </div>
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
            <label className="inline-flex items-center gap-2 text-muted-foreground">
              <input type="checkbox" className="h-4 w-4 rounded border-[hsl(var(--border))] accent-[hsl(var(--primary))]" />
              Manter sessão activa
            </label>
            <button
              type="button"
              className="font-medium text-[hsl(var(--primary-strong))] transition-colors hover:text-[hsl(var(--primary))]"
            >
              Recuperar acesso
            </button>
          </div>

          <Button type="submit" className="w-full justify-between px-5" size="lg" data-hover-button disabled={isLoading || loading}>
            <span>{isLoading ? "A entrar..." : `Entrar na ${clinicIdentity.shortName}`}</span>
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/18" data-button-island>
              {isLoading ? <SpinnerGap className="h-4 w-4 animate-spin" weight="bold" /> : <ArrowRight className="h-4 w-4" weight="bold" />}
            </span>
          </Button>
        </form>

        <div className="soft-divider" data-animate />

        <div className="space-y-3" data-animate>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-[1rem] bg-[hsl(var(--primary-soft))] text-[hsl(var(--primary-strong))]">
              <Heartbeat className="h-5 w-5" weight="duotone" />
            </div>
            <div>
              <p className="text-sm font-semibold tracking-[-0.02em] text-foreground">Criar acesso</p>
              <p className="text-sm text-muted-foreground">Escolha o percurso de entrada que corresponde ao seu perfil.</p>
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-3">
            {registerCards.map((card) => (
              <button
                key={card.path}
                type="button"
                onClick={() => navigate(card.path)}
                className="surface-shell text-left"
                data-hover-card
              >
                <div className="surface-core h-full px-4 py-5">
                  <div className="flex h-11 w-11 items-center justify-center rounded-[1rem] bg-[hsl(var(--primary-soft))] text-[hsl(var(--primary-strong))]">
                    <card.icon className="h-5 w-5" weight="duotone" />
                  </div>
                  <p className="mt-4 text-base font-semibold tracking-[-0.03em] text-foreground">{card.title}</p>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">{card.copy}</p>
                </div>
              </button>
            ))}
          </div>
        </div>

        <p className="text-sm leading-6 text-muted-foreground" data-animate>
          Serviços e áreas de seguimento disponíveis no portal: {clinicServiceReferences.join(", ")}.
        </p>
      </div>
    </AuthShell>
  );
};

export default Login;
