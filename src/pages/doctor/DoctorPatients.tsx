import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  CalendarDots,
  MagnifyingGlass,
  NotePencil,
  Phone,
  Stethoscope,
  UserCircle,
} from "@phosphor-icons/react";
import { toast } from "sonner";

import MobileLayout from "@/components/MobileLayout";
import OperationalPanel from "@/components/OperationalPanel";
import PageHeader from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/contexts/AuthContext";
import { useLuxuryMotion } from "@/hooks/useLuxuryMotion";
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
  const pageRef = useRef<HTMLDivElement>(null);

  const [patients, setPatients] = useState<Patient[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [patientTimeline, setPatientTimeline] = useState<any[]>([]);
  const [showNotes, setShowNotes] = useState(false);
  const [activeNote, setActiveNote] = useState("");
  const [savedDraft, setSavedDraft] = useState<{ content: string; createdAt: string } | null>(null);

  useLuxuryMotion(pageRef, [patients.length, selectedPatient?.id, search, showNotes, Boolean(savedDraft)]);

  useEffect(() => {
    if (!user) {
      return;
    }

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

    const timeline: any[] = [];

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
    if (!selectedPatient) {
      return null;
    }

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

  if (selectedPatient) {
    return (
      <MobileLayout role="medico" title="Dossier do paciente">
        <div ref={pageRef} className="mx-auto flex max-w-[86rem] flex-col gap-6">
          <PageHeader
            eyebrow="dossier clínico"
            title={selectedPatient.name}
            description="Reveja o contexto assistencial deste paciente, acompanhe o historial recente e prepare a próxima consulta a partir de um rascunho local."
            meta={
              <>
                <div className="meta-chip">
                  <Stethoscope className="h-4 w-4 text-[hsl(var(--primary-strong))]" weight="duotone" />
                  {selectedPatientState}
                </div>
                {selectedPatient.lastVisit ? (
                  <div className="meta-chip">
                    <CalendarDots className="h-4 w-4 text-[hsl(var(--primary-strong))]" weight="duotone" />
                    Último registo{" "}
                    {new Date(selectedPatient.lastVisit).toLocaleDateString("pt-PT", {
                      day: "2-digit",
                      month: "short",
                    })}
                  </div>
                ) : null}
              </>
            }
            actions={
              <>
                <Button type="button" variant="outline" onClick={() => setSelectedPatient(null)} data-hover-button>
                  <ArrowLeft className="h-4 w-4" weight="bold" />
                  <span>Voltar à lista</span>
                </Button>
                <Button type="button" onClick={() => setShowNotes((current) => !current)} data-hover-button>
                  <span>{showNotes ? "Fechar rascunho" : "Abrir rascunho"}</span>
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/18" data-button-island>
                    <NotePencil className="h-4 w-4" weight="bold" />
                  </span>
                </Button>
              </>
            }
          />

          <div className="grid gap-6 xl:grid-cols-[minmax(0,0.96fr)_minmax(0,1.04fr)]">
            <div className="grid gap-6">
              <OperationalPanel
                eyebrow="contexto do paciente"
                title="Leitura imediata do dossier"
                description="Identidade, contacto e estado do acompanhamento reunidos antes da revisão cronológica."
                icon={UserCircle}
              >
                <div className="rounded-[1.7rem] border border-[hsl(var(--border))] bg-[linear-gradient(180deg,rgba(255,255,255,0.98),rgba(245,242,236,0.96))] px-5 py-5">
                  <div className="flex flex-wrap items-start gap-4">
                    <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-[1.3rem] bg-[hsl(var(--primary-soft))] text-[hsl(var(--primary-strong))]">
                      {selectedPatient.avatar_url ? (
                        <img src={selectedPatient.avatar_url} alt={selectedPatient.name} className="h-full w-full object-cover" />
                      ) : (
                        <UserCircle className="h-8 w-8" weight="duotone" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="panel-kicker">identificação</p>
                      <p className="mt-2 text-2xl font-semibold tracking-[-0.05em] text-foreground">
                        {selectedPatient.name}
                      </p>
                      <p className="mt-3 text-sm text-muted-foreground">{selectedPatient.email}</p>
                      {selectedPatient.phone ? (
                        <p className="mt-2 inline-flex items-center gap-2 text-sm text-muted-foreground">
                          <Phone className="h-4 w-4 text-[hsl(var(--primary-strong))]" weight="bold" />
                          {selectedPatient.phone}
                        </p>
                      ) : null}
                    </div>
                  </div>

                  <div className="mt-5 section-divider" />
                  <p className="mt-5 text-sm leading-7 text-muted-foreground">{selectedPatientState}</p>
                </div>
              </OperationalPanel>

              <OperationalPanel
                eyebrow="rascunho local"
                title="Notas preparatórias desta sessão"
                description="Este bloco não grava no backend. Serve apenas para apoiar a leitura clínica enquanto estiver neste ecrã."
                icon={NotePencil}
              >
                {showNotes ? (
                  <div className="grid gap-4">
                    <Textarea
                      value={activeNote}
                      onChange={(event) => setActiveNote(event.target.value)}
                      placeholder="Escreva observações, hipóteses ou pontos a validar na próxima consulta."
                    />
                    <Button type="button" className="justify-between" onClick={handleAddNote} data-hover-button>
                      <span>Guardar rascunho local</span>
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/18" data-button-island>
                        <NotePencil className="h-4 w-4" weight="bold" />
                      </span>
                    </Button>
                  </div>
                ) : savedDraft ? (
                  <div className="rounded-[1.6rem] border border-[hsl(var(--border))] bg-[hsl(var(--panel))] px-5 py-5">
                    <p className="panel-kicker">rascunho disponível</p>
                    <p className="mt-2 text-sm leading-7 text-foreground">{savedDraft.content}</p>
                    <p className="mt-4 text-xs uppercase tracking-[0.16em] text-muted-foreground">
                      Guardado localmente às{" "}
                      {new Date(savedDraft.createdAt).toLocaleTimeString("pt-PT", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                ) : (
                  <div className="rounded-[1.6rem] border border-[hsl(var(--border))] bg-[hsl(var(--panel))] px-5 py-5">
                    <p className="text-sm leading-7 text-muted-foreground">
                      Abra um rascunho local para destacar sinais observados, decisões clínicas provisórias ou questões a confirmar na próxima interacção.
                    </p>
                  </div>
                )}
              </OperationalPanel>
            </div>

            <OperationalPanel
              eyebrow="historial recente"
              title="Linha clínica deste paciente"
              description="Triagens e consultas mais recentes organizadas numa sequência única para revisão rápida."
              icon={Stethoscope}
            >
              <div className="grid gap-3">
                {patientTimeline.length === 0 ? (
                  <div className="rounded-[1.6rem] border border-[hsl(var(--border))] bg-[hsl(var(--panel))] px-5 py-5">
                    <p className="text-sm leading-6 text-muted-foreground">
                      Ainda não existem registos clínicos disponíveis para este paciente.
                    </p>
                  </div>
                ) : (
                  patientTimeline.map((event, index) => (
                    <motion.div
                      key={`${event.title}-${index}`}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="rounded-[1.6rem] border border-[hsl(var(--border))] bg-[hsl(var(--panel))] px-5 py-5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-base font-semibold tracking-[-0.03em] text-foreground">{event.title}</p>
                          <p className="mt-2 max-w-[42rem] text-sm leading-6 text-muted-foreground">{event.desc}</p>
                        </div>
                        <span className="rounded-full bg-white px-3 py-2 text-[0.68rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                          {new Date(event.date).toLocaleDateString("pt-PT", {
                            day: "2-digit",
                            month: "short",
                          })}
                        </span>
                      </div>
                    </motion.div>
                  ))
                )}
              </div>
            </OperationalPanel>
          </div>
        </div>
      </MobileLayout>
    );
  }

  return (
    <MobileLayout role="medico" title="Pacientes">
      <div ref={pageRef} className="mx-auto flex max-w-[86rem] flex-col gap-6">
        <PageHeader
          eyebrow="roster clínico"
          title="Pacientes"
          description="Pesquise por nome ou email, abra o dossier certo e aceda ao historial assistencial sem ruído visual desnecessário."
          meta={
            <div className="meta-chip">
              <Stethoscope className="h-4 w-4 text-[hsl(var(--primary-strong))]" weight="duotone" />
              Directório focado no acompanhamento clínico
            </div>
          }
        />

        <div className="grid gap-6 xl:grid-cols-[minmax(18rem,0.4fr)_minmax(0,1fr)]">
          <OperationalPanel
            eyebrow="pesquisa"
            title="Encontrar um paciente"
            description="Procure rapidamente por nome ou email e abra o dossier correspondente."
            icon={MagnifyingGlass}
          >
            <div className="relative">
              <MagnifyingGlass
                className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                weight="bold"
              />
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Pesquisar por nome ou email"
                className="pl-11"
              />
            </div>

            <div className="mt-5 rounded-[1.6rem] border border-[hsl(var(--border))] bg-[hsl(var(--panel))] px-5 py-5">
              <p className="panel-kicker">uso recomendado</p>
              <p className="mt-2 text-sm leading-7 text-muted-foreground">
                Abra o dossier quando precisar de rever triagens, consultas anteriores ou preparar a próxima consulta com um rascunho local.
              </p>
            </div>
          </OperationalPanel>

          <OperationalPanel
            eyebrow="lista clínica"
            title="Dossiers disponíveis"
            description="Cada registo privilegia identidade, contacto e contexto assistencial em vez de contadores ornamentais."
            icon={Stethoscope}
          >
            {loading ? (
              <div className="flex items-center justify-center py-16">
                <Stethoscope className="h-8 w-8 animate-spin text-[hsl(var(--primary))]" weight="bold" />
              </div>
            ) : filteredPatients.length === 0 ? (
              <div className="rounded-[1.7rem] border border-[hsl(var(--border))] bg-[hsl(var(--panel))] px-5 py-5">
                <p className="text-sm leading-6 text-muted-foreground">Nenhum paciente encontrado.</p>
              </div>
            ) : (
              <div className="grid gap-3">
                {filteredPatients.map((patient) => {
                  const statusCopy =
                    (patient.appointmentCount || 0) > 0
                      ? "Com histórico de consultas nesta relação clínica."
                      : (patient.triageCount || 0) > 0
                        ? "Com triagens anteriores disponíveis para revisão."
                        : "Ainda sem histórico recente neste directório.";

                  return (
                    <button
                      key={patient.id}
                      type="button"
                      onClick={() => {
                        setSelectedPatient(patient);
                        setShowNotes(false);
                        setActiveNote("");
                        setSavedDraft(null);
                        void loadTimeline(patient.id);
                      }}
                      className="rounded-[1.7rem] border border-[hsl(var(--border))] bg-[hsl(var(--panel))] px-5 py-5 text-left transition-all duration-500 ease-luxe hover:border-[hsl(var(--primary)/0.24)] hover:bg-white"
                      data-hover-card
                    >
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div className="inline-flex items-start gap-3">
                          <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-[1rem] bg-white text-[hsl(var(--primary-strong))]">
                            {patient.avatar_url ? (
                              <img src={patient.avatar_url} alt={patient.name} className="h-full w-full object-cover" />
                            ) : (
                              <UserCircle className="h-6 w-6" weight="duotone" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="text-base font-semibold tracking-[-0.03em] text-foreground">{patient.name}</p>
                            <p className="mt-1 text-sm text-muted-foreground">{patient.email}</p>
                            {patient.phone ? (
                              <p className="mt-2 inline-flex items-center gap-2 text-sm text-muted-foreground">
                                <Phone className="h-4 w-4 text-[hsl(var(--primary-strong))]" weight="bold" />
                                {patient.phone}
                              </p>
                            ) : null}
                            <p className="mt-3 text-sm leading-6 text-muted-foreground">{statusCopy}</p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {patient.lastVisit ? (
                            <span className="rounded-full bg-white px-3 py-2 text-[0.68rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                              {new Date(patient.lastVisit).toLocaleDateString("pt-PT", {
                                day: "2-digit",
                                month: "short",
                              })}
                            </span>
                          ) : null}
                          <span className="rounded-full bg-[hsl(var(--primary-soft))] px-3 py-2 text-[0.68rem] font-semibold uppercase tracking-[0.16em] text-[hsl(var(--primary-strong))]">
                            Abrir dossier
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </OperationalPanel>
        </div>
      </div>
    </MobileLayout>
  );
};

export default DoctorPatients;
