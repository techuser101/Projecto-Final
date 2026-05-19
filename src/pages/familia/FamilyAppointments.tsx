import { useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowRight, faCalendarDays, faStethoscope, faFilter } from "@fortawesome/free-solid-svg-icons";

import MobileLayout from "@/components/MobileLayout";
import { Button } from "@/components/ui/button";
import { useLuxuryMotion } from "@/hooks/useLuxuryMotion";

interface Dependent {
  id: number;
  name: string;
}

interface Appointment {
  id: number;
  dependentId: number;
  dependentName: string;
  doctor: string;
  specialty: string;
  date: string;
  status: "confirmada" | "pendente" | "realizada" | "cancelada";
}

const MOCK_DEPENDENTS: Dependent[] = [
  { id: 1, name: "Ana Silva" },
  { id: 2, name: "Pedro Silva" },
];

const MOCK_APPOINTMENTS: Appointment[] = [
  { id: 1, dependentId: 1, dependentName: "Ana Silva", doctor: "Dr.ª Mendes", specialty: "Pediatria", date: "2026-05-15T14:30:00", status: "confirmada" },
  { id: 2, dependentId: 1, dependentName: "Ana Silva", doctor: "Dr. António", specialty: "Oftalmologia", date: "2026-05-20T10:00:00", status: "pendente" },
  { id: 3, dependentId: 2, dependentName: "Pedro Silva", doctor: "Dr.ª Costa", specialty: "Cardiologia", date: "2026-05-22T09:00:00", status: "confirmada" },
  { id: 4, dependentId: 2, dependentName: "Pedro Silva", doctor: "Dr.ª Mendes", specialty: "Medicina Geral", date: "2026-05-10T11:00:00", status: "realizada" },
];

const statusColors: Record<string, string> = {
  confirmada: "bg-[rgba(37,99,235,0.1)] text-[var(--color-accent)]",
  pendente: "bg-[rgba(234,179,8,0.1)] text-[rgb(202,138,4)]",
  realizada: "bg-[var(--color-surface-2)] text-[var(--color-text-3)]",
  cancelada: "bg-[rgba(233,123,98,0.1)] text-[hsl(var(--destructive))]",
};

function formatDate(iso: string) {
  const d = new Date(iso);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const cmp = new Date(d);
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

const FamilyAppointments = () => {
  const scopeRef = useRef<HTMLDivElement>(null!);
  useLuxuryMotion(scopeRef);
  const [filterDependent, setFilterDependent] = useState<number | null>(null);

  const filtered = useMemo(
    () =>
      filterDependent
        ? MOCK_APPOINTMENTS.filter((a) => a.dependentId === filterDependent)
        : MOCK_APPOINTMENTS,
    [filterDependent],
  );

  return (
    <MobileLayout role="familia" title="Consultas do agregado">
      <div ref={scopeRef} className="space-y-6">
        <div className="flex flex-wrap items-center gap-2">
          <FontAwesomeIcon icon={faFilter} className="h-4 w-4 text-[var(--color-text-3)]" />
          <button
            type="button"
            onClick={() => setFilterDependent(null)}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
              filterDependent === null
                ? "bg-[hsl(var(--primary-soft))] text-[hsl(var(--primary-strong))]"
                : "bg-[var(--color-surface-2)] text-[var(--color-text-2)] hover:bg-[var(--color-border)]"
            }`}
          >
            Todos
          </button>
          {MOCK_DEPENDENTS.map((dep) => (
            <button
              key={dep.id}
              type="button"
              onClick={() => setFilterDependent(dep.id)}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                filterDependent === dep.id
                  ? "bg-[hsl(var(--primary-soft))] text-[hsl(var(--primary-strong))]"
                  : "bg-[var(--color-surface-2)] text-[var(--color-text-2)] hover:bg-[var(--color-border)]"
              }`}
            >
              {dep.name}
            </button>
          ))}
        </div>

        <div className="space-y-3">
          {filtered.length === 0 && (
            <div className="flex flex-col items-center gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-8 text-center">
              <FontAwesomeIcon icon={faCalendarDays} className="h-8 w-8 text-[var(--color-text-3)]" />
              <p className="text-sm text-[var(--color-text-2)]">Nenhuma consulta encontrada.</p>
              <Button size="sm" data-hover-button>
                <span>Marcar consulta</span>
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/18" data-button-island>
                  <FontAwesomeIcon icon={faArrowRight} className="h-4 w-4" />
                </span>
              </Button>
            </div>
          )}
          {filtered.map((apt) => {
            const { prefix, time } = formatDate(apt.date);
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
                  <p className="text-sm font-semibold text-[var(--color-text)]">{apt.doctor}</p>
                  <p className="text-xs text-[var(--color-text-3)]">{apt.specialty}</p>
                  <div className="mt-1 flex items-center gap-2">
                    <span className="text-xs font-medium text-[var(--color-text-2)]">
                      {apt.dependentName}
                    </span>
                    <span className="text-[var(--color-text-3)]">&middot;</span>
                    <span className="text-xs text-[var(--color-text-2)]">
                      {prefix}, {time}
                    </span>
                  </div>
                </div>
                <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-[0.65rem] font-semibold uppercase tracking-wide ${statusColors[apt.status]}`}>
                  {apt.status}
                </span>
              </motion.div>
            );
          })}
        </div>
      </div>
    </MobileLayout>
  );
};

export default FamilyAppointments;
