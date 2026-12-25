import { AnimationPlayer, VideoPlayer } from "./VisualControls";
import { providerPlayer, previewPreference, xPost } from "../preview-source";
import { useViewerTouch } from "./use-viewer-touch";
import { CollectionName } from "./collections";
import { useRef, useState, useLayoutEffect, useEffect } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Info,
  ZoomIn,
  Pencil,
  ZoomOut,
  Folder,
} from "lucide-react";
import type { Bookmark } from "./data";
import type { PreviewState } from "./use-previews";
import { Artwork, LinkInfo, Cover } from "./Media";
import { Tool } from "./Controls";
import { Dialog } from "./Dialogs";
import { linkLabel } from "./link-label";

function MediaStage({
  item,
  preview,
  zoom,
  toggle,
  close,
}: {
  item: Bookmark;
  preview?: PreviewState;
  zoom: boolean;
  toggle: () => void;
  close: () => void;
}) {
  const focus = useRef<{ x: number; y: number } | null>(null);
  const { handlers } = useViewerTouch(zoom, toggle, focus, close);
  const image = preview?.data?.image;
  const frame = useRef<HTMLDivElement>(null);
  const drag = useRef<{
    x: number;
    y: number;
    left: number;
    top: number;
  } | null>(null);
  useLayoutEffect(() => {
    const el = frame.current;
    if (!el) return;
    const anchor = focus.current;
    focus.current = null;
    el.scrollLeft = el.scrollWidth * (anchor?.x ?? 0.5) - el.clientWidth / 2;
    el.scrollTop = el.scrollHeight * (anchor?.y ?? 0.5) - el.clientHeight / 2;
  }, [zoom, image, focus]);
  const dimensions = item.size ?? (image && [image.width, image.height]);
  if (!dimensions) return null;
  const ratio = dimensions[0] / dimensions[1];
  return (
    <div
      ref={frame}
      {...handlers}
      className="media-stage"
      data-zoom={zoom || undefined}
      style={{ "--ratio": ratio } as React.CSSProperties}
      onPointerDown={(e) => {
        handlers.onPointerDown(e);
        if (!zoom || e.pointerType !== "mouse" || e.button !== 0) return;
        const el = e.currentTarget;
        el.setPointerCapture(e.pointerId);
        drag.current = {
          x: e.clientX,
          y: e.clientY,
          left: el.scrollLeft,
          top: el.scrollTop,
        };
      }}
      onPointerMove={(e) => {
        handlers.onPointerMove(e);
        const from = drag.current;
        if (!from || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
        e.currentTarget.scrollTo(
          from.left + from.x - e.clientX,
          from.top + from.y - e.clientY,
        );
      }}
      onLostPointerCapture={() => {
        drag.current = null;
      }}
    >
      {item.size ? (
        <Artwork item={item} />
      ) : (
        image && (
          <Cover
            image={image}
            alt={linkLabel(item.url, item.title, preview?.data?.title).label}
          />
        )
      )}
    </div>
  );
}

function ArtworkInfo({ item }: { item: Bookmark }) {
  return (
    <section className="art-info">
      <div className="link-source f-meta">
        <Folder />
        <CollectionName id={item.collection} />
      </div>
      <h3 className="f-heading">{item.title}</h3>
      <dl>
        {[
          ["Format", item.kind === "Motion" ? "Motion still" : item.kind],
          ["Dimensions", item.size?.join(" × ") + " px"],
          ["Source", "Original concept"],
        ].map(([key, value]) => (
          <div key={key} className="f-line f-between">
            <dt className="f-meta">{key}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export function Preview({
  singleKeys,
  items,
  initialIndex,
  edit,
  previews,
  changeCover,
  fetchPreview,
  close,
}: {
  singleKeys: boolean;
  items: Bookmark[];
  initialIndex: number;
  edit: (item: Bookmark) => void;
  previews: Map<string, PreviewState>;
  changeCover: (url: string, file?: File) => Promise<void>;
  fetchPreview: (url: string) => void;
  close: () => void;
}) {
  const [index, setIndex] = useState(initialIndex);
  const strip = useRef<HTMLDivElement>(null);
  const item = items[index];
  const [zoom, setZoom] = useState(false);
  const [artDetails, setArtDetails] = useState(false);
  const [linkDetails, setLinkDetails] = useState(true);
  const current = previews.get(item.url);
  const data = current?.data;
  const [external, setExternal] = useState(false);
  const provider = item.size
    ? undefined
    : (providerPlayer(new URL(item.url)) ??
      (typeof data?.resolved === "string" && URL.canParse(data.resolved)
        ? providerPlayer(new URL(data.resolved))
        : undefined));
  const playable =
    external || (!data?.custom && !!(data?.motion || data?.image?.animation));
  const hasImage = !!(item.size || data?.image || playable);
  const checked = useRef(new Set<string>());
  useEffect(() => {
    // Upgrade legacy posters on open under the corresponding preference.
    if (
      item.size ||
      !data?.image ||
      data.custom ||
      data.motion ||
      data.image.animation ||
      current?.status ||
      checked.current.has(item.url) ||
      (xPost(new URL(item.url))
        ? data.mediaChecked
        : !provider || data.platformChecked)
    )
      return;
    try {
      if (localStorage.getItem(previewPreference(new URL(item.url))) !== "true")
        return;
    } catch {
      return;
    }
    checked.current.add(item.url);
    fetchPreview(item.url);
  }, [item, data, current, fetchPreview, provider]);
  const details = item.size ? artDetails : linkDetails;
  function toggleDetails() {
    setZoom(false);
    if (!zoom || !details)
      (item.size ? setArtDetails : setLinkDetails)((value) => !value);
  }
  function select(next: number) {
    setZoom(false);
    if (next !== index) setExternal(false);
    setIndex(next);
    const el = strip.current!;
    if (
      el.contains(document.activeElement) ||
      (!items[next].size &&
        !previews.get(items[next].url)?.data?.image &&
        document.activeElement?.closest(".dialog-title"))
    )
      el.closest("dialog")?.querySelector("h2")?.focus({ preventScroll: true });
  }
  const stripWidth = useRef(0);
  const activeIndex = useRef(initialIndex);
  useLayoutEffect(() => {
    activeIndex.current = index;
  }, [index]);
  // Native snap scrolling tracks the finger and handles momentum and cancellation.
  // Keys and buttons jump immediately, even during a swipe.
  useLayoutEffect(() => {
    const el = strip.current!;
    function align() {
      if (!el.clientWidth || el.clientWidth === stripWidth.current) return;
      stripWidth.current = el.clientWidth;
      el.scrollTo({
        left: el.clientWidth * activeIndex.current,
        behavior: "instant",
      });
    }
    align();
    const observer = new ResizeObserver(align);
    observer.observe(el);
    return () => observer.disconnect();
  }, [initialIndex]);
  function move(delta: number) {
    const next = (index + delta + items.length) % items.length;
    const el = strip.current!;
    el.scrollTo({ left: el.clientWidth * next, behavior: "instant" });
    select(next);
  }
  return (
    <Dialog
      title={item.size ? item.title : new URL(item.url).hostname}
      close={close}
      move={move}
      onShortcut={(e) => {
        if (!hasImage) return;
        if (zoom && e.shiftKey && e.key.startsWith("Arrow")) {
          e.preventDefault();
          strip.current
            ?.querySelector("[data-zoom]")
            ?.scrollBy(
              e.key === "ArrowRight" ? 80 : e.key === "ArrowLeft" ? -80 : 0,
              e.key === "ArrowDown" ? 80 : e.key === "ArrowUp" ? -80 : 0,
            );
          return;
        }
        if (e.repeat || !singleKeys) return;
        if (!playable && e.key.toLowerCase() === "z")
          setZoom((value) => !value);
        if (e.key.toLowerCase() === "i") toggleDetails();
      }}
      tools={
        <>
          {!item.size && (
            <Tool label="Edit bookmark" onClick={() => edit(item)}>
              <Pencil />
            </Tool>
          )}
          {hasImage && (
            <>
              {!playable && (
                <Tool
                  label={zoom ? "Fit image" : "Zoom in"}
                  hint={
                    singleKeys
                      ? zoom
                        ? "Fit image · Z"
                        : "Zoom in · Z"
                      : undefined
                  }
                  aria-keyshortcuts={singleKeys ? "z" : undefined}
                  onClick={() => setZoom(!zoom)}
                >
                  {zoom ? <ZoomOut /> : <ZoomIn />}
                </Tool>
              )}
              <Tool
                label="Details"
                hint={singleKeys ? "Details · I" : undefined}
                aria-keyshortcuts={singleKeys ? "i" : undefined}
                aria-pressed={details && !zoom}
                onClick={toggleDetails}
              >
                <Info />
              </Tool>
            </>
          )}
        </>
      }
    >
      <div
        className="preview-strip"
        role="group"
        aria-label="Bookmark previews"
        tabIndex={0}
        aria-keyshortcuts="ArrowLeft ArrowRight"
        data-panning={zoom || undefined}
        ref={strip}
        onScroll={(e) => {
          const el = e.currentTarget;
          // A resize can dispatch scroll before the observer realigns the strip.
          if (!el.clientWidth || el.clientWidth !== stripWidth.current) return;
          const next = Math.round(el.scrollLeft / el.clientWidth);
          if (next !== index && next >= 0 && next < items.length) select(next);
        }}
      >
        {items.map((entry, i) => {
          const active = i === index;
          const preview = previews.get(entry.url);
          const media = !!(
            (active && external) ||
            entry.size ||
            preview?.data?.image ||
            preview?.data?.motion
          );
          const enlarged = active && zoom;
          const showInfo =
            !media || (!enlarged && (entry.size ? artDetails : linkDetails));
          return (
            <div
              className="slide"
              key={i}
              aria-hidden={!active}
              inert={!active}
            >
              {Math.abs(i - index) <= 1 && (
                <div
                  className="preview-content"
                  data-split={(media && showInfo) || undefined}
                >
                  {active && external && provider ? (
                    <iframe
                      className="provider-frame"
                      title={provider.name + " player"}
                      src={provider.src}
                      sandbox="allow-scripts allow-same-origin allow-presentation"
                      allow="fullscreen; picture-in-picture"
                      referrerPolicy="strict-origin"
                    />
                  ) : active && playable ? (
                    data?.motion ? (
                      <VideoPlayer
                        key={data.stream ?? entry.url}
                        url={entry.url}
                        stream={data.stream}
                        poster={data.image?.src}
                      />
                    ) : (
                      data?.image?.animation && (
                        <AnimationPlayer
                          still={data.image.src}
                          animation={data.image.animation}
                          alt={data.title || entry.title}
                        />
                      )
                    )
                  ) : (
                    <MediaStage
                      toggle={() => setZoom(!zoom)}
                      close={close}
                      item={entry}
                      preview={preview}
                      zoom={enlarged}
                    />
                  )}
                  {showInfo && (
                    <div
                      className="preview-info"
                      role="group"
                      aria-label="Bookmark details"
                      tabIndex={0}
                    >
                      {entry.size ? (
                        <ArtworkInfo item={entry} />
                      ) : (
                        <LinkInfo
                          item={entry}
                          expanded
                          provider={
                            active && provider
                              ? {
                                  name: provider.name,
                                  open: external,
                                  toggle: () => {
                                    setZoom(false);
                                    setExternal(!external);
                                  },
                                }
                              : undefined
                          }
                          preview={preview}
                          changeCover={
                            active
                              ? (file) => changeCover(entry.url, file)
                              : undefined
                          }
                          refresh={
                            active ? () => fetchPreview(entry.url) : undefined
                          }
                        />
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
      <div className="preview-footer">
        <a
          href={item.url}
          aria-label={
            item.size ? "Original concept · " + item.kind : "Open link"
          }
          target="_blank"
          rel="noopener noreferrer"
        >
          <span>
            {item.size ? (
              <>
                <span className="source-prefix">Original concept · </span>
                {item.kind}
              </>
            ) : (
              "Open link"
            )}
          </span>
          <ArrowUpRight />
        </a>
        <div className="stepper">
          <Tool
            className="step"
            label="Previous"
            hint="Previous · ←"
            disabled={items.length < 2}
            onClick={() => move(-1)}
          >
            <ArrowLeft />
          </Tool>
          <span className="f-meta" aria-live="polite" aria-atomic="true">
            {index + 1} / {items.length}
          </span>
          <Tool
            className="step"
            label="Next"
            hint="Next · →"
            disabled={items.length < 2}
            onClick={() => move(1)}
          >
            <ArrowRight />
          </Tool>
        </div>
      </div>
    </Dialog>
  );
}
