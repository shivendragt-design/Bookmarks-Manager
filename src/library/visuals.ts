import { get, set } from "idb-keyval";

function frame(source: CanvasImageSource, width: number, height: number) {
  if (!width || !height || width * height > 20_000_000)
    throw Error("Choose a smaller image.");
  const scale = Math.min(1, 1440 / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  canvas.getContext("2d")!.drawImage(source, 0, 0, canvas.width, canvas.height);
  return {
    src: canvas.toDataURL("image/webp", 0.86),
    width: canvas.width,
    height: canvas.height,
  };
}

export async function localCover(file: File) {
  if (
    !/^image\/(png|jpeg|webp|avif|gif)$/.test(file.type) ||
    file.size > 10 * 1024 * 1024
  )
    throw Error("Choose a PNG, JPEG, WebP, AVIF or GIF under 10 MB.");
  const bitmap = await createImageBitmap(file);
  try {
    return frame(bitmap, bitmap.width, bitmap.height);
  } finally {
    bitmap.close();
  }
}

const clipKey = (url: string) => "clip:v1:" + url;
export async function streamSource(url: string) {
  const response = await fetch("/api/preview", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url, video: true }),
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) throw Error();
  const { src } = await response.json();
  if (typeof src !== "string" || !/^\/api\/preview\?play=[a-f0-9-]+$/.test(src))
    throw Error();
  return src;
}

export async function cacheClip(
  url: string,
  src: string,
  needsPoster: boolean,
) {
  if (!/^data:video\/(webm|mp4);base64,/.test(src)) throw Error();
  const image = needsPoster ? await videoFrame(src) : undefined;
  const motion = await set(clipKey(url), src).then(
    () => true,
    () => false,
  );
  return { image, motion };
}

export async function readClip(url: string, stream?: string) {
  if (stream) return streamSource(stream);
  const src = await get<string>(clipKey(url));
  if (src && /^data:video\/(webm|mp4);base64,/.test(src)) return src;
}

export async function videoFrame(src: string) {
  const video = document.createElement("video");
  video.preload = "auto";
  video.muted = true;
  video.playsInline = true;
  try {
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(reject, 5000);
      video.onloadeddata = () => {
        clearTimeout(timer);
        resolve();
      };
      video.onerror = () => {
        clearTimeout(timer);
        reject();
      };
      video.src = src;
    });
    return frame(video, video.videoWidth, video.videoHeight);
  } finally {
    video.removeAttribute("src");
    video.load();
  }
}
