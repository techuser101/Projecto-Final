import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowLeft, faMicrophone, faMicrophoneSlash, faPhoneSlash, faSpinner, faVideoSlash } from "@fortawesome/free-solid-svg-icons";

import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

const TURN_URL = import.meta.env.VITE_TURN_URL as string | undefined;
const TURN_USERNAME = import.meta.env.VITE_TURN_USERNAME as string | undefined;
const TURN_CREDENTIAL = import.meta.env.VITE_TURN_CREDENTIAL as string | undefined;

const ICE_SERVERS: RTCConfiguration = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
    { urls: "stun:stun2.l.google.com:19302" },
    { urls: "stun:stun3.l.google.com:19302" },
    { urls: "stun:stun4.l.google.com:19302" },
    ...(TURN_URL && TURN_USERNAME && TURN_CREDENTIAL
      ? [{ urls: TURN_URL, username: TURN_USERNAME, credential: TURN_CREDENTIAL }]
      : []),
  ],
};

const SIGNAL_MAX_RETRIES = 30;
const SIGNAL_RETRY_MS = 2000;
const CHANNEL_NAME_PREFIX = "video-room";

type SignalPayload =
  | { type: "offer"; sdp: string }
  | { type: "answer"; sdp: string }
  | { type: "ice-candidate"; candidate: string }
  | { type: "ready" }
  | { type: "peer-left" };

const getMediaStream = async (): Promise<MediaStream> => {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { width: { ideal: 1280 }, height: { ideal: 720 } },
      audio: true,
    });

    const videoTrack = stream.getVideoTracks()[0];
    if (videoTrack && !videoTrack.muted) {
      console.log("✅ Got real camera stream");
      return stream;
    }

    stream.getTracks().forEach(t => t.stop());
    console.warn("⚠️ Camera muted, falling back to screen capture for testing");
    throw new Error("camera-muted");

  } catch {
    console.warn("📺 Using screen capture as camera fallback");

    const screenStream = await navigator.mediaDevices.getDisplayMedia({
      video: { width: 1280, height: 720 },
      audio: true,
    });

    try {
      const micStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      const audioTrack = micStream.getAudioTracks()[0];
      if (audioTrack) screenStream.addTrack(audioTrack);
    } catch {
      // mic already in use, skip
    }

    return screenStream;
  }
};

