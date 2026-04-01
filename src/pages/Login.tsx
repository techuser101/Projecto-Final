import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Eye, EyeOff, Mail, Lock, Users, User, Stethoscope, ArrowRight } from "lucide-react";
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
        <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="flex flex-col items-center gap-4">
          <img src={appLogo} alt="Logo" className="w-14 h-14 animate-float" />
          <div className="w-6 h-6 border-3 border-primary border-t-transparent rounded-full animate-spin" />
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-background">
      {/* Left - Hero */}
      <div className="hidden lg:flex lg:w-[52%] relative overflow-hidden">
        <img src={heroImage} alt="Global Diagnostic" className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-br from-foreground/80 via-foreground/60 to-primary/20" />

        <div className="absolute inset-0 flex flex-col justify-between p-10">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg gradient-primary flex items-center justify-center">
              <img src={appLogo} alt="Logo" className="w-6 h-6" />
            </div>
            <span className="text-base font-display font-bold text-white">Global Diagnostic</span>
          </div>

          <div>
            <motion.h2 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="text-4xl font-display font-extrabold text-white leading-[1.15] mb-3">
              Cuidado médico<br />inteligente para<br />toda a família
            </motion.h2>
            <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="text-white/60 text-base max-w-sm mb-8">
              Tecnologia e excelência médica ao alcance de todos em Angola.
            </motion.p>
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }} className="flex gap-6 text-white/50 text-sm">
              <span>✦ Triagem com IA</span>
              <span>✦ Teleconsulta</span>
              <span>✦ Receitas digitais</span>
            </motion.div>
          </div>
        </div>
      </div>

      {/* Right - Form */}
      <div className="flex-1 flex items-center justify-center p-6 lg:p-16">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="w-full max-w-[400px]"
        >
          {/* Mobile logo */}
          <div className="flex items-center gap-2.5 mb-10 lg:mb-12">
            <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center shadow-button">
              <img src={appLogo} alt="Logo" className="w-7 h-7" />
            </div>
            <div>
              <h1 className="text-lg font-display font-extrabold text-foreground">Global Diagnostic</h1>
              <p className="text-[11px] text-muted-foreground">Saúde Inteligente • Luanda</p>
            </div>
          </div>

          {/* Mobile hero */}
          <div className="lg:hidden mb-8 rounded-2xl overflow-hidden aspect-[2/1] shadow-elevated relative">
            <img src={heroImage} alt="Global Diagnostic" className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-foreground/70 to-transparent" />
            <div className="absolute bottom-3 left-4 right-4">
              <p className="text-white font-display font-bold text-sm">Cuidado médico inteligente</p>
              <p className="text-white/60 text-xs">Triagem IA • Teleconsulta • Receitas</p>
            </div>
          </div>

          <h2 className="text-2xl font-display font-extrabold text-foreground mb-1">Bem-vindo de volta</h2>
          <p className="text-sm text-muted-foreground mb-8">Faça login para continuar.</p>

          <form onSubmit={handleLogin} className="space-y-3.5">
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-muted-foreground" />
              <Input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} className="pl-10 h-12 rounded-xl bg-card border-border focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all" disabled={isLoading} />
            </div>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-muted-foreground" />
              <Input type={showPassword ? "text" : "password"} placeholder="Senha" value={password} onChange={(e) => setPassword(e.target.value)} className="pl-10 pr-10 h-12 rounded-xl bg-card border-border focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all" disabled={isLoading} />
              <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors">
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            <div className="flex items-center justify-between pt-0.5">
              <label className="flex items-center gap-2 text-sm text-muted-foreground cursor-pointer">
                <input type="checkbox" className="rounded border-border accent-primary w-3.5 h-3.5" />
                Lembrar-me
              </label>
              <button type="button" className="text-sm text-primary font-medium hover:underline">
                Esqueci a senha
              </button>
            </div>

            <Button type="submit" disabled={isLoading} className="w-full h-12 rounded-xl gradient-primary text-primary-foreground font-semibold text-sm shadow-button hover:shadow-glow transition-all duration-300 mt-2">
              {isLoading ? <div className="w-5 h-5 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" /> : (
                <span className="flex items-center gap-2">Entrar <ArrowRight className="w-4 h-4" /></span>
              )}
            </Button>
          </form>

          {/* Register options */}
          <div className="mt-10">
            <div className="flex items-center gap-3 mb-5">
              <div className="flex-1 h-px bg-border" />
              <p className="text-xs text-muted-foreground font-medium">Criar nova conta</p>
              <div className="flex-1 h-px bg-border" />
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              {[
                { icon: Users, label: "Família", path: "/registro/familia" },
                { icon: User, label: "Paciente", path: "/registro/individual" },
                { icon: Stethoscope, label: "Médico", path: "/registro/medico" },
              ].map((item) => (
                <Button
                  key={item.label}
                  variant="outline"
                  onClick={() => navigate(item.path)}
                  className="h-auto py-3.5 rounded-xl border-border bg-card hover:bg-accent hover:border-primary/20 flex flex-col items-center gap-1.5 transition-all duration-200"
                >
                  <item.icon className="w-5 h-5 text-primary" />
                  <span className="text-xs font-semibold text-foreground">{item.label}</span>
                </Button>
              ))}
            </div>
          </div>

          <p className="text-center text-xs text-muted-foreground mt-8">
            Precisa de ajuda? <button className="text-primary font-medium hover:underline">Suporte</button>
          </p>
        </motion.div>
      </div>
    </div>
  );
};

export default Login;
