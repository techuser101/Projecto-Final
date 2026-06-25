import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faArrowRight,
  faCalendarDays,
  faCaretLeft,
  faComments,
  faHeartbeat,
  faPlus,
  faStethoscope,
  faUsers,
} from "@fortawesome/free-solid-svg-icons";
import MobileLayout from "@/components/MobileLayout";
import { Button } from "@/components/ui/button";
import { useLuxuryMotion } from "@/hooks/useLuxuryMotion";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";

interface Dependent {
  id: string;
  name: string;
  relation: string;
  birthdate: string;
  avatar_url?: string;
}

interface DependentStats {
  appointments: number;
  triages: number;
  messages: number;
}

interface Appointment {
  id: string;
  appointment_date: string;
  specialty: string;
  doctor_name?: string;
  status: string;
}

function ageFromBirthdate(bd: string): string {
  const diff = Date.now() - new Date(bd).getTime();
  const years = Math.floor(diff / 31557600000);
  if (years < 1) {
    const months = Math.floor(diff / 2629800000);
    return `${months} meses`;
  }
  return `${years} anos`;
}

const FamilyDashboard = () => {
  const navigate = useNavigate();
  const { profile, user } = useAuth();
  const scopeRef = useRef<HTMLDivElement>(null!);
  useLuxuryMotion(scopeRef);

  const [selected, setSelected] = useState<string | null>(null);
  const [dependents, setDependents] = useState<Dependent[]>([]);
  const [loading, setLoading] = useState(true);

  const loadDependents = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("dependents")
        .select("*")
        .eq("owner_id", user.id)
        .order("created_at", { ascending: true });

      if (!error && data) setDependents(data as Dependent[]);
    } catch {
      // table may not exist yet — silently fail
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadDependents();
  }, [loadDependents]);

  const activeDependent = useMemo(
    () => dependents.find((d) => d.id === selected),
    [selected, dependents],
  );

  return (
    <MobileLayout role="familia" title="Visão geral familiar">
      <div ref={scopeRef} className="space-y-6">
        <div className="flex items-center gap-3">
          {selected && (
            <button
              type="button"
              onClick={() => setSelected(null)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-2)] transition-colors hover:bg-[var(--color-surface-2)]"
            >
              <FontAwesomeIcon icon={faCaretLeft} className="h-4 w-4" />
            </button>
          )}
          <div>
            <p className="text-sm font-medium text-[var(--color-text-2)]">
              {selected ? "Dependente seleccionado" : profile?.name || "Agregado familiar"}
            </p>
            <h1 className="text-2xl font-semibold tracking-tight text-[var(--color-text)]">
              {selected ? activeDependent?.name : "Visão geral familiar"}
            </h1>
          </div>
        </div>

        {!selected ? (
          <>
            {loading ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[1, 2].map((i) => (
                  <div key={i} className="h-36 animate-pulse rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-2)]" />
                ))}
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {dependents.map((dep) => (
                  <motion.button
                    key={dep.id}
                    type="button"
                    onClick={() => setSelected(dep.id)}
                    className="group relative overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 text-left shadow-[var(--shadow-sm)] transition-all duration-200 hover:shadow-[var(--shadow-md)]"
                    whileHover={{ y: -2 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-[hsl(var(--primary-soft))] text-[hsl(var(--primary-strong))] transition-transform duration-200 group-hover:scale-110">
                      <FontAwesomeIcon icon={faUsers} className="h-5 w-5" />
                    </div>
                    <p className="text-base font-semibold text-[var(--color-text)]">{dep.name}</p>
                    <p className="mt-0.5 text-sm text-[var(--color-text-2)]">
                      {dep.relation} · {ageFromBirthdate(dep.birthdate)}
                    </p>
                    <div className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-[var(--color-primary)]">
                      <span>Ver detalhes</span>
                      <FontAwesomeIcon icon={faArrowRight} className="h-3 w-3" />
                    </div>
                  </motion.button>
                ))}

                <button
                  type="button"
                  onClick={() => navigate("/familia/dependentes")}
                  className="flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[var(--color-border-strong)] bg-[var(--color-surface)] p-5 text-[var(--color-text-3)] transition-colors duration-200 hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[hsl(var(--primary-soft))]">
                    <FontAwesomeIcon icon={faPlus} className="h-5 w-5" />
                  </div>
                  <span className="text-sm font-medium">Adicionar dependente</span>
                </button>
              </div>
            )}

            {!loading && dependents.length === 0 && (
              <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-8 text-center shadow-[var(--shadow-sm)]">
                <FontAwesomeIcon icon={faUsers} className="mb-3 h-8 w-8 text-[var(--color-text-3)]" />
                <p className="text-sm font-medium text-[var(--color-text)]">Nenhum dependente adicionado</p>
                <p className="mt-1 text-xs text-[var(--color-text-2)]">
                  Adicione os membros da sua família para gerir as suas consultas.
                </p>
                <Button
                  className="mt-4"
                  size="sm"
                  onClick={() => navigate("/familia/dependentes")}
                >
                  Adicionar dependente
                </Button>
              </div>
            )}

            {!loading && dependents.length > 0 && (
              <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-[var(--shadow-sm)]">
                <div className="flex items-center gap-3 text-[var(--color-text-3)]">
                  <FontAwesomeIcon icon={faHeartbeat} className="h-6 w-6" />
                  <p className="text-sm">Seleccione um dependente para ver consultas, triagem e histórico clínico.</p>
                </div>
              </div>
            )}
          </>
        ) : (
          <DashboardForDependent
            dependent={activeDependent!}
            familyUserId={user?.id || ""}
          />
        )}
      </div>
    </MobileLayout>
  );
};

