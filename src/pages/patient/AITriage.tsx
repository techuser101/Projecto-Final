import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  CalendarDots,
  ChatsCircle,
  ClockCounterClockwise,
  Heartbeat,
  Microphone,
  MicrophoneSlash,
  PaperPlaneTilt,
  Plus,
  Robot,
  Sparkle,
  SpinnerGap,
  Stethoscope,
  X,
} from "@phosphor-icons/react";

import MobileLayout from "@/components/MobileLayout";
import { clinicIdentity } from "@/content/clinic";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import {
  createAppointmentNotifications,
  ensureAppointmentReminders,
  findAvailableDoctor,
} from "@/lib/appointmentNotifications";
import { toast } from "sonner";

const SUPABASE_URL = "https://itjqauaizzetcalgvuoh.supabase.co";
const AI_TRIAGE_URL = `${SUPABASE_URL}/functions/v1/ai-triage`;
console.log("SUPABASE_URL:", SUPABASE_URL);
console.log("AI_TRIAGE_URL:", AI_TRIAGE_URL);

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

interface SpeechRecognitionResultItem {
  transcript: string;
}

interface SpeechRecognitionResult {
  isFinal: boolean;
  [index: number]: SpeechRecognitionResultItem;
}

interface SpeechRecognitionEvent {
  resultIndex: number;
  results: SpeechRecognitionResult[];
}

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  stop: () => void;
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
  "Dor de cabeça intensa com tonturas.",
];

const suggestionCards = [
  {
    title: "Avaliação de Sintomas",
    description: "Descreva os seus sintomas para uma avaliação clínica inicial.",
    icon: Heartbeat,
  },
  {
    title: "Agendar Consulta",
    description: "Encontre o melhor horário com a especialidade adequada.",
    icon: CalendarDots,
  },
  {
    title: "Teleconsulta",
    description: "Fale com um médico remotamente para orientação imediata.",
    icon: ChatsCircle,
  },
  {
    title: "Especialidades",
    description: "Conheça as nossas especialidades médicas disponíveis.",
    icon: Stethoscope,
  },
];

