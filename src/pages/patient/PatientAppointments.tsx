import MobileLayout from "@/components/MobileLayout";
import { Calendar, Clock, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState } from "react";

const appointments = {
  upcoming: [
    { doctor: "Dr. Carlos Mendes", specialty: "Clínica Geral", date: "15 Mai", time: "10:00", type: "Presencial" },
    { doctor: "Dra. Ana Souza", specialty: "Otorrino", date: "20 Mai", time: "14:30", type: "Vídeo" },
  ],
  past: [
    { doctor: "Dr. Carlos Mendes", specialty: "Clínica Geral", date: "10 Mai", time: "10:00", type: "Presencial" },
    { doctor: "Dra. Juliana Lima", specialty: "Dermatologia", date: "28 Abr", time: "09:00", type: "Presencial" },
  ],
};

const PatientAppointments = () => {
  const [tab, setTab] = useState<"upcoming" | "past">("upcoming");

  return (
    <MobileLayout role="paciente" title="Minhas Consultas">
      <div className="px-4 pt-4">
        {/* Tabs */}
        <div className="flex bg-secondary rounded-xl p-1 mb-5">
          {(["upcoming", "past"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition-all ${
                tab === t ? "bg-card text-foreground shadow-card" : "text-muted-foreground"
              }`}
            >
              {t === "upcoming" ? "Próximas" : "Anteriores"}
            </button>
          ))}
        </div>

        <div className="space-y-3">
          {appointments[tab].map((appt, i) => (
            <div key={i} className="bg-card rounded-2xl p-4 border border-border shadow-card flex items-center gap-3">
              <div className="w-12 h-12 gradient-primary rounded-xl flex items-center justify-center flex-shrink-0">
                <Calendar className="w-5 h-5 text-primary-foreground" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-foreground truncate">{appt.doctor}</p>
                <p className="text-xs text-muted-foreground">{appt.specialty}</p>
                <div className="flex items-center gap-2 mt-1">
                  <Clock className="w-3 h-3 text-muted-foreground" />
                  <span className="text-xs text-muted-foreground">{appt.date}, {appt.time}</span>
                  <span className="text-xs bg-secondary text-secondary-foreground px-1.5 py-0.5 rounded-full">{appt.type}</span>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-muted-foreground flex-shrink-0" />
            </div>
          ))}
        </div>

        {tab === "upcoming" && (
          <Button className="w-full mt-5 h-12 rounded-xl gradient-primary text-primary-foreground font-semibold shadow-button">
            Agendar Nova Consulta
          </Button>
        )}
      </div>
    </MobileLayout>
  );
};

export default PatientAppointments;
