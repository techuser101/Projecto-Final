import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowLeft, faMicrophone, faMicrophoneSlash, faPhoneSlash, faSpinner, faVideoSlash } from "@fortawesome/free-solid-svg-icons";
import Peer, { type MediaConnection } from "peerjs";

import { supabase } from "@/integrations/supabase/client";

const PEER_UNAVAILABLE_MAX_RETRIES = 30;

const VideoCall = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const roomParam = searchParams.get("room");
  const callerRole = searchParams.get("caller") || "unknown";

  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [micEnabled, setMicEnabled] = useState(true);
  const [camEnabled, setCamEnabled] = useState(true);
  const [callEnded, setCallEnded] = useState(false);

  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const peerRef = useRef<Peer | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const callRef = useRef<MediaConnection | null>(null);
  const connectingRef = useRef(false);
  const cleanupRef = useRef(new Set<() => void>());
  const retryCountRef = useRef(0);
  const mountedRef = useRef(true);

  const getPeerId = useCallback(() => {
    const room = roomParam || "default";
    return `sc-${room}-${callerRole}`.replace(/[^a-zA-Z0-9_-]/g, "_");
  }, [callerRole, roomParam]);

  const getTargetId = useCallback(() => {
    if (!roomParam) return null;
    const targetRole = callerRole === "medico" ? "paciente" : callerRole === "paciente" ? "medico" : null;
    if (!targetRole) return null;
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

  const stopLocalStream = useCallback(() => {
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => track.stop());
      localStreamRef.current = null;
    }
  }, []);

  const updateConsultationStatus = useCallback(async (status: string) => {
    if (!roomParam) return;
    try {
      await supabase.from("appointments").update({ consultation_status: status }).eq("id", roomParam);
    } catch {
      // non-critical
    }
  }, [roomParam]);

  const setupRemoteStream = useCallback((remoteStream: MediaStream) => {
    if (remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = remoteStream;
      remoteVideoRef.current.play().catch(() => {});
    }
  }, []);

  const destroyPeer = useCallback(() => {
    if (peerRef.current) {
      peerRef.current.destroy();
      peerRef.current = null;
    }
  }, []);

  const initPeer = useCallback(async () => {
    if (connectingRef.current && peerRef.current) return;
    connectingRef.current = true;
    setIsConnecting(true);
    setError(null);
    setCallEnded(false);
    clearCall();
    destroyPeer();
    stopLocalStream();

    let stream: MediaStream;

    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true,
      });
      localStreamRef.current = stream;
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
        localVideoRef.current.play().catch(() => {});
      }
    } catch {
      if (!mountedRef.current) return;
      setError("Não foi possível aceder à câmara ou ao microfone. Verifique as permissões do seu navegador.");
      setIsConnecting(false);
      connectingRef.current = false;
      return;
    }

    const peerIdValue = getPeerId();
    const targetId = getTargetId();

    try {
      const peer = new Peer(peerIdValue, {
        debug: 0,
        config: {
          iceServers: [
            { urls: "stun:stun.l.google.com:19302" },
            { urls: "stun:stun1.l.google.com:19302" },
            { urls: "stun:stun2.l.google.com:19302" },
            { urls: "stun:stun3.l.google.com:19302" },
            { urls: "stun:stun4.l.google.com:19302" },
            {
              urls: "turn:relay1.expressturn.com:3478",
              username: "efRT2T49ER9XKWCMSK",
              credential: "VO67EZCGOZS3pXK9",
            },
          ],
        },
      });

      peerRef.current = peer;

      peer.on("open", () => {
        retryCountRef.current = 0;
        if (!targetId) return;
        if (callerRole !== "paciente") return;

        const call = peer.call(targetId, stream);
        if (!call) return;

        call.on("stream", (remoteStream) => {
          setupRemoteStream(remoteStream);
          setIsConnected(true);
          setIsConnecting(false);
          updateConsultationStatus("in_progress");
        });

        call.on("close", () => {
          setIsConnected(false);
          setCallEnded(true);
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
          setupRemoteStream(remoteStream);
          setIsConnected(true);
          setIsConnecting(false);
          updateConsultationStatus("in_progress");
        });

        call.on("close", () => {
          setIsConnected(false);
          setCallEnded(true);
          if (remoteVideoRef.current) {
            remoteVideoRef.current.srcObject = null;
          }
        });

        call.on("error", (callError) => {
          console.error("VideoCall: incoming call error", callError);
        });

        callRef.current = call;
      });

      peer.on("error", (peerError) => {
        if (!mountedRef.current) return;
        console.error("VideoCall: peer error", peerError.type);

        if (peerError.type === "peer-unavailable") {
          retryCountRef.current += 1;
          if (retryCountRef.current > PEER_UNAVAILABLE_MAX_RETRIES) {
            setError("Não foi possível conectar. Confirme que a outra pessoa também está na chamada.");
            setIsConnecting(false);
            connectingRef.current = false;
            return;
          }
          setTimeout(() => {
            if (!mountedRef.current) return;
            const savedCallerRole = callerRole;
            if (savedCallerRole !== "paciente") return;
            connectingRef.current = false;
            destroyPeer();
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
    } catch (fatalError: unknown) {
      if (!mountedRef.current) return;
      console.error("VideoCall: fatal init error", fatalError);
      setError("Erro ao inicializar a chamada. Tente novamente.");
      setIsConnecting(false);
      connectingRef.current = false;
    }
  }, [clearCall, destroyPeer, getPeerId, getTargetId, setupRemoteStream, stopLocalStream, updateConsultationStatus, callerRole]);

  useEffect(() => {
    mountedRef.current = true;
    updateConsultationStatus("waiting");
    initPeer();

    return () => {
      mountedRef.current = false;
      connectingRef.current = false;
      clearCall();
      destroyPeer();
      stopLocalStream();
      updateConsultationStatus("completed");
    };
  }, [clearCall, destroyPeer, initPeer, stopLocalStream, updateConsultationStatus]);

  const toggleMic = () => {
    if (!localStreamRef.current) return;
    localStreamRef.current.getAudioTracks().forEach((track) => {
      track.enabled = !track.enabled;
    });
    setMicEnabled((current) => !current);
  };

  const toggleCam = () => {
    if (!localStreamRef.current) return;
    localStreamRef.current.getVideoTracks().forEach((track) => {
      track.enabled = !track.enabled;
    });
    setCamEnabled((current) => !current);
  };

  const leaveCall = useCallback(async () => {
    await updateConsultationStatus("completed");
    clearCall();
    destroyPeer();
    stopLocalStream();
    connectingRef.current = false;
    navigate(-1);
  }, [clearCall, destroyPeer, navigate, stopLocalStream, updateConsultationStatus]);

  const canRetry = !isConnecting && !isConnected && !callEnded;

  return (
    <div className="medical-backdrop relative min-h-[100dvh] overflow-hidden px-4 py-4 md:px-6">
      <div className="mx-auto flex min-h-[calc(100dvh-2rem)] max-w-[96rem] flex-col gap-4">
        <div className="floating-pill flex items-center justify-between gap-4 rounded-[2rem] px-4 py-4">
          <button
            type="button"
            onClick={leaveCall}
            className="inline-flex items-center gap-2 rounded-full bg-white/78 px-4 py-3 text-sm font-semibold text-foreground transition-colors hover:bg-white"
          >
            <FontAwesomeIcon icon={faArrowLeft} className="h-4 w-4" />
            Sair da chamada
          </button>

          <div className="text-right">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[hsl(var(--primary-strong))]">
              {callEnded ? "chamada encerrada" : isConnected ? "ligação estabelecida" : isConnecting ? "a conectar" : "ligação parada"}
            </p>
          </div>
        </div>

        <div className="grid flex-1 gap-4 xl:grid-cols-[1.15fr_0.85fr]">
          <div className="surface-shell flex min-h-[28rem] flex-col overflow-hidden">
            <div className="surface-core relative flex flex-1 items-center justify-center bg-[hsl(var(--panel))]">
              <video ref={remoteVideoRef} autoPlay playsInline className={`h-full w-full object-cover ${isConnected ? "opacity-100" : "opacity-0"}`} />

              {!isConnected ? (
                <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
                  {error ? (
                    <>
                      <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-red-50 text-red-500">
                        <FontAwesomeIcon icon={faVideoSlash} className="h-7 w-7" />
                      </div>
                      <p className="text-lg font-semibold tracking-[-0.03em] text-foreground">Ligação falhou</p>
                      <p className="mt-3 max-w-[28rem] text-sm leading-6 text-muted-foreground">{error}</p>
                      {canRetry && (
                        <button
                          type="button"
                          onClick={() => initPeer()}
                          className="mt-5 rounded-xl bg-[hsl(var(--primary))] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[hsl(var(--primary-strong))]"
                        >
                          Tentar novamente
                        </button>
                      )}
                    </>
                  ) : (
                    <>
                      <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-[hsl(var(--primary-soft))] text-[hsl(var(--primary-strong))]">
                        <FontAwesomeIcon icon={faSpinner} className="h-7 w-7 animate-spin" />
                      </div>
                      <p className="text-lg font-semibold tracking-[-0.03em] text-foreground">
                        {callerRole === "medico" ? "A aguardar entrada do paciente" : "A conectar à consulta"}
                      </p>
                      <p className="mt-3 max-w-[28rem] text-sm leading-6 text-muted-foreground">
                        {callerRole === "medico"
                          ? "Assim que o paciente entrar na sala, o vídeo será apresentado aqui."
                          : "A aguardar que o médico inicie a sessão."}
                      </p>
                    </>
                  )}
                </div>
              ) : null}

              {callEnded && (
                <div className="absolute inset-x-4 bottom-4 rounded-[1.6rem] border border-[hsl(var(--destructive)/0.18)] bg-[hsl(var(--destructive)/0.06)] px-5 py-4">
                  <p className="text-sm font-semibold text-[hsl(var(--destructive))]">Chamada encerrada</p>
                  <p className="mt-1 text-sm text-muted-foreground">A outra pessoa saiu da chamada.</p>
                </div>
              )}

              {error && isConnecting ? null : error && !callEnded ? (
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
                      <FontAwesomeIcon icon={faVideoSlash} className="h-4 w-4" />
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
                      {micEnabled ? <FontAwesomeIcon icon={faMicrophone} className="h-5 w-5" /> : <FontAwesomeIcon icon={faMicrophoneSlash} className="h-5 w-5" />}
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
                      <FontAwesomeIcon icon={faVideoSlash} className="h-5 w-5" />
                      {camEnabled ? "Vídeo" : "Sem vídeo"}
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={leaveCall}
                    className="rounded-[1.6rem] bg-[hsl(var(--destructive))] px-4 py-4 text-sm font-semibold text-white shadow-[0_20px_40px_-30px_hsl(var(--destructive)/0.7)] transition-all duration-500 ease-luxe hover:-translate-y-[1px]"
                  >
                    <div className="flex flex-col items-center gap-2">
                      <FontAwesomeIcon icon={faPhoneSlash} className="h-5 w-5" />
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
