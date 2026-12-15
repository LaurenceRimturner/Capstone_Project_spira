import { useEffect, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import { LuFile, LuUpload } from "react-icons/lu";
import type { FilePickerProps } from "../../types";

export default function FilePicker({ onReject }: FilePickerProps) {
  const [upload, setUpload] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!previewUrl) return;
    return () => URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null;
    const allowed =
      file?.type.startsWith("image/") || file?.type === "application/pdf";

    if (file && !allowed) {
      onReject("Nur Bilder oder PDF-Dateien sind erlaubt.");
      setUpload(null);
      setPreviewUrl(null);
      if (fileInput.current) fileInput.current.value = "";
      return;
    }
    setUpload(file);
    setPreviewUrl(
      file?.type.startsWith("image/") ? URL.createObjectURL(file) : null,
    );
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
          ref={fileInput}
          className="peer sr-only min-h-0"
          onChange={handleFileChange}
        />
        <label
          htmlFor="milestone"
          className="flex min-h-34 cursor-pointer items-center gap-10 rounded-sm border border-border bg-surface px-13 py-8 text-text-muted hover:bg-border peer-focus-visible:outline peer-focus-visible:outline-accent"
        >
          {previewUrl && (
            <img
              src={previewUrl}
              alt="Vorschau"
              className="h-34 w-34 rounded-sm object-cover"
            />
          )}
          {upload ? (
            <LuFile aria-hidden="true" />
          ) : (
            <LuUpload aria-hidden="true" />
          )}
          <span>
            {upload ? upload.name : "Datei auswählen (Bild oder PDF)"}
          </span>
        </label>
      </div>
    </>
  );
}
