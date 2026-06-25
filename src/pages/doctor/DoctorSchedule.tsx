import { useCallback, useEffect, useRef, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowRight, faCalendarDays, faClock, faUser, faVideo, faUserCircle } from "@fortawesome/free-solid-svg-icons";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";

import { Button } from "@/components/ui/button";
import GradientButton from "@/components/GradientButton";
import EmptyState from "@/components/EmptyState";
import GlowingCard from "@/components/GlowingCard";
import MobileLayout from "@/components/MobileLayout";
import { useLuxuryMotion } from "@/hooks/useLuxuryMotion";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { removeAppointmentReminders } from "@/lib/appointmentNotifications";

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit" });
}

function statusBadgeClasses(status: string, hasDoctor: boolean): string {
  if (!hasDoctor) return "bg-[var(--color-warning-light)] text-[var(--color-warning)]";
  const s = status.toLowerCase();
  if (s === "cancelada") return "bg-[var(--color-surface-2)] text-[var(--color-text-2)]";
  if (s === "concluída" || s === "concluida") return "bg-[var(--color-success-light)] text-[var(--color-success)]";
  return "bg-[var(--color-primary-light)] text-[var(--color-primary)]";
}

function statusLabelPt(status: string, hasDoctor: boolean): string {
  if (!hasDoctor) return "Pendente";
  return status.charAt(0).toUpperCase() + status.slice(1);
}

function canStartCall(appointmentDate: string): boolean {
  const diff = new Date(appointmentDate).getTime() - Date.now();
  return diff <= 15 * 60 * 1000 && diff > -60 * 60 * 1000;
}

type TabKey = "today" | "upcoming" | "past";

