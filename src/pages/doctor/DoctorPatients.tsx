import { useState, useEffect } from "react";
import { User, Search, FileText, Activity, ChevronRight } from "lucide-react";
import { motion } from "framer-motion";
import MobileLayout from "@/components/MobileLayout";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";

interface Patient {
  id: string;
  name: string;
  email: string;
  avatar_url: string | null;
  lastVisit?: string;
  triageCount?: number;
}

const DoctorPatients = () => {
  const { user } = useAuth();
  const [patients, setPatients] = useState<Patient[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [patientTimeline, setPatientTimeline] = useState<any[]>([]);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      // Get unique patient IDs from doctor's appointments
      const { data: appts } = await supabase
        .from("appointments")
        .select("patient_id, appointment_date")
        .eq("doctor_id", user.id)
        .order("appointment_date", { ascending: false });

      if (!appts || appts.length === 0) {
        // Fallback: show all patients
        const { data: allPatientRoles } = await supabase
          .from("user_roles")
          .select("user_id")
          .eq("role", "paciente");

        if (allPatientRoles && allPatientRoles.length > 0) {
          const { data: profiles } = await supabase
            .from("profiles")
            .select("id, name, email, avatar_url")
            .in("id", allPatientRoles.map(r => r.user_id));

          if (profiles) {
            setPatients(profiles.map(p => ({
              id: p.id,
              name: p.name || p.email || "Paciente",
              email: p.email || "",
              avatar_url: p.avatar_url,
            })));
          }
        }
        setLoading(false);
        return;
      }

      const patientMap = new Map<string, string>();
      appts.forEach(a => {
        if (!patientMap.has(a.patient_id)) {
          patientMap.set(a.patient_id, a.appointment_date);
        }
      });

      const { data: profiles } = await supabase
        .from("profiles")
        .select("id, name, email, avatar_url")
        .in("id", Array.from(patientMap.keys()));

      if (profiles) {
        const patientList: Patient[] = profiles.map(p => ({
          id: p.id,
          name: p.name || p.email || "Paciente",
          email: p.email || "",
          avatar_url: p.avatar_url,
          lastVisit: patientMap.get(p.id),
        }));
        setPatients(patientList);
      }
      setLoading(false);
    };
    load();
  }, [user]);

  const loadTimeline = async (patientId: string) => {
    const [triages, appts] = await Promise.all([
      supabase.from("triage_sessions").select("*").eq("patient_id", patientId).order("created_at", { ascending: false }).limit(10),
      supabase.from("appointments").select("*").eq("patient_id", patientId).order("appointment_date", { ascending: false }).limit(10),
    ]);

    const events: any[] = [];
    triages.data?.forEach(t => events.push({
      date: t.created_at,
      title: "Triagem IA concluída",
      desc: `Sintomas: ${t.symptoms || "N/A"} • Urgência: ${t.urgency_level || "N/A"}`,
      type: "triage",
    }));
    appts.data?.forEach(a => events.push({
      date: a.appointment_date,
      title: `Consulta - ${a.specialty}`,
      desc: `${a.type} • ${a.status}${a.notes ? ` • ${a.notes}` : ""}`,
      type: "appointment",
    }));

    events.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    setPatientTimeline(events);
  };

  const filteredPatients = patients.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    p.email.toLowerCase().includes(search.toLowerCase())
  );

  const typeColors: Record<string, string> = {
    triage: "bg-primary",
    appointment: "bg-info",
  };

  if (selectedPatient) {
    return (
      <MobileLayout role="medico" title={`Paciente: ${selectedPatient.name}`}>
        <div className="px-4 pt-4">
          <button onClick={() => setSelectedPatient(null)} className="text-sm text-primary font-semibold mb-4 block">
            ← Voltar à lista
          </button>

          <div className="flex items-center gap-3 mb-6 bg-card rounded-2xl p-4 border border-border shadow-card">
            <div className="w-14 h-14 rounded-full bg-secondary flex items-center justify-center overflow-hidden flex-shrink-0">
              {selectedPatient.avatar_url ? (
                <img src={selectedPatient.avatar_url} alt="" className="w-full h-full object-cover" />
              ) : (
                <User className="w-6 h-6 text-primary" />
              )}
            </div>
            <div>
              <p className="text-base font-bold text-foreground">{selectedPatient.name}</p>
              <p className="text-xs text-muted-foreground">{selectedPatient.email}</p>
              {selectedPatient.lastVisit && (
                <p className="text-xs text-muted-foreground mt-0.5">
                  Última visita: {new Date(selectedPatient.lastVisit).toLocaleDateString("pt-BR")}
                </p>
              )}
            </div>
          </div>

          <h3 className="font-bold text-foreground mb-3">Histórico do Paciente</h3>

          {patientTimeline.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-sm text-muted-foreground">Nenhum registro encontrado</p>
            </div>
          ) : (
            <div className="space-y-0">
              {patientTimeline.map((event, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.06 }}
                  className="flex gap-4"
                >
                  <div className="flex flex-col items-center">
                    <div className={`w-3.5 h-3.5 rounded-full ${typeColors[event.type] || "bg-muted"} ring-4 ring-background`} />
                    {i < patientTimeline.length - 1 && <div className="w-0.5 flex-1 bg-border" />}
                  </div>
                  <div className="flex-1 pb-5">
                    <div className="bg-card rounded-xl p-4 border border-border shadow-card">
                      <div className="flex items-center justify-between mb-1">
                        <p className="text-sm font-bold text-foreground">{event.title}</p>
                        <span className="text-xs text-muted-foreground bg-secondary px-2 py-0.5 rounded-full">
                          {new Date(event.date).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground">{event.desc}</p>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
        <div className="h-4" />
      </MobileLayout>
    );
  }

  return (
    <MobileLayout role="medico" title="Meus Pacientes">
      <div className="px-4 pt-4">
        <div className="relative mb-4">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Buscar paciente..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10 h-11 rounded-xl bg-card border-border"
          />
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        ) : filteredPatients.length === 0 ? (
          <div className="text-center py-12">
            <User className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">Nenhum paciente encontrado</p>
          </div>
        ) : (
          <div className="space-y-2">
            {filteredPatients.map((p, i) => (
              <motion.button
                key={p.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                onClick={() => {
                  setSelectedPatient(p);
                  loadTimeline(p.id);
                }}
                className="w-full flex items-center gap-3 p-3 bg-card rounded-2xl border border-border shadow-card hover:shadow-elevated transition-shadow"
              >
                <div className="w-11 h-11 rounded-full bg-secondary flex items-center justify-center overflow-hidden flex-shrink-0">
                  {p.avatar_url ? (
                    <img src={p.avatar_url} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <User className="w-5 h-5 text-primary" />
                  )}
                </div>
                <div className="flex-1 text-left min-w-0">
                  <p className="text-sm font-bold text-foreground truncate">{p.name}</p>
                  <p className="text-xs text-muted-foreground truncate">{p.email}</p>
                  {p.lastVisit && (
                    <p className="text-[10px] text-muted-foreground">
                      Última visita: {new Date(p.lastVisit).toLocaleDateString("pt-BR")}
                    </p>
                  )}
                </div>
                <ChevronRight className="w-4 h-4 text-muted-foreground flex-shrink-0" />
              </motion.button>
            ))}
          </div>
        )}
      </div>
      <div className="h-4" />
    </MobileLayout>
  );
};

export default DoctorPatients;
