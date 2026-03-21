import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Calendar, MessageCircle, Activity, Clock, Heart,
  ChevronRight, Bell, Video, TrendingUp, Sparkles
} from "lucide-react";
import { motion } from "framer-motion";
import MobileLayout from "@/components/MobileLayout";
import { Button } from "@/components/ui/button";
import ProfilePictureUpload from "@/components/ProfilePictureUpload";
import { useAuth } from "@/contexts/AuthContext";
import { useNotifications } from "@/hooks/useNotifications";
import { supabase } from "@/integrations/supabase/client";

const PatientDashboard = () => {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const { unreadCount } = useNotifications();

  const [latestTriage, setLatestTriage] = useState<any>(null);
  const [nextAppointment, setNextAppointment] = useState<any>(null);
  const [triageCount, setTriageCount] = useState(0);

  useEffect(() => {
    if (!user) return;
    supabase
      .from("triage_sessions")
      .select("*")
      .eq("patient_id", user.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .then(({ data }) => { if (data?.[0]) setLatestTriage(data[0]); });

    supabase
      .from("triage_sessions")
      .select("id", { count: "exact", head: true })
      .eq("patient_id", user.id)
      .then(({ count }) => setTriageCount(count || 0));

    supabase
      .from("appointments")
      .select("*")
      .eq("patient_id", user.id)
      .gte("appointment_date", new Date().toISOString())
      .eq("status", "agendada")
      .order("appointment_date", { ascending: true })
      .limit(1)
      .then(({ data }) => { if (data?.[0]) setNextAppointment(data[0]); });
  }, [user]);

  const triageDate = latestTriage?.created_at
    ? new Date(latestTriage.created_at).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })
    : "—";
  const urgencyLevel = latestTriage?.urgency_level || "—";
  const symptoms = latestTriage?.symptoms || "Nenhum";
  const apptDate = nextAppointment?.appointment_date
    ? new Date(nextAppointment.appointment_date).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })
    : null;

  const getGreeting = () => {
    const h = new Date().getHours();
    if (h < 12) return "Bom dia";
    if (h < 18) return "Boa tarde";
    return "Boa noite";
  };

  return (
    <MobileLayout role="paciente">
      {/* Hero Header */}
      <div className="relative overflow-hidden">
        <div className="gradient-hero px-5 pt-6 pb-10">
          {/* Decorative blobs */}
          <div className="absolute top-0 right-0 w-40 h-40 rounded-full bg-primary/5 blur-3xl" />
          <div className="absolute bottom-0 left-0 w-32 h-32 rounded-full bg-primary/3 blur-3xl" />

          <div className="flex items-center justify-between mb-7 relative z-10">
            <div className="flex items-center gap-3">
              <ProfilePictureUpload currentUrl={profile?.avatar_url} size="sm" />
              <div>
                <p className="text-sm text-muted-foreground font-medium">{getGreeting()},</p>
                <h1 className="text-xl font-extrabold text-foreground tracking-tight">{profile?.name || "Paciente"}</h1>
                <p className="text-[11px] text-primary font-bold mt-0.5 tracking-wide">GLOBAL DIAGNOSTIC</p>
              </div>
            </div>
            <motion.button
              whileTap={{ scale: 0.9 }}
              className="relative p-2.5 bg-card rounded-xl shadow-card hover:shadow-elevated transition-shadow"
            >
              <Bell className="w-5 h-5 text-foreground" />
              {unreadCount > 0 && (
                <motion.span
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="absolute -top-1 -right-1 w-5 h-5 bg-emergency rounded-full flex items-center justify-center"
                >
                  <span className="text-[10px] font-bold text-emergency-foreground">{unreadCount}</span>
                </motion.span>
              )}
            </motion.button>
          </div>

          {/* CTA Card */}
          <motion.button
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => navigate("/paciente/triagem")}
            className="w-full gradient-primary rounded-2xl p-5 shadow-button flex items-center gap-4 text-left group relative overflow-hidden"
          >
            <div className="absolute -right-8 -top-8 w-32 h-32 rounded-full bg-primary-foreground/5" />
            <div className="absolute -right-4 -bottom-4 w-20 h-20 rounded-full bg-primary-foreground/5" />
            <div className="w-14 h-14 bg-primary-foreground/20 rounded-2xl flex items-center justify-center backdrop-blur-sm relative z-10">
              <Sparkles className="w-7 h-7 text-primary-foreground" />
            </div>
            <div className="flex-1 relative z-10">
              <p className="text-primary-foreground font-extrabold text-base">Iniciar avaliação de saúde</p>
              <p className="text-primary-foreground/70 text-sm mt-0.5">Triagem inteligente com IA</p>
            </div>
            <ChevronRight className="w-5 h-5 text-primary-foreground/60 group-hover:translate-x-1 transition-transform relative z-10" />
          </motion.button>
        </div>
      </div>

      <div className="px-5 -mt-3 space-y-4 relative z-10">
        {/* Stats Row */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="grid grid-cols-3 gap-3"
        >
          {[
            { label: "Avaliações", value: String(triageCount), icon: Activity, color: "text-primary" },
            { label: "Risco", value: urgencyLevel === "—" ? "—" : urgencyLevel.charAt(0).toUpperCase() + urgencyLevel.slice(1), icon: TrendingUp, color: urgencyLevel === "baixo" ? "text-success" : urgencyLevel === "moderado" ? "text-warning" : urgencyLevel === "alto" ? "text-emergency" : "text-foreground" },
            { label: "Consultas", value: nextAppointment ? "1" : "0", icon: Calendar, color: "text-info" },
          ].map((stat, i) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 + i * 0.05 }}
              className="bg-card rounded-2xl p-3.5 shadow-card border border-border text-center"
            >
              <stat.icon className={`w-4 h-4 mx-auto mb-1.5 ${stat.color}`} />
              <p className={`text-lg font-extrabold ${stat.color}`}>{stat.value}</p>
              <p className="text-[10px] text-muted-foreground font-semibold">{stat.label}</p>
            </motion.div>
          ))}
        </motion.div>

        {/* Health Summary */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="bg-card rounded-2xl p-5 shadow-card border border-border">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-extrabold text-foreground tracking-tight">Resumo de Saúde</h3>
            <div className="w-8 h-8 rounded-xl bg-primary/10 flex items-center justify-center">
              <Heart className="w-4 h-4 text-primary" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: "Última avaliação", value: triageDate },
              { label: "Nível de risco", value: urgencyLevel, isRisk: true },
              { label: "Sintomas", value: symptoms },
              { label: "Próxima consulta", value: apptDate || "Nenhuma" },
            ].map((item, i) => (
              <div key={i} className="bg-secondary/70 rounded-xl p-3">
                <p className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider">{item.label}</p>
                <p className={`text-sm font-bold mt-0.5 truncate ${
                  item.isRisk ? (
                    urgencyLevel === "baixo" ? "text-success" :
                    urgencyLevel === "moderado" ? "text-warning" :
                    urgencyLevel === "alto" || urgencyLevel === "emergencia" ? "text-emergency" :
                    "text-foreground"
                  ) : "text-foreground"
                }`}>{item.value}</p>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Next Appointment */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="bg-card rounded-2xl p-5 shadow-card border border-border">
          <h3 className="font-extrabold text-foreground mb-3 tracking-tight">Próxima Consulta</h3>
          {nextAppointment ? (
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl gradient-primary flex items-center justify-center flex-shrink-0 shadow-button">
                <Calendar className="w-5 h-5 text-primary-foreground" />
              </div>
              <div className="flex-1">
                <p className="font-bold text-foreground text-sm">{nextAppointment.specialty}</p>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <Clock className="w-3 h-3 text-muted-foreground" />
                  <p className="text-xs text-muted-foreground">{apptDate} • {nextAppointment.type}</p>
                </div>
              </div>
              <Button size="sm" variant="outline" onClick={() => navigate("/paciente/consultas")} className="rounded-xl text-xs h-8 font-bold">Ver</Button>
            </div>
          ) : (
            <div className="text-center py-4">
              <p className="text-sm text-muted-foreground mb-3">Nenhuma consulta agendada</p>
              <Button size="sm" onClick={() => navigate("/paciente/consultas")} className="rounded-xl gradient-primary text-primary-foreground text-xs font-bold shadow-button">
                <Calendar className="w-3.5 h-3.5 mr-1" /> Agendar Consulta
              </Button>
            </div>
          )}
        </motion.div>

        {/* Quick Actions */}
        <div className="grid grid-cols-4 gap-3">
          {[
            { icon: Calendar, label: "Consultas", path: "/paciente/consultas" },
            { icon: MessageCircle, label: "Mensagens", path: "/mensagens" },
            { icon: Activity, label: "Histórico", path: "/paciente/historico" },
            { icon: Video, label: "Vídeo", path: "/paciente/consultas" },
          ].map((action, i) => (
            <motion.button
              key={action.label}
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.95 }}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 + i * 0.05 }}
              onClick={() => navigate(action.path)}
              className="bg-card rounded-2xl p-3.5 shadow-card border border-border flex flex-col items-center gap-2 hover:shadow-elevated hover:border-primary/20 transition-all duration-300"
            >
              <div className="w-10 h-10 bg-secondary rounded-xl flex items-center justify-center">
                <action.icon className="w-4.5 h-4.5 text-primary" />
              </div>
              <span className="text-[10px] font-bold text-foreground">{action.label}</span>
            </motion.button>
          ))}
        </div>
      </div>
      <div className="h-6" />
    </MobileLayout>
  );
};

export default PatientDashboard;
