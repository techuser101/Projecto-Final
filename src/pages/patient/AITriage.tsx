import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Mic, MicOff, Send, AlertTriangle, Calendar, FileText, Save, ArrowLeft } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import MobileLayout from "@/components/MobileLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface Message {
  id: number;
  role: "ai" | "user";
  text: string;
}

const AITriage = () => {
  const navigate = useNavigate();
  const [isRecording, setIsRecording] = useState(false);
  const [inputText, setInputText] = useState("");
  const [showResult, setShowResult] = useState(false);
  const [showEmergency, setShowEmergency] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const [messages, setMessages] = useState<Message[]>([
    {
      id: 1,
      role: "ai",
      text: "Olá! Sou o assistente de triagem médica do Global Diagnostic. Vou fazer algumas perguntas sobre seus sintomas. Pode me dizer o que está sentindo?",
    },
  ]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = (text: string) => {
    if (!text.trim()) return;
    const userMsg: Message = { id: Date.now(), role: "user", text };
    setMessages((prev) => [...prev, userMsg]);
    setInputText("");

    setTimeout(() => {
      let aiText = "";
      if (messages.length === 1) {
        aiText = "Entendi. Há quanto tempo está com esses sintomas? E tem tido febre?";
      } else if (messages.length === 3) {
        aiText = "Os sintomas estão piorando ou melhorando? Está tomando algum medicamento?";
      } else if (messages.length === 5) {
        if (text.toLowerCase().includes("dor no peito") || text.toLowerCase().includes("falta de ar")) {
          setShowEmergency(true);
          aiText = "⚠️ Seus sintomas podem indicar uma situação que requer atenção médica urgente. Recomendo procurar atendimento imediato.";
        } else {
          setShowResult(true);
          aiText = "Obrigado pelas informações. Preparei um resumo da sua avaliação de saúde.";
        }
      } else {
        aiText = "Pode me dar mais detalhes sobre a intensidade dos sintomas?";
      }
      setMessages((prev) => [...prev, { id: Date.now(), role: "ai", text: aiText }]);
    }, 1200);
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
        <div className={`w-2.5 h-2.5 rounded-full ${isRecording ? "bg-emergency animate-pulse" : "bg-success"}`} />
      </div>

      {/* Emergency Alert */}
      <AnimatePresence>
        {showEmergency && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="mx-4 mt-3 bg-emergency/10 border-2 border-emergency rounded-2xl p-4"
          >
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-6 h-6 text-emergency flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-emergency text-sm">POSSÍVEL EMERGÊNCIA</p>
                <p className="text-xs text-foreground mt-1">
                  Procure atendimento médico imediatamente. Ligue 113 (Emergência Angola) se necessário.
                </p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Messages */}
      <div className="flex-1 px-4 py-4 space-y-3">
        {messages.map((msg, i) => (
          <motion.div
            key={msg.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i === messages.length - 1 ? 0 : 0 }}
            className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
          >
            <div
              className={`max-w-[80%] rounded-2xl px-4 py-3 ${
                msg.role === "user"
                  ? "gradient-primary text-primary-foreground rounded-br-md"
                  : "bg-card border border-border text-foreground rounded-bl-md shadow-card"
              }`}
            >
              <p className="text-sm leading-relaxed">{msg.text}</p>
            </div>
          </motion.div>
        ))}

        {/* Live transcription indicator */}
        <AnimatePresence>
          {isRecording && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex justify-start"
            >
              <div className="bg-card border border-border rounded-2xl rounded-bl-md px-4 py-3 shadow-card">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs text-muted-foreground">Ouvindo</span>
                  {[0, 1, 2, 3, 4].map((i) => (
                    <div
                      key={i}
                      className="w-1 bg-primary rounded-full animate-waveform"
                      style={{ animationDelay: `${i * 0.15}s`, height: "12px" }}
                    />
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div ref={messagesEndRef} />
      </div>

      {/* Triage Result */}
      <AnimatePresence>
        {showResult && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="mx-4 mb-3 bg-card border border-border rounded-2xl p-5 shadow-elevated"
          >
            <h3 className="font-bold text-foreground mb-3">Resultado da Triagem</h3>
            <div className="space-y-2.5">
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Sintomas relatados</span>
                <span className="text-sm font-medium text-foreground">Tosse, febre leve</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Nível de urgência</span>
                <span className="text-sm font-semibold text-warning">Moderado</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Especialidade</span>
                <span className="text-sm font-medium text-foreground">Clínica Geral</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Sugestão</span>
                <span className="text-sm font-medium text-primary">Consulta em 48h</span>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2 mt-4">
              <Button size="sm" className="rounded-xl gradient-primary text-primary-foreground text-xs h-9">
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
            onClick={() => setIsRecording(!isRecording)}
            className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 transition-all relative ${
              isRecording
                ? "gradient-primary shadow-button"
                : "bg-secondary text-primary"
            }`}
          >
            {isRecording && (
              <div className="absolute inset-0 rounded-xl gradient-primary animate-pulse-ring" />
            )}
            {isRecording ? (
              <MicOff className="w-5 h-5 text-primary-foreground relative z-10" />
            ) : (
              <Mic className="w-5 h-5 relative z-10" />
            )}
          </motion.button>
          <div className="flex-1 relative">
            <Input
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Digite sua mensagem..."
              className="h-12 rounded-xl bg-secondary border-0 pr-12"
              onKeyDown={(e) => e.key === "Enter" && sendMessage(inputText)}
            />
            <motion.button
              whileTap={{ scale: 0.85 }}
              onClick={() => sendMessage(inputText)}
              className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 gradient-primary rounded-lg flex items-center justify-center"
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
