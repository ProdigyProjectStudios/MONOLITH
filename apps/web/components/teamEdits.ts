import { useEffect, type FormEvent } from "react";

// A form owns its marker. Replacing it with a new server version clears the
// marker without retaining any client text, files or credentials in storage.
const dirty = "form[data-team-edited]";

export function confirmTeamExit(except?: HTMLFormElement) {
  return (
    ![...document.querySelectorAll(dirty)].some((form) => form !== except) ||
    window.confirm("Discard your unsaved team edits?")
  );
}

export function markTeamEdit(event: FormEvent) {
  const field = event.target as HTMLElement;
  const form = field.closest("form");
  if (!form) return;
  form.toggleAttribute(
    "data-team-edited",
    !(
      field instanceof HTMLTextAreaElement && field.value === field.defaultValue
    ),
  );
}

export function useTeamHistory(sync: () => void) {
  useEffect(() => {
    const current = location.href;
    const state = history.state;
    const unload = (e: BeforeUnloadEvent) => {
      if (!document.querySelector(dirty)) return;
      e.preventDefault();
      e.returnValue = true;
    };
    const back = (event: PopStateEvent) => {
      if (current === location.href) return;
      // popstate is sent after the URL changes. Restore this entry before the
      // workspace hash router can unmount an editor the user chose to keep.
      if (!confirmTeamExit()) {
        event.stopImmediatePropagation();
        history.pushState(state, "", current);
        return;
      }
      sync();
    };
    window.addEventListener("popstate", back, true);
    window.addEventListener("beforeunload", unload);
    return () => {
      window.removeEventListener("popstate", back, true);
      window.removeEventListener("beforeunload", unload);
    };
  }, [sync]);
}
