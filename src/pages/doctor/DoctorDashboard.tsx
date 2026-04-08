import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  BellSimpleRinging,
  CalendarDots,
  ChatsCircle,
  Clock,
  Stethoscope,
  UserCircle,
  VideoCamera,
  WarningDiamond,
} from "@phosphor-icons/react";
import { toast } from "sonner";

import MobileLayout from "@/components/MobileLayout";
import OperationalPanel from "@/components/OperationalPanel";
import PageHeader from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { useNotifications } from "@/hooks/useNotifications";
import { useLuxuryMotion } from "@/hooks/useLuxuryMotion";
import { supabase } from "@/integrations/supabase/client";
import { ensureAppointmentReminders } from "@/lib/appointmentNotifications";
import { DEFAULT_VIDEO_CALL_ROOM } from "@/lib/videoCallRoom";

const DoctorDashboard = () => {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const { notifications, unreadCount, markAllRead, markAsRead } = useNotifications();
  const dashboardRef = useRef<HTMLDivElement>(null);

  const [todayAppointments, setTodayAppointments] = useState<any[]>([]);
  const [upcomingAppointments, setUpcomingAppointments] = useState<any[]>([]);
  const [triageReports, setTriageReports] = useState<any[]>([]);
  const [urgentTriage, setUrgentTriage] = useState<any>(null);
  const [loadingVideo, setLoadingVideo] = useState(false);
  const [showNotificationPanel, setShowNotificationPanel] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());

  useLuxuryMotion(dashboardRef, [
    todayAppointments.length,
    upcomingAppointments.length,
    triageReports.length,
    unreadCount,
    showNotificationPanel,
  ]);

  useEffect(() => {
    if (!user) {
      return;
    }

    const todayKey = new Date().toISOString().slice(0, 10);

    supabase
      .from("appointments")
      .select("*")
      .or(`doctor_id.eq.${user.id},doctor_id.is.null`)
      .order("appointment_date", { ascending: true })
      .then(async ({ data }) => {
        if (!data) {
          return;
        }

        const today = data.filter(
          (item) => item.appointment_date.slice(0, 10) === todayKey && item.status !== "cancelada",
        );
        const upcoming = data
          .filter(
            (item) =>
              new Date(item.appointment_date) > new Date() &&
              item.appointment_date.slice(0, 10) !== todayKey &&
              item.status !== "cancelada",
          )
          .slice(0, 4);

        const patientIds = [...new Set([...today, ...upcoming].map((item) => item.patient_id))];
        if (patientIds.length === 0) {
          setTodayAppointments(today);
          setUpcomingAppointments(upcoming);
          return;
        }

        const { data: profiles } = await supabase
          .from("profiles")
          .select("id, name, avatar_url")
          .in("id", patientIds);
        const profileMap = new Map(profiles?.map((item) => [item.id, item]) || []);

        const attachProfile = (item: any) => ({
          ...item,
          patient_name: profileMap.get(item.patient_id)?.name || "Paciente",
          patient_avatar: profileMap.get(item.patient_id)?.avatar_url,
        });

        setTodayAppointments(today.map(attachProfile));
        setUpcomingAppointments(upcoming.map(attachProfile));
      });

    supabase
      .from("triage_sessions")
      .select("*")
      .eq("status", "concluida")
      .order("created_at", { ascending: false })
      .limit(5)
      .then(({ data }) => {
        if (!data) {
          return;
        }

        setTriageReports(data);
        setUrgentTriage(data.find((item) => item.urgency_level === "alto") || null);
      });

    ensureAppointmentReminders(user.id, "medico");
  }, [user]);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const claimAppointment = async (appointmentId: string) => {
    if (!user) {
      return;
    }

    const { data, error } = await supabase
      .from("appointments")
      .update({ doctor_id: user.id })
      .eq("id", appointmentId)
      .is("doctor_id", null)
      .select("id");

    if (error) {
      toast.error("Não foi possível assumir a consulta.");
      return;
    }

    if (!data || data.length === 0) {
      toast.info("Essa consulta já foi assumida.");
      return;
    }

    toast.success("Consulta assumida.");
    window.location.reload();
  };

  const startVideoCall = async (patientId: string) => {
    if (!user || !patientId) {
      return;
    }

    setLoadingVideo(true);

    try {
      const { data: created, error } = await supabase
        .from("messages")
        .insert({
          sender_id: user.id,
          receiver_id: patientId,
          content: JSON.stringify({
            type: "video_call_invite",
            doctorName: profile?.name || "Médico",
            roomName: DEFAULT_VIDEO_CALL_ROOM,
            status: "waiting",
            timestamp: Date.now(),
          }),
        })
        .select("id");

      if (error) {
        throw error;
      }

      const messageId = created?.[0]?.id;
      navigate(
        `/videochamada?room=${encodeURIComponent(DEFAULT_VIDEO_CALL_ROOM)}&caller=medico${
          messageId ? `&msgId=${encodeURIComponent(messageId)}` : ""
        }`,
      );
    } catch (error) {
      console.error("DoctorDashboard: video call start failed", error);
      toast.error("Não foi possível iniciar a teleconsulta.");
    } finally {
      setLoadingVideo(false);
    }
  };

  const doctorName = profile?.name || "Médico";
  const specialty = user?.user_metadata?.specialty || "Clínica Geral";
  const queueAppointments = todayAppointments.filter((item) => item.status === "agendada");
  const nextTodayAppointment = queueAppointments[0];
  const notificationPreview = showNotificationPanel ? notifications.slice(0, 8) : notifications.slice(0, 3);

  const currentTimeLabel = useMemo(
    () =>
      currentTime.toLocaleTimeString("pt-PT", {
        hour: "2-digit",
        minute: "2-digit",
      }),
    [currentTime],
  );

  const nextAppointmentLabel = nextTodayAppointment?.appointment_date
    ? new Date(nextTodayAppointment.appointment_date).toLocaleTimeString("pt-PT", {
        hour: "2-digit",
        minute: "2-digit",
      })
    : null;

  return (
    <MobileLayout role="medico" title="Painel clínico">
      <div ref={dashboardRef} className="mx-auto flex max-w-[90rem] flex-col gap-6">
        <PageHeader
          eyebrow="turno clínico"
          title={`Dr. ${doctorName}`}
          description="Acompanhe a fila activa, reveja triagens prioritárias e mantenha o canal clínico pronto para consultas e teleatendimento."
          meta={
            <>
              <div className="meta-chip">
                <Clock className="h-4 w-4 text-[hsl(var(--primary-strong))]" weight="duotone" />
                {currentTimeLabel}
              </div>
              <div className="meta-chip">
                <Stethoscope className="h-4 w-4 text-[hsl(var(--primary-strong))]" weight="duotone" />
                {specialty}
              </div>
              {unreadCount > 0 ? (
                <div className="meta-chip text-[hsl(var(--destructive))]">
                  <BellSimpleRinging className="h-4 w-4" weight="duotone" />
                  {unreadCount} alerta{unreadCount > 1 ? "s" : ""} por rever
                </div>
              ) : (
                <div className="meta-chip">
                  <BellSimpleRinging className="h-4 w-4 text-[hsl(var(--primary-strong))]" weight="duotone" />
                  Turno sem alertas novos
                </div>
              )}
            </>
          }
          actions={
            <>
              <Button type="button" variant="outline" onClick={() => navigate("/mensagens")} data-hover-button>
                Mensagens
              </Button>
              <Button type="button" onClick={() => navigate("/medico/agenda")} data-hover-button>
                <span>Abrir agenda</span>
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/18" data-button-island>
                  <CalendarDots className="h-4 w-4" weight="bold" />
                </span>
              </Button>
            </>
          }
        />

        <div className="grid gap-6 xl:grid-cols-[minmax(0,1.08fr)_minmax(22rem,0.92fr)]">
          <OperationalPanel
            eyebrow="atendimento imediato"
            title="O que precisa da sua atenção agora"
            description="A fila do turno e a próxima acção clínica aparecem primeiro, sem cartões decorativos a competir entre si."
            icon={Stethoscope}
          >
            {nextTodayAppointment ? (
              <div className="grid gap-4 lg:grid-cols-[minmax(0,1.05fr)_minmax(18rem,0.95fr)]">
                <div className="rounded-[1.7rem] border border-[hsl(var(--border))] bg-[linear-gradient(180deg,rgba(255,255,255,0.98),rgba(245,242,236,0.96))] px-5 py-5">
                  <p className="panel-kicker">próximo atendimento</p>
                  <h3 className="mt-2 text-2xl font-semibold tracking-[-0.05em] text-foreground">
                    {nextTodayAppointment.patient_name}
                  </h3>
                  <p className="mt-3 text-sm leading-7 text-muted-foreground">
                    {nextAppointmentLabel} · {nextTodayAppointment.specialty}. Continue o fluxo do turno a partir da próxima consulta ainda por atender.
                  </p>
                  <div className="mt-5 flex flex-wrap gap-3">
                    <div className="meta-chip">
                      <CalendarDots className="h-4 w-4 text-[hsl(var(--primary-strong))]" weight="duotone" />
                      {nextAppointmentLabel}
                    </div>
                    <div className="meta-chip">
                      <ChatsCircle className="h-4 w-4 text-[hsl(var(--primary-strong))]" weight="duotone" />
                      Canal clínico disponível
                    </div>
                  </div>
                </div>

                <div className="rounded-[1.7rem] border border-[hsl(var(--border))] bg-[hsl(var(--panel))] px-5 py-5">
                  <p className="panel-kicker">acção sugerida</p>
                  <p className="mt-2 text-lg font-semibold tracking-[-0.04em] text-foreground">
                    {nextTodayAppointment.doctor_id ? "Teleconsulta pronta para iniciar" : "Consulta disponível para assumir"}
                  </p>
                  <p className="mt-3 text-sm leading-7 text-muted-foreground">
                    {nextTodayAppointment.doctor_id
                      ? "Envie o convite de chamada ao paciente a partir do painel do turno."
                      : "Assuma esta consulta para a trazer para o seu atendimento activo."}
                  </p>
                  <Button
                    type="button"
                    className="mt-6 w-full justify-between"
                    variant={nextTodayAppointment.doctor_id ? "default" : "outline"}
                    disabled={loadingVideo}
                    onClick={() =>
                      nextTodayAppointment.doctor_id
                        ? startVideoCall(nextTodayAppointment.patient_id)
                        : claimAppointment(nextTodayAppointment.id)
                    }
                    data-hover-button
                  >
                    <span>
                      {nextTodayAppointment.doctor_id
                        ? loadingVideo
                          ? "A iniciar teleconsulta..."
                          : "Iniciar teleconsulta"
                        : "Assumir consulta"}
                    </span>
                    <span
                      className={`inline-flex h-8 w-8 items-center justify-center rounded-full ${
                        nextTodayAppointment.doctor_id
                          ? "bg-white/18"
                          : "bg-[hsl(var(--primary-soft))] text-[hsl(var(--primary-strong))]"
                      }`}
                      data-button-island
                    >
                      {nextTodayAppointment.doctor_id ? (
                        <VideoCamera className="h-4 w-4" weight="bold" />
                      ) : (
                        <ArrowRight className="h-4 w-4" weight="bold" />
                      )}
                    </span>
                  </Button>
                </div>
              </div>
            ) : (
              <div className="rounded-[1.7rem] border border-[hsl(var(--border))] bg-[hsl(var(--panel))] px-5 py-5">
                <p className="panel-kicker">fila do turno</p>
                <p className="mt-2 text-lg font-semibold tracking-[-0.04em] text-foreground">
                  Não há consultas abertas neste momento
                </p>
                <p className="mt-3 text-sm leading-7 text-muted-foreground">
                  A próxima entrada do turno surgirá aqui assim que houver uma marcação activa para o dia.
                </p>
              </div>
            )}
          </OperationalPanel>

          <OperationalPanel
            eyebrow="alertas e leitura rápida"
            title="Contexto do turno"
            description="Revise urgências, notificações e pontos de atenção antes de entrar no detalhe da agenda."
            icon={BellSimpleRinging}
            actions={
              notifications.length > 0 ? (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setShowNotificationPanel((current) => !current)}
                >
                  {showNotificationPanel ? "Recolher" : "Expandir"}
                </Button>
              ) : undefined
            }
          >
            <div className="grid gap-3">
              <div
                className={`rounded-[1.6rem] border px-5 py-5 ${
                  urgentTriage
                    ? "border-[hsl(var(--destructive)/0.18)] bg-[linear-gradient(180deg,rgba(255,255,255,0.98),rgba(255,243,240,0.98))]"
                    : "border-[hsl(var(--border))] bg-[hsl(var(--panel))]"
                }`}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`flex h-11 w-11 items-center justify-center rounded-[1rem] ${
                      urgentTriage
                        ? "bg-[hsl(var(--destructive)/0.12)] text-[hsl(var(--destructive))]"
                        : "bg-[hsl(var(--primary-soft))] text-[hsl(var(--primary-strong))]"
                    }`}
                  >
                    <WarningDiamond className="h-5 w-5" weight={urgentTriage ? "fill" : "duotone"} />
                  </div>
                  <div className="min-w-0">
                    <p className={`panel-kicker ${urgentTriage ? "text-[hsl(var(--destructive))]" : "text-[hsl(var(--primary-strong))]"}`}>
                      triagem prioritária
                    </p>
                    <p className="mt-2 text-lg font-semibold tracking-[-0.04em] text-foreground">
                      {urgentTriage ? "Existe uma triagem de alta urgência para revisão" : "Nenhuma triagem crítica sinalizada"}
                    </p>
                    <p className="mt-3 text-sm leading-7 text-muted-foreground">
                      {urgentTriage?.symptoms || "As triagens recentes seguem dentro do fluxo clínico regular."}
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-[1.6rem] border border-[hsl(var(--border))] bg-[hsl(var(--panel))]">
                <div className="flex items-center justify-between gap-3 border-b border-[hsl(var(--border)/0.75)] px-5 py-4">
                  <div>
                    <p className="panel-kicker">notificações</p>
                    <p className="mt-1 text-sm text-muted-foreground">Actualizações recentes do seu turno.</p>
                  </div>
                  {unreadCount > 0 ? (
                    <Button type="button" variant="ghost" size="sm" onClick={markAllRead}>
                      Marcar como lidas
                    </Button>
                  ) : null}
                </div>

                <div className="divide-y divide-[hsl(var(--border)/0.8)]">
                  {notificationPreview.length === 0 ? (
                    <div className="px-5 py-5 text-sm leading-6 text-muted-foreground">
                      O turno está estável e sem novas notificações neste momento.
                    </div>
                  ) : (
                    notificationPreview.map((notification) => (
                      <button
                        key={notification.id}
                        type="button"
                        onClick={() => !notification.is_read && markAsRead(notification.id)}
                        className={`w-full px-5 py-4 text-left transition-colors ${
                          notification.is_read ? "bg-transparent" : "bg-[hsl(var(--primary-soft)/0.65)]"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-sm font-semibold tracking-[-0.02em] text-foreground">
                              {notification.title}
                            </p>
                            <p className="mt-2 text-sm leading-6 text-muted-foreground">{notification.body}</p>
                          </div>
                          {!notification.is_read ? (
                            <span className="inline-flex h-2.5 w-2.5 flex-none rounded-full bg-[hsl(var(--primary-strong))]" />
                          ) : null}
                        </div>
                      </button>
                    ))
                  )}
                </div>
              </div>
            </div>
          </OperationalPanel>
        </div>

        <div className="grid gap-6 xl:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)]">
          <OperationalPanel
            eyebrow="fila clínica"
            title="Pacientes agendados para hoje"
            description="Mantenha o turno em movimento a partir da fila activa e entre em chamada quando a consulta já estiver associada."
            icon={CalendarDots}
          >
            <div className="grid gap-3">
              {queueAppointments.length === 0 ? (
                <div className="rounded-[1.6rem] border border-[hsl(var(--border))] bg-[hsl(var(--panel))] px-5 py-5">
                  <p className="text-sm leading-6 text-muted-foreground">
                    Não há pacientes à espera neste momento.
                  </p>
                </div>
              ) : (
                queueAppointments.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-[1.65rem] border border-[hsl(var(--border))] bg-[hsl(var(--panel))] px-5 py-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="inline-flex items-start gap-3">
                        <div className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-[1rem] bg-white text-[hsl(var(--primary-strong))]">
                          {item.patient_avatar ? (
                            <img src={item.patient_avatar} alt={item.patient_name} className="h-full w-full object-cover" />
                          ) : (
                            <UserCircle className="h-5 w-5" weight="duotone" />
                          )}
                        </div>
                        <div>
                          <p className="text-base font-semibold tracking-[-0.03em] text-foreground">
                            {item.patient_name}
                          </p>
                          <p className="mt-1 text-sm text-muted-foreground">
                            {new Date(item.appointment_date).toLocaleTimeString("pt-PT", {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}{" "}
                            · {item.specialty}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {item.doctor_id ? (
                          <Button
                            type="button"
                            size="sm"
                            disabled={loadingVideo}
                            onClick={() => startVideoCall(item.patient_id)}
                          >
                            {loadingVideo ? "A iniciar..." : "Teleconsulta"}
                          </Button>
                        ) : (
                          <Button type="button" size="sm" variant="outline" onClick={() => claimAppointment(item.id)}>
                            Assumir
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </OperationalPanel>

          <div className="grid gap-6">
            <OperationalPanel
              eyebrow="agenda seguinte"
              title="Próximas consultas"
              description="Leitura rápida dos compromissos seguintes do seu fluxo clínico."
              icon={CalendarDots}
              actions={
                <Button type="button" size="sm" variant="ghost" onClick={() => navigate("/medico/agenda")}>
                  Ver agenda
                </Button>
              }
            >
              <div className="grid gap-3">
                {upcomingAppointments.length === 0 ? (
                  <div className="rounded-[1.6rem] border border-[hsl(var(--border))] bg-[hsl(var(--panel))] px-5 py-5">
                    <p className="text-sm leading-6 text-muted-foreground">
                      Ainda não há novas consultas futuras na sua agenda.
                    </p>
                  </div>
                ) : (
                  upcomingAppointments.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-[1.6rem] border border-[hsl(var(--border))] bg-[hsl(var(--panel))] px-5 py-4"
                    >
                      <p className="text-sm font-semibold tracking-[-0.02em] text-foreground">{item.patient_name}</p>
                      <p className="mt-2 text-sm text-muted-foreground">
                        {new Date(item.appointment_date).toLocaleDateString("pt-PT", {
                          day: "2-digit",
                          month: "short",
                        })}{" "}
                        ·{" "}
                        {new Date(item.appointment_date).toLocaleTimeString("pt-PT", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </OperationalPanel>

            <OperationalPanel
              eyebrow="triagens recentes"
              title="Sessões que merecem revisão"
              description="As últimas triagens concluídas permanecem acessíveis com o respectivo nível de urgência."
              icon={WarningDiamond}
              actions={
                <Button type="button" size="sm" variant="ghost" onClick={() => navigate("/medico/pacientes")}>
                  Abrir pacientes
                </Button>
              }
            >
              <div className="grid gap-3">
                {triageReports.length === 0 ? (
                  <div className="rounded-[1.6rem] border border-[hsl(var(--border))] bg-[hsl(var(--panel))] px-5 py-5">
                    <p className="text-sm leading-6 text-muted-foreground">
                      Ainda não há triagens recentes para rever.
                    </p>
                  </div>
                ) : (
                  triageReports.map((report) => (
                    <div
                      key={report.id}
                      className="rounded-[1.6rem] border border-[hsl(var(--border))] bg-[hsl(var(--panel))] px-5 py-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <p className="text-sm font-semibold tracking-[-0.02em] text-foreground">
                          {report.symptoms || "Sessão sem sintomas descritos"}
                        </p>
                        <span
                          className={`rounded-full px-3 py-1 text-[0.68rem] font-semibold uppercase tracking-[0.16em] ${
                            report.urgency_level === "alto"
                              ? "bg-[hsl(var(--destructive)/0.12)] text-[hsl(var(--destructive))]"
                              : report.urgency_level === "moderado"
                                ? "bg-[hsl(var(--warning)/0.14)] text-[hsl(var(--warning))]"
                                : "bg-[hsl(var(--primary-soft))] text-[hsl(var(--primary-strong))]"
                          }`}
                        >
                          {report.urgency_level || "baixo"}
                        </span>
                      </div>
                      <p className="mt-2 text-sm text-muted-foreground">
                        {report.created_at
                          ? new Date(report.created_at).toLocaleDateString("pt-PT", {
                              day: "2-digit",
                              month: "short",
                            })
                          : "Sem data"}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </OperationalPanel>
          </div>
        </div>
      </div>
    </MobileLayout>
  );
};

export default DoctorDashboard;
