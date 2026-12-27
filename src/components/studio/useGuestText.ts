import { useEffect, useRef, useState, type ChangeEvent } from "react";

type Field = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
function isTextField(el: Element): el is Field {
  return (
    el instanceof HTMLTextAreaElement ||
    el instanceof HTMLSelectElement ||
    (el instanceof HTMLInputElement &&
      [
        "text",
        "url",
        "date",
        "time",
        "datetime-local",
        "tel",
        "number",
      ].includes(el.type))
  );
}

// Guest editors include both controlled fields and named, uncontrolled sample forms.
// Only restore text into the matching original sample field, never file controls.
export function useGuestText(template: string, external = false) {
  const root = useRef<HTMLElement>(null);
  const key = "yugma:guest-text:v1:" + template;
  const timer = useRef<number | undefined>(undefined);
  const values = useRef(new Map<string, string>());
  const restoring = useRef(false);
  const [status, setStatus] = useState(
    "Text autosaves in this tab. Photos stay on this page.",
  );
  useEffect(() => {
    const panel = root.current;
    if (!panel || external) return;
    const pending: number[] = [];
    try {
      const raw = sessionStorage.getItem(key);
      const entries: unknown = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(entries)) return;
      const fields = new Map<string, Field>();
      for (const control of panel.querySelectorAll("input,textarea,select")) {
        if (isTextField(control))
          fields.set(control.id || control.name, control);
      }
      for (const pair of entries) {
        if (
          !Array.isArray(pair) ||
          pair.length !== 2 ||
          typeof pair[0] !== "string" ||
          typeof pair[1] !== "string"
        )
          continue;
        const [name, value] = pair;
        const field = fields.get(name);
        if (!name || !field) continue;
        values.current.set(name, value);
        // Separate native events let React commit a controlled input before the next one.
        pending.push(
          window.setTimeout(() => {
            if (
              !field.isConnected ||
              values.current.get(name) !== value ||
              document.activeElement === field
            )
              return;
            restoring.current = true;
            try {
              const setter = Object.getOwnPropertyDescriptor(
                Object.getPrototypeOf(field),
                "value",
              )?.set;
              setter?.call(field, value);
              field.dispatchEvent(
                new Event(
                  field instanceof HTMLSelectElement ? "change" : "input",
                  { bubbles: true },
                ),
              );
              setStatus("Text saved in this tab. Photos stay on this page.");
            } finally {
              restoring.current = false;
            }
          }, 0),
        );
      }
    } catch {
      pending.push(
        window.setTimeout(
          () => setStatus("Tab storage unavailable. Keep this page open."),
          0,
        ),
      );
    }
    return () => {
      pending.forEach((id) => window.clearTimeout(id));
      window.clearTimeout(timer.current);
    };
  }, [key, external]);
  function change(event: ChangeEvent<HTMLElement>) {
    const field = event.target;
    if (external || restoring.current || !isTextField(field)) return;
    const name = field.id || field.name;
    if (!name) return;
    values.current.set(name, field.value);
    window.clearTimeout(timer.current);
    try {
      sessionStorage.setItem(key, JSON.stringify([...values.current]));
      setStatus("Saving…");
      timer.current = window.setTimeout(
        () => setStatus("Text saved in this tab. Photos stay on this page."),
        450,
      );
    } catch {
      setStatus("Text couldn’t be saved. Keep this page open.");
    }
  }
  function clear() {
    window.clearTimeout(timer.current);
    values.current.clear();
    try {
      sessionStorage.removeItem(key);
      setStatus("Text autosaves in this tab. Photos stay on this page.");
    } catch {
      setStatus("Couldn’t clear this tab’s saved text.");
    }
  }
  return { root, status, change, clear };
}
