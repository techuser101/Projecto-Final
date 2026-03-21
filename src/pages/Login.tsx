import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Eye, EyeOff, Mail, Lock, Users, User, Stethoscope, Heart, Shield, Sparkles } from "lucide-react";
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
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="flex flex-col items-center gap-4"
        >
          <img src={appLogo} alt="Logo" className="w-16 h-16 animate-float" />
          <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
        </motion.div>
      </div>
    );
  }

  const features = [
    { icon: Heart, label: "Triagem com IA", desc: "Avaliação inteligente" },
    { icon: Shield, label: "Dados seguros", desc: "Proteção total" },
    { icon: Sparkles, label: "Teleconsulta", desc: "Atendimento remoto" },
  ];

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      {/* Left side - hero with overlay content */}
      <div className="hidden lg:flex lg:w-[55%] relative overflow-hidden">
        <img src={heroImage} alt="Global Diagnostic" className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-br from-foreground/70 via-foreground/50 to-primary/30" />

        {/* Floating decorative circles */}
        <div className="absolute top-20 right-20 w-32 h-32 rounded-full bg-primary/20 blur-3xl animate-float" />
        <div className="absolute bottom-40 left-16 w-24 h-24 rounded-full bg-primary/15 blur-2xl animate-float" style={{ animationDelay: "1s" }} />

        <div className="absolute inset-0 flex flex-col justify-between p-12">
          <div className="flex items-center gap-3">
            <img src={appLogo} alt="Logo" className="w-10 h-10" />
            <span className="text-lg font-bold text-primary-foreground">Global Diagnostic</span>
          </div>

          <div>
            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="text-4xl font-extrabold text-primary-foreground leading-tight mb-4"
            >
              A saúde da sua<br />família é a nossa<br />prioridade
            </motion.h2>
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="text-primary-foreground/70 text-lg max-w-md mb-8"
            >
              Tecnologia e cuidado médico de excelência ao alcance de todos em Angola.
            </motion.p>

            {/* Feature pills */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.7 }}
              className="flex gap-3"
            >
              {features.map((f, i) => (
                <div key={i} className="glass rounded-xl px-4 py-3 flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-primary/30 flex items-center justify-center">
                    <f.icon className="w-4 h-4 text-primary-foreground" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-primary-foreground">{f.label}</p>
                    <p className="text-[10px] text-primary-foreground/60">{f.desc}</p>
                  </div>
                </div>
              ))}
            </motion.div>
          </div>
        </div>
      </div>

      {/* Right side - login form */}
      <div className="flex-1 flex items-center justify-center p-6 lg:p-12 bg-background relative overflow-hidden">
        {/* Subtle background decoration */}
        <div className="absolute -top-32 -right-32 w-64 h-64 rounded-full bg-primary/5 blur-3xl" />
        <div className="absolute -bottom-20 -left-20 w-48 h-48 rounded-full bg-primary/3 blur-3xl" />

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="w-full max-w-md relative z-10"
        >
          <div className="flex items-center gap-3 mb-10">
            <div className="w-12 h-12 gradient-primary rounded-xl flex items-center justify-center shadow-button">
              <img src={appLogo} alt="Logo" className="w-8 h-8" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-foreground tracking-tight">Global Diagnostic</h1>
              <p className="text-xs text-muted-foreground">Cuidar é a nossa missão</p>
            </div>
          </div>

          {/* Mobile hero */}
          <div className="lg:hidden mb-6 rounded-2xl overflow-hidden aspect-[16/9] shadow-elevated relative">
            <img src={heroImage} alt="Global Diagnostic" className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-foreground/60 to-transparent" />
            <div className="absolute bottom-4 left-4 right-4">
              <p className="text-primary-foreground font-bold text-sm">A saúde ao seu alcance</p>
              <p className="text-primary-foreground/70 text-xs">Triagem com IA • Teleconsulta • Receitas</p>
            </div>
          </div>

          <h2 className="text-3xl font-extrabold text-foreground mb-1 tracking-tight">Bem-vindo</h2>
          <p className="text-muted-foreground mb-8">Faça login para acessar sua conta.</p>

          <form onSubmit={handleLogin} className="space-y-4">
            <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 }} className="relative group">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
              <Input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} className="pl-10 h-13 rounded-xl bg-card border-border shadow-card focus:shadow-elevated focus:border-primary transition-all" disabled={isLoading} />
            </motion.div>
            <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 }} className="relative group">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
              <Input type={showPassword ? "text" : "password"} placeholder="Senha" value={password} onChange={(e) => setPassword(e.target.value)} className="pl-10 pr-10 h-13 rounded-xl bg-card border-border shadow-card focus:shadow-elevated focus:border-primary transition-all" disabled={isLoading} />
              <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors">
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </motion.div>

            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 text-sm text-muted-foreground cursor-pointer">
                <input type="checkbox" className="rounded border-border accent-primary w-4 h-4" />
                Lembrar-me
              </label>
              <button type="button" className="text-sm text-primary font-medium hover:underline">
                Esqueci minha senha
              </button>
            </div>

            <motion.div whileTap={{ scale: 0.98 }} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
              <Button type="submit" disabled={isLoading} className="w-full h-13 rounded-xl gradient-primary text-primary-foreground font-bold text-base shadow-button hover:shadow-glow transition-all duration-300">
                {isLoading ? <div className="w-5 h-5 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" /> : "Entrar"}
              </Button>
            </motion.div>
          </form>

          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }} className="mt-10">
            <div className="flex items-center gap-3 mb-5">
              <div className="flex-1 h-px bg-border" />
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Criar nova conta</p>
              <div className="flex-1 h-px bg-border" />
            </div>
            <div className="grid grid-cols-3 gap-3">
              {[
                { icon: Users, label: "Família", desc: "Conta familiar", path: "/registro/familia" },
                { icon: User, label: "Paciente", desc: "Conta individual", path: "/registro/individual" },
                { icon: Stethoscope, label: "Médico", desc: "Conta profissional", path: "/registro/medico" },
              ].map((item, i) => (
                <motion.div key={item.label} whileHover={{ y: -2 }} whileTap={{ scale: 0.97 }}>
                  <Button
                    variant="outline"
                    onClick={() => navigate(item.path)}
                    className="w-full h-auto py-4 rounded-xl border-border bg-card hover:bg-secondary hover:border-primary/30 hover:shadow-elevated flex flex-col items-center gap-2 transition-all duration-300"
                  >
                    <div className="w-10 h-10 rounded-xl bg-secondary flex items-center justify-center">
                      <item.icon className="w-5 h-5 text-primary" />
                    </div>
                    <div className="text-center">
                      <span className="text-xs font-bold text-foreground block">{item.label}</span>
                      <span className="text-[9px] text-muted-foreground">{item.desc}</span>
                    </div>
                  </Button>
                </motion.div>
              ))}
            </div>
          </motion.div>

          <p className="text-center text-xs text-muted-foreground mt-8">
            Precisa de ajuda? <button className="text-primary font-semibold hover:underline">Contato Suporte</button>
          </p>
        </motion.div>
      </div>
    </div>
  );
};

export default Login;
