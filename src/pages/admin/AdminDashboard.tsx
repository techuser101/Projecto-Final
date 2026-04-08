import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  CalendarDots,
  Heartbeat,
  ShieldCheck,
  SignOut,
  Stethoscope,
  UsersThree,
} from "@phosphor-icons/react";

import MobileLayout from "@/components/MobileLayout";
import OperationalPanel from "@/components/OperationalPanel";
import PageHeader from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { useLuxuryMotion } from "@/hooks/useLuxuryMotion";
import { supabase } from "@/integrations/supabase/client";

const AdminDashboard = () => {
  const navigate = useNavigate();
  const { signOut } = useAuth();
  const adminRef = useRef<HTMLDivElement>(null);
  const [stats, setStats] = useState({ patients: 0, doctors: 0, appointments: 0, triages: 0 });
  const [recentAppointments, setRecentAppointments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useLuxuryMotion(adminRef, [recentAppointments.length, loading]);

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
    navigate("/");
  };

  const serviceState = useMemo(() => {
    if (loading) {
      return {
        access: "A sincronizar acessos clínicos",
        accessCopy: "A plataforma está a consolidar os perfis disponíveis.",
        agenda: "A consolidar actividade recente",
        agendaCopy: "As marcações mais recentes estão a ser carregadas para leitura operacional.",
        triage: "A verificar o circuito de triagem",
        triageCopy: "O resumo administrativo será actualizado assim que a leitura terminar.",
      };
    }

    return {
      access:
        stats.doctors > 0 && stats.patients > 0
          ? "Perfis assistenciais activos"
          : stats.doctors === 0
            ? "Equipa médica ainda por configurar"
            : "Base de pacientes pronta para expansão",
      accessCopy:
        stats.doctors > 0 && stats.patients > 0
          ? "Há perfis clínicos suficientes para suportar o circuito principal da aplicação."
          : "Revise os acessos antes de ampliar a operação.",
      agenda:
        recentAppointments.length > 0 ? "Existe actividade recente para revisão" : "Ainda sem actividade recente",
      agendaCopy:
        recentAppointments.length > 0
          ? "As últimas consultas já estão visíveis para acompanhamento administrativo."
          : "Assim que surgirem novas marcações, o resumo operacional será preenchido aqui.",
      triage: stats.triages > 0 ? "Triagem assistida em circulação" : "Sem triagens recentes",
      triageCopy:
        stats.triages > 0
          ? "O circuito de avaliação clínica está a alimentar a operação normalmente."
          : "Ainda não há triagens recentes reflectidas nesta vista administrativa.",
    };
  }, [loading, recentAppointments.length, stats.doctors, stats.patients, stats.triages]);

  return (
    <MobileLayout role="admin" title="Operações administrativas">
      <div ref={adminRef} className="mx-auto flex max-w-[82rem] flex-col gap-6">
        <PageHeader
          eyebrow="operações"
          title="Panorama assistencial"
          description="Vista administrativa orientada para o estado do serviço, a consistência da agenda e a leitura dos registos mais recentes."
          meta={
            <>
              <div className="meta-chip">
                <ShieldCheck className="h-4 w-4 text-[hsl(var(--primary-strong))]" weight="duotone" />
                Acesso administrativo activo
              </div>
              <div className="meta-chip">
                <Stethoscope className="h-4 w-4 text-[hsl(var(--primary-strong))]" weight="duotone" />
                Vista de leitura operacional
              </div>
            </>
          }
          actions={
            <Button type="button" variant="outline" onClick={handleLogout} data-hover-button>
              <span>Terminar sessão</span>
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[hsl(var(--panel))]" data-button-island>
                <SignOut className="h-4 w-4 text-[hsl(var(--foreground))]" weight="bold" />
              </span>
            </Button>
          }
        />

        <div className="grid gap-6 xl:grid-cols-[minmax(0,0.98fr)_minmax(0,1.02fr)]">
          <OperationalPanel
            eyebrow="estado do serviço"
            title="Leitura rápida da operação"
            description="Esta área resume o que está disponível hoje sem inventar capacidades de gestão que ainda não existem."
            icon={ShieldCheck}
          >
            <div className="divide-y divide-[hsl(var(--border)/0.8)] rounded-[1.7rem] border border-[hsl(var(--border))] bg-[hsl(var(--panel))]">
              <div className="px-5 py-5">
                <div className="flex items-start gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-[1rem] bg-white text-[hsl(var(--primary-strong))]">
                    <UsersThree className="h-5 w-5" weight="duotone" />
                  </div>
                  <div>
                    <p className="panel-kicker">acessos clínicos</p>
                    <p className="mt-2 text-lg font-semibold tracking-[-0.04em] text-foreground">
                      {serviceState.access}
                    </p>
                    <p className="mt-2 text-sm leading-6 text-muted-foreground">{serviceState.accessCopy}</p>
                  </div>
                </div>
              </div>

              <div className="px-5 py-5">
                <div className="flex items-start gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-[1rem] bg-white text-[hsl(var(--primary-strong))]">
                    <CalendarDots className="h-5 w-5" weight="duotone" />
                  </div>
                  <div>
                    <p className="panel-kicker">agenda operacional</p>
                    <p className="mt-2 text-lg font-semibold tracking-[-0.04em] text-foreground">
                      {serviceState.agenda}
                    </p>
                    <p className="mt-2 text-sm leading-6 text-muted-foreground">{serviceState.agendaCopy}</p>
                  </div>
                </div>
              </div>

              <div className="px-5 py-5">
                <div className="flex items-start gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-[1rem] bg-white text-[hsl(var(--primary-strong))]">
                    <Heartbeat className="h-5 w-5" weight="duotone" />
                  </div>
                  <div>
                    <p className="panel-kicker">fluxo de triagem</p>
                    <p className="mt-2 text-lg font-semibold tracking-[-0.04em] text-foreground">
                      {serviceState.triage}
                    </p>
                    <p className="mt-2 text-sm leading-6 text-muted-foreground">{serviceState.triageCopy}</p>
                  </div>
                </div>
              </div>
            </div>
          </OperationalPanel>

          <OperationalPanel
            eyebrow="âmbito administrativo"
            title="O que esta vista cobre hoje"
            description="O painel mantém-se focado em observação do serviço e controlo de sessão, sem prometer ferramentas que ainda não fazem parte do produto."
            icon={Stethoscope}
          >
            <div className="grid gap-3">
              <div className="rounded-[1.65rem] border border-[hsl(var(--border))] bg-[linear-gradient(180deg,rgba(255,252,248,0.98),rgba(255,249,240,0.96))] px-5 py-5">
                <p className="panel-kicker">escopo actual</p>
                <p className="mt-2 text-lg font-semibold tracking-[-0.04em] text-foreground">
                  Supervisão operacional e leitura de actividade
                </p>
                <p className="mt-3 text-sm leading-7 text-muted-foreground">
                  Utilize esta área para acompanhar o estado geral da operação assistencial e rever as consultas recentes.
                </p>
              </div>

              <div className="rounded-[1.65rem] border border-[hsl(var(--border))] bg-[hsl(var(--panel))] px-5 py-5">
                <p className="panel-kicker">próximo passo recomendado</p>
                <p className="mt-2 text-lg font-semibold tracking-[-0.04em] text-foreground">
                  Validar consistência da agenda e dos perfis clínicos
                </p>
                <p className="mt-3 text-sm leading-7 text-muted-foreground">
                  Sempre que necessário, confirme se a base de utilizadores e os registos de consultas estão coerentes com o circuito clínico.
                </p>
              </div>
            </div>
          </OperationalPanel>
        </div>

        <OperationalPanel
          eyebrow="consultas recentes"
          title="Últimos registos recebidos"
          description="As consultas mais recentes permanecem acessíveis para leitura administrativa e verificação de estado."
          icon={CalendarDots}
        >
          <div className="grid gap-3">
            {loading ? (
              <div className="rounded-[1.6rem] border border-[hsl(var(--border))] bg-[hsl(var(--panel))] px-5 py-5">
                <p className="text-sm leading-6 text-muted-foreground">A carregar registos operacionais...</p>
              </div>
            ) : recentAppointments.length === 0 ? (
              <div className="rounded-[1.6rem] border border-[hsl(var(--border))] bg-[hsl(var(--panel))] px-5 py-5">
                <p className="text-sm leading-6 text-muted-foreground">Ainda não há consultas registadas para leitura.</p>
              </div>
            ) : (
              recentAppointments.slice(0, 6).map((appointment) => (
                <div
                  key={appointment.id}
                  className="rounded-[1.65rem] border border-[hsl(var(--border))] bg-[hsl(var(--panel))] px-5 py-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <p className="text-base font-semibold tracking-[-0.03em] text-foreground">
                        {appointment.patient_name}
                      </p>
                      <p className="mt-1 text-sm text-muted-foreground">{appointment.specialty}</p>
                      <p className="mt-3 text-sm text-muted-foreground">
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
                        className={`rounded-full px-3 py-2 text-[0.68rem] font-semibold uppercase tracking-[0.16em] ${
                          appointment.status === "agendada"
                            ? "bg-[hsl(var(--primary-soft))] text-[hsl(var(--primary-strong))]"
                            : appointment.status === "concluida"
                              ? "bg-[hsl(var(--success)/0.14)] text-[hsl(var(--success))]"
                              : "bg-[hsl(var(--destructive)/0.12)] text-[hsl(var(--destructive))]"
                        }`}
                      >
                        {appointment.status}
                      </span>
                      <span className="rounded-full bg-white px-3 py-2 text-[0.68rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                        {appointment.type}
                      </span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </OperationalPanel>
      </div>
    </MobileLayout>
  );
};

export default AdminDashboard;
