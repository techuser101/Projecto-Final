import { useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPhone, faVideo } from "@fortawesome/free-solid-svg-icons";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";

interface VideoCallCardProps {
  appointmentId: string;
  doctorName?: string;
  status?: string;
}

const VideoCallCard = ({ appointmentId, doctorName = "Médico", status }: VideoCallCardProps) => {
  const navigate = useNavigate();
  const [connecting, setConnecting] = useState(false);

  const canJoin = status === "waiting" || status === "doctor_joined" || status === "in_progress";
  const isEnded = status === "completed" || status === "missed";

  if (isEnded) {
    return (
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <div className="surface-shell">
          <div className="surface-core px-5 py-5 opacity-70">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[hsl(var(--panel))] text-muted-foreground">
                <FontAwesomeIcon icon={faVideo} className="h-5 w-5" />
              </div>
              <div>
                <p className="panel-kicker text-muted-foreground">
                  {status === "completed" ? "consulta concluída" : "consulta não realizada"}
                </p>
                <p className="mt-2 text-base font-semibold tracking-[-0.03em] text-foreground">Dr. {doctorName}</p>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  {status === "completed"
                    ? "A chamada foi finalizada."
                    : "O paciente não estava presente."}
                </p>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    );
  }

  if (!canJoin) return null;

  const handleJoin = async () => {
    if (connecting) return;
    setConnecting(true);
    await new Promise((r) => setTimeout(r, 350));
    setConnecting(false);
    navigate(`/videochamada?room=${encodeURIComponent(appointmentId)}&caller=paciente`);
  };

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
      <div className="surface-shell">
        <div className="surface-core px-5 py-5">
          <div className="flex items-start gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[hsl(var(--primary-soft))] text-[hsl(var(--primary-strong))]">
              <FontAwesomeIcon icon={faVideo} className="h-6 w-6" />
            </div>
            <div className="flex-1">
              <p className="panel-kicker text-[hsl(var(--primary-strong))]">teleconsulta disponível</p>
              <p className="mt-2 text-lg font-semibold tracking-[-0.03em] text-foreground">Dr. {doctorName}</p>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                O médico iniciou a sessão. Clique abaixo para entrar.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleJoin}
            disabled={connecting}
            className="group mt-5 flex w-full items-center justify-between rounded-[1.15rem] bg-[hsl(var(--primary))] px-1 pl-5 py-3 text-sm font-semibold text-white shadow-button transition-all duration-700 ease-luxe hover:-translate-y-[1px] hover:bg-[hsl(var(--primary-strong))] active:scale-[0.98]"
          >
            <span>{connecting ? "A ligar..." : "Entrar na teleconsulta"}</span>
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/18 transition-all duration-700 ease-luxe group-hover:rotate-45 group-hover:scale-110">
              {connecting ? (
                <FontAwesomeIcon icon={faPhone} className="h-4 w-4 animate-pulse-soft" />
              ) : (
                <FontAwesomeIcon icon={faPhone} className="h-4 w-4" />
              )}
            </span>
          </button>
        </div>
      </div>
    </motion.div>
  );
};

export default VideoCallCard;