const checkPatientAvailability = async (patientId: string, date: string, time: string) => {
  const timePart = time.split(":").slice(0, 2).join(":");
  const dateTime = new Date(`${date}T${timePart}:00`).toISOString();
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

const AITriage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [voiceMode, setVoiceMode] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [showSkipButton, setShowSkipButton] = useState(false);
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
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const triageSavedRef = useRef(false);
  const synthRef = useRef<SpeechSynthesisUtterance | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);

  useEffect(() => {
    if (isStreaming) {
      const timer = setTimeout(() => setShowSkipButton(true), 5000);
      return () => clearTimeout(timer);
    }
    setShowSkipButton(false);
  }, [isStreaming]);

  const urgencyTone = triageResult?.urgency_level
    ? urgencyMeta[triageResult.urgency_level.toLowerCase() as keyof typeof urgencyMeta] || urgencyMeta.baixo
    : urgencyMeta.baixo;

  const persistMessage = useCallback(async (sessionId: string, role: "user" | "assistant", content: string) => {
    if (!user || !content.trim()) return;
    const { error } = await supabase.from("triage_conversations").insert({ patient_id: user.id, session_id: sessionId, role, content: content.trim() });
    if (error) console.error("Failed to persist triage message:", error);
  }, [user]);

  const speakText = useCallback((text: string) => {
    window.speechSynthesis.cancel();
    const cleaned = text
      .replace(/<TRIAGE_RESULT>[\s\S]*?<\/TRIAGE_RESULT>/g, "")
      .replace(/<BOOK_APPOINTMENT>[\s\S]*?<\/BOOK_APPOINTMENT>/g, "")
      .trim();
    if (!cleaned) return;
    const utterance = new SpeechSynthesisUtterance(cleaned);
    const voices = window.speechSynthesis.getVoices();
    const preferred =
      voices.find((v) => v.lang.startsWith("pt") && /google|natural/i.test(v.name)) ||
      voices.find((v) => v.lang.startsWith("pt")) ||
      voices[0];
    if (preferred) utterance.voice = preferred;
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    synthRef.current = utterance;
    window.speechSynthesis.speak(utterance);
  }, []);

  const stopSpeaking = useCallback(() => {
    window.speechSynthesis.cancel();
    setIsSpeaking(false);
  }, []);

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
    toast.success("Triagem guardada com sucesso");
  }, [user]);

  const sendToAI = useCallback(async (conversation: ChatMessage[], sessionId: string) => {
    setIsStreaming(true);
    triageSavedRef.current = false;
    const apiMessages = conversation.map((message) => ({ role: message.role, content: message.content }));
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 60000);
    try {
      const { data: authData } = await supabase.auth.getSession();
      const accessToken = authData.session?.access_token;
      console.log("Fetching from:", AI_TRIAGE_URL);
      const response = await fetch(AI_TRIAGE_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}) },
        body: JSON.stringify({ messages: apiMessages }),
        signal: controller.signal,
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
              } catch {
                // ignore parse failure
              }
            }
            const bookingMatch = assistantContent.match(/<BOOK_APPOINTMENT>([\s\S]*?)<\/BOOK_APPOINTMENT>/);
            if (bookingMatch && !detectedBooking) {
              try {
                detectedBooking = JSON.parse(bookingMatch[1]) as AppointmentBooking;
                setAppointmentPending(detectedBooking);
              } catch {
                // ignore parse failure
              }
            }
          } catch {
            // ignore parse failure
          }
        }
      }
      const sanitizedAssistant = sanitizeAssistantContent(assistantContent);
      if (assistantContent) speakText(assistantContent);
      if (sanitizedAssistant.trim()) await persistMessage(sessionId, "assistant", sanitizedAssistant);
      if (detectedTriageResult && !triageSavedRef.current) {
        triageSavedRef.current = true;
        await saveTriageToSupabase(detectedTriageResult, sessionId, conversation);
      }
      if (detectedBooking) setAppointmentPending(detectedBooking);
      await loadHistory();
    } catch (error: unknown) {
      if ((error as { name?: string }).name === "AbortError") {
        toast.error("A resposta está a demorar muito. Tente novamente.");
      } else {
        toast.error((error as { message?: string }).message || "Erro na comunicação com a IA");
      }
    } finally {
      clearTimeout(timeoutId);
      setIsStreaming(false);
    }
  }, [loadHistory, persistMessage, saveTriageToSupabase, speakText]);

  const sendMessage = useCallback((text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;

    const bookingKeywords = /(?:marcar|agendar|consulta|booking|schedule|book|apointment|marca.r?|agenda.r?)/i;
    if (bookingKeywords.test(trimmed)) {
      navigate("/paciente/consultas?agendar=1");
      return;
    }

    const createdAt = new Date().toISOString();
    const sessionId = currentSessionId || crypto.randomUUID();
    const userMessage: ChatMessage = { id: `user-${createdAt}`, role: "user", content: trimmed, createdAt };
    const assistantPlaceholder: ChatMessage = { id: `assistant-${createdAt}`, role: "assistant", content: "", createdAt };
    if (!currentSessionId) setCurrentSessionId(sessionId);
    setMessages((previous) => [...previous, userMessage, assistantPlaceholder]);
    setInput("");
    void persistMessage(sessionId, "user", trimmed);
    void sendToAI([...messages, userMessage], sessionId);
  }, [currentSessionId, messages, navigate, persistMessage, sendToAI]);

  const handleBookAppointment = useCallback(async (booking: AppointmentBooking) => {
    if (!user) return;
    setBookingAppointment(true);
    const availability = await checkPatientAvailability(user.id, booking.date, booking.time);
    if (!availability.available) {
      toast.info("Já existe uma consulta neste horário. Escolha outro.");
      setBookingAppointment(false);
      return;
    }
    const timePart = booking.time.split(":").slice(0, 2).join(":");
    const dateTime = new Date(`${booking.date}T${timePart}:00`).toISOString();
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
    const SpeechRecognitionCtor = (
      (window as unknown as Record<string, unknown>).SpeechRecognition ||
      (window as unknown as Record<string, unknown>).webkitSpeechRecognition
    ) as new () => SpeechRecognitionInstance;

    if (!SpeechRecognitionCtor) {
      toast.error("O navegador não suporta reconhecimento de voz");
      setVoiceMode(false);
      return;
    }

    // Always create a fresh instance — never reuse old one
    if (recognitionRef.current) {
      try { recognitionRef.current.abort(); } catch { /* ignore */ }
      recognitionRef.current = null;
    }

    const recognition = new SpeechRecognitionCtor();
    recognition.lang = "pt-PT";
    recognition.continuous = true;        // keep listening until manually stopped
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    let finalTranscript = "";

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) {
          finalTranscript += event.results[i][0].transcript + " ";
        } else {
          interim += event.results[i][0].transcript;
        }
      }
      setInput((finalTranscript + interim).trim());
    };

    recognition.onend = () => {
      // If voiceMode is still active, restart automatically (handles browser timeout)
      setIsListening(false);
      if (recognitionRef.current && voiceMode) {
        try {
          recognition.start();
          setIsListening(true);
        } catch { /* already started */ }
      }
    };

    recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
      if (event.error === "no-speech" || event.error === "audio-capture") {
        // Silently restart on no-speech
        setIsListening(false);
        return;
      }
      setIsListening(false);
      setVoiceMode(false);
      toast.error("Erro no microfone. Tente novamente.");
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
      setIsListening(true);
    } catch {
      toast.error("Não foi possível iniciar o microfone.");
      setVoiceMode(false);
    }
  }, [voiceMode]);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try { recognitionRef.current.abort(); } catch { /* ignore */ }
      recognitionRef.current = null;
    }
    setIsListening(false);
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.getVoices();
    window.speechSynthesis.onvoiceschanged = () => window.speechSynthesis.getVoices();
    return () => { window.speechSynthesis.cancel(); setIsSpeaking(false); };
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
      return;
    }
    // Only start listening when not streaming
    if (!isStreaming) {
      startListening();
    } else {
      // Pause listening while AI is responding
      stopListening();
    }
    return () => stopListening();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [voiceMode, isStreaming]);

  return (
    <MobileLayout role="paciente" hideNav>
      <div ref={triageRef} className="mx-auto flex h-screen max-w-6xl flex-col">
        <header className="flex items-center justify-between px-4 py-3 md:px-6">
          <button
            onClick={() => navigate("/paciente")}
            className="flex items-center gap-2 rounded-full px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" weight="bold" />
            <span className="hidden sm:inline">Voltar</span>
          </button>

          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[hsl(var(--primary-soft))] text-[hsl(var(--primary-strong))]">
              <Sparkle className="h-4 w-4" weight="fill" />
            </div>
            <span className="font-medium">{clinicIdentity.shortName}</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setHistoryOpen(true)}
              className="rounded-full p-2 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              <ClockCounterClockwise className="h-5 w-5" weight="bold" />
            </button>
            <button
              onClick={createNewSession}
              className="rounded-full p-2 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              <Plus className="h-5 w-5" weight="bold" />
            </button>
          </div>
        </header>

        <main className="flex-1 overflow-hidden">
          <div className="mx-auto flex h-full max-w-3xl flex-col px-4 md:px-6">
            <div className="flex-1 overflow-y-auto py-4">
              {messages.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center">
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5 }}
                    className="mb-8 flex h-12 w-12 items-center justify-center rounded-2xl bg-[hsl(var(--primary-soft))] text-[hsl(var(--primary-strong))]"
                  >
                    <Robot className="h-6 w-6" weight="duotone" />
                  </motion.div>

                  <motion.h1
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.1 }}
                    className="mb-3 text-3xl font-semibold tracking-tight text-foreground md:text-4xl"
                  >
                    Como podemos ajudar?
                  </motion.h1>

                  <motion.p
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.2 }}
                    className="mb-10 max-w-md text-sm text-muted-foreground"
                  >
                    Obtenha orientação clínica personalizada. Escolha uma opção ou descreva os seus sintomas para começar.
                  </motion.p>

                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.3 }}
                    className="grid w-full max-w-lg gap-3 sm:grid-cols-2"
                  >
                    {suggestionCards.map((card, index) => (
                      <motion.button
                        key={card.title}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5, delay: 0.3 + index * 0.1 }}
                        onClick={() => {
                          if (card.title === "Agendar Consulta") {
                            navigate("/paciente/consultas?agendar=1");
                          } else {
                            sendMessage(`Gostaria de saber mais sobre ${card.title.toLowerCase()}`);
                          }
                        }}
                        className="group flex flex-col items-start rounded-2xl border border-border bg-card p-4 text-left transition-all hover:border-[hsl(var(--primary)/0.3)] hover:bg-accent"
                      >
                        <div className="mb-3 flex h-8 w-8 items-center justify-center rounded-xl bg-[hsl(var(--primary-soft))] text-[hsl(var(--primary-strong))]">
                          <card.icon className="h-4 w-4" weight="duotone" />
                        </div>
                        <h3 className="mb-1 text-sm font-medium text-foreground">{card.title}</h3>
                        <p className="text-xs text-muted-foreground">{card.description}</p>
                      </motion.button>
                    ))}
                  </motion.div>
                </div>
              ) : (
                <div className="space-y-4 pb-4">
                  <AnimatePresence initial={false}>
                    {showSkipButton && (
                      <motion.div
                        initial={{ opacity: 0, y: -8 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="flex justify-center pb-2"
                      >
                        <button
                          type="button"
                          onClick={() => navigate("/paciente/consultas?agendar=1")}
                          className="rounded-full border border-[hsl(var(--primary)/0.3)] bg-[hsl(var(--primary-soft))] px-5 py-2 text-sm font-medium text-[hsl(var(--primary-strong))] transition-colors hover:bg-[hsl(var(--primary))] hover:text-white"
                        >
                          Ir para agendamento rápido →
                        </button>
                      </motion.div>
                    )}
                    {messages.map((message, index) => {
                      const isUser = message.role === "user";
                      return (
                        <motion.div
                          key={message.id}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.3, delay: index * 0.02 }}
                          className={`flex ${isUser ? "justify-end" : "justify-start"}`}
                        >
                          <div className={`max-w-[85%] rounded-2xl px-4 py-3 ${isUser ? "bg-[hsl(var(--primary))] text-white" : "bg-muted text-foreground"}`}>
                            <p className="whitespace-pre-wrap text-sm leading-relaxed">{message.content || (!isUser && isStreaming ? "A analisar..." : "")}</p>
                          </div>
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                  <div ref={messagesEndRef} />
                </div>
              )}
            </div>

            <div className="border-t border-border bg-background/80 px-4 py-4 backdrop-blur-sm">
              {/* Voice mode active indicator — like Claude's audio UI */}
              <AnimatePresence>
                {voiceMode && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 8 }}
                    className="mb-3 flex flex-col items-center gap-3"
                  >
                    {/* Animated waveform orb */}
                    <div className="relative flex h-20 w-20 items-center justify-center">
                      {/* Outer pulse rings */}
                      {isListening && (
                        <>
                          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[hsl(var(--primary))] opacity-10" />
                          <span className="absolute inline-flex h-3/4 w-3/4 animate-ping rounded-full bg-[hsl(var(--primary))] opacity-15 [animation-delay:150ms]" />
                        </>
                      )}
                      {/* Main orb button — tap to stop */}
                      <button
                        type="button"
                        onClick={() => setVoiceMode(false)}
                        className={`relative z-10 flex h-16 w-16 items-center justify-center rounded-full shadow-lg transition-all duration-200 ${
                          isListening
                            ? "bg-[hsl(var(--primary))] text-white scale-105"
                            : "bg-[hsl(var(--primary-soft))] text-[hsl(var(--primary-strong))]"
                        }`}
                      >
                        {isListening
                          ? <MicrophoneSlash className="h-7 w-7" weight="fill" />
                          : <Microphone className="h-7 w-7" weight="fill" />
                        }
                      </button>
                    </div>
                    {/* Status text */}
                    <p className="text-sm font-medium text-[hsl(var(--primary-strong))]">
                      {isListening ? "A ouvir... toque para parar" : isStreaming ? "A processar..." : "Toque no microfone para falar"}
                    </p>
                    {/* Inline waveform bars when listening */}
                    {isListening && (
                      <div className="flex items-center gap-[3px]">
                        {[3, 5, 8, 5, 9, 4, 7, 5, 3, 6, 8, 4].map((h, i) => (
                          <span
                            key={i}
                            className="w-[3px] rounded-full bg-[hsl(var(--primary))] opacity-80"
                            style={{
                              height: `${h * 2}px`,
                              animation: `pulse 0.8s ease-in-out ${i * 60}ms infinite alternate`,
                            }}
                          />
                        ))}
                      </div>
                    )}
                    {/* Show send button when transcript has content */}
                    {input.trim() && !isStreaming && (
                      <button
                        type="button"
                        onClick={() => {
                          stopListening();
                          sendMessage(input.trim());
                          setVoiceMode(false);
                        }}
                        className="mt-1 flex items-center gap-2 rounded-full bg-[hsl(var(--primary))] px-5 py-2 text-sm font-medium text-white shadow transition-opacity hover:opacity-90"
                      >
                        <PaperPlaneTilt className="h-4 w-4" weight="fill" />
                        Enviar
                      </button>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Input row — hidden when voice mode active */}
              {!voiceMode && (
                <div className="flex items-end gap-2 rounded-2xl border border-border bg-card p-2 shadow-sm">
                  {/* Mic button — enters voice mode */}
                  <button
                    type="button"
                    onClick={() => setVoiceMode(true)}
                    className="flex h-10 w-10 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-accent"
                    title="Falar em vez de escrever"
                  >
                    <Microphone className="h-5 w-5" weight="bold" />
                  </button>

                  <textarea
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        sendMessage(input);
                      }
                    }}
                    placeholder="Descreva os seus sintomas..."
                    rows={1}
                    className="max-h-32 flex-1 resize-none bg-transparent px-2 py-2.5 text-sm outline-none placeholder:text-muted-foreground"
                    style={{ minHeight: "40px" }}
                  />

                  {/* Stop AI speaking — only visible when AI is talking */}
                  {isSpeaking && (
                    <button
                      type="button"
                      onClick={stopSpeaking}
                      className="flex h-10 w-10 items-center justify-center rounded-xl border border-red-200 bg-red-50 text-red-500 transition-colors hover:bg-red-100"
                      title="Parar leitura em voz alta"
                    >
                      <X className="h-5 w-5" weight="bold" />
                    </button>
                  )}

                  {/* Send */}
                  <button
                    type="button"
                    onClick={() => sendMessage(input)}
                    disabled={!input.trim() || isStreaming}
                    className="flex h-10 w-10 items-center justify-center rounded-xl bg-[hsl(var(--primary))] text-white transition-all hover:opacity-90 disabled:opacity-50"
                  >
                    {isStreaming
                      ? <SpinnerGap className="h-5 w-5 animate-spin" weight="bold" />
                      : <PaperPlaneTilt className="h-5 w-5" weight="fill" />
                    }
                  </button>
                </div>
              )}

              {/* Quick prompts */}
              {messages.length === 0 && !voiceMode && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {quickPrompts.slice(0, 3).map((prompt) => (
                    <button
                      key={prompt}
                      onClick={() => sendMessage(prompt)}
                      className="rounded-full border border-border bg-card px-3 py-1.5 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                    >
                      {prompt.length > 40 ? `${prompt.slice(0, 40)}...` : prompt}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </main>

        <AnimatePresence>
          {historyOpen && (
            <>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setHistoryOpen(false)}
                className="fixed inset-0 z-40 bg-black/20"
              />
              <motion.aside
                initial={{ x: "100%" }}
                animate={{ x: 0 }}
                exit={{ x: "100%" }}
                transition={{ type: "spring", damping: 25, stiffness: 200 }}
                className="fixed right-0 top-0 z-50 h-full w-full max-w-sm border-l border-border bg-background shadow-xl"
              >
                <div className="flex h-full flex-col">
                  <div className="flex items-center justify-between border-b border-border px-4 py-3">
                    <h2 className="text-lg font-semibold">Histórico</h2>
                    <button
                      onClick={() => setHistoryOpen(false)}
                      className="rounded-full p-2 text-muted-foreground hover:bg-accent"
                    >
                      <X className="h-5 w-5" weight="bold" />
                    </button>
                  </div>

                  <div className="flex-1 overflow-y-auto p-4">
                    {loadingHistory ? (
                      <div className="flex items-center justify-center py-8">
                        <SpinnerGap className="h-6 w-6 animate-spin text-[hsl(var(--primary))]" weight="bold" />
                      </div>
                    ) : history.length === 0 ? (
                      <p className="text-center text-sm text-muted-foreground">Sem histórico</p>
                    ) : (
                      <div className="space-y-3">
                        {history.map((item) => (
                          <button
                            key={item.session_id}
                            onClick={() => {
                              loadSessionMessages(item.session_id);
                              setHistoryOpen(false);
                            }}
                            className={`w-full rounded-xl border p-3 text-left transition-colors ${
                              currentSessionId === item.session_id
                                ? "border-[hsl(var(--primary))] bg-[hsl(var(--primary-soft))]"
                                : "border-border bg-card hover:bg-accent"
                            }`}
                          >
                            <p className="line-clamp-2 text-sm font-medium">{item.preview || "Sem título"}</p>
                            <p className="mt-1 text-xs text-muted-foreground">
                              {new Date(item.created_at).toLocaleString("pt-PT", {
                                day: "2-digit",
                                month: "short",
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </p>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </motion.aside>
            </>
          )}
        </AnimatePresence>
      </div>
    </MobileLayout>
  );
};

export default AITriage;
