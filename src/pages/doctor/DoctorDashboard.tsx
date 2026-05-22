import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { toast } from "sonner";
import {
  faArrowRight,
  faCalendarDays,
  faClock,
  faStethoscope,
  faUser,
  faUsers,
  faVideo,
  faTriangleExclamation,
} from "@fortawesome/free-solid-svg-icons";

import GlowingCard from "@/components/GlowingCard";
import GradientButton from "@/components/GradientButton";
import MobileLayout from "@/components/MobileLayout";
import StatsCards, { StatItem } from "@/components/StatsCards";
import { Button } from "@/components/ui/button";
import { useLuxuryMotion } from "@/hooks/useLuxuryMotion";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { ensureAppointmentReminders } from "@/lib/appointmentNotifications";

function greetingForNow(): string {
  const h = new Date().getHours();
  if (h >= 5 && h < 12) return "Bom dia";
  if (h >= 12 && h < 19) return "Boa tarde";
  return "Boa noite";
}

function formatDateHeader(): string {
  return new Date().toLocaleDateString("pt-PT", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit" });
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
  return status;
}

function formatSymptoms(raw: string | null): string {
  if (!raw) return "Sessão sem sintomas descritos";
  if (typeof raw === "string" && raw.startsWith("[")) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed.join(", ");
    } catch {
      // ignore parse failure
    }
  }
  return raw;
}

function canStartCall(appointmentDate: string): boolean {
  const diff = new Date(appointmentDate).getTime() - Date.now();
  return diff <= 15 * 60 * 1000 && diff > -60 * 60 * 1000;
}

