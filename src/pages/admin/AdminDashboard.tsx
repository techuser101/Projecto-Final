import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faCalendarDays,
  faChartLine,
  faHeartbeat,
  faRightFromBracket,
  faStethoscope,
  faUsers,
} from "@fortawesome/free-solid-svg-icons";

import GlowingCard from "@/components/GlowingCard";
import MobileLayout from "@/components/MobileLayout";
import StatsCards, { StatItem } from "@/components/StatsCards";
import { Button } from "@/components/ui/button";
import { useLuxuryMotion } from "@/hooks/useLuxuryMotion";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";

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

type AdminTab = "inicio" | "consultas" | "utilizadores" | "medicos" | "estatisticas";

const tabConfig: { key: AdminTab; label: string; icon: IconDefinition }[] = [
  { key: "inicio", label: "Início", icon: faHeartbeat },
  { key: "consultas", label: "Consultas", icon: faCalendarDays },
  { key: "utilizadores", label: "Utilizadores", icon: faUsers },
  { key: "medicos", label: "Médicos", icon: faStethoscope },
  { key: "estatisticas", label: "Estatísticas", icon: faChartLine },
];

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { signOut } = useAuth();
  const scopeRef = useRef<HTMLDivElement>(null!);
  useLuxuryMotion(scopeRef);
  const [stats, setStats] = useState({ patients: 0, doctors: 0, appointments: 0, triages: 0 });
  const [recentAppointments, setRecentAppointments] = useState<Record<string, unknown>[]>([]);
  const [doctorsOnline, setDoctorsOnline] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);

  const activeTab: AdminTab = useMemo(() => {
    const t = searchParams.get("tab") as AdminTab;
    return tabConfig.some((c) => c.key === t) ? t : "inicio";
  }, [searchParams]);

  const setTab = (tab: AdminTab) => {
    if (tab === "inicio") {
      setSearchParams({});
    } else {
      setSearchParams({ tab });
    }
  };

  useEffect(() => {
    const load = async () => {
      const [patients, doctors, appointmentCount, appointments, triages] = await Promise.all([
        supabase.from("user_roles").select("user_id", { count: "exact", head: true }).eq("role", "paciente"),
        supabase.from("user_roles").select("user_id", { count: "exact", head: true }).eq("role", "medico"),
        supabase.from("appointments").select("id", { count: "exact", head: true }),
        supabase.from("appointments").select("*").order("created_at", { ascending: false }).limit(8),
        supabase.from("triage_sessions").select("id", { count: "exact", head: true }),
      ]);

      setStats({
        patients: patients.count || 0,
        doctors: doctors.count || 0,
        appointments: appointmentCount.count || 0,
        triages: triages.count || 0,
      });

      const { data: medicoIds } = await supabase.from("user_roles").select("user_id").eq("role", "medico");
      if (medicoIds?.length) {
        const ids = medicoIds.map((r) => r.user_id);
        const { data: profiles } = await supabase.from("profiles").select("id, name, avatar_url, updated_at").in("id", ids).limit(5);
        setDoctorsOnline(profiles || []);
      } else {
        setDoctorsOnline([]);
      }

      if (appointments.data?.length) {
        const patientIds = [...new Set(appointments.data.map((item) => item.patient_id))];
        const { data: profiles } = await supabase.from("profiles").select("id, name").in("id", patientIds);
        const nameMap = new Map(profiles?.map((item) => [item.id, item.name]) || []);

        setRecentAppointments(
          appointments.data.map((item) => ({
            ...item,
            patient_name: nameMap.get(item.patient_id) || "Paciente",
          })),
        );
      }

      setLoading(false);
    };

    load();
  }, []);

  const handleLogout = async () => {
    await signOut();
    navigate("/login");
  };

  const todayKey = new Date().toISOString().slice(0, 10);
  const todayAppointmentsCount = recentAppointments.filter(
    (a) => a.appointment_date?.slice(0, 10) === todayKey,
  ).length;

  const statItems: StatItem[] = [
    {
      label: "Consultas",
      value: stats.appointments,
      icon: faCalendarDays,
      iconBg: "bg-[var(--color-primary-light)]",
      iconColor: "text-[var(--color-primary)]",
      subtitle: "Total registadas",
    },
    {
      label: "Consultas Hoje",
      value: todayAppointmentsCount,
      icon: faHeartbeat,
      iconBg: "bg-[var(--color-accent-light)]",
      iconColor: "text-[var(--color-accent)]",
      subtitle: "Agendadas para hoje",
    },
    {
      label: "Médicos",
      value: stats.doctors,
      icon: faStethoscope,
      iconBg: "bg-emerald-50",
      iconColor: "text-emerald-600",
      subtitle: "Activos na plataforma",
    },
    {
      label: "Pacientes",
      value: stats.patients,
      icon: faUsers,
      iconBg: "bg-violet-50",
      iconColor: "text-violet-600",
      subtitle: "Total registados",
    },
  ];

  return (
    <MobileLayout role="admin" title="Operações administrativas">
      <div ref={scopeRef} className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-6 md:px-6">
        <div className="flex items-center justify-between">
          <div className="flex flex-col gap-1">
            <h1 className="text-2xl font-bold text-[var(--color-text)]">Administração</h1>
            <p className="text-sm text-[var(--color-text-2)]">Monitorização do serviço e gestão da clínica</p>
          </div>
          <Button
            type="button"
            variant="outline"
            className="h-10 rounded-lg border-[var(--color-border-strong)] px-4 text-sm font-medium text-[var(--color-text-2)] hover:bg-[var(--color-surface-2)]"
            onClick={handleLogout}
            data-hover-button
          >
            <span>Terminar sessão</span>
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[var(--color-danger)]/12 text-[var(--color-danger)]" data-button-island>
              <FontAwesomeIcon icon={faRightFromBracket} className="h-4 w-4" />
            </span>
          </Button>
        </div>

        <div className="flex gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-2)] p-1 overflow-x-auto">
          {tabConfig.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium whitespace-nowrap transition-colors ${
                activeTab === t.key
                  ? "bg-[var(--color-surface)] text-[var(--color-primary)] shadow-[var(--shadow-sm)]"
                  : "text-[var(--color-text-2)] hover:text-[var(--color-text)]"
              }`}
            >
              <FontAwesomeIcon icon={t.icon} className="h-4 w-4" />
              {t.label}
            </button>
          ))}
        </div>

        {activeTab === "inicio" && (
          <>
            <StatsCards stats={statItems} className="mb-6" />

            <div className="grid gap-6 md:grid-cols-2">
              <div>
                <h2 className="mb-4 text-lg font-semibold text-[var(--color-text)]">Consultas Recentes</h2>
                <div className="grid gap-3">
                  {loading ? (
                    <GlowingCard>
                      <div className="flex items-center gap-3">
                        <div className="h-5 w-5 animate-pulse rounded-full bg-[var(--color-surface-2)]" />
                        <p className="text-sm text-[var(--color-text-2)]">A carregar registos...</p>
                      </div>
                    </GlowingCard>
                  ) : recentAppointments.length === 0 ? (
                    <GlowingCard>
                      <div className="flex flex-col items-center gap-3 py-6">
                        <FontAwesomeIcon icon={faCalendarDays} className="h-10 w-10 text-[var(--color-text-3)]" />
                        <p className="text-sm text-[var(--color-text-2)]">Ainda não há consultas registadas.</p>
                      </div>
                    </GlowingCard>
                  ) : (
                    recentAppointments.slice(0, 6).map((appointment) => (
                      <GlowingCard key={appointment.id}>
                        <div className="flex flex-wrap items-start justify-between gap-4">
                          <div>
                            <p className="font-medium text-[var(--color-text)]">{appointment.patient_name}</p>
                            <p className="mt-0.5 text-sm text-[var(--color-text-2)]">{appointment.specialty}</p>
                            <p className="mt-1 text-xs text-[var(--color-text-3)]">
                              {new Date(appointment.appointment_date).toLocaleDateString("pt-PT", {
                                day: "2-digit",
                                month: "short",
                              })}{" "}
                              ·{" "}
                              {new Date(appointment.appointment_date).toLocaleTimeString("pt-PT", {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </p>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <span
                              className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${statusBadgeClasses(appointment.status)}`}
                            >
                              {statusLabelPt(appointment.status)}
                            </span>
                            <span className="inline-flex rounded-full bg-[var(--color-surface-2)] px-2.5 py-0.5 text-xs font-medium text-[var(--color-text-2)]">
                              {appointment.type}
                            </span>
                          </div>
                      </div>
                    </GlowingCard>
                  ))
                    )
                  }
                </div>
              </div>

              <div>
                <h2 className="mb-4 text-lg font-semibold text-[var(--color-text)]">Médicos Online</h2>
                <div className="grid gap-3">
                  {loading ? (
                    <GlowingCard>
                      <div className="flex items-center gap-3">
                        <div className="h-5 w-5 animate-pulse rounded-full bg-[var(--color-surface-2)]" />
                        <p className="text-sm text-[var(--color-text-2)]">A carregar...</p>
                      </div>
                    </GlowingCard>
                  ) : doctorsOnline.length === 0 ? (
                    <GlowingCard>
                      <div className="flex flex-col items-center gap-3 py-6">
                        <FontAwesomeIcon icon={faStethoscope} className="h-10 w-10 text-[var(--color-text-3)]" />
                        <p className="text-sm text-[var(--color-text-2)]">Nenhum médico online no momento.</p>
                      </div>
                    </GlowingCard>
                  ) : (
                    doctorsOnline.map((doc) => (
                      <GlowingCard key={doc.id}>
                        <div className="flex items-center gap-3">
                          <div className="relative flex h-10 w-10 items-center justify-center overflow-hidden rounded-full bg-[var(--color-surface-2)]">
                            {doc.avatar_url ? (
                              <img src={doc.avatar_url} alt={doc.name} className="h-full w-full object-cover" />
                            ) : (
                              <FontAwesomeIcon icon={faStethoscope} className="h-5 w-5 text-[var(--color-text-3)]" />
                            )}
                            <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-[var(--color-success)] ring-2 ring-[var(--color-surface)]" />
                          </div>
                          <div>
                            <p className="text-sm font-medium text-[var(--color-text)]">{doc.name || "Médico"}</p>
                            <p className="text-xs text-[var(--color-text-2)]">Online</p>
                      </div>
                      </div>
                    </GlowingCard>
                  ))
                    )
                  }
                  </div>
                </div>
              </div>
            </>
          )}

          {activeTab === "consultas" && (
            <GlowingCard>
            <div className="flex flex-col items-center gap-3 py-12 text-center">
              <FontAwesomeIcon icon={faCalendarDays} className="h-12 w-12 text-[var(--color-text-3)]" />
              <h3 className="text-lg font-medium text-[var(--color-text)]">Gestão de Consultas</h3>
              <p className="max-w-md text-sm text-[var(--color-text-2)]">
                Consulte e filtre todas as consultas da clínica por estado, especialidade e data.
              </p>
            </div>
          </GlowingCard>
        )}

        {activeTab === "utilizadores" && (
          <GlowingCard>
            <div className="flex flex-col items-center gap-3 py-12 text-center">
              <FontAwesomeIcon icon={faUsers} className="h-12 w-12 text-[var(--color-text-3)]" />
              <h3 className="text-lg font-medium text-[var(--color-text)]">Utilizadores</h3>
              <p className="max-w-md text-sm text-[var(--color-text-2)]">
                Gerir pacientes registados na plataforma e visualizar os seus perfis.
              </p>
            </div>
          </GlowingCard>
        )}

        {activeTab === "medicos" && (
          <GlowingCard>
            <div className="flex flex-col items-center gap-3 py-12 text-center">
              <FontAwesomeIcon icon={faStethoscope} className="h-12 w-12 text-[var(--color-text-3)]" />
              <h3 className="text-lg font-medium text-[var(--color-text)]">Equipa Médica</h3>
              <p className="max-w-md text-sm text-[var(--color-text-2)]">
                Visualizar médicos activos, horários e especialidades disponíveis na clínica.
              </p>
            </div>
          </GlowingCard>
        )}

        {activeTab === "estatisticas" && (
          <GlowingCard>
            <div className="flex flex-col items-center gap-3 py-12 text-center">
              <FontAwesomeIcon icon={faChartLine} className="h-12 w-12 text-[var(--color-text-3)]" />
              <h3 className="text-lg font-medium text-[var(--color-text)]">Estatísticas</h3>
              <p className="max-w-md text-sm text-[var(--color-text-2)]">
                Métricas detalhadas de atendimentos, triagens e actividade da clínica.
              </p>
            </div>
          </GlowingCard>
        )}
      </div>
    </MobileLayout>
  );
};

export default AdminDashboard;
