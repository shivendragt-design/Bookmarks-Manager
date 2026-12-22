import { useState, useRef, useLayoutEffect } from "react";
import { ArrowLeft, ArrowRight, X, ArrowUpRight } from "lucide-react";
import { Bookmark, groups } from "./data";
import { parseWebUrl, UnreadableBookmarkError } from "./bookmark-store";
import Image from "next/image";
export function Dialog({
  title,
  close,
  children,
  move,
}: {
  title: string;
  close: () => void;
  children: React.ReactNode;
  move?: (delta: number) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const trigger = document.activeElement as HTMLElement,
      el = ref.current!,
      y = window.scrollY;
    el.showModal();
    el.querySelector<HTMLInputElement>('input[name="url"]')?.focus();
    return () => {
      el.close();
      trigger?.focus({ preventScroll: true });
      window.scrollTo(0, y);
    };
  }, []);
  return (
    <dialog
      className={"f-dialog " + (move ? "viewer" : "")}
      ref={ref}
      aria-labelledby="dialog-title"
      onCancel={close}
      onClick={(e) => {
        if (e.target !== ref.current) return;
        const rect = e.currentTarget.getBoundingClientRect();
        if (
          e.clientX < rect.left ||
          e.clientX > rect.right ||
          e.clientY < rect.top ||
          e.clientY > rect.bottom
        )
          close();
      }}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") move?.(-1);
        if (e.key === "ArrowRight") move?.(1);
      }}
    >
      <div className="grid gap-4">
        <div className="f-line f-between">
          <h2 className="f-heading" id="dialog-title">
            {title}
          </h2>
          <button className="icon" aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
export function Media({ item }: { item: Bookmark }) {
  const [failed, setFailed] = useState(false);
  return item.size && !failed ? (
    <Image
      unoptimized
      width={item.size[0]}
      height={item.size[1]}
      src={item.url}
      alt={item.title}
      onError={() => setFailed(true)}
    />
  ) : (
    <span className="block p-6">
      {item.size ? "Preview unavailable" : item.title}
    </span>
  );
}
export function Preview({
  items,
  index,
  setIndex,
  close,
}: {
  items: Bookmark[];
  index: number;
  setIndex: (n: number) => void;
  close: () => void;
}) {
  const item = items[index];
  const move = (delta: number) =>
    setIndex((index + delta + items.length) % items.length);
  return (
    <Dialog title={item.title} close={close} move={move}>
      <Media key={item.url} item={item} />
      <div className="f-line f-between">
        <a
          className="f-line"
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
        >
          {item.url.startsWith("/art/")
            ? "Original concept · " + item.kind
            : new URL(item.url).hostname}
          <ArrowUpRight />
        </a>
        <div className="f-line">
          <button
            className="f-btn"
            aria-label="Previous"
            disabled={items.length < 2}
            onClick={() => move(-1)}
          >
            <ArrowLeft />
          </button>
          <span className="f-meta">
            {index + 1} / {items.length}
          </span>
          <button
            className="f-btn"
            aria-label="Next"
            disabled={items.length < 2}
            onClick={() => move(1)}
          >
            <ArrowRight />
          </button>
        </div>
      </div>
    </Dialog>
  );
}
export function Capture({
  close,
  save,
}: {
  close: () => void;
  save: (b: Bookmark) => void;
}) {
  const [error, setError] = useState(false);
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
            save({
              url: url.href,
              title: String(data.get("title")).trim() || url.hostname,
              kind: "Web",
              collection: String(data.get("collection")),
            });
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
          <select name="collection" className="f-field">
            {["Inbox", ...groups.Collections, ...groups.Wishlist].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        {failure && (
          <p className="f-error" role="alert">
            {failure}
          </p>
        )}
        <div className="f-line justify-end">
          <button type="button" className="f-btn" onClick={close}>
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
