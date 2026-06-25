import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faArrowLeft,
  faArrowRight,
  faCalendarDays,
  faCheck,
  faClock,
  faPlus,
  faSpinner,
  faStethoscope,
  faUser,
  faVideo,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";
import { toast } from "sonner";

import EmptyState from "@/components/EmptyState";
import GlowingCard from "@/components/GlowingCard";
import GradientButton from "@/components/GradientButton";
import MobileLayout from "@/components/MobileLayout";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useLuxuryMotion } from "@/hooks/useLuxuryMotion";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { clinicSpecialties } from "@/content/clinic";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import {
  createAppointmentNotifications,
  ensureAppointmentReminders,
  findAvailableDoctor,
  removeAppointmentReminders,
} from "@/lib/appointmentNotifications";
import { cn } from "@/lib/utils";

const JOIN_LEAD_MS = 15 * 60 * 1000;
const JOIN_TAIL_MS = 90 * 60 * 1000;
const BOOKING_STEPS = 5;

const DEMO_DOCTORS = [
  { id: "demo-manuel", name: "Manuel Costa", avatar_url: null as string | null, specialty: "Clínica Geral" },
  { id: "demo-sofia", name: "Sofia Mendes", avatar_url: null, specialty: "Pediatria" },
  { id: "demo-antonio", name: "António Baptista", avatar_url: null, specialty: "Cardiologia" },
  { id: "demo-isabel", name: "Isabel Ferreira", avatar_url: null, specialty: "Dermatologia" },
] as const;

type TabKey = "upcoming" | "past" | "cancelled";

interface Appointment {
  id: string;
  doctor_id: string | null;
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

function isTeleconsulta(type: string | null | undefined): boolean {
  const t = (type || "").toLowerCase();
  return /tele|vídeo|video/.test(t);
}

function canEnterConsultation(iso: string): boolean {
  const start = new Date(iso).getTime();
  const now = Date.now();
  return now >= start - JOIN_LEAD_MS && now <= start + JOIN_TAIL_MS;
}

function statusBadgeClasses(status: string): string {
  const s = status.toLowerCase();
  if (s === "cancelada") return "bg-[var(--color-surface-2)] text-[var(--color-text-2)]";
  if (s === "concluída" || s === "concluida") return "bg-[var(--color-success-light)] text-[var(--color-success)]";
  return "bg-[var(--color-primary-light)] text-[var(--color-primary)]";
}

function statusLabelPt(status: string): string {
  const s = status.toLowerCase();
  if (s === "agendada") return "Agendada";
  if (s === "cancelada") return "Cancelada";
  if (s === "concluída" || s === "concluida") return "Concluída";
  return status.charAt(0).toUpperCase() + status.slice(1);
}

function formatAppointmentDate(iso: string): { date: string; time: string } {
  const d = new Date(iso);
  return {
    date: d.toLocaleDateString("pt-PT", { day: "numeric", month: "short", year: "numeric" }),
    time: d.toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit" }),
  };
}

function doctorDisplayName(name: string | undefined): string {
  if (!name) return "Equipa clínica";
  return name.startsWith("Dr.") || name.startsWith("Dra.") ? name : `Dr. ${name}`;
}

function AppointmentCard({
  appointment,
  showActions,
  onJoin,
  onCancel,
  cancelling,
}: {
  appointment: Appointment;
  showActions: boolean;
  onJoin: () => void;
  onCancel: () => void;
  cancelling: boolean;
}) {
  const { date, time } = formatAppointmentDate(appointment.appointment_date);
  const tele = isTeleconsulta(appointment.type);
  const joinAllowed = tele && canEnterConsultation(appointment.appointment_date);
  const isUpcoming = showActions && appointment.status.toLowerCase() !== "cancelada";

  return (
    <GlowingCard as="article">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className="flex gap-4"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.2 }}
          className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[var(--color-surface-2)]"
        >
          {appointment.doctor?.avatar_url ? (
            <img
              src={appointment.doctor.avatar_url}
              alt=""
              className="h-full w-full object-cover"
            />
          ) : (
            <FontAwesomeIcon icon={faUser} className="h-7 w-7 text-[var(--color-text-3)]" aria-hidden />
          )}
        </motion.div>

        <div className="min-w-0 flex-1">
          <h3 className="text-lg font-medium text-[var(--color-text)]">
            {doctorDisplayName(appointment.doctor?.name)}
          </h3>
          <p className="text-sm text-[var(--color-text-2)]">{appointment.specialty}</p>

