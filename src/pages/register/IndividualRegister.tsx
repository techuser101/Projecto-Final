import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, CalendarDots, EnvelopeSimple, IdentificationCard, Phone, SpinnerGap, User } from "@phosphor-icons/react";
import { toast } from "sonner";

import AuthShell from "@/components/auth/AuthShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { clinicIdentity, clinicServiceReferences } from "@/content/clinic";
import { useAuth } from "@/contexts/AuthContext";
import { useLuxuryMotion } from "@/hooks/useLuxuryMotion";
import patientImg from "@/assets/patient-female.jpg";

const IndividualRegister = () => {
  const navigate = useNavigate();
  const { signUp } = useAuth();
  const formRef = useRef<HTMLDivElement>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [birthdate, setBirthdate] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  useLuxuryMotion(formRef, [isLoading]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!name || !email || !password) {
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
    const { error } = await signUp(email, password, {
      name,
      phone,
      birthdate,
      account_type: "paciente",
    });
    setIsLoading(false);

    if (error) {
      toast.error(error.message);
      return;
    }

    toast.success("Conta criada. Verifique o seu email.");
    navigate("/");
  };

  return (
    <AuthShell
      eyebrow="registo individual"
      title={`Criar conta na ${clinicIdentity.name}`}
      subtitle="Abra um acesso pessoal para consultas, triagem assistida, resultados e seguimento clínico no portal digital da clínica."
      heroTitle={
        <>
          Um acesso
          <br />
          pessoal para
          <br />
          o seu cuidado.
        </>
      }
      heroCopy="O registo individual foi pensado para pacientes que precisam de um percurso directo para consultas, exames, teleconsulta e continuidade de acompanhamento."
      imageSrc={patientImg}
      imageAlt="Paciente em atendimento na clínica"
      backLabel="Voltar ao login"
    >
      <div ref={formRef} className="space-y-6">
        <div className="surface-shell" data-animate data-hover-card>
          <div className="surface-core px-5 py-5">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-[1rem] bg-[hsl(var(--primary-soft))] text-[hsl(var(--primary-strong))]">
                <IdentificationCard className="h-5 w-5" weight="duotone" />
              </div>
              <div>
                <p className="text-sm font-semibold tracking-[-0.02em] text-foreground">Perfil pessoal</p>
                <p className="mt-1 text-sm leading-6 text-muted-foreground">
                  Este acesso reúne consultas, triagens, exames e histórico clínico associados ao seu utilizador.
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
              <Input value={name} onChange={(event) => setName(event.target.value)} placeholder="Nome completo" className="pl-11" />
            </div>
          </label>

          <label className="grid gap-2">
            <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[hsl(var(--primary-strong))]">Email</span>
            <div className="relative">
              <EnvelopeSimple className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" weight="bold" />
              <Input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder={clinicIdentity.supportEmail} className="pl-11" />
            </div>
          </label>

          <div className="grid gap-5 md:grid-cols-2">
            <label className="grid gap-2">
              <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[hsl(var(--primary-strong))]">Telefone</span>
              <div className="relative">
                <Phone className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" weight="bold" />
                <Input value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="+244 ..." className="pl-11" />
              </div>
            </label>

            <label className="grid gap-2">
              <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[hsl(var(--primary-strong))]">Data de nascimento</span>
              <div className="relative">
                <CalendarDots className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" weight="bold" />
                <Input type="date" value={birthdate} onChange={(event) => setBirthdate(event.target.value)} className="pl-11" />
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
            <span>{isLoading ? "A criar conta..." : "Criar conta individual"}</span>
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/18" data-button-island>
              {isLoading ? <SpinnerGap className="h-4 w-4 animate-spin" weight="bold" /> : <ArrowRight className="h-4 w-4" weight="bold" />}
            </span>
          </Button>
        </form>

        <p className="text-sm leading-6 text-muted-foreground" data-animate>
          Depois do registo, o portal fica pronto para consultas, teleconsulta e áreas de apoio como {clinicServiceReferences.slice(0, 3).join(", ")}.
        </p>
      </div>
    </AuthShell>
  );
};

export default IndividualRegister;
