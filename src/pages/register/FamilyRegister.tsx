import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Users, Mail, Lock, User, Phone, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { motion, AnimatePresence } from "framer-motion";
import familyImg from "@/assets/family-illustration.png";
import appLogo from "@/assets/app-logo.png";

interface FamilyMember {
  id: number;
  name: string;
  relation: string;
  birthdate: string;
}

const FamilyRegister = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [familyName, setFamilyName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [members, setMembers] = useState<FamilyMember[]>([
    { id: 1, name: "", relation: "Pai/Mãe", birthdate: "" },
  ]);

  const addMember = () => {
    setMembers([...members, { id: Date.now(), name: "", relation: "", birthdate: "" }]);
  };

  const removeMember = (id: number) => {
    if (members.length > 1) setMembers(members.filter((m) => m.id !== id));
  };

  const updateMember = (id: number, field: keyof FamilyMember, value: string) => {
    setMembers(members.map((m) => (m.id === id ? { ...m, [field]: value } : m)));
  };

  return (
    <div className="min-h-screen bg-background flex flex-col max-w-lg mx-auto">
      {/* Header */}
      <div className="sticky top-0 z-30 bg-card/95 backdrop-blur-lg border-b border-border px-4 py-3 flex items-center gap-3">
        <button onClick={() => (step > 1 ? setStep(step - 1) : navigate("/"))} className="p-1.5">
          <ArrowLeft className="w-5 h-5 text-foreground" />
        </button>
        <div className="flex-1">
          <h1 className="text-base font-bold text-foreground">Conta Familiar</h1>
          <p className="text-xs text-muted-foreground">Passo {step} de 2</p>
        </div>
        <img src={appLogo} alt="Logo" className="w-8 h-8" />
      </div>

      {/* Progress bar */}
      <div className="h-1 bg-secondary">
        <motion.div
          className="h-full gradient-primary"
          initial={{ width: "0%" }}
          animate={{ width: step === 1 ? "50%" : "100%" }}
          transition={{ duration: 0.4, ease: "easeOut" }}
        />
      </div>

      <div className="flex-1 px-5 py-6">
        <AnimatePresence mode="wait">
          {step === 1 ? (
            <motion.div
              key="step1"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.3 }}
              className="space-y-5"
            >
              <div className="text-center mb-6">
                <img src={familyImg} alt="Família" className="w-40 h-40 mx-auto mb-4" />
                <h2 className="text-2xl font-bold text-foreground">Cadastro Familiar</h2>
                <p className="text-sm text-muted-foreground mt-1">
                  Gerencie a saúde de toda a família num só lugar
                </p>
              </div>

              <div className="space-y-3">
                <div className="relative">
                  <Users className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    placeholder="Nome da família (ex: Família Santos)"
                    value={familyName}
                    onChange={(e) => setFamilyName(e.target.value)}
                    className="pl-10 h-12 rounded-xl bg-card border-border"
                  />
                </div>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    type="email"
                    placeholder="Email principal"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="pl-10 h-12 rounded-xl bg-card border-border"
                  />
                </div>
                <div className="relative">
                  <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    type="tel"
                    placeholder="Telefone (ex: +244 9XX XXX XXX)"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="pl-10 h-12 rounded-xl bg-card border-border"
                  />
                </div>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    type="password"
                    placeholder="Criar senha"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pl-10 h-12 rounded-xl bg-card border-border"
                  />
                </div>
              </div>

              <Button
                onClick={() => setStep(2)}
                className="w-full h-12 rounded-xl gradient-primary text-primary-foreground font-semibold shadow-button"
              >
                Próximo
              </Button>
            </motion.div>
          ) : (
            <motion.div
              key="step2"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.3 }}
              className="space-y-5"
            >
              <div>
                <h2 className="text-xl font-bold text-foreground">Membros da Família</h2>
                <p className="text-sm text-muted-foreground mt-1">
                  Adicione os membros que vão usar o Global Diagnostic
                </p>
              </div>

              <div className="space-y-4">
                {members.map((member, i) => (
                  <motion.div
                    key={member.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.1 }}
                    className="bg-card rounded-2xl p-4 border border-border shadow-card space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-foreground">Membro {i + 1}</span>
                      {members.length > 1 && (
                        <button onClick={() => removeMember(member.id)} className="p-1 text-destructive">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                    <Input
                      placeholder="Nome completo"
                      value={member.name}
                      onChange={(e) => updateMember(member.id, "name", e.target.value)}
                      className="h-11 rounded-xl bg-secondary border-0"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <Input
                        placeholder="Parentesco"
                        value={member.relation}
                        onChange={(e) => updateMember(member.id, "relation", e.target.value)}
                        className="h-11 rounded-xl bg-secondary border-0"
                      />
                      <Input
                        type="date"
                        placeholder="Nascimento"
                        value={member.birthdate}
                        onChange={(e) => updateMember(member.id, "birthdate", e.target.value)}
                        className="h-11 rounded-xl bg-secondary border-0"
                      />
                    </div>
                  </motion.div>
                ))}
              </div>

              <button
                onClick={addMember}
                className="w-full flex items-center justify-center gap-2 py-3 border-2 border-dashed border-border rounded-xl text-sm font-semibold text-muted-foreground hover:border-primary hover:text-primary transition-colors"
              >
                <Plus className="w-4 h-4" />
                Adicionar membro
              </button>

              <Button
                onClick={() => navigate("/paciente")}
                className="w-full h-12 rounded-xl gradient-primary text-primary-foreground font-semibold shadow-button"
              >
                Criar Conta Familiar
              </Button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default FamilyRegister;