          <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-[var(--color-text-2)]">
            <span className="inline-flex items-center gap-1.5">
              <FontAwesomeIcon icon={faCalendarDays} className="h-4 w-4 text-[var(--color-primary)]" aria-hidden />
              {date}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <FontAwesomeIcon icon={faClock} className="h-4 w-4 text-[var(--color-primary)]" aria-hidden />
              {time}
            </span>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            {tele ? (
              <span className="inline-flex rounded-full bg-[var(--color-primary-light)] px-3 py-1 text-xs font-medium text-[var(--color-primary)]">
                Teleconsulta
              </span>
            ) : (
              <span className="inline-flex rounded-full bg-[var(--color-surface-2)] px-3 py-1 text-xs font-medium text-[var(--color-text-2)]">
                {appointment.type || "Presencial"}
              </span>
            )}
            <span className={cn("inline-flex rounded-full px-3 py-1 text-xs font-medium", statusBadgeClasses(appointment.status))}>
              {statusLabelPt(appointment.status)}
            </span>
          </div>

          {isUpcoming ? (
            <div className="mt-4 flex flex-wrap gap-3">
              {tele ? (
                joinAllowed ? (
                  <GradientButton
                    height="40px"
                    onClick={onJoin}
                  >
                    <FontAwesomeIcon icon={faVideo} className="mr-2 h-4 w-4" aria-hidden />
                    Entrar na consulta
                  </GradientButton>
                ) : (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span className="inline-flex">
                        <GradientButton
                          disabled
                          height="40px"
                        >
                          <FontAwesomeIcon icon={faVideo} className="mr-2 h-4 w-4" aria-hidden />
                          Entrar na consulta
                        </GradientButton>
                      </span>
                    </TooltipTrigger>
                    <TooltipContent side="top" className="max-w-[240px] text-xs">
                      Disponível 15 minutos antes da hora da consulta.
                    </TooltipContent>
                  </Tooltip>
                )
              ) : null}
              <Button
                type="button"
                variant="outline"
                disabled={cancelling}
                className="h-10 rounded-lg border-[var(--color-border-strong)] bg-transparent text-sm font-medium text-[var(--color-danger)] hover:bg-[var(--color-danger-light)]"
                onClick={onCancel}
                data-hover-button
              >
                {cancelling ? (
                  <FontAwesomeIcon icon={faSpinner} className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    <span>Cancelar</span>
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[var(--color-danger)]/12 text-[var(--color-danger)]" data-button-island>
                      <FontAwesomeIcon icon={faXmark} className="h-4 w-4" />
                    </span>
                  </>
                )}
              </Button>
            </div>
          ) : null}
      </div>
    </motion.div>
    </GlowingCard>
  );
}

