import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faArrowRight,
  faSpinner,
} from "@fortawesome/free-solid-svg-icons";
import { toast } from "sonner";

import GlowingCard from "@/components/GlowingCard";
import { Button } from "@/components/ui/button";
import { SignInPage } from "@/components/ui/sign-in";
import { clinicIdentity, clinicSpecialties } from "@/content/clinic";
import { useAuth } from "@/contexts/AuthContext";
import { useLuxuryMotion } from "@/hooks/useLuxuryMotion";
import { supabase } from "@/integrations/supabase/client";
import doctorImg from "@/assets/doctor-male.jpg";

const inputGlass = "rounded-2xl border border-border bg-white/5 backdrop-blur-sm transition-colors focus-within:border-white/50 focus-within:bg-white/10 flex items-center";
const inputField = "w-full bg-transparent text-sm py-4 pr-4 focus:outline-none text-foreground placeholder:text-muted-foreground/60";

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

    const { error, data } = await signUp(email, password, metadata);
    setIsLoading(false);

    if (error) {
      toast.error(error.message);
      return;
    }

    const session = data?.session || (await supabase.auth.getSession()).data?.session;
    if (session?.user) {
      const userId = session.user.id;
      await Promise.all([
        supabase.from("profiles").upsert({
          id: userId,
          name,
          email,
          phone: phone || null,
          birthdate: birthdate || null,
          specialty: specialty || null,
        }, { onConflict: "id" }),
        supabase.from("user_roles").delete().eq("user_id", userId),
        supabase.from("user_roles").insert({
          user_id: userId,
          role: "medico",
        }),
      ]);
    }

    toast.success("Conta médica criada. Verifique o seu email.");
    navigate("/login");
  };

  return (
    <SignInPage
      title={
        <>
          <span className="text-xs font-semibold uppercase tracking-[0.18em] text-white/60">registo médico</span>
          <span className="block mt-2 text-3xl md:text-4xl font-semibold leading-tight">
            Criar conta profissional na {clinicIdentity.shortName}
          </span>
        </>
      }
      description="Configure o perfil médico com os dados essenciais para agenda, triagem, teleconsulta e continuidade assistencial."
      heroImageSrc={doctorImg}
    >
      <div ref={formRef} className="flex flex-col gap-5">

        <GlowingCard as="section" className="p-5">
          <form onSubmit={handleSubmit} className="grid gap-5" data-animate>
            <div className="animate-element animate-delay-300">
              <label className="text-sm font-medium text-muted-foreground mb-1.5 block">Nome completo</label>
              <div className={inputGlass}>
                <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nome clínico" className={inputField + " pl-4"} />
              </div>
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              <div className="animate-element animate-delay-400">
                <label className="text-sm font-medium text-muted-foreground mb-1.5 block">Email profissional</label>
                <div className={inputGlass}>
                  <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="profissional@exemplo.co.ao" className={inputField + " pl-4"} />
                </div>
              </div>

              <div className="animate-element animate-delay-400">
                <label className="text-sm font-medium text-muted-foreground mb-1.5 block">Telefone</label>
                <div className={inputGlass}>
                  <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+244 ..." className={inputField + " pl-4"} />
                </div>
              </div>
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              <div className="animate-element animate-delay-500">
                <label className="text-sm font-medium text-muted-foreground mb-1.5 block">Data de nascimento</label>
                <div className={inputGlass}>
                  <input type="date" value={birthdate} onChange={(e) => setBirthdate(e.target.value)} className={inputField + " pl-4"} />
                </div>
              </div>

              <div className="animate-element animate-delay-500">
                <label className="text-sm font-medium text-muted-foreground mb-1.5 block">Especialidade</label>
                <div className="rounded-2xl border border-border bg-white/5 backdrop-blur-sm transition-colors focus-within:border-white/50 focus-within:bg-white/10 flex items-center">
                  <select
                    value={specialty}
                    onChange={(e) => setSpecialty(e.target.value)}
                    className="w-full bg-transparent text-sm py-4 pr-4 pl-4 focus:outline-none text-foreground"
                  >
                    <option value="">Selecionar especialidade</option>
                    {clinicSpecialties.map((item) => (
                      <option key={item.name} value={item.name}>{item.name}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              <div className="animate-element animate-delay-600">
                <label className="text-sm font-medium text-muted-foreground mb-1.5 block">CRM / ordem</label>
                <div className={inputGlass}>
                  <input value={crm} onChange={(e) => setCrm(e.target.value)} placeholder="Identificação profissional" className={inputField + " pl-4"} />
                </div>
              </div>

              <div className="animate-element animate-delay-600">
                <label className="text-sm font-medium text-muted-foreground mb-1.5 block">Instituição de referência</label>
                <div className={inputGlass}>
                  <input value={hospital} onChange={(e) => setHospital(e.target.value)} placeholder={clinicIdentity.name} className={inputField + " pl-4"} />
                </div>
              </div>
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              <div className="animate-element animate-delay-700">
                <label className="text-sm font-medium text-muted-foreground mb-1.5 block">Senha</label>
                <div className={inputGlass}>
                  <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Mínimo de 6 caracteres" className={inputField + " pl-4"} />
                </div>
              </div>

              <div className="animate-element animate-delay-700">
                <label className="text-sm font-medium text-muted-foreground mb-1.5 block">Confirmar senha</label>
                <div className={inputGlass}>
                  <input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Repita a senha" className={inputField + " pl-4"} />
                </div>
              </div>
            </div>

            <Button type="submit" size="lg" className="w-full justify-between px-5 animate-element animate-delay-800 !bg-black hover:!bg-neutral-800" data-hover-button disabled={isLoading}>
              <span>{isLoading ? "A criar conta..." : "Criar conta médica"}</span>
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/18" data-button-island>
                {isLoading ? <FontAwesomeIcon icon={faSpinner} className="h-4 w-4 animate-spin" /> : <FontAwesomeIcon icon={faArrowRight} className="h-4 w-4" />}
              </span>
            </Button>
          </form>
        </GlowingCard>

        <p className="text-center text-sm text-white/60 animate-element animate-delay-900">
          Já tem conta?{" "}
          <Link to="/login" className="text-white/70 hover:text-white hover:underline transition-colors">Iniciar sessão</Link>
        </p>
      </div>
    </SignInPage>
  );
};

export default DoctorRegister;
