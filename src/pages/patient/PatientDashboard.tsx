import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faArrowRight,
  faCalendarDays,
  faComments,
  faHeartbeat,
  faStethoscope,
  faVideo,
} from "@fortawesome/free-solid-svg-icons";

import GlowingCard from "@/components/GlowingCard";
import GradientButton from "@/components/GradientButton";
import MobileLayout from "@/components/MobileLayout";
import StatsCards, { StatItem } from "@/components/StatsCards";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useLuxuryMotion } from "@/hooks/useLuxuryMotion";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

const JOIN_LEAD_MS = 15 * 60 * 1000;
const JOIN_TAIL_MS = 90 * 60 * 1000;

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

function greetingForNow(): string {
  const h = new Date().getHours();
  if (h >= 5 && h < 12) return "Bom dia";
  if (h >= 12 && h < 19) return "Boa tarde";
  return "Boa noite";
}

function formatDayTime(iso: string): { day: string; time: string } {
  const d = new Date(iso);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const cmp = new Date(d);
  cmp.setHours(0, 0, 0, 0);
  const diff = (cmp.getTime() - today.getTime()) / 86400000;
  let day: string;
  if (diff === 0) day = "Hoje";
  else if (diff === 1) day = "Amanhã";
  else if (diff === -1) day = "Ontem";
  else {
    day = d.toLocaleDateString("pt-PT", { day: "numeric", month: "short", year: "numeric" });
  }
  const time = d.toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit" });
  return { day, time };
}

function statusBadgeClasses(status: string): string {
  const s = status.toLowerCase();
  if (s === "cancelada") {
    return "bg-[var(--color-surface-2)] text-[var(--color-text-2)]";
  }
  if (s === "concluída" || s === "concluida") {
    return "bg-[var(--color-success-light)] text-[var(--color-success)]";
  }
  return "bg-[var(--color-primary-light)] text-[var(--color-primary)]";
}

