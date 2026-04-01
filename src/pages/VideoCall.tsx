import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Phone, Video, ArrowLeft } from "lucide-react";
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
    <div className="min-h-screen bg-foreground flex flex-col">
      {/* Header */}
      <div className="px-4 py-3 flex items-center gap-3 relative z-10">
        <button onClick={() => navigate(-1)} className="p-2 rounded-lg bg-white/10 hover:bg-white/15 transition-colors">
          <ArrowLeft className="w-4 h-4 text-white" />
        </button>
        <div className="flex-1">
          <h1 className="text-sm font-display font-bold text-white">Teleconsulta</h1>
          <p className="text-xs">
            {isConnected ? (
              <span className="text-success font-medium">● Conectado • {formatDuration(callDuration)}</span>
            ) : (
              <span className="text-white/50">Conectando...</span>
            )}
          </p>
        </div>
        <div className="bg-white/10 rounded-lg px-2.5 py-1">
          <p className="text-[9px] font-semibold text-white/60 tracking-wide">GLOBAL DIAGNOSTIC</p>
        </div>
      </div>

      {/* Video iframe */}
      <div className="flex-1 relative mx-3 mb-3 rounded-xl overflow-hidden">
        <iframe
          ref={iframeRef}
          src={roomUrl}
          allow="camera; microphone; fullscreen; display-capture"
          className="w-full h-full min-h-[65vh] border-0 rounded-xl"
        />
        {!isConnected && (
          <div className="absolute inset-0 flex items-center justify-center bg-foreground/90 rounded-xl">
            <div className="text-center">
              <div className="w-14 h-14 gradient-primary rounded-full flex items-center justify-center mx-auto mb-3 animate-pulse">
                <Video className="w-6 h-6 text-primary-foreground" />
              </div>
              <p className="text-sm font-semibold text-white">Conectando à sala...</p>
              <p className="text-xs text-white/40 mt-1">Aguarde um momento</p>
            </div>
          </div>
        )}
      </div>

      {/* End Call */}
      <div className="px-6 py-5">
        <div className="flex items-center justify-center">
          <motion.button
            whileTap={{ scale: 0.9 }}
            onClick={endCall}
            className="w-14 h-14 rounded-full bg-emergency text-emergency-foreground flex items-center justify-center shadow-elevated"
          >
            <Phone className="w-6 h-6 rotate-[135deg]" />
          </motion.button>
        </div>
        <p className="text-center text-[10px] text-white/30 mt-2">
          Os controles de áudio e vídeo estão dentro da sala
        </p>
      </div>
    </div>
  );
};

export default VideoCall;
