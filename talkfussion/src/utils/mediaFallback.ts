// Forwarding to real physical hardware camera utility
import { getRealDeviceStream, getConnectedCameras, getConnectedMicrophones } from "./realCamera";

export { getConnectedCameras, getConnectedMicrophones };

export async function getSafeMediaStream(
  constraints: MediaStreamConstraints,
  _userName?: string,
  _userAvatar?: string | null
): Promise<MediaStream> {
  const isVideo = Boolean(constraints.video);
  const facingMode = typeof constraints.video === "object" && (constraints.video as any)?.facingMode === "environment"
    ? "environment"
    : "user";

  return getRealDeviceStream({
    video: isVideo,
    audio: Boolean(constraints.audio),
    facingMode: facingMode,
  });
}
