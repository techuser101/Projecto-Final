import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export interface ChatMessage {
  id: string;
  sender_id: string;
  receiver_id: string;
  content: string;
  is_read: boolean;
  created_at: string;
}

export const useRealtimeMessages = (otherUserId?: string) => {
  const { user } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user || !otherUserId) return;

    const fetchMessages = async () => {
      const { data } = await supabase
        .from("messages")
        .select("*")
        .or(
          `and(sender_id.eq.${user.id},receiver_id.eq.${otherUserId}),and(sender_id.eq.${otherUserId},receiver_id.eq.${user.id})`
        )
        .order("created_at", { ascending: true });
      if (data) setMessages(data as ChatMessage[]);
      setLoading(false);
    };
    fetchMessages();

    // Mark unread as read
    supabase
      .from("messages")
      .update({ is_read: true })
      .eq("sender_id", otherUserId)
      .eq("receiver_id", user.id)
      .eq("is_read", false)
      .then();

    const channel = supabase
      .channel(`chat-${otherUserId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages" },
        (payload) => {
          const msg = payload.new as ChatMessage;
          if (
            (msg.sender_id === user.id && msg.receiver_id === otherUserId) ||
            (msg.sender_id === otherUserId && msg.receiver_id === user.id)
          ) {
            setMessages((prev) => [...prev, msg]);
          }
        }
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "messages" },
        (payload) => {
          console.log("========= REALTIME UPDATE RECEIVED =========");
          console.log("REALTIME UPDATE RECEIVED:", JSON.stringify(payload, null, 2));
          const updated = payload.new as ChatMessage;
          console.log("  updated sender:", updated.sender_id, "receiver:", updated.receiver_id);
          console.log("  updated content:", updated.content);
          if (
            (updated.sender_id === user.id && updated.receiver_id === otherUserId) ||
            (updated.sender_id === otherUserId && updated.receiver_id === user.id)
          ) {
            console.log("  -> MATCHES this chat, updating local messages");
            setMessages((prev) =>
              prev.map((m) => (m.id === updated.id ? updated : m))
            );
          } else {
            console.log("  -> DOES NOT match this chat, ignoring");
          }
          console.log("===========================================");
        }
      )
      .on(
        "postgres_changes",
        { event: "DELETE", schema: "public", table: "messages" },
        (payload) => {
          setMessages((prev) => prev.filter((m) => m.id !== payload.old.id));
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, otherUserId]);

  const sendMessage = useCallback(
    async (content: string) => {
      if (!user || !otherUserId || !content.trim()) return;
      await supabase.from("messages").insert({
        sender_id: user.id,
        receiver_id: otherUserId,
        content: content.trim(),
      });
    },
    [user, otherUserId]
  );

  return { messages, loading, sendMessage, setMessages };
};
