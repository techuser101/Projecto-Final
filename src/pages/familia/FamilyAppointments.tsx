import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faArrowRight,
  faCalendarDays,
  faCheck,
  faClock,
  faFilter,
  faPlus,
  faSpinner,
  faStethoscope,
  faUser,
  faVideo,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";
import { toast } from "sonner";

import MobileLayout from "@/components/MobileLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useLuxuryMotion } from "@/hooks/useLuxuryMotion";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import {
  createAppointmentNotifications,
  ensureAppointmentReminders,
  findAvailableDoctor,
  removeAppointmentReminders,
} from "@/lib/appointmentNotifications";
import { clinicSpecialties } from "@/content/clinic";

interface Dependent {
  id: string;
  name: string;
}

interface Appointment {
  id: string;
  patient_id: string;
  doctor_id: string | null;
  dependent_id: string | null;
  appointment_date: string;
  status: string;
  type: string;
  specialty: string;
  notes: string | null;
  doctor?: { name: string; avatar_url: string | null };
}

interface DoctorOption {
  id: string;
  name: string;
  avatar_url: string | null;
  specialty?: string;
}

const DEMO_DOCTORS: DoctorOption[] = [
  { id: "demo-manuel", name: "Manuel Costa", avatar_url: null, specialty: "Clínica Geral" },
  { id: "demo-sofia", name: "Sofia Mendes", avatar_url: null, specialty: "Pediatria" },
  { id: "demo-antonio", name: "António Baptista", avatar_url: null, specialty: "Cardiologia" },
  { id: "demo-isabel", name: "Isabel Ferreira", avatar_url: null, specialty: "Dermatologia" },
];

const statusColors: Record<string, string> = {
  agendada: "bg-[var(--color-primary-light)] text-[var(--color-primary)]",
  pendente: "bg-[rgba(234,179,8,0.1)] text-[rgb(202,138,4)]",
  confirmada: "bg-[rgba(37,99,235,0.1)] text-[var(--color-accent)]",
  realizada: "bg-[var(--color-surface-2)] text-[var(--color-text-3)]",
  concluída: "bg-[var(--color-success-light)] text-[var(--color-success)]",
  concluida: "bg-[var(--color-success-light)] text-[var(--color-success)]",
  cancelada: "bg-[rgba(233,123,98,0.1)] text-[hsl(var(--destructive))]",
};

function statusLabelPt(status: string): string {
  const s = status.toLowerCase();
  if (s === "agendada") return "Agendada";
  if (s === "pendente") return "Pendente";
  if (s === "confirmada") return "Confirmada";
  if (s === "realizada") return "Realizada";
  if (s === "concluída" || s === "concluida") return "Concluída";
  if (s === "cancelada") return "Cancelada";
  return status.charAt(0).toUpperCase() + status.slice(1);
}

function formatDate(iso: string) {
  const d = new Date(iso);
  const today = new Date();
  const cmp = new Date(d);
  today.setHours(0, 0, 0, 0);
  cmp.setHours(0, 0, 0, 0);
  const diff = (cmp.getTime() - today.getTime()) / 86400000;
  let prefix: string;
  if (diff === 0) prefix = "Hoje";
  else if (diff === 1) prefix = "Amanhã";
  else if (diff === -1) prefix = "Ontem";
  else prefix = d.toLocaleDateString("pt-PT", { day: "numeric", month: "short" });
  const time = d.toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit" });
  return { prefix, time };
}

function doctorDisplayName(name: string | undefined): string {
  if (!name) return "Equipa clínica";
  return name.startsWith("Dr.") || name.startsWith("Dra.") ? name : `Dr. ${name}`;
}

