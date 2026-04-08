import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Buildings,
  CalendarDots,
  EnvelopeSimple,
  IdentificationCard,
  Phone,
  SpinnerGap,
  Stethoscope,
  User,
} from "@phosphor-icons/react";
import { toast } from "sonner";

import AuthShell from "@/components/auth/AuthShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { clinicIdentity, clinicSpecialties } from "@/content/clinic";
import { useAuth } from "@/contexts/AuthContext";
import { useLuxuryMotion } from "@/hooks/useLuxuryMotion";
import { supabase } from "@/integrations/supabase/client";
import doctorImg from "@/assets/doctor-male.jpg";

const DoctorRegister = () => {
  const navigate = useNavigate();
  const { signUp } = useAuth();
  const formRef = useRef<HTMLDivElement>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [birthdate, setBirthdate] = useState("");
  const [specialty, setSpecialty] = useState("");
  const [crm, setCrm] = useState("");
  const [hospital, setHospital] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  useLuxuryMotion(formRef, [isLoading]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!name || !email || !password || !specialty) {
      toast.error("Preencha os campos obrigatórios.");
      return;
    }

    if (password !== confirmPassword) {
      toast.error("As senhas não coincidem.");
      return;
    }

    if (password.length < 6) {
      toast.error("A senha precisa de pelo menos 6 caracteres.");
      return;
    }

    setIsLoading(true);
    const metadata = {
      name,
      phone,
      birthdate,
      account_type: "medico",
      specialty,
      crm,
      hospital,
    };

    const { error } = await signUp(email, password, metadata);
    setIsLoading(false);

    if (error) {
      toast.error(error.message);
      return;
    }

    setTimeout(async () => {
      const { data: authData } = await supabase.auth.getSession();
      if (authData.session?.user) {
        await supabase.from("user_roles").update({ role: "medico" as never }).eq("user_id", authData.session.user.id);
      }
    }, 1000);

    toast.success("Conta médica criada. Verifique o seu email.");
    navigate("/");
  };

  return (
    <AuthShell
      eyebrow="registo médico"
      title={`Criar conta profissional na ${clinicIdentity.shortName}`}
      subtitle="Configure o perfil médico com os dados essenciais para agenda, triagem, teleconsulta e continuidade assistencial."
      heroTitle={
        <>
          Entrada clínica
          <br />
          para o corpo
          <br />
          médico.
        </>
      }
      heroCopy="O acesso profissional da clínica combina agenda, triagem assistida, mensagens e teleconsulta dentro de uma linguagem operacional clara e consistente."
      imageSrc={doctorImg}
      imageAlt="Médico da Clínica Global Diagnostic"
      backLabel="Voltar ao login"
    >
      <div ref={formRef} className="space-y-6">
        <div className="surface-shell" data-animate data-hover-card>
          <div className="surface-core px-5 py-5">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-[1rem] bg-[hsl(var(--primary-soft))] text-[hsl(var(--primary-strong))]">
                <Stethoscope className="h-5 w-5" weight="duotone" />
              </div>
              <div>
                <p className="text-sm font-semibold tracking-[-0.02em] text-foreground">Perfil profissional</p>
                <p className="mt-1 text-sm leading-6 text-muted-foreground">
                  O registo reúne especialidade, identificação profissional e instituição de referência para organização clínica interna.
                </p>
              </div>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="grid gap-5" data-animate>
          <label className="grid gap-2">
            <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[hsl(var(--primary-strong))]">Nome completo</span>
            <div className="relative">
              <User className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" weight="bold" />
              <Input value={name} onChange={(event) => setName(event.target.value)} placeholder="Nome clínico" className="pl-11" />
            </div>
          </label>

          <div className="grid gap-5 md:grid-cols-2">
            <label className="grid gap-2">
              <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[hsl(var(--primary-strong))]">Email profissional</span>
              <div className="relative">
                <EnvelopeSimple className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" weight="bold" />
                <Input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder={clinicIdentity.supportEmail} className="pl-11" />
              </div>
            </label>

            <label className="grid gap-2">
              <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[hsl(var(--primary-strong))]">Telefone</span>
              <div className="relative">
                <Phone className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" weight="bold" />
                <Input value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="+244 ..." className="pl-11" />
              </div>
            </label>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <label className="grid gap-2">
              <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[hsl(var(--primary-strong))]">Data de nascimento</span>
              <div className="relative">
                <CalendarDots className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" weight="bold" />
                <Input type="date" value={birthdate} onChange={(event) => setBirthdate(event.target.value)} className="pl-11" />
              </div>
            </label>

            <label className="grid gap-2">
              <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[hsl(var(--primary-strong))]">Especialidade</span>
              <div className="relative">
                <Stethoscope className="absolute left-4 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-muted-foreground" weight="bold" />
                <select
                  value={specialty}
                  onChange={(event) => setSpecialty(event.target.value)}
                  className="flex h-12 w-full appearance-none rounded-[1.25rem] border border-[hsl(var(--border)/0.9)] bg-white/96 px-4 py-3 pl-11 text-sm text-[hsl(var(--foreground))] shadow-[inset_0_1px_0_rgba(255,255,255,0.88)] transition-all duration-700 ease-luxe focus:border-[hsl(var(--primary)/0.45)] focus:outline-none focus:ring-4 focus:ring-[hsl(var(--primary)/0.08)]"
                >
                  <option value="">Selecionar especialidade</option>
                  {clinicSpecialties.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>
            </label>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <label className="grid gap-2">
              <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[hsl(var(--primary-strong))]">CRM / ordem</span>
              <div className="relative">
                <IdentificationCard className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" weight="bold" />
                <Input value={crm} onChange={(event) => setCrm(event.target.value)} placeholder="Identificação profissional" className="pl-11" />
              </div>
            </label>

            <label className="grid gap-2">
              <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[hsl(var(--primary-strong))]">Instituição de referência</span>
              <div className="relative">
                <Buildings className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" weight="bold" />
                <Input value={hospital} onChange={(event) => setHospital(event.target.value)} placeholder={clinicIdentity.name} className="pl-11" />
              </div>
            </label>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <label className="grid gap-2">
              <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[hsl(var(--primary-strong))]">Senha</span>
              <Input type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Mínimo de 6 caracteres" />
            </label>

            <label className="grid gap-2">
              <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[hsl(var(--primary-strong))]">Confirmar senha</span>
              <Input type="password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} placeholder="Repita a senha" />
            </label>
          </div>

          <Button type="submit" size="lg" className="w-full justify-between px-5" data-hover-button disabled={isLoading}>
            <span>{isLoading ? "A criar conta..." : "Criar conta médica"}</span>
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/18" data-button-island>
              {isLoading ? <SpinnerGap className="h-4 w-4 animate-spin" weight="bold" /> : <ArrowRight className="h-4 w-4" weight="bold" />}
            </span>
          </Button>
        </form>
      </div>
    </AuthShell>
  );
};

export default DoctorRegister;
