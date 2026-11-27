// Real Device Camera & Microphone Stream Utility
// Strictly accesses physical webcam & microphone devices without canvas mockups

export interface DeviceInfo {
  deviceId: string;
  label: string;
}

// Enumerate physical video input devices (webcams, front/rear cameras)
export async function getConnectedCameras(): Promise<DeviceInfo[]> {
  try {
    if (!navigator.mediaDevices?.enumerateDevices) return [];
    const devices = await navigator.mediaDevices.enumerateDevices();
    const videoDevices = devices.filter((d) => d.kind === "videoinput");
    return videoDevices.map((d, index) => ({
      deviceId: d.deviceId,
      label: d.label || `Camera ${index + 1} (${d.deviceId.slice(0, 5)}...)`,
    }));
  } catch (err) {
    console.warn("Unable to enumerate cameras:", err);
    return [];
  }
}

// Enumerate physical audio input devices (microphones)
export async function getConnectedMicrophones(): Promise<DeviceInfo[]> {
  try {
    if (!navigator.mediaDevices?.enumerateDevices) return [];
    const devices = await navigator.mediaDevices.enumerateDevices();
    const audioDevices = devices.filter((d) => d.kind === "audioinput");
    return audioDevices.map((d, index) => ({
      deviceId: d.deviceId,
      label: d.label || `Microphone ${index + 1}`,
    }));
  } catch (err) {
    console.warn("Unable to enumerate microphones:", err);
    return [];
  }
}

export async function getRealDeviceStream(options: {
  video: boolean;
  audio?: boolean;
  facingMode?: "user" | "environment";
  deviceId?: string;
}): Promise<MediaStream> {
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error("Camera and microphone access is not supported by this browser.");
  }

  const { video, audio = true, facingMode = "user", deviceId } = options;

  // 1. Try with preferred camera constraints
  if (video) {
    const videoConstraints: MediaTrackConstraints = deviceId
      ? { deviceId: { exact: deviceId } }
      : { facingMode: { ideal: facingMode } };

    // Attempt 1: HD 720p with echo cancellation
    try {
      return await navigator.mediaDevices.getUserMedia({
        video: { ...videoConstraints, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: audio ? { echoCancellation: true, noiseSuppression: true, autoGainControl: true } : false,
      });
    } catch (err1: any) {
      console.warn("HD video attempt failed, trying flexible constraints:", err1);
    }

    // Attempt 2: Flexible video constraints
    try {
      return await navigator.mediaDevices.getUserMedia({
        video: videoConstraints,
        audio: audio,
      });
    } catch (err2: any) {
      console.warn("Flexible video attempt failed, trying basic video:", err2);
    }

    // Attempt 3: Bare minimum real camera (video: true, audio: true)
    try {
      return await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: audio,
      });
    } catch (err3: any) {
      console.warn("Basic video+audio attempt failed, trying video only:", err3);
    }

    // Attempt 4: Video only (in case microphone is locked or missing)
    try {
      const vidOnlyStream = await navigator.mediaDevices.getUserMedia({ video: true });
      // If audio was wanted, try getting audio track separately
      if (audio) {
        try {
          const audStream = await navigator.mediaDevices.getUserMedia({ audio: true });
          audStream.getAudioTracks().forEach((track) => vidOnlyStream.addTrack(track));
        } catch {}
      }
      return vidOnlyStream;
    } catch (err4: any) {
      console.error("All real camera requests failed:", err4);
      if (err4.name === "NotAllowedError" || err4.name === "PermissionDeniedError") {
        throw new Error("Camera permission was denied. Please allow camera access in your browser address bar.");
      } else if (err4.name === "NotFoundError" || err4.name === "DevicesNotFoundError") {
        throw new Error("No physical camera device was detected on your system.");
      } else if (err4.name === "NotReadableError" || err4.name === "TrackStartError") {
        throw new Error("Camera is currently in use by another application or browser tab.");
      }
      throw err4;
    }
  }

  // Audio-only stream
  return await navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
    video: false,
  });
}
