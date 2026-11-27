import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  Phone,
  PhoneOff,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Video,
  VideoOff,
  Maximize2,
  Minimize2,
  SwitchCamera,
  Monitor,
  MonitorOff,
  RefreshCw,
  Expand,
  Shrink,
  ShieldCheck,
  Radio,
  Camera,
  Check
} from "lucide-react";
import { callSoundEngine } from "../utils/callSounds";
import { getConnectedCameras, DeviceInfo } from "../utils/realCamera";

interface VoiceCallOverlayProps {
  callId: string;
  isIncoming: boolean;
  partnerName: string;
  partnerAvatar?: string | null;
  status: "ringing" | "connected" | "declined" | "ended";
  localStream: MediaStream | null;
  remoteStream: MediaStream | null;
  isVideo?: boolean;
  isScreenSharing?: boolean;
  onAccept: () => void;
  onDecline: () => void;
  onEnd: () => void;
  onToggleScreenShare?: () => void;
  onSwitchCamera?: () => void;
  onSelectCameraDevice?: (deviceId: string) => void;
}

export const VoiceCallOverlay: React.FC<VoiceCallOverlayProps> = ({
  callId,
  isIncoming,
  partnerName,
  partnerAvatar,
  status,
  localStream,
  remoteStream,
  isVideo = false,
  isScreenSharing = false,
  onAccept,
  onDecline,
  onEnd,
  onToggleScreenShare,
  onSwitchCamera,
  onSelectCameraDevice,
}) => {
  const [isMuted, setIsMuted] = useState(false);
  const [isCameraOff, setIsCameraOff] = useState(false);
  const [isSpeakerOn, setIsSpeakerOn] = useState(true);
  const [duration, setDuration] = useState(0);
  const [isSwapped, setIsSwapped] = useState(false);
  const [fitMode, setFitMode] = useState<"cover" | "contain">("cover");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [cameraDevices, setCameraDevices] = useState<DeviceInfo[]>([]);
  const [showDeviceMenu, setShowDeviceMenu] = useState(false);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>("");

  const containerRef = useRef<HTMLDivElement | null>(null);
  const remoteAudioRef = useRef<HTMLAudioElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const previewVideoRef = useRef<HTMLVideoElement | null>(null);

  // Discover connected physical hardware cameras
  useEffect(() => {
    getConnectedCameras().then((devs) => {
      setCameraDevices(devs);
      if (devs.length > 0 && !selectedDeviceId) {
        setSelectedDeviceId(devs[0].deviceId);
      }
    });
  }, []);

  // Read actual physical device camera track label
  const localCameraLabel = localStream?.getVideoTracks()[0]?.label || "Device Camera";

  // Bind remote media stream
  const bindRemoteStream = useCallback(() => {
    if (remoteVideoRef.current && remoteStream) {
      if (remoteVideoRef.current.srcObject !== remoteStream) {
        remoteVideoRef.current.srcObject = remoteStream;
      }
      remoteVideoRef.current.play().catch((err) => {
        console.warn("Remote video auto-play warning:", err);
      });
    }

    if (remoteAudioRef.current && remoteStream) {
      if (remoteAudioRef.current.srcObject !== remoteStream) {
        remoteAudioRef.current.srcObject = remoteStream;
      }
      remoteAudioRef.current.play().catch(() => {});
    }
  }, [remoteStream]);

  // Bind local media stream
  const bindLocalStream = useCallback(() => {
    if (localVideoRef.current && localStream) {
      if (localVideoRef.current.srcObject !== localStream) {
        localVideoRef.current.srcObject = localStream;
      }
      localVideoRef.current.play().catch((err) => {
        console.warn("Local video auto-play warning:", err);
      });
    }

    if (previewVideoRef.current && localStream) {
      if (previewVideoRef.current.srcObject !== localStream) {
        previewVideoRef.current.srcObject = localStream;
      }
      previewVideoRef.current.play().catch(() => {});
    }
  }, [localStream]);

  // Re-bind when streams or status change
  useEffect(() => {
    bindRemoteStream();
  }, [bindRemoteStream, status, isVideo]);

  useEffect(() => {
    bindLocalStream();
  }, [bindLocalStream, status, isVideo]);

  // Speaker toggle
  useEffect(() => {
    if (remoteAudioRef.current) {
      remoteAudioRef.current.muted = !isSpeakerOn;
      remoteAudioRef.current.volume = isSpeakerOn ? 1.0 : 0.0;
    }
    if (remoteVideoRef.current) {
      remoteVideoRef.current.muted = !isSpeakerOn;
      remoteVideoRef.current.volume = isSpeakerOn ? 1.0 : 0.0;
    }
  }, [isSpeakerOn]);

  // Sound effects
  useEffect(() => {
    if (status === "ringing") {
      if (isIncoming) {
        callSoundEngine.startIncomingRingtone();
      } else {
        callSoundEngine.startRingbackTone();
      }
    } else if (status === "connected") {
      callSoundEngine.stopAll();
    } else if (status === "declined" || status === "ended") {
      callSoundEngine.playCallEndTone();
    }

    return () => {
      callSoundEngine.stopAll();
    };
  }, [status, isIncoming]);

  // Call duration counter
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (status === "connected") {
      interval = setInterval(() => {
        setDuration((prev) => prev + 1);
      }, 1000);
    } else {
      setDuration(0);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [status]);

  const toggleMute = () => {
    if (localStream) {
      const audioTrack = localStream.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        setIsMuted(!audioTrack.enabled);
      }
    }
  };

  const toggleCamera = () => {
    if (localStream) {
      const videoTrack = localStream.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled;
        setIsCameraOff(!videoTrack.enabled);
      }
    }
  };

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen?.().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen?.().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  const handleAcceptClick = () => {
    if (remoteAudioRef.current) {
      remoteAudioRef.current.play().catch(() => {});
    }
    if (remoteVideoRef.current) {
      remoteVideoRef.current.play().catch(() => {});
    }
    onAccept();
  };

  const formatCallDuration = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const s = sec % 60;
    return `${mins}:${s.toString().padStart(2, "0")}`;
  };

  // Callback refs to attach stream as soon as elements appear in DOM
  const handleRemoteVideoRef = (el: HTMLVideoElement | null) => {
    remoteVideoRef.current = el;
    if (el && remoteStream) {
      el.srcObject = remoteStream;
      el.play().catch(() => {});
    }
  };

  const handleLocalVideoRef = (el: HTMLVideoElement | null) => {
    localVideoRef.current = el;
    if (el && localStream) {
      el.srcObject = localStream;
      el.play().catch(() => {});
    }
  };

  const handlePreviewVideoRef = (el: HTMLVideoElement | null) => {
    previewVideoRef.current = el;
    if (el && localStream) {
      el.srcObject = localStream;
      el.play().catch(() => {});
    }
  };

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-50 bg-slate-950/98 backdrop-blur-xl flex flex-col items-center justify-center p-2 sm:p-4 select-none"
    >
      {/* Hidden dedicated audio element for voice calls */}
      <audio
        ref={remoteAudioRef}
        autoPlay
        playsInline
        style={{
          position: "fixed",
          top: -9999,
          left: -9999,
          width: 1,
          height: 1,
          opacity: 0.01,
          pointerEvents: "none",
        }}
      />

      {/* ===================== VIDEO CALL MODE: CONNECTED ===================== */}
      {isVideo && status === "connected" ? (
        <div className="relative w-full max-w-6xl h-[92vh] bg-black rounded-3xl overflow-hidden shadow-2xl flex items-center justify-center border border-slate-800">
          {/* Main Stage Video (Normally Remote, or Local if swapped) */}
          <div className="relative w-full h-full flex items-center justify-center bg-slate-950">
            {!isSwapped ? (
              // Remote Stream on Main View
              remoteStream ? (
                <video
                  ref={handleRemoteVideoRef}
                  autoPlay
                  playsInline
                  className={`w-full h-full transition-all duration-300 ${
                    fitMode === "cover" ? "object-cover" : "object-contain"
                  }`}
                />
              ) : (
                <div className="flex flex-col items-center justify-center text-center p-6">
                  <div className="w-28 h-28 rounded-full bg-emerald-700/60 border-4 border-emerald-500/40 flex items-center justify-center text-4xl font-bold text-white mb-4 animate-pulse">
                    {partnerAvatar ? (
                      <img src={partnerAvatar} alt="" className="w-full h-full rounded-full object-cover" />
                    ) : (
                      partnerName.slice(0, 2).toUpperCase()
                    )}
                  </div>
                  <h3 className="text-xl font-bold text-white mb-1">{partnerName}</h3>
                  <p className="text-sm text-emerald-400 flex items-center gap-2">
                    <Radio size={16} className="animate-pulse" /> Connecting device video feed...
                  </p>
                </div>
              )
            ) : (
              // Local Stream on Main View (Swapped)
              <video
                ref={handleLocalVideoRef}
                autoPlay
                playsInline
                muted
                className={`w-full h-full transform -scale-x-100 ${fitMode === "cover" ? "object-cover" : "object-contain"} ${
                  isCameraOff ? "hidden" : ""
                }`}
              />
            )}

            {isSwapped && isCameraOff && (
              <div className="flex flex-col items-center justify-center text-slate-400">
                <VideoOff size={48} className="mb-2 text-slate-500" />
                <span className="text-sm font-medium">Device Camera is Paused</span>
              </div>
            )}
          </div>

          {/* Floating Picture-in-Picture (PiP) Window with Local Device Camera */}
          <div
            onClick={() => setIsSwapped(!isSwapped)}
            title="Click to swap views"
            className="absolute top-4 right-4 w-36 h-48 sm:w-52 sm:h-68 rounded-2xl overflow-hidden shadow-2xl border-2 border-white/30 bg-slate-900 z-30 cursor-pointer group hover:border-emerald-400 transition-all hover:scale-105"
          >
            {isSwapped ? (
              // Remote video in PiP
              remoteStream ? (
                <video
                  ref={handleRemoteVideoRef}
                  autoPlay
                  playsInline
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-white text-xs bg-slate-800">
                  {partnerName}
                </div>
              )
            ) : (
              // Local real device video in PiP
              <>
                <video
                  ref={handleLocalVideoRef}
                  autoPlay
                  playsInline
                  muted
                  className={`w-full h-full object-cover transform -scale-x-100 ${isCameraOff ? "hidden" : ""}`}
                />
                {isCameraOff && (
                  <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 text-xs bg-slate-900">
                    <VideoOff size={24} className="mb-1 text-slate-500" />
                    <span>Camera Off</span>
                  </div>
                )}
              </>
            )}

            <div className="absolute bottom-2 left-2 px-2 py-0.5 rounded-full bg-black/70 backdrop-blur-sm text-[10px] font-semibold text-white flex items-center gap-1">
              <span>{isSwapped ? partnerName : "You (Device Cam)"}</span>
              <RefreshCw size={10} className="text-slate-300 opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
          </div>

          {/* Top Bar HUD */}
          <div className="absolute top-4 left-4 flex items-center gap-3 px-4 py-2 rounded-2xl bg-black/60 backdrop-blur-md text-white z-20 border border-white/10 shadow-lg">
            <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <span className="font-bold text-sm tracking-wide">{partnerName}</span>
            <span className="text-xs text-emerald-400 font-mono font-semibold bg-emerald-950/70 px-2 py-0.5 rounded-md border border-emerald-800/40">
              {formatCallDuration(duration)}
            </span>
            <div className="hidden sm:flex items-center gap-1.5 text-[11px] text-slate-300 border-l border-white/20 pl-2 font-mono">
              <Camera size={13} className="text-emerald-400" />
              <span className="truncate max-w-[180px]">{localCameraLabel}</span>
            </div>
          </div>

          {/* Top Right Tool Bar (Fit, Fullscreen, Camera Switcher) */}
          <div className="absolute top-4 right-44 sm:right-60 flex items-center gap-2 z-20">
            {/* Camera Device Switcher (if multiple hardware cameras connected) */}
            {cameraDevices.length > 1 && onSelectCameraDevice && (
              <div className="relative">
                <button
                  onClick={() => setShowDeviceMenu(!showDeviceMenu)}
                  className="p-2.5 rounded-xl bg-black/60 backdrop-blur-md text-white hover:bg-black/80 transition-colors border border-white/10 cursor-pointer flex items-center gap-1.5 text-xs font-semibold"
                  title="Switch Physical Camera Device"
                >
                  <Camera size={16} className="text-emerald-400" />
                  <span className="hidden md:inline">Cameras</span>
                </button>

                {showDeviceMenu && (
                  <div className="absolute right-0 top-12 w-64 bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl p-2 z-50 text-xs">
                    <div className="px-3 py-1.5 text-[10px] uppercase font-bold text-slate-400 border-b border-slate-800">
                      Select Physical Camera
                    </div>
                    {cameraDevices.map((dev) => (
                      <button
                        key={dev.deviceId}
                        onClick={() => {
                          setSelectedDeviceId(dev.deviceId);
                          onSelectCameraDevice(dev.deviceId);
                          setShowDeviceMenu(false);
                        }}
                        className="w-full text-left px-3 py-2 rounded-xl hover:bg-slate-800 flex items-center justify-between text-white cursor-pointer mt-1"
                      >
                        <span className="truncate">{dev.label}</span>
                        {selectedDeviceId === dev.deviceId && <Check size={14} className="text-emerald-400 shrink-0" />}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            <button
              onClick={() => setFitMode(fitMode === "cover" ? "contain" : "cover")}
              className="p-2.5 rounded-xl bg-black/60 backdrop-blur-md text-white hover:bg-black/80 transition-colors border border-white/10 cursor-pointer"
              title={fitMode === "cover" ? "Switch to Contain (Full sensor)" : "Switch to Cover (Fill screen)"}
            >
              {fitMode === "cover" ? <Shrink size={16} /> : <Expand size={16} />}
            </button>
            <button
              onClick={toggleFullscreen}
              className="p-2.5 rounded-xl bg-black/60 backdrop-blur-md text-white hover:bg-black/80 transition-colors border border-white/10 cursor-pointer"
              title={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
            >
              {isFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
            </button>
          </div>

          {/* Floating In-Call Control Bar */}
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-3 sm:gap-4 px-6 py-3.5 rounded-full bg-slate-900/85 backdrop-blur-2xl border border-white/15 z-30 shadow-2xl">
            {/* Mic Mute */}
            <button
              onClick={toggleMute}
              className={`w-12 h-12 rounded-full flex items-center justify-center transition-all cursor-pointer ${
                isMuted
                  ? "bg-red-500 text-white shadow-lg shadow-red-500/30"
                  : "bg-white/15 text-white hover:bg-white/25 active:scale-95"
              }`}
              title={isMuted ? "Unmute Mic" : "Mute Mic"}
            >
              {isMuted ? <MicOff size={20} /> : <Mic size={20} />}
            </button>

            {/* Camera Pause */}
            <button
              onClick={toggleCamera}
              className={`w-12 h-12 rounded-full flex items-center justify-center transition-all cursor-pointer ${
                isCameraOff
                  ? "bg-red-500 text-white shadow-lg shadow-red-500/30"
                  : "bg-white/15 text-white hover:bg-white/25 active:scale-95"
              }`}
              title={isCameraOff ? "Resume Camera" : "Pause Camera"}
            >
              {isCameraOff ? <VideoOff size={20} /> : <Video size={20} />}
            </button>

            {/* Switch Camera (Front/Rear) */}
            {onSwitchCamera && (
              <button
                onClick={onSwitchCamera}
                className="w-12 h-12 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-all active:scale-95 cursor-pointer"
                title="Switch Camera (Front/Rear)"
              >
                <SwitchCamera size={20} />
              </button>
            )}

            {/* Screen Share */}
            {onToggleScreenShare && (
              <button
                onClick={onToggleScreenShare}
                className={`w-12 h-12 rounded-full flex items-center justify-center transition-all cursor-pointer ${
                  isScreenSharing
                    ? "bg-blue-600 text-white shadow-lg shadow-blue-500/30"
                    : "bg-white/15 text-white hover:bg-white/25 active:scale-95"
                }`}
                title={isScreenSharing ? "Stop Screen Share" : "Share Screen"}
              >
                {isScreenSharing ? <MonitorOff size={20} /> : <Monitor size={20} />}
              </button>
            )}

            {/* Speakerphone Toggle */}
            <button
              onClick={() => setIsSpeakerOn(!isSpeakerOn)}
              className={`w-12 h-12 rounded-full flex items-center justify-center transition-all cursor-pointer ${
                !isSpeakerOn
                  ? "bg-amber-500 text-white shadow-lg shadow-amber-500/30"
                  : "bg-white/15 text-white hover:bg-white/25 active:scale-95"
              }`}
              title={isSpeakerOn ? "Mute Speaker" : "Unmute Speaker"}
            >
              {isSpeakerOn ? <Volume2 size={20} /> : <VolumeX size={20} />}
            </button>

            {/* Hangup Button */}
            <button
              onClick={onEnd}
              className="w-14 h-14 rounded-full bg-red-600 hover:bg-red-700 text-white flex items-center justify-center transition-all active:scale-95 shadow-xl shadow-red-600/50 cursor-pointer ml-1"
              title="End Video Call"
            >
              <PhoneOff size={24} />
            </button>
          </div>
        </div>
      ) : isVideo && status === "ringing" && !isIncoming ? (
        /* ===================== VIDEO CALL MODE: OUTGOING RINGING WITH PREVIEW ===================== */
        <div className="relative w-full max-w-4xl h-[85vh] bg-slate-900 rounded-3xl overflow-hidden shadow-2xl flex items-center justify-center border border-slate-800">
          {/* Outgoing caller sees own physical device camera feed live while waiting for partner */}
          <video
            ref={handlePreviewVideoRef}
            autoPlay
            playsInline
            muted
            className="w-full h-full object-cover transform -scale-x-100"
          />

          {/* Frosted Calling Overlay */}
          <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-black/20 to-black/80 flex flex-col items-center justify-between p-8 z-10 pointer-events-none">
            {/* Header info */}
            <div className="flex flex-col items-center text-center mt-4 pointer-events-auto">
              <div className="w-24 h-24 rounded-full overflow-hidden bg-emerald-600 border-4 border-emerald-400/50 flex items-center justify-center text-3xl font-bold text-white shadow-2xl mb-3 animate-pulse">
                {partnerAvatar ? (
                  <img src={partnerAvatar} alt="" className="w-full h-full object-cover" />
                ) : (
                  partnerName.slice(0, 2).toUpperCase()
                )}
              </div>
              <h2 className="text-2xl font-bold text-white tracking-tight">{partnerName}</h2>
              <div className="flex items-center gap-2 mt-2 px-3.5 py-1.5 rounded-full bg-emerald-950/80 border border-emerald-500/40 text-emerald-300 text-xs font-semibold">
                <Camera size={14} className="text-emerald-400 animate-pulse" />
                <span>Live Device Camera · Calling {partnerName}...</span>
              </div>
            </div>

            {/* Bottom Controls while ringing */}
            <div className="flex items-center gap-6 mb-6 pointer-events-auto">
              <button
                onClick={toggleMute}
                className={`w-13 h-13 rounded-full flex items-center justify-center transition-all cursor-pointer ${
                  isMuted ? "bg-red-500 text-white" : "bg-white/20 text-white hover:bg-white/30"
                }`}
                title="Mute"
              >
                {isMuted ? <MicOff size={22} /> : <Mic size={22} />}
              </button>

              <button
                onClick={onEnd}
                className="w-16 h-16 rounded-full bg-red-600 hover:bg-red-700 text-white flex items-center justify-center transition-transform active:scale-95 shadow-xl shadow-red-600/40 cursor-pointer"
                title="Cancel Call"
              >
                <PhoneOff size={28} />
              </button>

              <button
                onClick={toggleCamera}
                className={`w-13 h-13 rounded-full flex items-center justify-center transition-all cursor-pointer ${
                  isCameraOff ? "bg-red-500 text-white" : "bg-white/20 text-white hover:bg-white/30"
                }`}
                title="Camera"
              >
                {isCameraOff ? <VideoOff size={22} /> : <Video size={22} />}
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* ===================== INCOMING VIDEO CALL OR STANDARD VOICE CALL ===================== */
        <div className="w-full max-w-sm flex flex-col items-center text-center text-white py-10 px-6 bg-slate-900/90 rounded-3xl border border-slate-800 shadow-2xl">
          {/* Calling Avatar with Glowing Ring */}
          <div className="relative mb-6">
            <div
              className={`w-28 h-28 rounded-full overflow-hidden flex items-center justify-center text-4xl font-bold shadow-2xl ring-4 ${
                isVideo
                  ? "bg-blue-600 ring-blue-500/40"
                  : "bg-emerald-600 ring-emerald-500/30"
              } animate-pulse`}
            >
              {partnerAvatar ? (
                <img src={partnerAvatar} alt="" className="w-full h-full object-cover" />
              ) : (
                <span>{partnerName.slice(0, 2).toUpperCase()}</span>
              )}
            </div>
            {status === "connected" && (
              <div className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-emerald-500 border-2 border-slate-950 flex items-center justify-center text-white">
                <Volume2 size={14} className="animate-pulse" />
              </div>
            )}
          </div>

          {/* Partner Name & Status */}
          <h2 className="text-2xl font-bold mb-1 tracking-tight">{partnerName}</h2>
          <p className="text-sm font-medium text-slate-400 mb-8 flex items-center justify-center gap-1.5">
            {isVideo ? <Video size={16} className="text-blue-400" /> : <Phone size={14} className="text-emerald-400" />}
            <span>
              {status === "ringing"
                ? isIncoming
                  ? isVideo ? "Incoming Device Video Call..." : "Incoming Voice Call..."
                  : isVideo ? "Starting Device Video Call..." : "Calling..."
                : status === "connected"
                ? `Connected · ${formatCallDuration(duration)}`
                : status === "declined"
                ? "Call Declined"
                : "Call Ended"}
            </span>
          </p>

          {/* Incoming Actions: Accept & Decline */}
          {isIncoming && status === "ringing" && (
            <div className="flex items-center gap-10 mt-4">
              <button
                onClick={onDecline}
                className="w-16 h-16 rounded-full bg-red-600 hover:bg-red-700 text-white flex items-center justify-center transition-transform active:scale-95 shadow-lg shadow-red-600/30 cursor-pointer"
                title="Decline"
              >
                <PhoneOff size={28} />
              </button>
              <button
                onClick={handleAcceptClick}
                className={`w-16 h-16 rounded-full ${
                  isVideo ? "bg-blue-600 hover:bg-blue-700 shadow-blue-600/40" : "bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/30"
                } text-white flex items-center justify-center transition-transform active:scale-95 shadow-xl animate-bounce cursor-pointer`}
                title={isVideo ? "Accept with Device Camera" : "Accept Voice Call"}
              >
                {isVideo ? <Video size={28} /> : <Phone size={28} />}
              </button>
            </div>
          )}

          {/* Outgoing Ringing Actions */}
          {!isIncoming && status === "ringing" && (
            <div className="flex justify-center mt-4">
              <button
                onClick={onEnd}
                className="w-16 h-16 rounded-full bg-red-600 hover:bg-red-700 text-white flex items-center justify-center transition-transform active:scale-95 shadow-lg shadow-red-600/30 cursor-pointer"
                title="End Call"
              >
                <PhoneOff size={28} />
              </button>
            </div>
          )}

          {/* Connected Voice In-Call Controls */}
          {status === "connected" && !isVideo && (
            <div className="flex items-center gap-6 mt-6">
              <div className="flex flex-col items-center gap-1.5">
                <button
                  onClick={toggleMute}
                  className={`w-14 h-14 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                    isMuted ? "bg-white text-slate-900" : "bg-white/10 text-white hover:bg-white/20"
                  }`}
                  title="Mute microphone"
                >
                  {isMuted ? <MicOff size={22} /> : <Mic size={22} />}
                </button>
                <span className="text-xs text-slate-400">{isMuted ? "Muted" : "Mute"}</span>
              </div>

              <div className="flex flex-col items-center gap-1.5">
                <button
                  onClick={() => setIsSpeakerOn(!isSpeakerOn)}
                  className={`w-14 h-14 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                    !isSpeakerOn ? "bg-white text-slate-900" : "bg-white/10 text-white hover:bg-white/20"
                  }`}
                  title="Speaker"
                >
                  {isSpeakerOn ? <Volume2 size={22} /> : <VolumeX size={22} />}
                </button>
                <span className="text-xs text-slate-400">Speaker</span>
              </div>

              <div className="flex flex-col items-center gap-1.5">
                <button
                  onClick={onEnd}
                  className="w-14 h-14 rounded-full bg-red-600 hover:bg-red-700 text-white flex items-center justify-center transition-transform active:scale-95 shadow-lg shadow-red-600/30 cursor-pointer"
                  title="End Call"
                >
                  <PhoneOff size={22} />
                </button>
                <span className="text-xs text-slate-400">End</span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
