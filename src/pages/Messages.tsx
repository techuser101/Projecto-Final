import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ChatsCircle,
  PaperPlaneTilt,
  Trash,
  VideoCamera,
} from "@phosphor-icons/react";
import { AnimatePresence, motion } from "framer-motion";
import { toast } from "sonner";

import EmptyState from "@/components/EmptyState";
import MobileLayout from "@/components/MobileLayout";
import OperationalPanel from "@/components/OperationalPanel";
import PageHeader from "@/components/PageHeader";
import VideoCallCard from "@/components/VideoCallCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { clinicIdentity } from "@/content/clinic";
import { useAuth } from "@/contexts/AuthContext";
import { useRealtimeMessages } from "@/hooks/useRealtimeMessages";
import { useLuxuryMotion } from "@/hooks/useLuxuryMotion";
import { supabase } from "@/integrations/supabase/client";
import { DEFAULT_VIDEO_CALL_ROOM } from "@/lib/videoCallRoom";

interface Contact {
  id: string;
  name: string;
  email: string;
  avatar_url: string | null;
  role: string;
  lastMessage?: string;
  lastTime?: string;
  lastAt?: string;
  unread?: number;
}

const isVideoCallInvite = (message: any) => {
  if (!message?.content) {
    return false;
  }

  const content = String(message.content);
  if (!content.includes("video_call_invite")) {
    return false;
  }

  try {
    const parsed = JSON.parse(content);
    return parsed?.type === "video_call_invite";
  } catch {
    return true;
  }
};

const parseCallInvite = (message: any) => {
  try {
    return JSON.parse(message.content);
  } catch {
    return null;
  }
};

