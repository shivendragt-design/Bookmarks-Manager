import { useState, useRef, useLayoutEffect } from "react";
import { ArrowLeft, ArrowRight, X, ArrowUpRight } from "lucide-react";
import type { Bookmark } from "./data";
import { filingOptions } from "./destinations";
import { parseWebUrl, UnreadableBookmarkError } from "./bookmark-store";
import type { PreviewState } from "./use-previews";
import { Artwork, LinkInfo } from "./Media";
import { Tool, ToolContainer } from "./Controls";

export function Dialog({
  title,
  close,
  children,
  move,
  linksOnly = false,
}: {
  title: string;
  close: () => void;
  children: React.ReactNode;
  linksOnly?: boolean;
  move?: (delta: number) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const trigger = document.activeElement as HTMLElement,
      el = ref.current!,
      y = window.scrollY;
    const initial =
      el.querySelector<HTMLInputElement>('input[name="url"]') ??
      el.querySelector("h2")!;
    initial.setAttribute("autofocus", "");
    el.showModal();

    return () => {
      el.close();
      trigger?.focus({ preventScroll: true });
      window.scrollTo(0, y);
    };
  }, []);
  function dismiss() {
    const el = ref.current!;
    if (
      document.documentElement.dataset.input !== "pointer" ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      close();
      return;
    }
    if (el.dataset.closing) return;
    el.dataset.closing = "true";
    Promise.allSettled(el.getAnimations().map((anim) => anim.finished)).then(
      () => {
        if (el.open) close();
      },
    );
  }
  return (
    <dialog
      ref={ref}
      className={"f-dialog " + (move ? "viewer" : "")}
      data-links-only={linksOnly || undefined}
      aria-labelledby="dialog-title"
      onCancel={(e) => {
        e.preventDefault();
        dismiss();
      }}
      onClick={(e) => {
        if (e.target !== e.currentTarget) return;
        const rect = e.currentTarget.getBoundingClientRect();
        if (
          e.clientX < rect.left ||
          e.clientX > rect.right ||
          e.clientY < rect.top ||
          e.clientY > rect.bottom
        )
          dismiss();
      }}
      onKeyDownCapture={(e) => {
        if (e.key === "Escape" && !e.nativeEvent.isComposing) {
          e.preventDefault();
          close();
          return;
        }
        if (
          move &&
          (e.key === "ArrowLeft" || e.key === "ArrowRight") &&
          !e.altKey &&
          !e.metaKey &&
          !e.ctrlKey
        ) {
          e.preventDefault();
          move(e.key === "ArrowLeft" ? -1 : 1);
        }
      }}
    >
      <ToolContainer value={ref}>
        <div className="dialog-layout">
          <div className="dialog-title">
            <h2
              tabIndex={-1}
              id="dialog-title"
              className="f-heading"
              aria-live={move ? "polite" : undefined}
            >
              {title}
            </h2>
            <Tool label="Close" hint="Close · Esc" onClick={dismiss}>
              <X />
            </Tool>
          </div>
          {children}
        </div>
      </ToolContainer>
    </dialog>
  );
}

export function Preview({
  items,
  initialIndex,
  previews,
  fetchPreview,
  close,
}: {
  items: Bookmark[];
  initialIndex: number;
  previews: Map<string, PreviewState>;
  fetchPreview: (url: string) => void;
  close: () => void;
}) {
  const [index, setIndex] = useState(initialIndex);
  const strip = useRef<HTMLDivElement>(null);
  const item = items[index];
  // Native snap scrolling tracks the finger and handles momentum and cancellation.
  // Keys and buttons jump immediately, even during a swipe.
  useLayoutEffect(() => {
    const el = strip.current!;
    el.scrollLeft = el.clientWidth * initialIndex;
  }, [initialIndex]);
  function move(delta: number) {
    const next = (index + delta + items.length) % items.length;
    const el = strip.current!;
    el.scrollTo({ left: el.clientWidth * next, behavior: "instant" });
    setIndex(next);
  }
  return (
    <Dialog
      title={item.size ? item.title : new URL(item.url).hostname}
      close={close}
      move={move}
      linksOnly={items.every((entry) => !entry.size)}
    >
      <div
        className="preview-strip"
        ref={strip}
        onScroll={(e) => {
          const el = e.currentTarget;
          if (!el.clientWidth) return;
          const next = Math.round(el.scrollLeft / el.clientWidth);
          if (next !== index && next >= 0 && next < items.length)
            setIndex(next);
        }}
      >
        {items.map((entry, i) => (
          <div className="slide" key={i} aria-hidden={i !== index}>
            {Math.abs(i - index) <= 1 &&
              (entry.size ? (
                <Artwork item={entry} />
              ) : (
                <LinkInfo
                  item={entry}
                  expanded
                  preview={previews.get(entry.url)}
                  refresh={
                    i === index ? () => fetchPreview(entry.url) : undefined
                  }
                />
              ))}
          </div>
        ))}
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
          <span className="f-meta">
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
export function Capture({
  close,
  save,
  initialUrl,
  collection,
}: {
  close: () => void;
  initialUrl: string;
  collection: string;
  save: (b: Bookmark, fetchCover: boolean) => void;
}) {
  const [error, setError] = useState(false);
  const [automatic] = useState(() => {
    try {
      return localStorage.getItem("fetch-previews") === "true";
    } catch {
      return false;
    }
  });
  const [failure, setFailure] = useState("");
  return (
    <Dialog title="Add bookmark" close={close}>
      <form
        className="grid gap-4"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          const url = parseWebUrl(String(data.get("url")));
          if (!url) {
            setError(true);
            setFailure("");
            return;
          }
          try {
            save(
              {
                url: url.href,
                title: String(data.get("title")).trim() || url.hostname,
                kind: "Web",
                collection: String(data.get("collection")),
              },
              data.has("preview"),
            );
          } catch (reason) {
            setFailure(
              reason instanceof UnreadableBookmarkError
                ? "An unreadable copy exists here. Choose another collection to keep both."
                : reason instanceof DOMException &&
                    reason.name === "QuotaExceededError"
                  ? "Bookmark wasn’t saved. Free up browser storage and retry."
                  : "Bookmark wasn’t saved. Check site storage permissions and retry.",
            );
          }
        }}
      >
        <label>
          URL
          <input
            className="f-field"
            name="url"
            defaultValue={initialUrl}
            type="url"
            placeholder="https://"
            required
            aria-invalid={error}
            aria-describedby={error ? "error" : undefined}
            onChange={() => setError(false)}
          />
        </label>
        {error && (
          <span id="error" role="alert" className="f-error">
            Enter a valid HTTP or HTTPS URL.
          </span>
        )}
        <label>
          Title (optional)
          <input className="f-field" name="title" />
        </label>
        <label>
          Collection
          <select
            defaultValue={collection}
            name="collection"
            className="f-field"
          >
            {filingOptions.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label className="preview-option">
          <input type="checkbox" name="preview" defaultChecked={automatic} />
          <span>
            Fetch preview on save
            <span className="f-meta block">
              The app server visits this URL and loads its cover. This choice
              applies to future saves.
            </span>
          </span>
        </label>
        {failure && (
          <p className="f-error" role="alert">
            {failure}
          </p>
        )}
        <div className="f-line justify-end">
          <button
            type="button"
            className="f-btn"
            onClick={(e) => e.currentTarget.closest("dialog")?.requestClose()}
          >
            Cancel
          </button>
          <button className="f-btn f-primary">
            {failure ? "Retry save" : "Save"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