const FamilyAppointments = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const scopeRef = useRef<HTMLDivElement>(null!);
  useLuxuryMotion(scopeRef);

  const [dependents, setDependents] = useState<Dependent[]>([]);
  const [loadingDeps, setLoadingDeps] = useState(true);
  const [filterDep, setFilterDep] = useState<string | null>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);

  const [showBooking, setShowBooking] = useState(false);
  const [step, setStep] = useState(1);
  const [bookDependent, setBookDependent] = useState("");
  const [bookSpecialty, setBookSpecialty] = useState("");
  const [bookDoctorId, setBookDoctorId] = useState("");
  const [bookDate, setBookDate] = useState("");
  const [bookTime, setBookTime] = useState("");
  const [bookType, setBookType] = useState("Vídeo");
  const [bookNotes, setBookNotes] = useState("");
  const [booking, setBooking] = useState(false);
  const [doctors, setDoctors] = useState<DoctorOption[]>([]);
  const [loadingDoctors, setLoadingDoctors] = useState(false);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const stepTitles = ["Dependente", "Especialidade", "Médico", "Data", "Hora", "Confirmar"];

  const loadDependents = useCallback(async () => {
    if (!user) return;
    setLoadingDeps(true);
    const { data } = await supabase
      .from("dependents")
      .select("id, name")
      .eq("owner_id", user.id)
      .order("created_at", { ascending: true });
    if (data) setDependents(data as Dependent[]);
    setLoadingDeps(false);
  }, [user]);

  const loadAppointments = useCallback(async () => {
    if (!user) return;
    setLoading(true);

    const { data: deps } = await supabase
      .from("dependents")
      .select("id")
      .eq("owner_id", user.id);

    const depIds = (deps ?? []).map((d) => d.id);
    if (depIds.length === 0) {
      setAppointments([]);
      setLoading(false);
      return;
    }

    const targetIds = filterDep ? depIds.filter((id) => id === filterDep) : depIds;

    const { data, error } = await supabase
      .from("appointments")
      .select("*, doctor:profiles!doctor_id(name, avatar_url)")
      .in("dependent_id", targetIds)
      .order("appointment_date", { ascending: true });

    if (!error) {
      setAppointments((data as unknown as Appointment[]) ?? []);
    }
    setLoading(false);
  }, [user, filterDep]);

  useEffect(() => {
    loadDependents();
  }, [loadDependents]);

  useEffect(() => {
    if (!user) return;
    loadAppointments();
  }, [loadAppointments, user]);

  const loadDoctors = useCallback(async () => {
    setLoadingDoctors(true);
    const { data: roles } = await supabase.from("user_roles").select("user_id").eq("role", "medico");
    if (!roles?.length) {
      setDoctors(DEMO_DOCTORS);
      setLoadingDoctors(false);
      return;
    }
    const ids = roles.map((r) => r.user_id);
    const { data: profiles } = await supabase.from("profiles").select("id, name, avatar_url, specialty").in("id", ids);
    const doctorList: DoctorOption[] = profiles?.length
      ? profiles.map((p) => ({ id: p.id, name: p.name, avatar_url: p.avatar_url, specialty: p.specialty || "" }))
      : [...DEMO_DOCTORS];
    setDoctors(doctorList);
    setLoadingDoctors(false);
  }, []);

  useEffect(() => {
    if (showBooking && step === 3) void loadDoctors();
  }, [loadDoctors, showBooking, step]);

  const resetBooking = () => {
    setStep(1);
    setBookDependent("");
    setBookSpecialty("");
    setBookDoctorId("");
    setBookDate("");
    setBookTime("");
    setBookType("Vídeo");
    setBookNotes("");
  };

  const handleBook = async () => {
    if (!user || !bookDependent || !bookDate || !bookTime || !bookSpecialty) {
      toast.error("Preencha todos os campos obrigatórios.");
      return;
    }

    setBooking(true);
    const timePart = bookTime.split(":").slice(0, 2).join(":");
    const dateTime = new Date(`${bookDate}T${timePart}:00`).toISOString();

    const { count: existingCount } = await supabase
      .from("appointments")
      .select("id", { count: "exact", head: true })
      .eq("dependent_id", bookDependent)
      .eq("appointment_date", dateTime)
      .neq("status", "cancelada");

    if ((existingCount || 0) > 0) {
      toast.info("Já existe uma consulta para este dependente neste horário.");
      setBooking(false);
      return;
    }

    let doctorId = bookDoctorId.startsWith("demo-") ? null : bookDoctorId;
    if (!doctorId) {
      doctorId = await findAvailableDoctor(dateTime);
    }
    if (!doctorId) {
      toast.info("Sem médico disponível neste horário. Escolha outro horário.");
      setBooking(false);
      return;
    }

    const { data: inserted, error } = await supabase
      .from("appointments")
      .insert({
        patient_id: user.id,
        doctor_id: doctorId,
        dependent_id: bookDependent,
        appointment_date: dateTime,
        specialty: bookSpecialty,
        type: bookType,
        notes: bookNotes || null,
        status: "agendada",
      })
      .select("id")
      .single();

    if (error) {
      toast.error("Não foi possível agendar a consulta.");
      setBooking(false);
      return;
    }

    await createAppointmentNotifications({
      appointmentId: inserted.id,
      doctorId,
      patientId: user.id,
      specialty: bookSpecialty,
      appointmentDate: dateTime,
    });

    toast.success("Consulta agendada com sucesso.");
    setShowBooking(false);
    resetBooking();
    await loadAppointments();
    await ensureAppointmentReminders(user.id, "familia");
    setBooking(false);
  };

  const confirmCancel = async (appointment: Appointment) => {
    if (!user) return;
    setCancellingId(appointment.id);
    const { error } = await supabase
      .from("appointments")
      .update({ status: "cancelada" })
      .eq("id", appointment.id);

    if (error) {
      toast.error("Não foi possível cancelar a consulta.");
    } else {
      toast.success("Consulta cancelada.");
      await removeAppointmentReminders(appointment.id);
      await loadAppointments();
    }
    setCancellingId(null);
  };

  const calendarDays = useMemo(() => {
    return Array.from({ length: 28 }).map((_, index) => {
      const date = new Date();
      date.setDate(date.getDate() + index);
      const key = date.toISOString().slice(0, 10);
      return {
        key,
        day: date.getDate(),
        weekday: date.toLocaleDateString("pt-PT", { weekday: "short" }).slice(0, 3),
        disabled: false,
        isToday: index === 0,
      };
    });
  }, []);

  return (
    <MobileLayout role="familia" title="Consultas do agregado">
      <div ref={scopeRef} className="space-y-6">
        {/* Filter by dependent */}
        {!loadingDeps && dependents.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <FontAwesomeIcon icon={faFilter} className="h-4 w-4 text-[var(--color-text-3)]" />
            <button
              type="button"
              onClick={() => setFilterDep(null)}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                filterDep === null
                  ? "bg-[hsl(var(--primary-soft))] text-[hsl(var(--primary-strong))]"
                  : "bg-[var(--color-surface-2)] text-[var(--color-text-2)] hover:bg-[var(--color-border)]"
              }`}
            >
              Todos
            </button>
            {dependents.map((dep) => (
              <button
                key={dep.id}
                type="button"
                onClick={() => setFilterDep(dep.id)}
                className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                  filterDep === dep.id
                    ? "bg-[hsl(var(--primary-soft))] text-[hsl(var(--primary-strong))]"
                    : "bg-[var(--color-surface-2)] text-[var(--color-text-2)] hover:bg-[var(--color-border)]"
                }`}
              >
                {dep.name}
              </button>
            ))}
          </div>
        )}

        {/* Appointment list */}
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-24 animate-pulse rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-2)]" />
            ))}
          </div>
        ) : appointments.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-8 text-center">
            <FontAwesomeIcon icon={faCalendarDays} className="h-8 w-8 text-[var(--color-text-3)]" />
            <p className="text-sm text-[var(--color-text-2)]">Nenhuma consulta encontrada.</p>
            <Button
              size="sm"
              onClick={() => { resetBooking(); setShowBooking(true); }}
              data-hover-button
            >
              <span>Marcar consulta</span>
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/18" data-button-island>
                <FontAwesomeIcon icon={faArrowRight} className="h-4 w-4" />
              </span>
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            {appointments.map((apt) => {
              const { prefix, time } = formatDate(apt.appointment_date);
              const dep = dependents.find((d) => d.id === apt.dependent_id);
              return (
                <motion.div
                  key={apt.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex items-center gap-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 shadow-[var(--shadow-sm)] transition-shadow hover:shadow-[var(--shadow-md)]"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[hsl(var(--primary-soft))] text-[hsl(var(--primary-strong))]">
                    <FontAwesomeIcon icon={faStethoscope} className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-[var(--color-text)]">
                      {doctorDisplayName(apt.doctor?.name)}
                    </p>
                    <p className="text-xs text-[var(--color-text-3)]">{apt.specialty}</p>
                    <div className="mt-1 flex items-center gap-2 flex-wrap">
                      {dep && (
                        <>
                          <span className="text-xs font-medium text-[var(--color-text-2)]">{dep.name}</span>
                          <span className="text-[var(--color-text-3)]">&middot;</span>
                        </>
                      )}
                      <span className="text-xs text-[var(--color-text-2)]">
                        {prefix}, {time}
                      </span>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {apt.status !== "cancelada" && (
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={cancellingId === apt.id}
                        className="h-8 w-8 rounded-full p-0 text-[var(--color-text-3)] hover:bg-[rgba(233,123,98,0.1)] hover:text-[hsl(var(--destructive))]"
                        onClick={() => confirmCancel(apt)}
                      >
                        {cancellingId === apt.id ? (
                          <FontAwesomeIcon icon={faSpinner} className="h-4 w-4 animate-spin" />
                        ) : (
                          <FontAwesomeIcon icon={faXmark} className="h-4 w-4" />
                        )}
                      </Button>
                    )}
                    <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-[0.65rem] font-semibold uppercase tracking-wide ${statusColors[apt.status.toLowerCase()] || "bg-[var(--color-surface-2)] text-[var(--color-text-3)]"}`}>
                      {statusLabelPt(apt.status)}
                    </span>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}

        {/* Booking button */}
        {!loading && appointments.length > 0 && (
          <Button
            onClick={() => { resetBooking(); setShowBooking(true); }}
            data-hover-button
            className="w-full"
          >
            <span>Marcar consulta</span>
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/18" data-button-island>
              <FontAwesomeIcon icon={faPlus} className="h-4 w-4" />
            </span>
          </Button>
        )}
      </div>

      {/* Booking modal */}
      {showBooking && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center">
          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 28, stiffness: 300 }}
            className="flex w-full max-w-lg flex-col rounded-t-2xl bg-[var(--color-surface)] p-6 shadow-xl sm:rounded-2xl"
          >
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold text-[var(--color-text)]">Nova consulta</h2>
                <p className="text-xs text-[var(--color-text-2)]">Passo {step} de {stepTitles.length}: {stepTitles[step - 1]}</p>
              </div>
              <button
                type="button"
                onClick={() => setShowBooking(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--color-text-3)] hover:bg-[var(--color-surface-2)]"
              >
                <FontAwesomeIcon icon={faXmark} className="h-5 w-5" />
              </button>
            </div>

            {/* Step progress */}
            <div className="mb-6 flex gap-1">
              {stepTitles.map((_, i) => (
                <div
                  key={i}
                  className={`h-1.5 flex-1 rounded-full transition-colors ${
                    i < step ? "bg-[hsl(var(--primary))]" : "bg-[var(--color-surface-2)]"
                  }`}
                />
              ))}
            </div>

            {/* Step 1: Dependent */}
            {step === 1 && (
              <div className="space-y-3">
                <p className="text-sm font-medium text-[var(--color-text)]">Seleccione o dependente</p>
                {loadingDeps ? (
                  <FontAwesomeIcon icon={faSpinner} className="h-5 w-5 animate-spin text-[var(--color-text-3)]" />
                ) : dependents.length === 0 ? (
                  <p className="text-sm text-[var(--color-text-2)]">Nenhum dependente encontrado.</p>
                ) : (
                  dependents.map((dep) => (
                    <button
                      key={dep.id}
                      type="button"
                      onClick={() => { setBookDependent(dep.id); setStep(2); }}
                      className={`flex w-full items-center gap-3 rounded-xl border p-4 text-left transition-colors ${
                        bookDependent === dep.id
                          ? "border-[var(--color-primary)] bg-[hsl(var(--primary-soft))]"
                          : "border-[var(--color-border)] bg-[var(--color-surface)] hover:border-[var(--color-primary)]"
                      }`}
                    >
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[hsl(var(--primary-soft))] text-[hsl(var(--primary-strong))]">
                        <FontAwesomeIcon icon={faUser} className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-[var(--color-text)]">{dep.name}</p>
                      </div>
                      {bookDependent === dep.id && (
                        <FontAwesomeIcon icon={faCheck} className="ml-auto h-5 w-5 text-[var(--color-primary)]" />
                      )}
                    </button>
                  ))
                )}
              </div>
            )}

            {/* Step 2: Specialty */}
            {step === 2 && (
              <div className="space-y-3">
                <p className="text-sm font-medium text-[var(--color-text)]">Seleccione a especialidade</p>
                <div className="grid grid-cols-2 gap-3">
                  {clinicSpecialties.map((spec) => (
                    <button
                      key={spec}
                      type="button"
                      onClick={() => { setBookSpecialty(spec); setStep(3); }}
                      className={`rounded-xl border p-3 text-center text-sm transition-colors ${
                        bookSpecialty === spec
                          ? "border-[var(--color-primary)] bg-[hsl(var(--primary-soft))] text-[hsl(var(--primary-strong))]"
                          : "border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] hover:border-[var(--color-primary)]"
                      }`}
                    >
                      {spec}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Step 3: Doctor */}
            {step === 3 && (
              <div className="space-y-3">
                <p className="text-sm font-medium text-[var(--color-text)]">Seleccione o médico</p>
                {loadingDoctors ? (
                  <div className="flex items-center gap-2 text-[var(--color-text-2)]">
                    <FontAwesomeIcon icon={faSpinner} className="h-4 w-4 animate-spin" />
                    <span className="text-sm">A carregar médicos...</span>
                  </div>
                ) : (
                  <>
                    {doctors
                      .filter((d) => !bookSpecialty || d.specialty === bookSpecialty)
                      .map((doc) => (
                        <button
                          key={doc.id}
                          type="button"
                          onClick={() => { setBookDoctorId(doc.id); setStep(4); }}
                          className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition-colors ${
                            bookDoctorId === doc.id
                              ? "border-[var(--color-primary)] bg-[hsl(var(--primary-soft))]"
                              : "border-[var(--color-border)] bg-[var(--color-surface)] hover:border-[var(--color-primary)]"
                          }`}
                        >
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--color-surface-2)] text-[var(--color-text-2)]">
                            <FontAwesomeIcon icon={faUser} className="h-5 w-5" />
                          </div>
                          <div>
                            <p className="text-sm font-medium text-[var(--color-text)]">{doc.name}</p>
                            <p className="text-xs text-[var(--color-text-2)]">{doc.specialty}</p>
                          </div>
                        </button>
                      ))}
                    <p className="text-xs text-[var(--color-text-3)]">
                      Se nenhum médico aparecer, seleccione "Indiferente" e o sistema atribuirá automaticamente.
                    </p>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => { setBookDoctorId(""); setStep(4); }}
                      className="mt-2"
                    >
                      Indiferente
                    </Button>
                  </>
                )}
              </div>
            )}

            {/* Step 4: Date */}
            {step === 4 && (
              <div className="space-y-3">
                <p className="text-sm font-medium text-[var(--color-text)]">Seleccione o dia</p>
                <div className="grid grid-cols-7 gap-2">
                  {calendarDays.map((cal) => (
                    <button
                      key={cal.key}
                      type="button"
                      disabled={cal.disabled}
                      onClick={() => { setBookDate(cal.key); setStep(5); }}
                      className={`flex flex-col items-center rounded-lg p-2 text-xs transition-colors ${
                        bookDate === cal.key
                          ? "bg-[hsl(var(--primary))] text-white"
                          : cal.disabled
                            ? "text-[var(--color-text-3)] opacity-40"
                            : "bg-[var(--color-surface-2)] text-[var(--color-text)] hover:bg-[var(--color-border)]"
                      }`}
                    >
                      <span className="font-medium">{cal.weekday}</span>
                      <span className="text-sm font-semibold">{cal.day}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Step 5: Time */}
            {step === 5 && (
              <div className="space-y-3">
                <p className="text-sm font-medium text-[var(--color-text)]">Seleccione a hora</p>
                <div className="grid grid-cols-4 gap-2">
                  {Array.from({ length: 14 }).map((_, i) => {
                    const hour = 8 + i;
                    const hh = hour.toString().padStart(2, "0");
                    return (
                      <button
                        key={i}
                        type="button"
                        onClick={() => { setBookTime(`${hh}:00`); setStep(6); }}
                        className={`rounded-lg p-2 text-center text-sm transition-colors ${
                          bookTime === `${hh}:00`
                            ? "bg-[hsl(var(--primary))] text-white"
                            : "bg-[var(--color-surface-2)] text-[var(--color-text)] hover:bg-[var(--color-border)]"
                        }`}
                      >
                        {hh}:00
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Step 6: Confirm */}
            {step === 6 && (
              <div className="space-y-4">
                <p className="text-sm font-medium text-[var(--color-text)]">Confirmar detalhes</p>
                <div className="space-y-2 rounded-xl bg-[var(--color-surface-2)] p-4 text-sm">
                  <div className="flex justify-between">
                    <span className="text-[var(--color-text-2)]">Dependente</span>
                    <span className="font-medium text-[var(--color-text)]">
                      {dependents.find((d) => d.id === bookDependent)?.name}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--color-text-2)]">Especialidade</span>
                    <span className="font-medium text-[var(--color-text)]">{bookSpecialty}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--color-text-2)]">Médico</span>
                    <span className="font-medium text-[var(--color-text)]">
                      {bookDoctorId
                        ? doctors.find((d) => d.id === bookDoctorId)?.name || "Indiferente"
                        : "Indiferente (atribuição automática)"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--color-text-2)]">Data</span>
                    <span className="font-medium text-[var(--color-text)]">
                      {new Date(`${bookDate}T00:00:00`).toLocaleDateString("pt-PT", {
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                      })}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--color-text-2)]">Hora</span>
                    <span className="font-medium text-[var(--color-text)]">{bookTime}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--color-text-2)]">Tipo</span>
                    <span className="font-medium text-[var(--color-text)]">{bookType}</span>
                  </div>
                  <div className="relative mt-2">
                    <Input
                      value={bookNotes}
                      onChange={(e) => setBookNotes(e.target.value)}
                      placeholder="Notas (opcional)"
                      className="text-sm"
                    />
                  </div>
                </div>
                <Button
                  className="w-full"
                  onClick={handleBook}
                  disabled={booking}
                  data-hover-button
                >
                  {booking ? (
                    <FontAwesomeIcon icon={faSpinner} className="h-5 w-5 animate-spin" />
                  ) : (
                    <>
                      <span>Confirmar agendamento</span>
                      <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/18" data-button-island>
                        <FontAwesomeIcon icon={faCheck} className="h-4 w-4" />
                      </span>
                    </>
                  )}
                </Button>
              </div>
            )}

            {/* Navigation buttons */}
            <div className="mt-6 flex gap-3">
              {step > 1 && (
                <Button variant="outline" size="sm" onClick={() => setStep((s) => s - 1)} className="flex-1" data-hover-button>
                  <span>Voltar</span>
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[var(--color-border)]/20" data-button-island>
                    <FontAwesomeIcon icon={faArrowRight} className="h-4 w-4 rotate-180" />
                  </span>
                </Button>
              )}
              {step < 6 && (
                <Button size="sm" onClick={() => setStep((s) => s + 1)} disabled={step === 1 && !bookDependent || step === 2 && !bookSpecialty} className="flex-1" data-hover-button>
                  <span>Avançar</span>
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/18" data-button-island>
                    <FontAwesomeIcon icon={faArrowRight} className="h-4 w-4" />
                  </span>
                </Button>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </MobileLayout>
  );
};

export default FamilyAppointments;
