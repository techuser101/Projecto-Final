import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Calendar, Users, FileText, Clock,
  ChevronRight, Activity, Stethoscope, TrendingUp
} from "lucide-react";
import { motion } from "framer-motion";
import MobileLayout from "@/components/MobileLayout";
import ProfilePictureUpload from "@/components/ProfilePictureUpload";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";

const urgencyColors: Record<string, string> = {
  alto: "text-emergency bg-emergency/10",
  moderado: "text-warning bg-warning/10",
  baixo: "text-success bg-success/10",
};

const DoctorDashboard = () => {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const [appointments, setAppointments] = useState<any[]>([]);
  const [triageReports, setTriageReports] = useState<any[]>([]);
  const [patientCount, setPatientCount] = useState(0);

  useEffect(() => {
    if (!user) return;

    supabase
      .from("appointments")
      .select("*")
      .eq("doctor_id", user.id)
      .gte("appointment_date", new Date().toISOString())
      .order("appointment_date", { ascending: true })
      .limit(5)
      .then(({ data }) => { if (data) setAppointments(data); });

    supabase
      .from("triage_sessions")
      .select("*")
      .eq("status", "concluida")
      .order("created_at", { ascending: false })
      .limit(5)
      .then(({ data }) => { if (data) setTriageReports(data); });

    supabase
      .from("appointments")
      .select("patient_id")
      .eq("doctor_id", user.id)
      .then(({ data }) => {
        if (data) {
          const uniquePatients = new Set(data.map(a => a.patient_id));
          setPatientCount(uniquePatients.size);
        }
      });
  }, [user]);

  const doctorName = profile?.name || user?.user_metadata?.name || "Médico";
  const specialty = user?.user_metadata?.specialty || "Clínica Geral";

  const getGreeting = () => {
    const h = new Date().getHours();
    if (h < 12) return "Bom dia";
    if (h < 18) return "Boa tarde";
    return "Boa noite";
  };

  return (
    <MobileLayout role="medico">
      {/* Hero Header */}
      <div className="relative overflow-hidden">
        <div className="gradient-hero px-5 pt-6 pb-8">
          <div className="absolute top-0 right-0 w-40 h-40 rounded-full bg-primary/5 blur-3xl" />
          
          <div className="flex items-center justify-between mb-6 relative z-10">
            <div className="flex items-center gap-3">
              <ProfilePictureUpload currentUrl={profile?.avatar_url} size="sm" />
              <div>
                <p className="text-sm text-muted-foreground font-medium">{getGreeting()},</p>
                <h1 className="text-xl font-extrabold text-foreground tracking-tight">Dr. {doctorName}</h1>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <Stethoscope className="w-3 h-3 text-primary" />
                  <p className="text-[11px] text-primary font-bold tracking-wide">{specialty}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-3 relative z-10">
            {[
              { label: "Pacientes", value: String(patientCount), icon: Users, color: "text-primary" },
              { label: "Consultas", value: String(appointments.length), icon: Calendar, color: "text-info" },
              { label: "Triagens", value: String(triageReports.length), icon: Activity, color: "text-success" },
            ].map((stat, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.08 }}
                className="bg-card rounded-2xl p-3.5 shadow-card border border-border text-center"
              >
                <stat.icon className={`w-4 h-4 mx-auto mb-1.5 ${stat.color}`} />
                <p className={`text-lg font-extrabold ${stat.color}`}>{stat.value}</p>
                <p className="text-[10px] text-muted-foreground font-semibold">{stat.label}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </div>

      <div className="px-5 space-y-4 -mt-1">
        {/* Quick Actions */}
        <div className="grid grid-cols-2 gap-3">
          <motion.button
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => navigate("/medico/agenda")}
            className="bg-card rounded-2xl p-4 shadow-card border border-border flex items-center gap-3 hover:shadow-elevated hover:border-primary/20 transition-all"
          >
            <div className="w-10 h-10 gradient-primary rounded-xl flex items-center justify-center shadow-button">
              <Calendar className="w-5 h-5 text-primary-foreground" />
            </div>
            <div className="text-left">
              <p className="text-sm font-bold text-foreground">Agenda</p>
              <p className="text-[10px] text-muted-foreground">Ver consultas</p>
            </div>
          </motion.button>
          <motion.button
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => navigate("/medico/pacientes")}
            className="bg-card rounded-2xl p-4 shadow-card border border-border flex items-center gap-3 hover:shadow-elevated hover:border-primary/20 transition-all"
          >
            <div className="w-10 h-10 bg-info/10 rounded-xl flex items-center justify-center">
              <Users className="w-5 h-5 text-info" />
            </div>
            <div className="text-left">
              <p className="text-sm font-bold text-foreground">Pacientes</p>
              <p className="text-[10px] text-muted-foreground">Ver histórico</p>
            </div>
          </motion.button>
        </div>

        {/* Appointments */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-extrabold text-foreground tracking-tight">Próximas Consultas</h3>
            <button onClick={() => navigate("/medico/agenda")} className="text-xs text-primary font-bold hover:underline">Ver todas</button>
          </div>
          {appointments.length === 0 ? (
            <div className="bg-card rounded-2xl p-5 border border-border shadow-card text-center">
              <Calendar className="w-10 h-10 text-muted-foreground/30 mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">Nenhuma consulta agendada</p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {appointments.map((appt, i) => (
                <motion.div
                  key={appt.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.2 + i * 0.08 }}
                  className="bg-card rounded-2xl p-4 border border-border shadow-card hover:shadow-elevated transition-shadow"
                >
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <p className="text-sm font-bold text-foreground">{appt.specialty}</p>
                      <p className="text-xs text-muted-foreground">{appt.notes || appt.type}</p>
                    </div>
                    <span className="text-[10px] font-bold bg-primary/10 text-primary px-2 py-0.5 rounded-full">{appt.type}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-muted-foreground">
                    <Clock className="w-3.5 h-3.5" />
                    <span className="text-xs">
                      {new Date(appt.appointment_date).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })},{" "}
                      {new Date(appt.appointment_date).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
                    </span>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>

        {/* Triage Reports */}
        <div>
          <h3 className="font-extrabold text-foreground mb-3 tracking-tight">Triagens Recentes</h3>
          {triageReports.length === 0 ? (
            <div className="bg-card rounded-2xl p-5 border border-border shadow-card text-center">
              <Activity className="w-10 h-10 text-muted-foreground/30 mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">Nenhuma triagem disponível</p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {triageReports.map((report, i) => (
                <motion.div
                  key={report.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.4 + i * 0.08 }}
                  className="bg-card rounded-2xl p-4 border border-border shadow-card flex items-center gap-3 hover:shadow-elevated transition-shadow"
                >
                  <div className="w-10 h-10 bg-secondary rounded-xl flex items-center justify-center">
                    <FileText className="w-5 h-5 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-foreground truncate">{report.symptoms || "Sem sintomas"}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${urgencyColors[report.urgency_level?.toLowerCase()] || "text-muted-foreground bg-secondary"}`}>
                        {report.urgency_level || "—"}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {new Date(report.created_at).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })}
                      </span>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>
      <div className="h-6" />
    </MobileLayout>
  );
};

export default DoctorDashboard;
