import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Mail, Lock, User, Phone, Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { motion } from "framer-motion";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import patientImg from "@/assets/patient-female.jpg";
import appLogo from "@/assets/app-logo.png";

const IndividualRegister = () => {
  const navigate = useNavigate();
  const { signUp } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [birthdate, setBirthdate] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !email || !password) {
      toast.error("Preencha os campos obrigatórios");
      return;
    }
    if (password !== confirmPassword) {
      toast.error("As senhas não coincidem");
      return;
    }
    if (password.length < 6) {
      toast.error("A senha deve ter pelo menos 6 caracteres");
      return;
    }

    setIsLoading(true);
    const { error } = await signUp(email, password, {
      name, phone, birthdate, account_type: "paciente",
    });

    if (error) {
      toast.error(error.message);
      setIsLoading(false);
      return;
    }

    setIsLoading(false);
    toast.success("Conta criada! Verifique seu email para confirmar.");
    navigate("/");
  };

  return (
    <div className="min-h-screen bg-background flex flex-col max-w-lg mx-auto">
      <div className="sticky top-0 z-30 bg-card/95 backdrop-blur-lg border-b border-border px-4 py-3 flex items-center gap-3">
        <button onClick={() => navigate("/")} className="p-1.5">
          <ArrowLeft className="w-5 h-5 text-foreground" />
        </button>
        <div className="flex-1">
          <h1 className="text-base font-bold text-foreground">Criar Conta</h1>
          <p className="text-xs text-muted-foreground">Conta individual de paciente</p>
        </div>
        <img src={appLogo} alt="Logo" className="w-8 h-8" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="flex-1 px-5 py-6"
      >
        {/* Patient header */}
        <div className="flex items-center gap-4 mb-6 bg-card rounded-2xl p-4 border border-border shadow-card">
          <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-primary/20">
            <img src={patientImg} alt="Paciente" className="w-full h-full object-cover" />
          </div>
          <div>
            <p className="text-lg font-bold text-foreground">Conta Paciente</p>
            <p className="text-sm text-muted-foreground">Agende consultas e cuide da sua saúde</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="relative">
            <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input placeholder="Nome completo *" value={name} onChange={(e) => setName(e.target.value)} className="pl-10 h-12 rounded-xl bg-card border-border" disabled={isLoading} />
          </div>
          <div className="relative">
            <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input type="email" placeholder="Email *" value={email} onChange={(e) => setEmail(e.target.value)} className="pl-10 h-12 rounded-xl bg-card border-border" disabled={isLoading} />
          </div>
          <div className="relative">
            <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input type="tel" placeholder="Telefone" value={phone} onChange={(e) => setPhone(e.target.value)} className="pl-10 h-12 rounded-xl bg-card border-border" disabled={isLoading} />
          </div>
          <div className="relative">
            <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input type="date" placeholder="Data de nascimento" value={birthdate} onChange={(e) => setBirthdate(e.target.value)} className="pl-10 h-12 rounded-xl bg-card border-border" disabled={isLoading} />
          </div>

          <div className="relative">
            <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input type="password" placeholder="Criar senha *" value={password} onChange={(e) => setPassword(e.target.value)} className="pl-10 h-12 rounded-xl bg-card border-border" disabled={isLoading} />
          </div>
          <div className="relative">
            <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input type="password" placeholder="Confirmar senha *" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="pl-10 h-12 rounded-xl bg-card border-border" disabled={isLoading} />
          </div>

          <div className="pt-2">
            <Button type="submit" disabled={isLoading} className="w-full h-12 rounded-xl gradient-primary text-primary-foreground font-semibold shadow-button">
              {isLoading ? <div className="w-5 h-5 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" /> : "Criar Conta"}
            </Button>
          </div>
        </form>

        <p className="text-center text-sm text-muted-foreground mt-6">
          É médico?{" "}
          <button onClick={() => navigate("/registro/medico")} className="text-primary font-semibold">Criar conta médica</button>
        </p>
        <p className="text-center text-sm text-muted-foreground mt-2">
          Já tem conta?{" "}
          <button onClick={() => navigate("/")} className="text-primary font-semibold">Fazer Login</button>
        </p>
      </motion.div>
    </div>
  );
};

export default IndividualRegister;
