import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ImagePlus } from "lucide-react";
import { readClip } from "./visuals";

export function CoverChoice({
  custom,
  change,
}: {
  custom: boolean;
  change: (file?: File) => Promise<void>;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function choose(file?: File) {
    setBusy(true);
    setError("");
    try {
      await change(file);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn’t save this cover.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <input
        ref={input}
        type="file"
        hidden
        aria-label="Cover image"
        accept="image/jpeg,image/webp,image/png,image/avif,image/gif"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) void choose(file);
        }}
      />
      <button
        type="button"
        className="f-btn"
        disabled={busy}
        onClick={() => input.current?.click()}
      >
        <ImagePlus />
        {busy ? "Saving…" : custom ? "Replace cover" : "Upload cover"}
      </button>
      {custom && (
        <button className="f-btn" disabled={busy} onClick={() => void choose()}>
          Remove cover
        </button>
      )}
      {error && (
        <span role="alert" className="f-error">
          {error}
        </span>
      )}
    </>
  );
}

export function HoverClip({ url, stream }: { url: string; stream?: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const video = ref.current!;
    const tile = video.closest("button")!;
    const motion = matchMedia(
      "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
    );
    let timer: number | undefined,
      generation = 0;
    function stop() {
      generation++;
      clearTimeout(timer);
      video.pause();
      video.removeAttribute("src");
      video.load();
      delete video.dataset.playing;
    }
    function enter(event: PointerEvent) {
      if (!motion.matches || event.pointerType !== "mouse") return;
      const id = ++generation;
      timer = window.setTimeout(async () => {
        const src = await readClip(url, stream).catch(() => undefined);
        if (!src || id !== generation || document.hidden) return;
        video.src = src;
        try {
          await video.play();
          if (id === generation) video.dataset.playing = "true";
        } catch {
          /* Keep the still. */
        }
      }, 180);
    }
    tile.addEventListener("pointerenter", enter);
    tile.addEventListener("pointerleave", stop);
    tile.addEventListener("click", stop);
    motion.addEventListener("change", stop);
    document.addEventListener("visibilitychange", stop);
    return () => {
      stop();
      tile.removeEventListener("pointerenter", enter);
      tile.removeEventListener("pointerleave", stop);
      tile.removeEventListener("click", stop);
      motion.removeEventListener("change", stop);
      document.removeEventListener("visibilitychange", stop);
    };
  }, [url, stream]);
  return (
    <video
      ref={ref}
      aria-hidden="true"
      className="hover-clip"
      muted
      playsInline
      loop
      preload="none"
    />
  );
}

export function VideoPlayer({
  url,
  stream,
  poster,
}: {
  url: string;
  stream?: string;
  poster?: string;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, retry] = useState(0);
  useEffect(() => {
    let active = true;
    const video = ref.current!;
    readClip(url, stream)
      .then((src) => {
        if (!active) return;
        if (!src) throw Error();
        video.src = src;
        if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
          void video.play().catch(() => {});
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
      video.pause();
      video.removeAttribute("src");
      video.load();
    };
  }, [url, stream, attempt]);
  return (
    <div className="video-stage">
      <video
        ref={ref}
        aria-label="Bookmark video"
        controls
        muted
        playsInline
        loop
        poster={poster}
        onError={() => setFailed(true)}
      />
      {failed && (
        <span role="status" className="f-meta">
          Video unavailable.{" "}
          <button
            className="f-btn"
            onClick={() => {
              setFailed(false);
              retry(attempt + 1);
            }}
          >
            Retry playback
          </button>
        </span>
      )}
    </div>
  );
}

export function AnimationPlayer({
  still,
  animation,
  alt,
}: {
  still: string;
  animation: string;
  alt: string;
}) {
  const [playing, setPlaying] = useState(
    () => !matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  return (
    <div className="video-stage">
      <Image
        unoptimized
        width={960}
        height={960}
        src={playing ? animation : still}
        alt={alt}
      />
      <button className="f-btn" onClick={() => setPlaying(!playing)}>
        {playing ? "Pause animation" : "Play animation"}
      </button>
    </div>
  );
}
