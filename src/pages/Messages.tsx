import { useState } from "react";
import { ArrowLeft, Send, Phone, Video } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import MobileLayout from "@/components/MobileLayout";
import { Input } from "@/components/ui/input";
import doctorMale from "@/assets/doctor-male.jpg";
import doctorFemale from "@/assets/doctor-female.jpg";

interface Conversation {
  id: number;
  name: string;
  role: string;
  lastMessage: string;
  time: string;
  unread: number;
  avatar: string;
  img?: string;
}

interface ChatMessage {
  id: number;
  sender: "me" | "other";
  text: string;
  time: string;
}

const conversations: Conversation[] = [
  { id: 1, name: "Dr. Carlos Mendes", role: "Clínica Geral", lastMessage: "Os resultados do exame ficaram bons.", time: "10:30", unread: 2, avatar: "CM", img: "male" },
  { id: 2, name: "Dra. Ana Souza", role: "Otorrino", lastMessage: "Pode agendar o retorno para a próxima semana.", time: "09:15", unread: 0, avatar: "AS", img: "female" },
  { id: 3, name: "Dr. Rafael Lima", role: "Cardiologia", lastMessage: "Continue com a medicação.", time: "Ontem", unread: 1, avatar: "RL", img: "male" },
];

const chatMessages: ChatMessage[] = [
  { id: 1, sender: "other", text: "Olá Maria, sou o Dr. Carlos Mendes. Vou ajudá-la com suas queixas de saúde.", time: "10:00" },
  { id: 2, sender: "other", text: "É muito importante que eu possa identificar os sintomas corretamente para indicar o melhor tratamento.", time: "10:02" },
  { id: 3, sender: "me", text: "Bom dia, doutor! Estou com tosse há 3 dias e uma febre leve.", time: "10:05" },
  { id: 4, sender: "other", text: "Entendi. Os resultados do exame ficaram bons. Vou receitar um medicamento para a tosse.", time: "10:30" },
];

const Messages = () => {
  const navigate = useNavigate();
  const [selectedChat, setSelectedChat] = useState<number | null>(null);
  const [newMessage, setNewMessage] = useState("");

  const activeConversation = conversations.find((c) => c.id === selectedChat);

  const getAvatarImg = (type?: string) => (type === "female" ? doctorFemale : doctorMale);

  if (selectedChat && activeConversation) {
    return (
      <MobileLayout role="paciente" hideNav>
        {/* Chat Header */}
        <div className="sticky top-0 z-30 bg-card/95 backdrop-blur-lg border-b border-border px-4 py-3">
          <div className="flex items-center gap-3">
            <button onClick={() => setSelectedChat(null)} className="p-1">
              <ArrowLeft className="w-5 h-5 text-foreground" />
            </button>
            <div className="w-10 h-10 rounded-full overflow-hidden">
              <img src={getAvatarImg(activeConversation.img)} alt={activeConversation.name} className="w-full h-full object-cover" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-bold text-foreground">{activeConversation.name}</p>
              <p className="text-xs text-success">Online</p>
            </div>
            <button className="p-2"><Phone className="w-4 h-4 text-muted-foreground" /></button>
            <button className="p-2"><Video className="w-4 h-4 text-muted-foreground" /></button>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 px-4 py-4 space-y-3">
          {chatMessages.map((msg, i) => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className={`flex ${msg.sender === "me" ? "justify-end" : "justify-start"}`}
            >
              <div className={`max-w-[80%] rounded-2xl px-4 py-2.5 ${
                msg.sender === "me"
                  ? "gradient-primary text-primary-foreground rounded-br-md"
                  : "bg-card border border-border text-foreground rounded-bl-md shadow-card"
              }`}>
                <p className="text-sm">{msg.text}</p>
                <p className={`text-[10px] mt-1 ${msg.sender === "me" ? "text-primary-foreground/60" : "text-muted-foreground"}`}>
                  {msg.time}
                </p>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Input */}
        <div className="sticky bottom-0 bg-card/95 backdrop-blur-lg border-t border-border px-4 py-3">
          <div className="flex items-center gap-2">
            <Input
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              placeholder="Digite uma mensagem..."
              className="h-11 rounded-xl bg-secondary border-0 flex-1"
            />
            <motion.button
              whileTap={{ scale: 0.9 }}
              className="w-11 h-11 gradient-primary rounded-xl flex items-center justify-center shadow-button"
            >
              <Send className="w-4 h-4 text-primary-foreground" />
            </motion.button>
          </div>
        </div>
      </MobileLayout>
    );
  }

  return (
    <MobileLayout role="paciente" title="Mensagens">
      <div className="px-4 pt-4">
        <Input placeholder="Buscar médico..." className="h-11 rounded-xl bg-secondary border-0 mb-4" />

        {/* Active Now */}
        <div className="mb-5">
          <h3 className="text-xs font-semibold text-muted-foreground mb-3">ONLINE AGORA</h3>
          <div className="flex gap-4">
            {conversations.slice(0, 3).map((c) => (
              <motion.button
                key={c.id}
                whileTap={{ scale: 0.95 }}
                onClick={() => setSelectedChat(c.id)}
                className="flex flex-col items-center gap-1"
              >
                <div className="relative">
                  <div className="w-12 h-12 rounded-full overflow-hidden">
                    <img src={getAvatarImg(c.img)} alt={c.name} className="w-full h-full object-cover" />
                  </div>
                  <div className="absolute bottom-0 right-0 w-3 h-3 bg-success rounded-full border-2 border-card" />
                </div>
                <span className="text-[10px] text-muted-foreground">{c.name.split(" ")[0]}</span>
              </motion.button>
            ))}
          </div>
        </div>

        {/* Conversations */}
        <div className="space-y-1">
          {conversations.map((c, i) => (
            <motion.button
              key={c.id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.05 }}
              onClick={() => setSelectedChat(c.id)}
              className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-secondary transition-colors"
            >
              <div className="w-12 h-12 rounded-full overflow-hidden flex-shrink-0">
                <img src={getAvatarImg(c.img)} alt={c.name} className="w-full h-full object-cover" />
              </div>
              <div className="flex-1 text-left min-w-0">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-bold text-foreground">{c.name}</p>
                  <span className="text-[10px] text-muted-foreground">{c.time}</span>
                </div>
                <p className="text-xs text-muted-foreground truncate">{c.lastMessage}</p>
              </div>
              {c.unread > 0 && (
                <div className="w-5 h-5 gradient-primary rounded-full flex items-center justify-center flex-shrink-0">
                  <span className="text-[10px] font-bold text-primary-foreground">{c.unread}</span>
                </div>
              )}
            </motion.button>
          ))}
        </div>
      </div>
    </MobileLayout>
  );
};

export default Messages;
