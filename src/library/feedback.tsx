import { toast } from "sonner";
import { Check, CircleAlert, BookmarkCheck, X } from "lucide-react";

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
            onClick={() => {
              toast.dismiss(id);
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
          onClick={() => toast.dismiss(id)}
        >
          <X />
        </button>
      </div>
    ),
    {
      id: "bookmark-feedback",
      duration: action === "Undo" ? 8000 : error ? 5500 : 3000,
    },
  );
}
