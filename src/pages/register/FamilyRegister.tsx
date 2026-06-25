import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faArrowRight,
  faPlus,
  faSpinner,
  faTrash,
  faUser,
} from "@fortawesome/free-solid-svg-icons";
import { AnimatePresence, motion } from "framer-motion";
import { toast } from "sonner";

import GlowingCard from "@/components/GlowingCard";
import { Button } from "@/components/ui/button";
import { SignInPage } from "@/components/ui/sign-in";
import { clinicIdentity } from "@/content/clinic";
import { useAuth } from "@/contexts/AuthContext";
import { useLuxuryMotion } from "@/hooks/useLuxuryMotion";
import { supabase } from "@/integrations/supabase/client";
import familyImg from "@/assets/family-illustration.png";

interface FamilyMember {
  id: number;
  name: string;
  relation: string;
  birthdate: string;
}

const inputGlass = "rounded-2xl border border-border bg-white/5 backdrop-blur-sm transition-colors focus-within:border-white/50 focus-within:bg-white/10 flex items-center";
const inputField = "w-full bg-transparent text-sm py-4 pr-4 focus:outline-none text-foreground placeholder:text-muted-foreground/60";

const FamilyRegister = () => {
  const navigate = useNavigate();
  const { signUp } = useAuth();
  const formRef = useRef<HTMLDivElement>(null);
  const [familyName, setFamilyName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [members, setMembers] = useState<FamilyMember[]>([{ id: 1, name: "", relation: "", birthdate: "" }]);

  useLuxuryMotion(formRef, [members.length, isLoading]);

  const addMember = () => {
    setMembers((current) => [...current, { id: Date.now(), name: "", relation: "", birthdate: "" }]);
  };

  const removeMember = (id: number) => {
    setMembers((current) => (current.length > 1 ? current.filter((member) => member.id !== id) : current));
  };

  const updateMember = (id: number, field: keyof FamilyMember, value: string) => {
    setMembers((current) => current.map((member) => (member.id === id ? { ...member, [field]: value } : member)));
  };

  const handleSubmit = async () => {
    if (!familyName || !email || !password) {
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
    const { error, data } = await signUp(email, password, {
      name: familyName,
      phone,
      family_members: members.filter((member) => member.name),
    });
    setIsLoading(false);

    if (error) {
      toast.error(error.message);
      return;
    }

    const session = data?.session || (await supabase.auth.getSession()).data?.session;
    if (session?.user) {
      await supabase.from("profiles").upsert({
        id: session.user.id,
        name: familyName,
        email,
        phone: phone || null,
      }, { onConflict: "id" });

      await supabase.from("user_roles").delete().eq("user_id", session.user.id);
      const { error: roleError } = await supabase
        .from("user_roles")
        .insert({ user_id: session.user.id, role: "familia" });

      if (roleError) {
        toast.error("Conta criada, mas não foi possível definir o perfil familiar.");
      }

      const validMembers = members.filter((member) => member.name.trim());
      if (validMembers.length > 0) {
        const { error: depsError } = await supabase.from("dependents").insert(
          validMembers.map((member) => ({
            owner_id: session.user.id,
            name: member.name.trim(),
            relation: member.relation.trim() || "Familiar",
            birthdate: member.birthdate || "2000-01-01",
          })),
        );
        if (depsError) {
          toast.error("Conta criada, mas houve erro ao guardar dependentes. Adicione-os manualmente.");
        }
      }
    }

    toast.success("Conta familiar criada. Verifique o seu email.");
    navigate("/login");
  };

  return (
    <SignInPage
      title={
        <>
          <span className="text-xs font-semibold uppercase tracking-[0.18em] text-white/60">registo familiar</span>
          <span className="block mt-2 text-3xl md:text-4xl font-semibold leading-tight">
            Criar conta familiar na {clinicIdentity.shortName}
          </span>
        </>
      }
      description="Centralize responsáveis e dependentes num só acesso para consultas, triagem assistida e seguimento do agregado familiar."
      heroImageSrc={familyImg}
    >
      <div ref={formRef} className="flex flex-col gap-5">

        <GlowingCard as="section" className="p-5">
          <div className="grid gap-5" data-animate>
            <div className="animate-element animate-delay-300">
              <label className="text-sm font-medium text-muted-foreground mb-1.5 block">Nome do agregado</label>
              <div className={inputGlass}>
                <input value={familyName} onChange={(e) => setFamilyName(e.target.value)} placeholder="Ex.: Família Costa" className={inputField + " pl-4"} />
              </div>
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              <div className="animate-element animate-delay-400">
                <label className="text-sm font-medium text-muted-foreground mb-1.5 block">Email principal</label>
                <div className={inputGlass}>
                  <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="responsavel@exemplo.co.ao" className={inputField + " pl-4"} />
                </div>
              </div>

              <div className="animate-element animate-delay-400">
                <label className="text-sm font-medium text-muted-foreground mb-1.5 block">Telefone</label>
                <div className={inputGlass}>
                  <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+244 ..." className={inputField + " pl-4"} />
                </div>
              </div>
            </div>

            <div className="animate-element animate-delay-500">
              <label className="text-sm font-medium text-muted-foreground mb-1.5 block">Senha principal</label>
              <div className={inputGlass}>
                <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Defina a senha do responsável" className={inputField + " pl-4"} />
              </div>
            </div>

            <div className="animate-element animate-delay-500">
              <label className="text-sm font-medium text-muted-foreground mb-1.5 block">Confirmar senha</label>
              <div className={inputGlass}>
                <input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Repita a senha" className={inputField + " pl-4"} />
              </div>
            </div>
          </div>

          <div className="mt-5 space-y-4" data-animate>
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-foreground">Membros do agregado</p>
                <p className="text-sm text-muted-foreground">Adicione dependentes ou familiares que partilham o mesmo acompanhamento.</p>
              </div>
              <Button type="button" variant="outline" size="sm" onClick={addMember} data-hover-button>
                <span>Adicionar</span>
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-slate-200 text-slate-600" data-button-island>
                  <FontAwesomeIcon icon={faPlus} className="h-5 w-5" />
                </span>
              </Button>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              <AnimatePresence initial={false}>
                {members.map((member, index) => (
                  <motion.div
                    key={member.id}
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -12 }}
                    className="rounded-2xl border border-slate-200 bg-slate-50"
                  >
                    <div className="h-full px-4 py-4">
                      <div className="mb-4 flex items-center justify-between">
                        <div className="inline-flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-200 text-slate-600">
                            <FontAwesomeIcon icon={faUser} className="h-5 w-5" />
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-foreground">Membro {index + 1}</p>
                            <p className="text-xs text-muted-foreground">Perfil adicional</p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeMember(member.id)}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-slate-200/60 text-slate-400 transition-colors hover:bg-red-100 hover:text-red-500"
                        >
                          <FontAwesomeIcon icon={faTrash} className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="grid gap-3">
                        <div className={inputGlass}>
                          <input value={member.name} onChange={(e) => updateMember(member.id, "name", e.target.value)} placeholder="Nome completo" className={inputField + " pl-4"} />
                        </div>
                        <div className={inputGlass}>
                          <input value={member.relation} onChange={(e) => updateMember(member.id, "relation", e.target.value)} placeholder="Parentesco" className={inputField + " pl-4"} />
                        </div>
                        <div className={inputGlass}>
                          <input type="date" value={member.birthdate} onChange={(e) => updateMember(member.id, "birthdate", e.target.value)} className={inputField + " pl-4"} />
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </div>

          <Button type="button" size="lg" className="mt-5 w-full justify-between px-5 animate-element animate-delay-700 !bg-black hover:!bg-neutral-800" data-hover-button disabled={isLoading} onClick={handleSubmit}>
            <span>{isLoading ? "A criar conta..." : "Criar conta familiar"}</span>
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/18" data-button-island>
              {isLoading ? <FontAwesomeIcon icon={faSpinner} className="h-4 w-4 animate-spin" /> : <FontAwesomeIcon icon={faArrowRight} className="h-4 w-4" />}
            </span>
          </Button>
        </GlowingCard>

        <p className="text-center text-sm text-white/60 animate-element animate-delay-900">
          Já tem conta?{" "}
          <Link to="/login" className="text-white/70 hover:text-white hover:underline transition-colors">Iniciar sessão</Link>
        </p>
      </div>
    </SignInPage>
  );
};

export default FamilyRegister;
