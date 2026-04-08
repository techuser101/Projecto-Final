import { useState } from "react";
import { CheckCircle, PhoneCall, VideoCamera } from "@phosphor-icons/react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";

import { DEFAULT_VIDEO_CALL_ROOM } from "@/lib/videoCallRoom";

interface VideoCallCardProps {
  doctorName?: string;
  roomName?: string;
  roomUrl?: string;
  onJoin?: () => void;
  onAccept?: (messageId: string) => void;
  onEnd?: () => void;
  messageId?: string;
  rawContent?: string;
}

const VideoCallCard = ({
  doctorName = "Médico",
  roomName = DEFAULT_VIDEO_CALL_ROOM,
  roomUrl,
  onJoin,
  onAccept,
  messageId,
  rawContent,
}: VideoCallCardProps) => {
  const navigate = useNavigate();
  const [isJoined, setIsJoined] = useState(false);
  const [connecting, setConnecting] = useState(false);

  let callStatus: string | undefined;
  let callDoctorName = doctorName;
  let callRoomName = roomName;

  try {
    if (rawContent) {
      const parsed = JSON.parse(rawContent);
      callStatus = parsed.status;
      callDoctorName = parsed.doctorName || doctorName;
      callRoomName = parsed.roomName || roomName;
    }
  } catch (error) {
    console.warn("VideoCallCard: failed to parse raw content", error);
  }

  if (callStatus === "ended") {
    return (
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <div className="surface-shell">
          <div className="surface-core px-5 py-5 opacity-70">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-[1rem] bg-[hsl(var(--panel))] text-muted-foreground">
                <VideoCamera className="h-5 w-5" weight="duotone" />
              </div>
              <div>
                <p className="panel-kicker text-muted-foreground">teleconsulta encerrada</p>
                <p className="mt-2 text-base font-semibold tracking-[-0.03em] text-foreground">Dr. {callDoctorName}</p>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">A chamada foi finalizada e já não está disponível para nova entrada.</p>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    );
  }

  const handleJoin = async () => {
    if (isJoined || connecting) {
      return;
    }

    setConnecting(true);

    if (messageId && onAccept) {
      onAccept(messageId);
    }

    await new Promise((resolve) => setTimeout(resolve, 350));
    setIsJoined(true);
    setConnecting(false);
    onJoin?.();

    navigate(`/videochamada?room=${encodeURIComponent(roomUrl || callRoomName)}&caller=paciente${messageId ? `&msgId=${encodeURIComponent(messageId)}` : ""}`);
  };

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
      <div className="surface-shell">
        <div className="surface-core px-5 py-5">
          <div className="flex items-start gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-[1rem] bg-[hsl(var(--primary-soft))] text-[hsl(var(--primary-strong))]">
              <VideoCamera className="h-6 w-6" weight="duotone" />
            </div>
            <div className="flex-1">
              <p className="panel-kicker text-[hsl(var(--primary-strong))]">
                {isJoined ? "consulta em andamento" : "teleconsulta disponível"}
              </p>
              <p className="mt-2 text-lg font-semibold tracking-[-0.03em] text-foreground">Dr. {callDoctorName}</p>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                {isJoined
                  ? "A sua sessão já foi aceite. Pode regressar à chamada a qualquer momento."
                  : "O seu médico iniciou uma sessão de videochamada e está a aguardar a sua entrada."}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleJoin}
            disabled={isJoined}
            className={`mt-5 flex w-full items-center justify-between rounded-[1.15rem] px-5 py-3 text-sm font-semibold transition-all duration-500 ease-luxe ${
              isJoined
                ? "bg-[hsl(var(--primary-soft))] text-[hsl(var(--primary-strong))]"
                : "bg-[hsl(var(--primary))] text-white shadow-button hover:-translate-y-[1px] hover:bg-[hsl(var(--primary-strong))]"
            }`}
          >
            <span>
              {connecting ? "A ligar..." : isJoined ? "Consulta aceite" : "Entrar na teleconsulta"}
            </span>
            <span className={`inline-flex h-9 w-9 items-center justify-center rounded-full ${isJoined ? "bg-white/60" : "bg-white/18"}`}>
              {connecting ? (
                <PhoneCall className="h-4 w-4 animate-pulse-soft" weight="bold" />
              ) : isJoined ? (
                <CheckCircle className="h-4 w-4" weight="bold" />
              ) : (
                <PhoneCall className="h-4 w-4" weight="bold" />
              )}
            </span>
          </button>
        </div>
      </div>
    </motion.div>
  );
};

export default VideoCallCard;
