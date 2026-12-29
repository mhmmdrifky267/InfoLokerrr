"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";

// Hanya di memori tab: data pribadi tidak ditulis ke penyimpanan browser.
const drafts = new Map<string, [string, FormDataEntryValue][]>();

export function KeepDraft({ id }: { id: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const params = useSearchParams();

  useEffect(() => {
    const form = ref.current?.closest("form");
    if (!form) return;
    const save = () => drafts.set(id, [...new FormData(form)]);
    form.addEventListener("submit", save);
    const timer = window.setTimeout(() => {
      if (!params.get("error")) return;
      for (const [name, value] of drafts.get(id) ?? []) {
        if (typeof value !== "string") continue;
        const field = form.elements.namedItem(name);
        if (field instanceof HTMLInputElement && field.type === "radio") field.checked = field.value === value;
        else if (field instanceof HTMLInputElement && field.type === "hidden") continue;
        else if (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement || field instanceof HTMLSelectElement || field instanceof RadioNodeList) field.value = value;
      }
    }, 0);
    return () => {
      window.clearTimeout(timer);
      form.removeEventListener("submit", save);
    };
  }, [id, params]);

  return <span hidden ref={ref} />;
}
