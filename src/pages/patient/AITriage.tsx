import { KeyboardEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  CalendarDots,
  ChatsCircle,
  CheckCircle,
  ClockCounterClockwise,
  Heartbeat,
  Microphone,
  MicrophoneSlash,
  PaperPlaneTilt,
  Plus,
  Robot,
  ShieldCheck,
  SpinnerGap,
  Trash,
  User,
  WarningDiamond,
} from "@phosphor-icons/react";

import MobileLayout from "@/components/MobileLayout";
import PageHeader from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { clinicIdentity, clinicSpecialties } from "@/content/clinic";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/AuthContext";
import { useLuxuryMotion } from "@/hooks/useLuxuryMotion";
import { supabase } from "@/integrations/supabase/client";
import {
  createAppointmentNotifications,
  ensureAppointmentReminders,
  findAvailableDoctor,
} from "@/lib/appointmentNotifications";
import { toast } from "sonner";

const AI_TRIAGE_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/ai-triage`;

interface ChatMessage {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  createdAt?: string;
}

interface TriageResult {
  symptoms: string;
  urgency_level: string;
  recommended_specialty: string;
  is_emergency: boolean;
  summary: string;
}

interface AppointmentBooking {
  specialty: string;
  date: string;
  time: string;
}

interface TriageHistoryItem {
  session_id: string;
  created_at: string;
  preview: string;
  urgency_level: string | null;
  recommended_specialty: string | null;
}

const urgencyMeta = {
  baixo: { label: "Baixo risco", tone: "bg-[hsl(var(--success)/0.14)] text-[hsl(var(--success))]" },
  moderado: { label: "Atenção moderada", tone: "bg-[hsl(var(--warning)/0.14)] text-[hsl(var(--warning))]" },
  alto: { label: "Prioridade elevada", tone: "bg-[hsl(var(--destructive)/0.12)] text-[hsl(var(--destructive))]" },
} as const;

const quickPrompts = [
  "Estou com febre e dor no corpo desde ontem.",
  "Sinto falta de ar leve e tosse persistente.",
  "Tenho dor abdominal e enjoo há algumas horas.",
];

const highlightCards = [
  {
    title: "Leitura clínica orientada",
    copy: "Sintomas, duração e intensidade entram na mesma conversa para gerar um resumo claro.",
    icon: Heartbeat,
  },
  {
    title: "Próximo cuidado",
    copy: "Quando fizer sentido, a sessão avança para proposta de consulta numa especialidade activa da clínica.",
    icon: CalendarDots,
  },
  {
    title: "Continuidade por voz",
    copy: "Texto e voz partilham o mesmo contexto clínico durante toda a sessão.",
    icon: ChatsCircle,
  },
];

const checkPatientAvailability = async (patientId: string, date: string, time: string) => {
  const dateTime = `${date}T${time}:00`;
  const { count, error } = await supabase
    .from("appointments")
    .select("id", { count: "exact", head: true })
    .eq("patient_id", patientId)
    .eq("appointment_date", dateTime)
    .neq("status", "cancelada");

  if (error) {
    console.error("checkPatientAvailability error:", error);
    return { available: true };
  }

  return { available: (count || 0) === 0 };
};

function speakChunk(text: string) {
  if (!window.speechSynthesis) return;
  const utterance = new SpeechSynthesisUtterance(text);
  const voices = window.speechSynthesis.getVoices();
  const preferred =
    voices.find((voice) => voice.lang.startsWith("pt") && /google|natural|high/i.test(voice.name)) ||
    voices.find((voice) => voice.lang.startsWith("pt")) ||
    voices.find((voice) => !voice.localService) ||
    voices[0];
  if (preferred) utterance.voice = preferred;
  utterance.lang = "pt-PT";
  window.speechSynthesis.speak(utterance);
}

function speakFromStart(fullText: string) {
  if (!window.speechSynthesis) return;
  const cleaned = fullText
    .replace(/<TRIAGE_RESULT>[\s\S]*?<\/TRIAGE_RESULT>/g, "")
    .replace(/<BOOK_APPOINTMENT>[\s\S]*?<\/BOOK_APPOINTMENT>/g, "")
    .trim();
  if (!cleaned) return;
  window.speechSynthesis.cancel();
  cleaned.split(/(?<=[.!?])\s+/).filter(Boolean).forEach((sentence) => speakChunk(sentence.trim()));
}

function sanitizeAssistantContent(content: string) {
  return content
    .replace(/<TRIAGE_RESULT>[\s\S]*?<\/TRIAGE_RESULT>/g, "")
    .replace(/<BOOK_APPOINTMENT>[\s\S]*?<\/BOOK_APPOINTMENT>/g, "")
    .trim();
}

function formatMessageTime(createdAt?: string) {
  const value = createdAt ? new Date(createdAt) : new Date();
  return value.toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit" });
}

const Waveform = ({ active }: { active: boolean }) => (
  <div className="flex h-10 items-center justify-center gap-1.5">
    {Array.from({ length: 14 }).map((_, index) => (
      <motion.div
        key={index}
        className="w-1 rounded-full bg-[hsl(var(--primary))]"
        animate={active ? { height: [6, 28 + Math.random() * 10, 8], opacity: [0.35, 1, 0.35] } : { height: 6, opacity: 0.22 }}
        transition={{ duration: active ? 0.42 + Math.random() * 0.18 : 0.3, repeat: active ? Infinity : 0, repeatType: "reverse", ease: "easeInOut", delay: index * 0.05 }}
      />
    ))}
  </div>
);

const AITriage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [voiceMode, setVoiceMode] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [triageResult, setTriageResult] = useState<TriageResult | null>(null);
  const [appointmentPending, setAppointmentPending] = useState<AppointmentBooking | null>(null);
  const [bookingAppointment, setBookingAppointment] = useState(false);
  const [currentSessionId, setCurrentSessionId] = useState("");
  const [history, setHistory] = useState<TriageHistoryItem[]>([]);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [deletingSessionId, setDeletingSessionId] = useState<string | null>(null);
  const triageRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);
  const triageSavedRef = useRef(false);

  useLuxuryMotion(triageRef, [messages.length, history.length, historyOpen, voiceMode, isListening, Boolean(triageResult), Boolean(appointmentPending)]);

  const urgencyTone = triageResult?.urgency_level
    ? urgencyMeta[triageResult.urgency_level.toLowerCase() as keyof typeof urgencyMeta] || urgencyMeta.baixo
    : urgencyMeta.baixo;
  const visibleHistory = historyOpen ? history : history.slice(0, 3);
  const latestMessage = messages.length > 0 ? messages[messages.length - 1] : null;
  const sessionLabel = useMemo(() => (!currentSessionId ? "Nova avaliação" : `Sessão ${currentSessionId.slice(0, 8).toUpperCase()}`), [currentSessionId]);

  const persistMessage = useCallback(async (sessionId: string, role: "user" | "assistant", content: string) => {
    if (!user || !content.trim()) return;
    const { error } = await supabase.from("triage_conversations").insert({ patient_id: user.id, session_id: sessionId, role, content: content.trim() });
    if (error) console.error("Failed to persist triage message:", error);
  }, [user]);

  const loadHistory = useCallback(async (): Promise<TriageHistoryItem[]> => {
    if (!user) return [];
    setLoadingHistory(true);
    const { data: conversations, error } = await supabase
      .from("triage_conversations")
      .select("session_id, content, created_at")
      .eq("patient_id", user.id)
      .order("created_at", { ascending: false });
    if (error) {
      console.error("Failed loading triage history:", error);
      setLoadingHistory(false);
      return [];
    }
    const sessionMap = new Map<string, { created_at: string; preview: string }>();
    for (const row of conversations || []) {
      if (!sessionMap.has(row.session_id)) sessionMap.set(row.session_id, { created_at: row.created_at, preview: row.content.slice(0, 90) });
    }
    const sessionIds = Array.from(sessionMap.keys());
    let summaryMap = new Map<string, { urgency_level: string | null; recommended_specialty: string | null }>();
    if (sessionIds.length > 0) {
      const { data: summaries } = await supabase.from("triage_sessions").select("id, urgency_level, recommended_specialty").eq("patient_id", user.id).in("id", sessionIds);
      summaryMap = new Map((summaries || []).map((summary) => [summary.id, { urgency_level: summary.urgency_level, recommended_specialty: summary.recommended_specialty }]));
    }
    const rows = Array.from(sessionMap.entries())
      .map(([session_id, base]) => ({ session_id, created_at: base.created_at, preview: base.preview, urgency_level: summaryMap.get(session_id)?.urgency_level ?? null, recommended_specialty: summaryMap.get(session_id)?.recommended_specialty ?? null }))
      .sort((first, second) => second.created_at.localeCompare(first.created_at));
    setHistory(rows);
    setLoadingHistory(false);
    return rows;
  }, [user]);

  const loadSessionMessages = useCallback(async (sessionId: string) => {
    if (!user) return;
    const { data, error } = await supabase
      .from("triage_conversations")
      .select("id, role, content, created_at")
      .eq("patient_id", user.id)
      .eq("session_id", sessionId)
      .order("created_at", { ascending: true });
    if (error) {
      toast.error("Erro ao abrir conversa");
      return;
    }
    setMessages((data || []).map((message) => ({ id: message.id, role: (message.role === "user" ? "user" : "assistant") as "user" | "assistant", content: message.content, createdAt: message.created_at })));
    setCurrentSessionId(sessionId);
    const { data: triage } = await supabase.from("triage_sessions").select("symptoms, urgency_level, recommended_specialty, is_emergency, ai_summary").eq("patient_id", user.id).eq("id", sessionId).maybeSingle();
    if (triage) {
      setTriageResult({ symptoms: triage.symptoms || "", urgency_level: triage.urgency_level || "baixo", recommended_specialty: triage.recommended_specialty || "Clínica Geral", is_emergency: Boolean(triage.is_emergency), summary: (triage.ai_summary as Record<string, string> | null)?.summary || "" });
      triageSavedRef.current = true;
    } else {
      setTriageResult(null);
      triageSavedRef.current = false;
    }
    setAppointmentPending(null);
    setHistoryOpen(false);
  }, [user]);

  const createNewSession = useCallback(() => {
    setMessages([]);
    setTriageResult(null);
    setAppointmentPending(null);
    setCurrentSessionId(crypto.randomUUID());
    setInput("");
    setHistoryOpen(false);
    triageSavedRef.current = false;
    window.speechSynthesis.cancel();
  }, []);

  const deleteSession = useCallback(async (sessionId: string) => {
    if (!user) return;
    setDeletingSessionId(sessionId);
    const [{ error: conversationsError }, { error: triageError }] = await Promise.all([
      supabase.from("triage_conversations").delete().eq("patient_id", user.id).eq("session_id", sessionId),
      supabase.from("triage_sessions").delete().eq("patient_id", user.id).eq("id", sessionId),
    ]);
    if (conversationsError || triageError) {
      toast.error("Não foi possível remover a conversa");
    } else {
      toast.success("Conversa removida");
      if (currentSessionId === sessionId) createNewSession();
      await loadHistory();
    }
    setDeletingSessionId(null);
  }, [createNewSession, currentSessionId, loadHistory, user]);

  const saveTriageToSupabase = useCallback(async (result: TriageResult, sessionId: string, conversation: ChatMessage[]) => {
    if (!user) return;
    const lastUserMessage = [...conversation].reverse().find((message) => message.role === "user")?.content || "";
    const { error } = await supabase.from("triage_sessions").upsert({
      id: sessionId,
      patient_id: user.id,
      symptoms: result.symptoms || lastUserMessage.slice(0, 200),
      ai_summary: { urgency: result.urgency_level, specialty: result.recommended_specialty, is_emergency: result.is_emergency, summary: result.summary },
      urgency_level: result.urgency_level,
      recommended_specialty: result.recommended_specialty,
      is_emergency: result.is_emergency,
      status: "concluida",
    }, { onConflict: "id" });
    if (error) {
      console.error("Failed to save triage:", error);
      toast.error("Erro ao salvar triagem");
      return;
    }
    if (result.is_emergency || result.urgency_level === "alto") {
      const { data: doctors } = await supabase.from("user_roles").select("user_id").eq("role", "medico");
      if (doctors) {
        for (const doctor of doctors.slice(0, 3)) {
          await supabase.from("notifications").insert({ user_id: doctor.user_id, title: "Triagem urgente", body: `Paciente necessita atendimento ${result.urgency_level}. Especialidade: ${result.recommended_specialty}`, type: "urgencia", data: { result } });
        }
      }
    }
    toast.success("Triagem guardada com sucesso");
  }, [user]);

  const sendToAI = useCallback(async (conversation: ChatMessage[], sessionId: string) => {
    setIsStreaming(true);
    triageSavedRef.current = false;
    const apiMessages = conversation.map((message) => ({ role: message.role, content: message.content }));
    try {
      const { data: authData } = await supabase.auth.getSession();
      const accessToken = authData.session?.access_token;
      const response = await fetch(AI_TRIAGE_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}) },
        body: JSON.stringify({ messages: apiMessages }),
      });
      if (!response.ok) {
        const payload = await response.json().catch(() => ({}));
        throw new Error(payload.error || `Erro ${response.status}`);
      }
      const reader = response.body?.getReader();
      if (!reader) throw new Error("Streaming não suportado");
      const decoder = new TextDecoder();
      let assistantContent = "";
      let buffer = "";
      let detectedTriageResult: TriageResult | null = null;
      let detectedBooking: AppointmentBooking | null = null;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";
        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          const data = line.slice(6).trim();
          if (!data || data === "[DONE]") continue;
          try {
            const parsed = JSON.parse(data);
            const delta = parsed.choices?.[0]?.delta?.content;
            if (!delta) continue;
            assistantContent += delta;
            const visibleAssistant = sanitizeAssistantContent(assistantContent);
            setMessages((previous) => {
              const last = previous[previous.length - 1];
              if (last && last.role === "assistant") return [...previous.slice(0, -1), { ...last, content: visibleAssistant }];
              return [...previous, { id: `assistant-${Date.now()}`, role: "assistant", content: visibleAssistant, createdAt: new Date().toISOString() }];
            });
            const triageMatch = assistantContent.match(/<TRIAGE_RESULT>([\s\S]*?)<\/TRIAGE_RESULT>/);
            if (triageMatch && !detectedTriageResult) {
              try {
                const parsedTriage = JSON.parse(triageMatch[1]);
                detectedTriageResult = { symptoms: parsedTriage.symptoms || "", urgency_level: parsedTriage.urgency_level || "baixo", recommended_specialty: parsedTriage.recommended_specialty || "Clínica Geral", is_emergency: Boolean(parsedTriage.is_emergency), summary: parsedTriage.summary || "" };
                setTriageResult(detectedTriageResult);
              } catch {}
            }
            const bookingMatch = assistantContent.match(/<BOOK_APPOINTMENT>([\s\S]*?)<\/BOOK_APPOINTMENT>/);
            if (bookingMatch && !detectedBooking) {
              try {
                detectedBooking = JSON.parse(bookingMatch[1]) as AppointmentBooking;
                setAppointmentPending(detectedBooking);
              } catch {}
            }
          } catch {}
        }
      }
      const sanitizedAssistant = sanitizeAssistantContent(assistantContent);
      if (voiceMode && assistantContent) speakFromStart(assistantContent);
      if (sanitizedAssistant.trim()) await persistMessage(sessionId, "assistant", sanitizedAssistant);
      if (detectedTriageResult && !triageSavedRef.current) {
        triageSavedRef.current = true;
        await saveTriageToSupabase(detectedTriageResult, sessionId, conversation);
      }
      if (detectedBooking) setAppointmentPending(detectedBooking);
      await loadHistory();
    } catch (error: any) {
      toast.error(error.message || "Erro na comunicação com a IA");
    } finally {
      setIsStreaming(false);
    }
  }, [loadHistory, persistMessage, saveTriageToSupabase, voiceMode]);

  const sendMessage = useCallback((text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const createdAt = new Date().toISOString();
    const sessionId = currentSessionId || crypto.randomUUID();
    const userMessage: ChatMessage = { id: `user-${createdAt}`, role: "user", content: trimmed, createdAt };
    const assistantPlaceholder: ChatMessage = { id: `assistant-${createdAt}`, role: "assistant", content: "", createdAt };
    if (!currentSessionId) setCurrentSessionId(sessionId);
    setMessages((previous) => [...previous, userMessage, assistantPlaceholder]);
    setInput("");
    void persistMessage(sessionId, "user", trimmed);
    void sendToAI([...messages, userMessage], sessionId);
  }, [currentSessionId, messages, persistMessage, sendToAI]);

  const handleBookAppointment = useCallback(async (booking: AppointmentBooking) => {
    if (!user) return;
    setBookingAppointment(true);
    const availability = await checkPatientAvailability(user.id, booking.date, booking.time);
    if (!availability.available) {
      toast.info("Já existe uma consulta neste horário. Escolha outro.");
      setBookingAppointment(false);
      return;
    }
    const dateTime = `${booking.date}T${booking.time}:00`;
    const doctorId = await findAvailableDoctor(dateTime);
    if (!doctorId) {
      toast.info("Sem médico disponível neste horário. Escolha outro horário.");
      setBookingAppointment(false);
      return;
    }
    const { data: inserted, error } = await supabase.from("appointments").insert({ patient_id: user.id, doctor_id: doctorId, specialty: booking.specialty, appointment_date: dateTime, type: "Presencial", status: "agendada", notes: "Agendado via triagem IA" }).select("id").single();
    if (error) {
      toast.error("Erro ao agendar consulta");
      setBookingAppointment(false);
      return;
    }
    await createAppointmentNotifications({ appointmentId: inserted.id, doctorId, patientId: user.id, specialty: booking.specialty, appointmentDate: dateTime });
    await ensureAppointmentReminders(user.id, "paciente");
    toast.success("Consulta agendada com sucesso");
    setBookingAppointment(false);
    setAppointmentPending(null);
    await loadHistory();
  }, [loadHistory, user]);

  const startListening = useCallback(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      toast.error("O navegador não suporta reconhecimento de voz");
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = "pt-PT";
    recognition.continuous = false;
    recognition.interimResults = true;
    let finalTranscript = "";
    recognition.onresult = (event: any) => {
      let interim = "";
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        if (event.results[index].isFinal) finalTranscript += event.results[index][0].transcript;
        else interim += event.results[index][0].transcript;
      }
      setInput(finalTranscript + interim);
    };
    recognition.onend = () => {
      setIsListening(false);
      if (finalTranscript.trim()) sendMessage(finalTranscript.trim());
    };
    recognition.onerror = () => setIsListening(false);
    recognitionRef.current = recognition;
    recognition.start();
    setIsListening(true);
  }, [sendMessage]);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
    }
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.getVoices();
    window.speechSynthesis.onvoiceschanged = () => window.speechSynthesis.getVoices();
    return () => window.speechSynthesis.cancel();
  }, []);

  useEffect(() => {
    if (!user) return;
    const initialize = async () => {
      const rows = await loadHistory();
      await ensureAppointmentReminders(user.id, "paciente");
      if (rows.length > 0) await loadSessionMessages(rows[0].session_id);
      else createNewSession();
    };
    void initialize();
  }, [createNewSession, loadHistory, loadSessionMessages, user]);

  useEffect(() => {
    if (!voiceMode) {
      stopListening();
      window.speechSynthesis.cancel();
      return;
    }
    if (!isStreaming && messages.length === 0) startListening();
    return () => stopListening();
  }, [isStreaming, messages.length, startListening, stopListening, voiceMode]);

  const toggleMic = () => {
    if (isListening) {
      stopListening();
      if (input.trim()) sendMessage(input.trim());
      return;
    }
    startListening();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      sendMessage(input);
    }
  };

  return (
    <MobileLayout role="paciente" hideNav>
      <div ref={triageRef} className="mx-auto flex max-w-[96rem] flex-col gap-6 px-4 py-4 md:px-6 lg:px-8">
        <PageHeader
          eyebrow="triagem assistida"
          title="Avaliação clínica orientada por IA"
          description={`Use a conversa como espaço principal para descrever sintomas, rever urgência e avançar para o cuidado seguinte na ${clinicIdentity.shortName} quando a sessão assim o indicar.`}
          meta={
            <>
              <div className="meta-chip">
                <ShieldCheck className="h-4 w-4 text-[hsl(var(--primary-strong))]" weight="duotone" />
                {sessionLabel}
              </div>
              <div className={`meta-chip ${triageResult ? urgencyTone.tone : ""}`}>
                <Heartbeat className="h-4 w-4" weight="duotone" />
                {triageResult ? urgencyTone.label : "A recolher sintomas"}
              </div>
              <div className="meta-chip">
                {voiceMode ? (
                  <Microphone className="h-4 w-4 text-[hsl(var(--primary-strong))]" weight="duotone" />
                ) : (
                  <ChatsCircle className="h-4 w-4 text-[hsl(var(--primary-strong))]" weight="duotone" />
                )}
                {voiceMode ? "Modo voz disponível" : "Modo texto activo"}
              </div>
            </>
          }
          actions={
            <>
              <Button type="button" variant="outline" onClick={() => navigate("/paciente")} data-hover-button>
                <ArrowLeft className="h-4 w-4" weight="bold" />
                <span>Voltar</span>
              </Button>
              <Button type="button" variant="outline" onClick={() => setHistoryOpen((prev) => !prev)} data-hover-button>
                <span>{historyOpen ? "Ocultar histórico" : "Histórico"}</span>
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[hsl(var(--primary-soft))] text-[hsl(var(--primary-strong))]" data-button-island>
                  <ClockCounterClockwise className="h-4 w-4" weight="bold" />
                </span>
              </Button>
              <Button type="button" variant={voiceMode ? "default" : "outline"} onClick={() => setVoiceMode((prev) => !prev)} data-hover-button>
                <span>{voiceMode ? "Modo voz activo" : "Activar voz"}</span>
                <span className={`inline-flex h-8 w-8 items-center justify-center rounded-full ${voiceMode ? "bg-white/18" : "bg-[hsl(var(--primary-soft))] text-[hsl(var(--primary-strong))]"}`} data-button-island>
                  {voiceMode ? <MicrophoneSlash className="h-4 w-4" weight="bold" /> : <Microphone className="h-4 w-4" weight="bold" />}
                </span>
              </Button>
              <Button type="button" onClick={createNewSession} data-hover-button>
                <span>Nova triagem</span>
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/18" data-button-island>
                  <Plus className="h-4 w-4" weight="bold" />
                </span>
              </Button>
            </>
          }
        />

        <div className="grid gap-6 xl:grid-cols-[minmax(0,1.14fr)_minmax(21rem,0.86fr)]">
          <section className="surface-shell min-h-[42rem]" data-animate data-hover-card>
            <div className="surface-core flex h-full min-h-[42rem] flex-col px-4 py-4 sm:px-5 sm:py-5 md:px-6 md:py-6">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[hsl(var(--border))] pb-4">
                <div>
                  <p className="panel-kicker">{sessionLabel}</p>
                  <p className="mt-2 text-lg font-semibold tracking-[-0.03em] text-foreground">
                    {messages.length > 0 ? "Conversa em acompanhamento" : "Pronto para iniciar a avaliação"}
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {latestMessage?.createdAt
                      ? `Última actualização às ${formatMessageTime(latestMessage.createdAt)}`
                      : "Descreva o que está a sentir para começar."}
                  </p>
                </div>
                <div className="meta-chip">
                  <Robot className="h-4 w-4 text-[hsl(var(--primary-strong))]" weight="duotone" />
                  Assistente clínico supervisionado
                </div>
              </div>

              <div className="flex-1 overflow-y-auto pt-5">
                {messages.length === 0 ? (
                  <div className="grid gap-4 lg:grid-cols-[1fr_0.95fr]">
                    <div className="rounded-[1.85rem] border border-[hsl(var(--border))] bg-[linear-gradient(180deg,rgba(255,255,255,0.96),rgba(246,243,238,0.96))] px-5 py-6">
                      <div className="flex h-12 w-12 items-center justify-center rounded-[1rem] bg-[hsl(var(--primary-soft))] text-[hsl(var(--primary-strong))]"><Heartbeat className="h-6 w-6" weight="duotone" /></div>
                      <h2 className="mt-5 text-2xl font-semibold tracking-[-0.05em] text-foreground">Descreva os sintomas com contexto suficiente</h2>
                      <p className="mt-3 text-sm leading-7 text-muted-foreground">Inclua quando começou, intensidade, medicação recente e sinais como febre, tontura, falta de ar ou dor intensa para melhor encaminhamento em áreas como {clinicSpecialties.slice(0, 4).join(", ")}.</p>
                      <div className="mt-6 flex flex-wrap gap-2">{quickPrompts.map((prompt) => <button key={prompt} type="button" onClick={() => sendMessage(prompt)} className="rounded-full bg-white px-4 py-2 text-left text-sm text-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.82)] transition-all duration-500 ease-luxe hover:-translate-y-[1px] hover:bg-[hsl(var(--primary-soft))]">{prompt}</button>)}</div>
                    </div>
                    <div className="grid gap-3">{highlightCards.map((item) => <div key={item.title} className="rounded-[1.55rem] border border-[hsl(var(--border))] bg-[hsl(var(--panel))] px-5 py-5"><div className="flex h-11 w-11 items-center justify-center rounded-[1rem] bg-white text-[hsl(var(--primary-strong))]"><item.icon className="h-5 w-5" weight="duotone" /></div><p className="mt-4 text-base font-semibold tracking-[-0.03em] text-foreground">{item.title}</p><p className="mt-2 text-sm leading-6 text-muted-foreground">{item.copy}</p></div>)}</div>
                  </div>
                ) : (
                  <div className="space-y-4 pb-3">
                    <AnimatePresence initial={false}>
                      {messages.map((message, index) => {
                        const isUser = message.role === "user";
                        return (
                          <motion.div key={message.id} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, delay: index * 0.02 }} className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
                            <div className={`max-w-[92%] rounded-[1.8rem] px-4 py-4 sm:max-w-[80%] ${isUser ? "bg-[hsl(var(--primary))] text-white shadow-[0_30px_60px_-42px_hsl(var(--primary)/0.8)]" : "border border-[hsl(var(--border))] bg-white text-foreground shadow-card"}`}>
                              <div className="flex items-start gap-3">
                                <div className={`mt-0.5 flex h-9 w-9 flex-none items-center justify-center rounded-full ${isUser ? "bg-white/16 text-white" : "bg-[hsl(var(--primary-soft))] text-[hsl(var(--primary-strong))]"}`}>{isUser ? <User className="h-4 w-4" weight="bold" /> : <Robot className="h-4 w-4" weight="duotone" />}</div>
                                <div className="min-w-0 flex-1">
                                  <p className="whitespace-pre-wrap text-sm leading-7">{message.content || (!isUser && isStreaming ? "A analisar sintomas e sinais clínicos..." : "")}</p>
                                  <p className={`mt-3 text-[0.7rem] uppercase tracking-[0.18em] ${isUser ? "text-white/68" : "text-muted-foreground"}`}>{isUser ? "Paciente" : "Assistente"} {" • "} {formatMessageTime(message.createdAt)}</p>
                                </div>
                              </div>
                            </div>
                          </motion.div>
                        );
                      })}
                    </AnimatePresence>
                    <div ref={messagesEndRef} />
                  </div>
                )}
              </div>

              <AnimatePresence>{voiceMode ? <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 12 }} className="mt-4 rounded-[1.55rem] border border-[hsl(var(--border))] bg-[hsl(var(--panel))] px-4 py-4"><Waveform active={isListening || isStreaming} /><p className="mt-3 text-center text-[0.72rem] font-semibold uppercase tracking-[0.22em] text-[hsl(var(--primary-strong))]">{isListening ? "A ouvir em tempo real" : isStreaming ? "Assistente a responder" : "Modo voz disponível"}</p></motion.div> : null}</AnimatePresence>

              <div className="mt-5 rounded-[1.85rem] border border-[hsl(var(--border))] bg-[hsl(var(--panel))] px-4 py-4 sm:px-5">
                <div className="flex items-end gap-3">
                  {voiceMode ? <button type="button" onClick={toggleMic} disabled={isStreaming} className={`inline-flex h-14 w-14 flex-none items-center justify-center rounded-[1rem] transition-all duration-500 ${isListening ? "bg-[hsl(var(--destructive))] text-white shadow-[0_22px_45px_-34px_hsl(var(--destructive)/0.9)]" : "bg-[hsl(var(--primary))] text-white shadow-button"} disabled:opacity-50`} aria-label={isListening ? "Parar microfone" : "Iniciar microfone"}>{isListening ? <MicrophoneSlash className="h-5 w-5" weight="bold" /> : <Microphone className="h-5 w-5" weight="bold" />}</button> : null}
                  <div className="flex-1"><Input value={input} onChange={(event) => setInput(event.target.value)} onKeyDown={handleKeyDown} placeholder={isListening ? "A ouvir..." : voiceMode ? "Pode continuar por texto ou voz..." : "Descreva sintomas, duração, intensidade e sinais importantes..."} className="h-14 rounded-[1.45rem] border-white/70 bg-white" /></div>
                  <Button type="button" size="icon" onClick={() => sendMessage(input)} disabled={!input.trim() || isStreaming} className="h-14 w-14" data-hover-button><span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/18" data-button-island>{isStreaming ? <SpinnerGap className="h-4 w-4 animate-spin" weight="bold" /> : <PaperPlaneTilt className="h-4 w-4" weight="fill" />}</span></Button>
                </div>
                <p className="mt-3 text-xs leading-6 text-muted-foreground">Quanto mais claro for o contexto clínico, mais útil será a síntese de urgência e a orientação seguinte.</p>
              </div>
            </div>
          </section>

          <aside className="flex flex-col gap-6">
            <section className="surface-shell" data-animate data-hover-card>
              <div className="surface-core px-5 py-5 md:px-6 md:py-6">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[hsl(var(--primary-strong))]">sessões guardadas</p>
                    <h2 className="mt-3 text-2xl font-semibold tracking-[-0.04em] text-foreground">Histórico de triagens</h2>
                    <p className="mt-2 text-sm leading-6 text-muted-foreground">Retome sessões anteriores sem perder urgência ou especialidade indicada.</p>
                  </div>
                  <Button type="button" variant="outline" size="sm" onClick={createNewSession}>Nova</Button>
                </div>
                <div className="mt-6 space-y-3">
                  {loadingHistory ? (
                    <div className="flex items-center gap-3 rounded-[1.45rem] bg-[hsl(var(--panel))] px-4 py-4 text-sm text-muted-foreground"><SpinnerGap className="h-4 w-4 animate-spin text-[hsl(var(--primary))]" weight="bold" /> A carregar histórico clínico...</div>
                  ) : history.length === 0 ? (
                    <div className="rounded-[1.55rem] border border-[hsl(var(--border))] bg-[hsl(var(--panel))] px-4 py-5"><p className="text-sm font-semibold tracking-[-0.02em] text-foreground">Ainda sem sessões anteriores</p><p className="mt-2 text-sm leading-6 text-muted-foreground">A sua primeira conversa concluída ficará guardada aqui.</p></div>
                  ) : (
                    <>
                      {visibleHistory.map((item) => {
                        const active = currentSessionId === item.session_id;
                        const badge = item.urgency_level ? urgencyMeta[item.urgency_level.toLowerCase() as keyof typeof urgencyMeta] || urgencyMeta.baixo : null;
                        return (
                          <div key={item.session_id} className={`rounded-[1.55rem] border px-4 py-4 transition-all duration-500 ${active ? "border-[hsl(var(--primary)/0.28)] bg-white shadow-card" : "border-[hsl(var(--border))] bg-[hsl(var(--panel))]"}`}>
                            <button type="button" onClick={() => void loadSessionMessages(item.session_id)} className="w-full text-left">
                              <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0">
                                  <p className="truncate text-sm font-semibold tracking-[-0.02em] text-foreground">{item.preview || "Conversa sem resumo"}</p>
                                  <p className="mt-2 text-xs uppercase tracking-[0.16em] text-muted-foreground">{new Date(item.created_at).toLocaleString("pt-PT", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}</p>
                                </div>
                                {active ? <span className="rounded-full bg-[hsl(var(--primary-soft))] px-3 py-1 text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-[hsl(var(--primary-strong))]">activa</span> : null}
                              </div>
                              <div className="mt-3 flex flex-wrap gap-2">
                                {badge ? <span className={`rounded-full px-3 py-1 text-[0.68rem] font-semibold uppercase tracking-[0.16em] ${badge.tone}`}>{badge.label}</span> : null}
                                {item.recommended_specialty ? <span className="rounded-full bg-white px-3 py-1 text-[0.68rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">{item.recommended_specialty}</span> : null}
                              </div>
                            </button>
                            <div className="mt-4 flex items-center justify-between gap-3">
                              <button type="button" onClick={() => void loadSessionMessages(item.session_id)} className="text-xs font-semibold uppercase tracking-[0.18em] text-[hsl(var(--primary-strong))]">Abrir sessão</button>
                              <button type="button" onClick={() => void deleteSession(item.session_id)} disabled={deletingSessionId === item.session_id} className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-[hsl(var(--destructive))] disabled:opacity-50"><Trash className="h-3.5 w-3.5" weight="bold" />{deletingSessionId === item.session_id ? "A remover..." : "Remover"}</button>
                            </div>
                          </div>
                        );
                      })}
                      {history.length > 3 ? <button type="button" onClick={() => setHistoryOpen((prev) => !prev)} className="w-full rounded-full bg-[hsl(var(--panel))] px-4 py-3 text-sm font-semibold text-[hsl(var(--primary-strong))] transition-colors hover:bg-white">{historyOpen ? "Mostrar menos sessões" : "Ver sessões anteriores"}</button> : null}
                    </>
                  )}
                </div>
              </div>
            </section>

            <AnimatePresence>{triageResult ? <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 12 }} className="surface-shell" data-hover-card><div className="surface-core px-5 py-5 md:px-6 md:py-6"><div className="flex items-start justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-[0.18em] text-[hsl(var(--primary-strong))]">resultado clínico</p><h3 className="mt-3 text-2xl font-semibold tracking-[-0.04em] text-foreground">Síntese da triagem</h3></div><span className={`rounded-full px-3 py-2 text-[0.72rem] font-semibold uppercase tracking-[0.18em] ${urgencyTone.tone}`}>{urgencyTone.label}</span></div><div className="mt-6 grid gap-3"><div className="rounded-[1.5rem] border border-[hsl(var(--border))] bg-[hsl(var(--panel))] px-4 py-4"><p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Especialidade sugerida</p><p className="mt-3 text-lg font-semibold tracking-[-0.03em] text-foreground">{triageResult.recommended_specialty}</p></div><div className="rounded-[1.5rem] border border-[hsl(var(--border))] bg-[hsl(var(--panel))] px-4 py-4"><p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Sintomas consolidados</p><p className="mt-3 text-sm leading-7 text-foreground">{triageResult.symptoms || "Os sintomas serão preenchidos quando o resumo estiver completo."}</p></div>{triageResult.summary ? <div className="rounded-[1.5rem] border border-[hsl(var(--border))] bg-[linear-gradient(180deg,rgba(255,255,255,0.96),rgba(244,242,236,0.96))] px-4 py-4"><p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Resumo do assistente</p><p className="mt-3 text-sm leading-7 text-foreground">{triageResult.summary}</p></div> : null}</div><Button type="button" className="mt-6 w-full justify-between" onClick={() => navigate("/paciente/consultas")} data-hover-button><span>Avançar para consultas</span><span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/18" data-button-island><CalendarDots className="h-4 w-4" weight="bold" /></span></Button></div></motion.section> : null}</AnimatePresence>

            <AnimatePresence>{triageResult?.is_emergency ? <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 12 }} className="surface-shell"><div className="surface-core border border-[hsl(var(--destructive)/0.16)] bg-[linear-gradient(180deg,rgba(255,255,255,0.98),rgba(255,243,240,0.98))] px-5 py-5 md:px-6 md:py-6"><div className="flex items-start gap-3"><div className="flex h-11 w-11 items-center justify-center rounded-full bg-[hsl(var(--destructive)/0.12)] text-[hsl(var(--destructive))]"><WarningDiamond className="h-5 w-5" weight="fill" /></div><div><p className="text-xs font-semibold uppercase tracking-[0.18em] text-[hsl(var(--destructive))]">potencial emergência</p><h3 className="mt-2 text-xl font-semibold tracking-[-0.03em] text-foreground">Atendimento imediato recomendado</h3><p className="mt-3 text-sm leading-7 text-muted-foreground">Se houver agravamento, dor intensa, dificuldade respiratória ou perda de consciência, procure assistência médica imediata.</p></div></div></div></motion.section> : null}</AnimatePresence>

            <AnimatePresence>{appointmentPending ? <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 12 }} className="surface-shell" data-hover-card><div className="surface-core px-5 py-5 md:px-6 md:py-6"><div className="flex items-start justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-[0.18em] text-[hsl(var(--primary-strong))]">agendamento sugerido</p><h3 className="mt-3 text-2xl font-semibold tracking-[-0.04em] text-foreground">Confirmar consulta</h3></div><div className="flex h-11 w-11 items-center justify-center rounded-full bg-[hsl(var(--primary-soft))] text-[hsl(var(--primary-strong))]"><CalendarDots className="h-5 w-5" weight="duotone" /></div></div><div className="mt-6 grid gap-3">{[["Especialidade", appointmentPending.specialty], ["Data", appointmentPending.date], ["Horário", appointmentPending.time]].map(([label, value]) => <div key={label} className="flex items-center justify-between gap-3 rounded-[1.4rem] border border-[hsl(var(--border))] bg-[hsl(var(--panel))] px-4 py-4"><span className="text-sm text-muted-foreground">{label}</span><span className="text-sm font-semibold text-foreground">{value}</span></div>)}</div><Button type="button" className="mt-6 w-full justify-between" onClick={() => void handleBookAppointment(appointmentPending)} disabled={bookingAppointment} data-hover-button><span>{bookingAppointment ? "A confirmar..." : "Confirmar agendamento"}</span><span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/18" data-button-island>{bookingAppointment ? <SpinnerGap className="h-4 w-4 animate-spin" weight="bold" /> : <CheckCircle className="h-4 w-4" weight="bold" />}</span></Button></div></motion.section> : null}</AnimatePresence>

            <section className="surface-shell" data-animate data-hover-card>
              <div className="surface-core px-5 py-5 md:px-6 md:py-6">
                <div className="flex items-start gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[hsl(var(--primary-soft))] text-[hsl(var(--primary-strong))]"><ShieldCheck className="h-5 w-5" weight="duotone" /></div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[hsl(var(--primary-strong))]">modo assistido</p>
                    <h3 className="mt-3 text-2xl font-semibold tracking-[-0.04em] text-foreground">{voiceMode ? "Atendimento por voz activo" : "Orientação para uma triagem melhor"}</h3>
                    <p className="mt-2 text-sm leading-7 text-muted-foreground">{voiceMode ? isListening ? "O microfone está a captar a sua fala. Pode relatar sintomas, duração, medicação e sinais de agravamento." : "Pode alternar entre voz e texto sem perder o contexto clínico." : "Use frases completas, descreva intensidade, duração e diga se há febre, tontura, falta de ar ou dor intensa."}</p>
                  </div>
                </div>
                <Button type="button" variant="outline" className="mt-6 w-full justify-between" onClick={voiceMode ? toggleMic : () => setVoiceMode(true)} data-hover-button><span>{voiceMode ? (isListening ? "Parar captação" : "Iniciar captação") : "Activar modo voz"}</span><span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[hsl(var(--primary-soft))] text-[hsl(var(--primary-strong))]" data-button-island>{voiceMode && isListening ? <MicrophoneSlash className="h-4 w-4" weight="bold" /> : <Microphone className="h-4 w-4" weight="bold" />}</span></Button>
              </div>
            </section>
          </aside>
        </div>
      </div>
    </MobileLayout>
  );
};

export default AITriage;
