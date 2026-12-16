import type { ChangeEvent } from "react";
import { LuFile, LuUpload } from "react-icons/lu";
import type { FilePickerProps } from "../../types";

export default function FilePicker({
  file,
  onChange,
  onReject,
}: FilePickerProps) {
  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const chosen = e.target.files?.[0] ?? null;
    const allowed =
      chosen?.type.startsWith("image/") || chosen?.type === "application/pdf";

    e.target.value = "";

    if (chosen && !allowed) {
      onReject("Nur Bilder oder PDF-Dateien sind erlaubt.");
      onChange(null);
      return;
    }
    onChange(chosen);
  }

  return (
    <>
      <label
        htmlFor="milestone"
        data-optional
        className="text-xs text-text-muted"
      >
        Dokumente
      </label>

      <div className="basis-full">
        <input
          id="milestone"
          type="file"
          className="peer sr-only min-h-0"
          onChange={handleFileChange}
        />
        <label
          htmlFor="milestone"
          className="flex min-h-34 cursor-pointer items-center gap-10 rounded-sm border border-border bg-surface px-13 py-8 text-text-muted hover:bg-border peer-focus-visible:outline peer-focus-visible:outline-accent"
        >
          {file ? (
            <LuFile aria-hidden="true" />
          ) : (
            <LuUpload aria-hidden="true" />
          )}
          <span>{file ? file.name : "Datei auswählen (Bild oder PDF)"}</span>
        </label>
      </div>
    </>
  );
}
