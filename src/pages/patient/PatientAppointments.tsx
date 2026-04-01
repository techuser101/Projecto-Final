import { useState, useEffect } from "react";
import MobileLayout from "@/components/MobileLayout";
import { Calendar, Clock, Plus, X, ChevronRight, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface Appointment {
  id: string;
  doctor_id: string | null;
  appointment_date: string;
  status: string;
  type: string;
  specialty: string;
  notes: string | null;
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

  // Booking wizard
  const [step, setStep] = useState(1);
  const [bookSpecialty, setBookSpecialty] = useState("");
  const [bookDate, setBookDate] = useState("");
  const [bookTime, setBookTime] = useState("");
  const [bookType, setBookType] = useState("Presencial");
  const [bookNotes, setBookNotes] = useState("");
  const [booking, setBooking] = useState(false);

  const timeSlots = ["08:00", "08:30", "09:00", "09:30", "10:00", "10:30", "11:00", "14:00", "14:30", "15:00", "15:30", "16:00"];

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const { data } = await supabase.from("appointments").select("*").eq("patient_id", user.id).order("appointment_date", { ascending: true });
      if (data) setAppointments(data);
      setLoading(false);
    };
    load();
  }, [user]);

  const resetBooking = () => {
    setStep(1); setBookSpecialty(""); setBookDate(""); setBookTime(""); setBookType("Presencial"); setBookNotes("");
  };

  const handleBook = async () => {
    if (!user || !bookDate || !bookTime || !bookSpecialty) {
      toast.error("Preencha todos os campos obrigatórios");
      return;
    }
    setBooking(true);
    const dateTime = `${bookDate}T${bookTime}:00`;
    const { error } = await supabase.from("appointments").insert({
      patient_id: user.id, appointment_date: dateTime, specialty: bookSpecialty,
      type: bookType, notes: bookNotes || null, status: "agendada",
    });
    if (error) {
      toast.error("Erro ao agendar consulta");
    } else {
      toast.success("Consulta agendada com sucesso!");
      setShowBooking(false);
      resetBooking();
      const { data } = await supabase.from("appointments").select("*").eq("patient_id", user.id).order("appointment_date", { ascending: true });
      if (data) setAppointments(data);
    }
    setBooking(false);
  };

  const now = new Date();
  const upcoming = appointments.filter(a => new Date(a.appointment_date) >= now && a.status !== "cancelada");
  const past = appointments.filter(a => new Date(a.appointment_date) < now || a.status === "cancelada");
  const displayList = tab === "upcoming" ? upcoming : past;

  const statusBadge: Record<string, string> = {
    agendada: "bg-primary/10 text-primary",
    concluida: "bg-success/10 text-success",
    cancelada: "bg-destructive/10 text-destructive",
  };

  return (
    <MobileLayout role="paciente" title="Consultas">
      <div className="px-4 pt-4 pb-6">
        {/* Tabs */}
        <div className="flex bg-secondary rounded-lg p-0.5 mb-5">
          {(["upcoming", "past"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`flex-1 py-2 rounded-md text-sm font-medium transition-all ${
                tab === t ? "bg-card text-foreground shadow-card" : "text-muted-foreground"
              }`}
            >
              {t === "upcoming" ? "Próximas" : "Anteriores"}
            </button>
          ))}
        </div>

        {/* List */}
        {loading ? (
          <div className="flex justify-center py-12">
            <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        ) : displayList.length === 0 ? (
          <div className="text-center py-12">
            <Calendar className="w-10 h-10 text-muted-foreground/20 mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">
              {tab === "upcoming" ? "Nenhuma consulta agendada" : "Nenhuma consulta anterior"}
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {displayList.map((appt, i) => (
              <motion.div
                key={appt.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                className="bg-card rounded-xl p-3.5 border border-border shadow-card flex items-center gap-3"
              >
                <div className="w-10 h-10 rounded-lg bg-accent flex items-center justify-center flex-shrink-0">
                  <Calendar className="w-4 h-4 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-foreground truncate">{appt.specialty}</p>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <Clock className="w-3 h-3 text-muted-foreground" />
                    <span className="text-xs text-muted-foreground">
                      {new Date(appt.appointment_date).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })},{" "}
                      {new Date(appt.appointment_date).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
                    </span>
                  </div>
                </div>
                <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${statusBadge[appt.status] || "bg-secondary text-muted-foreground"}`}>
                  {appt.status}
                </span>
              </motion.div>
            ))}
          </div>
        )}

        {tab === "upcoming" && (
          <Button
            onClick={() => { setShowBooking(true); resetBooking(); }}
            className="w-full mt-5 h-11 rounded-xl gradient-primary text-primary-foreground font-semibold text-sm shadow-button"
          >
            <Plus className="w-4 h-4 mr-2" /> Agendar Nova Consulta
          </Button>
        )}
      </div>

      {/* Booking Wizard Modal */}
      <AnimatePresence>
        {showBooking && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 bg-foreground/30 backdrop-blur-sm flex items-end justify-center" onClick={() => setShowBooking(false)}>
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg bg-card rounded-t-2xl p-5 max-h-[85vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-display font-bold text-foreground">Agendar Consulta</h3>
                <button onClick={() => setShowBooking(false)}><X className="w-5 h-5 text-muted-foreground" /></button>
              </div>

              {/* Step indicator */}
              <div className="flex items-center gap-1 mb-5">
                {[1, 2, 3, 4].map((s) => (
                  <div key={s} className={`flex-1 h-1 rounded-full transition-colors ${s <= step ? "bg-primary" : "bg-border"}`} />
                ))}
              </div>

              {/* Step 1: Specialty */}
              {step === 1 && (
                <div className="space-y-2">
                  <p className="text-sm font-semibold text-foreground mb-3">1. Escolha a especialidade</p>
                  {specialties.map((s) => (
                    <button
                      key={s}
                      onClick={() => { setBookSpecialty(s); setStep(2); }}
                      className={`w-full text-left p-3 rounded-xl border transition-all text-sm ${
                        bookSpecialty === s ? "border-primary bg-accent text-foreground font-medium" : "border-border bg-card text-foreground hover:bg-secondary"
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              )}

              {/* Step 2: Date */}
              {step === 2 && (
                <div className="space-y-3">
                  <p className="text-sm font-semibold text-foreground mb-3">2. Escolha a data</p>
                  <Input type="date" value={bookDate} onChange={(e) => setBookDate(e.target.value)} min={new Date().toISOString().slice(0, 10)} className="h-11 rounded-xl bg-secondary border-0" />
                  <div className="flex gap-2">
                    <Button variant="outline" onClick={() => setStep(1)} className="flex-1 rounded-xl">Voltar</Button>
                    <Button onClick={() => { if (!bookDate) { toast.error("Selecione uma data"); return; } setStep(3); }} className="flex-1 rounded-xl gradient-primary text-primary-foreground">Próximo</Button>
                  </div>
                </div>
              )}

              {/* Step 3: Time */}
              {step === 3 && (
                <div className="space-y-3">
                  <p className="text-sm font-semibold text-foreground mb-3">3. Escolha o horário</p>
                  <div className="grid grid-cols-3 gap-2">
                    {timeSlots.map((t) => (
                      <button
                        key={t}
                        onClick={() => setBookTime(t)}
                        className={`py-2.5 rounded-xl text-sm font-medium transition-all ${
                          bookTime === t ? "gradient-primary text-primary-foreground shadow-button" : "bg-secondary text-foreground hover:bg-accent"
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                  <div className="flex gap-2 mt-2">
                    <Button variant="outline" onClick={() => setStep(2)} className="flex-1 rounded-xl">Voltar</Button>
                    <Button onClick={() => { if (!bookTime) { toast.error("Selecione um horário"); return; } setStep(4); }} className="flex-1 rounded-xl gradient-primary text-primary-foreground">Próximo</Button>
                  </div>
                </div>
              )}

              {/* Step 4: Confirm */}
              {step === 4 && (
                <div className="space-y-4">
                  <p className="text-sm font-semibold text-foreground mb-3">4. Confirmar agendamento</p>
                  <div className="bg-secondary/60 rounded-xl p-4 space-y-2">
                    <div className="flex justify-between"><span className="text-xs text-muted-foreground">Especialidade</span><span className="text-xs font-semibold text-foreground">{bookSpecialty}</span></div>
                    <div className="flex justify-between"><span className="text-xs text-muted-foreground">Data</span><span className="text-xs font-semibold text-foreground">{bookDate}</span></div>
                    <div className="flex justify-between"><span className="text-xs text-muted-foreground">Horário</span><span className="text-xs font-semibold text-foreground">{bookTime}</span></div>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-muted-foreground mb-1 block">Tipo</label>
                    <div className="grid grid-cols-2 gap-2">
                      {["Presencial", "Vídeo"].map(t => (
                        <button key={t} onClick={() => setBookType(t)} className={`py-2 rounded-xl text-sm font-medium transition-all ${bookType === t ? "gradient-primary text-primary-foreground" : "bg-secondary text-muted-foreground"}`}>{t}</button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-muted-foreground mb-1 block">Observações (opcional)</label>
                    <Input placeholder="Descreva seus sintomas..." value={bookNotes} onChange={(e) => setBookNotes(e.target.value)} className="h-10 rounded-xl bg-secondary border-0 text-sm" />
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" onClick={() => setStep(3)} className="flex-1 rounded-xl">Voltar</Button>
                    <Button onClick={handleBook} disabled={booking} className="flex-1 rounded-xl gradient-primary text-primary-foreground shadow-button">
                      {booking ? <div className="w-4 h-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" /> : (
                        <span className="flex items-center gap-1"><CheckCircle className="w-4 h-4" /> Confirmar</span>
                      )}
                    </Button>
                  </div>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </MobileLayout>
  );
};

export default PatientAppointments;
