import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  CalendarDots,
  ChatsCircle,
  Files,
  Heartbeat,
  ShieldCheck,
  Sparkle,
  Stethoscope,
} from "@phosphor-icons/react";

import EmptyState from "@/components/EmptyState";
import MobileLayout from "@/components/MobileLayout";
import OperationalPanel from "@/components/OperationalPanel";
import PageHeader from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { clinicIdentity, clinicServiceReferences } from "@/content/clinic";
import { useAuth } from "@/contexts/AuthContext";
import { useNotifications } from "@/hooks/useNotifications";
import { useLuxuryMotion } from "@/hooks/useLuxuryMotion";
import { supabase } from "@/integrations/supabase/client";

const riskMeta = {
  baixo: {
    label: "Baixo",
    text: "text-[hsl(var(--success))]",
    surface: "bg-[hsl(var(--success)/0.12)]",
  },
  moderado: {
    label: "Moderado",
    text: "text-[hsl(var(--warning))]",
    surface: "bg-[hsl(var(--warning)/0.14)]",
  },
  alto: {
    label: "Alto",
    text: "text-[hsl(var(--destructive))]",
    surface: "bg-[hsl(var(--destructive)/0.12)]",
  },
} as const;

const PatientDashboard = () => {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const { unreadCount } = useNotifications();
  const dashboardRef = useRef<HTMLDivElement>(null);

  const [latestTriage, setLatestTriage] = useState<any>(null);
  const [nextAppointment, setNextAppointment] = useState<any>(null);

  useLuxuryMotion(dashboardRef, [latestTriage?.id, nextAppointment?.id, unreadCount]);

  useEffect(() => {
    if (!user) {
      return;
    }

    supabase
      .from("triage_sessions")
      .select("*")
      .eq("patient_id", user.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .then(({ data }) => {
        if (data?.[0]) {
          setLatestTriage(data[0]);
        }
      });

    supabase
      .from("appointments")
      .select("*")
      .eq("patient_id", user.id)
      .gte("appointment_date", new Date().toISOString())
      .eq("status", "agendada")
      .order("appointment_date", { ascending: true })
      .limit(1)
      .then(({ data }) => {
        if (data?.[0]) {
          setNextAppointment(data[0]);
        }
      });
  }, [user]);

  const appointmentLabel = useMemo(() => {
    if (!nextAppointment?.appointment_date) {
      return null;
    }

    return new Date(nextAppointment.appointment_date).toLocaleDateString("pt-PT", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  }, [nextAppointment]);

  const triageRisk =
    latestTriage?.urgency_level
      ? riskMeta[latestTriage.urgency_level as keyof typeof riskMeta] || riskMeta.baixo
      : riskMeta.baixo;

  const lastEvaluation = latestTriage?.created_at
    ? new Date(latestTriage.created_at).toLocaleDateString("pt-PT", {
        day: "2-digit",
        month: "short",
      })
    : "Sem avaliação recente";

  const quickLinks = [
    {
      title: "Mensagens clínicas",
      copy:
        unreadCount > 0
          ? "Existem respostas por rever no canal clínico."
          : "O canal clínico está sem novas respostas pendentes.",
      path: "/mensagens",
      icon: ChatsCircle,
      badge: unreadCount > 0 ? `${unreadCount}` : null,
    },
    {
      title: "Histórico assistencial",
      copy: "Reveja triagens, consultas, exames e registos na ordem certa antes da próxima marcação.",
      path: "/paciente/historico",
      icon: Files,
      badge: null,
    },
  ];

  const summaryItems = [
    {
      label: "Última avaliação",
      value: lastEvaluation,
      detail: latestTriage?.summary || "Assim que concluir uma nova triagem, o resumo clínico surgirá aqui.",
    },
    {
      label: "Nível de risco",
      value: triageRisk.label,
      detail: latestTriage?.recommended_specialty || "Ainda sem especialidade sugerida.",
    },
    {
      label: "Comunicação",
      value: unreadCount > 0 ? "Há mensagens por rever" : "Sem mensagens pendentes",
      detail:
        unreadCount > 0
          ? "Abra o canal clínico para responder ao acompanhamento em curso."
          : "O canal de contacto está actualizado neste momento.",
    },
  ];

  const patientName = profile?.name?.split(" ")[0] || "Paciente";

  return (
    <MobileLayout role="paciente" title="Painel do paciente">
      <div ref={dashboardRef} className="mx-auto flex max-w-[90rem] flex-col gap-6">
        <PageHeader
          eyebrow="visão do cuidado"
          title={`Olá, ${patientName}`}
          description={`Acompanhe o próximo passo do seu cuidado na ${clinicIdentity.shortName}, retome a triagem quando necessário e mantenha consultas, exames e comunicação clínica no mesmo portal.`}
          meta={
            <>
              <div className="meta-chip">
                <ShieldCheck className="h-4 w-4 text-[hsl(var(--primary-strong))]" weight="duotone" />
                Sessão pronta
              </div>
              <div className={`meta-chip ${triageRisk.text}`}>
                <Heartbeat className="h-4 w-4" weight="duotone" />
                Risco {triageRisk.label.toLowerCase()}
              </div>
            </>
          }
          actions={
            <>
              <Button type="button" variant="outline" onClick={() => navigate("/paciente/consultas")} data-hover-button>
                Ver consultas
              </Button>
              <Button type="button" onClick={() => navigate("/paciente/triagem")} data-hover-button>
                <span>Continuar triagem</span>
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/18" data-button-island>
                  <ArrowRight className="h-4 w-4" weight="bold" />
                </span>
              </Button>
            </>
          }
        />

        <div className="grid gap-6 xl:grid-cols-[minmax(0,1.08fr)_minmax(20rem,0.92fr)]">
          <OperationalPanel
            eyebrow="próximo passo"
            title="Aceda ao que precisa agora"
            description="Use os atalhos principais para avançar no percurso clínico sem navegar por secções decorativas."
            icon={Sparkle}
          >
            <div className="grid gap-3 md:grid-cols-2">
              <button
                type="button"
                onClick={() => navigate("/paciente/triagem")}
                className="rounded-[1.6rem] border border-[hsl(var(--border))] bg-[hsl(var(--panel))] px-5 py-5 text-left transition-all duration-500 ease-luxe hover:border-[hsl(var(--primary)/0.24)] hover:bg-white"
                data-hover-card
              >
                <div className="flex items-center justify-between gap-3">
                  <div className={`flex h-11 w-11 items-center justify-center rounded-[1rem] ${triageRisk.surface} ${triageRisk.text}`}>
                    <Heartbeat className="h-5 w-5" weight="duotone" />
                  </div>
                  <ArrowRight className="h-4 w-4 text-muted-foreground" weight="bold" />
                </div>
                <p className="mt-5 text-lg font-semibold tracking-[-0.04em] text-foreground">Continuar triagem assistida</p>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  Retome a conversa clínica ou descreva novos sintomas para receber orientação actualizada.
                </p>
              </button>

              <button
                type="button"
                onClick={() => navigate("/mensagens")}
                className="rounded-[1.6rem] border border-[hsl(var(--border))] bg-[hsl(var(--panel))] px-5 py-5 text-left transition-all duration-500 ease-luxe hover:border-[hsl(var(--primary)/0.24)] hover:bg-white"
                data-hover-card
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-[1rem] bg-[hsl(var(--primary-soft))] text-[hsl(var(--primary-strong))]">
                    <ChatsCircle className="h-5 w-5" weight="duotone" />
                  </div>
                  {unreadCount > 0 ? (
                    <span className="inline-flex min-h-[1.5rem] min-w-[1.5rem] items-center justify-center rounded-full bg-[hsl(var(--destructive))] px-1.5 text-[0.68rem] font-semibold text-white">
                      {unreadCount}
                    </span>
                  ) : (
                    <ArrowRight className="h-4 w-4 text-muted-foreground" weight="bold" />
                  )}
                </div>
                <p className="mt-5 text-lg font-semibold tracking-[-0.04em] text-foreground">Abrir mensagens clínicas</p>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  Fale com a equipa clínica da {clinicIdentity.shortName} e acompanhe respostas ou convites de teleconsulta.
                </p>
              </button>
            </div>
          </OperationalPanel>

          <OperationalPanel
            eyebrow="próxima consulta"
            title="Agenda assistencial"
            description="Confirme o contexto da sua próxima marcação e avance para os detalhes quando precisar."
            icon={CalendarDots}
          >
            {nextAppointment ? (
              <div className="rounded-[1.65rem] border border-[hsl(var(--border))] bg-[linear-gradient(180deg,rgba(255,255,255,0.98),rgba(245,242,236,0.96))] px-5 py-5">
                <p className="panel-kicker">consulta confirmada</p>
                <p className="text-2xl font-semibold tracking-[-0.05em] text-foreground">{nextAppointment.specialty}</p>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  {nextAppointment.type} marcada para {appointmentLabel}. O acompanhamento mantém-se alinhado com o seu histórico recente.
                </p>
                <div className="mt-5 section-divider" />
                <div className="mt-5 flex flex-wrap gap-3">
                  <div className="meta-chip">
                    <CalendarDots className="h-4 w-4 text-[hsl(var(--primary-strong))]" weight="duotone" />
                    {appointmentLabel}
                  </div>
                  <div className="meta-chip">
                    <Stethoscope className="h-4 w-4 text-[hsl(var(--primary-strong))]" weight="duotone" />
                    {nextAppointment.type}
                  </div>
                </div>
                <Button
                  variant="outline"
                  className="mt-6 w-full justify-between"
                  onClick={() => navigate("/paciente/consultas")}
                  data-hover-button
                >
                  <span>Ver detalhes da consulta</span>
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[hsl(var(--primary-soft))] text-[hsl(var(--primary-strong))]" data-button-island>
                    <ArrowRight className="h-4 w-4" weight="bold" />
                  </span>
                </Button>
              </div>
            ) : (
              <EmptyState
                icon={CalendarDots}
                title="Ainda sem consulta agendada"
                description="Escolha um horário com um especialista para manter o acompanhamento clínico em dia."
                actionLabel="Marcar consulta"
                onAction={() => navigate("/paciente/consultas")}
              />
            )}
          </OperationalPanel>
        </div>

        <div className="grid gap-6 xl:grid-cols-[minmax(0,0.94fr)_minmax(0,1.06fr)]">
          <OperationalPanel
            eyebrow="resumo clínico"
            title="Leitura rápida antes da próxima decisão"
            description="Os sinais essenciais do seu percurso ficam agrupados aqui para consulta imediata."
            icon={Stethoscope}
          >
            <div className="divide-y divide-[hsl(var(--border)/0.8)] rounded-[1.6rem] border border-[hsl(var(--border))] bg-[hsl(var(--panel))]">
              {summaryItems.map((item) => (
                <div key={item.label} className="px-5 py-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="panel-kicker">{item.label}</p>
                      <p className="text-lg font-semibold tracking-[-0.04em] text-foreground">{item.value}</p>
                    </div>
                  </div>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">{item.detail}</p>
                </div>
              ))}
            </div>
          </OperationalPanel>

          <OperationalPanel
            eyebrow="atalhos do percurso"
            title="Áreas que pode precisar a seguir"
            description={`Aceda rapidamente à agenda, ao histórico e a áreas como ${clinicServiceReferences.slice(0, 2).join(" e ")} a partir do mesmo painel.`}
            icon={Files}
          >
            <div className="grid gap-3 md:grid-cols-2">
              <button
                type="button"
                onClick={() => navigate("/paciente/consultas")}
                className="rounded-[1.55rem] border border-[hsl(var(--border))] bg-[hsl(var(--panel))] px-5 py-5 text-left transition-all duration-500 ease-luxe hover:bg-white"
                data-hover-card
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-[1rem] bg-white text-[hsl(var(--primary-strong))]">
                  <CalendarDots className="h-5 w-5" weight="duotone" />
                </div>
                <p className="mt-4 text-base font-semibold tracking-[-0.03em] text-foreground">Rever agenda</p>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">Confirme horários, estados de consulta e próximos passos do acompanhamento.</p>
              </button>

              {quickLinks.map((item) => (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => navigate(item.path)}
                  className="rounded-[1.55rem] border border-[hsl(var(--border))] bg-[hsl(var(--panel))] px-5 py-5 text-left transition-all duration-500 ease-luxe hover:bg-white"
                  data-hover-card
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-[1rem] bg-white text-[hsl(var(--primary-strong))]">
                      <item.icon className="h-5 w-5" weight="duotone" />
                    </div>
                    {item.badge ? (
                      <span className="inline-flex min-h-[1.4rem] min-w-[1.4rem] items-center justify-center rounded-full bg-[hsl(var(--destructive))] px-1 text-[0.68rem] font-semibold text-white">
                        {item.badge}
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-4 text-base font-semibold tracking-[-0.03em] text-foreground">{item.title}</p>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">{item.copy}</p>
                </button>
              ))}
            </div>
          </OperationalPanel>
        </div>
      </div>
    </MobileLayout>
  );
};

export default PatientDashboard;
