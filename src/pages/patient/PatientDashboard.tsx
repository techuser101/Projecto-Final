import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Calendar, MessageCircle, Activity, Clock, Heart,
  Pill, ChevronRight, Bell, Video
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

  useEffect(() => {
    if (!user) return;
    // Load latest triage
    supabase
      .from("triage_sessions")
      .select("*")
      .eq("patient_id", user.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .then(({ data }) => { if (data?.[0]) setLatestTriage(data[0]); });

    // Load next appointment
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
    : "Nenhuma";

  const urgencyLevel = latestTriage?.urgency_level || "—";
  const symptoms = latestTriage?.symptoms || "Nenhum";

  const apptDate = nextAppointment?.appointment_date
    ? new Date(nextAppointment.appointment_date).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })
    : null;

  return (
    <MobileLayout role="paciente">
      {/* Header */}
      <div className="gradient-hero px-5 pt-6 pb-8">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <ProfilePictureUpload currentUrl={profile?.avatar_url} size="sm" />
            <div>
              <p className="text-sm text-muted-foreground">Olá,</p>
              <h1 className="text-xl font-bold text-foreground">{profile?.name || "Paciente"}</h1>
              <p className="text-xs text-primary font-medium mt-0.5">Global Diagnostic</p>
            </div>
          </div>
          <motion.button
            whileTap={{ scale: 0.9 }}
            className="relative p-2.5 bg-card rounded-xl shadow-card"
          >
            <Bell className="w-5 h-5 text-foreground" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 bg-emergency rounded-full flex items-center justify-center">
                <span className="text-[10px] font-bold text-emergency-foreground">{unreadCount}</span>
              </span>
            )}
          </motion.button>
        </div>

        {/* CTA */}
        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={() => navigate("/paciente/triagem")}
          className="w-full gradient-primary rounded-2xl p-5 shadow-button flex items-center gap-4 text-left group"
        >
          <div className="w-12 h-12 bg-primary-foreground/20 rounded-xl flex items-center justify-center">
            <Activity className="w-6 h-6 text-primary-foreground" />
          </div>
          <div className="flex-1">
            <p className="text-primary-foreground font-bold text-base">Iniciar avaliação de saúde</p>
            <p className="text-primary-foreground/80 text-sm">Triagem inteligente com IA</p>
          </div>
          <ChevronRight className="w-5 h-5 text-primary-foreground/60 group-hover:translate-x-1 transition-transform" />
        </motion.button>
      </div>

      <div className="px-5 -mt-2 space-y-4">
        {/* Health Summary - Real data */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="bg-card rounded-2xl p-5 shadow-card border border-border">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-foreground">Resumo de Saúde</h3>
            <Heart className="w-5 h-5 text-primary" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-secondary rounded-xl p-3">
              <p className="text-xs text-muted-foreground">Última avaliação</p>
              <p className="text-sm font-semibold text-foreground">{triageDate}</p>
            </div>
            <div className="bg-secondary rounded-xl p-3">
              <p className="text-xs text-muted-foreground">Nível de risco</p>
              <p className={`text-sm font-semibold capitalize ${
                urgencyLevel === "baixo" ? "text-success" :
                urgencyLevel === "moderado" ? "text-warning" :
                urgencyLevel === "alto" || urgencyLevel === "emergencia" ? "text-emergency" :
                "text-foreground"
              }`}>{urgencyLevel}</p>
            </div>
            <div className="bg-secondary rounded-xl p-3">
              <p className="text-xs text-muted-foreground">Sintomas</p>
              <p className="text-sm font-semibold text-foreground truncate">{symptoms}</p>
            </div>
            <div className="bg-secondary rounded-xl p-3">
              <p className="text-xs text-muted-foreground">Próxima consulta</p>
              <p className="text-sm font-semibold text-foreground">{apptDate || "Nenhuma"}</p>
            </div>
          </div>
        </motion.div>

        {/* Next Appointment - Real data */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="bg-card rounded-2xl p-5 shadow-card border border-border">
          <h3 className="font-bold text-foreground mb-3">Próxima Consulta</h3>
          {nextAppointment ? (
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-secondary flex items-center justify-center flex-shrink-0">
                <Calendar className="w-5 h-5 text-primary" />
              </div>
              <div className="flex-1">
                <p className="font-semibold text-foreground text-sm">{nextAppointment.specialty}</p>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <Clock className="w-3 h-3 text-muted-foreground" />
                  <p className="text-xs text-muted-foreground">{apptDate} • {nextAppointment.type}</p>
                </div>
              </div>
              <Button size="sm" variant="outline" onClick={() => navigate("/paciente/consultas")} className="rounded-xl text-xs h-8">Ver</Button>
            </div>
          ) : (
            <div className="text-center py-3">
              <p className="text-sm text-muted-foreground mb-2">Nenhuma consulta agendada</p>
              <Button size="sm" onClick={() => navigate("/paciente/consultas")} className="rounded-xl gradient-primary text-primary-foreground text-xs">
                <Calendar className="w-3.5 h-3.5 mr-1" /> Agendar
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
              whileTap={{ scale: 0.95 }}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 + i * 0.05 }}
              onClick={() => navigate(action.path)}
              className="bg-card rounded-2xl p-3 shadow-card border border-border flex flex-col items-center gap-2 hover:shadow-elevated transition-shadow"
            >
              <div className="w-9 h-9 bg-secondary rounded-xl flex items-center justify-center">
                <action.icon className="w-4 h-4 text-primary" />
              </div>
              <span className="text-[10px] font-semibold text-foreground">{action.label}</span>
            </motion.button>
          ))}
        </div>
      </div>
      <div className="h-4" />
    </MobileLayout>
  );
};

export default PatientDashboard;
