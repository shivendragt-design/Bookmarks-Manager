import { useEffect, useEffectEvent } from "react";
import { parseWebUrl } from "./bookmark-store";

type Actions = {
  singleKeys: boolean;
  modal: boolean;
  drawer: boolean;
  searching: boolean;
  toggleNav: () => void;
  openSearch: (global: boolean) => void;
  closeSearch: () => void;
  add: () => void;
  capture: (url: string) => void;
};

export function useShortcuts(actions: Actions) {
  const current = useEffectEvent(() => actions);
  useEffect(() => {
    const root = document.documentElement;
    function pointer() {
      root.dataset.input = "pointer";
    }
    function editable() {
      const el = document.activeElement;
      return (
        el instanceof HTMLElement &&
        (el.matches("input,textarea,select") || el.isContentEditable)
      );
    }
    function keydown(e: KeyboardEvent) {
      root.dataset.input = "keyboard";
      const a = current();
      if (
        e.isComposing ||
        e.defaultPrevented ||
        e.altKey ||
        e.shiftKey ||
        a.modal ||
        document.querySelector("dialog[open]") ||
        document.querySelector(
          '.card-menu[data-open], [role="combobox"][aria-expanded="true"]',
        )
      )
        return;
      const command = e.metaKey || e.ctrlKey,
        key = e.key.toLowerCase();
      if (command && key === "b" && !editable()) {
        e.preventDefault();
        if (!e.repeat) a.toggleNav();
        return;
      }
      if (a.drawer) return;
      if (key === "escape" && a.searching) {
        e.preventDefault();
        a.closeSearch();
        return;
      }
      if (
        editable() &&
        !(
          command &&
          key === "k" &&
          document.activeElement?.matches('input[type="search"]')
        )
      )
        return;
      if (!command && !a.singleKeys) return;
      if (!command && key === "n" && !e.repeat) {
        e.preventDefault();
        a.add();
        return;
      }
      if ((command && key === "k") || (!command && key === "/")) {
        e.preventDefault();
        if (!e.repeat) a.openSearch(command);
      }
    }
    function paste(e: ClipboardEvent) {
      const a = current();
      if (
        e.defaultPrevented ||
        a.modal ||
        document.querySelector("dialog[open]") ||
        a.drawer ||
        document.querySelector(
          '.card-menu[data-open], [role="combobox"][aria-expanded="true"]',
        ) ||
        editable()
      )
        return;
      const text = e.clipboardData?.getData("text/plain").trim();
      if (text && /^https?:\/\/\S+$/i.test(text) && parseWebUrl(text)) {
        e.preventDefault();
        root.dataset.input = "keyboard";
        a.capture(text);
      }
    }
    document.addEventListener("keydown", keydown, true);
    document.addEventListener("pointerdown", pointer, true);
    document.addEventListener("paste", paste);
    return () => {
      document.removeEventListener("keydown", keydown, true);
      document.removeEventListener("pointerdown", pointer, true);
      document.removeEventListener("paste", paste);
    };
  }, []);
}
