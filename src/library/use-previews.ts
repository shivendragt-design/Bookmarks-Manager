import { getMany, set } from "idb-keyval";
import { useEffect, useRef, useState } from "react";
import type { Bookmark } from "./data";

export type Metadata = {
  title?: string;
  site?: string;
  author?: string;
  description?: string;
  image?: { src: string; width: number; height: number };
};
export type PreviewState = { data?: Metadata; status?: "loading" | "failed" };
function valid(data: Metadata) {
  if (!data || typeof data !== "object") return false;
  const image = data.image;
  return (
    [data.title, data.site, data.author, data.description].every(
      (value) => value === undefined || typeof value === "string",
    ) &&
    (!image ||
      (typeof image.src === "string" &&
        /^data:image\/webp;base64,[A-Za-z0-9+/]+=*$/.test(image.src) &&
        Number.isInteger(image.width) &&
        Number.isInteger(image.height)))
  );
}
const key = (url: string) => "preview:v1:" + url;

export function usePreviews(items: Bookmark[]) {
  const [previews, update] = useState<Map<string, PreviewState>>(new Map());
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
  async function fetchPreview(url: string) {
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
      const value: Metadata = await response.json();
      if (!valid(value)) throw Error();
      update((prev) => new Map(prev).set(url, { data: value }));
      channel.current?.postMessage({ url, value });
      await set(key(url), value).catch(() => {});
    } catch {
      mark("failed");
    } finally {
      loading.current.delete(url);
    }
  }
  return { previews, fetchPreview };
}
