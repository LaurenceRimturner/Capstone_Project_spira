import { useEffect, useRef, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { createEntry } from "../../api";
import Notification from "../Notification/Notification";
import { LuFile, LuUpload } from "react-icons/lu";
import type { AlertMessage, FormProps } from "../../types";

const today = () => new Date().toLocaleDateString("en-CA");
const now = () => new Date().toTimeString().slice(0, 5);

export default function Form({
  onSaved,
  onCancel,
  defaultDate,
  type,
}: FormProps) {
  const [date, setDate] = useState(defaultDate ?? today());
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [time, setTime] = useState(now());
  const [location, setLocation] = useState("");
  const [upload, setUpload] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const [alert, setAlert] = useState<AlertMessage | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!alert) return;
    const timer = setTimeout(() => setAlert(null), 3000);
    return () => clearTimeout(timer);
  }, [alert]);

  useEffect(() => {
    if (!previewUrl) return;
    return () => URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  function resetForm() {
    setDate(defaultDate ?? today());
    setTitle("");
    setText("");
    setTime(now());
    setLocation("");
    setUpload(null);
    setPreviewUrl(null);
    if (fileInput.current) fileInput.current.value = "";
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setAlert(null);

    const textIsRequired = type !== "milestone";
    if (title.trim() === "" || (textIsRequired && text.trim() === "")) {
      setAlert({
        message: textIsRequired
          ? "Bitte Titel und Text eintragen."
          : "Bitte Titel eintragen.",
        type: "error",
      });
      return;
    }
    if (type === "appointment" && time.trim() === "") {
      setAlert({ message: "Bitte Zeit eintragen.", type: "error" });
      return;
    }

    try {
      setIsSaving(true);
      if (type === "appointment") {
        await createEntry({ date, title, text, type, time, location });
      } else if (type === "milestone") {
        await createEntry({ date, title, text, type });
      } else {
        await createEntry({ date, title, text });
      }

      resetForm();
      setAlert({ message: "Eintrag gespeichert.", type: "success" });
      onSaved?.();
    } catch {
      setAlert({
        message:
          "Dein Eintrag konnte nicht gespeichert werden. Bitte versuche es erneut.",
        type: "error",
      });
    } finally {
      setIsSaving(false);
    }
  }

  function handleCancel() {
    resetForm();
    setAlert(null);
    onCancel?.();
  }

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null;
    const allowed =
      file?.type.startsWith("image/") || file?.type === "application/pdf";

    if (file && !allowed) {
      setAlert({
        message: "Nur Bilder oder PDF-Dateien sind erlaubt.",
        type: "error",
      });
      setUpload(null);
      setPreviewUrl(null);
      return;
    }
    setUpload(file);
    setPreviewUrl(
      file?.type.startsWith("image/") ? URL.createObjectURL(file) : null,
    );
  }

  return (
    <form onSubmit={handleSubmit}>
      <h2>Neuer Eintrag</h2>
      {alert && <Notification message={alert.message} type={alert.type} />}

      <div className="flex basis-full flex-wrap gap-13 border-b border-border pb-21">
        <div className="flex min-w-34 flex-1 basis-120 flex-col gap-5">
          <label htmlFor="date" className="text-xs text-text-muted">
            Datum
          </label>
          <input
            id="date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>
        {type === "appointment" && (
          <>
            <div className="flex min-w-34 flex-1 basis-120 flex-col gap-5">
              <label htmlFor="time" className="text-xs text-text-muted">
                Zeit
              </label>
              <input
                id="time"
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
              />
            </div>
            <div className="flex basis-full flex-col gap-5">
              <label
                htmlFor="location"
                data-optional
                className="text-xs text-text-muted"
              >
                Ort
              </label>
              <input
                id="location"
                type="text"
                maxLength={100}
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />
            </div>
          </>
        )}
      </div>

      <label htmlFor="title">Titel</label>
      <input
        id="title"
        type="text"
        maxLength={100}
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />

      <label htmlFor="text" data-optional={type === "milestone" ? "" : undefined}>
        Text
      </label>
      <textarea
        id="text"
        maxLength={5000}
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      {type === "milestone" && (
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
      )}

      <button disabled={isSaving} type="submit">
        Speichern
      </button>
      <button type="button" onClick={handleCancel}>
        Abbrechen
      </button>
    </form>
  );
}
