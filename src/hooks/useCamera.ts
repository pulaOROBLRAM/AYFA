import { useCallback, useEffect, useRef, useState } from 'react';

export type CameraStatus = 'starting' | 'ready' | 'denied' | 'unsupported' | 'error' | 'disabled';

const MAX_SIDE = 1280;

const cameraSupported = () =>
  typeof navigator !== 'undefined' && typeof navigator.mediaDevices?.getUserMedia === 'function';

/**
 * Opens the front camera into a <video> and can grab a still from it.
 * The stream is stopped when the component unmounts, so the camera light
 * goes off as soon as the person leaves the capture step.
 */
export function useCamera(enabled = true) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [status, setStatus] = useState<CameraStatus>(() =>
    !enabled ? 'disabled' : cameraSupported() ? 'starting' : 'unsupported',
  );

  useEffect(() => {
    // Disabled: never ask for camera permission.
    if (!enabled || !cameraSupported()) return;

    let cancelled = false;
    let stream: MediaStream | null = null;
    const video = videoRef.current;

    navigator.mediaDevices
      .getUserMedia({
        video: { facingMode: 'user', width: { ideal: MAX_SIDE }, height: { ideal: MAX_SIDE } },
        audio: false,
      })
      .then(async (s) => {
        if (cancelled) {
          s.getTracks().forEach((track) => track.stop());
          return;
        }
        stream = s;
        if (video) {
          video.srcObject = s;
          await video.play().catch(() => undefined);
        }
        setStatus('ready');
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        const denied =
          error instanceof DOMException &&
          (error.name === 'NotAllowedError' || error.name === 'SecurityError');
        setStatus(denied ? 'denied' : 'error');
      });

    return () => {
      cancelled = true;
      stream?.getTracks().forEach((track) => track.stop());
      if (video) video.srcObject = null;
    };
  }, [enabled]);

  /** Grabs the current frame as a JPEG (un-mirrored, longest side ≤ 1280px). */
  const capture = useCallback(async (): Promise<Blob> => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0) throw new Error('The camera isn’t ready yet.');

    const scale = Math.min(1, MAX_SIDE / Math.max(video.videoWidth, video.videoHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Couldn’t capture the photo.');
    context.drawImage(video, 0, 0, canvas.width, canvas.height);

    return new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error('Couldn’t capture the photo.'))),
        'image/jpeg',
        0.92,
      ),
    );
  }, []);

  return { videoRef, status, capture };
}
