import { useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faArrowRight,
  faCalendarDays,
  faCaretLeft,
  faComments,
  faHeartbeat,
  faStethoscope,
  faUsers,
} from "@fortawesome/free-solid-svg-icons";

import MobileLayout from "@/components/MobileLayout";
import { Button } from "@/components/ui/button";
import { useLuxuryMotion } from "@/hooks/useLuxuryMotion";
import { useAuth } from "@/contexts/AuthContext";

interface Dependent {
  id: number;
  name: string;
  relation: string;
  birthdate: string;
}

const MOCK_DEPENDENTS: Dependent[] = [
  { id: 1, name: "Ana Silva", relation: "Filha", birthdate: "2018-03-12" },
  { id: 2, name: "Pedro Silva", relation: "Cônjuge", birthdate: "1990-07-25" },
];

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
  const { profile } = useAuth();
  const scopeRef = useRef<HTMLDivElement>(null!);
  useLuxuryMotion(scopeRef);
  const [selected, setSelected] = useState<number | null>(null);

  const dependents = MOCK_DEPENDENTS;

  const activeDependent = useMemo(
    () => dependents.find((d) => d.id === selected),
    [selected, dependents],
  );

  return (
    <MobileLayout role="familia" title="Visão geral familiar">
      <div ref={scopeRef} className="space-y-6">
        <div className="flex items-center gap-3">
          {selected ? (
            <button
              type="button"
              onClick={() => setSelected(null)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-2)] transition-colors hover:bg-[var(--color-surface-2)]"
            >
              <FontAwesomeIcon icon={faCaretLeft} className="h-4 w-4" />
            </button>
          ) : null}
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
                    {dep.relation} &middot; {ageFromBirthdate(dep.birthdate)}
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
                  <FontAwesomeIcon icon={faUsers} className="h-5 w-5" />
                </div>
                <span className="text-sm font-medium">Adicionar dependente</span>
              </button>
            </div>

            <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-[var(--shadow-sm)]">
              <div className="flex items-center gap-3 text-[var(--color-text-3)]">
                <FontAwesomeIcon icon={faHeartbeat} className="h-6 w-6" />
                <p className="text-sm">Seleccione um dependente para ver consultas, triagem e histórico clínico.</p>
              </div>
            </div>
          </>
        ) : (
          <DashboardForDependent dependent={activeDependent!} />
        )}
      </div>
    </MobileLayout>
  );
};

function DashboardForDependent({ dependent }: { dependent: Dependent }) {
  const navigate = useNavigate();

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-sm)]">
          <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-[hsl(var(--primary-soft))] text-[hsl(var(--primary-strong))]">
            <FontAwesomeIcon icon={faCalendarDays} className="h-5 w-5" />
          </div>
          <p className="text-2xl font-semibold text-[var(--color-text)]">2</p>
          <p className="text-sm text-[var(--color-text-2)]">Consultas marcadas</p>
        </div>
        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-sm)]">
          <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-[rgba(233,123,98,0.12)] text-[hsl(var(--destructive))]">
            <FontAwesomeIcon icon={faHeartbeat} className="h-5 w-5" />
          </div>
          <p className="text-2xl font-semibold text-[var(--color-text)]">1</p>
          <p className="text-sm text-[var(--color-text-2)]">Triagem disponível</p>
        </div>
        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-sm)]">
          <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-[rgba(37,99,235,0.12)] text-[var(--color-accent)]">
            <FontAwesomeIcon icon={faComments} className="h-5 w-5" />
          </div>
          <p className="text-2xl font-semibold text-[var(--color-text)]">1</p>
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
            Todas as consultas
          </button>
        </div>
        <div className="divide-y divide-[var(--color-border)]">
          {[1, 2].map((i) => (
            <div key={i} className="flex items-center justify-between px-5 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[hsl(var(--primary-soft))] text-[hsl(var(--primary-strong))]">
                  <FontAwesomeIcon icon={faStethoscope} className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-medium text-[var(--color-text)]">Consulta de rotina</p>
                  <p className="text-xs text-[var(--color-text-2)]">
                    Dr.ª Mendes &middot; {i === 1 ? "Hoje, 14:30" : "Amanhã, 10:00"}
                  </p>
                </div>
              </div>
              <Button variant="outline" size="sm" data-hover-button>
                <span>Detalhes</span>
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[var(--color-primary)]/12 text-[var(--color-primary)]" data-button-island>
                  <FontAwesomeIcon icon={faArrowRight} className="h-3 w-3" />
                </span>
              </Button>
            </div>
          ))}
        </div>
      </div>

      <div className="flex gap-3">
        <Button
          onClick={() => navigate("/familia/consultas")}
          className="flex-1"
          data-hover-button
        >
          <span>Marcar consulta</span>
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/18" data-button-island>
            <FontAwesomeIcon icon={faCalendarDays} className="h-4 w-4" />
          </span>
        </Button>
        <Button
          variant="outline"
          onClick={() => navigate("/paciente/triagem")}
          className="flex-1"
          data-hover-button
        >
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
