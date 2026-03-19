import { useState, useEffect } from "react";
import MobileLayout from "@/components/MobileLayout";
import { Calendar, Clock, ChevronRight, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import doctorMale from "@/assets/doctor-male.jpg";
import doctorFemale from "@/assets/doctor-female.jpg";

interface Appointment {
  id: string;
  doctor_id: string | null;
  appointment_date: string;
  status: string;
  type: string;
  specialty: string;
  notes: string | null;
  doctor_name?: string;
}

const specialties = [
  "Clínica Geral", "Cardiologia", "Dermatologia", "Otorrinolaringologia",
  "Pediatria", "Oftalmologia", "Ortopedia", "Ginecologia",
];

const PatientAppointments = () => {
  const { user } = useAuth();
  const [tab, setTab] = useState<"upcoming" | "past">("upcoming");
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [showBooking, setShowBooking] = useState(false);

  // Booking form
  const [bookSpecialty, setBookSpecialty] = useState("Clínica Geral");
  const [bookDate, setBookDate] = useState("");
  const [bookTime, setBookTime] = useState("09:00");
  const [bookType, setBookType] = useState("Presencial");
  const [bookNotes, setBookNotes] = useState("");
  const [booking, setBooking] = useState(false);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const { data } = await supabase
        .from("appointments")
        .select("*")
        .eq("patient_id", user.id)
        .order("appointment_date", { ascending: true });
      if (data) setAppointments(data);
      setLoading(false);
    };
    load();
  }, [user]);

  const handleBook = async () => {
    if (!user || !bookDate || !bookTime) {
      toast.error("Selecione data e horário");
      return;
    }
    setBooking(true);
    const dateTime = `${bookDate}T${bookTime}:00`;
    const { error } = await supabase.from("appointments").insert({
      patient_id: user.id,
      appointment_date: dateTime,
      specialty: bookSpecialty,
      type: bookType,
      notes: bookNotes || null,
      status: "agendada",
    });
    if (error) {
      toast.error("Erro ao agendar consulta");
    } else {
      toast.success("Consulta agendada com sucesso!");
      setShowBooking(false);
      // Refresh
      const { data } = await supabase
        .from("appointments")
        .select("*")
        .eq("patient_id", user.id)
        .order("appointment_date", { ascending: true });
      if (data) setAppointments(data);
    }
    setBooking(false);
  };

  const now = new Date();
  const upcoming = appointments.filter(a => new Date(a.appointment_date) >= now && a.status !== "cancelada");
  const past = appointments.filter(a => new Date(a.appointment_date) < now || a.status === "cancelada");
  const displayList = tab === "upcoming" ? upcoming : past;

  const formatDate = (d: string) => {
    const date = new Date(d);
    return date.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });
  };
  const formatTime = (d: string) => {
    const date = new Date(d);
    return date.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  };

  return (
    <MobileLayout role="paciente" title="Minhas Consultas">
      <div className="px-4 pt-4">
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

        {loading ? (
          <div className="flex justify-center py-12">
            <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        ) : displayList.length === 0 ? (
          <div className="text-center py-12">
            <Calendar className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">
              {tab === "upcoming" ? "Nenhuma consulta agendada" : "Nenhuma consulta anterior"}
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
                className="bg-card rounded-2xl p-4 border border-border shadow-card flex items-center gap-3"
              >
                <div className="w-12 h-12 rounded-xl overflow-hidden flex-shrink-0 bg-secondary flex items-center justify-center">
                  <Calendar className="w-5 h-5 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-foreground truncate">{appt.specialty}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <Clock className="w-3 h-3 text-muted-foreground" />
                    <span className="text-xs text-muted-foreground">{formatDate(appt.appointment_date)}, {formatTime(appt.appointment_date)}</span>
                    <span className="text-xs bg-secondary text-secondary-foreground px-1.5 py-0.5 rounded-full">{appt.type}</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">Status: {appt.status}</p>
                </div>
                <ChevronRight className="w-4 h-4 text-muted-foreground flex-shrink-0" />
              </motion.div>
            ))}
          </div>
        )}

        {tab === "upcoming" && (
          <motion.div whileTap={{ scale: 0.98 }}>
            <Button
              onClick={() => setShowBooking(true)}
              className="w-full mt-5 h-12 rounded-xl gradient-primary text-primary-foreground font-semibold shadow-button"
            >
              <Plus className="w-4 h-4 mr-2" /> Agendar Nova Consulta
            </Button>
          </motion.div>
        )}
      </div>

      {/* Booking Modal */}
      <AnimatePresence>
        {showBooking && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-foreground/40 flex items-end justify-center"
            onClick={() => setShowBooking(false)}
          >
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg bg-card rounded-t-3xl p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold text-foreground">Agendar Consulta</h3>
                <button onClick={() => setShowBooking(false)}>
                  <X className="w-5 h-5 text-muted-foreground" />
                </button>
              </div>

              <div>
                <label className="text-xs font-semibold text-muted-foreground mb-1 block">Especialidade</label>
                <select
                  value={bookSpecialty}
                  onChange={(e) => setBookSpecialty(e.target.value)}
                  className="w-full h-11 rounded-xl bg-secondary border-0 px-3 text-sm text-foreground"
                >
                  {specialties.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-muted-foreground mb-1 block">Data</label>
                  <Input type="date" value={bookDate} onChange={(e) => setBookDate(e.target.value)} className="h-11 rounded-xl bg-secondary border-0" />
                </div>
                <div>
                  <label className="text-xs font-semibold text-muted-foreground mb-1 block">Horário</label>
                  <Input type="time" value={bookTime} onChange={(e) => setBookTime(e.target.value)} className="h-11 rounded-xl bg-secondary border-0" />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-muted-foreground mb-1 block">Tipo</label>
                <div className="grid grid-cols-2 gap-2">
                  {["Presencial", "Vídeo"].map(t => (
                    <button
                      key={t}
                      onClick={() => setBookType(t)}
                      className={`py-2.5 rounded-xl text-sm font-semibold transition-all ${
                        bookType === t ? "gradient-primary text-primary-foreground" : "bg-secondary text-muted-foreground"
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-muted-foreground mb-1 block">Observações (opcional)</label>
                <Input placeholder="Descreva seus sintomas..." value={bookNotes} onChange={(e) => setBookNotes(e.target.value)} className="h-11 rounded-xl bg-secondary border-0" />
              </div>

              <Button
                onClick={handleBook}
                disabled={booking}
                className="w-full h-12 rounded-xl gradient-primary text-primary-foreground font-semibold shadow-button"
              >
                {booking ? <div className="w-5 h-5 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" /> : "Confirmar Agendamento"}
              </Button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </MobileLayout>
  );
};

export default PatientAppointments;