const Messages = () => {
  const navigate = useNavigate();
  const { user, role: userRole } = useAuth();
  const listRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const [contacts, setContacts] = useState<Contact[]>([]);
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);
  const [newMessage, setNewMessage] = useState("");
  const [loadingContacts, setLoadingContacts] = useState(true);
  const [sendingCall, setSendingCall] = useState(false);
  const [hoveredMessage, setHoveredMessage] = useState<string | null>(null);

  useLuxuryMotion(listRef, [selectedContact?.id, contacts.length]);

  const {
    messages,
    loading: messagesLoading,
    sendMessage,
    setMessages,
  } = useRealtimeMessages(selectedContact?.id);

  useEffect(() => {
    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission();
    }
  }, []);

  const playPingSound = useCallback(() => {
    try {
      if (!audioCtxRef.current) {
        audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      }

      const ctx = audioCtxRef.current;
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();

      oscillator.connect(gain);
      gain.connect(ctx.destination);

      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(880, ctx.currentTime);
      oscillator.frequency.exponentialRampToValueAtTime(660, ctx.currentTime + 0.15);
      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.4);

      oscillator.start(ctx.currentTime);
      oscillator.stop(ctx.currentTime + 0.4);
    } catch (error) {
      console.warn("Messages: failed to play notification sound", error);
    }
  }, []);

  useEffect(() => {
    if (!user) {
      return;
    }

    const loadContacts = async () => {
      const { data: sentTo } = await supabase.from("messages").select("receiver_id").eq("sender_id", user.id);
      const { data: receivedFrom } = await supabase
        .from("messages")
        .select("sender_id")
        .eq("receiver_id", user.id);

      const contactIds = new Set<string>();
      sentTo?.forEach((item) => contactIds.add(item.receiver_id));
      receivedFrom?.forEach((item) => contactIds.add(item.sender_id));

      const targetRole = userRole === "paciente" ? "medico" : "paciente";
      const { data: roleUsers } = await supabase
        .from("user_roles")
        .select("user_id")
        .eq("role", targetRole);
      roleUsers?.forEach((item) => contactIds.add(item.user_id));

      if (contactIds.size === 0) {
        setLoadingContacts(false);
        return;
      }

      const { data: profiles } = await supabase
        .from("profiles")
        .select("id, name, email, avatar_url")
        .in("id", Array.from(contactIds));

      if (profiles) {
        const loadedContacts: Contact[] = [];

        for (const profile of profiles) {
          if (profile.id === user.id) {
            continue;
          }

          const { data: lastMessage } = await supabase
            .from("messages")
            .select("content, created_at")
            .or(
              `and(sender_id.eq.${user.id},receiver_id.eq.${profile.id}),and(sender_id.eq.${profile.id},receiver_id.eq.${user.id})`,
            )
            .order("created_at", { ascending: false })
            .limit(1);

          const { count } = await supabase
            .from("messages")
            .select("*", { count: "exact", head: true })
            .eq("sender_id", profile.id)
            .eq("receiver_id", user.id)
            .eq("is_read", false);

          loadedContacts.push({
            id: profile.id,
            name: profile.name || profile.email || "Utilizador",
            email: profile.email || "",
            avatar_url: profile.avatar_url,
            role: targetRole,
            lastMessage: lastMessage?.[0]?.content || "Iniciar conversa",
            lastTime: lastMessage?.[0]?.created_at
              ? new Date(lastMessage[0].created_at).toLocaleTimeString("pt-PT", {
                  hour: "2-digit",
                  minute: "2-digit",
                })
              : "",
            lastAt: lastMessage?.[0]?.created_at || "",
            unread: count || 0,
          });
        }

        loadedContacts.sort((first, second) => {
          if ((second.unread || 0) !== (first.unread || 0)) {
            return (second.unread || 0) - (first.unread || 0);
          }
          return (second.lastAt || "").localeCompare(first.lastAt || "");
        });

        setContacts(loadedContacts);
      }

      setLoadingContacts(false);
    };

    loadContacts();
  }, [user, userRole]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const seenInviteIdsRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    if (userRole !== "paciente" || !selectedContact) {
      return;
    }

    for (const message of messages) {
      if (isVideoCallInvite(message) && !seenInviteIdsRef.current.has(message.id) && message.sender_id !== user?.id) {
        seenInviteIdsRef.current.add(message.id);
        playPingSound();

        if ("Notification" in window && Notification.permission === "granted") {
          const invite = parseCallInvite(message);
          new Notification("Chamada de vídeo", {
            body: `${invite?.doctorName || "O seu médico"} está a aguardar para a consulta`,
            icon: "/favicon.ico",
          });
        }
      }
    }
  }, [messages, playPingSound, selectedContact, user, userRole]);

  const handleSend = async () => {
    if (!newMessage.trim()) {
      return;
    }

    await sendMessage(newMessage);
    setNewMessage("");
  };

  const startChatTriggeredCall = async () => {
    if (!user || !selectedContact || sendingCall) {
      return;
    }

    setSendingCall(true);

    try {
      const { data: created, error } = await supabase
        .from("messages")
        .insert({
          sender_id: user.id,
          receiver_id: selectedContact.id,
          content: JSON.stringify({
            type: "video_call_invite",
            doctorName: user.user_metadata?.name || user.email?.split("@")[0] || "Médico",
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
      console.error("Messages: failed to start video call", error);
      toast.error("Não foi possível enviar o convite.");
      setSendingCall(false);
    }
  };

  const acceptInvite = async (messageId: string, doctorName: string, roomName: string) => {
    const updatedContent = JSON.stringify({
      type: "video_call_invite",
      doctorName,
      roomName,
      status: "accepted",
      timestamp: Date.now(),
    });

    const { error } = await supabase.from("messages").update({ content: updatedContent }).eq("id", messageId);
    if (error) {
      toast.error("Não foi possível entrar na consulta.");
    }
  };

  const deleteMessage = async (messageId: string) => {
    setMessages((current) => current.filter((message) => message.id !== messageId));
    const { error } = await supabase.from("messages").delete().eq("id", messageId);
    if (error) {
      toast.error("Não foi possível apagar a mensagem.");
    }
  };

  const formatLastMessage = (content?: string) => {
    if (!content) {
      return "";
    }

    const value = String(content);
    if (value.startsWith("{") && value.includes("video_call_invite")) {
      return "Convite de teleconsulta";
    }

    return value;
  };

  const getInitials = (contact: Contact) =>
    (contact.name || "?")
      .split(" ")
      .map((part) => part[0])
      .join("")
      .substring(0, 2)
      .toUpperCase();

  const selectContact = (contact: Contact) => {
    setSelectedContact(contact);
    setContacts((current) =>
      current.map((item) => (item.id === contact.id ? { ...item, unread: 0 } : item)),
    );
  };

  const renderContacts = (compact = false) => {
    if (loadingContacts) {
      return (
        <div className="flex items-center justify-center py-16">
          <ChatsCircle className="h-8 w-8 animate-spin text-[hsl(var(--primary))]" weight="bold" />
        </div>
      );
    }

    if (contacts.length === 0) {
      return (
        <EmptyState
          icon={ChatsCircle}
          title="Nenhum contacto disponível"
          description="Os médicos ou pacientes ligados ao seu perfil surgirão aqui assim que o canal estiver pronto."
        />
      );
    }

    return (
      <div className="grid gap-3">
        {contacts.map((contact) => {
          const isActive = selectedContact?.id === contact.id;

          return (
            <button
              key={contact.id}
              type="button"
              onClick={() => selectContact(contact)}
              className={`rounded-[1.65rem] border px-4 py-4 text-left transition-all duration-500 ease-luxe ${
                isActive
                  ? "border-[hsl(var(--primary)/0.24)] bg-white shadow-card"
                  : "border-[hsl(var(--border))] bg-[hsl(var(--panel))] hover:border-[hsl(var(--primary)/0.16)] hover:bg-white"
              }`}
              data-hover-card
            >
              <div className="flex items-start gap-3">
                <div className="flex h-12 w-12 flex-none items-center justify-center overflow-hidden rounded-[1rem] bg-white text-[hsl(var(--primary-strong))]">
                  {contact.avatar_url ? (
                    <img src={contact.avatar_url} alt={contact.name} className="h-full w-full object-cover" />
                  ) : (
                    <span className="text-sm font-semibold">{getInitials(contact)}</span>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-3">
                    <p className="truncate text-sm font-semibold tracking-[-0.02em] text-foreground">
                      {contact.name}
                    </p>
                    {contact.lastTime ? (
                      <span className="text-[0.68rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                        {contact.lastTime}
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-2 line-clamp-2 text-sm leading-6 text-muted-foreground">
                    {formatLastMessage(contact.lastMessage)}
                  </p>
                </div>
              </div>

              {(contact.unread || 0) > 0 ? (
                <div className="mt-4 flex items-center justify-between gap-3">
                  <span className="panel-kicker text-[hsl(var(--primary-strong))]">não lidas</span>
                  <span className="inline-flex min-h-[1.45rem] min-w-[1.45rem] items-center justify-center rounded-full bg-[hsl(var(--primary))] px-1.5 text-[0.68rem] font-semibold text-white">
                    {contact.unread}
                  </span>
                </div>
              ) : compact ? null : (
                <p className="mt-4 text-xs uppercase tracking-[0.16em] text-muted-foreground">canal clínico pronto</p>
              )}
            </button>
          );
        })}
      </div>
    );
  };

  const renderConversation = () => {
    const isDoctor = userRole === "medico";
    const currentUserId = user?.id;

    if (!selectedContact) {
      return (
        <div className="flex flex-1 items-center justify-center px-5 py-12">
          <div className="max-w-[28rem] text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-[1.2rem] bg-[hsl(var(--primary-soft))] text-[hsl(var(--primary-strong))]">
              <ChatsCircle className="h-7 w-7" weight="duotone" />
            </div>
            <h2 className="mt-5 text-2xl font-semibold tracking-[-0.05em] text-foreground">
              Escolha uma conversa para continuar
            </h2>
            <p className="mt-3 text-sm leading-7 text-muted-foreground">
              No desktop, a lista mantém-se disponível à esquerda para alternar rapidamente entre contactos sem perder o contexto da conversa actual.
            </p>
          </div>
        </div>
      );
    }

    return (
      <div className="surface-shell flex min-h-[calc(100dvh-9rem)] flex-col">
        <div className="surface-core flex h-full min-h-[calc(100dvh-9rem)] flex-col">
          <div className="hidden items-center justify-between gap-4 border-b border-[hsl(var(--border))] px-6 py-5 lg:flex">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-[1rem] bg-[hsl(var(--primary-soft))] text-[hsl(var(--primary-strong))]">
                {selectedContact.avatar_url ? (
                  <img src={selectedContact.avatar_url} alt={selectedContact.name} className="h-full w-full object-cover" />
                ) : (
                  <span className="text-sm font-semibold">{getInitials(selectedContact)}</span>
                )}
              </div>
              <div className="min-w-0">
                <p className="text-base font-semibold tracking-[-0.03em] text-foreground">
                  {selectedContact.name}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">Canal clínico activo</p>
              </div>
            </div>

            {isDoctor ? (
              <Button type="button" onClick={startChatTriggeredCall} disabled={sendingCall}>
                {sendingCall ? "A preparar..." : "Iniciar teleconsulta"}
              </Button>
            ) : null}
          </div>

          <div className="flex-1 overflow-y-auto px-5 py-5 md:px-6">
            {messagesLoading ? (
              <div className="flex items-center justify-center py-16">
                <ChatsCircle className="h-8 w-8 animate-spin text-[hsl(var(--primary))]" weight="bold" />
              </div>
            ) : messages.length === 0 ? (
              <EmptyState
                icon={ChatsCircle}
                title="Ainda sem mensagens"
                description={`Inicie a conversa para trocar orientações clínicas com a equipa da ${clinicIdentity.shortName} ou enviar um convite de teleconsulta.`}
              />
            ) : (
              <AnimatePresence initial={false}>
                {messages.map((message, index) => {
                  const isOwn = message.sender_id === currentUserId;

                  if (isVideoCallInvite(message)) {
                    const invite = parseCallInvite(message);
                    const isSender = message.sender_id === currentUserId;

                    if (invite?.status === "ended") {
                      return (
                        <motion.div
                          key={message.id}
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          className={`mb-3 flex ${isSender ? "justify-end" : "justify-start"}`}
                        >
                          <div className="max-w-[32rem]">
                            <VideoCallCard doctorName={invite?.doctorName} rawContent={message.content} />
                          </div>
                        </motion.div>
                      );
                    }

                    if (!isSender && !isDoctor) {
                      return (
                        <motion.div key={message.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mb-3">
                          <VideoCallCard
                            doctorName={invite?.doctorName || "Médico"}
                            roomName={DEFAULT_VIDEO_CALL_ROOM}
                            messageId={message.id}
                            rawContent={message.content}
                            onAccept={() =>
                              acceptInvite(
                                message.id,
                                invite?.doctorName || "Médico",
                                invite?.roomName || DEFAULT_VIDEO_CALL_ROOM,
                              )
                            }
                          />
                        </motion.div>
                      );
                    }

                    return (
                      <motion.div
                        key={message.id}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        className={`mb-3 flex ${isSender ? "justify-end" : "justify-start"}`}
                      >
                        <div className="max-w-[32rem]">
                          <VideoCallCard doctorName={invite?.doctorName} rawContent={message.content} />
                        </div>
                      </motion.div>
                    );
                  }

                  return (
                    <motion.div
                      key={message.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.01 }}
                      className={`mb-3 flex ${isOwn ? "justify-end" : "justify-start"}`}
                      onMouseEnter={() => setHoveredMessage(message.id)}
                      onMouseLeave={() => setHoveredMessage(null)}
                    >
                      <div
                        className={`relative max-w-[80%] rounded-[1.65rem] px-4 py-4 ${
                          isOwn
                            ? "bg-[hsl(var(--primary))] text-white shadow-button"
                            : "border border-[hsl(var(--border))] bg-[hsl(var(--panel))] text-foreground"
                        }`}
                      >
                        <p className="text-sm leading-6">{message.content}</p>
                        <p
                          className={`mt-3 text-[0.7rem] uppercase tracking-[0.14em] ${
                            isOwn ? "text-white/68" : "text-muted-foreground"
                          }`}
                        >
                          {new Date(message.created_at).toLocaleTimeString("pt-PT", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </p>

                        {isOwn && hoveredMessage === message.id ? (
                          <button
                            type="button"
                            onClick={() => deleteMessage(message.id)}
                            className="absolute -top-3 right-2 inline-flex h-8 w-8 items-center justify-center rounded-full bg-white text-[hsl(var(--foreground))] shadow-card transition-colors hover:text-[hsl(var(--destructive))]"
                          >
                            <Trash className="h-4 w-4" weight="bold" />
                          </button>
                        ) : null}
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            )}
            <div ref={messagesEndRef} />
          </div>

          <div className="border-t border-[hsl(var(--border))] px-5 py-4 md:px-6">
            <div className="flex items-center gap-3">
              <Input
                value={newMessage}
                onChange={(event) => setNewMessage(event.target.value)}
                onKeyDown={(event) => event.key === "Enter" && handleSend()}
                placeholder="Escrever mensagem..."
                className="flex-1"
              />
              {isDoctor ? (
                <button
                  type="button"
                  onClick={startChatTriggeredCall}
                  disabled={sendingCall}
                  className="inline-flex h-12 w-12 items-center justify-center rounded-[1rem] bg-[hsl(var(--panel))] text-[hsl(var(--primary-strong))] transition-colors hover:bg-white lg:hidden"
                >
                  <VideoCamera className="h-5 w-5" weight="duotone" />
                </button>
              ) : null}
              <button
                type="button"
                onClick={handleSend}
                className="inline-flex h-12 w-12 items-center justify-center rounded-[1rem] bg-[hsl(var(--primary))] text-white shadow-button transition-all duration-500 ease-luxe hover:-translate-y-[1px] hover:bg-[hsl(var(--primary-strong))]"
              >
                <PaperPlaneTilt className="h-5 w-5" weight="bold" />
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  if (selectedContact) {
    const isDoctor = userRole === "medico";

    return (
      <MobileLayout role={userRole as any} hideNav>
        <div ref={listRef} className="mx-auto flex min-h-[100dvh] max-w-[96rem] flex-col gap-5 px-4 py-4 md:px-6">
          <div className="floating-pill flex items-center gap-3 rounded-[1.85rem] px-4 py-4">
            <button
              type="button"
              onClick={() => setSelectedContact(null)}
              className="inline-flex h-11 w-11 items-center justify-center rounded-[1rem] bg-white text-foreground transition-colors hover:bg-[hsl(var(--accent-soft))]"
            >
              <ArrowLeft className="h-5 w-5" weight="bold" />
            </button>
            <div className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-[1rem] bg-[hsl(var(--primary-soft))] text-[hsl(var(--primary-strong))]">
              {selectedContact.avatar_url ? (
                <img src={selectedContact.avatar_url} alt={selectedContact.name} className="h-full w-full object-cover" />
              ) : (
                <span className="text-sm font-semibold">{getInitials(selectedContact)}</span>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-base font-semibold tracking-[-0.03em] text-foreground">
                {selectedContact.name}
              </p>
              <p className="text-sm text-muted-foreground">Canal clínico activo</p>
            </div>
            {isDoctor ? (
              <Button
                type="button"
                size="sm"
                className="hidden sm:inline-flex"
                onClick={startChatTriggeredCall}
                disabled={sendingCall}
              >
                {sendingCall ? "A preparar..." : "Teleconsulta"}
              </Button>
            ) : null}
          </div>

          <div className="grid flex-1 gap-5 lg:grid-cols-[22rem_minmax(0,1fr)]">
            <section className="hidden lg:flex lg:flex-col">
              <div className="surface-shell flex h-full flex-col">
                <div className="surface-core flex h-full flex-col px-5 py-5">
                  <div className="mb-5">
                    <p className="panel-kicker">conversas</p>
                    <h2 className="mt-2 text-xl font-semibold tracking-[-0.04em] text-foreground">
                      Inbox clínica
                    </h2>
                  </div>
                  <div className="flex-1 overflow-y-auto pr-1">{renderContacts(true)}</div>
                </div>
              </div>
            </section>

            <section className="min-w-0">{renderConversation()}</section>
          </div>
        </div>
      </MobileLayout>
    );
  }

  return (
    <MobileLayout role={userRole as any} title="Mensagens">
      <div ref={listRef} className="mx-auto flex max-w-[96rem] flex-col gap-6">
        <PageHeader
          eyebrow="mensagens clínicas"
          title="Inbox assistencial"
          description={`Concentre conversas, respostas clínicas e convites de teleconsulta num espaço mais claro para leitura e seguimento dentro da ${clinicIdentity.shortName}.`}
          meta={
            <div className="meta-chip">
              <ChatsCircle className="h-4 w-4 text-[hsl(var(--primary-strong))]" weight="duotone" />
              Canal clínico preparado para conversa e teleatendimento
            </div>
          }
        />

        <div className="grid gap-6 lg:grid-cols-[22rem_minmax(0,1fr)]">
          <OperationalPanel
            eyebrow="contactos"
            title="Conversas disponíveis"
            description="A lista mantém a leitura focada em contacto, última mensagem e pendências úteis."
            icon={ChatsCircle}
          >
            {renderContacts()}
          </OperationalPanel>

          <OperationalPanel
            eyebrow="área de conversa"
            title="Seleccione um contacto"
            description="No desktop, a conversa abre nesta área sem esconder a lista. No mobile, a navegação passa para o detalhe da conversa."
            icon={ChatsCircle}
            className="hidden lg:block"
          >
            <div className="rounded-[1.7rem] border border-[hsl(var(--border))] bg-[linear-gradient(180deg,rgba(255,252,248,0.98),rgba(255,249,240,0.96))] px-6 py-10">
              <div className="mx-auto flex max-w-[28rem] flex-col items-center text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-[1.2rem] bg-[hsl(var(--primary-soft))] text-[hsl(var(--primary-strong))]">
                  <ChatsCircle className="h-7 w-7" weight="duotone" />
                </div>
                <h2 className="mt-5 text-2xl font-semibold tracking-[-0.05em] text-foreground">
                  Abra a conversa certa no painel lateral
                </h2>
                <p className="mt-3 text-sm leading-7 text-muted-foreground">
                  Assim que seleccionar um contacto, a troca de mensagens e os convites de teleconsulta passam a aparecer aqui.
                </p>
              </div>
            </div>
          </OperationalPanel>
        </div>
      </div>
    </MobileLayout>
  );
};

export default Messages;
