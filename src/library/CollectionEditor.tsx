import { useState, createElement } from "react";
import {
  Folder,
  Star,
  Heart,
  Palette,
  Camera,
  BookOpen,
  Globe,
  Code,
  Music,
  Layers,
  ShoppingBag,
  X,
} from "lucide-react";
import { Dialog } from "./Dialogs";
import type { Draft, Collections } from "./collections";
const choices = new Map(
  Object.entries({
    Folder,
    Star,
    Heart,
    Palette,
    Camera,
    Book: BookOpen,
    Globe,
    Code,
    Music,
    Layers,
    "Shopping bag": ShoppingBag,
  }),
);
export function Mark({ icon }: { icon: string }) {
  const Icon = choices.get(icon);
  return Icon ? createElement(Icon) : null;
}
export function CollectionEditor({
  draft,
  model,
  close,
  go,
  page,
}: {
  draft: Draft;
  model: Collections;
  close: () => void;
  go: (id: string) => void;
  page: string;
}) {
  const { entry, deleting } = draft;
  const [name, setName] = useState(entry.name),
    [icon, setIcon] = useState(entry.icon),
    [error, setError] = useState("");
  const creating = !entry.id;
  return (
    <Dialog
      title={
        deleting
          ? "Delete collection?"
          : creating
            ? "New collection"
            : "Edit collection"
      }
      close={close}
    >
      <form
        className="grid gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          const id = entry.id || "c-" + crypto.randomUUID();
          const problem = model.commit(draft, {
            ...entry,
            id,
            name: name.trim(),
            icon,
          });
          if (problem) {
            setError(problem);
            return;
          }
          close();
          if (creating) go(id);
          if (deleting && page === id) go("All Bookmarks");
        }}
      >
        {deleting ? (
          <p className="break-words">
            Remove “{name}” from {entry.section}? Its bookmarks will remain in
            All Bookmarks as Unfiled.
          </p>
        ) : (
          <>
            <label>
              Collection name
              <input
                data-initial=""
                className="f-field"
                required
                maxLength={48}
                value={name}
                placeholder="Name your collection"
                onChange={(e) => {
                  setName(e.target.value);
                  setError("");
                }}
              />
            </label>
            <fieldset>
              <legend className="mb-2">Icon</legend>
              <div className="flex flex-wrap gap-1">
                {["", ...choices.keys()].map((key) => (
                  <button
                    type="button"
                    className="icon"
                    aria-label={key || "No icon"}
                    title={key || "No icon"}
                    key={key}
                    aria-pressed={icon === key}
                    onClick={() => setIcon(key)}
                  >
                    {key ? <Mark icon={key} /> : <X />}
                  </button>
                ))}
              </div>
            </fieldset>
          </>
        )}
        {error && (
          <p className="f-error" role="alert">
            {error}
          </p>
        )}
        <div className="f-line justify-end">
          <button
            type="button"
            data-initial={deleting ? "" : undefined}
            className="f-btn"
            onClick={close}
          >
            Cancel
          </button>
          <button disabled={!name.trim()} className="f-btn f-primary">
            {deleting
              ? "Delete collection"
              : creating
                ? "Create collection"
                : "Save changes"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
