import { useEffect, useMemo, useRef, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faArrowLeft,
  faCalendarDays,
  faMagnifyingGlass,
  faPenToSquare,
  faPhone,
  faStethoscope,
  faUser,
} from "@fortawesome/free-solid-svg-icons";
import { toast } from "sonner";

import GlowingCard from "@/components/GlowingCard";
import GradientButton from "@/components/GradientButton";
import MobileLayout from "@/components/MobileLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useLuxuryMotion } from "@/hooks/useLuxuryMotion";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";

interface Patient {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  avatar_url: string | null;
  lastVisit?: string;
  triageCount?: number;
  appointmentCount?: number;
}

const DoctorPatients = () => {
  const { user } = useAuth();
  const scopeRef = useRef<HTMLDivElement>(null!);
  useLuxuryMotion(scopeRef);

  const [patients, setPatients] = useState<Patient[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [patientTimeline, setPatientTimeline] = useState<Record<string, unknown>[]>([]);
  const [showNotes, setShowNotes] = useState(false);
  const [activeNote, setActiveNote] = useState("");
  const [savedDraft, setSavedDraft] = useState<{ content: string; createdAt: string } | null>(null);

  useEffect(() => {
    if (!user) return;

    const load = async () => {
      const { data: appointments } = await supabase
        .from("appointments")
        .select("patient_id, appointment_date")
        .eq("doctor_id", user.id)
        .order("appointment_date", { ascending: false });

      if (!appointments || appointments.length === 0) {
        const { data: allPatientRoles } = await supabase
          .from("user_roles")
          .select("user_id")
          .eq("role", "paciente");

        if (allPatientRoles?.length) {
          const { data: profiles } = await supabase
            .from("profiles")
            .select("id, name, email, phone, avatar_url")
            .in("id", allPatientRoles.map((item) => item.user_id));

          if (profiles) {
            const ids = profiles.map((item) => item.id);
            const { data: triages } = await supabase
              .from("triage_sessions")
              .select("id, patient_id")
              .in("patient_id", ids);

            const triageCountByPatient: Record<string, number> = {};
            (triages || []).forEach((item) => {
              triageCountByPatient[item.patient_id] = (triageCountByPatient[item.patient_id] || 0) + 1;
            });

            setPatients(
              profiles.map((item) => ({
                id: item.id,
                name: item.name || item.email || "Paciente",
                email: item.email || "",
                phone: item.phone || null,
                avatar_url: item.avatar_url,
                triageCount: triageCountByPatient[item.id] || 0,
              })),
            );
          }
        }

        setLoading(false);
        return;
      }

      const patientMap = new Map<string, string>();
      const appointmentCountByPatient: Record<string, number> = {};

      appointments.forEach((item) => {
        if (!patientMap.has(item.patient_id)) {
          patientMap.set(item.patient_id, item.appointment_date);
        }
        appointmentCountByPatient[item.patient_id] = (appointmentCountByPatient[item.patient_id] || 0) + 1;
      });

      const { data: triages } = await supabase
        .from("triage_sessions")
        .select("id, patient_id")
        .in("patient_id", Array.from(patientMap.keys()));

      const triageCountByPatient: Record<string, number> = {};
      (triages || []).forEach((item) => {
        triageCountByPatient[item.patient_id] = (triageCountByPatient[item.patient_id] || 0) + 1;
      });

      const { data: profiles } = await supabase
        .from("profiles")
        .select("id, name, email, phone, avatar_url")
        .in("id", Array.from(patientMap.keys()));

      if (profiles) {
        setPatients(
          profiles.map((item) => ({
            id: item.id,
            name: item.name || item.email || "Paciente",
            email: item.email || "",
            phone: item.phone || null,
            avatar_url: item.avatar_url,
            lastVisit: patientMap.get(item.id),
            appointmentCount: appointmentCountByPatient[item.id] || 0,
            triageCount: triageCountByPatient[item.id] || 0,
          })),
        );
      }

      setLoading(false);
    };

    load();
  }, [user]);

  const loadTimeline = async (patientId: string) => {
    const [triages, appointments] = await Promise.all([
      supabase
        .from("triage_sessions")
        .select("*")
        .eq("patient_id", patientId)
        .order("created_at", { ascending: false })
        .limit(10),
      supabase
        .from("appointments")
        .select("*")
        .eq("patient_id", patientId)
        .order("appointment_date", { ascending: false })
        .limit(10),
    ]);

    const timeline: Record<string, unknown>[] = [];

    triages.data?.forEach((item) =>
      timeline.push({
        date: item.created_at,
        title: "Triagem concluída",
        desc: `Sintomas: ${item.symptoms || "Sem detalhe"} · Urgência: ${item.urgency_level || "não classificada"}`,
        type: "triage",
      }),
    );

    appointments.data?.forEach((item) =>
      timeline.push({
        date: item.appointment_date,
        title: `Consulta · ${item.specialty}`,
        desc: `${item.type} · ${item.status}${item.notes ? ` · ${item.notes}` : ""}`,
        type: "appointment",
      }),
    );

    timeline.sort((first, second) => new Date(second.date).getTime() - new Date(first.date).getTime());
    setPatientTimeline(timeline);
  };

  const handleAddNote = () => {
    if (!activeNote.trim()) {
      toast.error("Escreva um rascunho local.");
      return;
    }

    setSavedDraft({ content: activeNote.trim(), createdAt: new Date().toISOString() });
    toast.success("Rascunho guardado apenas neste ecrã.");
    setActiveNote("");
    setShowNotes(false);
  };

  const filteredPatients = patients.filter((patient) => {
    const term = search.toLowerCase();
    return patient.name.toLowerCase().includes(term) || patient.email.toLowerCase().includes(term);
  });

  const selectedPatientState = useMemo(() => {
    if (!selectedPatient) return null;

    if ((selectedPatient.appointmentCount || 0) > 0 && (selectedPatient.triageCount || 0) > 0) {
      return "Percurso com consultas e triagens anteriores.";
    }
    if ((selectedPatient.appointmentCount || 0) > 0) {
      return "Existe acompanhamento por consulta neste dossier.";
    }
    if ((selectedPatient.triageCount || 0) > 0) {
      return "Existem triagens anteriores para apoiar a revisão clínica.";
    }
    return "Ainda sem histórico clínico expressivo nesta relação.";
  }, [selectedPatient]);

  // Detail view
  if (selectedPatient) {
    return (
        <MobileLayout role="medico" title="Dossier do paciente">
          <div ref={scopeRef} className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-6 md:px-6">
          {/* Header */}
          <div className="flex items-start justify-between gap-4">
            <div className="flex flex-col gap-1">
              <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-3)]">
                Dossier clínico
              </p>
              <h1 className="text-2xl font-bold text-[var(--color-text)]">{selectedPatient.name}</h1>
              <p className="text-sm text-[var(--color-text-2)]">{selectedPatientState}</p>
            </div>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                className="h-10 rounded-lg border-[var(--color-border-strong)] px-4 text-sm font-medium text-[var(--color-text-2)] hover:bg-[var(--color-surface-2)]"
                onClick={() => setSelectedPatient(null)}
                data-hover-button
              >
                <span>Voltar</span>
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[var(--color-primary)]/12 text-[var(--color-primary)]" data-button-island>
                  <FontAwesomeIcon icon={faArrowLeft} className="h-4 w-4" />
                </span>
              </Button>
              <GradientButton
                height="40px"
                onClick={() => setShowNotes((current) => !current)}
              >
                <FontAwesomeIcon icon={faPenToSquare} className="mr-1.5 h-4 w-4" />
                {showNotes ? "Fechar rascunho" : "Rascunho"}
              </GradientButton>
            </div>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            {/* Patient info */}
            <GlowingCard>
              <div className="flex flex-col gap-5">
                <div className="flex items-start gap-4">
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[var(--color-surface-2)]">
                    {selectedPatient.avatar_url ? (
                      <img
                        src={selectedPatient.avatar_url}
                        alt={selectedPatient.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <FontAwesomeIcon icon={faUser} className="h-8 w-8 text-[var(--color-text-3)]" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-3)]">
                      Identificação
                    </p>
                    <p className="mt-1 text-xl font-semibold text-[var(--color-text)]">{selectedPatient.name}</p>
                    <p className="mt-0.5 text-sm text-[var(--color-text-2)]">{selectedPatient.email}</p>
                    {selectedPatient.phone ? (
                      <p className="mt-1 inline-flex items-center gap-1.5 text-sm text-[var(--color-text-2)]">
                        <FontAwesomeIcon icon={faPhone} className="h-4 w-4 text-[var(--color-primary)]" />
                        {selectedPatient.phone}
                      </p>
                    ) : null}
                  </div>
                </div>

                <div className="border-t border-[var(--color-border)] pt-4">
                  <p className="text-sm leading-6 text-[var(--color-text-2)]">{selectedPatientState}</p>
                  {selectedPatient.lastVisit && (
                    <p className="mt-2 text-xs text-[var(--color-text-3)]">
                      Último registo:{" "}
                      {new Date(selectedPatient.lastVisit).toLocaleDateString("pt-PT", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </p>
                  )}
                </div>
              </div>
            </GlowingCard>

            {/* Notes */}
            <GlowingCard>
              <div className="flex flex-col gap-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-3)]">
                  Notas preparatórias
                </p>

                {showNotes ? (
                  <div className="grid gap-3">
                    <Textarea
                      value={activeNote}
                      onChange={(event) => setActiveNote(event.target.value)}
                      placeholder="Escreva observações, hipóteses ou pontos a validar na próxima consulta."
                      className="min-h-[100px] rounded-lg border-[var(--color-border-strong)]"
                    />
                    <Button
                      type="button"
                      className="h-10 w-full"
                      onClick={handleAddNote}
                      data-hover-button
                    >
                      <span>Guardar rascunho</span>
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/18" data-button-island>
                        <FontAwesomeIcon icon={faPenToSquare} className="h-4 w-4" />
                      </span>
                    </Button>
                  </div>
                ) : savedDraft ? (
                  <div>
                    <p className="text-sm leading-6 text-[var(--color-text)]">{savedDraft.content}</p>
                    <p className="mt-3 text-xs text-[var(--color-text-3)]">
                      Guardado às{" "}
                      {new Date(savedDraft.createdAt).toLocaleTimeString("pt-PT", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                ) : (
                  <p className="text-sm text-[var(--color-text-2)]">
                    Abra um rascunho para destacar observações ou questões a confirmar na próxima consulta.
                  </p>
                )}
              </div>
            </GlowingCard>
          </div>

          {/* Timeline */}
          <div>
            <h2 className="mb-4 text-lg font-semibold text-[var(--color-text)]">Historial clínico</h2>
            <div className="grid gap-3">
              {patientTimeline.length === 0 ? (
                <GlowingCard>
                  <p className="text-sm text-[var(--color-text-2)]">
                    Ainda não existem registos clínicos disponíveis para este paciente.
                  </p>
                </GlowingCard>
              ) : (
                patientTimeline.map((event, index) => (
                  <GlowingCard key={`${event.title}-${index}`}>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-medium text-[var(--color-text)]">{event.title}</p>
                        <p className="mt-1 text-sm text-[var(--color-text-2)]">{event.desc}</p>
                      </div>
                      <span className="inline-flex shrink-0 rounded-full bg-[var(--color-surface-2)] px-2.5 py-0.5 text-xs font-medium text-[var(--color-text-2)]">
                        {new Date(event.date).toLocaleDateString("pt-PT", {
                          day: "2-digit",
                          month: "short",
                        })}
                      </span>
                    </div>
                  </GlowingCard>
                ))
              )}
            </div>
          </div>
        </div>
      </MobileLayout>
    );
  }

  // List view
  return (
    <MobileLayout role="medico" title="Pacientes">
      <div ref={scopeRef} className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-6 md:px-6">
        {/* Header */}
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-bold text-[var(--color-text)]">Pacientes</h1>
          <p className="text-sm text-[var(--color-text-2)]">
            Pesquise por nome ou email, abra o dossier e aceda ao historial assistencial.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-[280px_1fr]">
          {/* Search sidebar */}
          <GlowingCard>
            <div className="flex flex-col gap-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-3)]">
                Pesquisar
              </p>
              <div className="relative">
                <FontAwesomeIcon
                  icon={faMagnifyingGlass}
                  className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-text-3)]"
                />
                <Input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Nome ou email"
                  className="pl-9"
                />
              </div>
              <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-2)] p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-3)]">
                  Sugestão
                </p>
                <p className="mt-1 text-sm text-[var(--color-text-2)]">
                  Abra o dossier para rever triagens, consultas anteriores ou preparar a próxima consulta.
                </p>
              </div>
            </div>
          </GlowingCard>

          {/* Patient list */}
          <div className="grid gap-3">
            {loading ? (
              Array.from({ length: 4 }).map((_, i) => (
                <GlowingCard key={i}>
                  <div className="flex items-center gap-4">
                    <div className="h-12 w-12 animate-pulse rounded-xl bg-[var(--color-surface-2)]" />
                    <div className="flex-1 space-y-2">
                      <div className="h-4 w-40 animate-pulse rounded bg-[var(--color-surface-2)]" />
                      <div className="h-3 w-56 animate-pulse rounded bg-[var(--color-surface-2)]" />
                    </div>
                  </div>
                </GlowingCard>
              ))
            ) : filteredPatients.length === 0 ? (
              <GlowingCard>
                <div className="flex flex-col items-center gap-3 py-6">
                  <FontAwesomeIcon icon={faMagnifyingGlass} className="h-10 w-10 text-[var(--color-text-3)]" />
                  <p className="text-sm text-[var(--color-text-2)]">Nenhum paciente encontrado.</p>
                </div>
              </GlowingCard>
            ) : (
              filteredPatients.map((patient) => {
                const statusCopy =
                  (patient.appointmentCount || 0) > 0
                    ? "Com histórico de consultas nesta relação clínica."
                    : (patient.triageCount || 0) > 0
                      ? "Com triagens anteriores disponíveis para revisão."
                      : "Ainda sem histórico recente neste directório.";

                return (
                  <GlowingCard key={patient.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedPatient(patient);
                        setShowNotes(false);
                        setActiveNote("");
                        setSavedDraft(null);
                        void loadTimeline(patient.id);
                      }}
                      className="w-full text-left"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div className="flex items-start gap-3">
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[var(--color-surface-2)]">
                            {patient.avatar_url ? (
                              <img
                                src={patient.avatar_url}
                                alt={patient.name}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <FontAwesomeIcon icon={faUser} className="h-6 w-6 text-[var(--color-text-3)]" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="font-medium text-[var(--color-text)]">{patient.name}</p>
                            <p className="mt-0.5 text-sm text-[var(--color-text-2)]">{patient.email}</p>
                            {patient.phone ? (
                              <p className="mt-1 inline-flex items-center gap-1.5 text-sm text-[var(--color-text-2)]">
                                <FontAwesomeIcon icon={faPhone} className="h-3.5 w-3.5 text-[var(--color-primary)]" />
                                {patient.phone}
                              </p>
                            ) : null}
                            <p className="mt-2 text-sm text-[var(--color-text-2)]">{statusCopy}</p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {patient.lastVisit && (
                            <span className="inline-flex rounded-full bg-[var(--color-surface-2)] px-2.5 py-0.5 text-xs font-medium text-[var(--color-text-2)]">
                              <FontAwesomeIcon icon={faCalendarDays} className="mr-1 h-3 w-3" />
                              {new Date(patient.lastVisit).toLocaleDateString("pt-PT", {
                                day: "2-digit",
                                month: "short",
                              })}
                            </span>
                          )}
                          <span className="inline-flex rounded-full bg-[var(--color-primary-light)] px-2.5 py-0.5 text-xs font-medium text-[var(--color-primary)]">
                            Abrir dossier
                          </span>
                        </div>
                      </div>
                    </button>
                  </GlowingCard>
                );
              })
            )}
          </div>
        </div>
      </div>
    </MobileLayout>
  );
};

export default DoctorPatients;
