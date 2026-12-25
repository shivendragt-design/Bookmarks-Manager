import { useState, useRef, useLayoutEffect } from "react";
import { X, Link2 } from "lucide-react";
import { type Bookmark } from "./data";
import type { Collections } from "./collections";
import type { PreviewState } from "./use-previews";
import { xPost } from "../preview-source";
import { linkLabel } from "./link-label";
import {
  parseWebUrl,
  EditConflict,
  UnreadableBookmarkError,
} from "./bookmark-store";
import { Picker, Tool, ToolContainer } from "./Controls";

export function Dialog({
  title,
  close,
  children,
  move,
  tools,
  onShortcut,
  busy = false,
}: {
  title: string;
  close: () => void;
  children: React.ReactNode;
  busy?: boolean;
  tools?: React.ReactNode;
  onShortcut?: (event: React.KeyboardEvent<HTMLDialogElement>) => void;
  move?: (delta: number) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const trigger = document.activeElement as HTMLElement,
      el = ref.current!,
      y = window.scrollY;
    const initial =
      el.querySelector<HTMLElement>("[data-initial]") ??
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
    if (busy) return;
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
        if (
          e.currentTarget.querySelector(
            '[role="combobox"][aria-expanded="true"]',
          )
        )
          return;
        if (busy) return;
        if (e.key === "Escape" && !e.nativeEvent.isComposing) {
          e.preventDefault();
          close();
          return;
        }
        if (e.nativeEvent.isComposing || e.altKey || e.metaKey || e.ctrlKey)
          return;
        if (e.target instanceof HTMLVideoElement) return;
        onShortcut?.(e);
        if (e.defaultPrevented) return;
        if (move && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {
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
            {tools}
            <Tool
              disabled={busy}
              label="Close"
              hint="Close · Esc"
              onClick={dismiss}
            >
              <X />
            </Tool>
          </div>
          {children}
        </div>
      </ToolContainer>
    </dialog>
  );
}

export function Capture({
  model,
  close,
  save,
  initialUrl,
  original,
  moving,
  saved,
  previews,
  collection,
}: {
  close: () => void;
  original?: Bookmark;
  moving?: boolean;
  saved: Bookmark[];
  previews: Map<string, PreviewState>;
  initialUrl: string;
  collection: string;
  model: Collections;
  save: (
    b: Bookmark,
    fetchCover: boolean,
    original?: Bookmark,
  ) => Promise<void>;
}) {
  const [destination, setDestination] = useState(
    model.options.includes(collection) ? collection : "Inbox",
  );
  const [urlText, setUrlText] = useState(initialUrl);
  const [busy, setBusy] = useState(false);
  const parsed = parseWebUrl(urlText);
  const cached = parsed ? previews.get(parsed.href)?.data : undefined;
  const sameUrl = original && parsed?.href === original.url;
  const duplicate =
    parsed &&
    saved.find(
      (b) =>
        b.url === parsed.href &&
        b.collection === destination &&
        !(sameUrl && destination === original.collection),
    );
  const title =
    original && original.title !== new URL(original.url).hostname
      ? original.title
      : "";
  const suggestion = parsed
    ? linkLabel(parsed.href, parsed.hostname, cached?.title).label
    : "";
  const [error, setError] = useState(false);
  const isX = !!parsed && !!xPost(parsed);
  const [automatic] = useState(() => {
    try {
      return {
        web: localStorage.getItem("fetch-previews") === "true",
        x: localStorage.getItem("fetch-x-previews") === "true",
      };
    } catch {
      return { web: false, x: false };
    }
  });
  const [failure, setFailure] = useState("");
  return (
    <Dialog
      title={
        moving ? "Move bookmark" : original ? "Edit bookmark" : "Add bookmark"
      }
      close={close}
      busy={busy}
    >
      <form
        className="grid gap-4"
        noValidate
        aria-busy={busy}
        onKeyDown={(e) => {
          if (
            e.key === "Enter" &&
            (e.metaKey || e.ctrlKey) &&
            !e.nativeEvent.isComposing &&
            !e.currentTarget.querySelector('[aria-expanded="true"]')
          ) {
            e.preventDefault();
            if (!e.repeat) e.currentTarget.requestSubmit();
          }
        }}
        onSubmit={async (e) => {
          e.preventDefault();
          if (busy || (duplicate && original)) return;
          const data = new FormData(e.currentTarget);
          const url = parsed;
          if (!url) {
            setError(true);
            setFailure("");
            return;
          }
          setBusy(true);
          try {
            await save(
              {
                url: url.href,
                title:
                  moving && original
                    ? original.title
                    : String(data.get("title")).trim() || url.hostname,
                kind: "Web",
                collection: destination,
              },
              data.has("preview"),
              original,
            );
          } catch (reason) {
            setBusy(false);
            setFailure(
              reason instanceof EditConflict
                ? reason.message
                : reason instanceof UnreadableBookmarkError
                  ? "An unreadable copy exists here. Choose another collection to keep both."
                  : reason instanceof DOMException &&
                      reason.name === "QuotaExceededError"
                    ? "Bookmark wasn’t saved. Free up browser storage and retry."
                    : "Bookmark wasn’t saved. Check site storage permissions and retry.",
            );
          }
        }}
      >
        {moving && original ? (
          <div className="draft-source">
            <Link2 />
            <div>
              <p className="f-label">
                {linkLabel(original.url, original.title, cached?.title).label}
              </p>
              <p className="f-meta">
                {parsed?.hostname} · {model.name(original.collection)}
              </p>
            </div>
          </div>
        ) : (
          <>
            <label>
              URL
              <input
                className="f-field"
                name="url"
                value={urlText}
                autoComplete="off"
                spellCheck={false}
                type="url"
                placeholder="https://"
                required
                aria-invalid={error}
                aria-describedby={error ? "error" : undefined}
                onChange={(e) => {
                  setError(false);
                  setUrlText(e.target.value);
                  setFailure("");
                }}
              />
            </label>
            {error && (
              <span id="error" role="alert" className="f-error">
                Enter a valid HTTP or HTTPS URL.
              </span>
            )}
            <label>
              Title (optional)
              <input
                className="f-field"
                name="title"
                defaultValue={title}
                placeholder={suggestion || "Use link title"}
                data-initial={original ? "" : undefined}
              />
            </label>
          </>
        )}
        <div className="grid gap-1">
          <span>Collection</span>
          <Picker
            variant="collection"
            label="Collection"
            name="collection"
            value={destination}
            change={(value) => {
              setDestination(value);
              setFailure("");
            }}
            options={model.options.map((value) => ({
              value,
              label: model.name(value),
              section:
                value ===
                model.active.find((r) => r.section === "Collections")?.id
                  ? "Collections"
                  : value ===
                      model.active.find((r) => r.section === "Wishlist")?.id
                    ? "Wishlist"
                    : undefined,
            }))}
          />
        </div>
        {duplicate && (
          <p className="f-meta" role="status">
            Already in {model.name(destination)}.{" "}
            {original
              ? "Choose another collection or URL."
              : "The existing bookmark will keep its title."}
          </p>
        )}
        {!sameUrl && (
          <label className="preview-option">
            <input
              type="checkbox"
              name="preview"
              key={isX ? "x" : "web"}
              defaultChecked={isX ? automatic.x : automatic.web}
            />
            <span>
              Fetch preview on save
              <span className="f-meta block">
                {isX
                  ? "FxTwitter receives the post ID. Videos stream through the server on hover or open."
                  : "The server loads media from this link. Videos may stream on hover or open."}
                {!original &&
                  (isX
                    ? " Remembered for X posts. Retries once."
                    : " Remembered for other links. Retries once.")}
              </span>
            </span>
          </label>
        )}
        {failure && (
          <p className="f-error" role="alert">
            {failure}
          </p>
        )}
        <div className="f-line justify-end">
          <button
            type="button"
            disabled={busy}
            className="f-btn"
            onClick={(e) => e.currentTarget.closest("dialog")?.requestClose()}
          >
            Cancel
          </button>
          <button
            aria-keyshortcuts="Meta+Enter Control+Enter"
            className="f-btn f-primary"
            disabled={
              busy ||
              !model.options.includes(destination) ||
              !!(duplicate && original) ||
              (!!moving && destination === collection)
            }
          >
            {failure
              ? "Retry save"
              : moving
                ? "Move"
                : original
                  ? "Save changes"
                  : "Save"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
