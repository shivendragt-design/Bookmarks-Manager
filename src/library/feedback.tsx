import { toast } from "sonner";
import { Check, CircleAlert, BookmarkCheck, X } from "lucide-react";

// Sonner finishes removing a dismissed notification asynchronously.
// Subsequent actions need a fresh slot while the old one exits.
let generation = 0;
function dismiss(id: string | number, button: HTMLButtonElement) {
  const notice = button.closest(".notice");
  button.blur();
  notice?.setAttribute("inert", "");
  notice?.setAttribute("aria-hidden", "true");
  generation++;
  toast.dismiss(id);
}
export function feedback(
  text: string,
  error = false,
  duplicate = false,
  edit?: () => void,
  action = "Edit",
) {
  const Icon = error ? CircleAlert : duplicate ? BookmarkCheck : Check;
  toast.custom(
    (id) => (
      <div className="notice">
        <Icon />
        <span>{text}</span>
        {edit && (
          <button
            className="notice-edit"
            type="button"
            onClick={(event) => {
              dismiss(id, event.currentTarget);
              edit();
            }}
          >
            {action}
          </button>
        )}
        <button
          type="button"
          className="icon"
          aria-label="Dismiss notification"
          onClick={(event) => dismiss(id, event.currentTarget)}
        >
          <X />
        </button>
      </div>
    ),
    {
      id: "bookmark-feedback-" + generation,
      duration: action === "Undo" ? 8000 : error ? 5500 : 3000,
    },
  );
}