const PatientAppointments = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const scopeRef = useRef<HTMLDivElement>(null!);
  useLuxuryMotion(scopeRef);

  const [tab, setTab] = useState<TabKey>("upcoming");
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [showBooking, setShowBooking] = useState(false);
  const [step, setStep] = useState(1);
  const [bookSpecialty, setBookSpecialty] = useState("");
  const [bookDoctorId, setBookDoctorId] = useState("");
  const [bookDoctorName, setBookDoctorName] = useState("");
  const [bookDate, setBookDate] = useState("");
  const [bookTime, setBookTime] = useState("");
  const [bookType, setBookType] = useState("Vídeo");
  const [bookNotes, setBookNotes] = useState("");
  const [booking, setBooking] = useState(false);
  const [doctors, setDoctors] = useState<DoctorOption[]>([]);
  const [loadingDoctors, setLoadingDoctors] = useState(false);

  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Appointment | null>(null);

  const refreshAppointments = useCallback(async () => {
    if (!user) return;
    setLoadError(null);
    const { data, error } = await supabase
      .from("appointments")
      .select("*, doctor:profiles(name, avatar_url)")
      .eq("patient_id", user.id)
      .order("appointment_date", { ascending: true })
      .limit(100);

    if (error) {
      setLoadError("Não foi possível carregar as consultas. Tente novamente.");
      return;
    }
    setAppointments((data as unknown as Appointment[]) ?? []);
  }, [user]);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    (async () => {
      await refreshAppointments();
      await ensureAppointmentReminders(user.id, "paciente");
      setLoading(false);
    })();
  }, [refreshAppointments, user]);

  useEffect(() => {
    const especialidade = searchParams.get("especialidade");
    const urgente = searchParams.get("urgente");
    const agendar = searchParams.get("agendar");
    if (especialidade) {
      setBookSpecialty(especialidade);
      setShowBooking(true);
      setStep(1);
    }
    if (urgente === "1") {
      setBookNotes("Consulta urgente — encaminhamento da triagem");
      setShowBooking(true);
    }
    if (agendar === "1") {
      setShowBooking(true);
    }
  }, [searchParams]);

  const loadDoctors = useCallback(async () => {
    setLoadingDoctors(true);
    const { data: roles } = await supabase.from("user_roles").select("user_id").eq("role", "medico");
    if (!roles?.length) {
      setDoctors([...DEMO_DOCTORS]);
      setLoadingDoctors(false);
      return;
    }
    const ids = roles.map((r) => r.user_id);
    const { data: profiles } = await supabase.from("profiles").select("id, name, avatar_url, specialty").in("id", ids);

    let doctorList: DoctorOption[];
    if (profiles?.length) {
      doctorList = profiles.map((p) => ({ id: p.id, name: p.name, avatar_url: p.avatar_url, specialty: p.specialty || "" }));
      if (bookSpecialty) {
        const matching = doctorList.filter((d) => d.specialty === bookSpecialty);
        if (matching.length > 0) doctorList = matching;
      }
      setDoctors(doctorList);
    } else {
      setDoctors([...DEMO_DOCTORS]);
    }
    setLoadingDoctors(false);
  }, [bookSpecialty]);

  useEffect(() => {
    if (showBooking && step === 2) void loadDoctors();
  }, [loadDoctors, showBooking, step]);

  const resetBooking = () => {
    setStep(1);
    setBookSpecialty("");
    setBookDoctorId("");
    setBookDoctorName("");
    setBookDate("");
    setBookTime("");
    setBookType("Vídeo");
    setBookNotes("");
  };

  const openBooking = () => {
    resetBooking();
    setShowBooking(true);
  };

  const calendarDays = useMemo(() => {
    return Array.from({ length: 28 }).map((_, index) => {
      const date = new Date();
      date.setDate(date.getDate() + index);
      const key = date.toISOString().slice(0, 10);
      const isWeekend = false;
      return {
        key,
        day: date.getDate(),
        weekday: date.toLocaleDateString("pt-PT", { weekday: "short" }).slice(0, 3),
        disabled: isWeekend,
        isToday: index === 0,
      };
    });
  }, []);

  const handleBook = async () => {
    if (!user || !bookDate || !bookTime || !bookSpecialty) {
      toast.error("Preencha todos os campos obrigatórios.");
      return;
    }

    setBooking(true);
    const timePart = bookTime.split(":").slice(0, 2).join(":");
    const dateTime = new Date(`${bookDate}T${timePart}:00`).toISOString();

    const { count: existingCount } = await supabase
      .from("appointments")
      .select("id", { count: "exact", head: true })
      .eq("patient_id", user.id)
      .eq("appointment_date", dateTime)
      .neq("status", "cancelada");

    if ((existingCount || 0) > 0) {
      toast.info("Já existe uma consulta sua neste horário.");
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
    await refreshAppointments();
    await ensureAppointmentReminders(user.id, "paciente");
    setBooking(false);
  };

  const confirmCancel = async () => {
    if (!user || !cancelTarget) return;
    setCancellingId(cancelTarget.id);
    const { error } = await supabase
      .from("appointments")
      .update({ status: "cancelada" })
      .eq("id", cancelTarget.id)
      .eq("patient_id", user.id);

    if (error) {
      toast.error("Não foi possível cancelar a consulta.");
    } else {
      toast.success("Consulta cancelada.");
      await removeAppointmentReminders(cancelTarget.id);
      await refreshAppointments();
    }
    setCancellingId(null);
    setCancelTarget(null);
  };

  const now = Date.now();
  const upcoming = appointments.filter(
    (a) => a.status.toLowerCase() !== "cancelada" && new Date(a.appointment_date).getTime() > now - JOIN_TAIL_MS,
  );
  const past = appointments.filter(
    (a) => a.status.toLowerCase() !== "cancelada" && new Date(a.appointment_date).getTime() <= now - JOIN_TAIL_MS,
  );
  const cancelled = appointments.filter((a) => a.status.toLowerCase() === "cancelada");

  const currentList = tab === "upcoming" ? upcoming : tab === "past" ? past : cancelled;

  const tabLabels: { key: TabKey; label: string }[] = [
    { key: "upcoming", label: "Próximas" },
    { key: "past", label: "Passadas" },
    { key: "cancelled", label: "Canceladas" },
  ];

  const stepTitles = ["Especialidade", "Médico", "Data", "Hora", "Confirmar"];

  return (
    <MobileLayout role="paciente" title="Consultas">
        <motion.div
          ref={scopeRef}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="mx-auto max-w-7xl space-y-4 px-4 pb-24 pt-2 lg:pb-8"
        >
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[var(--color-text)]">Consultas</h1>
            <p className="mt-1 text-sm text-[var(--color-text-2)]">Agende, acompanhe e entre nas teleconsultas</p>
          </div>
          <GradientButton
            height="40px"
            onClick={openBooking}
          >
            <FontAwesomeIcon icon={faPlus} className="mr-2 h-4 w-4" aria-hidden />
            Marcar consulta
          </GradientButton>
        </header>

        {loadError ? (
          <div
            role="alert"
            className="rounded-xl border border-[var(--color-danger-light)] bg-[var(--color-danger-light)] px-4 py-3 text-sm text-[var(--color-danger)]"
          >
            {loadError}
          </div>
        ) : null}

        <div className="flex gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-2)] p-1">
          {tabLabels.map(({ key, label }) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={cn(
                "flex-1 rounded-lg py-2.5 text-sm font-medium transition-colors",
                tab === key
                  ? "bg-[var(--color-surface)] text-[var(--color-primary)] shadow-[var(--shadow-sm)]"
                  : "text-[var(--color-text-2)] hover:text-[var(--color-text)]",
              )}
            >
              {label}
            </button>
          ))}
        </div>

        {loading ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="space-y-4 animate-pulse"
          >
            {[1, 2, 3].map((i) => (
              <motion.div key={i} className="h-36 rounded-xl bg-[var(--color-surface-2)]" />
            ))}
          </motion.div>
        ) : currentList.length === 0 ? (
          <EmptyState
            icon={faCalendarDays}
            title={
              tab === "upcoming"
                ? "Nenhuma consulta agendada"
                : tab === "past"
                  ? "Sem consultas passadas"
                  : "Sem consultas canceladas"
            }
            description={
              tab === "upcoming"
                ? "Marque uma consulta para começar o acompanhamento com a equipa clínica."
                : tab === "past"
                  ? "As consultas concluídas aparecerão aqui após a realização."
                  : "Consultas que cancelar ficarão listadas neste separador."
            }
            actionLabel={tab === "upcoming" ? "Marcar consulta" : undefined}
            onAction={tab === "upcoming" ? openBooking : undefined}
          />
        ) : (
          <ul className="space-y-4">
            {currentList
              .sort((a, b) => {
                const ta = new Date(a.appointment_date).getTime();
                const tb = new Date(b.appointment_date).getTime();
                return tab === "upcoming" ? ta - tb : tb - ta;
              })
              .map((appointment) => (
                <li key={appointment.id}>
                  <AppointmentCard
                    appointment={appointment}
                    showActions={tab === "upcoming"}
                    cancelling={cancellingId === appointment.id}
                    onJoin={() =>
                      navigate(`/videochamada?room=${encodeURIComponent(appointment.id)}&caller=paciente`)
                    }
                    onCancel={() => setCancelTarget(appointment)}
                  />
                </li>
              ))}
          </ul>
        )}
      </motion.div>

      <AlertDialog open={Boolean(cancelTarget)} onOpenChange={(open) => !open && setCancelTarget(null)}>
        <AlertDialogContent className="border-[var(--color-border)] bg-[var(--color-surface)]">
          <AlertDialogHeader>
            <AlertDialogTitle>Cancelar consulta?</AlertDialogTitle>
            <AlertDialogDescription className="text-[var(--color-text-2)]">
              Esta acção não pode ser desfeita. A consulta deixará de estar agendada e o médico será notificado.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="h-10 rounded-lg">Manter consulta</AlertDialogCancel>
            <AlertDialogAction
              className="h-10 rounded-lg bg-[var(--color-danger)] hover:bg-[var(--color-danger)]"
              onClick={() => void confirmCancel()}
            >
              Sim, cancelar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AnimatePresence>
        {showBooking ? (
          <>
            <motion.button
              type="button"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-40 bg-black/30"
              aria-label="Fechar agendamento"
              onClick={() => setShowBooking(false)}
            />
            <motion.aside
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className="fixed right-0 top-0 z-50 flex h-[100dvh] w-full max-w-md flex-col border-l border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-lg)]"
            >
              <div className="flex items-start justify-between border-b border-[var(--color-border)] px-5 py-4">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-[var(--color-text-3)]">
                    Passo {step} de {BOOKING_STEPS}
                  </p>
                  <h2 className="mt-1 text-xl font-semibold text-[var(--color-text)]">{stepTitles[step - 1]}</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setShowBooking(false)}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-[var(--color-text-2)] hover:bg-[var(--color-surface-2)]"
                  aria-label="Fechar"
                >
                  <FontAwesomeIcon icon={faXmark} className="h-5 w-5" />
                </button>
              </div>

              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex gap-1.5 px-5 py-3"
              >
                {Array.from({ length: BOOKING_STEPS }).map((_, i) => (
                  <div
                    key={i}
                    className={cn(
                      "h-1 flex-1 rounded-full transition-colors",
                      i < step ? "bg-[var(--color-primary)]" : "bg-[var(--color-border)]",
                    )}
                  />
                ))}
              </motion.div>

              <div className="flex-1 overflow-y-auto px-5 py-4">
                {step === 1 ? (
                  <div className="grid grid-cols-2 gap-2">
                    {clinicSpecialties.map((item) => (
                      <button
                        key={item.name}
                        type="button"
                        onClick={() => {
                          setBookSpecialty(item.name);
                          setStep(2);
                        }}
                        className={cn(
                          "rounded-lg border px-3 py-3 text-left text-sm font-medium transition-colors hover:border-[var(--color-primary)]",
                          bookSpecialty === item.name
                            ? "border-[var(--color-primary)] bg-[var(--color-primary-light)] text-[var(--color-primary)]"
                            : "border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)]",
                        )}
                      >
                        {item.name}
                      </button>
                    ))}
                  </div>
                ) : null}

                {step === 2 ? (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-3">
                    {loadingDoctors ? (
                      <motion.div className="flex justify-center py-8">
                        <FontAwesomeIcon icon={faSpinner} className="h-6 w-6 animate-spin text-[var(--color-primary)]" />
                      </motion.div>
                    ) : (
                      doctors.map((doc) => (
                        <button
                          key={doc.id}
                          type="button"
                          onClick={() => {
                            setBookDoctorId(doc.id);
                            setBookDoctorName(doc.name);
                            setStep(3);
                          }}
                          className={cn(
                            "flex w-full items-center gap-3 rounded-xl border p-4 text-left transition-colors",
                            bookDoctorId === doc.id
                              ? "border-[var(--color-primary)] bg-[var(--color-primary-light)]"
                              : "border-[var(--color-border)] hover:bg-[var(--color-surface-2)]",
                          )}
                        >
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[var(--color-surface-2)]">
                            {doc.avatar_url ? (
                              <img src={doc.avatar_url} alt="" className="h-full w-full object-cover" />
                            ) : (
                              <FontAwesomeIcon icon={faStethoscope} className="h-6 w-6 text-[var(--color-accent)]" />
                            )}
                          </div>
                          <div>
                            <p className="font-medium text-[var(--color-text)]">{doctorDisplayName(doc.name)}</p>
                            <p className="text-xs text-[var(--color-text-2)]">{doc.specialty || "Disponível"}</p>
                          </div>
                        </button>
                      ))
                    )}
                  </motion.div>
                ) : null}

                {step === 3 ? (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
                    <label className="grid gap-2">
                      <span className="text-sm font-medium text-[var(--color-text)]">Data</span>
                      <Input
                        type="date"
                        value={bookDate}
                        min={new Date().toISOString().slice(0, 10)}
                        onChange={(e) => setBookDate(e.target.value)}
                      />
                    </label>
                    <div className="grid grid-cols-4 gap-2">
                      {calendarDays.map((day) => (
                        <button
                          key={day.key}
                          type="button"
                          disabled={day.disabled}
                          onClick={() => setBookDate(day.key)}
                          className={cn(
                            "rounded-lg border py-3 text-center text-sm transition-colors",
                            day.disabled && "cursor-not-allowed opacity-40",
                            bookDate === day.key
                              ? "border-[var(--color-primary)] bg-[var(--color-primary)] text-white"
                              : "border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] hover:bg-[var(--color-surface-2)]",
                          )}
                        >
                          <span className="block text-[10px] uppercase text-inherit opacity-80">{day.weekday}</span>
                          <span className="mt-1 block font-semibold">{day.day}</span>
                        </button>
                      ))}
                    </div>
                  </motion.div>
                ) : null}

                {step === 4 ? (
                  <div className="space-y-4">
                    <label className="grid gap-2">
                      <span className="text-sm font-medium text-[var(--color-text)]">Hora</span>
                      <input
                        type="time"
                        value={bookTime}
                        onChange={(e) => setBookTime(e.target.value)}
                        className="h-12 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-4 text-sm text-[var(--color-text)] outline-none transition-colors focus:border-[var(--color-primary)]"
                      />
                    </label>
                    <p className="text-xs text-[var(--color-text-2)]">Escolha a hora e os minutos que pretende para a consulta.</p>
                  </div>
                ) : null}

                {step === 5 ? (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
                    <motion.div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-2)] p-4 text-sm">
                      {[
                        ["Médico", doctorDisplayName(bookDoctorName)],
                        ["Especialidade", bookSpecialty],
                        ["Data", bookDate],
                        ["Hora", bookTime],
                      ].map(([label, value]) => (
                        <div key={label} className="flex justify-between gap-4 py-2">
                          <span className="text-[var(--color-text-2)]">{label}</span>
                          <span className="font-medium text-[var(--color-text)]">{value}</span>
                        </div>
                      ))}
                    </motion.div>
                    <div className="grid grid-cols-2 gap-2">
                      {["Presencial", "Vídeo"].map((type) => (
                        <button
                          key={type}
                          type="button"
                          onClick={() => setBookType(type)}
                          className={cn(
                            "rounded-lg border py-3 text-sm font-medium transition-colors",
                            bookType === type
                              ? "border-[var(--color-primary)] bg-[var(--color-primary-light)] text-[var(--color-primary)]"
                              : "border-[var(--color-border)] text-[var(--color-text)]",
                          )}
                        >
                          {type === "Vídeo" ? "Teleconsulta" : type}
                        </button>
                      ))}
                    </div>
                    <label className="grid gap-2">
                      <span className="text-sm font-medium text-[var(--color-text)]">Notas (opcional)</span>
                      <Input
                        value={bookNotes}
                        onChange={(e) => setBookNotes(e.target.value)}
                        placeholder="Motivo ou observações"
                      />
                    </label>
                  </motion.div>
                ) : null}
              </div>

              <div className="flex gap-3 border-t border-[var(--color-border)] px-5 py-4">
                <Button
                  type="button"
                  variant="outline"
                  className="h-10 flex-1 rounded-lg border-[var(--color-border-strong)]"
                  onClick={() => {
                    if (step === 1) {
                      setShowBooking(false);
                      return;
                    }
                    setStep((s) => s - 1);
                  }}
                  data-hover-button
                >
                  <span>{step === 1 ? "Fechar" : "Voltar"}</span>
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[var(--color-primary)]/12 text-[var(--color-primary)]" data-button-island>
                    <FontAwesomeIcon icon={faArrowLeft} className="h-4 w-4" />
                  </span>
                </Button>
                {step < BOOKING_STEPS ? (
                  <Button
                    type="button"
                    className="h-10 flex-1"
                    data-hover-button
                    onClick={() => {
                      if (step === 1 && !bookSpecialty) {
                        toast.error("Seleccione uma especialidade.");
                        return;
                      }
                      if (step === 2 && !bookDoctorId) {
                        toast.error("Seleccione um médico.");
                        return;
                      }
                      if (step === 3 && !bookDate) {
                        toast.error("Seleccione uma data.");
                        return;
                      }
                      if (step === 4 && !bookTime) {
                        toast.error("Seleccione um horário.");
                        return;
                      }
                      setStep((s) => s + 1);
                    }}
                  >
                    <span>Seguinte</span>
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/18" data-button-island>
                      <FontAwesomeIcon icon={faArrowRight} className="h-4 w-4" />
                    </span>
                  </Button>
                ) : (
                  <Button
                    type="button"
                    disabled={booking}
                    className="h-10 flex-1"
                    onClick={() => void handleBook()}
                    data-hover-button
                  >
                    {booking ? (
                      <FontAwesomeIcon icon={faSpinner} className="h-5 w-5 animate-spin" />
                    ) : (
                      <>
                        <span>Confirmar consulta</span>
                        <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/18" data-button-island>
                          <FontAwesomeIcon icon={faCheck} className="h-4 w-4" />
                        </span>
                      </>
                    )}
                    </Button>
                )}
              </div>
            </motion.aside>
          </>
        ) : null}
      </AnimatePresence>
    </MobileLayout>
  );
};

export default PatientAppointments;