function statusLabelPt(status: string): string {
  const s = status.toLowerCase();
  if (s === "agendada") return "Agendada";
  if (s === "cancelada") return "Cancelada";
  if (s === "concluída" || s === "concluida") return "Concluída";
  return status;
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

const PatientDashboard = () => {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const scopeRef = useRef<HTMLDivElement>(null!);
  useLuxuryMotion(scopeRef);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const patientName = profile?.name?.split(" ")[0] || "Paciente";
  const greetingLine = `${greetingForNow()}, ${patientName}.`;

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }

    let cancelled = false;

    (async () => {
      setLoadError(null);
      const { data, error } = await supabase
        .from("appointments")
        .select("*, doctor:profiles(name, avatar_url)")
        .eq("patient_id", user.id)
        .order("appointment_date", { ascending: true });

      if (cancelled) return;

      if (error) {
        setLoadError("Não foi possível carregar as consultas. Tente novamente.");
        setAppointments([]);
      } else {
        setAppointments((data as unknown as Appointment[]) ?? []);
      }
      setLoading(false);
    })();

    return () => {
      cancelled = true;
    };
  }, [user]);

  const nextAppointment = useMemo(() => {
    const t0 = Date.now();
    return appointments.find((a) => {
      if (a.status?.toLowerCase() === "cancelada") return false;
      const t = new Date(a.appointment_date).getTime();
      return t > t0 - JOIN_TAIL_MS;
    });
  }, [appointments]);

  const recentAppointments = useMemo(() => {
    const t0 = Date.now();
    return appointments
      .filter((a) => {
        const s = a.status?.toLowerCase() ?? "";
        if (s === "cancelada") return false;
        const t = new Date(a.appointment_date).getTime();
        return t <= t0 - JOIN_TAIL_MS || s === "concluída" || s === "concluida";
      })
      .sort((a, b) => new Date(b.appointment_date).getTime() - new Date(a.appointment_date).getTime())
      .slice(0, 3);
  }, [appointments]);

  const joinAllowed = nextAppointment && isTeleconsulta(nextAppointment.type) && canEnterConsultation(nextAppointment.appointment_date);

  if (loading) {
    return (
      <MobileLayout role="paciente" title={greetingLine}>
        <div className="mx-auto max-w-7xl animate-pulse space-y-4 px-4 pb-24 pt-2 lg:pb-8">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="h-52 rounded-xl bg-[var(--color-surface-2)]" />
            <div className="h-52 rounded-xl bg-[var(--color-primary-light)]" />
          </div>
          <div className="h-40 rounded-xl bg-[var(--color-surface-2)]" />
          <div className="h-24 rounded-xl bg-[var(--color-surface-2)]" />
        </div>
      </MobileLayout>
    );
  }

  return (
    <MobileLayout role="paciente" title={greetingLine}>
        <motion.div
          ref={scopeRef}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
          className="mx-auto max-w-7xl space-y-4 px-4 pb-24 pt-2 lg:pb-8"
        >
        {loadError ? (
          <div
            role="alert"
            className="rounded-xl border border-[var(--color-danger-light)] bg-[var(--color-danger-light)] px-4 py-3 text-sm text-[var(--color-danger)]"
          >
            {loadError}
          </div>
        ) : null}

        {/* Stats summary */}
        <StatsCards
          className="mb-2"
          stats={[
            {
              label: "Consultas",
              value: appointments.length,
              icon: faCalendarDays,
              iconBg: "bg-[var(--color-primary-light)]",
              iconColor: "text-[var(--color-primary)]",
              subtitle: nextAppointment ? "Próxima agendada" : "Nenhuma agendada",
            },
            {
              label: "Triagem IA",
              value: appointments.filter(a => a.status?.toLowerCase() === "concluída" || a.status?.toLowerCase() === "concluida").length,
              icon: faHeartbeat,
              iconBg: "bg-rose-50",
              iconColor: "text-rose-500",
              subtitle: "Consultas concluídas",
            },
          ]}
        />

        <div className="grid gap-4 md:grid-cols-2">
          {/* Próxima consulta */}
          <GlowingCard as="section" className="flex flex-col">
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-3)]">Próxima consulta</p>
            {nextAppointment ? (
              <>
                <h2 className="mt-2 text-xl font-semibold text-[var(--color-text)]">{nextAppointment.specialty}</h2>
                <p className="mt-1 text-sm text-[var(--color-text-2)]">
                  {nextAppointment.doctor?.name ?? "Equipa clínica"}
                </p>
                {(() => {
                  const { day, time } = formatDayTime(nextAppointment.appointment_date);
                  return (
                    <p className="mt-3 flex items-center gap-2 text-sm text-[var(--color-text-2)]">
                      <FontAwesomeIcon icon={faCalendarDays} className="h-4 w-4 shrink-0 text-[var(--color-primary)]" aria-hidden />
                      <span>
                        {day}, {time}
                      </span>
                    </p>
                  );
                })()}
                <div className="mt-3 flex flex-wrap gap-2">
                  <span
                    className={cn(
                      "inline-flex rounded-full px-3 py-1 text-xs font-medium",
                      isTeleconsulta(nextAppointment.type)
                        ? "bg-[var(--color-primary-light)] text-[var(--color-primary)]"
                        : "bg-[var(--color-surface-2)] text-[var(--color-text-2)]",
                    )}
                  >
                    {isTeleconsulta(nextAppointment.type) ? "Teleconsulta" : nextAppointment.type || "Consulta"}
                  </span>
                  <span className={cn("inline-flex rounded-full px-3 py-1 text-xs font-medium", statusBadgeClasses(nextAppointment.status))}>
                    {statusLabelPt(nextAppointment.status)}
                  </span>
                </div>
                <div className="mt-5 flex flex-wrap gap-3">
                  {isTeleconsulta(nextAppointment.type) ? (
                    joinAllowed ? (
                      <GradientButton
                        height="40px"
                        onClick={() =>
                          navigate(
                            `/videochamada?room=${encodeURIComponent(nextAppointment.id)}&caller=paciente`,
                          )
                        }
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
                  ) : (
                    <Button
                      type="button"
                      variant="outline"
                      className="h-10 rounded-lg border-[var(--color-border-strong)] bg-transparent text-sm font-medium text-[var(--color-text)] hover:bg-[var(--color-surface-2)]"
                      onClick={() => navigate("/paciente/consultas")}
                      data-hover-button
                    >
                      <span>Ver na agenda</span>
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[var(--color-primary)]/12 text-[var(--color-primary)]" data-button-island>
                        <FontAwesomeIcon icon={faCalendarDays} className="h-4 w-4" aria-hidden />
                      </span>
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="ghost"
                    className="h-10 rounded-lg text-sm font-medium text-[var(--color-text-2)] hover:bg-[var(--color-surface-2)]"
                    onClick={() => navigate("/paciente/consultas")}
                    data-hover-button
                  >
                    <span>Marcar outra</span>
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[var(--color-text-2)]/12" data-button-island>
                      <FontAwesomeIcon icon={faArrowRight} className="h-4 w-4" />
                    </span>
                  </Button>
                </div>
              </>
            ) : (
              <>
                <h2 className="mt-2 text-xl font-semibold text-[var(--color-text)]">Ainda sem consultas agendadas</h2>
                <p className="mt-2 text-sm text-[var(--color-text-2)]">Marque a sua primeira consulta para iniciar o acompanhamento na clínica.</p>
                <GradientButton
                  height="40px"
                  className="mt-5"
                  onClick={() => navigate("/paciente/consultas")}
                >
                  Marcar a sua primeira consulta
                  <FontAwesomeIcon icon={faArrowRight} className="ml-2 h-4 w-4" aria-hidden />
                </GradientButton>
              </>
            )}
          </GlowingCard>

          {/* Triagem IA */}
          <GlowingCard as="section" className="flex min-h-[13rem] flex-col">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--color-primary)] text-white">
              <FontAwesomeIcon icon={faStethoscope} className="h-5 w-5" aria-hidden />
            </div>
            <h2 className="mt-4 text-xl font-semibold text-[var(--color-text)]">Triagem IA</h2>
            <p className="mt-2 text-sm text-[var(--color-text-2)]">Como se sente hoje?</p>
            <GradientButton
              height="40px"
              className="mt-auto"
              onClick={() => navigate("/paciente/triagem")}
            >
              Iniciar triagem
              <FontAwesomeIcon icon={faArrowRight} className="ml-2 h-4 w-4" aria-hidden />
            </GradientButton>
          </GlowingCard>
        </div>

        {/* Consultas recentes */}
        <GlowingCard as="section">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-xl font-semibold text-[var(--color-text)]">Consultas recentes</h2>
            <button
              type="button"
              className="text-sm font-medium text-[var(--color-primary)] hover:underline"
              onClick={() => navigate("/paciente/consultas")}
            >
              Ver todas
            </button>
          </div>
          {recentAppointments.length === 0 ? (
            <div className="mt-6 flex flex-col items-center py-6 text-center">
              <FontAwesomeIcon icon={faCalendarDays} className="h-12 w-12 text-[var(--color-text-3)]" aria-hidden />
              <p className="mt-4 text-base font-medium text-[var(--color-text)]">Sem histórico recente</p>
              <p className="mt-1 max-w-sm text-sm text-[var(--color-text-2)]">As consultas concluídas aparecerão aqui após a realização.</p>
            </div>
          ) : (
            <ul className="mt-4 space-y-0 divide-y divide-[var(--color-border)]">
              {recentAppointments.map((a) => {
                const d = new Date(a.appointment_date);
                const dateStr = d.toLocaleDateString("pt-PT", { day: "numeric", month: "short", year: "numeric" });
                return (
                  <li key={a.id} className="py-3 text-sm text-[var(--color-text)] first:pt-0 last:pb-0">
                    {a.specialty} — {dateStr} — {statusLabelPt(a.status)}
                  </li>
                );
              })}
            </ul>
          )}
        </GlowingCard>

        {/* Acções rápidas */}
        <GlowingCard as="section">
          <h2 className="text-xl font-semibold text-[var(--color-text)]">Acções rápidas</h2>
          <div className="mt-4 flex flex-wrap gap-3">
            <Button
              type="button"
              variant="outline"
              className="h-10 rounded-lg border-[var(--color-border-strong)] bg-[var(--color-surface)] text-sm font-medium text-[var(--color-text)] hover:bg-[var(--color-surface-2)]"
              onClick={() => navigate("/paciente/consultas")}
              data-hover-button
            >
              <span>Marcar consulta</span>
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[var(--color-primary)]/12 text-[var(--color-primary)]" data-button-island>
                <FontAwesomeIcon icon={faCalendarDays} className="h-4 w-4" aria-hidden />
              </span>
            </Button>
            <GradientButton
              height="40px"
              onClick={() => navigate("/paciente/triagem")}
            >
              <FontAwesomeIcon icon={faHeartbeat} className="mr-2 h-4 w-4" aria-hidden />
              Triagem IA
            </GradientButton>
            <Button
              type="button"
              variant="outline"
              className="h-10 rounded-lg border-[var(--color-border-strong)] bg-[var(--color-surface)] text-sm font-medium text-[var(--color-text)] hover:bg-[var(--color-surface-2)]"
              onClick={() => navigate("/mensagens")}
              data-hover-button
            >
              <span>Mensagens</span>
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[var(--color-primary)]/12 text-[var(--color-primary)]" data-button-island>
                <FontAwesomeIcon icon={faComments} className="h-4 w-4" aria-hidden />
              </span>
            </Button>
          </div>
        </GlowingCard>
      </motion.div>
    </MobileLayout>
  );
};

export default PatientDashboard;
