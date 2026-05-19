import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faArrowLeft,
  faArrowRight,
  faCalendarDays,
  faCheckDouble,
  faEnvelope,
  faPaperclip,
  faPaperPlane,
  faSpinner,
  faUser,
} from "@fortawesome/free-solid-svg-icons";
import { toast } from "sonner";

import GradientButton from "@/components/GradientButton";
import MobileLayout from "@/components/MobileLayout";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useLuxuryMotion } from "@/hooks/useLuxuryMotion";
import { useAuth } from "@/contexts/AuthContext";
import { useRealtimeMessages, type ChatMessage } from "@/hooks/useRealtimeMessages";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

interface Contact {
  id: string;
  name: string;
  avatar_url: string | null;
  specialty: string;
  lastMessage?: string;
  lastTime?: string;
  lastAt?: string;
  unread?: number;
}

type AttachmentPayload = {
  type: "attachment";
  path: string;
  fileName: string;
  mimeType: string;
};

function isSystemMessage(content: string): boolean {
  if (!content) return false;
  if (content.includes("video_call_invite")) return true;
  try {
    const parsed = JSON.parse(content);
    return parsed?.type === "video_call_invite" || parsed?.type === "appointment_reminder";
  } catch {
    return false;
  }
}

function parseAttachment(content: string): AttachmentPayload | null {
  try {
    const parsed = JSON.parse(content);
    if (parsed?.type === "attachment" && parsed.path) return parsed as AttachmentPayload;
  } catch {
    /* not JSON */
  }
  return null;
}

function formatLastPreview(content?: string): string {
  if (!content) return "Iniciar conversa";
  const attachment = parseAttachment(content);
  if (attachment) return `Anexo: ${attachment.fileName}`;
  if (isSystemMessage(content)) return "";
  return content.length > 60 ? `${content.slice(0, 60)}…` : content;
}

function doctorDisplayName(name: string): string {
  if (name.startsWith("Dr.") || name.startsWith("Dra.")) return name;
  return `Dr. ${name}`;
}

function dayLabel(iso: string): string {
  const d = new Date(iso);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const cmp = new Date(d);
  cmp.setHours(0, 0, 0, 0);
  const diff = (cmp.getTime() - today.getTime()) / 86400000;
  if (diff === 0) return "Hoje";
  if (diff === -1) return "Ontem";
  return d.toLocaleDateString("pt-PT", { day: "numeric", month: "long", year: "numeric" });
}

function groupMessagesByDay(messages: ChatMessage[]) {
  const visible = messages.filter((m) => !isSystemMessage(m.content));
  const groups: { label: string; items: ChatMessage[] }[] = [];
  let currentLabel = "";

  for (const message of visible) {
    const label = dayLabel(message.created_at);
    if (label !== currentLabel) {
      currentLabel = label;
      groups.push({ label, items: [] });
    }
    groups[groups.length - 1].items.push(message);
  }
  return groups;
}

function AttachmentBubble({ payload }: { payload: AttachmentPayload }) {
  const [url, setUrl] = useState<string | null>(null);
  const isImage = payload.mimeType.startsWith("image/");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data, error } = await supabase.storage.from("medical-files").createSignedUrl(payload.path, 3600);
      if (!cancelled && !error && data?.signedUrl) setUrl(data.signedUrl);
    })();
    return () => {
      cancelled = true;
    };
  }, [payload.path]);

  if (isImage && url) {
    return (
      <a href={url} target="_blank" rel="noopener noreferrer" className="block max-w-xs">
        <img src={url} alt={payload.fileName} className="max-h-48 rounded-lg object-cover" />
        <p className="mt-1 text-xs text-[var(--color-text-3)]">{payload.fileName}</p>
      </a>
    );
  }

  return (
    <a
      href={url || "#"}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        "inline-flex items-center gap-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm text-[var(--color-text)]",
        !url && "pointer-events-none opacity-60",
      )}
    >
      <FontAwesomeIcon icon={faPaperclip} className="h-4 w-4 shrink-0" aria-hidden />
      <span className="truncate">{payload.fileName}</span>
    </a>
  );
}

