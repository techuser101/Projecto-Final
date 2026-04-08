import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  CalendarDots,
  EnvelopeSimple,
  HouseLine,
  Phone,
  Plus,
  SpinnerGap,
  Trash,
  User,
  UsersThree,
} from "@phosphor-icons/react";
import { AnimatePresence, motion } from "framer-motion";
import { toast } from "sonner";

import AuthShell from "@/components/auth/AuthShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { clinicIdentity } from "@/content/clinic";
import { useAuth } from "@/contexts/AuthContext";
import { useLuxuryMotion } from "@/hooks/useLuxuryMotion";
import familyImg from "@/assets/family-illustration.png";

interface FamilyMember {
  id: number;
  name: string;
  relation: string;
  birthdate: string;
}

const FamilyRegister = () => {
  const navigate = useNavigate();
  const { signUp } = useAuth();
  const formRef = useRef<HTMLDivElement>(null);
  const [familyName, setFamilyName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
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

    if (password.length < 6) {
      toast.error("A senha precisa de pelo menos 6 caracteres.");
      return;
    }

    setIsLoading(true);
    const { error } = await signUp(email, password, {
      name: familyName,
      phone,
      family_members: members.filter((member) => member.name),
    });
    setIsLoading(false);

    if (error) {
      toast.error(error.message);
      return;
    }

    toast.success("Conta familiar criada. Verifique o seu email.");
    navigate("/");
  };

  return (
    <AuthShell
      eyebrow="registo familiar"
      title={`Criar conta familiar na ${clinicIdentity.shortName}`}
      subtitle="Centralize responsáveis e dependentes num só acesso para consultas, triagem assistida e seguimento do agregado familiar."
      heroTitle={
        <>
          Um acesso
          <br />
          central para
          <br />
          o agregado.
        </>
      }
      heroCopy="O registo familiar organiza responsáveis, dependentes e acompanhamento recorrente com a mesma linguagem clínica da unidade."
      imageSrc={familyImg}
      imageAlt="Ilustração de família para registo clínico"
      backLabel="Voltar ao login"
    >
      <div ref={formRef} className="space-y-6">
        <div className="surface-shell" data-animate data-hover-card>
          <div className="surface-core px-5 py-5">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-[1rem] bg-[hsl(var(--primary-soft))] text-[hsl(var(--primary-strong))]">
                <HouseLine className="h-5 w-5" weight="duotone" />
              </div>
              <div>
                <p className="text-sm font-semibold tracking-[-0.02em] text-foreground">Núcleo familiar</p>
                <p className="mt-1 text-sm leading-6 text-muted-foreground">
                  O responsável principal acompanha consultas, histórico e triagem dos membros adicionados neste mesmo acesso.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="grid gap-5" data-animate>
          <label className="grid gap-2">
            <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[hsl(var(--primary-strong))]">Nome do agregado</span>
            <div className="relative">
              <UsersThree className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" weight="bold" />
              <Input value={familyName} onChange={(event) => setFamilyName(event.target.value)} placeholder="Ex.: Família Costa" className="pl-11" />
            </div>
          </label>

          <div className="grid gap-5 md:grid-cols-2">
            <label className="grid gap-2">
              <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[hsl(var(--primary-strong))]">Email principal</span>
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

          <label className="grid gap-2">
            <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[hsl(var(--primary-strong))]">Senha principal</span>
            <Input type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Defina a senha do responsável" />
          </label>
        </div>

        <div className="space-y-4" data-animate>
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold tracking-[-0.02em] text-foreground">Membros do agregado</p>
              <p className="text-sm text-muted-foreground">Adicione dependentes ou familiares que partilham o mesmo acompanhamento.</p>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={addMember} data-hover-button>
              <span>Adicionar</span>
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[hsl(var(--primary-soft))] text-[hsl(var(--primary-strong))]" data-button-island>
                <Plus className="h-4 w-4" weight="bold" />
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
                  className="surface-shell"
                  data-hover-card
                >
                  <div className="surface-core h-full px-4 py-4">
                    <div className="mb-4 flex items-center justify-between">
                      <div className="inline-flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-[1rem] bg-[hsl(var(--primary-soft))] text-[hsl(var(--primary-strong))]">
                          <User className="h-4 w-4" weight="bold" />
                        </div>
                        <div>
                          <p className="text-sm font-semibold tracking-[-0.02em] text-foreground">Membro {index + 1}</p>
                          <p className="text-xs text-muted-foreground">Perfil adicional</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeMember(member.id)}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[hsl(var(--panel))] text-muted-foreground transition-colors hover:bg-[hsl(var(--destructive)/0.1)] hover:text-[hsl(var(--destructive))]"
                      >
                        <Trash className="h-4 w-4" weight="bold" />
                      </button>
                    </div>

                    <div className="grid gap-3">
                      <Input
                        value={member.name}
                        onChange={(event) => updateMember(member.id, "name", event.target.value)}
                        placeholder="Nome completo"
                      />
                      <Input
                        value={member.relation}
                        onChange={(event) => updateMember(member.id, "relation", event.target.value)}
                        placeholder="Parentesco"
                      />
                      <div className="relative">
                        <CalendarDots className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" weight="bold" />
                        <Input
                          type="date"
                          value={member.birthdate}
                          onChange={(event) => updateMember(member.id, "birthdate", event.target.value)}
                          className="pl-11"
                        />
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </div>

        <Button type="button" size="lg" className="w-full justify-between px-5" data-hover-button disabled={isLoading} onClick={handleSubmit}>
          <span>{isLoading ? "A criar conta..." : "Criar conta familiar"}</span>
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/18" data-button-island>
            {isLoading ? <SpinnerGap className="h-4 w-4 animate-spin" weight="bold" /> : <ArrowRight className="h-4 w-4" weight="bold" />}
          </span>
        </Button>
      </div>
    </AuthShell>
  );
};

export default FamilyRegister;
