import { useState, useEffect } from "react";
import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import MobileLayout from "@/components/MobileLayout";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";

const typeColors: Record<string, string> = {
  triage: "bg-primary",
  appointment: "bg-info",
  file: "bg-success",
};

const HealthTimeline = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const [triages, appts, files] = await Promise.all([
        supabase.from("triage_sessions").select("*").eq("patient_id", user.id).order("created_at", { ascending: false }).limit(20),
        supabase.from("appointments").select("*").eq("patient_id", user.id).order("appointment_date", { ascending: false }).limit(20),
        supabase.from("medical_files").select("*").eq("patient_id", user.id).order("created_at", { ascending: false }).limit(10),
      ]);

      const timeline: any[] = [];
      triages.data?.forEach(t => timeline.push({
        date: t.created_at,
        title: "Triagem IA concluída",
        desc: `Sintomas: ${t.symptoms || "N/A"} • Urgência: ${t.urgency_level || "—"}`,
        type: "triage",
      }));
      appts.data?.forEach(a => timeline.push({
        date: a.appointment_date,
        title: `Consulta - ${a.specialty}`,
        desc: `${a.type} • Status: ${a.status}${a.notes ? ` • ${a.notes}` : ""}`,
        type: "appointment",
      }));
      files.data?.forEach(f => timeline.push({
        date: f.created_at,
        title: `Arquivo: ${f.file_name}`,
        desc: f.description || f.file_type,
        type: "file",
      }));

      timeline.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      setEvents(timeline);
      setLoading(false);
    };
    load();
  }, [user]);

  return (
    <MobileLayout role="paciente" title="Histórico de Saúde">
      <div className="px-4 pt-4">
        {loading ? (
          <div className="flex justify-center py-12">
            <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        ) : events.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-sm text-muted-foreground">Nenhum registro de saúde encontrado.</p>
            <p className="text-xs text-muted-foreground mt-1">Faça uma triagem ou agende uma consulta para começar.</p>
          </div>
        ) : (
          <div className="space-y-0">
            {events.map((event, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.06 }}
                className="flex gap-4"
              >
                <div className="flex flex-col items-center">
                  <div className={`w-3.5 h-3.5 rounded-full ${typeColors[event.type] || "bg-muted"} ring-4 ring-background`} />
                  {i < events.length - 1 && <div className="w-0.5 flex-1 bg-border" />}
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
};

export default HealthTimeline;
