import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Calendar, Users, FileText, Clock,
  ChevronRight, Activity, Stethoscope, MessageCircle, Video, Bell, ClipboardList
} from "lucide-react";
import { motion } from "framer-motion";
import MobileLayout from "@/components/MobileLayout";
import ProfilePictureUpload from "@/components/ProfilePictureUpload";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";

const urgencyBadge: Record<string, string> = {
  alto: "text-emergency bg-emergency/10",
  moderado: "text-warning bg-warning/10",
  baixo: "text-success bg-success/10",
};

const DoctorDashboard = () => {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const [todayAppointments, setTodayAppointments] = useState<any[]>([]);
  const [upcomingAppointments, setUpcomingAppointments] = useState<any[]>([]);
  const [triageReports, setTriageReports] = useState<any[]>([]);
  const [patientCount, setPatientCount] = useState(0);

  useEffect(() => {
    if (!user) return;
    const todayStr = new Date().toISOString().slice(0, 10);

    supabase.from("appointments").select("*").eq("doctor_id", user.id).order("appointment_date", { ascending: true })
      .then(({ data }) => {
        if (data) {
          setTodayAppointments(data.filter(a => a.appointment_date.slice(0, 10) === todayStr && a.status !== "cancelada"));
          setUpcomingAppointments(data.filter(a => new Date(a.appointment_date) > new Date() && a.appointment_date.slice(0, 10) !== todayStr && a.status !== "cancelada").slice(0, 3));
        }
      });

    supabase.from("triage_sessions").select("*").eq("status", "concluida").order("created_at", { ascending: false }).limit(4)
      .then(({ data }) => { if (data) setTriageReports(data); });

    supabase.from("appointments").select("patient_id").eq("doctor_id", user.id)
      .then(({ data }) => {
        if (data) setPatientCount(new Set(data.map(a => a.patient_id)).size);
      });
  }, [user]);

  const doctorName = profile?.name || "Médico";
  const specialty = user?.user_metadata?.specialty || "Clínica Geral";

  const getGreeting = () => {
    const h = new Date().getHours();
    if (h < 12) return "Bom dia";
    if (h < 18) return "Boa tarde";
    return "Boa noite";
  };

  return (
    <MobileLayout role="medico">
      <div className="px-5 pt-5 pb-8 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <ProfilePictureUpload currentUrl={profile?.avatar_url} size="sm" />
            <div>
              <p className="text-xs text-muted-foreground">{getGreeting()},</p>
              <h1 className="text-lg font-display font-extrabold text-foreground leading-tight">Dr. {doctorName}</h1>
              <div className="flex items-center gap-1 mt-0.5">
                <Stethoscope className="w-3 h-3 text-primary" />
                <p className="text-[11px] text-primary font-medium">{specialty}</p>
              </div>
            </div>
          </div>
          <button className="p-2 rounded-lg bg-card border border-border hover:bg-accent transition-colors">
            <Bell className="w-4.5 h-4.5 text-muted-foreground" />
          </button>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: "Hoje", value: String(todayAppointments.length), icon: Calendar, color: "text-primary", bg: "bg-accent" },
            { label: "Pacientes", value: String(patientCount), icon: Users, color: "text-info", bg: "bg-info/8" },
            { label: "Triagens", value: String(triageReports.length), icon: Activity, color: "text-success", bg: "bg-success/8" },
          ].map((stat, i) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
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

        {/* Quick Actions - Doctor specific */}
        <div className="grid grid-cols-2 gap-2.5">
          <Button variant="outline" onClick={() => navigate("/medico/agenda")} className="h-auto py-3.5 rounded-xl border-border bg-card hover:bg-accent flex items-center gap-3 justify-start">
            <div className="w-9 h-9 gradient-primary rounded-lg flex items-center justify-center shadow-button">
              <Calendar className="w-4 h-4 text-primary-foreground" />
            </div>
            <div className="text-left">
              <p className="text-sm font-semibold text-foreground">Agenda</p>
              <p className="text-[10px] text-muted-foreground">Ver consultas</p>
            </div>
          </Button>
          <Button variant="outline" onClick={() => navigate("/medico/pacientes")} className="h-auto py-3.5 rounded-xl border-border bg-card hover:bg-accent flex items-center gap-3 justify-start">
            <div className="w-9 h-9 bg-info/10 rounded-lg flex items-center justify-center">
              <Users className="w-4 h-4 text-info" />
            </div>
            <div className="text-left">
              <p className="text-sm font-semibold text-foreground">Pacientes</p>
              <p className="text-[10px] text-muted-foreground">Históricos</p>
            </div>
          </Button>
          <Button variant="outline" onClick={() => navigate("/mensagens")} className="h-auto py-3.5 rounded-xl border-border bg-card hover:bg-accent flex items-center gap-3 justify-start">
            <div className="w-9 h-9 bg-success/10 rounded-lg flex items-center justify-center">
              <MessageCircle className="w-4 h-4 text-success" />
            </div>
            <div className="text-left">
              <p className="text-sm font-semibold text-foreground">Mensagens</p>
              <p className="text-[10px] text-muted-foreground">Chat com pacientes</p>
            </div>
          </Button>
          <Button variant="outline" onClick={() => navigate("/mensagens")} className="h-auto py-3.5 rounded-xl border-border bg-card hover:bg-accent flex items-center gap-3 justify-start">
            <div className="w-9 h-9 bg-warning/10 rounded-lg flex items-center justify-center">
              <Video className="w-4 h-4 text-warning" />
            </div>
            <div className="text-left">
              <p className="text-sm font-semibold text-foreground">Teleconsulta</p>
              <p className="text-[10px] text-muted-foreground">Videochamada</p>
            </div>
          </Button>
        </div>

        {/* Today's Schedule */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-display font-bold text-foreground text-sm">Agenda de Hoje</h3>
            <button onClick={() => navigate("/medico/agenda")} className="text-xs text-primary font-medium hover:underline">Ver todas</button>
          </div>
          {todayAppointments.length === 0 ? (
            <div className="bg-card rounded-xl p-6 border border-border shadow-card text-center">
              <Calendar className="w-8 h-8 text-muted-foreground/20 mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">Sem consultas hoje</p>
            </div>
          ) : (
            <div className="space-y-2">
              {todayAppointments.map((appt, i) => (
                <motion.div
                  key={appt.id}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.1 + i * 0.05 }}
                  className="bg-card rounded-xl p-3.5 border border-border shadow-card flex items-center gap-3"
                >
                  <div className="w-10 h-10 bg-accent rounded-lg flex items-center justify-center flex-shrink-0">
                    <Clock className="w-4 h-4 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-foreground">{appt.specialty}</p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(appt.appointment_date).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })} • {appt.type}
                    </p>
                  </div>
                  <span className="text-[10px] font-semibold bg-primary/10 text-primary px-2 py-0.5 rounded-full">{appt.status}</span>
                </motion.div>
              ))}
            </div>
          )}
        </div>

        {/* Upcoming Appointments */}
        {upcomingAppointments.length > 0 && (
          <div>
            <h3 className="font-display font-bold text-foreground text-sm mb-3">Próximas Consultas</h3>
            <div className="space-y-2">
              {upcomingAppointments.map((appt, i) => (
                <div key={appt.id} className="bg-card rounded-xl p-3.5 border border-border shadow-card flex items-center gap-3">
                  <div className="w-10 h-10 bg-secondary rounded-lg flex items-center justify-center flex-shrink-0">
                    <Calendar className="w-4 h-4 text-muted-foreground" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-foreground">{appt.specialty}</p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(appt.appointment_date).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })},{" "}
                      {new Date(appt.appointment_date).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
                    </p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-muted-foreground" />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Triage Reports */}
        <div>
          <h3 className="font-display font-bold text-foreground text-sm mb-3">Triagens Recentes (IA)</h3>
          {triageReports.length === 0 ? (
            <div className="bg-card rounded-xl p-6 border border-border shadow-card text-center">
              <Activity className="w-8 h-8 text-muted-foreground/20 mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">Nenhuma triagem</p>
            </div>
          ) : (
            <div className="space-y-2">
              {triageReports.map((report, i) => (
                <motion.div
                  key={report.id}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.2 + i * 0.05 }}
                  className="bg-card rounded-xl p-3.5 border border-border shadow-card flex items-center gap-3"
                >
                  <div className="w-10 h-10 bg-secondary rounded-lg flex items-center justify-center flex-shrink-0">
                    <ClipboardList className="w-4 h-4 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-foreground truncate">{report.symptoms || "Sem sintomas"}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${urgencyBadge[report.urgency_level?.toLowerCase()] || "text-muted-foreground bg-secondary"}`}>
                        {report.urgency_level || "—"}
                      </span>
                      <span className="text-[10px] text-muted-foreground">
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
    </MobileLayout>
  );
};

export default DoctorDashboard;
