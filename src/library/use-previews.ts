import { getMany, update as write } from "idb-keyval";
import { useEffect, useRef, useState } from "react";
import { cacheClip, localCover, streamSource, videoFrame } from "./visuals";
import { previewPreference, xPost } from "../preview-source";
import type { Bookmark } from "./data";

export type Metadata = {
  title?: string;
  site?: string;
  author?: string;
  description?: string;
  image?: { animation?: string; src: string; width: number; height: number };
  original?: Metadata["image"];
  custom?: boolean;
  motion?: boolean;
  stream?: string;
  hoverStream?: string;
  mediaChecked?: boolean;
  platformChecked?: boolean;
  resolved?: string;
  snapshot?: boolean;
};
export type PreviewState = { data?: Metadata; status?: "loading" | "failed" };
function valid(data: Metadata) {
  if (!data || typeof data !== "object") return false;

  return (
    [data.title, data.site, data.author, data.description].every(
      (value) => value === undefined || typeof value === "string",
    ) &&
    [data.stream, data.hoverStream].every(
      (source) =>
        source === undefined ||
        (typeof source === "string" && /^https?:\/\//.test(source)),
    ) &&
    [data.image, data.original].every(
      (image) =>
        !image ||
        ((image.animation === undefined ||
          /^data:image\/(gif|webp);base64,[A-Za-z0-9+/]+=*$/.test(
            image.animation,
          )) &&
          typeof image.src === "string" &&
          /^data:image\/(?:webp|png);base64,[A-Za-z0-9+/]+=*$/.test(
            image.src,
          ) &&
          Number.isInteger(image.width) &&
          Number.isInteger(image.height)),
    )
  );
}
const key = (url: string) => "preview:v1:" + url;

export function usePreviews(items: Bookmark[]) {
  const [previews, update] = useState<Map<string, PreviewState>>(new Map());
  const [progress, setProgress] = useState("");
  const [running, setRunning] = useState(false);
  const stopped = useRef(false);
  const currentUrls = useRef(new Set<string>());
  const timers = useRef(new Map<string, number>());
  const latest = useRef(previews);
  useEffect(() => {
    latest.current = previews;
  }, [previews]);
  useEffect(() => {
    const queue = timers.current;
    return () => {
      for (const timer of queue.values()) clearTimeout(timer);
      queue.clear();
      stopped.current = true;
      currentUrls.current.clear();
    };
  }, []);
  useEffect(() => {
    const saved = new Set(items.map((item) => item.url));
    currentUrls.current = saved;
    for (const [url, timer] of timers.current)
      if (!saved.has(url)) {
        clearTimeout(timer);
        timers.current.delete(url);
      }
  }, [items]);
  const channel = useRef<BroadcastChannel | null>(null);
  const loading = useRef(new Set<string>());
  const restored = useRef(new Set<string>());
  useEffect(() => {
    let active = true;
    const urls = [...new Set(items.map((item) => item.url))].filter(
      (url) => !restored.current.has(url),
    );
    async function restore() {
      if (!urls.length) return;
      try {
        const data = await getMany<Metadata>(urls.map(key));
        if (!active) return;
        urls.forEach((url) => restored.current.add(url));
        update((prev) => {
          const next = new Map(prev);
          data.forEach((value, i) => {
            if (value && valid(value) && !prev.has(urls[i]))
              next.set(urls[i], { data: value });
          });
          return next;
        });
      } catch {
        /* IndexedDB is optional. */
      }
    }
    void restore();
    return () => {
      active = false;
    };
  }, [items]);
  useEffect(() => {
    if (typeof BroadcastChannel !== "undefined") {
      channel.current = new BroadcastChannel("bookmark-previews");
      channel.current.onmessage = ({ data }) => {
        if (typeof data?.url === "string" && valid(data.value))
          update((prev) => new Map(prev).set(data.url, { data: data.value }));
      };
    }
    return () => {
      channel.current?.close();
      channel.current = null;
    };
  }, []);
  function publish(url: string, value: Metadata) {
    update((prev) => new Map(prev).set(url, { data: value }));
    channel.current?.postMessage({ url, value });
  }
  function cancelRetry(url: string) {
    clearTimeout(timers.current.get(url));
    timers.current.delete(url);
  }
  async function changeCover(url: string, file?: File) {
    cancelRetry(url);
    const image = file ? await localCover(file) : undefined;
    let next: Metadata = {};
    await write<Metadata>(key(url), (stored) => {
      const data =
        stored && valid(stored)
          ? stored
          : (latest.current.get(url)?.data ?? {});
      const original = data.custom ? data.original : data.image;
      next = {
        ...data,
        custom: !!image,
        image: image ?? original,
        original: image ? original : undefined,
      };
      return next;
    });
    publish(url, next);
  }
  async function fetchPreview(url: string, automatic = false) {
    cancelRetry(url);
    if (latest.current.get(url)?.data?.custom) return true;
    if (loading.current.has(url)) return;
    loading.current.add(url);
    function mark(status: PreviewState["status"]) {
      update((prev) =>
        new Map(prev).set(url, { data: prev.get(url)?.data, status }),
      );
    }
    mark("loading");
    try {
      const target = new URL(url);
      if (target.username || target.password) throw Error();
      target.hash = "";
      const response = await fetch("/api/preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: target.href }),
        signal: AbortSignal.timeout(13000),
      });
      if (!response.ok) throw Error();
      const { clip, ...value } = await response.json();
      if (!valid(value)) throw Error();
      if (typeof clip === "string") {
        const cached = await cacheClip(url, clip, !value.image).catch(
          () => undefined,
        );
        value.motion = cached?.motion;
        value.image ??= cached?.image;
      }
      const previous = latest.current.get(url)?.data;
      value.mediaChecked = true;
      value.platformChecked = true;
      if (value.stream) {
        value.motion = true;
        value.image ??=
          previous?.image ??
          (await streamSource(value.stream)
            .then(videoFrame)
            .catch(() => undefined));
      }
      if (
        (!value.image && previous?.image) ||
        (previous?.motion && !value.motion) ||
        (previous?.image?.animation && !value.image?.animation && !value.motion)
      )
        throw Error();
      let next: Metadata = value;
      await write<Metadata>(key(url), (stored) => {
        if (
          stored &&
          valid(stored) &&
          (stored.custom || (stored.image && !value.image))
        )
          next = stored;
        return next;
      }).catch(() => {});
      publish(url, next);
      if (next.image) return true;
    } catch {
      mark("failed");
    } finally {
      loading.current.delete(url);
    }
    if (automatic && currentUrls.current.has(url)) {
      const timer = window.setTimeout(() => {
        timers.current.delete(url);
        try {
          if (
            currentUrls.current.has(url) &&
            !latest.current.get(url)?.data?.image &&
            localStorage.getItem(previewPreference(new URL(url))) === "true"
          )
            void fetchPreview(url);
        } catch {
          /* Consent cannot be confirmed. */
        }
      }, 5000);
      timers.current.set(url, timer);
    }
    return false;
  }
  const missing = [...new Set(items.map((b) => b.url))].filter(
    (url) =>
      !previews.get(url)?.data?.image &&
      previews.get(url)?.status !== "loading" &&
      !new URL(url).username &&
      !new URL(url).password,
  );
  const isPost = (url: string) => !!xPost(new URL(url));
  const posts = missing.filter(isPost).length;
  async function refreshMissing(includeX: boolean) {
    if (running) return;
    const urls = missing.filter((url) => includeX || !isPost(url));
    let done = 0,
      found = 0;
    stopped.current = false;
    setRunning(true);
    setProgress("Checking " + urls.length + " links…");
    for (const url of urls) {
      if (stopped.current) break;
      if (
        currentUrls.current.has(url) &&
        !latest.current.get(url)?.data?.image &&
        (await fetchPreview(url))
      )
        found++;
      setProgress("Checked " + ++done + " of " + urls.length);
    }
    setProgress(
      stopped.current
        ? "Stopped after " + done + " of " + urls.length + "."
        : found === 1
          ? "Added 1 cover."
          : "Added " + found + " covers from " + urls.length + " links.",
    );
    setRunning(false);
  }
  return {
    previews,
    fetchPreview,
    changeCover,
    bulk: {
      posts,
      web: missing.length - posts,
      stop: () => {
        stopped.current = true;
        setProgress("Finishing the current link…");
      },
      refreshMissing,
      progress,
      running,
    },
  };
}
