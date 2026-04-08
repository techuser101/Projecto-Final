import { useEffect, useRef, useState } from "react";
import { CalendarDots, Clock, UserCircle } from "@phosphor-icons/react";

import EmptyState from "@/components/EmptyState";
import MobileLayout from "@/components/MobileLayout";
import { useAuth } from "@/contexts/AuthContext";
import { useLuxuryMotion } from "@/hooks/useLuxuryMotion";
import { supabase } from "@/integrations/supabase/client";

const DoctorSchedule = () => {
  const { user } = useAuth();
  const scheduleRef = useRef<HTMLDivElement>(null);
  const [tab, setTab] = useState<"today" | "upcoming" | "past">("today");
  const [appointments, setAppointments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useLuxuryMotion(scheduleRef, [tab, appointments.length, loading]);

  useEffect(() => {
    if (!user) {
      return;
    }

    const load = async () => {
      const { data } = await supabase
        .from("appointments")
        .select("*")
        .or(`doctor_id.eq.${user.id},doctor_id.is.null`)
        .order("appointment_date", { ascending: true });

      if (data) {
        const patientIds = [...new Set(data.map((item) => item.patient_id))];
        const { data: profiles } = await supabase.from("profiles").select("id, name, avatar_url").in("id", patientIds);
        const profileMap = new Map(profiles?.map((item) => [item.id, item]) || []);

        setAppointments(
          data.map((item) => ({
            ...item,
            patient_name: profileMap.get(item.patient_id)?.name || "Paciente",
            patient_avatar: profileMap.get(item.patient_id)?.avatar_url,
          })),
        );
      }

      setLoading(false);
    };

    load();
  }, [user]);

  const now = new Date();
  const todayKey = now.toISOString().slice(0, 10);

  const todayAppointments = appointments.filter((item) => item.appointment_date.slice(0, 10) === todayKey && item.status !== "cancelada");
  const upcomingAppointments = appointments.filter(
    (item) => new Date(item.appointment_date) > now && item.appointment_date.slice(0, 10) !== todayKey && item.status !== "cancelada",
  );
  const pastAppointments = appointments.filter((item) => new Date(item.appointment_date) < now && item.appointment_date.slice(0, 10) !== todayKey);

  const displayList = tab === "today" ? todayAppointments : tab === "upcoming" ? upcomingAppointments : pastAppointments;

  return (
    <MobileLayout role="medico" title="Agenda médica">
      <div ref={scheduleRef} className="mx-auto flex max-w-[82rem] flex-col gap-6">
        <section className="surface-shell" data-animate data-hover-card>
          <div className="surface-core px-6 py-6 md:px-8 md:py-8">
            <span className="eyebrow-tag">schedule</span>
            <h2 className="mt-5 text-3xl font-semibold tracking-[-0.06em] text-foreground md:text-4xl">
              Agenda do turno
            </h2>
            <p className="mt-3 max-w-[42rem] text-sm leading-7 text-muted-foreground md:text-base">
              Alterne entre consultas do dia, próximas marcações e registos anteriores com a mesma leitura operacional do restante painel médico.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              {[
                { key: "today", label: "Hoje" },
                { key: "upcoming", label: "Próximas" },
                { key: "past", label: "Anteriores" },
              ].map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setTab(item.key as typeof tab)}
                  className={`rounded-full px-4 py-2 text-sm font-semibold transition-all duration-500 ease-luxe ${
                    tab === item.key ? "bg-[hsl(var(--primary))] text-white shadow-button" : "bg-[hsl(var(--panel))] text-muted-foreground hover:bg-white"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="surface-shell" data-animate data-hover-card>
          <div className="surface-core px-6 py-6 md:px-8 md:py-8">
            {loading ? (
              <div className="flex items-center justify-center py-16">
                <Clock className="h-8 w-8 animate-spin text-[hsl(var(--primary))]" weight="bold" />
              </div>
            ) : displayList.length === 0 ? (
              <EmptyState
                icon={CalendarDots}
                title={tab === "today" ? "Nenhuma consulta hoje" : tab === "upcoming" ? "Nenhuma consulta futura" : "Nenhum registo anterior"}
                description="Assim que a agenda receber novos compromissos, eles aparecem aqui com o respetivo contexto clínico."
              />
            ) : (
              <div className="grid gap-3">
                {displayList.map((appointment) => (
                  <div key={appointment.id} className="rounded-[1.75rem] border border-[hsl(var(--border))] bg-[hsl(var(--panel))] px-5 py-5">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="inline-flex items-start gap-3">
                        <div className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-full bg-white text-[hsl(var(--primary-strong))]">
                          {appointment.patient_avatar ? (
                            <img src={appointment.patient_avatar} alt={appointment.patient_name} className="h-full w-full object-cover" />
                          ) : (
                            <UserCircle className="h-5 w-5" weight="duotone" />
                          )}
                        </div>
                        <div>
                          <p className="text-base font-semibold tracking-[-0.03em] text-foreground">{appointment.patient_name}</p>
                          <p className="mt-1 text-sm text-muted-foreground">{appointment.specialty} · {appointment.type}</p>
                          <div className="mt-3 inline-flex items-center gap-2 rounded-full bg-white px-3 py-2 text-xs text-muted-foreground">
                            <Clock className="h-4 w-4 text-[hsl(var(--primary-strong))]" weight="bold" />
                            {new Date(appointment.appointment_date).toLocaleDateString("pt-PT", { day: "2-digit", month: "short" })} ·{" "}
                            {new Date(appointment.appointment_date).toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit" })}
                          </div>
                        </div>
                      </div>

                      <span
                        className={`rounded-full px-3 py-2 text-xs font-semibold uppercase tracking-[0.14em] ${
                          !appointment.doctor_id
                            ? "bg-[hsl(var(--warning)/0.14)] text-[hsl(var(--warning))]"
                            : appointment.status === "agendada"
                              ? "bg-[hsl(var(--primary-soft))] text-[hsl(var(--primary-strong))]"
                              : appointment.status === "concluida"
                                ? "bg-[hsl(var(--success)/0.14)] text-[hsl(var(--success))]"
                                : "bg-[hsl(var(--panel))] text-muted-foreground"
                        }`}
                      >
                        {!appointment.doctor_id ? "pendente" : appointment.status}
                      </span>
                    </div>

                    {appointment.notes ? <p className="mt-4 text-sm leading-6 text-muted-foreground">{appointment.notes}</p> : null}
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

export default DoctorSchedule;
