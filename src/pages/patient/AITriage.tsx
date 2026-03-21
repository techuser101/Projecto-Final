import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Mic, MicOff, Send, AlertTriangle, Calendar, FileText, Save, ArrowLeft } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import MobileLayout from "@/components/MobileLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface Message {
  id: number;
  role: "assistant" | "user";
  text: string;
}

interface TriageResult {
  symptoms: string;
  urgency_level: string;
  recommended_specialty: string;
  is_emergency: boolean;
  summary: string;
}

const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/ai-triage`;

const INITIAL_GREETING = "Olá! Sou o assistente de triagem médica do Global Diagnostic. Vou fazer algumas perguntas sobre seus sintomas. Pode me dizer o que está sentindo?";

const AITriage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [isRecording, setIsRecording] = useState(false);
  const [inputText, setInputText] = useState("");
  const [triageResult, setTriageResult] = useState<TriageResult | null>(null);
  const [showEmergency, setShowEmergency] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);

  const [messages, setMessages] = useState<Message[]>([]);

  // Load chat history from database
  useEffect(() => {
    if (!user) return;
    const loadHistory = async () => {
      const { data } = await supabase
        .from("ai_triage_messages" as any)
        .select("*")
        .eq("patient_id", user.id)
        .order("created_at", { ascending: true });

      if (data && data.length > 0) {
        setMessages(data.map((m: any, i: number) => ({
          id: i,
          role: m.role as "assistant" | "user",
          text: m.content,
        })));
      } else {
        // Show initial greeting and save it
        setMessages([{ id: 1, role: "assistant", text: INITIAL_GREETING }]);
        await supabase.from("ai_triage_messages" as any).insert({
          patient_id: user.id,
          role: "assistant",
          content: INITIAL_GREETING,
        });
      }
      setLoadingHistory(false);
    };
    loadHistory();
  }, [user]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Save a message to the database
  const persistMessage = async (role: string, content: string) => {
    if (!user) return;
    await supabase.from("ai_triage_messages" as any).insert({
      patient_id: user.id,
      role,
      content,
    });
  };

  // Web Speech API - voice input
  const toggleRecording = () => {
    if (!("webkitSpeechRecognition" in window) && !("SpeechRecognition" in window)) {
      toast.error("Reconhecimento de voz não suportado neste navegador. Use Chrome ou Edge.");
      return;
    }

    if (isRecording) {
      recognitionRef.current?.stop();
      setIsRecording(false);
      return;
    }

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.lang = "pt-BR";
    recognition.continuous = true;
    recognition.interimResults = true;

    let finalTranscript = "";

    recognition.onresult = (event: any) => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) {
          finalTranscript += event.results[i][0].transcript + " ";
        } else {
          interim += event.results[i][0].transcript;
        }
      }
      setInputText(finalTranscript + interim);
    };

    recognition.onerror = (event: any) => {
      console.error("Speech recognition error:", event.error);
      if (event.error === "not-allowed") {
        toast.error("Permissão de microfone negada. Habilite nas configurações do navegador.");
      } else {
        toast.error("Erro no reconhecimento de voz. Tente novamente.");
      }
      setIsRecording(false);
    };

    recognition.onend = () => {
      setIsRecording(false);
      // Auto-send if we have a transcript
      if (finalTranscript.trim()) {
        sendMessage(finalTranscript.trim());
        setInputText("");
      }
    };

    recognitionRef.current = recognition;
    recognition.start();
    setIsRecording(true);
    toast.info("🎤 Fale agora... Clique novamente para parar.");
  };

  const stopAndSendVoice = () => {
    if (isRecording && recognitionRef.current) {
      recognitionRef.current.stop();
    }
  };

  const sendMessage = async (text: string) => {
    if (!text.trim() || isStreaming) return;
    const userMsg: Message = { id: Date.now(), role: "user", text: text.trim() };
    const updatedMessages = [...messages, userMsg];
    setMessages(updatedMessages);
    setInputText("");
    setIsStreaming(true);

    // Persist user message
    await persistMessage("user", text.trim());

    try {
      const apiMessages = updatedMessages.map((m) => ({
        role: m.role === "assistant" ? "assistant" : "user",
        content: m.text,
      }));

      const { data: { session } } = await supabase.auth.getSession();
      const resp = await fetch(CHAT_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session?.access_token || import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
          apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
        },
        body: JSON.stringify({ messages: apiMessages }),
      });

      if (!resp.ok) {
        const err = await resp.json();
        toast.error(err.error || "Erro ao processar");
        setIsStreaming(false);
        return;
      }

      const reader = resp.body!.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let assistantText = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        let newlineIndex: number;
        while ((newlineIndex = buffer.indexOf("\n")) !== -1) {
          let line = buffer.slice(0, newlineIndex);
          buffer = buffer.slice(newlineIndex + 1);
          if (line.endsWith("\r")) line = line.slice(0, -1);
          if (line.startsWith(":") || line.trim() === "") continue;
          if (!line.startsWith("data: ")) continue;

          const jsonStr = line.slice(6).trim();
          if (jsonStr === "[DONE]") break;

          try {
            const parsed = JSON.parse(jsonStr);
            const content = parsed.choices?.[0]?.delta?.content;
            if (content) {
              assistantText += content;
              setMessages((prev) => {
                const last = prev[prev.length - 1];
                if (last?.role === "assistant" && last.id === -1) {
                  return prev.map((m, i) => (i === prev.length - 1 ? { ...m, text: assistantText } : m));
                }
                return [...prev, { id: -1, role: "assistant", text: assistantText }];
              });
            }
          } catch {
            buffer = line + "\n" + buffer;
            break;
          }
        }
      }

      // Fix temp id and persist assistant message
      setMessages((prev) => prev.map((m) => (m.id === -1 ? { ...m, id: Date.now() } : m)));
      if (assistantText) {
        await persistMessage("assistant", assistantText);
      }

      // Check for triage result
      const triageMatch = assistantText.match(/<TRIAGE_RESULT>([\s\S]*?)<\/TRIAGE_RESULT>/);
      if (triageMatch) {
        try {
          const result = JSON.parse(triageMatch[1]);
          setTriageResult(result);
          if (result.is_emergency) setShowEmergency(true);

          if (user) {
            await supabase.from("triage_sessions").insert({
              patient_id: user.id,
              symptoms: result.symptoms,
              ai_summary: result,
              urgency_level: result.urgency_level,
              recommended_specialty: result.recommended_specialty,
              is_emergency: result.is_emergency,
              status: "concluida",
            });
          }
        } catch (e) {
          console.error("Failed to parse triage result:", e);
        }
      }
    } catch (error) {
      console.error("Stream error:", error);
      toast.error("Erro de conexão. Tente novamente.");
    } finally {
      setIsStreaming(false);
    }
  };

  const urgencyColors: Record<string, string> = {
    baixo: "text-success",
    moderado: "text-warning",
    alto: "text-emergency",
    emergencia: "text-emergency font-bold",
  };

  return (
    <MobileLayout role="paciente" hideNav>
      {/* Header */}
      <div className="sticky top-0 z-30 bg-card/95 backdrop-blur-lg border-b border-border px-4 py-3 flex items-center gap-3">
        <motion.button whileTap={{ scale: 0.9 }} onClick={() => navigate("/paciente")} className="p-1.5">
          <ArrowLeft className="w-5 h-5 text-foreground" />
        </motion.button>
        <div className="flex-1">
          <h1 className="text-base font-bold text-foreground">Triagem com IA</h1>
          <p className="text-xs text-muted-foreground">Global Diagnostic • Assistente médico</p>
        </div>
        <div className={`w-2.5 h-2.5 rounded-full ${isRecording ? "bg-emergency animate-pulse" : isStreaming ? "bg-primary animate-pulse" : "bg-success"}`} />
      </div>

      {/* Emergency Alert */}
      <AnimatePresence>
        {showEmergency && (
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="mx-4 mt-3 bg-emergency/10 border-2 border-emergency rounded-2xl p-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-6 h-6 text-emergency flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-emergency text-sm">POSSÍVEL EMERGÊNCIA</p>
                <p className="text-xs text-foreground mt-1">Procure atendimento médico imediatamente. Ligue 113 (Emergência Angola) se necessário.</p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Messages */}
      <div className="flex-1 px-4 py-4 space-y-3">
        {loadingHistory ? (
          <div className="flex justify-center py-8">
            <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          messages.map((msg) => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div className={`max-w-[80%] rounded-2xl px-4 py-3 ${
                msg.role === "user"
                  ? "gradient-primary text-primary-foreground rounded-br-md"
                  : "bg-card border border-border text-foreground rounded-bl-md shadow-card"
              }`}>
                <p className="text-sm leading-relaxed whitespace-pre-wrap">
                  {msg.text.replace(/<TRIAGE_RESULT>[\s\S]*?<\/TRIAGE_RESULT>/, "").trim()}
                </p>
              </div>
            </motion.div>
          ))
        )}

        {isRecording && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex justify-start">
            <div className="bg-card border border-border rounded-2xl rounded-bl-md px-4 py-3 shadow-card">
              <div className="flex items-center gap-1.5">
                <span className="text-xs text-muted-foreground">Ouvindo</span>
                {[0, 1, 2, 3, 4].map((i) => (
                  <div key={i} className="w-1 bg-primary rounded-full animate-waveform" style={{ animationDelay: `${i * 0.15}s`, height: "12px" }} />
                ))}
              </div>
            </div>
          </motion.div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Triage Result */}
      <AnimatePresence>
        {triageResult && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20 }} className="mx-4 mb-3 bg-card border border-border rounded-2xl p-5 shadow-elevated">
            <h3 className="font-bold text-foreground mb-3">Resultado da Triagem</h3>
            <div className="space-y-2.5">
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Sintomas</span>
                <span className="text-sm font-medium text-foreground">{triageResult.symptoms}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Nível de urgência</span>
                <span className={`text-sm font-semibold ${urgencyColors[triageResult.urgency_level] || "text-foreground"}`}>
                  {triageResult.urgency_level.charAt(0).toUpperCase() + triageResult.urgency_level.slice(1)}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Especialidade</span>
                <span className="text-sm font-medium text-foreground">{triageResult.recommended_specialty}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Resumo</span>
                <span className="text-sm font-medium text-primary text-right max-w-[60%]">{triageResult.summary}</span>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2 mt-4">
              <Button size="sm" onClick={() => navigate("/paciente/consultas")} className="rounded-xl gradient-primary text-primary-foreground text-xs h-9">
                <Calendar className="w-3.5 h-3.5 mr-1" /> Agendar
              </Button>
              <Button size="sm" variant="outline" className="rounded-xl text-xs h-9">
                <FileText className="w-3.5 h-3.5 mr-1" /> Enviar
              </Button>
              <Button size="sm" variant="outline" className="rounded-xl text-xs h-9">
                <Save className="w-3.5 h-3.5 mr-1" /> Salvar
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Input Area */}
      <div className="sticky bottom-0 bg-card/95 backdrop-blur-lg border-t border-border px-4 py-3">
        <div className="flex items-center gap-2">
          <motion.button
            whileTap={{ scale: 0.9 }}
            onClick={isRecording ? stopAndSendVoice : toggleRecording}
            className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 transition-all relative ${
              isRecording ? "gradient-primary shadow-button" : "bg-secondary text-primary"
            }`}
          >
            {isRecording && <div className="absolute inset-0 rounded-xl gradient-primary animate-pulse-ring" />}
            {isRecording ? <MicOff className="w-5 h-5 text-primary-foreground relative z-10" /> : <Mic className="w-5 h-5 relative z-10" />}
          </motion.button>
          <div className="flex-1 relative">
            <Input
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={isRecording ? "Falando..." : "Digite sua mensagem..."}
              className="h-12 rounded-xl bg-secondary border-0 pr-12"
              onKeyDown={(e) => e.key === "Enter" && sendMessage(inputText)}
              disabled={isStreaming}
            />
            <motion.button
              whileTap={{ scale: 0.85 }}
              onClick={() => sendMessage(inputText)}
              disabled={isStreaming || !inputText.trim()}
              className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 gradient-primary rounded-lg flex items-center justify-center disabled:opacity-50"
            >
              <Send className="w-4 h-4 text-primary-foreground" />
            </motion.button>
          </div>
        </div>
      </div>
    </MobileLayout>
  );
};

export default AITriage;