const Messages = () => {
  const navigate = useNavigate();
  const { user, role: userRole } = useAuth();
  const scopeRef = useRef<HTMLDivElement>(null!);
  useLuxuryMotion(scopeRef);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const layoutRole = userRole === "medico" ? "medico" : userRole === "familia" ? "familia" : "paciente";

  const [hasAppointments, setHasAppointments] = useState<boolean | null>(null);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);
  const [newMessage, setNewMessage] = useState("");
  const [loadingContacts, setLoadingContacts] = useState(true);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const { messages, loading: messagesLoading, sendMessage } = useRealtimeMessages(selectedContact?.id);

  const loadContacts = useCallback(async () => {
    if (!user) return;
    setLoadingContacts(true);
    setLoadError(null);

    const isDoctor = userRole === "medico";

    const { data: appointments, error: apptError } = await supabase
      .from("appointments")
      .select("doctor_id, patient_id, specialty")
      .eq(isDoctor ? "doctor_id" : "patient_id", user.id)
      .neq("status", "cancelada");

    if (apptError) {
      console.error("Messages: appointments load failed", apptError);
      setLoadError("Não foi possível carregar as conversas. Tente novamente.");
      setHasAppointments(false);
      setContacts([]);
      setLoadingContacts(false);
      return;
    }

    const rows = (appointments ?? []).filter((row) =>
      isDoctor ? row.patient_id : row.doctor_id,
    );

    setHasAppointments(rows.length > 0);

    if (rows.length === 0) {
      setContacts([]);
      setLoadingContacts(false);
      return;
    }

    const contactMeta = new Map<string, string>();
    for (const row of rows) {
      const contactId = (isDoctor ? row.patient_id : row.doctor_id) as string;
      if (!contactMeta.has(contactId)) {
        contactMeta.set(contactId, row.specialty || "Clínica Geral");
      }
    }

    const profileIds = Array.from(contactMeta.keys());
    const { data: profiles } = await supabase
      .from("profiles")
      .select("id, name, avatar_url")
      .in("id", profileIds);

    const profileMap = new Map((profiles ?? []).map((p) => [p.id, p]));
    const loaded: Contact[] = [];

    for (const [contactId, specialty] of contactMeta) {
      const profile = profileMap.get(contactId);
      const contact: Contact = {
        id: contactId,
        name: profile?.name || "Utilizador",
        avatar_url: profile?.avatar_url ?? null,
        specialty,
      };

      const { data: lastMessages } = await supabase
        .from("messages")
        .select("content, created_at")
        .or(
          `and(sender_id.eq.${user.id},receiver_id.eq.${contactId}),and(sender_id.eq.${contactId},receiver_id.eq.${user.id})`,
        )
        .order("created_at", { ascending: false })
        .limit(8);

      const lastVisible = (lastMessages || []).find((m) => !isSystemMessage(m.content));

      const { count } = await supabase
        .from("messages")
        .select("*", { count: "exact", head: true })
        .eq("sender_id", contactId)
        .eq("receiver_id", user.id)
        .eq("is_read", false);

      loaded.push({
        ...contact,
        lastMessage: lastVisible?.content,
        lastTime: lastVisible?.created_at
          ? new Date(lastVisible.created_at).toLocaleTimeString("pt-PT", {
              hour: "2-digit",
              minute: "2-digit",
            })
          : "",
        lastAt: lastVisible?.created_at || "",
        unread: count || 0,
      });
    }

    loaded.sort((a, b) => {
      if ((b.unread || 0) !== (a.unread || 0)) return (b.unread || 0) - (a.unread || 0);
      return (b.lastAt || "").localeCompare(a.lastAt || "");
    });

    setContacts(loaded);
    setLoadingContacts(false);
  }, [user, userRole]);

  useEffect(() => {
    void loadContacts();
  }, [loadContacts]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, selectedContact?.id]);

  const handleSend = async () => {
    if (!newMessage.trim()) return;
    await sendMessage(newMessage.trim());
    setNewMessage("");
    void loadContacts();
  };

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !user || !selectedContact) return;

    const allowed =
      file.type.startsWith("image/") || file.type === "application/pdf" || file.type.includes("document");
    if (!allowed) {
      toast.error("Envie imagens ou documentos PDF.");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      toast.error("O ficheiro deve ter menos de 8 MB.");
      return;
    }

    setUploadingFile(true);
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const path = `${user.id}/messages/${Date.now()}-${safeName}`;

    const { error: uploadError } = await supabase.storage.from("medical-files").upload(path, file, { upsert: false });

    if (uploadError) {
      toast.error("Não foi possível enviar o anexo.");
      setUploadingFile(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    const payload: AttachmentPayload = {
      type: "attachment",
      path,
      fileName: file.name,
      mimeType: file.type || "application/octet-stream",
    };

    await sendMessage(JSON.stringify(payload));
    void loadContacts();
    setUploadingFile(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
    toast.success("Anexo enviado.");
  };

  const selectContact = (contact: Contact) => {
    setSelectedContact(contact);
    setContacts((current) => current.map((c) => (c.id === contact.id ? { ...c, unread: 0 } : c)));
  };

  const messageGroups = useMemo(() => groupMessagesByDay(messages), [messages]);
  const showChatOnMobile = Boolean(selectedContact);

  const emptyNoAppointments = (
    <div className="flex flex-1 flex-col items-center justify-center px-6 py-16 text-center">
      <div className="relative mb-6 flex h-14 w-14 items-center justify-center">
        <FontAwesomeIcon icon={faEnvelope} className="absolute -left-1 top-0 h-10 w-10 text-[var(--color-text-3)]" aria-hidden />
        <FontAwesomeIcon icon={faCalendarDays} className="absolute -right-1 bottom-0 h-10 w-10 text-[var(--color-primary)]" aria-hidden />
      </div>
      <h2 className="text-lg font-medium text-[var(--color-text)]">Nenhuma conversa disponível ainda.</h2>
      <p className="mt-2 max-w-sm text-sm text-[var(--color-text-2)]">
        As mensagens ficam disponíveis após marcar uma consulta.
      </p>
      {userRole === "paciente" ? (
        <GradientButton
          height="40px"
          className="mt-6"
          onClick={() => navigate("/paciente/consultas")}
        >
          Marcar consulta
        </GradientButton>
      ) : null}
    </div>
  );

  if (hasAppointments === false && !loadingContacts) {
    return (
      <MobileLayout role={layoutRole} title="Mensagens">
        <div ref={scopeRef} className="mx-auto flex min-h-[60vh] max-w-7xl flex-col px-4 pb-24 pt-2 lg:pb-8">{emptyNoAppointments}</div>
      </MobileLayout>
    );
  }

  return (
      <MobileLayout role={layoutRole} title="Mensagens">
        <div ref={scopeRef} className="mx-auto flex h-[calc(100dvh-8rem)] max-w-7xl flex-col px-4 pb-24 lg:h-[calc(100dvh-6rem)] lg:pb-8">
        {loadError ? (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-[var(--color-danger-light)] bg-[var(--color-danger-light)] px-4 py-3 text-sm text-[var(--color-danger)]"
          >
            {loadError}
          </div>
        ) : null}

        <div className="flex min-h-0 flex-1 overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-md)]">
          <aside
            className={cn(
              "flex w-full flex-col border-[var(--color-border)] lg:w-[280px] lg:shrink-0 lg:border-r",
              showChatOnMobile && "hidden lg:flex",
            )}
          >
            <div className="border-b border-[var(--color-border)] px-4 py-4">
              <h2 className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-3)]">Conversas</h2>
            </div>

            <div className="flex-1 overflow-y-auto p-3">
              {loadingContacts ? (
                <div className="space-y-2 animate-pulse">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="h-16 rounded-xl bg-[var(--color-surface-2)]" />
                  ))}
                </div>
              ) : contacts.length === 0 ? (
                <p className="px-2 py-8 text-center text-sm text-[var(--color-text-2)]">
                  Os contactos aparecem após a primeira consulta agendada.
                </p>
              ) : (
                <ul className="space-y-2">
                  {contacts.map((contact) => {
                    const active = selectedContact?.id === contact.id;
                    const preview = formatLastPreview(contact.lastMessage);
                    return (
                      <li key={contact.id}>
                        <button
                          type="button"
                          onClick={() => selectContact(contact)}
                          className={cn(
                            "flex w-full items-center gap-3 rounded-xl border p-3 text-left transition-colors",
                            active
                              ? "border-[var(--color-primary)] bg-[var(--color-primary-light)]"
                              : "border-[var(--color-border)] hover:bg-[var(--color-surface-2)]",
                          )}
                        >
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[var(--color-surface-2)]">
                            {contact.avatar_url ? (
                              <img src={contact.avatar_url} alt="" className="h-full w-full object-cover" />
                            ) : (
                              <FontAwesomeIcon icon={faUser} className="h-5 w-5 text-[var(--color-text-3)]" aria-hidden />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="truncate text-sm font-medium text-[var(--color-text)]">
                                {userRole === "paciente" ? doctorDisplayName(contact.name) : contact.name}
                              </span>
                              {contact.lastTime ? (
                                <span className="shrink-0 text-xs text-[var(--color-text-3)]">{contact.lastTime}</span>
                              ) : null}
                            </div>
                            {preview ? (
                              <p className="mt-0.5 truncate text-sm text-[var(--color-text-2)]">{preview}</p>
                            ) : null}
                          </div>
                          {(contact.unread || 0) > 0 ? (
                            <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-[var(--color-danger)] px-1.5 text-[10px] font-bold text-white">
                              {contact.unread}
                            </span>
                          ) : null}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </aside>

          <main className={cn("flex min-w-0 flex-1 flex-col", !showChatOnMobile && "hidden lg:flex")}>
            {!selectedContact ? (
              <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--color-surface-2)]">
                  <FontAwesomeIcon icon={faEnvelope} className="h-6 w-6 text-[var(--color-text-3)]" aria-hidden />
                </div>
                <p className="mt-4 text-sm text-[var(--color-text-2)]">Seleccione uma conversa para continuar.</p>
              </div>
            ) : (
              <>
                <header className="flex items-center gap-3 border-b border-[var(--color-border)] px-4 py-3">
                  <button
                    type="button"
                    onClick={() => setSelectedContact(null)}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-[var(--color-text-2)] hover:bg-[var(--color-surface-2)] lg:hidden"
                    aria-label="Voltar às conversas"
                  >
                    <FontAwesomeIcon icon={faArrowLeft} className="h-5 w-5" />
                  </button>
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-lg font-medium text-[var(--color-text)]">
                      {userRole === "paciente" ? doctorDisplayName(selectedContact.name) : selectedContact.name}
                    </h3>
                    <p className="truncate text-sm text-[var(--color-text-2)]">{selectedContact.specialty}</p>
                  </div>
                </header>

                <div className="flex-1 overflow-y-auto px-4 py-4">
                  {messagesLoading ? (
                    <div className="flex justify-center py-12">
                      <FontAwesomeIcon icon={faSpinner} className="h-6 w-6 animate-spin text-[var(--color-primary)]" />
                    </div>
                  ) : messageGroups.length === 0 ? (
                    <p className="py-12 text-center text-sm text-[var(--color-text-2)]">
                      Ainda não há mensagens nesta conversa. Envie a primeira.
                    </p>
                  ) : (
                    <div className="space-y-6">
                      {messageGroups.map((group) => (
                        <div key={group.label}>
                          <p className="mb-3 text-center text-xs text-[var(--color-text-3)]">{group.label}</p>
                          <ul className="space-y-3">
                            {group.items.map((message) => {
                              const isOwn = message.sender_id === user?.id;
                              const attachment = parseAttachment(message.content);
                              return (
                                <li key={message.id} className={cn("flex", isOwn ? "justify-end" : "justify-start")}>
                                  <div className={cn("max-w-[min(85%,28rem)]", isOwn ? "text-right" : "text-left")}>
                                    <div
                                      className={cn(
                                        "inline-block px-4 py-3 text-sm leading-relaxed",
                                        isOwn
                                          ? "rounded-2xl rounded-br-sm bg-[var(--color-primary)] text-white"
                                          : "rounded-2xl rounded-bl-sm bg-[var(--color-surface-2)] text-[var(--color-text)]",
                                      )}
                                    >
                                      {attachment ? (
                                        <AttachmentBubble payload={attachment} />
                                      ) : (
                                        <p className="whitespace-pre-wrap">{message.content}</p>
                                      )}
                                    </div>
                                    <div
                                      className={cn(
                                        "mt-1 flex items-center gap-1 text-xs text-[var(--color-text-3)]",
                                        isOwn && "justify-end",
                                      )}
                                    >
                                      <span>
                                        {new Date(message.created_at).toLocaleTimeString("pt-PT", {
                                          hour: "2-digit",
                                          minute: "2-digit",
                                        })}
                                      </span>
                                      {isOwn ? (
                      <FontAwesomeIcon
                          icon={faCheckDouble}
                          className={cn(
                            "h-3.5 w-3.5",
                            message.is_read ? "text-white/90" : "text-white/45",
                          )}
                          aria-label={message.is_read ? "Lida" : "Enviada"}
                        />
                                      ) : null}
                                    </div>
                                  </div>
                                </li>
                              );
                            })}
                          </ul>
                        </div>
                      ))}
                    </div>
                  )}
                  <div ref={messagesEndRef} />
                </div>

                <footer className="border-t border-[var(--color-border)] px-4 py-3">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*,.pdf,application/pdf"
                    className="hidden"
                    onChange={(e) => void handleFileSelect(e)}
                  />
                  <div className="flex items-end gap-2">
                    <button
                      type="button"
                      disabled={uploadingFile}
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[var(--color-border-strong)] text-[var(--color-text-2)] hover:bg-[var(--color-surface-2)] disabled:opacity-50"
                      aria-label="Anexar ficheiro"
                    >
                      {uploadingFile ? (
                        <FontAwesomeIcon icon={faSpinner} className="h-5 w-5 animate-spin" />
                      ) : (
                        <FontAwesomeIcon icon={faPaperclip} className="h-5 w-5" />
                      )}
                    </button>
                    <Textarea
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                          e.preventDefault();
                          void handleSend();
                        }
                      }}
                      placeholder="Escreva a sua mensagem..."
                      rows={1}
                      className="min-h-10 max-h-28 resize-none"
                    />
                    <button
                      type="button"
                      onClick={() => void handleSend()}
                      disabled={!newMessage.trim()}
                      className="inline-flex h-10 shrink-0 items-center justify-center rounded-lg bg-[var(--color-primary)] text-white hover:bg-[var(--color-primary-dark)] disabled:cursor-not-allowed disabled:opacity-50 active:scale-[0.98] px-4"
                      aria-label="Enviar"
                      data-hover-button
                    >
                      <span className="sr-only sm:not-sr-only sm:inline">Enviar</span>
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/18 sm:ml-2" data-button-island>
                        <FontAwesomeIcon icon={faArrowRight} className="h-4 w-4" />
                      </span>
                    </button>
                  </div>
                </footer>
              </>
            )}
          </main>
        </div>
      </div>
    </MobileLayout>
  );
};

export default Messages;

