import { supabase } from "@/integrations/supabase/client";

export const findAvailableDoctor = async (dateTime: string): Promise<string | null> => {
  const { data: doctors, error: doctorsError } = await supabase
    .from("user_roles")
    .select("user_id")
    .eq("role", "medico");

  if (doctorsError || !doctors || doctors.length === 0) return null;

  const doctorIds = doctors.map((d) => d.user_id);
  const { data: busy, error: busyError } = await supabase
    .from("appointments")
    .select("doctor_id")
    .eq("appointment_date", dateTime)
    .neq("status", "cancelada")
    .in("doctor_id", doctorIds);

  if (busyError) return null;

  const busySet = new Set((busy || []).map((b) => b.doctor_id).filter(Boolean));
  return doctorIds.find((id) => !busySet.has(id)) || null;
};

export const createAppointmentNotifications = async (params: {
  appointmentId: string;
  doctorId: string;
  patientId: string;
  specialty: string;
  appointmentDate: string;
}) => {
  const { appointmentId, doctorId, patientId, specialty, appointmentDate } = params;

  await Promise.all([
    supabase.from("notifications").insert({
      user_id: doctorId,
      title: "Nova consulta agendada",
      body: `Nova consulta de ${specialty} em ${new Date(appointmentDate).toLocaleString("pt-PT")}.`,
      type: "appointment_new",
      data: {
        appointment_id: appointmentId,
        specialty,
        appointment_date: appointmentDate,
        patient_id: patientId,
      },
    }),
    supabase.from("notifications").insert({
      user_id: patientId,
      title: "Consulta confirmada",
      body: `A sua consulta de ${specialty} foi confirmada para ${new Date(appointmentDate).toLocaleString("pt-PT")}.`,
      type: "appointment_new",
      data: {
        appointment_id: appointmentId,
        specialty,
        appointment_date: appointmentDate,
        doctor_id: doctorId,
      },
    }),
  ]);
};

const upsertReminder = async (params: {
  userId: string;
  appointmentId: string;
  specialty: string;
  appointmentDate: string;
  window: "24h" | "1h";
}) => {
  const { userId, appointmentId, specialty, appointmentDate, window } = params;

  const { data: existing } = await supabase
    .from("notifications")
    .select("id")
    .eq("user_id", userId)
    .eq("type", "appointment_reminder")
    .contains("data", { appointment_id: appointmentId, reminder_window: window })
    .limit(1);

  if (existing && existing.length > 0) return;

  const windowLabel = window === "24h" ? "em até 24 horas" : "em até 1 hora";
  await supabase.from("notifications").insert({
    user_id: userId,
    title: "Lembrete de consulta",
    body: `Você tem uma consulta de ${specialty} ${windowLabel}.`,
    type: "appointment_reminder",
    data: {
      appointment_id: appointmentId,
      appointment_date: appointmentDate,
      specialty,
      reminder_window: window,
    },
  });
};

export const removeAppointmentReminders = async (appointmentId: string) => {
  await supabase
    .from("notifications")
    .delete()
    .eq("type", "appointment_reminder")
    .contains("data", { appointment_id: appointmentId });
};

export const ensureAppointmentReminders = async (userId: string, role: "paciente" | "medico" | "familia") => {
  const now = new Date();
  const plus24h = new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString();
  const plus1h = new Date(now.getTime() + 60 * 60 * 1000).toISOString();

  const key = role === "medico" ? "doctor_id" : "patient_id";
  const { data: appointments } = await supabase
    .from("appointments")
    .select("id, specialty, appointment_date")
    .eq(key, userId)
    .eq("status", "agendada")
    .gte("appointment_date", now.toISOString())
    .lte("appointment_date", plus24h);

  for (const appt of appointments || []) {
    if (appt.appointment_date <= plus24h) {
      await upsertReminder({
        userId,
        appointmentId: appt.id,
        specialty: appt.specialty,
        appointmentDate: appt.appointment_date,
        window: "24h",
      });
    }
    if (appt.appointment_date <= plus1h) {
      await upsertReminder({
        userId,
        appointmentId: appt.id,
        specialty: appt.specialty,
        appointmentDate: appt.appointment_date,
        window: "1h",
      });
    }
  }
};
