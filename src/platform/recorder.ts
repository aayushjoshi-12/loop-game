import { fixWebmDuration } from './webmDuration';

/** Pick a MediaRecorder format this browser supports: WebM first, MP4 for Safari. */
export function pickVideoType(): { mime: string; ext: 'webm' | 'mp4' } | undefined {
  if (typeof MediaRecorder === 'undefined') return undefined;
  const options = [
    { mime: 'video/webm;codecs=vp9', ext: 'webm' as const },
    { mime: 'video/webm;codecs=vp8', ext: 'webm' as const },
    { mime: 'video/webm', ext: 'webm' as const },
    { mime: 'video/mp4', ext: 'mp4' as const },
  ];
  return options.find((o) => MediaRecorder.isTypeSupported(o.mime));
}

/**
 * Record `durationMs` of a canvas animation. `draw(ms)` paints the frame for time `ms`; it runs
 * on requestAnimationFrame, so recording takes real time. Resolves with the video blob.
 */
export function recordCanvas(
  canvas: HTMLCanvasElement,
  durationMs: number,
  draw: (ms: number) => void,
  onProgress?: (fraction: number) => void,
): Promise<{ blob: Blob; ext: 'webm' | 'mp4' }> {
  const type = pickVideoType();
  if (!type) return Promise.reject(new Error('This browser cannot record video.'));
  const stream = canvas.captureStream(30);
  const recorder = new MediaRecorder(stream, {
    mimeType: type.mime,
    videoBitsPerSecond: 6_000_000,
  });
  const chunks: Blob[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };
  return new Promise((resolve, reject) => {
    recorder.onstop = () => {
      stream.getTracks().forEach((tr) => tr.stop());
      const raw = new Blob(chunks, { type: type.mime });
      const fixed = type.ext === 'webm' ? fixWebmDuration(raw, durationMs) : Promise.resolve(raw);
      void fixed.then((blob) => resolve({ blob, ext: type.ext }), reject);
    };
    recorder.onerror = () => reject(new Error('Recording failed.'));
    draw(0);
    recorder.start(250);
    const t0 = performance.now();
    const tick = () => {
      const ms = performance.now() - t0;
      draw(Math.min(ms, durationMs));
      onProgress?.(Math.min(1, ms / durationMs));
      if (ms < durationMs) requestAnimationFrame(tick);
      else recorder.stop();
    };
    requestAnimationFrame(tick);
  });
}
