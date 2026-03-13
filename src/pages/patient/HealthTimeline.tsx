import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import MobileLayout from "@/components/MobileLayout";

const events = [
  { date: "12 Maio", title: "Triagem IA concluída", desc: "Sintomas: tosse e febre leve", type: "triage" },
  { date: "10 Maio", title: "Consulta realizada", desc: "Dr. Carlos Mendes - Clínica Geral", type: "appointment" },
  { date: "05 Maio", title: "Exame de sangue", desc: "Resultados normais", type: "exam" },
  { date: "02 Maio", title: "Medicamento prescrito", desc: "Amoxicilina 500mg - 7 dias", type: "medication" },
  { date: "28 Abr", title: "Triagem IA concluída", desc: "Sintomas: dor de garganta", type: "triage" },
  { date: "20 Abr", title: "Consulta realizada", desc: "Dra. Ana Souza - Otorrino", type: "appointment" },
  { date: "15 Abr", title: "Vacina aplicada", desc: "Gripe sazonal", type: "vaccine" },
];

const typeColors: Record<string, string> = {
  triage: "bg-primary",
  appointment: "bg-info",
  exam: "bg-success",
  medication: "bg-warning",
  vaccine: "bg-accent",
};

const HealthTimeline = () => {
  const navigate = useNavigate();

  return (
    <MobileLayout role="paciente">
      <div className="px-4 pt-4">
        <div className="flex items-center gap-3 mb-6">
          <motion.button whileTap={{ scale: 0.9 }} onClick={() => navigate(-1)} className="p-1.5">
            <ArrowLeft className="w-5 h-5 text-foreground" />
          </motion.button>
          <h1 className="text-xl font-bold text-foreground">Histórico de Saúde</h1>
        </div>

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
                <div className={`w-3.5 h-3.5 rounded-full ${typeColors[event.type]} ring-4 ring-background`} />
                {i < events.length - 1 && <div className="w-0.5 flex-1 bg-border" />}
              </div>
              <div className="flex-1 pb-6">
                <div className="bg-card rounded-xl p-4 border border-border shadow-card">
                  <div className="flex items-center justify-between mb-1">
                    <p className="text-sm font-bold text-foreground">{event.title}</p>
                    <span className="text-xs text-muted-foreground bg-secondary px-2 py-0.5 rounded-full">{event.date}</span>
                  </div>
                  <p className="text-xs text-muted-foreground">{event.desc}</p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </MobileLayout>
  );
};

export default HealthTimeline;