const DoctorSchedule = () => {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const scopeRef = useRef<HTMLDivElement>(null!);
  useLuxuryMotion(scopeRef);
  const [tab, setTab] = useState<TabKey>("today");
  const [appointments, setAppointments] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;

    const load = async () => {
      const { data } = await supabase
        .from("appointments")
        .select("*")
        .or(`doctor_id.eq.${user.id},doctor_id.is.null`)
        .order("appointment_date", { ascending: true });

      if (data) {
        const patientIds = [...new Set(data.map((item) => item.patient_id))];
        const { data: profiles } = await supabase.from("profiles").select("id, name, avatar_url").in("id", patientIds);
        const profileMap = new Map(profiles?.map((item) => [item.id, item]) || []);

        setAppointments(
          data.map((item) => ({
            ...item,
            patient_name: profileMap.get(item.patient_id)?.name || "Paciente",
            patient_avatar: profileMap.get(item.patient_id)?.avatar_url,
          })),
        );
      }

      setLoading(false);
    };

    load();
  }, [user]);

  const now = new Date();
  const todayKey = now.toISOString().slice(0, 10);

  const todayAppointments = appointments.filter(
    (item) =>
      item.appointment_date.slice(0, 10) === todayKey &&
      item.status !== "cancelada" &&
      new Date(item.appointment_date) > now,
  );
  const upcomingAppointments = appointments.filter(
    (item) =>
      new Date(item.appointment_date) > now &&
      item.appointment_date.slice(0, 10) !== todayKey &&
      item.status !== "cancelada",
  );
  const pastAppointments = appointments.filter(
    (item) => new Date(item.appointment_date) < now,
  );

  const displayList = tab === "today" ? todayAppointments : tab === "upcoming" ? upcomingAppointments : pastAppointments;

  const tabs: { key: TabKey; label: string }[] = [
    { key: "today", label: "Hoje" },
    { key: "upcoming", label: "Próximas" },
    { key: "past", label: "Passadas" },
  ];

  const handleStartCall = useCallback(
    async (appointment: Record<string, unknown>) => {
      if (!user) return;
      const appointmentId = appointment.id as string;
      if (!appointmentId) return;
      try {
        await supabase
          .from("appointments")
          .update({ consultation_status: "waiting" })
          .eq("id", appointmentId);

        navigate(
          `/videochamada?room=${encodeURIComponent(appointmentId)}&caller=medico`,
        );
      } catch {
        toast.error("Não foi possível iniciar a teleconsulta.");
      }
    },
    [user, navigate],
  );

  const handleCancel = useCallback(
    async (appointmentId: string) => {
      try {
        const { error } = await supabase
          .from("appointments")
          .update({ status: "cancelada" })
          .eq("id", appointmentId);

        if (error) throw error;
        toast.success("Consulta cancelada.");
        await removeAppointmentReminders(appointmentId);
        setAppointments((prev) =>
          prev.map((item) => (item.id === appointmentId ? { ...item, status: "cancelada" } : item)),
        );
      } catch {
        toast.error("Não foi possível cancelar a consulta.");
      }
    },
    [],
  );

  return (
    <MobileLayout role="medico" title="Agenda médica">
      <div ref={scopeRef} className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-6 md:px-6">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-bold text-[var(--color-text)]">Agenda do turno</h1>
          <p className="text-sm text-[var(--color-text-2)]">
            Alterne entre consultas do dia, próximas marcações e registos anteriores.
          </p>
        </div>

        <div className="flex gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-2)] p-1">
          {tabs.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={`flex-1 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
                tab === item.key
                  ? "bg-[var(--color-surface)] text-[var(--color-primary)] shadow-[var(--shadow-sm)]"
                  : "text-[var(--color-text-2)] hover:text-[var(--color-text)]"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="grid gap-3">
          {loading ? (
            Array.from({ length: 3 }).map((_, i) => (
              <GlowingCard key={i}>
                <div className="flex items-center gap-4">
                  <div className="h-11 w-11 animate-pulse rounded-full bg-[var(--color-surface-2)]" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 w-32 animate-pulse rounded bg-[var(--color-surface-2)]" />
                    <div className="h-3 w-48 animate-pulse rounded bg-[var(--color-surface-2)]" />
                  </div>
                </div>
              </GlowingCard>
            ))
          ) : displayList.length === 0 ? (
            <GlowingCard>
              <div className="flex flex-col items-center gap-3 py-6">
                <FontAwesomeIcon icon={faCalendarDays} className="h-10 w-10 text-[var(--color-text-3)]" />
                <p className="text-sm text-[var(--color-text-2)]">
                  {tab === "today"
                    ? "Nenhuma consulta para hoje."
                    : tab === "upcoming"
                      ? "Nenhuma consulta futura."
                      : "Nenhum registo anterior."}
                </p>
              </div>
            </GlowingCard>
          ) : (
            displayList.map((appointment) => (
              <GlowingCard key={appointment.id}>
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[var(--color-surface-2)]">
                      {appointment.patient_avatar ? (
                        <img
                          src={appointment.patient_avatar}
                          alt={appointment.patient_name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <FontAwesomeIcon icon={faUser} className="h-5 w-5 text-[var(--color-text-3)]" />
                      )}
                    </div>
                    <div>
                      <p className="font-medium text-[var(--color-text)]">{appointment.patient_name}</p>
                      <p className="mt-0.5 text-sm text-[var(--color-text-2)]">
                        {appointment.specialty} · {appointment.type}
                      </p>
                      <div className="mt-2 flex items-center gap-1.5 text-xs text-[var(--color-text-3)]">
                        <FontAwesomeIcon icon={faClock} className="h-3.5 w-3.5 text-[var(--color-primary)]" />
                        {new Date(appointment.appointment_date).toLocaleDateString("pt-PT", {
                          day: "2-digit",
                          month: "short",
                        })}{" "}
                        · {formatTime(appointment.appointment_date)}
                      </div>
                    </div>
                  </div>

                  <span
                    className={`inline-flex shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${statusBadgeClasses(appointment.status, !!appointment.doctor_id)}`}
                  >
                    {statusLabelPt(appointment.status, !!appointment.doctor_id)}
                  </span>
                </div>

                {appointment.notes ? (
                  <p className="mt-3 border-t border-[var(--color-border)] pt-3 text-sm text-[var(--color-text-2)]">
                    {appointment.notes}
                  </p>
                ) : null}

                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[var(--color-border)] pt-4">
                  {tab !== "past" && (
                    <>
                      <GradientButton
                        height="36px"
                        disabled={!canStartCall(appointment.appointment_date)}
                        onClick={() => handleStartCall(appointment)}
                        title={
                          !canStartCall(appointment.appointment_date)
                            ? "Disponível 15 minutos antes da consulta"
                            : "Iniciar Consulta"
                        }
                      >
                        <FontAwesomeIcon icon={faVideo} className="mr-1 h-4 w-4" />
                        Iniciar Consulta
                      </GradientButton>
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-9 rounded-lg border-[var(--color-border-strong)] text-xs font-medium text-[var(--color-text-2)] hover:bg-[var(--color-surface-2)]"
                        onClick={() => navigate(`/medico/pacientes?patient=${appointment.patient_id}`)}
                        data-hover-button
                      >
                        <span>Ver Detalhes</span>
                        <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[var(--color-primary)]/12 text-[var(--color-primary)]" data-button-island>
                          <FontAwesomeIcon icon={faArrowRight} className="h-3 w-3" />
                        </span>
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
                        className="ml-auto h-9 rounded-lg px-3 text-xs font-medium"
                        onClick={() => handleCancel(appointment.id)}
                        data-hover-button
                      >
                        <span>Cancelar</span>
                        <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-white/18" data-button-island>
                          <FontAwesomeIcon icon={faArrowRight} className="h-3 w-3" />
                        </span>
                      </Button>
                    </>
                  )}
                </div>
              </GlowingCard>
            ))
          )}
        </div>
      </div>
    </MobileLayout>
  );
};

export default DoctorSchedule;
