import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CalendarDots, Check, Clock, Plus, SpinnerGap, Stethoscope, X } from "@phosphor-icons/react";
import { toast } from "sonner";

import EmptyState from "@/components/EmptyState";
import MobileLayout from "@/components/MobileLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { clinicIdentity, clinicSpecialties } from "@/content/clinic";
import { useAuth } from "@/contexts/AuthContext";
import { useLuxuryMotion } from "@/hooks/useLuxuryMotion";
import { supabase } from "@/integrations/supabase/client";
import {
  createAppointmentNotifications,
  ensureAppointmentReminders,
  findAvailableDoctor,
} from "@/lib/appointmentNotifications";

interface Appointment {
  id: string;
  doctor_id: string | null;
  appointment_date: string;
  status: string;
  type: string;
  specialty: string;
  notes: string | null;
}

const timeSlots = ["08:00", "08:30", "09:00", "09:30", "10:00", "10:30", "11:00", "14:00", "14:30", "15:00", "15:30", "16:00"];

const PatientAppointments = () => {
  const { user } = useAuth();
  const pageRef = useRef<HTMLDivElement>(null);

  const [tab, setTab] = useState<"upcoming" | "past">("upcoming");
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [showBooking, setShowBooking] = useState(false);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const [step, setStep] = useState(1);
  const [bookSpecialty, setBookSpecialty] = useState("");
  const [bookDate, setBookDate] = useState("");
  const [bookTime, setBookTime] = useState("");
  const [bookType, setBookType] = useState("Presencial");
  const [bookNotes, setBookNotes] = useState("");
  const [booking, setBooking] = useState(false);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);

  useLuxuryMotion(pageRef, [tab, appointments.length, selectedDay, showBooking, step]);

  useEffect(() => {
    if (!user) {
      return;
    }

    const load = async () => {
      const { data } = await supabase
        .from("appointments")
        .select("*")
        .eq("patient_id", user.id)
        .order("appointment_date", { ascending: true });

      if (data) {
        setAppointments(data);
      }

      await ensureAppointmentReminders(user.id, "paciente");
      setLoading(false);
    };

    load();
  }, [user]);

  const resetBooking = () => {
    setStep(1);
    setBookSpecialty("");
    setBookDate("");
    setBookTime("");
    setBookType("Presencial");
    setBookNotes("");
  };

  const refreshAppointments = async () => {
    if (!user) {
      return;
    }

    const { data } = await supabase
      .from("appointments")
      .select("*")
      .eq("patient_id", user.id)
      .order("appointment_date", { ascending: true });

    if (data) {
      setAppointments(data);
    }
  };

  const handleBook = async () => {
    if (!user || !bookDate || !bookTime || !bookSpecialty) {
      toast.error("Preencha os campos obrigatórios.");
      return;
    }

    setBooking(true);
    const dateTime = `${bookDate}T${bookTime}:00`;

    const { count: existingCount, error: existingError } = await supabase
      .from("appointments")
      .select("id", { count: "exact", head: true })
      .eq("patient_id", user.id)
      .eq("appointment_date", dateTime)
      .neq("status", "cancelada");

    if (existingError) {
      console.error("PatientAppointments: availability check failed", existingError);
    }

    if ((existingCount || 0) > 0) {
      toast.info("Já existe uma consulta sua nesse horário.");
      setBooking(false);
      return;
    }

    const doctorId = await findAvailableDoctor(dateTime);
    if (!doctorId) {
      toast.info("Sem médico disponível nesse horário.");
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

    toast.success("Consulta agendada.");
    setShowBooking(false);
    resetBooking();
    await refreshAppointments();
    await ensureAppointmentReminders(user.id, "paciente");
    setBooking(false);
  };

  const cancelAppointment = async (appointmentId: string) => {
    if (!user) {
      return;
    }

    setCancellingId(appointmentId);
    const { error } = await supabase.from("appointments").update({ status: "cancelada" }).eq("id", appointmentId).eq("patient_id", user.id);

    if (error) {
      toast.error("Não foi possível cancelar a consulta.");
      setCancellingId(null);
      return;
    }

    toast.success("Consulta cancelada.");
    await refreshAppointments();
    setCancellingId(null);
  };

  const now = new Date();
  const upcoming = appointments.filter((item) => new Date(item.appointment_date) >= now && item.status !== "cancelada");
  const past = appointments.filter((item) => new Date(item.appointment_date) < now || item.status === "cancelada");
  const currentList = tab === "upcoming" ? upcoming : past;

  const filteredList = selectedDay
    ? currentList.filter((item) => item.appointment_date.slice(0, 10) === selectedDay)
    : currentList;

  const groupedByDate = useMemo(() => {
    const groups: Record<string, Appointment[]> = {};

    filteredList.forEach((item) => {
      const key = item.appointment_date.slice(0, 10);
      if (!groups[key]) {
        groups[key] = [];
      }
      groups[key].push(item);
    });

    return groups;
  }, [filteredList]);

  const calendarDays = useMemo(() => {
    return Array.from({ length: 12 }).map((_, index) => {
      const date = new Date();
      date.setDate(date.getDate() + index);
      const dateKey = date.toISOString().slice(0, 10);

      return {
        date: dateKey,
        day: date.getDate(),
        weekday: date.toLocaleDateString("pt-PT", { weekday: "short" }).slice(0, 3),
        isToday: index === 0,
        hasAppointments: currentList.some((item) => item.appointment_date.slice(0, 10) === dateKey),
      };
    });
  }, [currentList]);

  const statusTone: Record<string, string> = {
    agendada: "bg-[hsl(var(--primary-soft))] text-[hsl(var(--primary-strong))]",
    concluida: "bg-[hsl(var(--success)/0.14)] text-[hsl(var(--success))]",
    cancelada: "bg-[hsl(var(--destructive)/0.12)] text-[hsl(var(--destructive))]",
  };

  return (
    <MobileLayout role="paciente" title="Consultas">
      <div ref={pageRef} className="mx-auto flex max-w-[86rem] flex-col gap-6">
        <section className="surface-shell" data-animate data-hover-card>
          <div className="surface-core px-6 py-6 md:px-8 md:py-8">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <span className="eyebrow-tag">appointments</span>
                <h2 className="mt-5 text-3xl font-semibold tracking-[-0.06em] text-foreground md:text-4xl">
                  Organize a sua agenda clínica
                </h2>
                <p className="mt-3 max-w-[42rem] text-sm leading-7 text-muted-foreground md:text-base">
                  Marque consultas nas especialidades activas da {clinicIdentity.shortName}, reveja compromissos anteriores e acompanhe o seu seguimento clínico com mais contexto.
                </p>
              </div>

              <Button type="button" size="lg" onClick={() => { setShowBooking(true); resetBooking(); }} data-hover-button>
                <span>Nova consulta</span>
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/18" data-button-island>
                  <Plus className="h-4 w-4" weight="bold" />
                </span>
              </Button>
            </div>

            <div className="mt-8 flex flex-wrap gap-3">
              {(["upcoming", "past"] as const).map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => {
                    setTab(value);
                    setSelectedDay(null);
                  }}
                  className={`rounded-full px-4 py-2 text-sm font-semibold transition-all duration-500 ease-luxe ${
                    tab === value
                      ? "bg-[hsl(var(--primary))] text-white shadow-button"
                      : "bg-[hsl(var(--panel))] text-muted-foreground hover:bg-white"
                  }`}
                >
                  {value === "upcoming" ? "Próximas" : "Anteriores"}
                </button>
              ))}
            </div>

            {tab === "upcoming" ? (
              <div className="mt-6 flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
                {calendarDays.map((day) => (
                  <button
                    key={day.date}
                    type="button"
                    onClick={() => setSelectedDay(selectedDay === day.date ? null : day.date)}
                    className={`min-w-[4.6rem] rounded-[1.5rem] border px-3 py-4 text-center transition-all duration-500 ease-luxe ${
                      selectedDay === day.date
                        ? "border-[hsl(var(--primary))] bg-[hsl(var(--primary))] text-white"
                        : day.isToday
                          ? "border-[hsl(var(--primary)/0.2)] bg-white text-foreground"
                          : "border-transparent bg-[hsl(var(--panel))] text-muted-foreground"
                    }`}
                  >
                    <p className={`text-[0.65rem] uppercase tracking-[0.18em] ${selectedDay === day.date ? "text-white/74" : "text-muted-foreground"}`}>
                      {day.weekday}
                    </p>
                    <p className="mt-2 text-lg font-semibold tracking-[-0.03em]">{day.day}</p>
                    <div className="mt-2 flex justify-center">
                      {day.hasAppointments ? (
                        <span className={`h-1.5 w-1.5 rounded-full ${selectedDay === day.date ? "bg-white" : "bg-[hsl(var(--primary))]"}`} />
                      ) : (
                        <span className="h-1.5 w-1.5 rounded-full bg-transparent" />
                      )}
                    </div>
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        </section>

        <section className="surface-shell" data-animate data-hover-card>
          <div className="surface-core px-6 py-6 md:px-8 md:py-8">
            {loading ? (
              <div className="flex items-center justify-center py-16">
                <SpinnerGap className="h-7 w-7 animate-spin text-[hsl(var(--primary))]" weight="bold" />
              </div>
            ) : filteredList.length === 0 ? (
              <EmptyState
                icon={CalendarDots}
                title={tab === "upcoming" ? "Nenhuma consulta agendada" : "Nenhum registo anterior"}
                description={
                  tab === "upcoming"
                    ? "Use o painel lateral para reservar o melhor horário disponível nas especialidades activas da clínica."
                    : "As consultas concluídas ou canceladas da clínica aparecerão aqui para consulta futura."
                }
                actionLabel={tab === "upcoming" ? "Agendar agora" : undefined}
                onAction={tab === "upcoming" ? () => { setShowBooking(true); resetBooking(); } : undefined}
              />
            ) : (
              <div className="space-y-6">
                {Object.entries(groupedByDate)
                  .sort((a, b) => b[0].localeCompare(a[0]))
                  .map(([date, entries]) => (
                    <div key={date}>
                      <div className="mb-3 flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[hsl(var(--primary-soft))] text-[hsl(var(--primary-strong))]">
                          <CalendarDots className="h-5 w-5" weight="duotone" />
                        </div>
                      <div>
                        <p className="text-sm font-semibold tracking-[-0.02em] text-foreground">
                          {new Date(`${date}T00:00:00`).toLocaleDateString("pt-PT", { day: "2-digit", month: "long" })}
                        </p>
                        <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">agenda do dia</p>
                      </div>
                      </div>

                      <div className="grid gap-3">
                        {entries
                          .sort((first, second) => first.appointment_date.localeCompare(second.appointment_date))
                          .map((appointment) => (
                            <div key={appointment.id} className="rounded-[1.75rem] border border-[hsl(var(--border))] bg-[hsl(var(--panel))] px-5 py-5">
                              <div className="flex flex-wrap items-start justify-between gap-4">
                                <div className="space-y-2">
                                  <div className="inline-flex items-center gap-2">
                                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-[hsl(var(--primary-strong))]">
                                      <Stethoscope className="h-5 w-5" weight="duotone" />
                                    </div>
                                    <div>
                                      <p className="text-lg font-semibold tracking-[-0.03em] text-foreground">{appointment.specialty}</p>
                                      <p className="text-sm text-muted-foreground">{appointment.type}</p>
                                    </div>
                                  </div>
                                  <div className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-2 text-xs text-muted-foreground">
                                    <Clock className="h-4 w-4 text-[hsl(var(--primary-strong))]" weight="bold" />
                                    {new Date(appointment.appointment_date).toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit" })}
                                  </div>
                                  {appointment.notes ? <p className="max-w-[46rem] text-sm leading-6 text-muted-foreground">{appointment.notes}</p> : null}
                                </div>

                                <div className="flex flex-col items-end gap-3">
                                  <span className={`rounded-full px-3 py-2 text-xs font-semibold uppercase tracking-[0.14em] ${statusTone[appointment.status] || "bg-white text-muted-foreground"}`}>
                                    {appointment.status}
                                  </span>
                                  {tab === "upcoming" && appointment.status === "agendada" ? (
                                    <Button
                                      type="button"
                                      variant="outline"
                                      size="sm"
                                      disabled={cancellingId === appointment.id}
                                      onClick={() => cancelAppointment(appointment.id)}
                                    >
                                      {cancellingId === appointment.id ? "A cancelar..." : "Cancelar"}
                                    </Button>
                                  ) : null}
                                </div>
                              </div>
                            </div>
                          ))}
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </section>
      </div>

      <AnimatePresence>
        {showBooking ? (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-40 bg-[rgba(29,59,46,0.40)] backdrop-blur-xl"
              onClick={() => setShowBooking(false)}
            />
            <motion.aside
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", stiffness: 280, damping: 28 }}
              className="fixed right-0 top-0 z-50 h-[100dvh] w-full max-w-xl bg-[hsl(var(--background))] px-4 py-4"
            >
              <div className="surface-shell h-full">
                <div className="surface-core flex h-full flex-col overflow-hidden px-5 py-5 md:px-6">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[hsl(var(--primary-strong))]">novo agendamento</p>
                      <h3 className="mt-3 text-2xl font-semibold tracking-[-0.04em] text-foreground">Reservar consulta</h3>
                      <p className="mt-2 text-sm leading-6 text-muted-foreground">Escolha especialidade, data e horário em quatro passos curtos.</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowBooking(false)}
                      className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[hsl(var(--panel))] text-muted-foreground transition-colors hover:bg-white hover:text-foreground"
                    >
                      <X className="h-5 w-5" weight="bold" />
                    </button>
                  </div>

                  <div className="mt-6 grid grid-cols-4 gap-2">
                    {[1, 2, 3, 4].map((value) => (
                      <div key={value} className={`h-1.5 rounded-full ${value <= step ? "bg-[hsl(var(--primary))]" : "bg-[hsl(var(--border))]"}`} />
                    ))}
                  </div>

                  <div className="mt-6 flex-1 overflow-y-auto pr-1">
                    {step === 1 ? (
                      <div className="grid gap-3">
                        {clinicSpecialties.map((item) => (
                          <button
                            key={item}
                            type="button"
                            onClick={() => {
                              setBookSpecialty(item);
                              setStep(2);
                            }}
                            className={`rounded-[1.6rem] border px-4 py-4 text-left transition-all duration-500 ease-luxe ${
                              bookSpecialty === item
                                ? "border-[hsl(var(--primary))] bg-[hsl(var(--primary-soft))] text-[hsl(var(--primary-strong))]"
                                : "border-[hsl(var(--border))] bg-[hsl(var(--panel))] text-foreground hover:bg-white"
                            }`}
                          >
                            <p className="text-sm font-semibold tracking-[-0.02em]">{item}</p>
                          </button>
                        ))}
                      </div>
                    ) : null}

                    {step === 2 ? (
                      <div className="grid gap-5">
                        <label className="grid gap-2">
                          <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[hsl(var(--primary-strong))]">Data da consulta</span>
                          <Input type="date" value={bookDate} onChange={(event) => setBookDate(event.target.value)} min={new Date().toISOString().slice(0, 10)} />
                        </label>
                        <div className="grid grid-cols-4 gap-2">
                          {Array.from({ length: 8 }).map((_, index) => {
                            const date = new Date();
                            date.setDate(date.getDate() + index);
                            const key = date.toISOString().slice(0, 10);
                            const isWeekDay = date.getDay() > 0 && date.getDay() < 6;

                            if (!isWeekDay) {
                              return null;
                            }

                            return (
                              <button
                                key={key}
                                type="button"
                                onClick={() => setBookDate(key)}
                                className={`rounded-[1.35rem] px-3 py-4 text-center transition-all duration-500 ease-luxe ${
                                  bookDate === key
                                    ? "bg-[hsl(var(--primary))] text-white"
                                    : "bg-[hsl(var(--panel))] text-foreground hover:bg-white"
                                }`}
                              >
                                <p className={`text-[0.65rem] uppercase tracking-[0.18em] ${bookDate === key ? "text-white/74" : "text-muted-foreground"}`}>
                                  {date.toLocaleDateString("pt-PT", { weekday: "short" }).slice(0, 3)}
                                </p>
                                <p className="mt-2 text-base font-semibold tracking-[-0.03em]">{date.getDate()}</p>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ) : null}

                    {step === 3 ? (
                      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                        {timeSlots.map((slot) => (
                          <button
                            key={slot}
                            type="button"
                            onClick={() => setBookTime(slot)}
                            className={`rounded-[1.25rem] px-3 py-4 text-sm font-semibold transition-all duration-500 ease-luxe ${
                              bookTime === slot
                                ? "bg-[hsl(var(--primary))] text-white"
                                : "bg-[hsl(var(--panel))] text-foreground hover:bg-white"
                            }`}
                          >
                            {slot}
                          </button>
                        ))}
                      </div>
                    ) : null}

                    {step === 4 ? (
                      <div className="grid gap-5">
                        <div className="rounded-[1.75rem] border border-[hsl(var(--border))] bg-[hsl(var(--panel))] px-5 py-5">
                          {[
                            ["Especialidade", bookSpecialty],
                            ["Data", bookDate],
                            ["Horário", bookTime],
                          ].map(([label, value]) => (
                            <div key={label} className="flex items-center justify-between gap-3 py-2">
                              <span className="text-sm text-muted-foreground">{label}</span>
                              <span className="text-sm font-semibold text-foreground">{value}</span>
                            </div>
                          ))}
                        </div>

                        <div className="grid gap-3 sm:grid-cols-2">
                          {["Presencial", "Vídeo"].map((type) => (
                            <button
                              key={type}
                              type="button"
                              onClick={() => setBookType(type)}
                              className={`rounded-[1.5rem] border px-4 py-4 text-left transition-all duration-500 ease-luxe ${
                                bookType === type
                                  ? "border-[hsl(var(--primary))] bg-[hsl(var(--primary-soft))] text-[hsl(var(--primary-strong))]"
                                  : "border-[hsl(var(--border))] bg-[hsl(var(--panel))] text-foreground hover:bg-white"
                              }`}
                            >
                              <p className="text-sm font-semibold tracking-[-0.02em]">{type}</p>
                            </button>
                          ))}
                        </div>

                        <label className="grid gap-2">
                          <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[hsl(var(--primary-strong))]">Notas</span>
                          <Input value={bookNotes} onChange={(event) => setBookNotes(event.target.value)} placeholder="Observações clínicas ou motivo principal" />
                        </label>
                      </div>
                    ) : null}
                  </div>

                  <div className="mt-6 flex gap-3">
                    <Button
                      type="button"
                      variant="outline"
                      className="flex-1"
                      onClick={() => {
                        if (step === 1) {
                          setShowBooking(false);
                          return;
                        }
                        setStep((current) => current - 1);
                      }}
                    >
                      {step === 1 ? "Fechar" : "Voltar"}
                    </Button>

                    {step < 4 ? (
                      <Button
                        type="button"
                        className="flex-1"
                        onClick={() => {
                          if (step === 2 && !bookDate) {
                            toast.error("Selecione uma data.");
                            return;
                          }
                          if (step === 3 && !bookTime) {
                            toast.error("Selecione um horário.");
                            return;
                          }
                          setStep((current) => current + 1);
                        }}
                      >
                        Próximo
                      </Button>
                    ) : (
                      <Button type="button" className="flex-1" onClick={handleBook} disabled={booking}>
                        {booking ? (
                          <span className="inline-flex items-center gap-2">
                            <SpinnerGap className="h-4 w-4 animate-spin" weight="bold" />
                            A confirmar...
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-2">
                            <Check className="h-4 w-4" weight="bold" />
                            Confirmar
                          </span>
                        )}
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </motion.aside>
          </>
        ) : null}
      </AnimatePresence>
    </MobileLayout>
  );
};

export default PatientAppointments;
