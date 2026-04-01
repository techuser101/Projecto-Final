import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Calendar, MessageCircle, Activity, Clock, Heart,
  ChevronRight, Bell, Video, Sparkles, FileText, Plus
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
  const [appointmentCount, setAppointmentCount] = useState(0);

  useEffect(() => {
    if (!user) return;
    supabase.from("triage_sessions").select("*").eq("patient_id", user.id).order("created_at", { ascending: false }).limit(1)
      .then(({ data }) => { if (data?.[0]) setLatestTriage(data[0]); });
    supabase.from("triage_sessions").select("id", { count: "exact", head: true }).eq("patient_id", user.id)
      .then(({ count }) => setTriageCount(count || 0));
    supabase.from("appointments").select("*").eq("patient_id", user.id).gte("appointment_date", new Date().toISOString()).eq("status", "agendada").order("appointment_date", { ascending: true }).limit(1)
      .then(({ data }) => { if (data?.[0]) setNextAppointment(data[0]); });
    supabase.from("appointments").select("id", { count: "exact", head: true }).eq("patient_id", user.id)
      .then(({ count }) => setAppointmentCount(count || 0));
  }, [user]);

  const urgencyLevel = latestTriage?.urgency_level || "—";
  const apptDate = nextAppointment?.appointment_date
    ? new Date(nextAppointment.appointment_date).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })
    : null;

  const getGreeting = () => {
    const h = new Date().getHours();
    if (h < 12) return "Bom dia";
    if (h < 18) return "Boa tarde";
    return "Boa noite";
  };

  const urgencyColor = urgencyLevel === "baixo" ? "text-success" : urgencyLevel === "moderado" ? "text-warning" : urgencyLevel === "alto" ? "text-emergency" : "text-muted-foreground";

  return (
    <MobileLayout role="paciente">
      <div className="px-5 pt-5 pb-8 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <ProfilePictureUpload currentUrl={profile?.avatar_url} size="sm" />
            <div>
              <p className="text-xs text-muted-foreground">{getGreeting()},</p>
              <h1 className="text-lg font-display font-extrabold text-foreground leading-tight">{profile?.name || "Paciente"}</h1>
            </div>
          </div>
          <button className="relative p-2 rounded-lg bg-card border border-border hover:bg-accent transition-colors" onClick={() => {}}>
            <Bell className="w-4.5 h-4.5 text-muted-foreground" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-emergency rounded-full flex items-center justify-center">
                <span className="text-[9px] font-bold text-emergency-foreground">{unreadCount}</span>
              </span>
            )}
          </button>
        </div>

        {/* Primary CTA - Book Appointment */}
        <motion.button
          whileTap={{ scale: 0.98 }}
          onClick={() => navigate("/paciente/consultas")}
          className="w-full gradient-primary rounded-2xl p-5 shadow-button flex items-center gap-4 text-left group"
        >
          <div className="w-12 h-12 bg-primary-foreground/15 rounded-xl flex items-center justify-center">
            <Plus className="w-6 h-6 text-primary-foreground" />
          </div>
          <div className="flex-1">
            <p className="text-primary-foreground font-display font-bold text-base">Marcar Consulta</p>
            <p className="text-primary-foreground/60 text-sm">Agende com um especialista</p>
          </div>
          <ChevronRight className="w-5 h-5 text-primary-foreground/40 group-hover:translate-x-0.5 transition-transform" />
        </motion.button>

        {/* Stats Grid */}
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: "Avaliações", value: String(triageCount), icon: Activity, color: "text-primary", bg: "bg-accent" },
            { label: "Consultas", value: String(appointmentCount), icon: Calendar, color: "text-info", bg: "bg-info/8" },
            { label: "Nível Risco", value: urgencyLevel === "—" ? "—" : urgencyLevel.charAt(0).toUpperCase() + urgencyLevel.slice(1), icon: Heart, color: urgencyColor, bg: urgencyLevel === "baixo" ? "bg-success/8" : urgencyLevel === "moderado" ? "bg-warning/8" : urgencyLevel === "alto" ? "bg-emergency/8" : "bg-secondary" },
          ].map((stat, i) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 + i * 0.05 }}
              className="bg-card rounded-xl p-3.5 border border-border shadow-card text-center"
            >
              <div className={`w-8 h-8 ${stat.bg} rounded-lg flex items-center justify-center mx-auto mb-2`}>
                <stat.icon className={`w-4 h-4 ${stat.color}`} />
              </div>
              <p className={`text-base font-bold ${stat.color}`}>{stat.value}</p>
              <p className="text-[10px] text-muted-foreground font-medium mt-0.5">{stat.label}</p>
            </motion.div>
          ))}
        </div>

        {/* Next Appointment */}
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="bg-card rounded-xl p-4 border border-border shadow-card">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-display font-bold text-foreground text-sm">Próxima Consulta</h3>
            <button onClick={() => navigate("/paciente/consultas")} className="text-xs text-primary font-medium hover:underline">Ver todas</button>
          </div>
          {nextAppointment ? (
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-accent flex items-center justify-center flex-shrink-0">
                <Calendar className="w-5 h-5 text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-foreground text-sm">{nextAppointment.specialty}</p>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <Clock className="w-3 h-3 text-muted-foreground" />
                  <p className="text-xs text-muted-foreground">{apptDate} • {nextAppointment.type}</p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-muted-foreground" />
            </div>
          ) : (
            <div className="text-center py-3">
              <p className="text-sm text-muted-foreground">Nenhuma consulta agendada</p>
            </div>
          )}
        </motion.div>

        {/* AI Triage CTA */}
        <motion.button
          whileTap={{ scale: 0.98 }}
          onClick={() => navigate("/paciente/triagem")}
          className="w-full bg-card rounded-xl p-4 border border-border shadow-card flex items-center gap-3 text-left hover:border-primary/20 transition-colors group"
        >
          <div className="w-11 h-11 bg-accent rounded-xl flex items-center justify-center">
            <Sparkles className="w-5 h-5 text-primary" />
          </div>
          <div className="flex-1">
            <p className="font-display font-bold text-foreground text-sm">Triagem com IA</p>
            <p className="text-xs text-muted-foreground">Avaliação inteligente de sintomas</p>
          </div>
          <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:translate-x-0.5 transition-transform" />
        </motion.button>

        {/* Quick Actions */}
        <div>
          <h3 className="font-display font-bold text-foreground text-sm mb-3">Acesso Rápido</h3>
          <div className="grid grid-cols-4 gap-2.5">
            {[
              { icon: Calendar, label: "Consultas", path: "/paciente/consultas" },
              { icon: MessageCircle, label: "Mensagens", path: "/mensagens" },
              { icon: FileText, label: "Histórico", path: "/paciente/historico" },
              { icon: Video, label: "Vídeo", path: "/paciente/consultas" },
            ].map((action, i) => (
              <motion.button
                key={action.label}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 + i * 0.04 }}
                onClick={() => navigate(action.path)}
                className="bg-card rounded-xl p-3 border border-border shadow-card flex flex-col items-center gap-1.5 hover:border-primary/20 transition-all"
              >
                <div className="w-9 h-9 bg-secondary rounded-lg flex items-center justify-center">
                  <action.icon className="w-4 h-4 text-primary" />
                </div>
                <span className="text-[10px] font-medium text-muted-foreground">{action.label}</span>
              </motion.button>
            ))}
          </div>
        </div>

        {/* Health Summary */}
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }} className="bg-card rounded-xl p-4 border border-border shadow-card">
          <h3 className="font-display font-bold text-foreground text-sm mb-3">Resumo de Saúde</h3>
          <div className="grid grid-cols-2 gap-2.5">
            {[
              { label: "Última avaliação", value: latestTriage?.created_at ? new Date(latestTriage.created_at).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" }) : "—" },
              { label: "Nível de risco", value: urgencyLevel, isRisk: true },
              { label: "Sintomas", value: latestTriage?.symptoms || "Nenhum" },
              { label: "Especialidade", value: latestTriage?.recommended_specialty || "—" },
            ].map((item, i) => (
              <div key={i} className="bg-secondary/60 rounded-lg p-2.5">
                <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-wide">{item.label}</p>
                <p className={`text-xs font-semibold mt-0.5 truncate ${
                  item.isRisk ? urgencyColor : "text-foreground"
                }`}>{item.value}</p>
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </MobileLayout>
  );
};

export default PatientDashboard;
