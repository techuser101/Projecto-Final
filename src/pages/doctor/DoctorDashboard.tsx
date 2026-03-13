import { useNavigate } from "react-router-dom";
import {
  Calendar, Users, FileText, MessageCircle, Clock,
  ChevronRight, LogOut, Activity
} from "lucide-react";
import { motion } from "framer-motion";
import MobileLayout from "@/components/MobileLayout";
import doctorMale from "@/assets/doctor-male.jpg";

const todayAppointments = [
  { patient: "Maria Silva", time: "10:00", problem: "Tosse e febre", urgency: "Moderado", hasTriageReport: true },
  { patient: "João Santos", time: "11:30", problem: "Dor lombar", urgency: "Baixo", hasTriageReport: true },
  { patient: "Ana Costa", time: "14:00", problem: "Check-up anual", urgency: "Baixo", hasTriageReport: false },
];

const urgencyColors: Record<string, string> = {
  Alto: "text-emergency bg-emergency/10",
  Moderado: "text-warning bg-warning/10",
  Baixo: "text-success bg-success/10",
};

const DoctorDashboard = () => {
  const navigate = useNavigate();

  return (
    <MobileLayout role="medico">
      {/* Header */}
      <div className="gradient-hero px-4 pt-6 pb-6">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl overflow-hidden border-2 border-primary/20">
              <img src={doctorMale} alt="Dr. Carlos" className="w-full h-full object-cover" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Bom dia,</p>
              <h1 className="text-xl font-bold text-foreground">Dr. Carlos Mendes</h1>
              <p className="text-xs text-primary font-semibold">Global Diagnostic • De Plantão</p>
            </div>
          </div>
          <motion.button
            whileTap={{ scale: 0.9 }}
            onClick={() => navigate("/")}
            className="p-2.5 bg-card rounded-xl shadow-card"
          >
            <LogOut className="w-5 h-5 text-muted-foreground" />
          </motion.button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: "Total Pacientes", value: "8", icon: Users },
            { label: "Consultas Hoje", value: "3", icon: Calendar },
            { label: "Triagens IA", value: "5", icon: Activity },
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

      <div className="px-4 space-y-4 -mt-1">
        {/* Today's Appointments */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-bold text-foreground">Agenda de Hoje</h3>
            <button className="text-xs text-primary font-semibold">Ver todas</button>
          </div>
          <div className="space-y-2.5">
            {todayAppointments.map((appt, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.2 + i * 0.08 }}
                className="bg-card rounded-2xl p-4 border border-border shadow-card"
              >
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <p className="text-sm font-bold text-foreground">{appt.patient}</p>
                    <p className="text-xs text-muted-foreground">{appt.problem}</p>
                  </div>
                  <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${urgencyColors[appt.urgency]}`}>
                    {appt.urgency}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-muted-foreground">
                    <Clock className="w-3.5 h-3.5" />
                    <span className="text-xs">{appt.time}</span>
                  </div>
                  <div className="flex gap-2">
                    {appt.hasTriageReport && (
                      <button className="text-xs text-primary font-medium flex items-center gap-1">
                        <FileText className="w-3.5 h-3.5" /> Triagem IA
                      </button>
                    )}
                    <button className="text-xs text-muted-foreground flex items-center gap-1">
                      <MessageCircle className="w-3.5 h-3.5" /> Chat
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Recent Triage Reports */}
        <div>
          <h3 className="font-bold text-foreground mb-3">Relatórios de Triagem Recentes</h3>
          <div className="space-y-2.5">
            {[
              { patient: "Maria Silva", symptoms: "Tosse, febre leve", urgency: "Moderado", date: "Hoje, 09:30" },
              { patient: "João Santos", symptoms: "Dor lombar, rigidez", urgency: "Baixo", date: "Ontem, 18:00" },
            ].map((report, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.4 + i * 0.08 }}
                className="bg-card rounded-2xl p-4 border border-border shadow-card flex items-center gap-3"
              >
                <div className="w-10 h-10 bg-secondary rounded-xl flex items-center justify-center">
                  <FileText className="w-5 h-5 text-primary" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-bold text-foreground">{report.patient}</p>
                  <p className="text-xs text-muted-foreground">{report.symptoms}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <span className={`text-xs font-semibold px-1.5 py-0.5 rounded-full ${urgencyColors[report.urgency]}`}>
                      {report.urgency}
                    </span>
                    <span className="text-xs text-muted-foreground">{report.date}</span>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-muted-foreground" />
              </motion.div>
            ))}
          </div>
        </div>
      </div>

      <div className="h-4" />
    </MobileLayout>
  );
};

export default DoctorDashboard;
