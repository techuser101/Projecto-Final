import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Users, Calendar, Activity, XCircle, LogOut, Stethoscope, User } from "lucide-react";
import { motion } from "framer-motion";
import MobileLayout from "@/components/MobileLayout";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";

const AdminDashboard = () => {
  const navigate = useNavigate();
  const { signOut } = useAuth();
  const [stats, setStats] = useState({ patients: 0, doctors: 0, appointments: 0, triages: 0 });
  const [recentAppointments, setRecentAppointments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const [patients, doctors, appts, triages] = await Promise.all([
        supabase.from("user_roles").select("user_id", { count: "exact", head: true }).eq("role", "paciente"),
        supabase.from("user_roles").select("user_id", { count: "exact", head: true }).eq("role", "medico"),
        supabase.from("appointments").select("*").order("created_at", { ascending: false }).limit(10),
        supabase.from("triage_sessions").select("id", { count: "exact", head: true }),
      ]);

      setStats({
        patients: patients.count || 0,
        doctors: doctors.count || 0,
        appointments: appts.data?.length || 0,
        triages: triages.count || 0,
      });

      if (appts.data && appts.data.length > 0) {
        const patientIds = [...new Set(appts.data.map(a => a.patient_id))];
        const { data: profiles } = await supabase.from("profiles").select("id, name").in("id", patientIds);
        const profileMap = new Map(profiles?.map(p => [p.id, p.name]) || []);

        setRecentAppointments(appts.data.map(a => ({
          ...a,
          patient_name: profileMap.get(a.patient_id) || "Paciente",
        })));
      }
      setLoading(false);
    };
    load();
  }, []);

  const handleLogout = async () => {
    await signOut();
    navigate("/");
  };

  const statCards = [
    { label: "Pacientes", value: String(stats.patients), icon: Users, color: "text-primary bg-secondary" },
    { label: "Médicos", value: String(stats.doctors), icon: Stethoscope, color: "text-info bg-info/10" },
    { label: "Consultas", value: String(stats.appointments), icon: Calendar, color: "text-success bg-success/10" },
    { label: "Triagens IA", value: String(stats.triages), icon: Activity, color: "text-warning bg-warning/10" },
  ];

  return (
    <MobileLayout role="admin">
      <div className="gradient-hero px-4 pt-6 pb-6">
        <div className="flex items-center justify-between mb-5">
          <div>
            <p className="text-sm text-muted-foreground">Painel Administrativo</p>
            <h1 className="text-2xl font-bold text-foreground">Global Diagnostic</h1>
          </div>
          <motion.button whileTap={{ scale: 0.9 }} onClick={handleLogout} className="p-2.5 bg-card rounded-xl shadow-card">
            <LogOut className="w-5 h-5 text-muted-foreground" />
          </motion.button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {statCards.map((stat, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08 }}
              className="bg-card rounded-xl p-4 shadow-card border border-border"
            >
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center mb-2 ${stat.color}`}>
                <stat.icon className="w-4 h-4" />
              </div>
              <p className="text-2xl font-bold text-foreground">{loading ? "..." : stat.value}</p>
              <p className="text-xs font-semibold text-foreground">{stat.label}</p>
            </motion.div>
          ))}
        </div>
      </div>

      <div className="px-4 space-y-4 -mt-1">
        <div>
          <h3 className="font-bold text-foreground mb-3">Consultas Recentes</h3>
          {loading ? (
            <div className="flex justify-center py-6">
              <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
          ) : recentAppointments.length === 0 ? (
            <div className="bg-card rounded-2xl p-4 border border-border shadow-card text-center">
              <p className="text-sm text-muted-foreground">Nenhuma consulta registrada</p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {recentAppointments.slice(0, 5).map((appt, i) => (
                <motion.div
                  key={appt.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.3 + i * 0.08 }}
                  className="bg-card rounded-2xl p-4 border border-border shadow-card"
                >
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <p className="text-sm font-bold text-foreground">{appt.patient_name}</p>
                      <p className="text-xs text-muted-foreground">{appt.specialty}</p>
                    </div>
                    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                      appt.status === "agendada" ? "bg-primary/10 text-primary" :
                      appt.status === "concluida" ? "bg-success/10 text-success" :
                      appt.status === "cancelada" ? "bg-destructive/10 text-destructive" :
                      "bg-secondary text-muted-foreground"
                    }`}>
                      {appt.status}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">
                      {new Date(appt.appointment_date).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}
                    </span>
                    <span className="text-xs bg-secondary text-secondary-foreground px-1.5 py-0.5 rounded-full">{appt.type}</span>
                  </div>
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

export default AdminDashboard;
