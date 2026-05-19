import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCalendarDays, faCaretLeft, faClockRotateLeft, faFileLines, faHeartbeat } from "@fortawesome/free-solid-svg-icons";

import EmptyState from "@/components/EmptyState";
import MobileLayout from "@/components/MobileLayout";
import { useAuth } from "@/contexts/AuthContext";
import { useLuxuryMotion } from "@/hooks/useLuxuryMotion";
import { supabase } from "@/integrations/supabase/client";

const iconMap = {
  triage: faHeartbeat,
  appointment: faCalendarDays,
  file: faFileLines,
} as const;

const toneMap = {
  triage: "bg-[hsl(var(--primary-soft))] text-[hsl(var(--primary-strong))]",
  appointment: "bg-[hsl(var(--info)/0.12)] text-[hsl(var(--info))]",
  file: "bg-[hsl(var(--panel))] text-foreground",
} as const;

const HealthTimeline = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const timelineRef = useRef<HTMLDivElement>(null);
  const [events, setEvents] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);

  useLuxuryMotion(timelineRef, [events.length, loading]);

  useEffect(() => {
    if (!user) {
      return;
    }

    const load = async () => {
      const [triages, appointments, files] = await Promise.all([
        supabase.from("triage_sessions").select("*").eq("patient_id", user.id).order("created_at", { ascending: false }).limit(20),
        supabase.from("appointments").select("*").eq("patient_id", user.id).order("appointment_date", { ascending: false }).limit(20),
        supabase.from("medical_files").select("*").eq("patient_id", user.id).order("created_at", { ascending: false }).limit(10),
      ]);

      const merged: Record<string, unknown>[] = [];

      triages.data?.forEach((item) =>
        merged.push({
          date: item.created_at,
          title: "Triagem concluída",
          desc: `Sintomas: ${item.symptoms || "Sem detalhes"} · Urgência: ${item.urgency_level || "não classificada"}`,
          type: "triage",
        }),
      );

      appointments.data?.forEach((item) =>
        merged.push({
          date: item.appointment_date,
          title: `Consulta · ${item.specialty}`,
          desc: `${item.type} · Estado: ${item.status}${item.notes ? ` · ${item.notes}` : ""}`,
          type: "appointment",
        }),
      );

      files.data?.forEach((item) =>
        merged.push({
          date: item.created_at,
          title: `Arquivo · ${item.file_name}`,
          desc: item.description || item.file_type,
          type: "file",
        }),
      );

      merged.sort((first, second) => new Date(second.date).getTime() - new Date(first.date).getTime());
      setEvents(merged);
      setLoading(false);
    };

    load();
  }, [user]);

  const groupedEvents = useMemo(() => {
    const groups: Record<string, Record<string, unknown>[]> = {};

    events.forEach((event: Record<string, unknown>) => {
      const key = event.date.slice(0, 10);
      if (!groups[key]) {
        groups[key] = [];
      }
      groups[key].push(event);
    });

    return groups;
  }, [events]);

  return (
    <MobileLayout role="paciente" title="Histórico clínico">
      <div ref={timelineRef} className="mx-auto flex max-w-[82rem] flex-col gap-6">
        <section className="surface-shell" data-animate data-hover-card>
          <div className="surface-core px-6 py-6 md:px-8 md:py-8">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <span className="eyebrow-tag">timeline</span>
                <h2 className="mt-5 text-3xl font-semibold tracking-[-0.06em] text-foreground md:text-4xl">
                  Linha do seu cuidado
                </h2>
                <p className="mt-3 max-w-[42rem] text-sm leading-7 text-muted-foreground md:text-base">
                  Consulte triagens, consultas e arquivos médicos numa sequência única, organizada para leitura rápida antes de cada atendimento.
                </p>
              </div>

              <button
                type="button"
                onClick={() => navigate("/paciente")}
                className="inline-flex items-center gap-2 rounded-full bg-[hsl(var(--panel))] px-4 py-3 text-sm font-semibold text-foreground transition-all duration-500 ease-luxe hover:bg-white"
              >
                <FontAwesomeIcon icon={faCaretLeft} className="h-4 w-4" />
                Voltar ao painel
              </button>
            </div>
          </div>
        </section>

        <section className="surface-shell" data-animate data-hover-card>
          <div className="surface-core px-6 py-6 md:px-8 md:py-8">
            {loading ? (
              <div className="flex flex-col items-center gap-4 py-16">
                <div className="flex items-center gap-3">
                  <div className="h-4 w-4 animate-pulse rounded-full bg-[hsl(var(--primary))]" />
                  <div className="h-4 w-24 animate-pulse rounded bg-[var(--color-surface-2)]" />
                </div>
                <div className="flex items-center gap-3">
                  <div className="h-4 w-4 animate-pulse rounded-full bg-[hsl(var(--primary))]" />
                  <div className="h-4 w-40 animate-pulse rounded bg-[var(--color-surface-2)]" />
                </div>
                <div className="flex items-center gap-3">
                  <div className="h-4 w-4 animate-pulse rounded-full bg-[hsl(var(--primary))]" />
                  <div className="h-4 w-32 animate-pulse rounded bg-[var(--color-surface-2)]" />
                </div>
              </div>
            ) : events.length === 0 ? (
              <EmptyState
                icon={faHeartbeat}
                title="O histórico ainda está vazio"
                description="Assim que concluir triagens, consultas ou uploads clínicos, eles serão organizados aqui automaticamente."
              />
            ) : (
              <div className="space-y-8">
                {Object.entries(groupedEvents).map(([date, items]) => (
                  <div key={date}>
                    <div className="mb-4 flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[hsl(var(--primary-soft))] text-[hsl(var(--primary-strong))]">
                        <FontAwesomeIcon icon={faCalendarDays} className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold tracking-[-0.02em] text-foreground">
                          {new Date(`${date}T00:00:00`).toLocaleDateString("pt-PT", {
                            day: "2-digit",
                            month: "long",
                            year: "numeric",
                          })}
                        </p>
                        <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">atividade clínica do dia</p>
                      </div>
                    </div>

                    <div className="grid gap-3">
                      {items.map((item, index) => {
                        const Icon = iconMap[item.type as keyof typeof iconMap] || faFileLines;
                        const tone = toneMap[item.type as keyof typeof toneMap] || "bg-[hsl(var(--panel))] text-foreground";

                        return (
                          <div key={`${item.title}-${index}`} className="rounded-[1.75rem] border border-[hsl(var(--border))] bg-[hsl(var(--panel))] px-5 py-5">
                            <div className="flex flex-wrap items-start justify-between gap-4">
                              <div className="inline-flex items-start gap-3">
                                <div className={`flex h-11 w-11 items-center justify-center rounded-full ${tone}`}>
                                  <FontAwesomeIcon icon={Icon} className="h-5 w-5" />
                                </div>
                                <div>
                                  <p className="text-base font-semibold tracking-[-0.03em] text-foreground">{item.title}</p>
                                  <p className="mt-2 max-w-[48rem] text-sm leading-6 text-muted-foreground">{item.desc}</p>
                                </div>
                              </div>

                              <span className="rounded-full bg-white px-3 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                                {new Date(item.date).toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit" })}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </MobileLayout>
  );
};

export default HealthTimeline;
