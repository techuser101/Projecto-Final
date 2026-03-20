import { useState, useEffect, useRef } from "react";
import { ArrowLeft, Send, Video } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import MobileLayout from "@/components/MobileLayout";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useRealtimeMessages } from "@/hooks/useRealtimeMessages";
import { toast } from "sonner";
import doctorMale from "@/assets/doctor-male.jpg";
import doctorFemale from "@/assets/doctor-female.jpg";

interface Contact {
  id: string;
  name: string;
  email: string;
  avatar_url: string | null;
  role: string;
  lastMessage?: string;
  lastTime?: string;
  unread?: number;
}

const Messages = () => {
  const navigate = useNavigate();
  const { user, role: userRole } = useAuth();
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);
  const [newMessage, setNewMessage] = useState("");
  const [loadingContacts, setLoadingContacts] = useState(true);
  const [creatingCall, setCreatingCall] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { messages, loading: messagesLoading, sendMessage } = useRealtimeMessages(selectedContact?.id);

  useEffect(() => {
    if (!user) return;
    const loadContacts = async () => {
      const { data: sentTo } = await supabase.from("messages").select("receiver_id").eq("sender_id", user.id);
      const { data: receivedFrom } = await supabase.from("messages").select("sender_id").eq("receiver_id", user.id);

      const contactIds = new Set<string>();
      sentTo?.forEach(m => contactIds.add(m.receiver_id));
      receivedFrom?.forEach(m => contactIds.add(m.sender_id));

      const targetRole = userRole === "paciente" ? "medico" : "paciente";
      const { data: roleUsers } = await supabase.from("user_roles").select("user_id").eq("role", targetRole);
      roleUsers?.forEach(r => contactIds.add(r.user_id));

      if (contactIds.size === 0) { setLoadingContacts(false); return; }

      const { data: profiles } = await supabase
        .from("profiles")
        .select("id, name, email, avatar_url")
        .in("id", Array.from(contactIds));

      if (profiles) {
        const contactList: Contact[] = [];
        for (const p of profiles) {
          if (p.id === user.id) continue;
          const { data: lastMsg } = await supabase
            .from("messages")
            .select("content, created_at")
            .or(`and(sender_id.eq.${user.id},receiver_id.eq.${p.id}),and(sender_id.eq.${p.id},receiver_id.eq.${user.id})`)
            .order("created_at", { ascending: false })
            .limit(1);

          const { count } = await supabase
            .from("messages")
            .select("*", { count: "exact", head: true })
            .eq("sender_id", p.id)
            .eq("receiver_id", user.id)
            .eq("is_read", false);

          contactList.push({
            id: p.id,
            name: p.name || p.email || "Usuário",
            email: p.email || "",
            avatar_url: p.avatar_url,
            role: targetRole,
            lastMessage: lastMsg?.[0]?.content || "Iniciar conversa",
            lastTime: lastMsg?.[0]?.created_at
              ? new Date(lastMsg[0].created_at).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })
              : "",
            unread: count || 0,
          });
        }
        setContacts(contactList);
      }
      setLoadingContacts(false);
    };
    loadContacts();
  }, [user, userRole]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async () => {
    if (!newMessage.trim()) return;
    await sendMessage(newMessage);
    setNewMessage("");
  };

  const startVideoCall = async () => {
    if (!user || !selectedContact) return;
    setCreatingCall(true);

    const patient_id = userRole === "paciente" ? user.id : selectedContact.id;
    const doctor_id = userRole === "medico" ? user.id : selectedContact.id;

    try {
      const { data, error } = await supabase.functions.invoke("create-video-room", {
        body: { patient_id, doctor_id },
      });

      if (error) throw error;
      if (data?.room_url) {
        navigate(`/videochamada?room=${encodeURIComponent(data.room_url)}`);
      } else {
        toast.error("Não foi possível criar a sala de vídeo");
      }
    } catch (err: any) {
      console.error("Video call error:", err);
      toast.error("Erro ao criar videochamada. Tente novamente.");
    } finally {
      setCreatingCall(false);
    }
  };

  const getAvatar = (contact: Contact) => {
    if (contact.avatar_url) return contact.avatar_url;
    return contact.role === "medico" ? doctorMale : doctorFemale;
  };

  if (selectedContact) {
    return (
      <MobileLayout role={userRole as any} hideNav>
        <div className="sticky top-0 z-30 bg-card/95 backdrop-blur-lg border-b border-border px-4 py-3">
          <div className="flex items-center gap-3">
            <button onClick={() => setSelectedContact(null)} className="p-1">
              <ArrowLeft className="w-5 h-5 text-foreground" />
            </button>
            <div className="w-10 h-10 rounded-full overflow-hidden">
              <img src={getAvatar(selectedContact)} alt={selectedContact.name} className="w-full h-full object-cover" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-bold text-foreground">{selectedContact.name}</p>
              <p className="text-xs text-success">Online</p>
            </div>
            <button
              className="p-2 disabled:opacity-50"
              onClick={startVideoCall}
              disabled={creatingCall}
            >
              {creatingCall ? (
                <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
              ) : (
                <Video className="w-4 h-4 text-muted-foreground" />
              )}
            </button>
          </div>
        </div>

        <div className="flex-1 px-4 py-4 space-y-3">
          {messagesLoading ? (
            <div className="flex justify-center py-8">
              <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
          ) : messages.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-sm text-muted-foreground">Nenhuma mensagem ainda. Diga olá!</p>
            </div>
          ) : (
            messages.map((msg, i) => (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(i * 0.02, 0.5) }}
                className={`flex ${msg.sender_id === user?.id ? "justify-end" : "justify-start"}`}
              >
                <div className={`max-w-[80%] rounded-2xl px-4 py-2.5 ${
                  msg.sender_id === user?.id
                    ? "gradient-primary text-primary-foreground rounded-br-md"
                    : "bg-card border border-border text-foreground rounded-bl-md shadow-card"
                }`}>
                  <p className="text-sm">{msg.content}</p>
                  <p className={`text-[10px] mt-1 ${msg.sender_id === user?.id ? "text-primary-foreground/60" : "text-muted-foreground"}`}>
                    {new Date(msg.created_at).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
                  </p>
                </div>
              </motion.div>
            ))
          )}
          <div ref={messagesEndRef} />
        </div>

        <div className="sticky bottom-0 bg-card/95 backdrop-blur-lg border-t border-border px-4 py-3">
          <div className="flex items-center gap-2">
            <Input
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              placeholder="Digite uma mensagem..."
              className="h-11 rounded-xl bg-secondary border-0 flex-1"
              onKeyDown={(e) => e.key === "Enter" && handleSend()}
            />
            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={handleSend}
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
    <MobileLayout role={userRole as any} title="Mensagens">
      <div className="px-4 pt-4">
        {loadingContacts ? (
          <div className="flex justify-center py-12">
            <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        ) : contacts.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground text-sm">Nenhum contato disponível ainda.</p>
            <p className="text-muted-foreground text-xs mt-1">Médicos e pacientes aparecerão aqui automaticamente.</p>
          </div>
        ) : (
          <div className="space-y-1">
            {contacts.map((c, i) => (
              <motion.button
                key={c.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.05 }}
                onClick={() => setSelectedContact(c)}
                className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-secondary transition-colors"
              >
                <div className="w-12 h-12 rounded-full overflow-hidden flex-shrink-0">
                  <img src={getAvatar(c)} alt={c.name} className="w-full h-full object-cover" />
                </div>
                <div className="flex-1 text-left min-w-0">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-bold text-foreground">{c.name}</p>
                    <span className="text-[10px] text-muted-foreground">{c.lastTime}</span>
                  </div>
                  <p className="text-xs text-muted-foreground truncate">{c.lastMessage}</p>
                </div>
                {(c.unread || 0) > 0 && (
                  <div className="w-5 h-5 gradient-primary rounded-full flex items-center justify-center flex-shrink-0">
                    <span className="text-[10px] font-bold text-primary-foreground">{c.unread}</span>
                  </div>
                )}
              </motion.button>
            ))}
          </div>
        )}
      </div>
    </MobileLayout>
  );
};

export default Messages;
