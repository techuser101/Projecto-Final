import { useState, useEffect } from "react";
import { Calendar, Clock, ChevronRight, User } from "lucide-react";
import { motion } from "framer-motion";
import MobileLayout from "@/components/MobileLayout";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";

const DoctorSchedule = () => {
  const { user } = useAuth();
  const [tab, setTab] = useState<"today" | "upcoming" | "past">("today");
  const [appointments, setAppointments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const { data } = await supabase
        .from("appointments")
        .select("*")
        .eq("doctor_id", user.id)
        .order("appointment_date", { ascending: true });

      if (data) {
        // Enrich with patient names
        const patientIds = [...new Set(data.map(a => a.patient_id))];
        const { data: profiles } = await supabase
          .from("profiles")
          .select("id, name, avatar_url")
          .in("id", patientIds);

        const profileMap = new Map(profiles?.map(p => [p.id, p]) || []);
        const enriched = data.map(a => ({
          ...a,
          patient_name: profileMap.get(a.patient_id)?.name || "Paciente",
          patient_avatar: profileMap.get(a.patient_id)?.avatar_url,
        }));
        setAppointments(enriched);
      }
      setLoading(false);
    };
    load();
  }, [user]);

  const now = new Date();
  const todayStr = now.toISOString().slice(0, 10);

  const todayAppts = appointments.filter(a => a.appointment_date.slice(0, 10) === todayStr && a.status !== "cancelada");
  const upcomingAppts = appointments.filter(a => new Date(a.appointment_date) > now && a.appointment_date.slice(0, 10) !== todayStr && a.status !== "cancelada");
  const pastAppts = appointments.filter(a => new Date(a.appointment_date) < now && a.appointment_date.slice(0, 10) !== todayStr);

  const displayList = tab === "today" ? todayAppts : tab === "upcoming" ? upcomingAppts : pastAppts;

  return (
    <MobileLayout role="medico" title="Agenda Médica">
      <div className="px-4 pt-4">
        <div className="flex bg-secondary rounded-xl p-1 mb-5">
          {([
            { key: "today", label: "Hoje" },
            { key: "upcoming", label: "Próximas" },
            { key: "past", label: "Anteriores" },
          ] as const).map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition-all ${
                tab === t.key ? "bg-card text-foreground shadow-card" : "text-muted-foreground"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        ) : displayList.length === 0 ? (
          <div className="text-center py-12">
            <Calendar className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">
              {tab === "today" ? "Nenhuma consulta hoje" : tab === "upcoming" ? "Nenhuma consulta futura" : "Nenhuma consulta anterior"}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {displayList.map((appt, i) => (
              <motion.div
                key={appt.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.08 }}
                className="bg-card rounded-2xl p-4 border border-border shadow-card"
              >
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-full bg-secondary flex items-center justify-center flex-shrink-0 overflow-hidden">
                    {appt.patient_avatar ? (
                      <img src={appt.patient_avatar} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <User className="w-5 h-5 text-primary" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-foreground truncate">{appt.patient_name}</p>
                    <p className="text-xs text-muted-foreground">{appt.specialty} • {appt.type}</p>
                    <div className="flex items-center gap-1.5 mt-1">
                      <Clock className="w-3 h-3 text-muted-foreground" />
                      <span className="text-xs text-muted-foreground">
                        {new Date(appt.appointment_date).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })},{" "}
                        {new Date(appt.appointment_date).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
                      </span>
                    </div>
                  </div>
                  <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                    appt.status === "agendada" ? "bg-primary/10 text-primary" :
                    appt.status === "concluida" ? "bg-success/10 text-success" :
                    "bg-secondary text-muted-foreground"
                  }`}>
                    {appt.status}
                  </span>
                </div>
                {appt.notes && (
                  <p className="text-xs text-muted-foreground mt-2 pl-14">{appt.notes}</p>
                )}
              </motion.div>
            ))}
          </div>
        )}
      </div>
      <div className="h-4" />
    </MobileLayout>
  );
};

export default DoctorSchedule;