const VideoCall = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { role: userRole } = useAuth();

  const roomParam = searchParams.get("room");
  const callerRoleParam = searchParams.get("caller");
  const callerRole = (callerRoleParam === "medico" || callerRoleParam === "paciente")
    ? callerRoleParam
    : userRole === "medico" ? "medico" : "paciente";

  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [micEnabled, setMicEnabled] = useState(true);
  const [camEnabled, setCamEnabled] = useState(true);
  const [callEnded, setCallEnded] = useState(false);
  const [remoteTrackMuted, setRemoteTrackMuted] = useState(false);

  const callStartTimeRef = useRef(Date.now());

  const attachStream = async (videoEl: HTMLVideoElement, stream: MediaStream, isLocal: boolean) => {
    videoEl.srcObject = stream;
    videoEl.muted = isLocal;

    try {
      await videoEl.play();
    } catch (e) {
      console.error("play() failed:", e);
    }

    if ("requestVideoFrameCallback" in videoEl) {
      const videoWithFrameCallback = videoEl as HTMLVideoElement & {
        requestVideoFrameCallback: (
          callback: (now: number, metadata: { width: number; height: number }) => void,
        ) => void;
      };
      videoWithFrameCallback.requestVideoFrameCallback((_now, meta) => {
        console.log(`First ${isLocal ? "local" : "remote"} video frame received!`, meta.width, "x", meta.height);
      });
    }
  };

  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const remoteAudioRef = useRef<HTMLAudioElement>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const remoteStreamRef = useRef<MediaStream | null>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const mountedRef = useRef(true);
  const retryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const answerReceivedRef = useRef(false);
  const offerSdpRef = useRef<string | null>(null);
  const answeredRef = useRef(false);
  const pendingIceCandidatesRef = useRef<string[]>([]);
  const reconnectCountRef = useRef(0);
  const MAX_RECONNECTS = 3;
  const connectionStateRef = useRef<string>("new");

  const getChannelName = useCallback(() => {
    const room = roomParam || "default";
    return `${CHANNEL_NAME_PREFIX}-${room}`;
  }, [roomParam]);

  const stopLocalStream = useCallback(() => {
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => track.stop());
      localStreamRef.current = null;
    }
  }, []);

  const closePeerConnection = useCallback(() => {
    if (pcRef.current) {
      pcRef.current.close();
      pcRef.current = null;
    }
    answerReceivedRef.current = false;
    answeredRef.current = false;
    offerSdpRef.current = null;
    pendingIceCandidatesRef.current = [];
    remoteStreamRef.current = null;
  }, []);

  const unsubscribeChannel = useCallback(() => {
    if (retryTimerRef.current) {
      clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }
    if (channelRef.current) {
      supabase.removeChannel(channelRef.current);
      channelRef.current = null;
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

  const sendSignal = useCallback((payload: SignalPayload) => {
    if (!channelRef.current) {
      console.log("🖐️ [VideoCall] sendSignal skipped — no channel");
      return;
    }
    console.log("📤 [VideoCall] sendSignal", payload.type, payload);
    channelRef.current.send({
      type: "broadcast",
      event: "signal",
      payload,
    });
  }, []);

  const handleIceCandidate = useCallback((event: RTCPeerConnectionIceEvent) => {
    if (event.candidate) {
      console.log("🧊 [VideoCall] onicecandidate", event.candidate.type, event.candidate.address ?? event.candidate.ip, event.candidate.protocol);
      sendSignal({ type: "ice-candidate", candidate: JSON.stringify(event.candidate.toJSON()) });
    } else {
      console.log("🧊 [VideoCall] onicecandidate — gathering complete");
    }
  }, [sendSignal]);

  const handleTrack = useCallback((event: RTCTrackEvent) => {
    console.log("🎥 [VideoCall] ontrack", event.track.kind, event.track.id, "muted:", event.track.muted, "readyState:", event.track.readyState);

    if (event.track.kind === "audio") {
      const audioStream = new MediaStream([event.track]);
      if (remoteAudioRef.current) {
        remoteAudioRef.current.srcObject = audioStream;
        remoteAudioRef.current.play().catch((err) => {
          console.warn("🔊 [VideoCall] audio play failed:", err.message);
        });
      }
    }

    if (event.track.kind === "video") {
      event.track.onmute = () => {
        console.warn("Remote track muted — camera likely in use by another tab");
        setRemoteTrackMuted(true);
      };
      event.track.onunmute = () => {
        setRemoteTrackMuted(false);
      };

      if (!remoteStreamRef.current) {
        remoteStreamRef.current = new MediaStream();
      }
      remoteStreamRef.current.addTrack(event.track);
      if (remoteVideoRef.current) {
        attachStream(remoteVideoRef.current, remoteStreamRef.current, false);
        setTimeout(() => {
          const v = remoteVideoRef.current;
          if (v) {
            const r = v.getBoundingClientRect();
            console.log("🎥 [VideoCall] video dims — offset:", v.offsetWidth+"x"+v.offsetHeight, "client:", v.clientWidth+"x"+v.clientHeight, "rect:", Math.round(r.width)+"x"+Math.round(r.height), "top:", Math.round(r.top), "left:", Math.round(r.left));
          }
        }, 2000);
      }
    }
  }, []);

  const handleConnectionStateChange = useCallback(() => {
    const pc = pcRef.current;
    if (!pc) return;
    connectionStateRef.current = pc.connectionState;
    console.log("🔌 [VideoCall] connectionState:", pc.connectionState);
    if (pc.connectionState === "connected") {
      setIsConnected(true);
      setIsConnecting(false);
      updateConsultationStatus("in_progress");
    } else if (pc.connectionState === "disconnected" || pc.connectionState === "failed") {
      setIsConnected(false);
      setCallEnded(true);
      if (remoteVideoRef.current) {
        remoteVideoRef.current.srcObject = null;
      }
    }
  }, [updateConsultationStatus]);

  const flushPendingIceCandidates = useCallback(() => {
    const pc = pcRef.current;
    if (!pc || !pc.remoteDescription) return;
    const pending = pendingIceCandidatesRef.current;
    pendingIceCandidatesRef.current = [];
    for (const candidateStr of pending) {
      try {
        const init = JSON.parse(candidateStr) as RTCIceCandidateInit;
        const c = new RTCIceCandidate(init);
        console.log("🧊 [VideoCall] flush addIceCandidate:", c.type ?? "?", c.address ?? c.ip ?? "?", c.protocol ?? "?");
        pc.addIceCandidate(c).catch((err) => {
          console.warn("🧊 [VideoCall] flush addIceCandidate error:", err);
        });
      } catch (e) {
        console.warn("🧊 [VideoCall] parse error:", e);
      }
    }
  }, []);

  const handleIceCandidateSignal = useCallback((candidateStr: string) => {
    const pc = pcRef.current;
    if (pc && pc.remoteDescription) {
      try {
        const init = JSON.parse(candidateStr) as RTCIceCandidateInit;
        const c = new RTCIceCandidate(init);
        console.log("🧊 [VideoCall] addIceCandidate:", c.type ?? "?", c.address ?? c.ip ?? "?", c.protocol ?? "?");
        pc.addIceCandidate(c).catch((err) => {
          console.warn("🧊 [VideoCall] addIceCandidate error:", err);
        });
      } catch (e) {
        console.warn("🧊 [VideoCall] parse error:", e);
      }
    } else {
      console.log("🧊 [VideoCall] buffer ice-candidate —", pc ? "no remoteDescription" : "no PC");
      pendingIceCandidatesRef.current.push(candidateStr);
    }
  }, []);

  const setupPeerConnection = useCallback(() => {
    const pc = new RTCPeerConnection(ICE_SERVERS);
    pcRef.current = pc;

    if (localStreamRef.current) {
      for (const track of localStreamRef.current.getTracks()) {
        pc.addTrack(track, localStreamRef.current);
      }
    }

    pc.onicecandidate = handleIceCandidate;
    pc.ontrack = handleTrack;
    pc.onconnectionstatechange = handleConnectionStateChange;
    pc.oniceconnectionstatechange = () => console.log("🔌 [VideoCall] iceConnectionState:", pc.iceConnectionState);
    pc.onsignalingstatechange = () => console.log("🔌 [VideoCall] signalingState:", pc.signalingState);

    return pc;
  }, [handleIceCandidate, handleTrack, handleConnectionStateChange]);

  const handleOffer = useCallback(async (sdp: string) => {
    if (!mountedRef.current || callerRole !== "medico") return;
    if (answeredRef.current) return;

    answeredRef.current = true;
    const pc = setupPeerConnection();
    try {
      const offer = JSON.parse(sdp) as RTCSessionDescriptionInit;
      await pc.setRemoteDescription(new RTCSessionDescription(offer));
      flushPendingIceCandidates();
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      sendSignal({ type: "answer", sdp: JSON.stringify(answer) });
    } catch (err) {
      console.error("VideoCall: handleOffer failed", err);
      answeredRef.current = false;
      pc.close();
      pcRef.current = null;
    }
  }, [callerRole, setupPeerConnection, sendSignal, flushPendingIceCandidates]);

  const handleAnswer = useCallback(async (sdp: string) => {
    if (!mountedRef.current || callerRole !== "paciente") return;
    if (answerReceivedRef.current) return;

    const pc = pcRef.current;
    if (!pc) return;

    try {
      const answer = JSON.parse(sdp) as RTCSessionDescriptionInit;
      await pc.setRemoteDescription(new RTCSessionDescription(answer));
      flushPendingIceCandidates();
      answerReceivedRef.current = true;
      if (retryTimerRef.current) {
        clearTimeout(retryTimerRef.current);
        retryTimerRef.current = null;
      }
    } catch (err) {
      console.error("VideoCall: handleAnswer failed", err);
    }
  }, [callerRole, flushPendingIceCandidates]);

  const startRetrying = useCallback(() => {
    let retries = 0;

    const attempt = () => {
      if (!mountedRef.current) return;
      if (answerReceivedRef.current) return;

      if (offerSdpRef.current) {
        sendSignal({ type: "offer", sdp: offerSdpRef.current });
      }

      retries += 1;
      if (retries > SIGNAL_MAX_RETRIES) {
        setError("Não foi possível conectar. Confirme que a outra pessoa também está na chamada.");
        setIsConnecting(false);
        return;
      }

      retryTimerRef.current = setTimeout(attempt, SIGNAL_RETRY_MS);
    };

    retryTimerRef.current = setTimeout(attempt, 500);
  }, [sendSignal]);

  const initCall = useCallback(async () => {
    unsubscribeChannel();
    closePeerConnection();
    stopLocalStream();

    setIsConnecting(true);
    setError(null);
    setCallEnded(false);

    let stream: MediaStream;
    try {
      stream = await getMediaStream();
      localStreamRef.current = stream;
      if (localVideoRef.current) {
        attachStream(localVideoRef.current, stream, true);
      }
      const videoTrack = stream.getVideoTracks()[0];
      console.log("📷 [VideoCall] local video track — label:", videoTrack?.label, "muted:", videoTrack?.muted, "enabled:", videoTrack?.enabled, "readyState:", videoTrack?.readyState);
      if (videoTrack) {
        videoTrack.enabled = true;
      }
      setTimeout(() => {
        const lv = localVideoRef.current;
        if (lv) {
          const rr = lv.getBoundingClientRect();
          console.log("📷 [VideoCall] local video dims — offset:", lv.offsetWidth+"x"+lv.offsetHeight, "rect:", Math.round(rr.width)+"x"+Math.round(rr.height), "paused:", lv.paused, "srcObject:", !!lv.srcObject, "stream tracks:", stream.getTracks().map(t=>t.kind));
        }
      }, 1000);
    } catch {
      if (!mountedRef.current) return;
      setError("Não foi possível aceder à câmara ou ao microfone. Verifique as permissões do seu navegador.");
      setIsConnecting(false);
      return;
    }

    const channelName = getChannelName();
    console.log("📡 [VideoCall] creating channel:", channelName, "role:", callerRole);
    const channel = supabase.channel(channelName, {
      config: { broadcast: { self: true } },
    });
    channelRef.current = channel;

    channel.on("broadcast", { event: "signal" }, (msg) => {
      if (!mountedRef.current) return;
      const payload = msg.payload as SignalPayload;
      console.log("📩 [VideoCall] received", payload.type, payload);

      switch (payload.type) {
        case "offer":
          handleOffer(payload.sdp);
          break;
        case "answer":
          handleAnswer(payload.sdp);
          break;
        case "ice-candidate":
          handleIceCandidateSignal(payload.candidate);
          break;
        case "ready":
          break;
        case "peer-left":
          if (connectionStateRef.current !== "connected") {
            console.warn("Ignoring peer-left — was never fully connected");
            return;
          }
          if (Date.now() - callStartTimeRef.current < 5000) {
            console.warn("Ignoring early peer-left — likely HMR artifact");
            return;
          }
          setIsConnected(false);
          setCallEnded(true);
          if (remoteVideoRef.current) {
            remoteVideoRef.current.srcObject = null;
          }
          break;
      }
    });

    channel.subscribe((status) => {
      if (!mountedRef.current) return;
      console.log("📡 [VideoCall] subscribe status:", status);

      if (status === "CLOSED") {
        if (reconnectCountRef.current >= MAX_RECONNECTS) {
          console.warn("Max reconnects reached, stopping");
          setIsConnected(false);
          setCallEnded(true);
          return;
        }
        reconnectCountRef.current += 1;
      }

      if (status === "SUBSCRIBED") {
        if (callerRole === "medico") {
          console.log("🖐️ [VideoCall] doctor subscribed, sending ready");
          sendSignal({ type: "ready" });
        }

        if (callerRole === "paciente") {
          console.log("🖐️ [VideoCall] patient subscribed, creating offer");
          const pc = setupPeerConnection();
          pc.createOffer().then((offer) => {
            return pc.setLocalDescription(offer).then(() => {
              offerSdpRef.current = JSON.stringify(offer);
              console.log("🖐️ [VideoCall] offer created, starting retry");
              startRetrying();
            });
          }).catch((err) => {
            console.error("🖐️ [VideoCall] createOffer failed", err);
            pc.close();
            pcRef.current = null;
            setError("Erro ao iniciar a chamada. Tente novamente.");
            setIsConnecting(false);
          });
        }
      }
    });
  }, [
    getChannelName, callerRole, handleOffer, handleAnswer,
    handleIceCandidateSignal, setupPeerConnection, startRetrying,
    unsubscribeChannel, closePeerConnection, stopLocalStream, sendSignal,
  ]);

  const startedRef = useRef(false);

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    mountedRef.current = true;
    updateConsultationStatus("waiting");
    initCall();

    return () => {
      startedRef.current = false;
      mountedRef.current = false;
      unsubscribeChannel();
      closePeerConnection();
      stopLocalStream();
      updateConsultationStatus("completed");
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
    sendSignal({ type: "peer-left" });
    await updateConsultationStatus("completed");
    unsubscribeChannel();
    closePeerConnection();
    stopLocalStream();
    navigate(-1);
  }, [unsubscribeChannel, closePeerConnection, navigate, stopLocalStream, updateConsultationStatus, sendSignal]);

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
              <video ref={remoteVideoRef} autoPlay playsInline muted className={`h-full w-full object-cover ${isConnected ? "opacity-100" : "opacity-0"}`} />
              <audio ref={remoteAudioRef} autoPlay />

              {import.meta.env.DEV && (
                <div className="absolute top-2 left-2 z-50 rounded bg-black/70 px-2 py-1 text-xs text-white">
                  {remoteTrackMuted ? "⚠️ Camera muted (same machine?)" : "✅ Video active"}
                </div>
              )}

              {remoteTrackMuted && (
                <div className="absolute inset-0 flex items-center justify-center bg-slate-900">
                  <div className="text-center text-white">
                    <p className="text-sm font-medium">Câmera indisponível</p>
                    <p className="mt-1 text-xs text-white/60">
                      O outro participante pode estar a usar a mesma câmera noutro separador.
                    </p>
                  </div>
                </div>
              )}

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
                          onClick={() => initCall()}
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
