import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Calendar, Users, FileText, MessageCircle, Clock,
  ChevronRight, Activity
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
  Alto: "text-emergency bg-emergency/10",
  Moderado: "text-warning bg-warning/10",
  Baixo: "text-success bg-success/10",
};

const DoctorDashboard = () => {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const [appointments, setAppointments] = useState<any[]>([]);
  const [triageReports, setTriageReports] = useState<any[]>([]);
  const [patientCount, setPatientCount] = useState(0);

  useEffect(() => {
    if (!user) return;

    // Load doctor's appointments
    supabase
      .from("appointments")
      .select("*")
      .eq("doctor_id", user.id)
      .gte("appointment_date", new Date().toISOString())
      .order("appointment_date", { ascending: true })
      .limit(5)
      .then(({ data }) => { if (data) setAppointments(data); });

    // Load triage reports (doctors can view all)
    supabase
      .from("triage_sessions")
      .select("*")
      .eq("status", "concluida")
      .order("created_at", { ascending: false })
      .limit(5)
      .then(({ data }) => { if (data) setTriageReports(data); });

    // Count unique patients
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

  return (
    <MobileLayout role="medico">
      {/* Header */}
      <div className="gradient-hero px-5 pt-6 pb-6">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-3">
            <ProfilePictureUpload currentUrl={profile?.avatar_url} size="sm" />
            <div>
              <p className="text-sm text-muted-foreground">Bom dia,</p>
              <h1 className="text-xl font-bold text-foreground">Dr. {doctorName}</h1>
              <p className="text-xs text-primary font-semibold">Global Diagnostic • {specialty}</p>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: "Pacientes", value: String(patientCount), icon: Users },
            { label: "Consultas Hoje", value: String(appointments.length), icon: Calendar },
            { label: "Triagens", value: String(triageReports.length), icon: Activity },
          ].map((stat, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08 }}
              className="bg-card rounded-xl p-3 shadow-card border border-border text-center"
            >
              <stat.icon className="w-4 h-4 text-primary mx-auto mb-1" />
              <p className="text-lg font-bold text-foreground">{stat.value}</p>
              <p className="text-[10px] text-muted-foreground">{stat.label}</p>
            </motion.div>
          ))}
        </div>
      </div>

      <div className="px-5 space-y-4 -mt-1">
        {/* Today's Appointments */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-bold text-foreground">Agenda</h3>
            <button onClick={() => navigate("/medico/agenda")} className="text-xs text-primary font-semibold">Ver todas</button>
          </div>
          {appointments.length === 0 ? (
            <div className="bg-card rounded-2xl p-4 border border-border shadow-card text-center">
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
                  className="bg-card rounded-2xl p-4 border border-border shadow-card"
                >
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <p className="text-sm font-bold text-foreground">{appt.specialty}</p>
                      <p className="text-xs text-muted-foreground">{appt.notes || appt.type}</p>
                    </div>
                    <span className="text-xs bg-secondary text-secondary-foreground px-2 py-0.5 rounded-full">{appt.type}</span>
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
          <h3 className="font-bold text-foreground mb-3">Triagens Recentes</h3>
          {triageReports.length === 0 ? (
            <div className="bg-card rounded-2xl p-4 border border-border shadow-card text-center">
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
                  className="bg-card rounded-2xl p-4 border border-border shadow-card flex items-center gap-3"
                >
                  <div className="w-10 h-10 bg-secondary rounded-xl flex items-center justify-center">
                    <FileText className="w-5 h-5 text-primary" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-bold text-foreground">{report.symptoms || "Sem sintomas"}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className={`text-xs font-semibold px-1.5 py-0.5 rounded-full ${urgencyColors[report.urgency_level] || "text-muted-foreground bg-secondary"}`}>
                        {report.urgency_level || "—"}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {new Date(report.created_at).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })}
                      </span>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-muted-foreground" />
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="h-4" />
    </MobileLayout>
  );
};

export default DoctorDashboard;
