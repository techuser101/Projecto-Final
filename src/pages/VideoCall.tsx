import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, Microphone, MicrophoneSlash, PhoneDisconnect, SpinnerGap, VideoCameraSlash } from "@phosphor-icons/react";
import Peer, { type MediaConnection } from "peerjs";

import { supabase } from "@/integrations/supabase/client";

const PEER_UNAVAILABLE_MAX_RETRIES = 20;

const VideoCall = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const roomParam = searchParams.get("room");
  const callerRole = searchParams.get("caller") || "unknown";
  const messageId = searchParams.get("msgId");

  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(true);
  const [peerId, setPeerId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [micEnabled, setMicEnabled] = useState(true);
  const [camEnabled, setCamEnabled] = useState(true);

  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const peerRef = useRef<Peer | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const callRef = useRef<MediaConnection | null>(null);
  const connectingRef = useRef(false);
  const cleanupRef = useRef(new Set<() => void>());
  const retryCountRef = useRef(0);

  const getPeerId = useCallback(() => {
    const room = roomParam || "default";
    return `sc-${room}-${callerRole}`.replace(/[^a-zA-Z0-9_-]/g, "_");
  }, [callerRole, roomParam]);

  const getTargetId = useCallback(() => {
    if (!roomParam) {
      return null;
    }

    const targetRole = callerRole === "medico" ? "paciente" : callerRole === "paciente" ? "medico" : null;
    if (!targetRole) {
      return null;
    }

    return `sc-${roomParam}-${targetRole}`.replace(/[^a-zA-Z0-9_-]/g, "_");
  }, [callerRole, roomParam]);

  const clearCall = useCallback(() => {
    cleanupRef.current.forEach((callback) => callback());
    cleanupRef.current.clear();

    if (callRef.current) {
      callRef.current.close();
      callRef.current = null;
    }
  }, []);

  const initPeer = useCallback(async () => {
    if (connectingRef.current) {
      return;
    }

    connectingRef.current = true;
    setIsConnecting(true);
    setError(null);
    clearCall();

    if (peerRef.current) {
      peerRef.current.destroy();
    }

    let stream: MediaStream;

    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: true,
      });

      localStreamRef.current = stream;
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
      }
    } catch (error) {
      console.error("VideoCall: failed to access media devices", error);
      setError("Não foi possível aceder à câmara ou ao microfone.");
      setIsConnecting(false);
      connectingRef.current = false;
      return;
    }

    const peerIdValue = getPeerId();
    const targetId = getTargetId();

    try {
      const peer = new Peer(peerIdValue, {
        debug: 1,
        config: {
          iceServers: [
            { urls: "stun:stun.l.google.com:19302" },
            { urls: "stun:stun1.l.google.com:19302" },
            { urls: "stun:stun2.l.google.com:19302" },
          ],
        },
      });

      peerRef.current = peer;

      peer.on("open", (id) => {
        retryCountRef.current = 0;
        setPeerId(id);

        if (!targetId) {
          return;
        }

        const call = peer.call(targetId, stream);
        if (!call) {
          return;
        }

        call.on("stream", (remoteStream) => {
          if (remoteVideoRef.current) {
            remoteVideoRef.current.srcObject = remoteStream;
          }
          setIsConnected(true);
          setIsConnecting(false);
        });

        call.on("close", () => {
          setIsConnected(false);
          if (remoteVideoRef.current) {
            remoteVideoRef.current.srcObject = null;
          }
        });

        call.on("error", (callError) => {
          console.error("VideoCall: outgoing call error", callError);
        });

        callRef.current = call;
      });

      peer.on("call", (call) => {
        call.answer(stream);

        call.on("stream", (remoteStream) => {
          if (remoteVideoRef.current) {
            remoteVideoRef.current.srcObject = remoteStream;
          }
          setIsConnected(true);
          setIsConnecting(false);
        });

        call.on("close", () => {
          setIsConnected(false);
          if (remoteVideoRef.current) {
            remoteVideoRef.current.srcObject = null;
          }
        });

        callRef.current = call;
      });

      peer.on("error", (peerError) => {
        console.error("VideoCall: peer error", peerError.type, peerError.message);

        if (peerError.type === "peer-unavailable") {
          retryCountRef.current += 1;

          if (retryCountRef.current > PEER_UNAVAILABLE_MAX_RETRIES) {
            setError("Não foi possível conectar à outra pessoa. Confirme se ambos entraram na mesma chamada.");
            setIsConnecting(false);
            connectingRef.current = false;
            return;
          }

          setTimeout(() => {
            connectingRef.current = false;
            if (peerRef.current) {
              peerRef.current.destroy();
            }
            initPeer();
          }, 2000);

          return;
        }

        if (peerError.type === "unavailable-id") {
          setError("Conflito de ligação. Tente novamente.");
        } else if (peerError.type === "network") {
          setError("Erro de rede. Verifique a sua ligação.");
        } else {
          setError(`Erro: ${peerError.type}`);
        }

        setIsConnecting(false);
        connectingRef.current = false;
      });

      peer.on("disconnected", () => {
        setTimeout(() => {
          if (peerRef.current && !peerRef.current.destroyed) {
            peerRef.current.reconnect();
          }
        }, 1000);
      });
    } catch (fatalError: any) {
      console.error("VideoCall: fatal init error", fatalError);
      setError(`Erro ao inicializar: ${fatalError.message || "desconhecido"}`);
      setIsConnecting(false);
      connectingRef.current = false;
    }
  }, [clearCall, getPeerId, getTargetId]);

  useEffect(() => {
    initPeer();

    return () => {
      connectingRef.current = false;
      clearCall();
      if (peerRef.current) {
        peerRef.current.destroy();
      }
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, [clearCall, initPeer]);

  useEffect(() => {
    return () => {
      if (!messageId) {
        return;
      }

      const updatedContent = JSON.stringify({
        type: "video_call_invite",
        status: "ended",
        timestamp: Date.now(),
      });

      supabase.from("messages").update({ content: updatedContent }).eq("id", messageId).catch((error) => {
        console.error("VideoCall: failed to mark call as ended on unmount", error);
      });
    };
  }, [messageId]);

  const toggleMic = () => {
    if (!localStreamRef.current) {
      return;
    }

    localStreamRef.current.getAudioTracks().forEach((track) => {
      track.enabled = !track.enabled;
    });
    setMicEnabled((current) => !current);
  };

  const toggleCam = () => {
    if (!localStreamRef.current) {
      return;
    }

    localStreamRef.current.getVideoTracks().forEach((track) => {
      track.enabled = !track.enabled;
    });
    setCamEnabled((current) => !current);
  };

  const leaveCall = useCallback(async () => {
    if (messageId) {
      const updatedContent = JSON.stringify({
        type: "video_call_invite",
        status: "ended",
        timestamp: Date.now(),
      });
      await supabase.from("messages").update({ content: updatedContent }).eq("id", messageId);
    }

    clearCall();

    if (peerRef.current) {
      peerRef.current.destroy();
    }

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => track.stop());
    }

    localStreamRef.current = null;
    peerRef.current = null;
    callRef.current = null;
    connectingRef.current = false;

    navigate(-1);
  }, [clearCall, messageId, navigate]);

  return (
    <div className="medical-backdrop relative min-h-[100dvh] overflow-hidden px-4 py-4 md:px-6">
      <div className="mx-auto flex min-h-[calc(100dvh-2rem)] max-w-[96rem] flex-col gap-4">
        <div className="floating-pill flex items-center justify-between gap-4 rounded-[2rem] px-4 py-4">
          <button
            type="button"
            onClick={leaveCall}
            className="inline-flex items-center gap-2 rounded-full bg-white/78 px-4 py-3 text-sm font-semibold text-foreground transition-colors hover:bg-white"
          >
            <ArrowLeft className="h-4 w-4" weight="bold" />
            Sair da chamada
          </button>

          <div className="text-right">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[hsl(var(--primary-strong))]">
              {isConnected ? "ligação estabelecida" : isConnecting ? "a conectar" : "ligação parada"}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">{peerId || "A preparar sala..."}</p>
          </div>
        </div>

        <div className="grid flex-1 gap-4 xl:grid-cols-[1.15fr_0.85fr]">
          <div className="surface-shell flex min-h-[28rem] flex-col overflow-hidden">
            <div className="surface-core relative flex flex-1 items-center justify-center bg-[hsl(var(--panel))]">
              <video ref={remoteVideoRef} autoPlay playsInline className={`h-full w-full object-cover ${isConnected ? "opacity-100" : "opacity-0"}`} />

              {!isConnected ? (
                <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
                  <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-[hsl(var(--primary-soft))] text-[hsl(var(--primary-strong))]">
                    <SpinnerGap className="h-7 w-7 animate-spin" weight="bold" />
                  </div>
                  <p className="text-lg font-semibold tracking-[-0.03em] text-foreground">
                    {callerRole === "medico" ? "A aguardar entrada do paciente" : "A conectar à consulta"}
                  </p>
                  <p className="mt-3 max-w-[28rem] text-sm leading-6 text-muted-foreground">
                    Assim que a outra pessoa entrar na mesma sala, o vídeo remoto será apresentado aqui.
                  </p>
                </div>
              ) : null}

              {error && !isConnecting ? (
                <div className="absolute inset-x-4 bottom-4 rounded-[1.6rem] border border-[hsl(var(--destructive)/0.18)] bg-[hsl(var(--destructive)/0.06)] px-5 py-4">
                  <p className="text-sm font-semibold text-[hsl(var(--destructive))]">Ligação interrompida</p>
                  <p className="mt-1 text-sm text-muted-foreground">{error}</p>
                </div>
              ) : null}
            </div>
          </div>

          <div className="flex flex-col gap-4">
            <div className="surface-shell flex-1 overflow-hidden">
              <div className="surface-core flex h-full flex-col justify-between px-5 py-5">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[hsl(var(--primary-strong))]">self view</p>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">
                    Confirme se áudio e vídeo estão estáveis antes de avançar na consulta.
                  </p>
                </div>

                <div className="mt-5 overflow-hidden rounded-[1.75rem] border border-[hsl(var(--border))] bg-[hsl(var(--panel))]">
                  <video ref={localVideoRef} autoPlay playsInline muted className={`aspect-[4/3] w-full object-cover ${camEnabled ? "opacity-100" : "opacity-25"}`} />
                  {!camEnabled ? (
                    <div className="flex items-center justify-center gap-2 border-t border-[hsl(var(--border))] px-4 py-4 text-sm text-muted-foreground">
                      <VideoCameraSlash className="h-4 w-4" weight="bold" />
                      Câmara desligada
                    </div>
                  ) : null}
                </div>
              </div>
            </div>

            <div className="surface-shell">
              <div className="surface-core px-5 py-5">
                <p className="text-sm font-semibold tracking-[-0.02em] text-foreground">Controlo da chamada</p>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  Use os controlos abaixo para ajustar áudio, vídeo ou encerrar a sessão com segurança.
                </p>

                <div className="mt-5 grid grid-cols-3 gap-3">
                  <button
                    type="button"
                    onClick={toggleMic}
                    className={`rounded-[1.6rem] px-4 py-4 text-sm font-semibold transition-all duration-500 ease-luxe ${
                      micEnabled ? "bg-[hsl(var(--primary-soft))] text-[hsl(var(--primary-strong))]" : "bg-[hsl(var(--destructive)/0.12)] text-[hsl(var(--destructive))]"
                    }`}
                  >
                    <div className="flex flex-col items-center gap-2">
                      {micEnabled ? <Microphone className="h-5 w-5" weight="bold" /> : <MicrophoneSlash className="h-5 w-5" weight="bold" />}
                      {micEnabled ? "Microfone" : "Sem áudio"}
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={toggleCam}
                    className={`rounded-[1.6rem] px-4 py-4 text-sm font-semibold transition-all duration-500 ease-luxe ${
                      camEnabled ? "bg-[hsl(var(--primary-soft))] text-[hsl(var(--primary-strong))]" : "bg-[hsl(var(--destructive)/0.12)] text-[hsl(var(--destructive))]"
                    }`}
                  >
                    <div className="flex flex-col items-center gap-2">
                      <VideoCameraSlash className="h-5 w-5" weight="bold" />
                      {camEnabled ? "Vídeo" : "Sem vídeo"}
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={leaveCall}
                    className="rounded-[1.6rem] bg-[hsl(var(--destructive))] px-4 py-4 text-sm font-semibold text-white shadow-[0_20px_40px_-30px_hsl(var(--destructive)/0.7)] transition-all duration-500 ease-luxe hover:-translate-y-[1px]"
                  >
                    <div className="flex flex-col items-center gap-2">
                      <PhoneDisconnect className="h-5 w-5" weight="bold" />
                      Encerrar
                    </div>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VideoCall;
