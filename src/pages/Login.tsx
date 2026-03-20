import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Eye, EyeOff, Mail, Lock, Users, User, Stethoscope } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { motion } from "framer-motion";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import appLogo from "@/assets/app-logo.png";
import heroImage from "@/assets/hero-doctor.jpg";

const Login = () => {
  const navigate = useNavigate();
  const { signIn, session, role: userRole, loading } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!loading && session) {
      navigate(`/${userRole}`, { replace: true });
    }
  }, [session, userRole, loading, navigate]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      toast.error("Preencha todos os campos");
      return;
    }
    setIsLoading(true);
    const { error } = await signIn(email, password);
    setIsLoading(false);

    if (error) {
      toast.error(error.message === "Invalid login credentials" ? "Email ou senha incorretos" : error.message);
    } else {
      toast.success("Login realizado com sucesso!");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      {/* Left side - real photo */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden">
        <img src={heroImage} alt="Global Diagnostic" className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-background/80 via-background/30 to-transparent" />
        <div className="absolute bottom-12 left-12 right-12">
          <h2 className="text-3xl font-bold text-white mb-3">Global Diagnostic</h2>
          <p className="text-white/80 text-lg">A saúde da sua família é a nossa prioridade</p>
        </div>
      </div>

      {/* Right side - login form */}
      <div className="flex-1 flex items-center justify-center p-6 lg:p-12">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="w-full max-w-md"
        >
          <div className="flex items-center gap-3 mb-8">
            <img src={appLogo} alt="Logo" className="w-12 h-12" />
            <div>
              <h1 className="text-xl font-bold text-foreground">Global Diagnostic</h1>
              <p className="text-xs text-muted-foreground">Cuidar é a nossa missão</p>
            </div>
          </div>

          {/* Mobile hero */}
          <div className="lg:hidden mb-6 rounded-2xl overflow-hidden aspect-video">
            <img src={heroImage} alt="Global Diagnostic" className="w-full h-full object-cover" />
          </div>

          <h2 className="text-3xl font-bold text-foreground mb-1">Bem-vindo</h2>
          <p className="text-muted-foreground mb-8">Faça login para acessar sua conta.</p>

          <form onSubmit={handleLogin} className="space-y-4">
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} className="pl-10 h-12 rounded-xl bg-card border-border" disabled={isLoading} />
            </div>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input type={showPassword ? "text" : "password"} placeholder="Senha" value={password} onChange={(e) => setPassword(e.target.value)} className="pl-10 pr-10 h-12 rounded-xl bg-card border-border" disabled={isLoading} />
              <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground">
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 text-sm text-muted-foreground cursor-pointer">
                <input type="checkbox" className="rounded border-border accent-primary" />
                Lembrar-me
              </label>
              <button type="button" className="text-sm text-primary font-medium hover:underline">
                Esqueci minha senha
              </button>
            </div>

            <motion.div whileTap={{ scale: 0.98 }}>
              <Button type="submit" disabled={isLoading} className="w-full h-12 rounded-xl gradient-primary text-primary-foreground font-semibold text-base shadow-button hover:opacity-90 transition-opacity">
                {isLoading ? <div className="w-5 h-5 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" /> : "Entrar"}
              </Button>
            </motion.div>
          </form>

          <div className="mt-8 text-center">
            <p className="text-sm text-muted-foreground mb-4">CRIAR NOVA CONTA</p>
            <div className="grid grid-cols-3 gap-3">
              <Button variant="outline" onClick={() => navigate("/registro/familia")} className="h-auto py-3 rounded-xl border-border flex flex-col items-center gap-1.5">
                <Users className="w-5 h-5 text-primary" />
                <span className="text-[11px] font-semibold">Família</span>
              </Button>
              <Button variant="outline" onClick={() => navigate("/registro/individual")} className="h-auto py-3 rounded-xl border-border flex flex-col items-center gap-1.5">
                <User className="w-5 h-5 text-primary" />
                <span className="text-[11px] font-semibold">Paciente</span>
              </Button>
              <Button variant="outline" onClick={() => navigate("/registro/medico")} className="h-auto py-3 rounded-xl border-border flex flex-col items-center gap-1.5">
                <Stethoscope className="w-5 h-5 text-primary" />
                <span className="text-[11px] font-semibold">Médico</span>
              </Button>
            </div>
          </div>

          <p className="text-center text-xs text-muted-foreground mt-8">
            Precisa de ajuda? <button className="text-primary font-medium">Contato Suporte</button>
          </p>
        </motion.div>
      </div>
    </div>
  );
};

export default Login;