const DoctorDashboard = () => {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const scopeRef = useRef<HTMLDivElement>(null!);
  useLuxuryMotion(scopeRef);

  const [todayAppointments, setTodayAppointments] = useState<Record<string, unknown>[]>([]);
  const [upcomingAppointments, setUpcomingAppointments] = useState<Record<string, unknown>[]>([]);
  const [triageReports, setTriageReports] = useState<Record<string, unknown>[]>([]);
  const [urgentTriage, setUrgentTriage] = useState<Record<string, unknown> | null>(null);
  const [loadingVideo, setLoadingVideo] = useState(false);

  useEffect(() => {
    if (!user) return;

    const todayKey = new Date().toISOString().slice(0, 10);

    supabase
      .from("appointments")
      .select("*")
      .or(`doctor_id.eq.${user.id},doctor_id.is.null`)
      .order("appointment_date", { ascending: true })
      .then(async ({ data }) => {
        if (!data) return;

        const today = data.filter(
          (item) => item.appointment_date.slice(0, 10) === todayKey && item.status !== "cancelada",
        );
        const upcoming = data
          .filter(
            (item) =>
              new Date(item.appointment_date) > new Date() &&
              item.appointment_date.slice(0, 10) !== todayKey &&
              item.status !== "cancelada",
          )
          .slice(0, 4);

        const patientIds = [...new Set([...today, ...upcoming].map((item) => item.patient_id))];
        if (patientIds.length === 0) {
          setTodayAppointments(today);
          setUpcomingAppointments(upcoming);
          return;
        }

        const { data: profiles } = await supabase
          .from("profiles")
          .select("id, name, avatar_url")
          .in("id", patientIds);
        const profileMap = new Map(profiles?.map((item) => [item.id, item]) || []);

        const attachProfile = (item: Record<string, unknown>) => ({
          ...item,
          patient_name: profileMap.get(item.patient_id)?.name || "Paciente",
          patient_avatar: profileMap.get(item.patient_id)?.avatar_url,
        });

        setTodayAppointments(today.map(attachProfile));
        setUpcomingAppointments(upcoming.map(attachProfile));
      });

    supabase
      .from("triage_sessions")
      .select("*")
      .eq("status", "concluida")
      .order("created_at", { ascending: false })
      .limit(5)
      .then(({ data }) => {
        if (!data) return;
        setTriageReports(data);
        setUrgentTriage(data.find((item) => item.urgency_level === "alto") || null);
      });

    ensureAppointmentReminders(user.id, "medico");
  }, [user]);

  const claimAppointment = async (appointmentId: string) => {
    if (!user) return;

    const { data, error } = await supabase
      .from("appointments")
      .update({ doctor_id: user.id })
      .eq("id", appointmentId)
      .is("doctor_id", null)
      .select("id");

    if (error) {
      toast.error("Não foi possível assumir a consulta.");
      return;
    }

    if (!data || data.length === 0) {
      toast.info("Essa consulta já foi assumida.");
      return;
    }

    toast.success("Consulta assumida.");
    window.location.reload();
  };

  const startVideoCall = async (appointmentId: string, _patientId: string) => {
    if (!user || !appointmentId) return;

    setLoadingVideo(true);

    try {
      await supabase
        .from("appointments")
        .update({ consultation_status: "waiting" })
        .eq("id", appointmentId);

      navigate(
        `/videochamada?room=${encodeURIComponent(appointmentId)}&caller=medico`,
      );
    } catch (error) {
      console.error("DoctorDashboard: video call start failed", error);
      toast.error("Não foi possível iniciar a teleconsulta.");
    } finally {
      setLoadingVideo(false);
    }
  };

  const doctorName = profile?.name || "Médico";
  const specialty = (user?.user_metadata as Record<string, unknown>)?.specialty as string || "Clínica Geral";
  const queueAppointments = todayAppointments.filter((item) => item.status === "agendada");
  const waitlistAppointments = todayAppointments.filter((item) => !item.doctor_id);
  const nextTodayAppointment = queueAppointments[0];

  return (
    <MobileLayout role="medico" title="Painel clínico">
      <div ref={scopeRef} className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-6 md:px-6">
        {/* Greeting */}
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-bold text-[var(--color-text)]">
            {greetingForNow()}, Dr. {doctorName}.
          </h1>
          <p className="text-sm text-[var(--color-text-2)]">{formatDateHeader()}</p>
        </div>

        {/* Stats row */}
        <StatsCards
          stats={[
            {
              label: "Consultas Hoje",
              value: queueAppointments.length,
              icon: faCalendarDays,
              iconBg: "bg-[var(--color-primary-light)]",
              iconColor: "text-[var(--color-primary)]",
              subtitle: nextTodayAppointment
                ? `Próxima às ${formatTime(nextTodayAppointment.appointment_date)}`
                : "Sem consultas agendadas",
            },
            {
              label: "Fila de Espera",
              value: waitlistAppointments.length,
              icon: faUser,
              iconBg: "bg-[var(--color-accent-light)]",
              iconColor: "text-[var(--color-accent)]",
              subtitle: waitlistAppointments.length > 0
                ? "A aguardar atribuição"
                : "Nenhum em espera",
            },
          ]}
        />

        {/* Urgent triage banner */}
        {urgentTriage && (
          <div className="rounded-xl border border-[var(--color-danger-light)] bg-[var(--color-danger-light)] px-5 py-4">
            <div className="flex items-start gap-3">
              <FontAwesomeIcon icon={faTriangleExclamation} className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-danger)]" />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[var(--color-danger)]">Triagem prioritária</p>
                <p className="mt-1 text-sm text-[var(--color-danger)]">
                  {urgentTriage.symptoms || "Existe uma triagem de alta urgência para revisão"}
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                className="shrink-0 rounded-lg bg-[var(--color-danger)] px-3 text-xs font-medium text-white hover:bg-[var(--color-danger)]/90"
                onClick={() => navigate("/medico/pacientes")}
                data-hover-button
              >
                <span>Rever</span>
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-white/18" data-button-island>
                  <FontAwesomeIcon icon={faArrowRight} className="h-3 w-3" />
                </span>
              </Button>
            </div>
          </div>
        )}

        {/* Next action card */}
        {nextTodayAppointment && (
          <GlowingCard>
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--color-primary-light)] text-[var(--color-primary)]">
                  <FontAwesomeIcon icon={faStethoscope} className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-3)]">
                    Próximo atendimento
                  </p>
                  <p className="mt-1 text-lg font-medium text-[var(--color-text)]">
                    {nextTodayAppointment.patient_name}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-3 text-sm text-[var(--color-text-2)]">
                    <span className="inline-flex items-center gap-1">
                      <FontAwesomeIcon icon={faClock} className="h-4 w-4 text-[var(--color-primary)]" />
                      {formatTime(nextTodayAppointment.appointment_date)}
                    </span>
                    <span>·</span>
                    <span>{nextTodayAppointment.specialty}</span>
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${statusBadgeClasses(nextTodayAppointment.status)}`}
                    >
                      {statusLabelPt(nextTodayAppointment.status)}
                    </span>
                  </div>
                </div>
              </div>

              <GradientButton
                height="40px"
                disabled={loadingVideo || !canStartCall(nextTodayAppointment.appointment_date)}
                title={
                  !canStartCall(nextTodayAppointment.appointment_date)
                    ? "Disponível 15 minutos antes da consulta"
                    : ""
                }
                onClick={() =>
                  nextTodayAppointment.doctor_id
                    ? startVideoCall(nextTodayAppointment.id, nextTodayAppointment.patient_id)
                    : claimAppointment(nextTodayAppointment.id)
                }
              >
                {loadingVideo
                  ? "A iniciar..."
                  : nextTodayAppointment.doctor_id
                    ? "Iniciar Consulta"
                    : "Assumir Consulta"}
              </GradientButton>
            </div>
          </GlowingCard>
        )}

        {/* Agenda de Hoje */}
        <div>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-[var(--color-text)]">Agenda de Hoje</h2>
            <Button
              type="button"
              variant="ghost"
              className="h-9 rounded-lg px-3 text-sm font-medium text-[var(--color-primary)] hover:bg-[var(--color-primary-light)]"
              onClick={() => navigate("/medico/agenda")}
              data-hover-button
            >
              <span>Ver agenda completa</span>
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[var(--color-primary)]/12 text-[var(--color-primary)]" data-button-island>
                <FontAwesomeIcon icon={faArrowRight} className="h-3 w-3" />
              </span>
            </Button>
          </div>

          <div className="grid gap-3">
            {queueAppointments.length === 0 ? (
              <GlowingCard>
                <div className="flex flex-col items-center gap-3 py-6">
                  <FontAwesomeIcon icon={faCalendarDays} className="h-10 w-10 text-[var(--color-text-3)]" />
                  <p className="text-sm text-[var(--color-text-2)]">Nenhuma consulta agendada para hoje.</p>
                </div>
              </GlowingCard>
            ) : (
              queueAppointments.map((item) => (
                <GlowingCard key={item.id}>
                  <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                    <div className="flex items-center gap-4">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[var(--color-surface-2)]">
                        {item.patient_avatar ? (
                          <img src={item.patient_avatar} alt={item.patient_name} className="h-full w-full object-cover" />
                        ) : (
                          <FontAwesomeIcon icon={faUser} className="h-5 w-5 text-[var(--color-text-3)]" />
                        )}
                      </div>
                      <div>
                        <p className="font-medium text-[var(--color-text)]">{item.patient_name}</p>
                        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-sm text-[var(--color-text-2)]">
                          <span className="inline-flex items-center gap-1">
                            <FontAwesomeIcon icon={faClock} className="h-3.5 w-3.5 text-[var(--color-primary)]" />
                            {formatTime(item.appointment_date)}
                          </span>
                          <span>·</span>
                          <span>{item.specialty}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {!item.doctor_id && (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="h-9 rounded-lg border-[var(--color-border-strong)] text-sm font-medium text-[var(--color-text-2)] hover:bg-[var(--color-surface-2)]"
                          onClick={() => claimAppointment(item.id)}
                          data-hover-button
                        >
                          <span>Assumir</span>
                          <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[var(--color-primary)]/12 text-[var(--color-primary)]" data-button-island>
                            <FontAwesomeIcon icon={faArrowRight} className="h-3 w-3" />
                          </span>
                        </Button>
                      )}
                      <GradientButton
                        height="36px"
                        disabled={loadingVideo || !canStartCall(item.appointment_date)}
                        title={
                          !canStartCall(item.appointment_date)
                            ? "Disponível 15 minutos antes da consulta"
                            : "Iniciar Consulta"
                        }
                        onClick={() => startVideoCall(item.id, item.patient_id)}
                      >
                        {loadingVideo ? (
                          "A iniciar..."
                        ) : (
                          <span className="inline-flex items-center gap-1.5">
                            <FontAwesomeIcon icon={faVideo} className="h-4 w-4" />
                            Iniciar
                          </span>
                        )}
                      </GradientButton>
                    </div>
                  </div>
                </GlowingCard>
              ))
            )}
          </div>
        </div>

        {/* Próximas consultas + Triagens recentes */}
        <div className="grid gap-6 md:grid-cols-2">
          <div>
            <h2 className="mb-4 text-lg font-semibold text-[var(--color-text)]">Próximas Consultas</h2>
            <div className="grid gap-3">
              {upcomingAppointments.length === 0 ? (
                <GlowingCard>
                  <p className="text-sm text-[var(--color-text-2)]">Ainda não há novas consultas futuras.</p>
                </GlowingCard>
              ) : (
                upcomingAppointments.map((item) => (
                  <GlowingCard key={item.id}>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-medium text-[var(--color-text)]">{item.patient_name}</p>
                        <p className="mt-0.5 text-sm text-[var(--color-text-2)]">{item.specialty}</p>
                        <p className="mt-1 text-xs text-[var(--color-text-3)]">
                          {new Date(item.appointment_date).toLocaleDateString("pt-PT", {
                            day: "2-digit",
                            month: "short",
                          })}{" "}
                          · {formatTime(item.appointment_date)}
                        </p>
                      </div>
                      <span
                        className={`inline-flex shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${statusBadgeClasses(item.status)}`}
                      >
                        {statusLabelPt(item.status)}
                      </span>
                    </div>
                  </GlowingCard>
                ))
              )}
            </div>
          </div>

          <div>
            <h2 className="mb-4 text-lg font-semibold text-[var(--color-text)]">Triagens Recentes</h2>
            <div className="grid gap-3">
              {triageReports.length === 0 ? (
                <GlowingCard>
                  <p className="text-sm text-[var(--color-text-2)]">Ainda não há triagens recentes para rever.</p>
                </GlowingCard>
              ) : (
                triageReports.map((report) => (
                  <GlowingCard key={report.id}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-medium text-[var(--color-text)]">
                          {formatSymptoms(report.symptoms)}
                        </p>
                        <p className="mt-0.5 text-xs text-[var(--color-text-3)]">
                          {report.created_at
                            ? new Date(report.created_at).toLocaleDateString("pt-PT", {
                                day: "2-digit",
                                month: "short",
                              })
                            : "Sem data"}
                        </p>
                      </div>
                      <span
                        className={`inline-flex shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          report.urgency_level === "alto"
                            ? "bg-[var(--color-danger-light)] text-[var(--color-danger)]"
                            : report.urgency_level === "moderado"
                              ? "bg-[var(--color-warning-light)] text-[var(--color-warning)]"
                              : "bg-[var(--color-primary-light)] text-[var(--color-primary)]"
                        }`}
                      >
                        {report.urgency_level === "alto"
                          ? "Urgente"
                          : report.urgency_level === "moderado"
                            ? "Moderado"
                            : "Acompanhamento"}
                      </span>
                    </div>
                  </GlowingCard>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </MobileLayout>
  );
};

export default DoctorDashboard;