function DashboardForDependent({
  dependent,
  familyUserId,
}: {
  dependent: Dependent;
  familyUserId: string;
}) {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DependentStats>({ appointments: 0, triages: 0, messages: 0 });
  const [upcoming, setUpcoming] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        // Load appointments for this dependent
        const { data: appts } = await supabase
          .from("appointments")
          .select("id, appointment_date, specialty, status, doctor:profiles!doctor_id(name)")
          .eq("dependent_id", dependent.id)
          .order("appointment_date", { ascending: true });

        const apptList = (appts || []) as unknown as Appointment[];
        const now = new Date();
        const upcomingAppts = apptList.filter(
          (a) => new Date(a.appointment_date) >= now
        ).slice(0, 3);

        // Load triage count for this dependent
        const { count: triageCount } = await supabase
          .from("triage_conversations")
          .select("id", { count: "exact", head: true })
          .eq("dependent_id", dependent.id);

        setStats({
          appointments: upcomingAppts.length,
          triages: triageCount || 0,
          messages: 0,
        });
        setUpcoming(upcomingAppts);
      } catch {
        // graceful fallback
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [dependent.id]);

  const formatDate = (iso: string) => {
    const d = new Date(iso);
    const today = new Date();
    const tomorrow = new Date();
    tomorrow.setDate(today.getDate() + 1);
    if (d.toDateString() === today.toDateString()) return `Hoje, ${d.toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit" })}`;
    if (d.toDateString() === tomorrow.toDateString()) return `Amanhã, ${d.toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit" })}`;
    return d.toLocaleDateString("pt-PT", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
  };

  if (loading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-24 animate-pulse rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-2)]" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-sm)]">
          <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-[hsl(var(--primary-soft))] text-[hsl(var(--primary-strong))]">
            <FontAwesomeIcon icon={faCalendarDays} className="h-5 w-5" />
          </div>
          <p className="text-2xl font-semibold text-[var(--color-text)]">{stats.appointments}</p>
          <p className="text-sm text-[var(--color-text-2)]">Consultas marcadas</p>
        </div>
        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-sm)]">
          <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-[rgba(233,123,98,0.12)] text-[hsl(var(--destructive))]">
            <FontAwesomeIcon icon={faHeartbeat} className="h-5 w-5" />
          </div>
          <p className="text-2xl font-semibold text-[var(--color-text)]">{stats.triages}</p>
          <p className="text-sm text-[var(--color-text-2)]">Triagens realizadas</p>
        </div>
        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-sm)]">
          <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-[rgba(37,99,235,0.12)] text-[var(--color-accent)]">
            <FontAwesomeIcon icon={faComments} className="h-5 w-5" />
          </div>
          <p className="text-2xl font-semibold text-[var(--color-text)]">{stats.messages}</p>
          <p className="text-sm text-[var(--color-text-2)]">Mensagens não lidas</p>
        </div>
      </div>

      <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-sm)]">
        <div className="flex items-center justify-between border-b border-[var(--color-border)] px-5 py-4">
          <h2 className="text-sm font-semibold text-[var(--color-text)]">Próximas consultas</h2>
          <button
            type="button"
            onClick={() => navigate("/familia/consultas")}
            className="text-xs font-medium text-[var(--color-primary)] hover:underline"
          >
            Ver todas
          </button>
        </div>
        <div className="divide-y divide-[var(--color-border)]">
          {upcoming.length === 0 ? (
            <div className="px-5 py-8 text-center">
              <FontAwesomeIcon icon={faCalendarDays} className="mb-2 h-6 w-6 text-[var(--color-text-3)]" />
              <p className="text-sm text-[var(--color-text-2)]">Sem consultas agendadas</p>
            </div>
          ) : (
            upcoming.map((appt) => (
              <div key={appt.id} className="flex items-center justify-between px-5 py-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[hsl(var(--primary-soft))] text-[hsl(var(--primary-strong))]">
                    <FontAwesomeIcon icon={faStethoscope} className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-[var(--color-text)]">{appt.specialty || "Consulta"}</p>
                    <p className="text-xs text-[var(--color-text-2)]">{formatDate(appt.appointment_date)}</p>
                  </div>
                </div>
                <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                  appt.status === "confirmada"
                    ? "bg-green-50 text-green-700"
                    : "bg-blue-50 text-blue-700"
                }`}>
                  {appt.status}
                </span>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="flex gap-3">
        <Button onClick={() => navigate("/familia/consultas")} className="flex-1" data-hover-button>
          <span>Marcar consulta</span>
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/18" data-button-island>
            <FontAwesomeIcon icon={faCalendarDays} className="h-4 w-4" />
          </span>
        </Button>
        <Button variant="outline" onClick={() => navigate("/paciente/triagem")} className="flex-1" data-hover-button>
          <span>Triagem IA</span>
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[var(--color-primary)]/12 text-[var(--color-primary)]" data-button-island>
            <FontAwesomeIcon icon={faHeartbeat} className="h-4 w-4" />
          </span>
        </Button>
      </div>
    </div>
  );
}

export default FamilyDashboard;
