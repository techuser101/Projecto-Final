import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, Mic, MicOff, Video, VideoOff, Phone, Monitor, MessageCircle } from "lucide-react";
import { motion } from "framer-motion";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

const VideoCall = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const roomUrl = searchParams.get("room");
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const { profile } = useAuth();

  const [callDuration, setCallDuration] = useState(0);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    if (!roomUrl) {
      toast.error("URL da sala não encontrada");
      navigate(-1);
      return;
    }
    const timer = setTimeout(() => setIsConnected(true), 3000);
    return () => clearTimeout(timer);
  }, [roomUrl]);

  useEffect(() => {
    if (!isConnected) return;
    const interval = setInterval(() => setCallDuration((d) => d + 1), 1000);
    return () => clearInterval(interval);
  }, [isConnected]);

  const formatDuration = (seconds: number) => {
    const m = Math.floor(seconds / 60).toString().padStart(2, "0");
    const s = (seconds % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  };

  const endCall = () => {
    toast.success("Chamada encerrada");
    navigate(-1);
  };

  if (!roomUrl) return null;

  return (
    <div className="min-h-screen bg-foreground/95 flex flex-col">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="sticky top-0 z-30 px-4 py-3 flex items-center gap-3"
      >
        <button onClick={() => navigate(-1)} className="p-2 rounded-xl glass">
          <ArrowLeft className="w-5 h-5 text-primary-foreground" />
        </button>
        <div className="flex-1">
          <h1 className="text-base font-extrabold text-primary-foreground tracking-tight">Teleconsulta</h1>
          <p className="text-xs">
            {isConnected ? (
              <span className="text-success font-semibold">● Conectado • {formatDuration(callDuration)}</span>
            ) : (
              <span className="text-primary-foreground/60">Conectando...</span>
            )}
          </p>
        </div>
        <div className="glass rounded-xl px-3 py-1.5">
          <p className="text-[10px] font-bold text-primary-foreground/80">GLOBAL DIAGNOSTIC</p>
        </div>
      </motion.div>

      {/* Video Area - Full screen Daily.co iframe */}
      <div className="flex-1 relative mx-2 mb-2 rounded-2xl overflow-hidden">
        <iframe
          ref={iframeRef}
          src={roomUrl}
          allow="camera; microphone; fullscreen; display-capture"
          className="w-full h-full min-h-[65vh] border-0 rounded-2xl"
        />

        {!isConnected && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="absolute inset-0 flex items-center justify-center bg-foreground/90 rounded-2xl"
          >
            <div className="text-center">
              <div className="w-16 h-16 gradient-primary rounded-full flex items-center justify-center mx-auto mb-4 shadow-glow animate-pulse">
                <Video className="w-7 h-7 text-primary-foreground" />
              </div>
              <p className="text-sm font-bold text-primary-foreground">Conectando à sala...</p>
              <p className="text-xs text-primary-foreground/50 mt-1">Aguarde um momento</p>
            </div>
          </motion.div>
        )}
      </div>

      {/* Controls */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="px-6 py-5"
      >
        <div className="flex items-center justify-center gap-5">
          <motion.button
            whileTap={{ scale: 0.85 }}
            onClick={endCall}
            className="w-16 h-16 rounded-full bg-emergency text-emergency-foreground flex items-center justify-center shadow-elevated"
          >
            <Phone className="w-7 h-7 rotate-[135deg]" />
          </motion.button>
        </div>
        <p className="text-center text-[10px] text-primary-foreground/40 mt-3">
          Os controles de áudio e vídeo estão dentro da sala
        </p>
      </motion.div>
    </div>
  );
};

export default VideoCall;
